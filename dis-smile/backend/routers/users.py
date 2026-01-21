"""
Async user management endpoints for Dentalux SaaS platform
"""
import os
import shutil
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.security import HTTPBearer
from sqlalchemy import select
from pydantic import BaseModel
from passlib.context import CryptContext

from database import get_db
from models import User, ProcessedImage
from auth import get_current_user

router = APIRouter(tags=["users"])
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# Pydantic models
class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    account_type: Optional[str] = None
    company_name: Optional[str] = None
    tax_number: Optional[str] = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


class ProfileResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str]
    account_type: str
    company_name: Optional[str]
    tax_number: Optional[str]
    avatar_url: Optional[str]
    credits: int
    is_premium: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


@router.get("/profile", response_model=ProfileResponse)
async def get_profile(
    current_user: User = Depends(get_current_user)
):
    """Get current user profile"""
    return current_user


@router.put("/profile", response_model=ProfileResponse)
async def update_profile(
    profile_data: ProfileUpdateRequest,
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update user profile information (async)"""
    try:
        # Update fields if provided
        if profile_data.full_name is not None:
            current_user.full_name = profile_data.full_name
        
        if profile_data.phone is not None:
            current_user.phone = profile_data.phone
        
        if profile_data.account_type is not None:
            if profile_data.account_type not in ["individual", "corporate"]:
                raise HTTPException(status_code=400, detail="Invalid account type")
            current_user.account_type = profile_data.account_type
        
        if profile_data.company_name is not None:
            current_user.company_name = profile_data.company_name
        
        if profile_data.tax_number is not None:
            current_user.tax_number = profile_data.tax_number
        
        current_user.updated_at = datetime.utcnow()
        
        await db.commit()
        await db.refresh(current_user)
        
        return current_user
        
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Profile update failed: {str(e)}")


@router.put("/change-password")
async def change_password(
    password_data: PasswordChangeRequest,
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Change user password with current password verification (async)"""
    try:
        # Verify current password
        if not current_user.password_hash:
            raise HTTPException(status_code=400, detail="Password change not available for OAuth users")
        
        if not pwd_context.verify(password_data.current_password, current_user.password_hash):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        
        # Validate new password
        if len(password_data.new_password) < 6:
            raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
        
        # Update password
        current_user.password_hash = pwd_context.hash(password_data.new_password)
        current_user.updated_at = datetime.utcnow()
        
        await db.commit()
        
        return {"message": "Password changed successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Password change failed: {str(e)}")


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Upload user avatar image (async)"""
    try:
        # Validate file type
        if not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Validate file size (max 5MB)
        content = await file.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size must be less than 5MB")
        
        # Create uploads directory if it doesn't exist
        upload_dir = "uploads/avatars"
        os.makedirs(upload_dir, exist_ok=True)
        
        # Generate unique filename
        file_extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
        filename = f"avatar_{current_user.id}_{int(datetime.utcnow().timestamp())}.{file_extension}"
        file_path = os.path.join(upload_dir, filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            buffer.write(content)
        
        # Update user avatar URL
        avatar_url = f"/uploads/avatars/{filename}"
        current_user.avatar_url = avatar_url
        current_user.updated_at = datetime.utcnow()
        
        await db.commit()
        
        return {
            "message": "Avatar uploaded successfully",
            "avatar_url": avatar_url
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Avatar upload failed: {str(e)}")


@router.get("/history")
async def get_user_history(
    limit: int = 20,
    offset: int = 0,
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's processing history (async)"""
    try:
        # Get user's processed images (async)
        result = await db.execute(
            select(ProcessedImage)
            .filter(ProcessedImage.user_id == current_user.id)
            .order_by(ProcessedImage.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        images = result.scalars().all()
        
        # Format response
        history = []
        for img in images:
            history.append({
                "id": img.id,
                "shade": img.shade,
                "created_at": img.created_at,
                "original_path": img.original_path,
                "processed_path": img.processed_path,
                "ai_report": img.ai_report
            })
        
        return {
            "history": history,
            "total": len(history),
            "offset": offset,
            "limit": limit
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get history: {str(e)}")