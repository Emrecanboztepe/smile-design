"""
Security configuration and constants for Dentalux SaaS platform
Requirements: 10.2, 10.4, 10.5
"""
import os
from typing import Dict, List, Set
from dataclasses import dataclass, field

@dataclass
class SecurityConfig:
    """Security configuration settings"""
    
    # JWT Settings
    SECRET_KEY: str = os.getenv("NEXTAUTH_SECRET", os.getenv("SECRET_KEY", "your-secret-key-change-in-production"))
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 43200  # 30 days
    
    # Rate Limiting
    RATE_LIMIT_CALLS: int = int(os.getenv("RATE_LIMIT_CALLS", "100"))
    RATE_LIMIT_PERIOD: int = int(os.getenv("RATE_LIMIT_PERIOD", "60"))
    
    # Request Size Limits
    MAX_REQUEST_SIZE: int = int(os.getenv("MAX_REQUEST_SIZE", str(10 * 1024 * 1024)))  # 10MB
    MAX_FILE_SIZE: int = int(os.getenv("MAX_FILE_SIZE", str(5 * 1024 * 1024)))  # 5MB
    
    # CSRF Protection
    CSRF_TOKEN_EXPIRY: int = 3600  # 1 hour
    
    # Security Headers
    SECURITY_HEADERS: Dict[str, str] = field(default_factory=lambda: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "X-XSS-Protection": "1; mode=block",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
    })
    
    # CORS Settings
    ALLOWED_ORIGINS: List[str] = field(default_factory=lambda: [
        "http://localhost:3000",
        "https://localhost:3000",
        os.getenv("FRONTEND_URL", "http://localhost:3000")
    ])
    
    # Protected Routes (require authentication)
    PROTECTED_ROUTES: Set[str] = field(default_factory=lambda: {
        "/smile/process",
        "/smile/credits",
        "/gallery",
        "/admin",
        "/auth/me",
        "/auth/session/refresh",
        "/credits"
    })
    
    # Admin Routes (require admin role)
    ADMIN_ROUTES: Set[str] = field(default_factory=lambda: {
        "/admin/dashboard/stats",
        "/admin/users",
        "/admin/health",
        "/admin/transactions",
        "/admin/cleanup"
    })
    
    # Public Routes (no authentication required)
    PUBLIC_ROUTES: Set[str] = field(default_factory=lambda: {
        "/",
        "/health",
        "/auth/register",
        "/auth/login",
        "/auth/oauth/google",
        "/auth/validate",
        "/docs",
        "/openapi.json"
    })
    
    # CSRF Exempt Routes
    CSRF_EXEMPT_ROUTES: Set[str] = field(default_factory=lambda: {
        "/auth/login",
        "/auth/register",
        "/auth/oauth/google",
        "/health",
        "/docs",
        "/openapi.json"
    })
    
    # Suspicious Activity Patterns
    SUSPICIOUS_PATTERNS: List[str] = field(default_factory=lambda: [
        r"<script[^>]*>.*?</script>",  # XSS attempts
        r"javascript:",  # JavaScript protocol
        r"on\w+\s*=",  # Event handlers
        r"union\s+select",  # SQL injection
        r"drop\s+table",  # SQL injection
        r"insert\s+into",  # SQL injection
        r"delete\s+from",  # SQL injection
        r"update\s+.*\s+set",  # SQL injection
        r"exec\s*\(",  # Command injection
        r"eval\s*\(",  # Code injection
        r"\.\.\/",  # Path traversal
        r"\/etc\/passwd",  # File access attempts
        r"\/proc\/",  # System file access
    ])
    
    # Password Policy
    MIN_PASSWORD_LENGTH: int = 8
    REQUIRE_UPPERCASE: bool = True
    REQUIRE_LOWERCASE: bool = True
    REQUIRE_NUMBERS: bool = True
    REQUIRE_SPECIAL_CHARS: bool = True
    
    # Session Security
    SESSION_TIMEOUT_MINUTES: int = int(os.getenv("SESSION_TIMEOUT_MINUTES", "1440"))  # 24 hours
    MAX_CONCURRENT_SESSIONS: int = int(os.getenv("MAX_CONCURRENT_SESSIONS", "5"))
    
    # Audit Logging
    LOG_FAILED_LOGINS: bool = True
    LOG_AUTHORIZATION_FAILURES: bool = True
    LOG_SUSPICIOUS_ACTIVITY: bool = True
    LOG_ADMIN_ACTIONS: bool = True
    
    # Account Security
    MAX_LOGIN_ATTEMPTS: int = int(os.getenv("MAX_LOGIN_ATTEMPTS", "5"))
    LOCKOUT_DURATION_MINUTES: int = int(os.getenv("LOCKOUT_DURATION_MINUTES", "15"))
    
    # File Upload Security
    ALLOWED_FILE_EXTENSIONS: Set[str] = field(default_factory=lambda: {".jpg", ".jpeg", ".png", ".gif", ".webp"})
    ALLOWED_MIME_TYPES: Set[str] = field(default_factory=lambda: {
        "image/jpeg",
        "image/png", 
        "image/gif",
        "image/webp"
    })
    
    def is_protected_route(self, path: str) -> bool:
        """Check if a route requires authentication"""
        return any(path.startswith(route) for route in self.PROTECTED_ROUTES)
    
    def is_admin_route(self, path: str) -> bool:
        """Check if a route requires admin privileges"""
        return any(path.startswith(route) for route in self.ADMIN_ROUTES)
    
    def is_public_route(self, path: str) -> bool:
        """Check if a route is public (no authentication required)"""
        return any(path.startswith(route) for route in self.PUBLIC_ROUTES)
    
    def is_csrf_exempt(self, path: str) -> bool:
        """Check if a route is exempt from CSRF protection"""
        return any(path.startswith(route) for route in self.CSRF_EXEMPT_ROUTES)

