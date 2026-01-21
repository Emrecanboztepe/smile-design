"""
Configuration management using Pydantic Settings
Centralized environment variable handling with type safety
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Database
    database_url: str = "postgresql://postgres:password@localhost:5432/dentalux"
    
    # Security
    secret_key: str
    nextauth_secret: str
    access_token_expire_minutes: int = 10080  # 7 days
    
    # CORS
    allowed_origins: str = "http://localhost:3000,http://localhost:3001"
    
    # AI Services (Optional)
    stability_api_key: Optional[str] = None
    replicate_api_token: Optional[str] = None
    gemini_api_key: Optional[str] = None
    
    # Redis
    redis_url: str = "redis://localhost:6379/0"
    
    # Email (Optional)
    mail_username: Optional[str] = None
    mail_password: Optional[str] = None
    mail_from: Optional[str] = None
    mail_server: Optional[str] = None
    mail_port: int = 587
    
    # AWS S3 (Optional)
    aws_access_key: Optional[str] = None
    aws_secret_key: Optional[str] = None
    s3_bucket_name: Optional[str] = None
    
    # Sentry (Optional)
    sentry_dsn: Optional[str] = None
    
    # Google OAuth (Optional)
    google_client_id: Optional[str] = None
    google_client_secret: Optional[str] = None
    
    # Application
    debug: bool = True
    log_level: str = "INFO"
    environment: str = "development"  # development, staging, production
    
    # Frontend
    frontend_url: str = "http://localhost:3000"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"  # Ignore extra fields in .env


# Global settings instance
settings = Settings()


def get_settings() -> Settings:
    """Dependency to get settings instance"""
    return settings
