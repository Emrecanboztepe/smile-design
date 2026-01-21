# Design Document

## Overview

The Dentalux SaaS Transformation converts the existing smile makeover application into a comprehensive commercial platform with user management, credit-based billing, premium subscriptions, and administrative controls. The system maintains the existing Next.js + FastAPI + PostgreSQL architecture while adding multi-tenancy, business logic, and monetization capabilities.

The transformation introduces five core modules: User & Credit Infrastructure (backend user management and credit system), Commercial Logic (credit validation and consumption), Advanced Admin Panel (management dashboard and analytics), User Interface (credit display and gallery), and Technical Requirements (authentication, authorization, and database migrations).

## Architecture

### System Architecture

The platform maintains a three-tier architecture:

**Frontend Layer (Next.js 14)**
- User interface with TypeScript and Tailwind CSS
- NextAuth.js for authentication and session management
- React components for admin dashboard, user gallery, and credit management
- Real-time credit balance display and user avatar integration

**Backend Layer (FastAPI)**
- RESTful API with Pydantic models for data validation
- SQLAlchemy ORM with PostgreSQL database
- Alembic for database migrations and schema versioning
- Background tasks for automated data cleanup

**Data Layer (PostgreSQL)**
- Enhanced User model with SaaS-specific fields
- Image processing records with user association
- Admin transaction logging and audit trails
- Optimized indexes for performance at scale

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant N as NextAuth
    participant B as Backend
    participant D as Database

    U->>F: Login Request
    F->>N: Authenticate
    alt Google OAuth
        N->>Google: OAuth Flow
        Google->>N: User Profile
        N->>B: Create/Update User
        B->>D: Store Profile Data
    else Credentials
        N->>B: Validate Credentials
        B->>D: Check User
    end
    N->>F: Session with Credits/Role
    F->>U: Authenticated Interface
```

## Components and Interfaces

### Backend Components

**User Management (`models.py`)**
```python
class User(Base):
    id: int
    email: str
    full_name: str  # Required field
    credits: int = 2  # Default credits for new users
    is_premium: bool = False  # Premium subscription status
    provider: str = 'credentials'  # 'google' or 'credentials'
    avatar_url: Optional[str]  # Google profile image
    role: str = 'user'  # 'user' or 'admin'
    created_at: datetime
    last_login: Optional[datetime]
```

**Credit System (`routers/smile.py`)**
- Credit validation before processing
- Atomic credit deduction on successful operations
- Error handling for insufficient credits (HTTP 402)

**Admin API (`routers/admin.py`)**
- Dashboard statistics endpoint
- User management with pagination
- Credit assignment functionality
- System health monitoring

### Frontend Components

**Authentication Integration**
- NextAuth session enhancement with credits and role
- Header component with credit balance and avatar
- Protected routes with role-based access control

**Admin Dashboard (`app/admin/dashboard/page.tsx`)**
- Real-time statistics cards
- User management table with search
- Credit assignment interface
- System health indicators

**User Gallery (`app/dashboard/page.tsx`)**
- Personal image history
- Retention countdown for non-premium users
- Premium user benefits display

## Data Models

### Enhanced User Model

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    credits INTEGER DEFAULT 2,
    is_premium BOOLEAN DEFAULT FALSE,
    provider VARCHAR(50) DEFAULT 'credentials',
    avatar_url TEXT,
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at);
```

### Image Processing Records

```sql
CREATE TABLE processed_images (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    original_path TEXT NOT NULL,
    processed_path TEXT NOT NULL,
    shade VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ai_report TEXT
);

CREATE INDEX idx_processed_images_user_id ON processed_images(user_id);
CREATE INDEX idx_processed_images_created_at ON processed_images(created_at);
```

### Admin Transaction Log

