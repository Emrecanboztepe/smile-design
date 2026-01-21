"""
Property-based tests for OAuth integration functionality
**Feature: dentalux-saas-transformation, Property 2: OAuth Profile Integration**
**Validates: Requirements 1.4, 1.5**
"""
import pytest
import tempfile
import os
from hypothesis import given, strategies as st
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

# Legacy functions for backward compatibility with existing tests
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_oauth_integration.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

def setup_test_db():
    """Setup test database"""
    Base.metadata.create_all(bind=engine)

def cleanup_test_db_legacy():
    """Cleanup test database"""
    Base.metadata.drop_all(bind=engine)

# Remove fixture and create client in test

# Hypothesis strategies for generating OAuth test data
valid_email_strategy = st.emails()
valid_full_name_strategy = st.text(min_size=1, max_size=100).filter(lambda x: x.strip())
valid_google_id_strategy = st.text(min_size=10, max_size=50, alphabet=st.characters(whitelist_categories=('Nd', 'Lu', 'Ll')))
valid_avatar_url_strategy = st.one_of(
    st.none(),
    st.text(min_size=10, max_size=200).map(lambda x: f"https://lh3.googleusercontent.com/{x}")
)

from hypothesis import settings

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    google_id=valid_google_id_strategy,
    avatar_url=valid_avatar_url_strategy
)
@settings(max_examples=5, deadline=5000)
def test_property_oauth_profile_integration_new_user(email, full_name, google_id, avatar_url):
    """
    Property 2: OAuth Profile Integration (New User)
    For any Google OAuth authentication, the system should capture and store 
    full_name and avatar_url from the Google profile data
    **Validates: Requirements 1.4, 1.5**
    """
    setup_test_db()
    client = TestClient(app)
    
    try:
        # Arrange
        oauth_data = {
            "email": email,
            "full_name": full_name,
            "avatar_url": avatar_url,
            "google_id": google_id
        }
        
        # Act
        response = client.post("/auth/oauth/google", json=oauth_data)
        
        # Assert
        assert response.status_code == 200, f"OAuth registration failed with status {response.status_code}: {response.text}"
        
        response_data = response.json()
        
        # Verify response structure
        assert "access_token" in response_data
        assert "token_type" in response_data
        assert "user" in response_data
        assert response_data["token_type"] == "bearer"
        
        user_data = response_data["user"]
        
        # Property 2: OAuth Profile Integration
        # Requirement 1.4: full_name captured from Google profile
        assert user_data["full_name"] == full_name
        
        # Requirement 1.5: avatar_url captured from Google profile
        assert user_data["avatar_url"] == avatar_url
        
        # Additional OAuth-specific checks
        # Email validation may convert IDN domains, so just check that it's a valid email format
        assert "@" in user_data["email"]
        assert user_data["email"].split('@')[0] == email.split('@')[0]  # Local part should match
        assert user_data["provider"] == "google"
        assert user_data["credits"] == 2  # Default credits for new OAuth users
        assert user_data["is_premium"] is False
        assert user_data["role"] == "user"
        assert "password_hash" not in user_data  # No password for OAuth users
        
    finally:
        cleanup_test_db_legacy()

@given(
    email=valid_email_strategy,
    original_full_name=valid_full_name_strategy,
    updated_full_name=valid_full_name_strategy,
    original_avatar_url=valid_avatar_url_strategy,
    updated_avatar_url=valid_avatar_url_strategy,
    google_id=valid_google_id_strategy
)
@settings(max_examples=3, deadline=5000)
def test_property_oauth_profile_update_existing_user(email, original_full_name, updated_full_name, original_avatar_url, updated_avatar_url, google_id):
    """
    Property 2: OAuth Profile Integration (Existing User Update)
    For any existing user, OAuth should update their profile with new Google data
    **Validates: Requirements 1.4, 1.5**
    """
    setup_test_db()
    client = TestClient(app)
    
    try:
        # Arrange - Create initial user via OAuth
        initial_oauth_data = {
            "email": email,
            "full_name": original_full_name,
            "avatar_url": original_avatar_url,
            "google_id": google_id
        }
        
        response1 = client.post("/auth/oauth/google", json=initial_oauth_data)
        assert response1.status_code == 200
        
        original_user_id = response1.json()["user"]["id"]
        
        # Act - Update user with new OAuth data
        updated_oauth_data = {
            "email": email,
            "full_name": updated_full_name,
            "avatar_url": updated_avatar_url,
            "google_id": google_id
        }
        
        response2 = client.post("/auth/oauth/google", json=updated_oauth_data)
        
        # Assert
        assert response2.status_code == 200, f"OAuth update failed with status {response2.status_code}: {response2.text}"
        
        response_data = response2.json()
        user_data = response_data["user"]
        
        # Property 2: OAuth Profile Integration (Update)
        # Same user ID (not creating duplicate)
        assert user_data["id"] == original_user_id
        
        # Requirement 1.4: full_name updated from Google profile
        assert user_data["full_name"] == updated_full_name
        
        # Requirement 1.5: avatar_url updated from Google profile
        assert user_data["avatar_url"] == updated_avatar_url
        
        # Provider should remain Google
        assert user_data["provider"] == "google"
        
        # Credits should be preserved (not reset to default)
        assert user_data["credits"] == 2
        
    finally:
        cleanup_test_db_legacy()

def test_property_oauth_preserves_existing_credentials_user():
    """
    Property: OAuth should work with existing credentials-based users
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
        # Create a credentials-based user first
        test_email = "oauth_preserve_test@example.com"
        registration_data = {
            "email": test_email,
            "full_name": "Original Name",
            "password": "password123"
        }
        
        response1 = client.post("/auth/register", json=registration_data)
        assert response1.status_code == 200, f"Registration failed: {response1.text}"
        
        original_user_id = response1.json()["user"]["id"]
        
        # Now authenticate via OAuth with same email
        oauth_data = {
            "email": test_email,
            "full_name": "Updated Name",
            "avatar_url": "https://lh3.googleusercontent.com/avatar123",
            "google_id": "google123456"
        }
        
        response2 = client.post("/auth/oauth/google", json=oauth_data)
        assert response2.status_code == 200, f"OAuth failed: {response2.text}"
        
        user_data = response2.json()["user"]
        
        # Should update existing user, not create new one
        assert user_data["id"] == original_user_id
        assert user_data["full_name"] == "Updated Name"
        assert user_data["avatar_url"] == "https://lh3.googleusercontent.com/avatar123"
        assert user_data["provider"] == "google"  # Provider updated to Google
        
    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    google_id=valid_google_id_strategy
)
@settings(max_examples=3, deadline=5000)
def test_property_oauth_handles_missing_avatar(email, full_name, google_id):
    """
    Property: OAuth should handle cases where avatar_url is None
    **Validates: Requirements 1.4, 1.5**
    """
    setup_test_db()
    client = TestClient(app)
    
    try:
        # Arrange
        oauth_data = {
            "email": email,
            "full_name": full_name,
            "avatar_url": None,  # Explicitly None
            "google_id": google_id
        }
        
        # Act
        response = client.post("/auth/oauth/google", json=oauth_data)
        
        # Assert
        assert response.status_code == 200
        
        user_data = response.json()["user"]
        
        # Should handle None avatar gracefully
        assert user_data["full_name"] == full_name
        assert user_data["avatar_url"] is None
        assert user_data["provider"] == "google"
        
    finally:
        cleanup_test_db_legacy()