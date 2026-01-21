"""
Smile processing router with AI integration and credit system
"""
import os
import tempfile
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Request
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from slowapi import Limiter
from slowapi.util import get_remote_address
import logging

from database import get_db
from models import User, ProcessedImage
from schemas import SmileProcessingResponse
from auth import get_current_user
from error_handlers import ErrorHandler, raise_insufficient_credits_error, raise_processing_error

# Import AI core modules
from core.image_processing import FaceProcessor
from core.generative_dental import GenerativeDentalProcessor
from core.analysis import DentalAnalysisProcessor

router = APIRouter(tags=["smile-processing"])
logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address)

# Initialize AI processors (singleton pattern)
face_processor = None
dental_processor = None
analysis_processor = None

def get_face_processor():
    """Get or initialize face processor"""
    global face_processor
    if face_processor is None:
        face_processor = FaceProcessor()
    return face_processor

def get_dental_processor():
    """Get or initialize dental processor"""
    global dental_processor
    if dental_processor is None:
        # Cloud-native mode with Replicate API
        dental_processor = GenerativeDentalProcessor()
    return dental_processor

def get_analysis_processor():
    """Get or initialize analysis processor"""
    global analysis_processor
    if analysis_processor is None:
        analysis_processor = DentalAnalysisProcessor()
    return analysis_processor

