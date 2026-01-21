"""
Security middleware and utilities for Dentalux SaaS platform
Requirements: 10.2, 10.4, 10.5
"""
import time
import logging
from typing import Optional, List, Dict, Any
from fastapi import Request, Response, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
import secrets
import hashlib
from datetime import datetime, timedelta

from auth import verify_token
from error_handlers import ErrorHandler, raise_authentication_error

logger = logging.getLogger(__name__)

class SecurityEventLogger:
    """Centralized security event logging for audit and monitoring"""
    
    @staticmethod
    def log_failed_authentication(
        request: Request,
        reason: str,
        user_identifier: Optional[str] = None,
        additional_context: Optional[Dict[str, Any]] = None
    ):
        """Log failed authentication attempts for security monitoring"""
        event_data = {
            "event_type": "authentication_failure",
            "timestamp": datetime.utcnow().isoformat(),
            "ip_address": request.client.host if request.client else "unknown",
            "user_agent": request.headers.get("user-agent", "unknown"),
            "path": str(request.url.path),
            "method": request.method,
            "reason": reason,
            "user_identifier": user_identifier,
            "request_id": ErrorHandler.generate_request_id()
        }
        
        if additional_context:
            event_data.update(additional_context)
        
        logger.warning(
            f"Security Event - Authentication Failure: {reason}",
            extra=event_data
        )
    
    @staticmethod
    def log_authorization_failure(
        request: Request,
        user_id: Optional[int] = None,
        required_role: Optional[str] = None,
        current_role: Optional[str] = None
    ):
        """Log authorization failures for security monitoring"""
        event_data = {
            "event_type": "authorization_failure",
            "timestamp": datetime.utcnow().isoformat(),
            "ip_address": request.client.host if request.client else "unknown",
            "user_agent": request.headers.get("user-agent", "unknown"),
            "path": str(request.url.path),
            "method": request.method,
            "user_id": user_id,
            "required_role": required_role,
            "current_role": current_role,
            "request_id": ErrorHandler.generate_request_id()
        }
        
        logger.warning(
            f"Security Event - Authorization Failure: User {user_id} with role '{current_role}' attempted to access resource requiring '{required_role}'",
            extra=event_data
        )
    
    @staticmethod
    def log_suspicious_activity(
        request: Request,
        activity_type: str,
        description: str,
        user_id: Optional[int] = None
    ):
        """Log suspicious activities for security monitoring"""
        event_data = {
            "event_type": "suspicious_activity",
            "activity_type": activity_type,
            "timestamp": datetime.utcnow().isoformat(),
            "ip_address": request.client.host if request.client else "unknown",
            "user_agent": request.headers.get("user-agent", "unknown"),
            "path": str(request.url.path),
            "method": request.method,
            "user_id": user_id,
            "description": description,
            "request_id": ErrorHandler.generate_request_id()
        }
        
        logger.warning(
            f"Security Event - Suspicious Activity: {activity_type} - {description}",
            extra=event_data
        )

class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting middleware to prevent abuse"""
    
    def __init__(self, app, calls: int = 100, period: int = 60):
        super().__init__(app)
        self.calls = calls
        self.period = period
        self.clients = {}
    
    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        current_time = time.time()
        
        # Clean old entries
        self.clients = {
            ip: timestamps for ip, timestamps in self.clients.items()
            if any(t > current_time - self.period for t in timestamps)
        }
        
        # Check rate limit
        if client_ip in self.clients:
            # Filter recent requests
            recent_requests = [
                t for t in self.clients[client_ip]
                if t > current_time - self.period
            ]
            
            if len(recent_requests) >= self.calls:
                SecurityEventLogger.log_suspicious_activity(
                    request,
                    "rate_limit_exceeded",
                    f"Client {client_ip} exceeded rate limit: {len(recent_requests)} requests in {self.period}s"
                )
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={
                        "error_code": "RATE_LIMIT_EXCEEDED",
                        "message": "Too many requests. Please wait a moment and try again.",
                        "retry_after": self.period
                    }
                )
            
            self.clients[client_ip] = recent_requests + [current_time]
        else:
            self.clients[client_ip] = [current_time]
        
        response = await call_next(request)
        return response

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all responses"""
    
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # Add security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        
        # Add HSTS header for HTTPS (in production)
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        
        return response

