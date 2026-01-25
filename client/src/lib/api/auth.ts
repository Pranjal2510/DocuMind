import { SignUpData, LoginData, AuthResponse, User } from '@/types/auth';
import { auth } from '@/lib/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';

// API Base URL - Update this to match your backend server
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Storage key for user display name (Firebase stores this, but we cache it)
const USER_STORAGE_KEY = 'documind_user';

/**
 * Get the current Firebase ID token for API requests
 */
export async function getAuthToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  
  try {
    return await user.getIdToken();
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

/**
 * Helper function to make authenticated API requests
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || data.error || 'An error occurred');
  }

  return data;
}

/**
 * Convert Firebase user to our User type
 */
function firebaseUserToUser(firebaseUser: FirebaseUser): User {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email || '',
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
    createdAt: firebaseUser.metadata.creationTime || new Date().toISOString(),
  };
}

export const authApi = {
  /**
   * Sign up with email and password
   */
  async signUp(data: SignUpData): Promise<AuthResponse> {
    // Create user in Firebase
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      data.email,
      data.password
    );
    
    // Update display name
    await updateProfile(userCredential.user, {
      displayName: data.name,
    });
    
    // Reload user to get updated profile
    await userCredential.user.reload();
    
    const user = firebaseUserToUser(userCredential.user);
    const token = await userCredential.user.getIdToken();
    
    // Cache user data
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    
    return { user, token };
  },

  /**
   * Login with email and password
   */
  async login(data: LoginData): Promise<AuthResponse> {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      data.email,
      data.password
    );
    
    const user = firebaseUserToUser(userCredential.user);
    const token = await userCredential.user.getIdToken();
    
    // Cache user data
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    
    return { user, token };
  },

  /**
   * Sign in with Google
   */
  async loginWithGoogle(): Promise<AuthResponse> {
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    
    const user = firebaseUserToUser(userCredential.user);
    const token = await userCredential.user.getIdToken();
    
    // Cache user data
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    
    return { user, token };
  },

  /**
   * Logout
   */
  async logout(): Promise<void> {
    await signOut(auth);
    localStorage.removeItem(USER_STORAGE_KEY);
  },

  /**
   * Get current user (from Firebase auth state)
   */
  async getCurrentUser(): Promise<User | null> {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        unsubscribe();
        if (firebaseUser) {
          const user = firebaseUserToUser(firebaseUser);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
          resolve(user);
        } else {
          localStorage.removeItem(USER_STORAGE_KEY);
          resolve(null);
        }
      });
    });
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!auth.currentUser;
  },

  /**
   * Subscribe to auth state changes
   */
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        callback(firebaseUserToUser(firebaseUser));
      } else {
        callback(null);
      }
    });
  },
};

