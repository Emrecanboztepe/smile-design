"""
Async authentication router for user registration, login, and OAuth
"""
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from slowapi import Limiter
from slowapi.util import get_remote_address

from database import get_db
from models import User
from schemas import UserRegistration, UserLogin, GoogleOAuthData, UserResponse, TokenResponse
from auth import verify_password, get_password_hash, create_access_token, create_session_data, get_current_user

router = APIRouter(tags=["authentication"])
security = HTTPBearer()
limiter = Limiter(key_func=get_remote_address)


async def get_user_by_email(db, email: str) -> Optional[User]:
    """Get user by email (async)"""
    result = await db.execute(select(User).filter(User.email == email))
    return result.scalar_one_or_none()


@router.post("/register", response_model=TokenResponse)
@limiter.limit("3/minute")
async def register_user(
    request: Request,
    user_data: UserRegistration,
    db = Depends(get_db)
):
    """Register a new user (async)"""
    try:
        # Check if user already exists
        existing_user = await get_user_by_email(db, user_data.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Generate verification token
        import uuid
        from datetime import timedelta
        verification_token = str(uuid.uuid4())
        
        # Create new user
        hashed_password = get_password_hash(user_data.password)
        new_user = User(
            email=user_data.email,
            full_name=user_data.full_name,
            password_hash=hashed_password,
            credits=2,  # Default 2 credits
            is_premium=False,
            provider='credentials',
            role='user',
            account_type=user_data.account_type if hasattr(user_data, 'account_type') else 'individual',
            phone=user_data.phone if hasattr(user_data, 'phone') else None,
            tax_number=user_data.tax_number if hasattr(user_data, 'tax_number') else None,
            company_name=user_data.company_name if hasattr(user_data, 'company_name') else None,
            is_verified=False,
            verification_token=verification_token,
            verification_token_expires_at=datetime.utcnow() + timedelta(hours=24)
        )
        
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
        
        # Send verification email
        try:
            from utils.email import send_verification_email
            send_verification_email(new_user.email, verification_token)
        except Exception as e:
            print(f"Failed to send email: {e}")
            # Don't fail registration if email fails
        
        # Create access token
        session_data = create_session_data(new_user)
        access_token = create_access_token(data=session_data)
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse.model_validate(new_user)
        )
        
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )


@router.get("/verify-email")
async def verify_email(token: str, db = Depends(get_db)):
    """Verify user email address (async)"""
    try:
        # Find user by token
        result = await db.execute(select(User).filter(User.verification_token == token))
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification token"
            )
            
        if user.is_verified:
            return {"message": "Email already verified"}
            
        if user.verification_token_expires_at and user.verification_token_expires_at < datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verification token expired"
            )
            
        # Verify user
        user.is_verified = True
        user.verification_token = None
        user.verification_token_expires_at = None
        user.credits += 5  # Bonus 5 credits for verifying email!
        
        await db.commit()
        
        return {"message": "Email verified successfully. 5 bonus credits added!"}
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Verification failed: {str(e)}"
        )


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
async def login_user(
    request: Request,
    user_data: UserLogin,
    db = Depends(get_db)
):
    """Authenticate user and return token (async)"""
    try:
        user = await get_user_by_email(db, user_data.email)
        
        if not user or not user.password_hash:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials"
            )
        
        if not verify_password(user_data.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials"
            )
        
        # Update last login
        user.last_login = datetime.utcnow()
        await db.commit()
        
        # Create access token
        session_data = create_session_data(user)
        access_token = create_access_token(data=session_data)
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse.model_validate(user)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed"
        )


@router.post("/oauth/google", response_model=TokenResponse)
@limiter.limit("10/minute")
async def google_oauth_login(
    request: Request,
    oauth_data: GoogleOAuthData,
    db = Depends(get_db)
):
    """Handle Google OAuth login/registration (async)"""
    try:
        # Check if user exists
        user = await get_user_by_email(db, oauth_data.email)
        
        if user:
            # Update existing user
            user.full_name = oauth_data.full_name
            user.avatar_url = oauth_data.avatar_url
            user.provider = 'google'
            user.last_login = datetime.utcnow()
        else:
            # Create new user from Google OAuth
            user = User(
                email=oauth_data.email,
                full_name=oauth_data.full_name,
                avatar_url=oauth_data.avatar_url,
                credits=2,
                is_premium=False,
                provider='google',
                role='user',
                is_verified=True  # Google users are automatically verified
            )
            db.add(user)
        
        await db.commit()
        await db.refresh(user)
        
        # Create access token
        session_data = create_session_data(user)
        access_token = create_access_token(data=session_data)
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse.model_validate(user)
        )
        
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error processing OAuth data"
        )
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"OAuth failed: {str(e)}"
        )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return UserResponse.model_validate(current_user)


@router.get("/validate")
async def validate_token(current_user: User = Depends(get_current_user)):
    """Validate authentication token"""
    return {
        "valid": True,
        "user_id": current_user.id,
        "email": current_user.email,
        "role": current_user.role,
        "is_verified": getattr(current_user, 'is_verified', False)
    }


@router.post("/logout")
async def logout(
    request: Request,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Logout user (blacklist current token)
    """
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return {"message": "Already logged out"}
            
        token = auth_header.split(" ")[1]
        
        # Get expiration from token payload
        from auth import verify_token, blacklist_token
        payload = verify_token(token)
        exp_timestamp = payload.get("exp")
        
        if exp_timestamp:
            expires_at = datetime.fromtimestamp(exp_timestamp)
            await blacklist_token(token, expires_at, db)
            
        return {"message": "Successfully logged out"}
        
    except Exception as e:
        # Logout should succeed even if there's a minor error
        print(f"Logout error: {e}")
        return {"message": "Successfully logged out"}