# Role hierarchy for authorization
ROLE_HIERARCHY = {
    "user": 0,
    "premium": 1,
    "moderator": 2,
    "admin": 3,
    "superadmin": 4,
}

# Security event types for logging
class SecurityEventType:
    AUTHENTICATION_FAILURE = "authentication_failure"
    AUTHORIZATION_FAILURE = "authorization_failure"
    SUSPICIOUS_ACTIVITY = "suspicious_activity"
    RATE_LIMIT_EXCEEDED = "rate_limit_exceeded"
    CSRF_VIOLATION = "csrf_violation"
    INVALID_TOKEN = "invalid_token"
    ACCOUNT_LOCKOUT = "account_lockout"
    ADMIN_ACTION = "admin_action"
    FILE_UPLOAD_VIOLATION = "file_upload_violation"
    SQL_INJECTION_ATTEMPT = "sql_injection_attempt"
    XSS_ATTEMPT = "xss_attempt"
    PATH_TRAVERSAL_ATTEMPT = "path_traversal_attempt"

# Error codes for security-related errors
class SecurityErrorCode:
    AUTHENTICATION_REQUIRED = "AUTHENTICATION_REQUIRED"
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS"
    TOKEN_EXPIRED = "TOKEN_EXPIRED"
    UNAUTHORIZED_ACCESS = "UNAUTHORIZED_ACCESS"
    INSUFFICIENT_PRIVILEGES = "INSUFFICIENT_PRIVILEGES"
    RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED"
    CSRF_TOKEN_REQUIRED = "CSRF_TOKEN_REQUIRED"
    CSRF_TOKEN_INVALID = "CSRF_TOKEN_INVALID"
    REQUEST_TOO_LARGE = "REQUEST_TOO_LARGE"
    INVALID_FILE_TYPE = "INVALID_FILE_TYPE"
    ACCOUNT_LOCKED = "ACCOUNT_LOCKED"
    SUSPICIOUS_ACTIVITY_DETECTED = "SUSPICIOUS_ACTIVITY_DETECTED"

# Default security configuration instance
security_config = SecurityConfig()