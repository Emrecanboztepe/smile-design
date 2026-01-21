# Dentalux SaaS API Documentation

Complete API reference for the Dentalux SaaS platform backend services.

## Base Information

- **Base URL**: `http://localhost:8000` (development)
- **API Version**: 1.0.0
- **Content Type**: `application/json`
- **Authentication**: JWT Bearer tokens via NextAuth

---

## Authentication Flow

### Overview
The Dentalux platform uses NextAuth.js for authentication with support for:
1. **Credentials Authentication**: Email/password login
2. **Google OAuth**: Social login with Google

### Authentication Process

```mermaid
sequenceDiagram
    participant C as Client
    participant N as NextAuth
    participant B as Backend API
    participant D as Database

    C->>N: Login Request
    alt Credentials Login
        N->>B: POST /auth/login
        B->>D: Validate User
        D-->>B: User Data
        B-->>N: JWT Token + User Info
    else Google OAuth
        N->>Google: OAuth Flow
        Google-->>N: User Profile
        N->>B: POST /auth/oauth/google
        B->>D: Create/Update User
        D-->>B: User Data
        B-->>N: JWT Token + User Info
    end
    N-->>C: Session with Credits/Role
```

---

## API Endpoints

### 1. Authentication Endpoints

#### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "full_name": "John Doe"
}
```

**Response (201 Created):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "John Doe",
    "credits": 2,
    "is_premium": false,
    "role": "user",
    "provider": "credentials",
    "avatar_url": null,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid input data
- `409 Conflict`: Email already exists

---

#### POST /auth/login
Authenticate user with credentials.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response (200 OK):**
```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "John Doe",
    "credits": 2,
    "is_premium": false,
    "role": "user",
    "provider": "credentials",
    "avatar_url": null,
    "last_login": "2024-01-15T10:30:00Z"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `404 Not Found`: User not found

---

#### POST /auth/oauth/google
Handle Google OAuth authentication.

**Request Body:**
```json
{
  "email": "user@gmail.com",
  "full_name": "John Doe",
  "avatar_url": "https://lh3.googleusercontent.com/...",
  "provider": "google"
}
```

**Response (200 OK):**
```json
{
  "message": "OAuth authentication successful",
  "user_id": 1,
  "credits": 2,
  "role": "user",
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

---

### 2. Smile Processing Endpoints

#### POST /smile/process
Process an image for teeth whitening.

**Authentication Required**: Yes

**Request (multipart/form-data):**
- `image`: Image file (JPEG, PNG, WEBP)
- `shade`: Whitening shade ("Natural", "B1", "A1")

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Smile processing completed successfully",
  "processed_image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
  "original_image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
  "shade": "A1",
  "ai_report": "Professional smile analysis: The teeth show excellent alignment...",
  "processing_time": 3.2,
  "credits_remaining": 1
}
```

**Error Responses:**
- `400 Bad Request`: Invalid image or shade
- `401 Unauthorized`: Authentication required
- `402 Payment Required`: Insufficient credits
- `413 Payload Too Large`: Image file too large
- `422 Unprocessable Entity`: No face detected in image

---

### 3. User Gallery Endpoints

#### GET /gallery/images
Get user's processed images.

**Authentication Required**: Yes

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 50)

**Response (200 OK):**
```json
{
  "images": [
    {
      "id": 1,
      "original_path": "/uploads/original_123.jpg",
      "processed_path": "/uploads/processed_123.jpg",
      "shade": "A1",
      "created_at": "2024-01-15T10:30:00Z",
      "ai_report": "Professional analysis...",
      "days_until_deletion": 12
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "total_pages": 3
}
```

---

#### GET /gallery/images/{image_id}
Get specific image details.

**Authentication Required**: Yes

**Response (200 OK):**
```json
{
  "id": 1,
  "original_path": "/uploads/original_123.jpg",
  "processed_path": "/uploads/processed_123.jpg",
  "shade": "A1",
  "created_at": "2024-01-15T10:30:00Z",
  "ai_report": "Professional analysis...",
  "days_until_deletion": 12
}
```

