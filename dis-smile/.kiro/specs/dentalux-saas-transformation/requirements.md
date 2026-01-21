# Requirements Document

## Introduction

This feature transforms the existing Dentalux smile makeover application from a simple image processing tool into a comprehensive commercial SaaS platform. The system will implement user management, credit-based billing, premium subscriptions, advanced admin dashboard, and business logic to create a scalable multi-tenant platform with proper data governance and monetization capabilities.

## Glossary

- **Dentalux Platform**: The complete SaaS application combining Next.js frontend and FastAPI backend
- **Credit System**: Token-based billing mechanism where users consume credits for smile processing operations
- **Premium User**: Subscriber with enhanced features including 15-day data retention guarantee
- **Admin Dashboard**: Management interface for platform administrators to monitor users, credits, and system health
- **Business Logic**: Credit validation, consumption tracking, and automated data cleanup processes
- **User Gallery**: Personal interface where users can view their processed images and retention status
- **Data Retention Policy**: Automated cleanup system that removes non-premium user data after 15 days
- **NextAuth Session**: Authentication session containing user credits, role, and identification information
- **Migration System**: Alembic-based database schema versioning and upgrade mechanism

## Requirements

### Requirement 1

**User Story:** As a new user, I want to register with my full name and receive initial credits, so that I can start using the smile makeover service immediately.

#### Acceptance Criteria

1. WHEN a user accesses the registration endpoint THEN the Dentalux Platform SHALL require full_name as a mandatory field
2. WHEN a user completes registration THEN the Dentalux Platform SHALL create a User record with 2 default credits
3. WHEN a user registers THEN the Dentalux Platform SHALL set is_premium to False and provider to 'credentials'
4. WHEN a user registers via Google OAuth THEN the Dentalux Platform SHALL capture full_name and avatar_url from Google profile
5. WHEN Google OAuth user data is received THEN the Dentalux Platform SHALL update or create User record with Google provider information

### Requirement 2

**User Story:** As a user, I want to see my credit balance and avatar in the interface, so that I can track my usage and personalize my experience.

#### Acceptance Criteria

1. WHEN a user is authenticated THEN the Dentalux Platform SHALL display current credit balance in the header
2. WHEN a user has an avatar_url THEN the Dentalux Platform SHALL display the user avatar in the header
3. WHEN NextAuth session is created THEN the Dentalux Platform SHALL include credits, role, and user id in session data
4. WHEN useSession hook is called THEN the Dentalux Platform SHALL provide access to credits and role information
5. WHEN credit balance changes THEN the Dentalux Platform SHALL update the display immediately

### Requirement 3

**User Story:** As a user, I want my smile processing requests to consume credits appropriately, so that I understand the cost of using the service.

#### Acceptance Criteria

1. WHEN a user requests smile processing THEN the Dentalux Platform SHALL check if user credits are greater than or equal to 1
2. WHEN user credits are less than 1 THEN the Dentalux Platform SHALL return HTTP 402 Payment Required error
3. WHEN smile processing completes successfully THEN the Dentalux Platform SHALL decrement user credits by 1
4. WHEN credit deduction occurs THEN the Dentalux Platform SHALL persist the change to the database immediately
5. WHEN processing fails THEN the Dentalux Platform SHALL not deduct credits from user account

### Requirement 4

**User Story:** As a platform administrator, I want a comprehensive dashboard to monitor system health and user activity, so that I can manage the platform effectively.

#### Acceptance Criteria

1. WHEN admin accesses dashboard stats endpoint THEN the Dentalux Platform SHALL return total user count with today's new registrations
2. WHEN admin requests dashboard data THEN the Dentalux Platform SHALL provide total generated smiles and total consumed credits
3. WHEN admin checks system health THEN the Dentalux Platform SHALL ping Redis and database connections and report status
4. WHEN admin views user list THEN the Dentalux Platform SHALL display users with pagination including credits, registration date, and last login
5. WHEN admin adds credits to user THEN the Dentalux Platform SHALL update user credit balance and log the transaction

### Requirement 5

**User Story:** As a platform administrator, I want a modern dashboard interface with real-time analytics, so that I can visualize platform performance and user engagement.

#### Acceptance Criteria

