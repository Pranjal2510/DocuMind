"""Firebase Admin SDK integration for token verification."""
import os
import json
import logging
from typing import Optional
from pathlib import Path

import firebase_admin
from firebase_admin import credentials, auth as firebase_auth

logger = logging.getLogger(__name__)

# Firebase Admin SDK initialization
_firebase_app = None


def initialize_firebase() -> bool:
    """Initialize Firebase Admin SDK.
    
    Returns:
        True if initialization successful, False otherwise.
    """
    global _firebase_app
    
    if _firebase_app is not None:
        return True
    
    try:
        # Option 1: Use service account JSON file
        service_account_path = os.getenv(
            'FIREBASE_SERVICE_ACCOUNT_PATH',
            'firebase-service-account.json'
        )
        
        if Path(service_account_path).exists():
            cred = credentials.Certificate(service_account_path)
            _firebase_app = firebase_admin.initialize_app(cred)
            logger.info("Firebase initialized with service account file")
            return True
        
        # Option 2: Use service account JSON from environment variable
        service_account_json = os.getenv('FIREBASE_SERVICE_ACCOUNT_JSON')
        if service_account_json:
            service_account_dict = json.loads(service_account_json)
            cred = credentials.Certificate(service_account_dict)
            _firebase_app = firebase_admin.initialize_app(cred)
            logger.info("Firebase initialized with service account JSON env var")
            return True
        
        # Option 3: Use individual environment variables
        project_id = os.getenv('FIREBASE_PROJECT_ID')
        if project_id:
            # Use Application Default Credentials with project ID
            _firebase_app = firebase_admin.initialize_app(options={
                'projectId': project_id
            })
            logger.info("Firebase initialized with project ID")
            return True
        
        logger.warning(
            "Firebase not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH, "
            "FIREBASE_SERVICE_ACCOUNT_JSON, or FIREBASE_PROJECT_ID"
        )
        return False
        
    except Exception as e:
        logger.error(f"Failed to initialize Firebase: {e}")
        return False


def verify_firebase_token(id_token: str) -> Optional[dict]:
    """Verify a Firebase ID token and return the decoded token.
    
    Args:
        id_token: The Firebase ID token from the client.
        
    Returns:
        Decoded token dict with user info, or None if invalid.
    """
    if not initialize_firebase():
        logger.error("Firebase not initialized, cannot verify token")
        return None
    
    try:
        # Verify the ID token
        decoded_token = firebase_auth.verify_id_token(id_token)
        return decoded_token
    except firebase_auth.ExpiredIdTokenError:
        logger.warning("Firebase token has expired")
        return None
    except firebase_auth.InvalidIdTokenError as e:
        logger.warning(f"Invalid Firebase token: {e}")
        return None
    except firebase_auth.RevokedIdTokenError:
        logger.warning("Firebase token has been revoked")
        return None
    except Exception as e:
        logger.error(f"Error verifying Firebase token: {e}")
        return None


def get_firebase_user(uid: str) -> Optional[dict]:
    """Get user info from Firebase by UID.
    
    Args:
        uid: The Firebase user UID.
        
    Returns:
        User info dict or None if not found.
    """
    if not initialize_firebase():
        return None
    
    try:
        user = firebase_auth.get_user(uid)
        return {
            'uid': user.uid,
            'email': user.email,
            'display_name': user.display_name,
            'photo_url': user.photo_url,
            'email_verified': user.email_verified,
            'disabled': user.disabled,
            'created_at': user.user_metadata.creation_timestamp,
        }
    except firebase_auth.UserNotFoundError:
        logger.warning(f"Firebase user not found: {uid}")
        return None
    except Exception as e:
        logger.error(f"Error getting Firebase user: {e}")
        return None
