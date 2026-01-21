"""
Async authentication utilities for Dentalux SaaS platform
"""
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from config import settings

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings - Using centralized config
SECRET_KEY = settings.secret_key
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = settings.access_token_expire_minutes

# Security scheme
security = HTTPBearer()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """Hash a password"""
    # Truncate password to 72 bytes for bcrypt compatibility
    if len(password.encode('utf-8')) > 72:
        password = password.encode('utf-8')[:72].decode('utf-8', errors='ignore')
    return pwd_context.hash(password)

def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token with enhanced session data"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Add expiration and issued at timestamps
    to_encode.update({
        "exp": expire,
        "iat": datetime.utcnow(),
        "type": "access_token"
    })
    
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> Dict[str, Any]:
    """Verify and decode a JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

def create_session_data(user) -> Dict[str, Any]:
    """Create enhanced session data for NextAuth compatibility"""
    return {
        "sub": user.email,  # Subject (email) for JWT standard
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "credits": user.credits,
        "role": user.role,
        "is_premium": user.is_premium,
        "provider": user.provider,
        "avatar_url": user.avatar_url
    }

def refresh_session_token(user) -> str:
    """Create a new token with updated session data (e.g., after credit changes)"""
    session_data = create_session_data(user)
    return create_access_token(data=session_data)


async def blacklist_token(token: str, expires_at: datetime, db):
    """Add token to blacklist"""
    from models import BlacklistedToken
    try:
        blacklisted = BlacklistedToken(token=token, expires_at=expires_at)
        db.add(blacklisted)
        await db.commit()
    except Exception:
        await db.rollback()
        # Token might already be blacklisted, ignore


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db = Depends(lambda: __import__('database').get_db())
):
    """
    Async dependency to get the current authenticated user from JWT token
    """
    from models import User, BlacklistedToken
    
    try:
        token = credentials.credentials
        
        # Check if token is blacklisted
        blacklist_check = await db.execute(
            select(BlacklistedToken).filter(BlacklistedToken.token == token)
        )
        if blacklist_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been invalidated (logged out)",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Verify and decode the token
        payload = verify_token(token)
        
        # Extract user email from token
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Get user from database (async)
        result = await db.execute(select(User).filter(User.email == email))
        user = result.scalar_one_or_none()
        
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Update last login
        user.last_login = datetime.utcnow()
        await db.commit()
        
        return user
        
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def require_admin(current_user = Depends(get_current_user)):
    """
    Async dependency to require admin role
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return current_user


async def get_user_from_api_key(api_key: str, db):
    """
    Get user from API key for widget authentication (async)
    """
    from models import User
    
    try:
        # Get user by API key
        result = await db.execute(select(User).filter(User.api_key == api_key))
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid API key"
            )
        
        # Check credits
        if user.credits < 1:
            raise HTTPException(
                status_code=402,
                detail="Insufficient credits"
            )
        
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key validation failed"
        )
