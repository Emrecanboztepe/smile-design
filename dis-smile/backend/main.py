from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import os
from config import settings
from logging_config import get_logger
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration

# Initialize structured logger
logger = get_logger(__name__)

# Initialize Sentry (if DSN provided)
if settings.sentry_dsn:
    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        integrations=[
            StarletteIntegration(transaction_style="url"),
            FastApiIntegration(transaction_style="url"),
        ],
        environment=settings.environment,
        release=f"dentalux-backend@1.0.0",
        traces_sample_rate=1.0 if settings.environment == "development" else 0.1,
        profiles_sample_rate=1.0 if settings.environment == "development" else 0.1,
    )
    logger.info("sentry_initialized", environment=settings.environment)
else:
    logger.warning("sentry_not_configured", message="SENTRY_DSN not provided")

app = FastAPI(
    title="Dentalux API v1",
    description="Ultra-Premium SaaS Dental AI Platform",
    version="1.0.0"
)

# Log startup
logger.info(
    "application_startup",
    environment=settings.environment,
    debug=settings.debug,
    version="1.0.0"
)

# Rate Limiting - Protection against brute force and DDoS
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS - Secure Configuration with Specific Origins
allowed_origins = [origin.strip() for origin in settings.allowed_origins.split(",")]

app.add_middleware(
    CORSMiddleware,
    # allow_origins=allowed_origins,  # Specific domains only (from .env)
    allow_origins=["*"], # DEBUG: Allow ALL origins temporarily
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Request Logging Middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all HTTP requests with timing"""
    import time
    
    start_time = time.time()
    
    # Process request
    response = await call_next(request)
    
    # Calculate duration
    duration = time.time() - start_time
    
    # Log request
    logger.info(
        "http_request",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        duration_ms=round(duration * 1000, 2),
        client_ip=request.client.host if request.client else None
    )
    
    return response

# 1. Uploads Klasörü Kontrolü
UPLOAD_DIR = os.path.join(os.getcwd(), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 2. Statik Dosyaları Sun (Resimler buradan görünür)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# 3. API v1 Router'ları Ekle (2026 Premium SaaS Standardı)
from routers import auth, users, smile, gallery, admin, credits, widget, health

# API v1 Prefix ile tüm endpoint'leri organize et
api_v1_prefix = "/api/v1"

# Health checks (no prefix - for load balancers and Kubernetes)
app.include_router(health.router)

# KRITIK 404 ÇÖZÜMÜ: Router'ları doğru sırayla ekle
app.include_router(auth.router, prefix=f"{api_v1_prefix}/auth", tags=["Authentication"])
app.include_router(users.router, prefix=f"{api_v1_prefix}/users", tags=["Users"])
app.include_router(smile.router, prefix=f"{api_v1_prefix}/smile", tags=["Smile AI"])
app.include_router(gallery.router, prefix=f"{api_v1_prefix}/gallery", tags=["Gallery"])
app.include_router(admin.router, prefix=f"{api_v1_prefix}/admin", tags=["Admin"])
app.include_router(credits.router, prefix=f"{api_v1_prefix}/credits", tags=["Credits"])
app.include_router(widget.router, prefix=f"{api_v1_prefix}/widget", tags=["Widget"])

# 4. ROOT ENDPOINT (Premium SaaS Info)
@app.get("/")
async def root():
    return {
        "status": "Online",
        "service": "Dentalux Premium SaaS",
        "version": "1.0.0",
        "api_version": "v1",
        "message": "🚀 Ultra-Premium Dental AI Platform",
        "docs": "http://localhost:8001/docs",
        "endpoints": {
            "auth": f"{api_v1_prefix}/auth",
            "users": f"{api_v1_prefix}/users", 
            "admin": f"{api_v1_prefix}/admin",
            "smile": f"{api_v1_prefix}/smile",
            "gallery": f"{api_v1_prefix}/gallery",
            "credits": f"{api_v1_prefix}/credits",
            "widget": f"{api_v1_prefix}/widget"
        }
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy", 
        "service": "dentalux-premium-saas",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)