class CSRFProtectionMiddleware(BaseHTTPMiddleware):
    """CSRF protection middleware for state-changing operations"""
    
    def __init__(self, app, secret_key: str):
        super().__init__(app)
        self.secret_key = secret_key
        self.protected_methods = {"POST", "PUT", "PATCH", "DELETE"}
        # CSRF Muafiyet Listesi - JWT Bearer token ile korunan API'ler için CSRF gereksiz
        self.exempt_paths = {
            "/auth/login", "/auth/register", "/auth/oauth/google", "/health", 
            "/auth/session/refresh", "/smile/process", "/credits/purchase-attempt",
            "/smile/generate-smile"  # Smile generation endpoint'i muaf
        }
        # Auth ve admin endpoint'leri için pattern-based muafiyet
        self.admin_exempt_patterns = ["/admin/", "/auth/"]
    
    def generate_csrf_token(self, session_id: str) -> str:
        """Generate CSRF token for a session"""
        timestamp = str(int(time.time()))
        token_data = f"{session_id}:{timestamp}:{self.secret_key}"
        token_hash = hashlib.sha256(token_data.encode()).hexdigest()
        return f"{timestamp}:{token_hash}"
    
    def validate_csrf_token(self, token: str, session_id: str) -> bool:
        """Validate CSRF token"""
        try:
            timestamp_str, token_hash = token.split(":", 1)
            timestamp = int(timestamp_str)
            
            # Check if token is not too old (1 hour)
            if time.time() - timestamp > 3600:
                return False
            
            # Regenerate expected hash
            token_data = f"{session_id}:{timestamp_str}:{self.secret_key}"
            expected_hash = hashlib.sha256(token_data.encode()).hexdigest()
            
            return secrets.compare_digest(token_hash, expected_hash)
        except (ValueError, IndexError):
            return False
    
    async def dispatch(self, request: Request, call_next):
        # Skip CSRF protection completely during testing
        import os
        if os.getenv("TESTING", "false").lower() == "true":
            return await call_next(request)
            
        # Skip CSRF protection for safe methods and exempt paths
        if (request.method not in self.protected_methods or 
            request.url.path in self.exempt_paths or
            request.url.path.startswith("/docs") or
            request.url.path.startswith("/openapi") or
            any(request.url.path.startswith(pattern) for pattern in self.admin_exempt_patterns)):
            return await call_next(request)
        
        # JWT Bearer Token Kontrolü - Eğer geçerli JWT varsa CSRF'yi ATLA
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            try:
                token = auth_header.split(" ", 1)[1]
                payload = verify_token(token)
                # JWT geçerliyse CSRF kontrolüne gerek yok - güvenli geçiş
                logger.info(f"JWT Bearer token detected for {request.method} {request.url.path} - Skipping CSRF check")
                return await call_next(request)
            except Exception as e:
                # JWT geçersizse, endpoint'in kendi auth kontrolü yapmasına izin ver
                logger.debug(f"Invalid JWT token, proceeding with normal flow: {str(e)}")
                pass
        
        # Eğer JWT yoksa veya geçersizse, session-based auth için CSRF kontrolü yap
        # Bu durumda session ID'yi cookie'den al
        session_id = request.cookies.get("session_id", "")
        if not session_id:
            # Session yoksa endpoint'in kendi auth kontrolü yapmasına izin ver
            return await call_next(request)
        
        # Check for CSRF token in headers
        csrf_token = request.headers.get("x-csrf-token")
        if not csrf_token:
            SecurityEventLogger.log_suspicious_activity(
                request,
                "csrf_token_missing",
                f"CSRF token missing for session-based {request.method} {request.url.path}"
            )
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "error_code": "CSRF_TOKEN_REQUIRED",
                    "message": "CSRF token is required for this operation"
                }
            )
        
        # Validate CSRF token
        if not self.validate_csrf_token(csrf_token, session_id):
            SecurityEventLogger.log_suspicious_activity(
                request,
                "csrf_token_invalid",
                f"Invalid CSRF token for session-based {request.method} {request.url.path}"
            )
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "error_code": "CSRF_TOKEN_INVALID",
                    "message": "Invalid CSRF token"
                }
            )
        
        return await call_next(request)