**Error Responses:**
- `403 Forbidden`: Image belongs to another user
- `404 Not Found`: Image not found

---

### 4. Credit Management Endpoints

#### GET /credits/balance
Get user's current credit balance.

**Authentication Required**: Yes

**Response (200 OK):**
```json
{
  "credits": 5,
  "is_premium": false,
  "last_updated": "2024-01-15T10:30:00Z"
}
```

---

#### POST /credits/purchase-attempt
Log a credit purchase attempt (placeholder for payment integration).

**Authentication Required**: Yes

**Request Body:**
```json
{
  "package": "starter",
  "credits": 10,
  "amount": 9.99,
  "currency": "USD"
}
```

**Response (200 OK):**
```json
{
  "message": "Purchase attempt logged successfully",
  "attempt_id": "attempt_123456",
  "status": "pending",
  "package": "starter",
  "credits": 10,
  "amount": 9.99
}
```

---

### 5. Admin Endpoints

#### GET /admin/dashboard/stats
Get dashboard statistics (admin only).

**Authentication Required**: Yes (Admin role)

**Response (200 OK):**
```json
{
  "total_users": 1250,
  "new_users_today": 15,
  "total_smiles_generated": 5420,
  "total_credits_consumed": 8930,
  "premium_users": 89,
  "active_users_last_7_days": 342
}
```

---

#### GET /admin/users
Get paginated list of users (admin only).

**Authentication Required**: Yes (Admin role)

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `search`: Search by email or name
- `role`: Filter by role ("user", "admin")

**Response (200 OK):**
```json
{
  "users": [
    {
      "id": 1,
      "email": "user@example.com",
      "full_name": "John Doe",
      "credits": 5,
      "is_premium": false,
      "role": "user",
      "provider": "credentials",
      "created_at": "2024-01-15T10:30:00Z",
      "last_login": "2024-01-16T14:20:00Z",
      "total_images": 3
    }
  ],
  "total": 1250,
  "page": 1,
  "limit": 20,
  "total_pages": 63
}
```

---

#### POST /admin/users/{user_id}/credits
Add credits to a user account (admin only).

**Authentication Required**: Yes (Admin role)

**Request Body:**
```json
{
  "credits": 10,
  "reason": "Customer support credit adjustment"
}
```

**Response (200 OK):**
```json
{
  "message": "Credits added successfully",
  "user_id": 1,
  "credits_added": 10,
  "new_balance": 15,
  "transaction_id": "txn_123456"
}
```

---

#### GET /admin/health
Get system health status (admin only).

**Authentication Required**: Yes (Admin role)

**Response (200 OK):**
```json
{
  "status": "healthy",
  "database": {
    "status": "connected",
    "response_time_ms": 12
  },
  "redis": {
    "status": "connected",
    "response_time_ms": 3
  },
  "gemini_ai": {
    "status": "available",
    "response_time_ms": 245
  },
  "disk_usage": {
    "total_gb": 100,
    "used_gb": 45,
    "available_gb": 55
  },
  "uptime_seconds": 86400
}
```

---

## Error Handling

### Standard Error Response Format
```json
{
  "error": {
    "code": "INSUFFICIENT_CREDITS",
    "message": "User has insufficient credits for this operation",
    "details": {
      "required_credits": 1,
      "available_credits": 0
    }
  },
  "timestamp": "2024-01-15T10:30:00Z",
  "path": "/smile/process"
}
```

### HTTP Status Codes

| Code | Description | Usage |
|------|-------------|-------|
| 200 | OK | Successful request |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid request data |
| 401 | Unauthorized | Authentication required |
| 402 | Payment Required | Insufficient credits |
| 403 | Forbidden | Access denied |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists |
| 413 | Payload Too Large | File too large |
| 422 | Unprocessable Entity | Validation error |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |

