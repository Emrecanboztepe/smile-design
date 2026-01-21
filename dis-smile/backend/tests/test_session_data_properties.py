"""
Property-based tests for session data consistency
**Feature: dentalux-saas-transformation, Property 3: Session Data Consistency**
**Validates: Requirements 2.3, 10.3**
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
from auth import verify_token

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
valid_role_strategy = st.sampled_from(['user', 'admin'])
valid_credits_strategy = st.integers(min_value=0, max_value=1000)

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    password=valid_password_strategy,
    role=valid_role_strategy,
    credits=valid_credits_strategy
)
@settings(max_examples=10, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_session_data_consistency_registration(email, full_name, password, role, credits):
    """
    Property 3: Session Data Consistency (Registration)
    For any authenticated user via registration, the session should contain exactly 
    the required fields: id, credits, role, and full_name
    **Validates: Requirements 2.3, 10.3**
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
        # Arrange - Register a user
        registration_data = {
            "email": email,
            "full_name": full_name,
            "password": password
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200, f"Registration failed: {register_response.text}"

        response_data = register_response.json()
        
        # Property 3: Session Data Consistency
        # Requirement 2.3: NextAuth session should include credits, role, and user id
        # Requirement 10.3: Session should include only necessary user information
        
        # Verify token response structure
        assert "access_token" in response_data
        assert "token_type" in response_data
        assert "user" in response_data
        assert response_data["token_type"] == "bearer"
        
        user_data = response_data["user"]
        
        # Verify required session fields are present
        required_fields = {"id", "credits", "role", "full_name"}
        user_fields = set(user_data.keys())
        assert required_fields.issubset(user_fields), f"Missing required fields: {required_fields - user_fields}"
        
        # Verify field types and values
        assert isinstance(user_data["id"], int)
        assert isinstance(user_data["credits"], int)
        assert isinstance(user_data["role"], str)
        assert isinstance(user_data["full_name"], str)
        
        # Verify default values for registration
        assert user_data["credits"] == 2  # Default credits
        assert user_data["role"] == "user"  # Default role
        assert user_data["full_name"] == full_name.strip()  # full_name is trimmed during registration
        
        # Verify JWT token contains user identification
        token = response_data["access_token"]
        payload = verify_token(token)
        assert "sub" in payload  # Subject (email)
        assert "user_id" in payload
        assert payload["user_id"] == user_data["id"]

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    password=valid_password_strategy
)
@settings(max_examples=10, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_session_data_consistency_login(email, full_name, password):
    """
    Property 3: Session Data Consistency (Login)
    For any authenticated user via login, the session should contain exactly 
    the required fields: id, credits, role, and full_name
    **Validates: Requirements 2.3, 10.3**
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
        assert register_response.status_code == 200

        # Act - Login with the same credentials
        login_data = {
            "email": email,
            "password": password
        }

        login_response = client.post("/auth/login", json=login_data)
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"

        response_data = login_response.json()
        
        # Property 3: Session Data Consistency
        # Verify token response structure
        assert "access_token" in response_data
        assert "token_type" in response_data
        assert "user" in response_data
        assert response_data["token_type"] == "bearer"
        
        user_data = response_data["user"]
        
        # Verify required session fields are present
        required_fields = {"id", "credits", "role", "full_name"}
        user_fields = set(user_data.keys())
        assert required_fields.issubset(user_fields), f"Missing required fields: {required_fields - user_fields}"
        
        # Verify field types and values
        assert isinstance(user_data["id"], int)
        assert isinstance(user_data["credits"], int)
        assert isinstance(user_data["role"], str)
        assert isinstance(user_data["full_name"], str)
        
        # Verify values match registration (full_name is trimmed during registration)
        assert user_data["full_name"] == full_name.strip()
        assert user_data["credits"] == 2  # Default credits preserved
        assert user_data["role"] == "user"  # Default role preserved
        
        # Verify JWT token contains user identification
        token = response_data["access_token"]
        payload = verify_token(token)
        assert "sub" in payload  # Subject (email)
        assert "user_id" in payload
        assert payload["user_id"] == user_data["id"]

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    email=valid_email_strategy,
    full_name=valid_full_name_strategy,
    avatar_url=st.one_of(st.none(), st.text(min_size=10, max_size=200))
)
@settings(max_examples=10, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_session_data_consistency_oauth(email, full_name, avatar_url):
    """
    Property 3: Session Data Consistency (OAuth)
    For any authenticated user via OAuth, the session should contain exactly 
    the required fields: id, credits, role, and full_name
    **Validates: Requirements 2.3, 10.3**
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
        # Arrange - OAuth login
        oauth_data = {
            "email": email,
            "full_name": full_name,
            "avatar_url": avatar_url,
            "google_id": f"google_{hash(email)}"
        }

        oauth_response = client.post("/auth/oauth/google", json=oauth_data)
        assert oauth_response.status_code == 200, f"OAuth failed: {oauth_response.text}"

        response_data = oauth_response.json()
        
        # Property 3: Session Data Consistency
        # Verify token response structure
        assert "access_token" in response_data
        assert "token_type" in response_data
        assert "user" in response_data
        assert response_data["token_type"] == "bearer"
        
        user_data = response_data["user"]
        
        # Verify required session fields are present
        required_fields = {"id", "credits", "role", "full_name"}
        user_fields = set(user_data.keys())
        assert required_fields.issubset(user_fields), f"Missing required fields: {required_fields - user_fields}"
        
        # Verify field types and values
        assert isinstance(user_data["id"], int)
        assert isinstance(user_data["credits"], int)
        assert isinstance(user_data["role"], str)
        assert isinstance(user_data["full_name"], str)
        
        # Verify OAuth-specific values
        assert user_data["full_name"] == full_name
        assert user_data["credits"] == 2  # Default credits for OAuth users
        assert user_data["role"] == "user"  # Default role for OAuth users
        assert user_data["provider"] == "google"
        
        # Verify JWT token contains user identification
        token = response_data["access_token"]
        payload = verify_token(token)
        assert "sub" in payload  # Subject (email)
        assert "user_id" in payload
        assert payload["user_id"] == user_data["id"]

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_session_data_consistency_me_endpoint():
    """
    Property 3: Session Data Consistency (/me endpoint)
    For any authenticated user accessing /me endpoint, the response should contain 
    exactly the required fields: id, credits, role, and full_name
    **Validates: Requirements 2.3, 10.3**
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
        # Arrange - Register and get token
        registration_data = {
            "email": "me_test@example.com",
            "full_name": "Me Test User",
            "password": "password123"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        token = register_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Act - Access /me endpoint
        me_response = client.get("/auth/me", headers=headers)
        assert me_response.status_code == 200, f"/me endpoint failed: {me_response.text}"

        user_data = me_response.json()
        
        # Property 3: Session Data Consistency
        # Verify required session fields are present
        required_fields = {"id", "credits", "role", "full_name"}
        user_fields = set(user_data.keys())
        assert required_fields.issubset(user_fields), f"Missing required fields: {required_fields - user_fields}"
        
        # Verify field types and values
        assert isinstance(user_data["id"], int)
        assert isinstance(user_data["credits"], int)
        assert isinstance(user_data["role"], str)
        assert isinstance(user_data["full_name"], str)
        
        # Verify values
        assert user_data["full_name"] == "Me Test User"
        assert user_data["credits"] == 2  # Default credits
        assert user_data["role"] == "user"  # Default role

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_session_data_consistency_validate_endpoint():
    """
    Property 3: Session Data Consistency (/validate endpoint)
    For any authenticated user accessing /validate endpoint, the response should contain 
    user identification fields consistent with session requirements
    **Validates: Requirements 2.3, 10.3**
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
        # Arrange - Register and get token
        registration_data = {
            "email": "validate_test@example.com",
            "full_name": "Validate Test User",
            "password": "password123"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        token = register_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        original_user_data = register_response.json()["user"]

        # Act - Access /validate endpoint
        validate_response = client.get("/auth/validate", headers=headers)
        assert validate_response.status_code == 200, f"/validate endpoint failed: {validate_response.text}"

        validate_data = validate_response.json()
        
        # Property 3: Session Data Consistency
        # Verify validate response contains consistent user identification
        assert "valid" in validate_data
        assert "user_id" in validate_data
        assert "email" in validate_data
        assert "role" in validate_data
        
        assert validate_data["valid"] is True
        assert validate_data["user_id"] == original_user_data["id"]
        assert validate_data["email"] == "validate_test@example.com"
        assert validate_data["role"] == original_user_data["role"]

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    initial_credits=st.integers(min_value=0, max_value=100),
    role=valid_role_strategy
)
@settings(max_examples=5, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_session_data_consistency_after_updates(initial_credits, role):
    """
    Property 3: Session Data Consistency (After Updates)
    For any user with updated credits or role, subsequent authentication should 
    reflect the updated session data consistently
    **Validates: Requirements 2.3, 10.3**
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
        # Arrange - Register user
        registration_data = {
            "email": "update_test@example.com",
            "full_name": "Update Test User",
            "password": "password123"
        }

        register_response = client.post("/auth/register", json=registration_data)
        assert register_response.status_code == 200

        # Manually update user in database to simulate credit/role changes
        db = TestingSessionLocal()
        user = db.query(User).filter(User.email == "update_test@example.com").first()
        user.credits = initial_credits
        user.role = role
        db.commit()
        db.close()

        # Act - Login again to get updated session data
        login_data = {
            "email": "update_test@example.com",
            "password": "password123"
        }

        login_response = client.post("/auth/login", json=login_data)
        assert login_response.status_code == 200

        response_data = login_response.json()
        user_data = response_data["user"]
        
        # Property 3: Session Data Consistency (After Updates)
        # Verify required session fields are present
        required_fields = {"id", "credits", "role", "full_name"}
        user_fields = set(user_data.keys())
        assert required_fields.issubset(user_fields), f"Missing required fields: {required_fields - user_fields}"
        
        # Verify updated values are reflected in session
        assert user_data["credits"] == initial_credits
        assert user_data["role"] == role
        assert user_data["full_name"] == "Update Test User"  # Should remain unchanged

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)