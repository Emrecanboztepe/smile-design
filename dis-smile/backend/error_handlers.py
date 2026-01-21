"""
Comprehensive error handling utilities for the Dentalux SaaS platform
Requirements: 3.2, 10.4
"""
import uuid
import logging
import json
from datetime import datetime
from typing import Optional, Union
from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from pydantic import ValidationError

from schemas import (
    ErrorResponse, ValidationErrorResponse, CreditSystemErrorResponse,
    AuthenticationErrorResponse, SystemErrorResponse, ErrorDetail
)

# Custom JSON encoder for datetime objects
class DateTimeEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

# Configure logging
logger = logging.getLogger(__name__)

class ErrorHandler:
    """Centralized error handling for consistent error responses"""
    
    @staticmethod
    def generate_request_id() -> str:
        """Generate a unique request ID for error tracking"""
        return str(uuid.uuid4())[:8]
    
    @staticmethod
    def log_error(error: Exception, request_id: str, context: dict = None):
        """Log error with context for debugging"""
        logger.error(
            f"Request {request_id}: {type(error).__name__}: {str(error)}",
            extra={"request_id": request_id, "context": context or {}}
        )
    
    @classmethod
    def handle_validation_error(
        cls, 
        error: Union[ValidationError, RequestValidationError], 
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle Pydantic validation errors with user-friendly messages"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        cls.log_error(error, request_id)
        
        error_response = ValidationErrorResponse.from_validation_error(error, request_id)
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )
    
    @classmethod
    def handle_credit_error(
        cls,
        error_type: str,
        current_credits: Optional[int] = None,
        required_credits: int = 1,
        message: Optional[str] = None,
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle credit system specific errors"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        if error_type == "insufficient_credits":
            error_response = CreditSystemErrorResponse.insufficient_credits(
                current_credits=current_credits,
                required_credits=required_credits,
                request_id=request_id
            )
            status_code = status.HTTP_402_PAYMENT_REQUIRED
        else:
            error_response = CreditSystemErrorResponse.credit_processing_error(
                message=message or "Credit processing failed",
                request_id=request_id
            )
            status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        
        logger.warning(f"Credit error {request_id}: {error_response.message}")
        
        return JSONResponse(
            status_code=status_code,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )
    
    @classmethod
    def handle_authentication_error(
        cls,
        error_type: str,
        required_role: Optional[str] = None,
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle authentication and authorization errors"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        if error_type == "invalid_credentials":
            error_response = AuthenticationErrorResponse.invalid_credentials(request_id)
            status_code = status.HTTP_401_UNAUTHORIZED
        elif error_type == "token_expired":
            error_response = AuthenticationErrorResponse.token_expired(request_id)
            status_code = status.HTTP_401_UNAUTHORIZED
        elif error_type == "unauthorized_access":
            error_response = AuthenticationErrorResponse.unauthorized_access(
                required_role=required_role,
                request_id=request_id
            )
            status_code = status.HTTP_403_FORBIDDEN
        else:
            error_response = AuthenticationErrorResponse(
                error_code="AUTHENTICATION_ERROR",
                message="Authentication failed",
                timestamp=error_response.timestamp,
                request_id=request_id
            )
            status_code = status.HTTP_401_UNAUTHORIZED
        
        logger.warning(f"Auth error {request_id}: {error_response.message}")
        
        return JSONResponse(
            status_code=status_code,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )
    
    @classmethod
    def handle_database_error(
        cls,
        error: SQLAlchemyError,
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle database-related errors with appropriate user messages"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        cls.log_error(error, request_id)
        
        if isinstance(error, IntegrityError):
            # Handle common integrity constraint violations
            error_message = "This operation conflicts with existing data. Please check your input."
            if "unique constraint" in str(error).lower():
                error_message = "This information is already in use. Please try different values."
            elif "foreign key constraint" in str(error).lower():
                error_message = "Referenced data not found. Please verify your input."
            
            error_response = ErrorResponse.create(
                error_code="DATA_INTEGRITY_ERROR",
                message=error_message,
                request_id=request_id
            )
            status_code = status.HTTP_409_CONFLICT
        else:
            error_response = SystemErrorResponse.database_error(request_id)
            status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        
        return JSONResponse(
            status_code=status_code,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )
    
    @classmethod
    def handle_system_error(
        cls,
        error: Exception,
        service_name: str = "system",
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle general system errors with graceful degradation"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        cls.log_error(error, request_id, {"service": service_name})
        
        error_response = SystemErrorResponse.service_unavailable(
            service_name=service_name,
            request_id=request_id
        )
        
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )
    
    @classmethod
    def handle_http_exception(
        cls,
        error: HTTPException,
        request_id: Optional[str] = None
    ) -> JSONResponse:
        """Handle FastAPI HTTP exceptions with enhanced error details"""
        if not request_id:
            request_id = cls.generate_request_id()
        
        # Map common HTTP status codes to user-friendly messages
        status_messages = {
            400: "Invalid request. Please check your input and try again.",
            401: "Authentication required. Please sign in to continue.",
            403: "You don't have permission to perform this action.",
            404: "The requested resource was not found.",
            405: "This operation is not allowed.",
            409: "This operation conflicts with existing data.",
            422: "Invalid input data. Please check your entries.",
            429: "Too many requests. Please wait a moment and try again.",
            500: "An internal server error occurred. Please try again later.",
            502: "Service temporarily unavailable. Please try again later.",
            503: "Service temporarily unavailable. Please try again later."
        }
        
        user_message = status_messages.get(error.status_code, str(error.detail))
        
        error_response = ErrorResponse.create(
            error_code=f"HTTP_{error.status_code}",
            message=user_message,
            request_id=request_id
        )
        
        return JSONResponse(
            status_code=error.status_code,
            content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
        )

# Exception handler functions for FastAPI
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Global validation error handler"""
    return ErrorHandler.handle_validation_error(exc)

async def http_exception_handler(request: Request, exc: HTTPException):
    """Global HTTP exception handler"""
    return ErrorHandler.handle_http_exception(exc)

async def general_exception_handler(request: Request, exc: Exception):
    """Global general exception handler"""
    request_id = ErrorHandler.generate_request_id()
    ErrorHandler.log_error(exc, request_id, {"path": str(request.url)})
    
    error_response = SystemErrorResponse.processing_error(
        message="An unexpected error occurred. Please try again.",
        request_id=request_id
    )
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=json.loads(json.dumps(error_response.model_dump(), cls=DateTimeEncoder))
    )

# Utility functions for common error scenarios
def raise_insufficient_credits_error(current_credits: int, required_credits: int = 1):
    """Raise a standardized insufficient credits error"""
    raise HTTPException(
        status_code=status.HTTP_402_PAYMENT_REQUIRED,
        detail={
            "error_code": "INSUFFICIENT_CREDITS",
            "message": f"You need {required_credits} credit(s) to perform this action. You currently have {current_credits} credit(s).",
            "current_credits": current_credits,
            "required_credits": required_credits
        }
    )

def raise_authentication_error(error_type: str = "invalid_credentials", required_role: str = None):
    """Raise a standardized authentication error"""
    if error_type == "invalid_credentials":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "error_code": "INVALID_CREDENTIALS",
                "message": "The email or password you entered is incorrect. Please check your credentials and try again."
            }
        )
    elif error_type == "unauthorized_access":
        message = "You don't have permission to access this resource."
        if required_role:
            message += f" {required_role.title()} access is required."
        
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error_code": "UNAUTHORIZED_ACCESS",
                "message": message
            }
        )
    elif error_type == "token_expired":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "error_code": "TOKEN_EXPIRED",
                "message": "Your session has expired. Please sign in again to continue."
            }
        )

def raise_processing_error(message: str = "Processing failed", error_code: str = "PROCESSING_ERROR"):
    """Raise a standardized processing error"""
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail={
            "error_code": error_code,
            "message": message
        }
    )