### Common Error Codes

| Code | Description |
|------|-------------|
| `INVALID_CREDENTIALS` | Invalid email or password |
| `USER_NOT_FOUND` | User account not found |
| `EMAIL_ALREADY_EXISTS` | Email already registered |
| `INSUFFICIENT_CREDITS` | Not enough credits for operation |
| `INVALID_IMAGE_FORMAT` | Unsupported image format |
| `NO_FACE_DETECTED` | No face found in image |
| `FILE_TOO_LARGE` | Image file exceeds size limit |
| `RATE_LIMIT_EXCEEDED` | Too many requests |
| `ADMIN_ACCESS_REQUIRED` | Admin role required |
| `INVALID_TOKEN` | JWT token invalid or expired |

---

## Rate Limiting

### Default Limits
- **General API**: 100 requests per minute per IP
- **Image Processing**: 10 requests per minute per user
- **Authentication**: 5 attempts per minute per IP

### Rate Limit Headers
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642248600
```

---

## Authentication Headers

### JWT Token Usage
Include the JWT token in the Authorization header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Token Payload
```json
{
  "sub": "1",
  "email": "user@example.com",
  "role": "user",
  "exp": 1642248600,
  "iat": 1642162200
}
```

---

## File Upload Specifications

### Supported Image Formats
- JPEG (.jpg, .jpeg)
- PNG (.png)
- WebP (.webp)

### File Size Limits
- Maximum file size: 10MB
- Recommended size: 1-5MB for optimal processing

### Image Requirements
- Minimum resolution: 300x300 pixels
- Face must be clearly visible
- Good lighting conditions
- Single face per image

---

## Webhooks (Future Implementation)

### Credit Purchase Webhook
```json
{
  "event": "credit.purchased",
  "data": {
    "user_id": 1,
    "credits_purchased": 50,
    "amount_paid": 49.99,
    "currency": "USD",
    "transaction_id": "txn_123456"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### User Registration Webhook
```json
{
  "event": "user.registered",
  "data": {
    "user_id": 1,
    "email": "user@example.com",
    "provider": "google",
    "referral_code": null
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## SDK Examples

### Python SDK Example
```python
import requests

class DentaluxAPI:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.headers = {"Authorization": f"Bearer {token}"}
    
    def process_smile(self, image_path, shade="A1"):
        with open(image_path, 'rb') as f:
            files = {'image': f}
            data = {'shade': shade}
            response = requests.post(
                f"{self.base_url}/smile/process",
                files=files,
                data=data,
                headers=self.headers
            )
        return response.json()

# Usage
api = DentaluxAPI("http://localhost:8000", "your_jwt_token")
result = api.process_smile("photo.jpg", "A1")
```

### JavaScript SDK Example
```javascript
class DentaluxAPI {
  constructor(baseUrl, token) {
    this.baseUrl = baseUrl;
    this.headers = {
      'Authorization': `Bearer ${token}`
    };
  }

  async processSmile(imageFile, shade = 'A1') {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('shade', shade);

    const response = await fetch(`${this.baseUrl}/smile/process`, {
      method: 'POST',
      headers: this.headers,
      body: formData
    });

    return response.json();
  }
}

// Usage
const api = new DentaluxAPI('http://localhost:8000', 'your_jwt_token');
const result = await api.processSmile(imageFile, 'A1');
```

---

## Testing the API

### Using curl

**Register User:**
```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "full_name": "Test User"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

**Process Image:**
```bash
curl -X POST http://localhost:8000/smile/process \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "image=@photo.jpg" \
  -F "shade=A1"
```

### Using Postman

1. Import the API collection (if available)
2. Set up environment variables:
   - `base_url`: http://localhost:8000
   - `jwt_token`: Your JWT token
3. Use the pre-configured requests

---

This completes the API documentation for the Dentalux SaaS platform. For interactive API exploration, visit http://localhost:8000/docs when the backend is running.