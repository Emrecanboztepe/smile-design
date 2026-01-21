"""
Property-based tests for user registration functionality
**Feature: dentalux-saas-transformation, Property 1: User Registration Completeness**
**Validates: Requirements 1.1, 1.2, 1.3**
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
# Use simpler email strategy to avoid IDN issues
valid_email_strategy = st.builds(
    lambda local, domain: f"{local}@{domain}.com",
    local=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122)),
    domain=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122))
)
valid_full_name_strategy = st.text(min_size=1, max_size=100).filter(lambda x: x.strip())
valid_password_strategy = st.text(min_size=6, max_size=72, alphabet=st.characters(min_codepoint=32, max_codepoint=126))

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    password=valid_password_strategy
)
@settings(max_examples=10, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_user_registration_completeness(email, full_name, password):
    """
    Property 1: User Registration Completeness
    For any valid registration request, the system should create a user record with
    full_name, exactly 2 credits, is_premium=False, and appropriate provider information
    **Validates: Requirements 1.1, 1.2, 1.3**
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
        # Arrange
        registration_data = {
            "email": email,
            "full_name": full_name,
            "password": password
        }

        # Act
        response = client.post("/auth/register", json=registration_data)
        
        # Assert
        assert response.status_code == 200, f"Registration failed with status {response.status_code}: {response.text}"
        response_data = response.json()
        
        # Verify response structure
        assert "access_token" in response_data
        assert "token_type" in response_data
        assert "user" in response_data
        assert response_data["token_type"] == "bearer"
        
        user_data = response_data["user"]
        
        # Property 1: User Registration Completeness
        # Requirement 1.1: full_name is required and present
        assert user_data["full_name"] == full_name.strip()
        
        # Requirement 1.2: exactly 2 default credits
        assert user_data["credits"] == 2
        
        # Requirement 1.3: is_premium=False and provider='credentials'
        assert user_data["is_premium"] is False
        assert user_data["provider"] == "credentials"
        
        # Additional completeness checks
        assert user_data["email"] == email.lower()  # Email should be normalized to lowercase
        assert user_data["role"] == "user"  # Default role
        assert "id" in user_data
        assert "created_at" in user_data

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_duplicate_email_rejection():
    """
    Property: Duplicate email addresses should be rejected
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
        # First registration
        registration_data = {
            "email": "test@example.com",
            "full_name": "Test User",
            "password": "password123"
        }

        response1 = client.post("/auth/register", json=registration_data)
        assert response1.status_code == 200

        # Second registration with same email should fail
        response2 = client.post("/auth/register", json=registration_data)
        assert response2.status_code == 400
        response_data = response2.json()
        # Check for error message in either 'detail' or 'message' field (depending on error handler)
        error_message = response_data.get("detail", response_data.get("message", "")).lower()
        assert "already registered" in error_message or "invalid request" in error_message

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    email=valid_email_strategy,
    password=valid_password_strategy
)
@settings(max_examples=5, deadline=2000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_empty_full_name_rejection(email, password):
    """
    Property: Empty full_name should be rejected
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
        # Test with empty and whitespace-only full names
        empty_names = ["", "   ", "\t", "\n"]
        
        for empty_name in empty_names:
            registration_data = {
                "email": f"{empty_name.replace(' ', '_')}_{email}",  # Make email unique
                "full_name": empty_name,
                "password": password
            }

            response = client.post("/auth/register", json=registration_data)
            assert response.status_code == 422, f"Expected validation error for empty name '{empty_name}'"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy
)
@settings(max_examples=5, deadline=2000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_short_password_rejection(email, full_name):
    """
    Property: Passwords shorter than 6 characters should be rejected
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
        # Test with short passwords
        short_passwords = ["", "1", "12", "123", "1234", "12345"]
        
        for short_password in short_passwords:
            registration_data = {
                "email": f"{len(short_password)}_{email}",  # Make email unique
                "full_name": full_name,
                "password": short_password
            }

            response = client.post("/auth/register", json=registration_data)
            assert response.status_code == 422, f"Expected validation error for short password '{short_password}'"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)