1. WHEN admin dashboard loads THEN the Dentalux Platform SHALL display charts showing daily registration trends using recharts library
2. WHEN dashboard renders THEN the Dentalux Platform SHALL show live tables of recent user registrations and recent smile processing activities
3. WHEN admin searches users THEN the Dentalux Platform SHALL provide user search functionality with real-time filtering
4. WHEN admin manages credits THEN the Dentalux Platform SHALL provide credit assignment interface with confirmation dialogs
5. WHEN admin role is required THEN the Dentalux Platform SHALL restrict access to users with role equals 'admin'

### Requirement 6

**User Story:** As a user, I want to view my personal gallery of processed images, so that I can access my smile makeover history.

#### Acceptance Criteria

1. WHEN user accesses gallery THEN the Dentalux Platform SHALL display only images belonging to the authenticated user
2. WHEN non-premium user views images THEN the Dentalux Platform SHALL show countdown indicating days until automatic deletion
3. WHEN premium user views images THEN the Dentalux Platform SHALL display 15-day retention guarantee message
4. WHEN user has no processed images THEN the Dentalux Platform SHALL display appropriate empty state message
5. WHEN images are displayed THEN the Dentalux Platform SHALL show both original and processed versions with creation timestamps

### Requirement 7

**User Story:** As a user, I want to purchase credit packages to continue using the service, so that I can access smile processing when my free credits are exhausted.

#### Acceptance Criteria

1. WHEN user accesses credit purchase page THEN the Dentalux Platform SHALL display three package options: Starter, Pro, and Elite
2. WHEN user views packages THEN the Dentalux Platform SHALL show clear pricing and credit amounts for each tier
3. WHEN user clicks purchase button THEN the Dentalux Platform SHALL display placeholder purchase flow (non-functional for MVP)
4. WHEN purchase flow is triggered THEN the Dentalux Platform SHALL log the purchase attempt for future payment integration
5. WHEN packages are displayed THEN the Dentalux Platform SHALL highlight recommended package and value propositions

### Requirement 8

**User Story:** As a system administrator, I want automated data cleanup for non-premium users, so that storage costs are controlled and data retention policies are enforced.

#### Acceptance Criteria

1. WHEN cleanup script runs THEN the Dentalux Platform SHALL identify images older than 15 days for non-premium users
2. WHEN eligible images are found THEN the Dentalux Platform SHALL remove image records from database
3. WHEN database records are deleted THEN the Dentalux Platform SHALL delete corresponding image files from disk storage
4. WHEN premium users have old images THEN the Dentalux Platform SHALL preserve all images regardless of age
5. WHEN cleanup completes THEN the Dentalux Platform SHALL log cleanup statistics including files and records removed

### Requirement 9

**User Story:** As a developer, I want proper database migrations for the new SaaS features, so that the schema can be updated safely in production.

#### Acceptance Criteria

1. WHEN User model is updated THEN the Dentalux Platform SHALL generate Alembic migration for new fields: full_name, credits, is_premium, provider, avatar_url
2. WHEN migration is created THEN the Dentalux Platform SHALL set appropriate default values: credits=2, is_premium=False
3. WHEN migration runs THEN the Dentalux Platform SHALL preserve existing user data while adding new columns
4. WHEN schema changes are applied THEN the Dentalux Platform SHALL maintain referential integrity and constraints
5. WHEN migration is complete THEN the Dentalux Platform SHALL verify all new fields are properly indexed for performance

### Requirement 10

**User Story:** As a security-conscious user, I want proper authentication and authorization controls, so that my data and admin functions are protected.

#### Acceptance Criteria

1. WHEN user authentication occurs THEN the Dentalux Platform SHALL validate credentials against database user records
2. WHEN admin endpoints are accessed THEN the Dentalux Platform SHALL verify user role equals 'admin' before allowing access
3. WHEN session data is stored THEN the Dentalux Platform SHALL include only necessary user information: id, credits, role, full_name
4. WHEN unauthorized access is attempted THEN the Dentalux Platform SHALL return HTTP 403 Forbidden with appropriate error message
5. WHEN authentication fails THEN the Dentalux Platform SHALL log security events for monitoring and audit purposes