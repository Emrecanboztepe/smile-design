# Security Implementation Guide

This document describes the security features implemented in the Dentalux SaaS platform.

## Overview

The security implementation includes multiple layers of protection:

1. **Role-based Access Control (RBAC)**
2. **CSRF Protection**
3. **Rate Limiting**
4. **Input Validation**
5. **Security Headers**
6. **Security Event Logging**

## Backend Security Features

### 1. Security Middleware Stack

The security middleware is applied in the following order:

1. **Security Headers Middleware** - Adds security headers to all responses
2. **Rate Limiting Middleware** - Prevents abuse by limiting requests per IP
3. **Input Validation Middleware** - Validates request size and content type
4. **CSRF Protection Middleware** - Protects against Cross-Site Request Forgery

### 2. Role-Based Access Control

#### Role Hierarchy
- `user` (level 0) - Basic authenticated user
- `premium` (level 1) - Premium subscriber
- `moderator` (level 2) - Content moderator
- `admin` (level 3) - System administrator
- `superadmin` (level 4) - Super administrator

#### Usage
```python
from security_middleware import require_admin, require_user

@router.get("/admin/users")
async def get_users(admin_user: User = Depends(require_admin)):
    # Only admin users can access this endpoint
    pass
```

### 3. CSRF Protection

CSRF tokens are required for all state-changing operations (POST, PUT, PATCH, DELETE).

#### Getting a CSRF Token
```bash
GET /auth/csrf-token
Authorization: Bearer <jwt_token>
```

#### Using CSRF Token
```bash
POST /admin/users/123/credits
Authorization: Bearer <jwt_token>
X-CSRF-Token: <csrf_token>
```

### 4. Security Event Logging

All security events are logged for monitoring and audit purposes:

- Authentication failures
- Authorization failures
- Suspicious activities
- Rate limit violations
- CSRF violations

### 5. Security Headers

The following security headers are automatically added to all responses:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`
- `Strict-Transport-Security` (HTTPS only)

## Frontend Security Features

### 1. Route Protection Middleware

Next.js middleware automatically protects routes based on user roles:

```typescript
// Protected routes configuration
const protectedRoutes = {
  '/admin': 'admin',
  '/dashboard': 'user',
  '/credits': 'user',
}
```

### 2. Secure API Client

The `SecureAPIClient` class automatically handles:

- JWT token authentication
- CSRF token management
- Request/response validation
- Error handling

#### Usage
```typescript
import { apiClient } from '@/lib/security'

// Automatically includes authentication and CSRF tokens
const userData = await apiClient.get('/auth/me')
const result = await apiClient.post('/admin/users/123/credits', { credits: 10 })
```

### 3. Role-Based Components

Use role guards to conditionally render components:

```typescript
import { AdminGuard, AuthGuard } from '@/hooks/useRoleAccess'

// Only show to admin users
<AdminGuard>
  <AdminPanel />
</AdminGuard>

// Show to any authenticated user
<AuthGuard>
  <UserDashboard />
</AuthGuard>
```

### 4. Input Sanitization

The `InputSanitizer` class provides utilities for:

- HTML sanitization (XSS prevention)
- Email validation
- Password strength validation
- General input cleaning

## Configuration

### Environment Variables

```bash
# Security settings
NEXTAUTH_SECRET=your-secret-key-here
RATE_LIMIT_CALLS=100
RATE_LIMIT_PERIOD=60
MAX_REQUEST_SIZE=10485760  # 10MB
SESSION_TIMEOUT_MINUTES=1440  # 24 hours

# Testing (disables security middleware)
TESTING=false
```

### Security Configuration

The `SecurityConfig` class in `security_config.py` contains all security settings:

- Route classifications (protected, admin, public, CSRF-exempt)
- Rate limiting settings
- File upload restrictions
- Suspicious activity patterns
- Password policy requirements

## Testing

Security middleware is automatically disabled during testing by setting `TESTING=true`.

Run security tests:
```bash
python -m pytest tests/test_security_middleware.py -v
```

## Best Practices

### Backend
1. Always use role dependencies for protected endpoints
2. Validate all input data using Pydantic models
3. Log security events for monitoring
4. Use HTTPS in production
5. Regularly update dependencies

### Frontend
1. Use the secure API client for all backend requests
2. Implement role guards for sensitive components
3. Sanitize user input before display
4. Validate forms on both client and server side
5. Handle authentication errors gracefully

## Security Checklist

- [ ] All admin endpoints protected with role checks
- [ ] CSRF tokens implemented for state-changing operations
- [ ] Rate limiting configured appropriately
- [ ] Security headers enabled
- [ ] Input validation in place
- [ ] Security event logging active
- [ ] HTTPS configured in production
- [ ] Regular security testing performed

## Incident Response

In case of security incidents:

1. Check security event logs
2. Review rate limiting and access patterns
3. Verify CSRF token validation
4. Check authentication and authorization logs
5. Monitor for suspicious activities

## Updates and Maintenance

- Regularly review and update security configurations
- Monitor security event logs
- Update dependencies for security patches
- Conduct periodic security audits
- Test security features after updates