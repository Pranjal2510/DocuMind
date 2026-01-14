import { SignUpData, LoginData, AuthResponse, User } from '@/types/auth';

// API Base URL - Update this to match your backend server
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Storage keys for token and user data
const STORAGE_KEY = 'documind_auth_token';
const USER_STORAGE_KEY = 'documind_user';

// Helper function to make API requests
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem(STORAGE_KEY);
  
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
    throw new Error(data.error || 'An error occurred');
  }

  return data;
}

export const authApi = {
  async signUp(data: SignUpData): Promise<AuthResponse> {
    const response = await apiRequest<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Store token and user data
    localStorage.setItem(STORAGE_KEY, response.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));

    return response;
  },

  async login(data: LoginData): Promise<AuthResponse> {
    const response = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Store token and user data
    localStorage.setItem(STORAGE_KEY, response.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));

    return response;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      // Even if the API call fails, clear local storage
      console.error('Logout error:', error);
    } finally {
      // Always clear local storage
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  },

  async getCurrentUser(): Promise<User | null> {
    const userStr = localStorage.getItem(USER_STORAGE_KEY);
    const token = localStorage.getItem(STORAGE_KEY);

    if (!userStr || !token) {
      return null;
    }

    try {
      // Verify token is still valid by fetching current user from API
      const user = await apiRequest<{ user: User }>('/auth/me');
      // Update stored user data
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user.user));
      return user.user;
    } catch (error) {
      // Token is invalid, clear storage
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem(STORAGE_KEY);
  },
};

