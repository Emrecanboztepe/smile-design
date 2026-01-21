"""
Property-based tests for admin authorization functionality
**Feature: dentalux-saas-transformation, Property 5: Admin Authorization**
**Validates: Requirements 5.5, 10.2**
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
from auth import create_access_token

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

def create_test_user(db, email="test@example.com", role="user", credits=5):
    """Create a test user with specified role"""
    user = User(
        email=email,
        full_name="Test User",
        credits=credits,
        is_premium=False,
        provider='credentials',
        role=role
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def get_auth_headers(user):
    """Get authentication headers for user"""
    token = create_access_token(data={"sub": user.email, "user_id": user.id})
    return {"Authorization": f"Bearer {token}"}

# Hypothesis strategies for generating test data
valid_email_strategy = st.builds(
    lambda local, domain: f"{local}@{domain}.com",
    local=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122)),
    domain=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122))
)
valid_full_name_strategy = st.text(min_size=1, max_size=100).filter(lambda x: x.strip())
valid_password_strategy = st.text(min_size=6, max_size=50, alphabet=st.characters(min_codepoint=32, max_codepoint=126))

@given(
    admin_email=valid_email_strategy,
    admin_full_name=valid_full_name_strategy,
    admin_password=valid_password_strategy
)
@settings(max_examples=5, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_admin_authorization_success(admin_email, admin_full_name, admin_password):
    """
    Property 5: Admin Authorization (Success)
    For any user with admin role, admin endpoints should be accessible
    **Validates: Requirements 5.5, 10.2**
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
        db = TestingSessionLocal()

        # Create admin user
        admin_user = create_test_user(db, email=admin_email, role="admin")
        headers = get_auth_headers(admin_user)

        # Act - Access admin endpoint
        admin_response = client.get("/admin/dashboard/stats", headers=headers)

        # Assert
        # Property 5: Admin Authorization (Success)
        # Requirement 5.5: Admin role should allow access to admin endpoints
        assert admin_response.status_code == 200, f"Admin access failed: {admin_response.text}"
        
        # Verify response structure
        admin_data = admin_response.json()
        assert "total_users" in admin_data
        assert "new_users_today" in admin_data
        assert "total_smiles_generated" in admin_data
        assert "total_credits_consumed" in admin_data

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    user_email=valid_email_strategy,
    user_full_name=valid_full_name_strategy,
    user_password=valid_password_strategy
)
@settings(max_examples=5, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_admin_authorization_denial(user_email, user_full_name, user_password):
    """
    Property 5: Admin Authorization (Denial)
    For any user with non-admin role, admin endpoints should be denied
    **Validates: Requirements 5.5, 10.2**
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
        db = TestingSessionLocal()

        # Create regular user (non-admin)
        regular_user = create_test_user(db, email=user_email, role="user")
        headers = get_auth_headers(regular_user)

        # Act - Try to access admin endpoint
        admin_response = client.get("/admin/dashboard/stats", headers=headers)

        # Assert
        # Property 5: Admin Authorization (Denial)
        # Requirement 10.2: Non-admin users should be denied access
        assert admin_response.status_code == 403, f"Expected 403 for non-admin user, got {admin_response.status_code}"

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_admin_authorization_unauthenticated():
    """
    Property 5: Admin Authorization (Unauthenticated)
    For any unauthenticated request, admin endpoints should be denied
    **Validates: Requirements 5.5, 10.2**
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
        # Act - Try to access admin endpoint without authentication
        admin_response = client.get("/admin/dashboard/stats")

        # Assert
        # Property 5: Admin Authorization (Unauthenticated)
        # Requirement 10.2: Unauthenticated requests should be denied
        assert admin_response.status_code in [401, 403], f"Expected 401/403 for unauthenticated request, got {admin_response.status_code}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    admin_email=valid_email_strategy,
    admin_full_name=valid_full_name_strategy,
    user_email=valid_email_strategy,
    user_full_name=valid_full_name_strategy
)
@settings(max_examples=3, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_admin_authorization_multiple_endpoints(admin_email, admin_full_name, user_email, user_full_name):
    """
    Property 5: Admin Authorization (Multiple Endpoints)
    For any admin user, all admin endpoints should be accessible
    **Validates: Requirements 5.5, 10.2**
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
        db = TestingSessionLocal()

        # Create admin and regular users with unique emails
        admin_user = create_test_user(db, email=f"admin_{admin_email}", role="admin")
        regular_user = create_test_user(db, email=f"user_{user_email}", role="user")
        
        admin_headers = get_auth_headers(admin_user)
        user_headers = get_auth_headers(regular_user)

        # Test multiple admin endpoints
        admin_endpoints = [
            "/admin/dashboard/stats",
            "/admin/users",
            "/admin/health"
        ]

        for endpoint in admin_endpoints:
            # Admin should have access
            admin_response = client.get(endpoint, headers=admin_headers)
            assert admin_response.status_code == 200, f"Admin access to {endpoint} failed: {admin_response.status_code}"

            # Regular user should be denied
            user_response = client.get(endpoint, headers=user_headers)
            assert user_response.status_code == 403, f"Regular user should be denied access to {endpoint}, got {user_response.status_code}"

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)