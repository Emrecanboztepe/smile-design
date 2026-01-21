"""
Property-based tests for authentication validation functionality
**Feature: dentalux-saas-transformation, Property 9: Authentication Validation**
**Validates: Requirements 10.1, 10.5**
"""
import pytest
import tempfile
import os
from hypothesis import given, strategies as st, settings, HealthCheck
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from database import get_db, Base
from models import User

def create_test_db():
    """Create a fresh test database for each test"""
    db_fd, db_path = tempfile.mkstemp(suffix='.db')
    os.close(db_fd)
    
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    return engine, TestingSessionLocal, db_path

def cleanup_test_db(engine, db_path):
    """Clean up test database"""
    engine.dispose()
    try:
        os.unlink(db_path)
    except OSError:
        pass

# Hypothesis strategies for generating test data
valid_email_strategy = st.builds(
    lambda local, domain: f"{local}@{domain}.com",
    local=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122)),
    domain=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122))
)
valid_full_name_strategy = st.text(min_size=1, max_size=100).filter(lambda x: x.strip())
valid_password_strategy = st.text(min_size=6, max_size=50, alphabet=st.characters(min_codepoint=32, max_codepoint=126))

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    password=valid_password_strategy
)
@settings(max_examples=5, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_authentication_validation_success(email, full_name, password):
    """
    Property 9: Authentication Validation (Success)
    For any valid user credentials, authentication should succeed
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Arrange - Register a user first
        registration_data = {
            "email": email,
            "full_name": full_name,
            "password": password
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200, f"Registration failed: {register_response.text}"

        # Act - Login with the same credentials
        login_data = {
            "email": email,
            "password": password
        }

        login_response = client.post("/auth/login", json=login_data)

        # Assert
        # Property 9: Authentication Validation (Success)
        # Requirement 10.1: Valid credentials should be accepted
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        
        login_response_data = login_response.json()
        assert "access_token" in login_response_data
        assert "token_type" in login_response_data
        assert login_response_data["token_type"] == "bearer"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_authentication_validation_failure():
    """
    Property 9: Authentication Validation (Failure)
    For any invalid credentials, authentication should fail
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Register a user first
        registration_data = {
            "email": "test@example.com",
            "full_name": "Test User",
            "password": "correct_password"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        # Test with wrong password
        wrong_password_data = {
            "email": "test@example.com",
            "password": "wrong_password"
        }

        response = client.post("/auth/login", json=wrong_password_data)
        
        # Property 9: Authentication Validation (Failure)
        # Requirement 10.1: Invalid credentials should be rejected
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_authentication_nonexistent_user():
    """
    Property 9: Authentication Validation (Nonexistent User)
    For any nonexistent user, authentication should fail
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Act - Try to login with nonexistent user
        nonexistent_user_data = {
            "email": "nonexistent@example.com",
            "password": "any_password"
        }

        response = client.post("/auth/login", json=nonexistent_user_data)

        # Assert
        # Property 9: Authentication Validation (Nonexistent User)
        # Requirement 10.1: Nonexistent users should be rejected
        assert response.status_code == 401, f"Expected 401 for nonexistent user, got {response.status_code}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_token_validation_success():
    """
    Property 9: Authentication Validation (Valid Token)
    For any valid token, validation should succeed
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Register and login to get a valid token
        registration_data = {
            "email": "test@example.com",
            "full_name": "Test User",
            "password": "password123"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        token = register_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Act - Validate token
        validate_response = client.get("/auth/validate", headers=headers)

        # Assert
        # Property 9: Authentication Validation (Valid Token)
        # Requirement 10.1: Valid tokens should be accepted
        assert validate_response.status_code == 200

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_token_validation_failure():
    """
    Property 9: Authentication Validation (Invalid Token)
    For any invalid token, validation should fail
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Act - Try to validate invalid token
        invalid_tokens = [
            "invalid_token",
            "Bearer invalid_token",
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature",
            ""
        ]

        for invalid_token in invalid_tokens:
            headers = {"Authorization": f"Bearer {invalid_token}"}
            validate_response = client.get("/auth/validate", headers=headers)

            # Assert
            # Property 9: Authentication Validation (Invalid Token)
            # Requirement 10.1: Invalid tokens should be rejected
            assert validate_response.status_code in [401, 403], f"Expected 401/403 for invalid token, got {validate_response.status_code}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_protected_endpoint_access():
    """
    Property 9: Authentication Validation (Protected Endpoint Access)
    For any valid token, protected endpoints should be accessible
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Register and login to get a valid token
        registration_data = {
            "email": "test@example.com",
            "full_name": "Test User",
            "password": "password123"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        token = register_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Act - Access protected endpoint
        credits_response = client.get("/smile/credits", headers=headers)

        # Assert
        # Property 9: Authentication Validation (Protected Endpoint Access)
        # Requirement 10.1: Valid tokens should allow access to protected endpoints
        assert credits_response.status_code == 200
        credits_data = credits_response.json()
        assert "credits" in credits_data
        assert credits_data["credits"] == 2  # Default credits

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_protected_endpoint_denial():
    """
    Property 9: Authentication Validation (Protected Endpoint Denial)
    For any invalid/missing token, protected endpoints should be denied
    **Validates: Requirements 10.1, 10.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Act - Try to access protected endpoint without token
        response_no_token = client.get("/smile/credits")

        # Assert
        # Property 9: Authentication Validation (Protected Endpoint Denial)
        # Requirement 10.1: Missing tokens should be rejected
        assert response_no_token.status_code in [401, 403], f"Expected 401/403 for missing token, got {response_no_token.status_code}"

        # Act - Try with invalid token
        invalid_headers = {"Authorization": "Bearer invalid_token"}
        response_invalid_token = client.get("/smile/credits", headers=invalid_headers)

        # Assert
        assert response_invalid_token.status_code in [401, 403], f"Expected 401/403 for invalid token, got {response_invalid_token.status_code}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)