```sql
CREATE TABLE admin_transactions (
    id SERIAL PRIMARY KEY,
    admin_id INTEGER REFERENCES users(id),
    target_user_id INTEGER REFERENCES users(id),
    transaction_type VARCHAR(50) NOT NULL,
    amount INTEGER,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated:
- Properties 1.1, 1.2, 1.3 can be combined into a comprehensive user registration property
- Properties 3.1, 3.3, 3.4 can be unified into a credit transaction property
- Properties 4.1, 4.2, 4.3 can be merged into an admin dashboard data property
- Properties 8.1, 8.2, 8.3, 8.4 can be consolidated into a data cleanup property

### Core Properties

**Property 1: User Registration Completeness**
*For any* valid registration request, the system should create a user record with full_name, exactly 2 credits, is_premium=False, and appropriate provider information
**Validates: Requirements 1.1, 1.2, 1.3**

**Property 2: OAuth Profile Integration**
*For any* Google OAuth authentication, the system should capture and store full_name and avatar_url from the Google profile data
**Validates: Requirements 1.4, 1.5**

**Property 3: Session Data Consistency**
*For any* authenticated user, the NextAuth session should contain exactly the required fields: id, credits, role, and full_name
**Validates: Requirements 2.3, 10.3**

**Property 4: Credit Transaction Atomicity**
*For any* smile processing request, if the user has sufficient credits (≥1), the operation should either complete successfully with credits decremented by 1, or fail with credits unchanged
**Validates: Requirements 3.1, 3.3, 3.4, 3.5**

**Property 5: Admin Authorization**
*For any* admin endpoint access, the system should verify the user role equals 'admin' before allowing access, returning HTTP 403 for non-admin users
**Validates: Requirements 5.5, 10.2**

**Property 6: User Data Isolation**
*For any* authenticated user accessing their gallery, the system should display only images belonging to that specific user
**Validates: Requirements 6.1**

**Property 7: Premium Data Retention**
*For any* cleanup operation, premium users' images should be preserved regardless of age, while non-premium users' images older than 15 days should be removed
**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

**Property 8: Migration Data Preservation**
*For any* database migration, existing user data should be preserved while new columns are added with correct default values
**Validates: Requirements 9.1, 9.2, 9.3**

**Property 9: Authentication Validation**
*For any* authentication attempt, the system should validate credentials against database records and log security events appropriately
**Validates: Requirements 10.1, 10.5**

**Property 10: Credit Deduction Round Trip**
*For any* user with credits, performing a successful smile processing operation and then checking the credit balance should show exactly one less credit than before
**Validates: Requirements 3.3, 3.4**

## Error Handling

### Credit System Errors
- **Insufficient Credits (HTTP 402)**: Clear messaging about credit requirements
- **Processing Failures**: Credits preserved, detailed error logging
- **Concurrent Access**: Database-level locking for credit operations

### Authentication Errors
- **Invalid Credentials (HTTP 401)**: Security event logging
- **Unauthorized Access (HTTP 403)**: Role-based access denial
- **Session Expiry**: Graceful redirect to login

### Admin Panel Errors
- **Invalid User Operations**: Validation before credit assignment
- **System Health Failures**: Graceful degradation with status indicators
- **Data Export Limits**: Pagination and rate limiting

### Data Cleanup Errors
- **File System Access**: Graceful handling of permission issues
- **Database Consistency**: Transaction rollback on partial failures
- **Logging Failures**: Fallback logging mechanisms

## Testing Strategy

### Dual Testing Approach

The system requires both unit testing and property-based testing for comprehensive coverage:

**Unit Testing**
- Specific examples demonstrating correct behavior
- Integration points between components
- Edge cases and error conditions
- Authentication flow validation
- Admin panel functionality

**Property-Based Testing**
- Universal properties across all inputs using Hypothesis (Python) and fast-check (TypeScript)
- Minimum 100 iterations per property test
- Each property test tagged with format: **Feature: dentalux-saas-transformation, Property {number}: {property_text}**
- Credit system validation across random user states
- Data cleanup verification with various user configurations
- Authentication and authorization testing with random credentials

**Testing Framework Configuration**
- Backend: pytest with Hypothesis for property-based testing
- Frontend: Jest with fast-check for property-based testing
- Integration: Playwright for end-to-end user flows
- Database: pytest-postgresql for isolated test databases

**Property Test Requirements**
- Each correctness property implemented by exactly one property-based test
- Tests run with minimum 100 iterations for statistical confidence
- Smart generators that constrain input space appropriately
- No mocking for core business logic validation