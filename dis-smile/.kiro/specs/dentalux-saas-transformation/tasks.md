# Implementation Plan

- [x] 1. Database Schema and Migration Setup





  - Create Alembic migration for enhanced User model with new fields: full_name, credits, is_premium, provider, avatar_url, role
  - Add processed_images table with user association and retention tracking
  - Create admin_transactions table for audit logging
  - Set up database indexes for performance optimization
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 1.1 Write property test for database migration


  - **Property 8: Migration Data Preservation**
  - **Validates: Requirements 9.1, 9.2, 9.3**

- [x] 2. Backend User Management and Authentication





  - Update User model in models.py with SaaS-specific fields
  - Create user registration endpoint requiring full_name
  - Implement Google OAuth integration for profile data capture
  - Add user authentication validation and session management
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 10.1_

- [x] 2.1 Write property test for user registration


  - **Property 1: User Registration Completeness**
  - **Validates: Requirements 1.1, 1.2, 1.3**

- [x] 2.2 Write property test for OAuth integration


  - **Property 2: OAuth Profile Integration**
  - **Validates: Requirements 1.4, 1.5**

- [x] 2.3 Write property test for authentication validation


  - **Property 9: Authentication Validation**
  - **Validates: Requirements 10.1, 10.5**

- [x] 3. Credit System and Business Logic








  - Implement credit validation in smile processing endpoint
  - Add credit deduction logic with atomic transactions
  - Create HTTP 402 error handling for insufficient credits
  - Implement credit preservation on processing failures
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 3.1 Write property test for credit transactions


  - **Property 4: Credit Transaction Atomicity**
  - **Validates: Requirements 3.1, 3.3, 3.4, 3.5**

- [x] 3.2 Write property test for credit round trip





  - **Property 10: Credit Deduction Round Trip**
  - **Validates: Requirements 3.3, 3.4**

- [x] 4. Admin Backend API Development





  - Create admin router with dashboard statistics endpoint
  - Implement user management API with pagination
  - Add manual credit assignment functionality for admins
  - Create system health monitoring endpoints
  - Implement admin authorization middleware
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.5, 10.2_

- [x] 4.1 Write property test for admin authorization


  - **Property 5: Admin Authorization**
  - **Validates: Requirements 5.5, 10.2**

- [x] 5. Data Cleanup and Retention System





  - Create automated cleanup script for non-premium user data
  - Implement 15-day retention policy for regular users
  - Add premium user data preservation logic
  - Create cleanup logging and statistics tracking
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 5.1 Write property test for data cleanup


  - **Property 7: Premium Data Retention**
  - **Validates: Requirements 8.1, 8.2, 8.3, 8.4**

- [x] 6. Checkpoint - Backend Core Functionality











  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. NextAuth Session Enhancement





  - Configure NextAuth to include credits, role, and user id in session
  - Update session callbacks for SaaS-specific data
  - Implement session data validation and type safety
  - _Requirements: 2.3, 10.3_

- [x] 7.1 Write property test for session data




  - **Property 3: Session Data Consistency**
  - **Validates: Requirements 2.3, 10.3**

- [x] 8. Frontend Header and Credit Display





  - Create header component with credit balance display
  - Implement user avatar display with Google profile integration
  - Add fallback avatar with user initials
  - Integrate real-time credit updates
  - _Requirements: 2.1, 2.2, 2.4_

- [x] 9. User Registration and Authentication UI




  - Create registration form with full_name requirement
  - Add terms and conditions checkbox
  - Implement Google OAuth login button
  - Create user-friendly error messaging
  - _Requirements: 1.1, 1.4_

- [x] 10. Admin Dashboard Frontend




  - Create admin dashboard page with statistics cards
  - Implement user management table with search functionality
  - Add credit assignment interface with confirmation dialogs
  - Create system health status indicators
  - Add role-based access protection middleware
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 11. User Gallery and Image Management





  - Create personal gallery page for user's processed images
  - Implement retention countdown for non-premium users
  - Add premium user benefits messaging
  - Create empty state handling for new users
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 11.1 Write property test for user data isolation


  - **Property 6: User Data Isolation**
  - **Validates: Requirements 6.1**

- [x] 12. Credit Purchase Interface





  - Create credit packages page with three tiers (Starter, Pro, Elite)
  - Implement placeholder purchase flow (non-functional)
  - Add purchase attempt logging for future integration
  - Create package comparison and value proposition display
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 13. Error Handling and User Experience





  - Implement comprehensive error handling for credit system
  - Add user-friendly error messages for authentication failures
  - Create graceful degradation for admin panel issues
  - Add loading states and progress indicators
  - _Requirements: 3.2, 10.4_

- [x] 14. Security and Authorization Implementation





  - Add role-based route protection middleware
  - Implement admin endpoint authorization checks
  - Create security event logging for failed authentication
  - Add CSRF protection and input validation
  - _Requirements: 10.2, 10.4, 10.5_

- [x] 15. Integration Testing and API Validation





  - Test complete user registration and authentication flow
  - Validate credit system with smile processing integration
  - Test admin dashboard functionality end-to-end
  - Verify data cleanup and retention policies
  - _Requirements: All requirements integration_

- [x] 16. Final Checkpoint - Complete System Validation





  - Ensure all tests pass, ask the user if questions arise.

- [x] 17. Documentation and Setup Guide




  - Create Google Cloud Console setup instructions
  - Write local development environment setup guide
  - Document API endpoints and authentication flow
  - Create admin user setup instructions
  - _Requirements: Technical setup and deployment_