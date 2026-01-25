"""Authentication endpoints with Firebase support."""
import logging
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

from src.services.firebase_auth import verify_firebase_token, get_firebase_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


class UserResponse(BaseModel):
    """User response model."""
    id: str
    name: str
    email: str
    createdAt: str
    emailVerified: bool = False
    photoUrl: Optional[str] = None


class FirebaseUser(BaseModel):
    """Firebase user data extracted from token."""
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    picture: Optional[str] = None
    email_verified: bool = False


async def get_current_firebase_user(
    authorization: Optional[str] = Header(None, alias="Authorization")
) -> FirebaseUser:
    """Dependency to get and verify the current Firebase user.
    
    Use this as a dependency in protected endpoints:
        @router.get("/protected")
        async def protected_route(user: FirebaseUser = Depends(get_current_firebase_user)):
            return {"message": f"Hello {user.email}"}
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401, 
            detail="Authentication required. Please provide a valid Firebase ID token."
        )
    
    token = authorization.replace("Bearer ", "")
    
    # Verify Firebase token
    decoded_token = verify_firebase_token(token)
    
    if not decoded_token:
        raise HTTPException(
            status_code=401, 
            detail="Invalid or expired token. Please sign in again."
        )
    
    return FirebaseUser(
        uid=decoded_token.get("uid", ""),
        email=decoded_token.get("email"),
        name=decoded_token.get("name"),
        picture=decoded_token.get("picture"),
        email_verified=decoded_token.get("email_verified", False),
    )


@router.get("/me", response_model=UserResponse)
async def get_current_user(
    user: FirebaseUser = Depends(get_current_firebase_user)
):
    """Get current authenticated user info.
    
    Requires a valid Firebase ID token in the Authorization header.
    """
    # Get additional user info from Firebase if needed
    firebase_user = get_firebase_user(user.uid)
    
    created_at = datetime.now().isoformat()
    if firebase_user and firebase_user.get("created_at"):
        # Convert timestamp to ISO format
        created_at = datetime.fromtimestamp(
            firebase_user["created_at"] / 1000
        ).isoformat()
    
    return UserResponse(
        id=user.uid,
        name=user.name or user.email.split("@")[0] if user.email else "User",
        email=user.email or "",
        createdAt=created_at,
        emailVerified=user.email_verified,
        photoUrl=user.picture,
    )


@router.post("/verify-token")
async def verify_token(
    user: FirebaseUser = Depends(get_current_firebase_user)
):
    """Verify if a Firebase token is valid.
    
    Returns user info if token is valid, 401 if invalid.
    """
    return {
        "valid": True,
        "uid": user.uid,
        "email": user.email,
        "emailVerified": user.email_verified,
    }


@router.post("/logout")
async def logout():
    """Logout endpoint (client-side operation for Firebase).
    
    Note: With Firebase, logout is primarily handled client-side.
    This endpoint exists for API consistency and can be used for
    server-side cleanup if needed (e.g., invalidating sessions).
    """
    return {"message": "Logged out successfully"}

