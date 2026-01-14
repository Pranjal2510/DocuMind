"""Authentication endpoints."""
import logging
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import uuid

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory user storage (replace with database in production)
users_db: dict[str, dict] = {}


class SignUpRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    createdAt: str


class AuthResponse(BaseModel):
    user: UserResponse
    token: str


@router.post("/signup", response_model=AuthResponse)
async def signup(request: SignUpRequest):
    """Create a new user account."""
    # Check if user already exists
    for user_id, user_data in users_db.items():
        if user_data["email"].lower() == request.email.lower():
            raise HTTPException(status_code=409, detail="User with this email already exists")
    
    # Create new user
    user_id = str(uuid.uuid4())
    token = f"token_{user_id}_{uuid.uuid4().hex[:8]}"
    
    user_data = {
        "id": user_id,
        "name": request.name,
        "email": request.email,
        "password": request.password,  # In production, hash this!
        "createdAt": datetime.now().isoformat(),
    }
    
    users_db[user_id] = user_data
    
    logger.info(f"New user created: {request.email}")
    
    return AuthResponse(
        user=UserResponse(
            id=user_id,
            name=request.name,
            email=request.email,
            createdAt=user_data["createdAt"],
        ),
        token=token,
    )


@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest):
    """Login with email and password."""
    # Find user by email
    user_data = None
    user_id = None
    
    for uid, data in users_db.items():
        if data["email"].lower() == request.email.lower():
            user_data = data
            user_id = uid
            break
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check password (in production, use bcrypt)
    if user_data["password"] != request.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Generate token
    token = f"token_{user_id}_{uuid.uuid4().hex[:8]}"
    
    logger.info(f"User logged in: {request.email}")
    
    return AuthResponse(
        user=UserResponse(
            id=user_id,
            name=user_data["name"],
            email=user_data["email"],
            createdAt=user_data["createdAt"],
        ),
        token=token,
    )


@router.get("/me", response_model=UserResponse)
async def get_current_user(authorization: Optional[str] = Header(None, alias="Authorization")):
    """Get current user (requires authentication)."""
    # Get token from Authorization header
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    
    token = authorization.replace("Bearer ", "")
    
    # Simple token lookup (in production, use JWT verification)
    # Extract user_id from token format: token_{user_id}_{random}
    if not token.startswith("token_"):
        raise HTTPException(status_code=401, detail="Invalid token")
    
    # Find user by extracting user_id from token
    # This is simplified - in production use proper JWT
    parts = token.split("_")
    if len(parts) < 2:
        raise HTTPException(status_code=401, detail="Invalid token format")
    
    user_id = parts[1] if len(parts) > 1 else None
    
    if not user_id or user_id not in users_db:
        raise HTTPException(status_code=401, detail="User not found")
    
    user_data = users_db[user_id]
    
    return UserResponse(
        id=user_id,
        name=user_data["name"],
        email=user_data["email"],
        createdAt=user_data["createdAt"],
    )


@router.post("/logout")
async def logout():
    """Logout (client-side token removal)."""
    return {"message": "Logged out successfully"}

