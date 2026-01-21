"""
Async gallery router for image management
"""
import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import select, desc
from typing import List

from database import get_db
from models import User, ProcessedImage
from schemas import GalleryResponse, ProcessedImageResponse
from auth import get_current_user

router = APIRouter(tags=["gallery"])


@router.get("", response_model=GalleryResponse)
async def get_gallery(
    current_user: User = Depends(get_current_user), 
    db = Depends(get_db)
):
    """
    Get user's image gallery (async)
    Only shows images that exist on disk
    """
    # Get user's images
    result = await db.execute(
        select(ProcessedImage)
        .filter(ProcessedImage.user_id == current_user.id)
        .order_by(desc(ProcessedImage.created_at))
    )
    images = result.scalars().all()
    
    valid_images = []
    images_to_delete = []
    
    for img in images:
        # Build file paths
        orig_path = os.path.join("uploads", img.original_path) if img.original_path else None
        proc_path = os.path.join("uploads", img.processed_path) if img.processed_path else None
        
        # Check if files exist
        if orig_path and os.path.exists(orig_path):
            original_url = f"http://localhost:8001/uploads/{img.original_path}"
            processed_url = None
            
            if proc_path and os.path.exists(proc_path):
                processed_url = f"http://localhost:8001/uploads/{img.processed_path}"
            
            image_response = ProcessedImageResponse(
                id=img.id,
                user_id=img.user_id,
                original_path=original_url,
                processed_path=processed_url,
                shade=img.shade,
                ai_report=img.ai_report,
                created_at=img.created_at,
                days_until_deletion=None
            )
            
            valid_images.append(image_response)
        else:
            # Mark for deletion if file doesn't exist
            images_to_delete.append(img)
    
    # Delete invalid images
    for img in images_to_delete:
        await db.delete(img)
    
    if images_to_delete:
        await db.commit()
    
    return GalleryResponse(
        images=valid_images,
        total_count=len(valid_images),
        is_premium=current_user.is_premium if hasattr(current_user, 'is_premium') else False,
        retention_message="Only existing files are shown."
    )


@router.get("/download/{image_id}")
async def download_image(
    image_id: int,
    image_type: str = "processed",
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Download user's image (async)
    """
    # Get image and verify ownership
    result = await db.execute(
        select(ProcessedImage).filter(
            ProcessedImage.id == image_id,
            ProcessedImage.user_id == current_user.id
        )
    )
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    # Determine which image to download
    if image_type == "original":
        filename = image.original_path
        display_name = f"original_{image.id}.jpg"
    else:
        filename = image.processed_path
        display_name = f"processed_{image.id}_{image.shade}.jpg"
    
    if not filename:
        raise HTTPException(status_code=404, detail="Image file not found")
    
    file_path = os.path.join("uploads", filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image file not found on disk")
    
    return FileResponse(
        path=file_path,
        filename=display_name,
        media_type='image/jpeg'
    )


@router.get("/details/{image_id}")
async def get_image_details(
    image_id: int,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Get image details (async)
    """
    result = await db.execute(
        select(ProcessedImage).filter(
            ProcessedImage.id == image_id,
            ProcessedImage.user_id == current_user.id
        )
    )
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    # Get file sizes
    orig_size = None
    proc_size = None
    
    if image.original_path:
        orig_path = os.path.join("uploads", image.original_path)
        if os.path.exists(orig_path):
            orig_size = os.path.getsize(orig_path)
    
    if image.processed_path:
        proc_path = os.path.join("uploads", image.processed_path)
        if os.path.exists(proc_path):
            proc_size = os.path.getsize(proc_path)
    
    return {
        "id": image.id,
        "shade": image.shade,
        "ai_report": image.ai_report,
        "created_at": image.created_at,
        "original_path": f"http://localhost:8001/uploads/{image.original_path}" if image.original_path else None,
        "processed_path": f"http://localhost:8001/uploads/{image.processed_path}" if image.processed_path else None,
        "original_size_bytes": orig_size,
        "processed_size_bytes": proc_size,
        "original_size_mb": round(orig_size / 1024 / 1024, 2) if orig_size else None,
        "processed_size_mb": round(proc_size / 1024 / 1024, 2) if proc_size else None
    }