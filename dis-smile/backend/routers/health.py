"""
Comprehensive health check endpoints
Monitors database, Redis, AI services, and system resources
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
import psutil
import os
from typing import Dict, Any

from database import get_db
from config import settings
from logging_config import get_logger

router = APIRouter(tags=["health"])
logger = get_logger(__name__)


@router.get("/health")
async def basic_health_check():
    """Basic health check - always returns 200 if server is running"""
    return {
        "status": "healthy",
        "service": "dentalux-backend",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/health/detailed")
async def detailed_health_check(db: Session = Depends(get_db)):
    """
    Comprehensive health check with all service statuses
    Returns 200 if all critical services are healthy, 503 otherwise
    """
    health_status = {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0",
        "environment": settings.environment,
        "checks": {}
    }
    
    # 1. Database Check
    try:
        db.execute(text("SELECT 1"))
        health_status["checks"]["database"] = {
            "status": "healthy",
            "type": "postgresql" if "postgresql" in settings.database_url else "sqlite"
        }
    except Exception as e:
        logger.error("database_health_check_failed", error=str(e))
        health_status["checks"]["database"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_status["status"] = "unhealthy"
    
    # 2. Redis Check (if configured)
    if settings.redis_url:
        try:
            import redis
            r = redis.from_url(settings.redis_url, socket_connect_timeout=2)
            r.ping()
            health_status["checks"]["redis"] = {
                "status": "healthy",
                "url": settings.redis_url.split("@")[-1]  # Hide credentials
            }
        except Exception as e:
            logger.warning("redis_health_check_failed", error=str(e))
            health_status["checks"]["redis"] = {
                "status": "unhealthy",
                "error": str(e)
            }
            # Redis is not critical, don't mark overall as unhealthy
    
    # 3. AI Services Check
    ai_services = {}
    
    # Stability AI
    if settings.stability_api_key:
        ai_services["stability_ai"] = "configured"
    else:
        ai_services["stability_ai"] = "not_configured"
    
    # Replicate
    if settings.replicate_api_token:
        ai_services["replicate"] = "configured"
    else:
        ai_services["replicate"] = "not_configured"
    
    # Gemini
    if settings.gemini_api_key:
        ai_services["gemini"] = "configured"
    else:
        ai_services["gemini"] = "not_configured"
    
    health_status["checks"]["ai_services"] = ai_services
    
    # 4. Disk Space Check
    try:
        disk_usage = psutil.disk_usage('/')
        disk_percent = disk_usage.percent
        
        health_status["checks"]["disk"] = {
            "status": "healthy" if disk_percent < 90 else "warning",
            "used_percent": round(disk_percent, 2),
            "free_gb": round(disk_usage.free / (1024**3), 2)
        }
        
        if disk_percent >= 95:
            health_status["status"] = "unhealthy"
            logger.error("disk_space_critical", used_percent=disk_percent)
    except Exception as e:
        logger.warning("disk_check_failed", error=str(e))
        health_status["checks"]["disk"] = {"status": "unknown", "error": str(e)}
    
    # 5. Memory Check
    try:
        memory = psutil.virtual_memory()
        memory_percent = memory.percent
        
        health_status["checks"]["memory"] = {
            "status": "healthy" if memory_percent < 90 else "warning",
            "used_percent": round(memory_percent, 2),
            "available_gb": round(memory.available / (1024**3), 2)
        }
    except Exception as e:
        logger.warning("memory_check_failed", error=str(e))
        health_status["checks"]["memory"] = {"status": "unknown", "error": str(e)}
    
    # 6. Uploads Directory Check
    try:
        upload_dir = os.path.join(os.getcwd(), "uploads")
        if os.path.exists(upload_dir) and os.access(upload_dir, os.W_OK):
            health_status["checks"]["uploads_directory"] = {
                "status": "healthy",
                "writable": True
            }
        else:
            health_status["checks"]["uploads_directory"] = {
                "status": "unhealthy",
                "writable": False
            }
            health_status["status"] = "unhealthy"
    except Exception as e:
        logger.error("uploads_directory_check_failed", error=str(e))
        health_status["checks"]["uploads_directory"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_status["status"] = "unhealthy"
    
    # Return appropriate status code
    status_code = 200 if health_status["status"] == "healthy" else 503
    
    from fastapi.responses import JSONResponse
    return JSONResponse(content=health_status, status_code=status_code)


@router.get("/health/ready")
async def readiness_check(db: Session = Depends(get_db)):
    """
    Kubernetes-style readiness probe
    Returns 200 if service is ready to accept traffic
    """
    try:
        # Check database connectivity
        db.execute(text("SELECT 1"))
        
        # Check uploads directory
        upload_dir = os.path.join(os.getcwd(), "uploads")
        if not os.path.exists(upload_dir) or not os.access(upload_dir, os.W_OK):
            raise Exception("Uploads directory not accessible")
        
        return {
            "status": "ready",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error("readiness_check_failed", error=str(e))
        from fastapi.responses import JSONResponse
        return JSONResponse(
            content={
                "status": "not_ready",
                "error": str(e),
                "timestamp": datetime.utcnow().isoformat()
            },
            status_code=503
        )


@router.get("/health/live")
async def liveness_check():
    """
    Kubernetes-style liveness probe
    Returns 200 if service is alive (even if not ready)
    """
    return {
        "status": "alive",
        "timestamp": datetime.utcnow().isoformat()
    }
