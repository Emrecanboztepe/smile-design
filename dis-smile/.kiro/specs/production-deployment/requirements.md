# Requirements Document

## Introduction

This document specifies the requirements for migrating the Dentalux AI-powered smile design application from localhost development environment to a production-ready deployment on Hetzner dedicated server. The system will be enhanced with user authentication, admin panel, database persistence, and containerized deployment using Docker Compose. The migration ensures scalability, security, and professional user management capabilities while maintaining the existing AI smile enhancement functionality.

## Glossary

- **Dentalux System**: The AI-powered dental smile enhancement web application consisting of Next.js frontend and FastAPI backend
- **Hetzner Server**: Ubuntu Linux dedicated server hosting environment for production deployment
- **Docker Compose**: Container orchestration tool managing multi-service application deployment
- **NextAuth.js**: Authentication library for Next.js applications supporting multiple providers
- **JWT (JSON Web Token)**: Secure token-based authentication mechanism for API requests
- **PostgreSQL Database**: Relational database system storing user accounts and generated image records
- **VITA Shade Scale**: Professional dental color classification system (OM1-OM3, A1-A4, B1-B4, C1-C4, D2-D4)
- **Admin Panel**: Restricted interface for administrators to view all generated smile designs
- **Nginx Reverse Proxy**: Web server routing requests to appropriate backend services
- **SQLAlchemy ORM**: Python database toolkit for PostgreSQL interaction
- **Replicate API**: Cloud-based AI model inference service for SDXL image generation
- **Protected Endpoint**: API route requiring valid authentication token for access
- **Session**: Authenticated user state maintained across requests

## Requirements

### Requirement 1: User Authentication System

**User Story:** As a visitor, I want to create an account and log in, so that I can access the smile design features and view my generated results.

#### Acceptance Criteria

1. WHEN a visitor accesses the Dentalux System THEN the system SHALL display authentication options including Google OAuth and email/password login
2. WHEN a visitor provides valid Google OAuth credentials THEN the system SHALL create or retrieve a user account and establish an authenticated session
3. WHEN a visitor provides valid email and password credentials THEN the system SHALL verify the credentials against the PostgreSQL Database and establish an authenticated session
4. WHEN a visitor provides invalid credentials THEN the system SHALL reject the authentication attempt and display an appropriate error message
5. WHEN an authenticated user session expires THEN the system SHALL require re-authentication before allowing protected operations

### Requirement 2: Access Control and Authorization

**User Story:** As a system administrator, I want to restrict smile generation features to authenticated users, so that we can track usage and prevent abuse.

#### Acceptance Criteria

1. WHEN an unauthenticated visitor attempts to access the smile generation feature THEN the system SHALL redirect to the login page or display a login modal
2. WHEN an authenticated user accesses the smile generation endpoint THEN the system SHALL verify the JWT token and allow the request to proceed
3. WHEN a request contains an invalid or expired JWT THEN the system SHALL reject the request with a 401 unauthorized status
4. WHEN an authenticated user generates a smile design THEN the system SHALL associate the generated image record with the user's account in the PostgreSQL Database
5. WHERE a user has admin privileges WHILE accessing admin-only endpoints THEN the system SHALL verify the is_admin flag and grant access

### Requirement 3: Database Persistence Layer

**User Story:** As a developer, I want all user data and generated images to be stored in PostgreSQL, so that data persists across server restarts and can be queried efficiently.

#### Acceptance Criteria

1. WHEN the Dentalux System starts THEN the system SHALL establish a connection to the PostgreSQL Database using SQLAlchemy ORM
2. WHEN a new user registers THEN the system SHALL create a User record containing id, email, password_hash, is_admin flag, and created_at timestamp
3. WHEN a smile design is generated THEN the system SHALL create a GeneratedImage record containing id, user_id foreign key, original_image_path, processed_image_path, shade parameter, and created_at timestamp
4. WHEN the database schema does not exist THEN the system SHALL create all required tables using SQLAlchemy migrations
5. WHEN database operations fail THEN the system SHALL log the error and return an appropriate error response without exposing sensitive database details

### Requirement 4: Admin Panel and Gallery

**User Story:** As an administrator, I want to view all generated smile designs in a gallery interface, so that I can monitor system usage and quality of results.

#### Acceptance Criteria

1. WHEN an administrator accesses the admin panel route THEN the system SHALL verify the is_admin flag is true before rendering the interface
2. WHEN a non-admin user attempts to access the admin panel THEN the system SHALL deny access and redirect to the main application
3. WHEN the admin panel loads THEN the system SHALL query all GeneratedImage records from the PostgreSQL Database and display them in a grid layout
4. WHEN displaying generated images THEN the system SHALL show both original and processed images side-by-side with metadata including user email, shade, and creation timestamp
5. WHEN the admin panel displays images THEN the system SHALL load image files from the configured storage path and render them efficiently

