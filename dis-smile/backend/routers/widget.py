"""
Widget router for external clinic integration
Allows clinics to embed Dentalux smile simulator on their websites
"""
import os
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session

from database import get_db
from models import User, ProcessedImage
# from routers.auth import get_user_from_api_key  <-- Removed faulty import

async def get_user_from_api_key_direct(api_key: str, db: Session) -> Optional[User]:
    """Direct API key validation for widget"""
    try:
        # API key format: dentalux_key_<user_id>_<email_prefix> veya dentalux_live_key_12345
        if api_key == "dentalux_live_key_12345":
            # Admin key
            user = db.query(User).filter(User.id == 1).first()
            return user
        elif api_key.startswith("dentalux_key_"):
            # User key: dentalux_key_<user_id>_<email_prefix>
            parts = api_key.split("_")
            if len(parts) >= 3:
                user_id = int(parts[2])
                user = db.query(User).filter(User.id == user_id).first()
                return user
        return None
    except Exception as e:
        print(f"❌ API key validation error: {e}")
        return None
from core.generative_dental import GenerativeDentalProcessor
from core.image_processing import FaceProcessor

router = APIRouter(tags=["widget"])

@router.options("/process")
async def widget_process_options():
    """Handle CORS preflight for widget process endpoint"""
    return {"message": "CORS preflight OK"}

@router.post("/process")
async def process_widget_image(
    file: UploadFile = File(...),
    shade: str = Form(default="Natural"),
    # Hem 'apiKey' (frontend standardı) hem 'api_key' (python standardı) kabul et:
    api_key: str = Query(..., alias="apiKey"),
    db: Session = Depends(get_db)
):
    """
    Process smile image for widget integration
    Uses API Key authentication instead of session tokens
    """
    try:
        # API Key ile kullanıcıyı bul
        user = await get_user_from_api_key_direct(api_key, db)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid API key")
            
        print(f"🎯 [WIDGET] İşlem başladı - Kullanıcı: {user.email}")
        print(f"🎯 [WIDGET] API Key: {api_key[:10]}...")
        print(f"🎯 [WIDGET] Seçilen ton: {shade}")
        print(f"🎯 [WIDGET] Mevcut kredi: {user.credits}")
        
        # Validate file type
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")
        
        # Create uploads directory
        upload_dir = os.path.join(os.getcwd(), "uploads")
        os.makedirs(upload_dir, exist_ok=True)
        
        # Generate unique filenames
        file_id = uuid.uuid4().hex[:8]
        original_filename = f"widget_original_{file_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
        processed_filename = f"widget_processed_{file_id}_{shade.lower()}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
        
        original_path = os.path.join(upload_dir, original_filename)
        processed_path = os.path.join(upload_dir, processed_filename)
        
        # Save original file
        with open(original_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        print(f"✅ [WIDGET] Orijinal dosya kaydedildi: {original_filename}")
        
        # Initialize processors
        face_processor = FaceProcessor()
        dental_ai = GenerativeDentalProcessor()
        
        # Process image with AI
        print(f"🤖 [WIDGET] AI işleme başlıyor...")
        
        # Generate smile with selected shade
        result = dental_ai.generate_new_smile_cloud(
            image_path=original_path,
            shade=shade
        )
        
        if not result.get("success"):
            raise HTTPException(status_code=500, detail=f"AI processing failed: {result.get('message', 'Unknown error')}")
        
        # Save processed image
        if result.get("output_path"):
            # Copy AI result to our naming convention
            import shutil
            shutil.copy2(result["output_path"], processed_path)
        else:
            raise HTTPException(status_code=500, detail="AI processing did not return processed image")
        
        print(f"✅ [WIDGET] İşlenmiş dosya kaydedildi: {processed_filename}")
        
        # Deduct credit from user (raw SQL for consistency)
        from sqlalchemy import text
        db.execute(text("UPDATE users SET credits = credits - 1 WHERE id = :user_id"), {"user_id": user.id})
        user.credits -= 1  # Update local object too
        db.commit()
        
        print(f"💰 [WIDGET] Kredi düşüldü. Kalan: {user.credits}")
        
        # Save to database
        processed_record = ProcessedImage(
            user_id=user.id,
            original_path=original_filename,
            processed_path=processed_filename,
            shade=shade,
            ai_report=result.get("method", f"Widget processing: {shade} tone applied via API")
        )
        
        db.add(processed_record)
        db.commit()
        db.refresh(processed_record)
        
        print(f"✅ [WIDGET] Veritabanı kaydı oluşturuldu: ID {processed_record.id}")
        
        # Return widget-friendly response
        return {
            "success": True,
            "message": "Image processed successfully",
            "data": {
                "id": processed_record.id,
                "original_image": f"/uploads/{original_filename}",
                "processed_image": f"/uploads/{processed_filename}",
                "shade": shade,
                "credits_remaining": user.credits,
                "processing_time": result.get("processing_time", "N/A"),
                "ai_report": result.get("method", "Processing completed successfully")
            }
        }
        
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        print(f"❌ [WIDGET] Beklenmeyen hata: {str(e)}")
        # Rollback any database changes
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@router.get("/health")
async def widget_health_check():
    """Health check endpoint for widget service"""
    return {
        "status": "healthy",
        "service": "dentalux-widget",
        "version": "1.0.0",
        "message": "Widget service is running"
    }