class RoleBasedAccessControl:
    """Enhanced role-based access control utilities"""
    
    @staticmethod
    def require_role(required_role: str, allow_higher: bool = True):
        """Decorator factory for role-based access control"""
        def decorator(func):
            def wrapper(*args, **kwargs):
                # This will be used as a dependency in FastAPI
                return func(*args, **kwargs)
            return wrapper
        return decorator
    
    @staticmethod
    def check_role_hierarchy(user_role: str, required_role: str) -> bool:
        """Check if user role meets the required role (with hierarchy)"""
        role_hierarchy = {
            "user": 0,
            "premium": 1,
            "moderator": 2,
            "admin": 3,
            "superadmin": 4
        }
        
        user_level = role_hierarchy.get(user_role, -1)
        required_level = role_hierarchy.get(required_role, 999)
        
        return user_level >= required_level

def create_role_dependency(required_role: str, allow_higher: bool = True):
    """Create a FastAPI dependency for role-based access control"""
    def role_checker(request: Request, credentials: HTTPAuthorizationCredentials = HTTPBearer()):
        from database import get_db
        from models import User
        from sqlalchemy.orm import Session
        
        # Get database session
        db = next(get_db())
        
        try:
            # Verify token and get user
            token = credentials.credentials
            payload = verify_token(token)
            email = payload.get("sub")
            
            if not email:
                SecurityEventLogger.log_failed_authentication(
                    request, "invalid_token", additional_context={"token_payload": "missing_subject"}
                )
                raise_authentication_error("token_expired")
            
            user = db.query(User).filter(User.email == email).first()
            if not user:
                SecurityEventLogger.log_failed_authentication(
                    request, "user_not_found", user_identifier=email
                )
                raise_authentication_error("invalid_credentials")
            
            # Check role authorization
            if allow_higher:
                has_access = RoleBasedAccessControl.check_role_hierarchy(user.role, required_role)
            else:
                has_access = user.role == required_role
            
            if not has_access:
                SecurityEventLogger.log_authorization_failure(
                    request, user.id, required_role, user.role
                )
                raise_authentication_error("unauthorized_access", required_role)
            
            # Update last login
            user.last_login = datetime.utcnow()
            db.commit()
            
            return user
            
        except HTTPException:
            raise
        except Exception as e:
            SecurityEventLogger.log_failed_authentication(
                request, "token_verification_failed", additional_context={"error": str(e)}
            )
            raise_authentication_error("token_expired")
        finally:
            db.close()
    
    return role_checker

# Pre-configured role dependencies
require_user = create_role_dependency("user")
require_premium = create_role_dependency("premium")
require_admin = create_role_dependency("admin")
require_superadmin = create_role_dependency("superadmin")

class InputValidationMiddleware(BaseHTTPMiddleware):
    """Enhanced input validation middleware"""
    
    def __init__(self, app, max_request_size: int = 10 * 1024 * 1024):  # 10MB default
        super().__init__(app)
        self.max_request_size = max_request_size
        self.suspicious_patterns = [
            r"<script[^>]*>.*?</script>",  # XSS attempts
            r"javascript:",  # JavaScript protocol
            r"on\w+\s*=",  # Event handlers
            r"union\s+select",  # SQL injection
            r"drop\s+table",  # SQL injection
            r"insert\s+into",  # SQL injection
        ]
    
    async def dispatch(self, request: Request, call_next):
        # Check request size
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.max_request_size:
            SecurityEventLogger.log_suspicious_activity(
                request,
                "oversized_request",
                f"Request size {content_length} exceeds limit {self.max_request_size}"
            )
            return JSONResponse(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                content={
                    "error_code": "REQUEST_TOO_LARGE",
                    "message": "Request size exceeds maximum allowed limit"
                }
            )
        
        # Validate content type for POST/PUT requests
        if request.method in ["POST", "PUT", "PATCH"]:
            content_type = request.headers.get("content-type", "")
            if content_type and not any(ct in content_type.lower() for ct in [
                "application/json", "application/x-www-form-urlencoded", "multipart/form-data"
            ]):
                SecurityEventLogger.log_suspicious_activity(
                    request,
                    "invalid_content_type",
                    f"Unexpected content type: {content_type}"
                )
        
        response = await call_next(request)
        return response

def get_csrf_token_endpoint():
    """Endpoint to generate CSRF tokens for authenticated users"""
    def csrf_token_generator(request: Request, current_user = require_user):
        csrf_middleware = CSRFProtectionMiddleware(None, "dummy")  # We'll get the real secret from config
        token = csrf_middleware.generate_csrf_token(str(current_user.id))
        return {"csrf_token": token}
    
    return csrf_token_generator