@router.post("/generate-smile", response_model=SmileProcessingResponse)
@limiter.limit("10/hour")  # Max 10 AI generations per hour per IP
async def generate_smile(
    request: Request,
    file: UploadFile = File(...),
    shade: str = Form(default="Natural"),
    style: str = Form(default="natural"),  # AGRESIF GÜZELLEŞTİRME için style parametresi
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generate smile makeover with full AI processing pipeline
    
    Flow:
    1. Check user credits (≥1)
    2. Save uploaded image temporarily
    3. Process with MediaPipe (face detection + masking)
    4. Generate with SDXL (inpainting)
    5. Save result and create database record
    6. Deduct credit and return result
    """
    request_id = ErrorHandler.generate_request_id()
    temp_files = []  # Track temp files for cleanup
    
    try:
        # Step 1: Check credits
        if current_user.credits < 1:
            raise_insufficient_credits_error(
                current_credits=current_user.credits,
                required_credits=1
            )
        
        # Step 2: Validate and save uploaded file
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(
                status_code=400,
                detail="Invalid file type. Please upload an image file."
            )
        
        # Save uploaded file to uploads directory
        UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
        
        original_filename = f"upload_{uuid.uuid4().hex[:8]}_{file.filename}"
        original_path = os.path.join(UPLOAD_DIR, original_filename)
        temp_files.append(original_path)
        
        with open(original_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        logger.info(f"Uploaded file saved: {original_path}")
        
        # Step 3: AI İşleme (Basitleştirilmiş)
        dental_proc = get_dental_processor()
        
        # AI İşlemi - Demo Mode
        try:
            logger.info(f"🚀 AI İşleme başlatılıyor: shade={shade}, style={style}")
            
            # Demo AI işleme - Gerçek AI kullan (Demo Modu KAPALI)
            result = dental_proc.generate_new_smile_cloud(
                original_path, 
                None, 
                shade, 
                style
            )
            
            # Sonuç kontrolü
            if not result or not isinstance(result, dict) or not result.get("success"):
                logger.warning("⚠️ AI işlemi başarısız")
                raise HTTPException(
                    status_code=500,
                    detail="AI processing failed. Please try again."
                )
            
            # Sonuç dosya yolunu al
            if "output_path" in result:
                processed_filename = os.path.basename(result["output_path"])
            else:
                raise ValueError("No valid output found in result")
            
            logger.info(f"✅ AI işleme başarılı: {processed_filename}")
            
        except HTTPException:
            raise
        except Exception as ai_error:
            logger.error(f"❌ AI işleme hatası: {ai_error}")
            raise HTTPException(
                status_code=500,
                detail="AI processing failed. Please try again with a different image."
            )
        
        # Step 4: AI başarılı oldu, şimdi krediyi düş ve kaydet
        try:
            current_user.credits -= 1
            
            # Step 5: Create database record
            processed_image = ProcessedImage(
                user_id=current_user.id,
                original_path=original_filename,  # Store filename only
                processed_path=processed_filename,  # Store filename only
                shade=shade,
                ai_report=f"AI İşleme: {shade} diş tonu uygulandı - {result.get('method', 'Gerçek AI')} kullanıldı"
            )
            db.add(processed_image)
            
            # Commit all changes atomically
            db.commit()
            
        except Exception as db_error:
            # Hata olursa rollback yap (Kredi yanmasın)
            db.rollback()
            logger.error(f"❌ Veritabanı hatası: {db_error}")
            raise HTTPException(
                status_code=500,
                detail="Database error. Your credits have been preserved."
            )
        
        logger.info(f"✅ Smile processing completed for user {current_user.id}")
        
        # Tam URL oluştur (Frontend için)
        full_url = f"http://localhost:8001/uploads/{processed_filename}"
        original_url = f"http://localhost:8001/uploads/{original_filename}"
        
        # JSON yanıt yapısını garantile
        from fastapi.responses import JSONResponse
        return JSONResponse(content={
            "success": True,
            "processed_image": full_url,
            "original_image": original_url,
            "image_base64": result.get("image_base64"),  # Base64 encoded image for frontend
            "shade": shade,
            "remaining_credits": current_user.credits,
            "message": "Gülüş analizi başarıyla tamamlandı!",
            "ai_method": result.get("method", "AI Processing")  # Which AI engine was used
        })
        
    except HTTPException:
        # Re-raise HTTP exceptions (validation errors)
        raise
    except SQLAlchemyError as db_error:
        # Database error - rollback credits
        db.rollback()
        ErrorHandler.log_error(db_error, request_id, {
            "user_id": current_user.id,
            "operation": "smile_processing",
            "shade": shade
        })
        raise_processing_error(
            message="Database error occurred while processing your smile. Your credits have been preserved.",
            error_code="SMILE_PROCESSING_DB_ERROR"
        )
    except Exception as processing_error:
        # AI processing error - rollback credits
        db.rollback()
        ErrorHandler.log_error(processing_error, request_id, {
            "user_id": current_user.id,
            "operation": "smile_processing",
            "shade": shade
        })
        raise_processing_error(
            message="AI processing failed due to a technical issue. Your credits have been preserved. Please try again.",
            error_code="SMILE_PROCESSING_ERROR"
        )
    finally:
        # Only cleanup files on error (successful files should remain)
        if 'processed_image' not in locals():
            # Processing failed, cleanup uploaded files
            for temp_file in temp_files:
                try:
                    if os.path.exists(temp_file):
                        os.remove(temp_file)
                        logger.info(f"Cleaned up failed upload: {temp_file}")
                except Exception as e:
                    logger.warning(f"Could not cleanup temp file {temp_file}: {e}")

@router.get("/shades")
async def get_available_shades():
    """Get all available dental shades"""
    try:
        dental_proc = get_dental_processor()
        shades = dental_proc.get_available_shades()
        return {
            "shades": shades,
            "default": "Natural",
            "categories": {
                "Natural": ["Natural", "A1", "A2", "A3", "B1", "B2", "C1", "C2", "D2"],
                "Whitening": ["BL1", "BL2", "BL3"],
                "AI Enhanced": ["AI_Perfect"],
                "Porselen Veneer": ["OM1"]  # AGRESIF GÜZELLEŞTİRME kategorisi
            }
        }
    except Exception as e:
        logger.error(f"Failed to get shades: {e}")
        return {
            "shades": {"Natural": "Natural white teeth"},
            "default": "Natural",
            "categories": {"Natural": ["Natural"]}
        }

@router.post("/analyze")
@limiter.limit("20/hour")  # Max 20 analyses per hour per IP
async def analyze_dental_health(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    🔍 Analyze dental health using Google Gemini AI
    
    This endpoint provides AI-powered dental health analysis without consuming credits.
    """
    try:
        # Validate file type
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(
                status_code=400,
                detail="Invalid file type. Please upload an image file."
            )
        
        # Save uploaded file temporarily
        UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
        temp_filename = f"analysis_{uuid.uuid4().hex[:8]}_{file.filename}"
        temp_path = os.path.join(UPLOAD_DIR, temp_filename)
        
        with open(temp_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        logger.info(f"Analysis file saved: {temp_path}")
        
        # Analyze with Gemini AI
        analysis_proc = get_analysis_processor()
        analysis_result = analysis_proc.analyze_dental_health(temp_path)
        
        # Cleanup temp file
        try:
            os.remove(temp_path)
        except Exception as e:
            logger.warning(f"Could not cleanup analysis temp file: {e}")
        
        return {
            "success": True,
            "analysis": analysis_result,
            "user_id": current_user.id,
            "message": "Diş sağlığı analizi tamamlandı"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        raise HTTPException(
            status_code=500,
            detail="Analiz sırasında hata oluştu. Lütfen tekrar deneyin."
        )

@router.get("/treatment-suggestions")
async def get_treatment_suggestions(
    shade: str = "Natural",
    style: str = "natural",
    current_user: User = Depends(get_current_user)
):
    """
    💡 Get AI-powered treatment suggestions based on selected options
    """
    try:
        analysis_proc = get_analysis_processor()
        suggestions = analysis_proc.generate_treatment_suggestions(shade, style)
        
        return {
            "success": True,
            "suggestions": suggestions,
            "shade": shade,
            "style": style,
            "user_id": current_user.id
        }
        
    except Exception as e:
        logger.error(f"Treatment suggestions failed: {e}")
        return {
            "success": False,
            "suggestions": {
                "status": "error",
                "suggestions": "Tedavi önerileri şu anda kullanılamıyor"
            },
            "shade": shade,
            "style": style
        }

@router.get("/cloud-status")
async def get_cloud_status():
    """🚀 Get cloud services status"""
    try:
        dental_proc = get_dental_processor()
        analysis_proc = get_analysis_processor()
        
        return {
            "dental_ai": dental_proc.get_cloud_status(),
            "analysis_ai": analysis_proc.get_service_status(),
            "timestamp": "2024-12-18T12:00:00Z"
        }
        
    except Exception as e:
        logger.error(f"Cloud status check failed: {e}")
        return {
            "dental_ai": {"status": "error", "message": str(e)},
            "analysis_ai": {"status": "error", "message": str(e)},
            "timestamp": "2024-12-18T12:00:00Z"
        }

@router.get("/credits")
async def get_user_credits(current_user: User = Depends(get_current_user)):
    """Get current user's credit balance"""
    return {
        "user_id": current_user.id,
        "credits": current_user.credits,
        "is_premium": current_user.is_premium
    }