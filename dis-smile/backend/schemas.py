"""
Pydantic schemas for API request/response models
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator, ConfigDict

class UserRegistration(BaseModel):
    """Schema for user registration"""
    email: EmailStr
    full_name: str
    password: str
    account_type: str = 'individual'  # 'individual' or 'corporate'
    phone: Optional[str] = None
    tax_number: Optional[str] = None  # Required for corporate accounts
    company_name: Optional[str] = None  # Required for corporate accounts
    
    @field_validator('full_name')
    @classmethod
    def validate_full_name(cls, v):
        if not v or not v.strip():
            raise ValueError('full_name is required and cannot be empty')
        return v.strip()
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if len(v) < 6:
            raise ValueError('Password must be at least 6 characters long')
        return v
    
    @field_validator('account_type')
    @classmethod
    def validate_account_type(cls, v):
        if v not in ['individual', 'corporate']:
            raise ValueError('account_type must be either "individual" or "corporate"')
        return v
    
    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v):
        if v is not None and v.strip():
            # Basic phone validation - can be enhanced
            phone = v.strip()
            if len(phone) < 10:
                raise ValueError('Phone number must be at least 10 digits')
            return phone
        return v
    
    def model_post_init(self, __context):
        """Validate corporate account requirements"""
        if self.account_type == 'corporate':
            if not self.company_name or not self.company_name.strip():
                raise ValueError('company_name is required for corporate accounts')
            if not self.tax_number or not self.tax_number.strip():
                raise ValueError('tax_number is required for corporate accounts')

class UserLogin(BaseModel):
    """Schema for user login"""
    email: EmailStr
    password: str

class GoogleOAuthData(BaseModel):
    """Schema for Google OAuth profile data"""
    email: EmailStr
    full_name: str
    avatar_url: Optional[str] = None
    provider: str = 'google'

class UserResponse(BaseModel):
    """Schema for user response"""
    id: int
    email: str
    full_name: str
    credits: int
    is_premium: bool
    provider: str
    avatar_url: Optional[str]
    role: str
    account_type: str
    phone: Optional[str]
    tax_number: Optional[str]
    company_name: Optional[str]
    created_at: datetime
    last_login: Optional[datetime]
    
    model_config = {"from_attributes": True}

class TokenResponse(BaseModel):
    """Schema for token response"""
    access_token: str
    token_type: str
    user: UserResponse

class UserUpdate(BaseModel):
    """Schema for user updates"""
    full_name: Optional[str] = None
    credits: Optional[int] = None
    is_premium: Optional[bool] = None
    role: Optional[str] = None
    
    @field_validator('full_name')
    @classmethod
    def validate_full_name(cls, v):
        if v is not None and (not v or not v.strip()):
            raise ValueError('full_name cannot be empty')
        return v.strip() if v else v
    
    @field_validator('role')
    @classmethod
    def validate_role(cls, v):
        if v is not None and v not in ['user', 'admin']:
            raise ValueError('role must be either "user" or "admin"')
        return v

class SmileProcessingRequest(BaseModel):
    """Schema for smile processing request"""
    original_image_path: str
    shade: str
    
    @field_validator('original_image_path')
    @classmethod
    def validate_image_path(cls, v):
        if not v or not v.strip():
            raise ValueError('original_image_path is required')
        return v.strip()
    
    @field_validator('shade')
    @classmethod
    def validate_shade(cls, v):
        if not v or not v.strip():
            raise ValueError('shade is required')
        return v.strip()

class SmileProcessingResponse(BaseModel):
    """Schema for smile processing response"""
    success: bool
    processed_image_path: str
    original_image_path: str
    shade: str
    remaining_credits: int
    message: str

class AdminDashboardStats(BaseModel):
    """Schema for admin dashboard statistics"""
    total_users: int
    new_users_today: int
    total_smiles_generated: int
    total_credits_consumed: int
    active_users_last_7_days: int
    premium_users: int

class AdminUserListResponse(BaseModel):
    """Schema for admin user list with pagination"""
    users: list[UserResponse]
    total: int
    page: int
    per_page: int
    total_pages: int

class AdminCreditAssignment(BaseModel):
    """Schema for admin credit assignment"""
    user_id: int
    credits_to_add: int
    description: Optional[str] = None
    
    @field_validator('credits_to_add')
    @classmethod
    def validate_credits(cls, v):
        if v <= 0:
            raise ValueError('credits_to_add must be positive')
        if v > 1000:
            raise ValueError('credits_to_add cannot exceed 1000')
        return v

class AdminCreditAssignmentResponse(BaseModel):
    """Schema for admin credit assignment response"""
    success: bool
    user_id: int
    new_credit_balance: int
    credits_added: int
    message: str

class SystemHealthResponse(BaseModel):
    """Schema for system health monitoring"""
    status: str
    database_status: str
    redis_status: Optional[str] = None
    disk_usage_percent: Optional[float] = None
    memory_usage_percent: Optional[float] = None
    uptime_seconds: Optional[int] = None
    timestamp: datetime

class AdminTransactionResponse(BaseModel):
    """Schema for admin transaction response"""
    id: int
    admin_id: int
    target_user_id: int
    transaction_type: str
    amount: Optional[int]
    description: Optional[str]
    created_at: datetime
    admin_name: str
    target_user_name: str
    
    model_config = {"from_attributes": True}

class SessionData(BaseModel):
    """Schema for NextAuth-compatible session data validation"""
    sub: str  # Subject (email)
    user_id: int
    email: str
    full_name: str
    credits: int
    role: str
    is_premium: bool
    provider: str
    avatar_url: Optional[str] = None
    exp: Optional[int] = None  # Expiration timestamp
    iat: Optional[int] = None  # Issued at timestamp
    type: Optional[str] = None  # Token type
    
    @field_validator('role')
    @classmethod
    def validate_role(cls, v):
        if v not in ['user', 'admin']:
            raise ValueError('role must be either "user" or "admin"')
        return v
    
    @field_validator('provider')
    @classmethod
    def validate_provider(cls, v):
        if v not in ['credentials', 'google']:
            raise ValueError('provider must be either "credentials" or "google"')
        return v

class SessionValidationResponse(BaseModel):
    """Schema for session validation response"""
    valid: bool
    session_data: Optional[SessionData] = None
    error: Optional[str] = None

class ProcessedImageResponse(BaseModel):
    """Schema for processed image response"""
    id: int
    user_id: int
    original_path: str
    processed_path: str
    shade: str
    ai_report: Optional[str]
    created_at: datetime
    days_until_deletion: Optional[int] = None  # None for premium users
    
    model_config = {"from_attributes": True}

class GalleryResponse(BaseModel):
    """Schema for user gallery response"""
    images: list[ProcessedImageResponse]
    total_count: int
    is_premium: bool
    retention_message: str

class PurchaseAttemptRequest(BaseModel):
    """Schema for purchase attempt logging"""
    package_name: str
    credits: int
    price: str
    
    @field_validator('package_name')
    @classmethod
    def validate_package_name(cls, v):
        if v not in ['Starter', 'Pro', 'Elite']:
            raise ValueError('package_name must be one of: Starter, Pro, Elite')
        return v
    
    @field_validator('credits')
    @classmethod
    def validate_credits(cls, v):
        if v <= 0:
            raise ValueError('credits must be positive')
        return v

class PurchaseAttemptResponse(BaseModel):
    """Schema for purchase attempt response"""
    success: bool
    message: str
    attempt_id: int
    package_name: str
    credits: int
    price: str

# Error Handling Schemas
class ErrorDetail(BaseModel):
    """Schema for detailed error information"""
    code: str
    message: str
    field: Optional[str] = None
    context: Optional[dict] = None

class ErrorResponse(BaseModel):
    """Schema for standardized error responses"""
    model_config = ConfigDict(json_encoders={datetime: lambda v: v.isoformat()})
    
    error: bool = True
    error_code: str
    message: str
    details: Optional[list[ErrorDetail]] = None
    timestamp: datetime
    request_id: Optional[str] = None
    
    @classmethod
    def create(
        cls, 
        error_code: str, 
        message: str, 
        details: Optional[list[ErrorDetail]] = None,
        request_id: Optional[str] = None
    ):
        return cls(
            error_code=error_code,
            message=message,
            details=details or [],
            timestamp=datetime.utcnow(),
            request_id=request_id
        )

class ValidationErrorResponse(ErrorResponse):
    """Schema for validation error responses"""
    error_code: str = "VALIDATION_ERROR"
    
    @classmethod
    def from_validation_error(cls, validation_error, request_id: Optional[str] = None):
        details = []
        for error in validation_error.errors():
            field = ".".join(str(loc) for loc in error["loc"]) if error.get("loc") else None
            details.append(ErrorDetail(
                code="FIELD_VALIDATION",
                message=error["msg"],
                field=field,
                context={"input": str(error.get("input", ""))}  # Convert to string to avoid serialization issues
            ))
        
        return cls(
            message="Validation failed for one or more fields",
            details=details,
            timestamp=datetime.utcnow(),
            request_id=request_id
        )

class CreditSystemErrorResponse(ErrorResponse):
    """Schema for credit system specific errors"""
    current_credits: Optional[int] = None
    required_credits: Optional[int] = None
    
    @classmethod
    def insufficient_credits(cls, current_credits: int, required_credits: int = 1, request_id: Optional[str] = None):
        return cls(
            error_code="INSUFFICIENT_CREDITS",
            message=f"You need {required_credits} credit(s) to perform this action. You currently have {current_credits} credit(s).",
            current_credits=current_credits,
            required_credits=required_credits,
            timestamp=datetime.utcnow(),
            request_id=request_id
        )
    
    @classmethod
    def credit_processing_error(cls, message: str, request_id: Optional[str] = None):
        return cls(
            error_code="CREDIT_PROCESSING_ERROR",
            message=message,
            timestamp=datetime.utcnow(),
            request_id=request_id
        )

class AuthenticationErrorResponse(ErrorResponse):
    """Schema for authentication specific errors"""
    
    @classmethod
    def invalid_credentials(cls, request_id: Optional[str] = None):
        return cls(
            error_code="INVALID_CREDENTIALS",
            message="The email or password you entered is incorrect. Please check your credentials and try again.",
            timestamp=datetime.utcnow(),
            request_id=request_id
        )
    
    @classmethod
    def token_expired(cls, request_id: Optional[str] = None):
        return cls(
            error_code="TOKEN_EXPIRED",
            message="Your session has expired. Please sign in again to continue.",
            timestamp=datetime.utcnow(),
            request_id=request_id
        )
    
    @classmethod
    def unauthorized_access(cls, required_role: str = None, request_id: Optional[str] = None):
        message = "You don't have permission to access this resource."
        if required_role:
            message += f" {required_role.title()} access is required."
        
        return cls(
            error_code="UNAUTHORIZED_ACCESS",
            message=message,
            timestamp=datetime.utcnow(),
            request_id=request_id
        )

class SystemErrorResponse(ErrorResponse):
    """Schema for system-level errors"""
    
    @classmethod
    def database_error(cls, request_id: Optional[str] = None):
        return cls(
            error_code="DATABASE_ERROR",
            message="A database error occurred. Please try again in a few moments.",
            timestamp=datetime.utcnow(),
            request_id=request_id
        )
    
    @classmethod
    def service_unavailable(cls, service_name: str = "service", request_id: Optional[str] = None):
        return cls(
            error_code="SERVICE_UNAVAILABLE",
            message=f"The {service_name} is temporarily unavailable. Please try again later.",
            timestamp=datetime.utcnow(),
            request_id=request_id
        )
    
    @classmethod
    def processing_error(cls, message: str = None, request_id: Optional[str] = None):
        return cls(
            error_code="PROCESSING_ERROR",
            message=message or "An error occurred while processing your request. Please try again.",
            timestamp=datetime.utcnow(),
            request_id=request_id
        )