### Requirement 5: Docker Containerization

**User Story:** As a DevOps engineer, I want the entire application stack containerized with Docker Compose, so that deployment is consistent and reproducible across environments.

#### Acceptance Criteria

1. WHEN Docker Compose starts THEN the system SHALL launch four services: PostgreSQL Database, FastAPI backend, Next.js frontend, and Nginx Reverse Proxy
2. WHEN the PostgreSQL Database container starts THEN the system SHALL mount a persistent volume to preserve data across container restarts
3. WHEN the FastAPI backend container starts THEN the system SHALL wait for the PostgreSQL Database to be ready using depends_on configuration
4. WHEN the Next.js frontend container starts THEN the system SHALL run in production mode using npm run start with optimized builds
5. WHEN the Nginx Reverse Proxy receives requests THEN the system SHALL route requests to smilep.vercel.app domain to the frontend and /api paths to the backend

### Requirement 6: Production Security Configuration

**User Story:** As a security engineer, I want all sensitive credentials and API keys stored securely, so that the production system is protected from unauthorized access.

#### Acceptance Criteria

1. WHEN the Dentalux System starts THEN the system SHALL load all sensitive configuration from environment variables defined in .env.production file
2. WHEN storing user passwords THEN the system SHALL hash passwords using bcrypt with appropriate salt rounds before database storage
3. WHEN generating JWT tokens THEN the system SHALL sign tokens using a secure NEXTAUTH_SECRET key with appropriate expiration times
4. WHEN the Nginx Reverse Proxy serves content THEN the system SHALL include security headers preventing XSS and clickjacking attacks
5. WHEN the PostgreSQL Database accepts connections THEN the system SHALL restrict access to only the backend service using Docker network isolation

### Requirement 7: Image Storage and Retrieval

**User Story:** As a user, I want my generated smile designs to be stored permanently, so that I can view my results later and download them if needed.

#### Acceptance Criteria

1. WHEN a smile design is generated THEN the system SHALL save both original and processed images to a persistent storage volume
2. WHEN saving images THEN the system SHALL generate unique filenames using UUID to prevent collisions
3. WHEN the admin panel requests images THEN the system SHALL construct URLs pointing to the stored image files
4. WHEN the frontend requests generated images THEN the system SHALL serve images through the backend API with appropriate caching headers
5. WHEN the Docker Compose stack restarts THEN the system SHALL preserve all stored images using volume mounts

### Requirement 8: Backend API Authentication Integration

**User Story:** As a backend developer, I want to protect the smile generation endpoint with JWT authentication, so that only authenticated users can generate designs.

#### Acceptance Criteria

1. WHEN the FastAPI backend receives a request to /generate-smile THEN the system SHALL extract and validate the JWT token from the Authorization header
2. WHEN the JWT token is valid THEN the system SHALL extract the user_id and proceed with smile generation
3. WHEN the JWT token is invalid or missing THEN the system SHALL return a 401 unauthorized response with an appropriate error message
4. WHEN smile generation completes successfully THEN the system SHALL save the GeneratedImage record with the authenticated user_id
5. WHEN the backend starts THEN the system SHALL initialize JWT verification using the shared NEXTAUTH_SECRET from environment variables

### Requirement 9: Frontend Authentication Flow

**User Story:** As a frontend developer, I want to implement NextAuth.js with Google and credentials providers, so that users can authenticate seamlessly.

#### Acceptance Criteria

1. WHEN the Next.js frontend initializes THEN the system SHALL configure NextAuth.js with Google OAuth provider and credentials provider
2. WHEN a user successfully authenticates THEN the system SHALL store the session including user_id, email, and is_admin flag
3. WHEN the frontend makes API requests to protected endpoints THEN the system SHALL include the JWT token in the Authorization header
4. WHEN a user clicks the smile generation button without authentication THEN the system SHALL display a login modal or redirect to the login page
5. WHEN an authenticated user's session is active THEN the system SHALL display user information and logout option in the navigation

### Requirement 10: Deployment and Environment Configuration

**User Story:** As a system administrator, I want a single command to deploy the entire stack on Hetzner, so that deployment is simple and error-free.

#### Acceptance Criteria

1. WHEN running docker-compose up on the Hetzner Server THEN the system SHALL build and start all services in the correct dependency order
2. WHEN the .env.production file is present THEN the system SHALL load all required environment variables including DATABASE_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and REPLICATE_API_TOKEN
3. WHEN the Nginx Reverse Proxy starts THEN the system SHALL listen on port 80 and route traffic according to the configured rules
4. WHEN any service fails health checks THEN the system SHALL log the failure and attempt automatic restart according to Docker Compose restart policies
5. WHEN the deployment completes THEN the system SHALL be accessible via the configured domain name with all features operational
