"""
Property-based tests for credit transaction functionality
**Feature: dentalux-saas-transformation, Property 4: Credit Transaction Atomicity**
**Validates: Requirements 3.1, 3.3, 3.4, 3.5**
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
from models import User, ProcessedImage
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

def create_test_user(db, email="test@example.com", credits=5):
    """Create a test user with specified credits"""
    user = User(
        email=email,
        full_name="Test User",
        credits=credits,
        is_premium=False,
        provider='credentials',
        role='user'
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def get_auth_headers(user):
    """Get authentication headers for user"""
    token = create_access_token(data={"sub": user.email, "user_id": user.id})
    return {"Authorization": f"Bearer {token}"}

# Test strategies
credits_strategy = st.integers(min_value=0, max_value=10)
valid_image_path_strategy = st.text(min_size=1, max_size=50).filter(lambda x: x.strip())
valid_shade_strategy = st.sampled_from(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3'])

@given(
    initial_credits=credits_strategy,
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=20, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_credit_transaction_atomicity(initial_credits, image_path, shade):
    """
    Property 4: Credit Transaction Atomicity
    For any smile processing request, if the user has sufficient credits (≥1),
    the operation should either complete successfully with credits decremented by 1,
    or fail with credits unchanged
    **Validates: Requirements 3.1, 3.3, 3.4, 3.5**
    """
    engine, TestingSessionLocal, db_path = create_test_db()
    
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
    
    # Clear any existing overrides and set new one
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    client = TestClient(app)

    try:
        # Create database session
        db = TestingSessionLocal()

        # Create user with specified initial credits
        user = create_test_user(db, email=f"test_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        # Prepare request data
        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        # Act: Attempt smile processing
        response = client.post("/smile/process", json=request_data, headers=auth_headers)

        # Refresh user to get updated credits
        db.refresh(user)
        final_credits = user.credits

        if initial_credits >= 1:
            # Requirement 3.1: User has sufficient credits
            # Should succeed and decrement credits by 1
            assert response.status_code == 200, f"Expected success but got {response.status_code}: {response.text}"
            # Requirement 3.3: Credits decremented by exactly 1
            assert final_credits == initial_credits - 1, f"Expected {initial_credits - 1} credits, got {final_credits}"
            
            # Verify response structure
            response_data = response.json()
            assert response_data["success"] is True
            assert response_data["remaining_credits"] == final_credits
            
            # Verify processed image was created
            processed_images = db.query(ProcessedImage).filter(ProcessedImage.user_id == user.id).all()
            assert len(processed_images) >= 1, "Processed image should be created"
            
        else:
            # Requirement 3.2: Insufficient credits should return 402
            assert response.status_code == 402, f"Expected 402 for insufficient credits, got {response.status_code}"
            # Requirement 3.5: Credits should remain unchanged on failure
            assert final_credits == initial_credits, f"Credits should remain {initial_credits}, got {final_credits}"
            
            # Verify no processed image was created
            processed_images = db.query(ProcessedImage).filter(ProcessedImage.user_id == user.id).all()
            assert len(processed_images) == 0, "No processed image should be created on failure"

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    initial_credits=st.integers(min_value=1, max_value=10),
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=10, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_multiple_transactions_atomicity(initial_credits, image_path, shade):
    """
    Property: Multiple consecutive transactions should maintain atomicity
    Each successful transaction should decrement credits by exactly 1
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
        user = create_test_user(db, email=f"multi_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        expected_credits = initial_credits

        # Process multiple requests until credits are exhausted
        while expected_credits > 0:
            response = client.post("/smile/process", json=request_data, headers=auth_headers)

            assert response.status_code == 200
            expected_credits -= 1

            # Verify credits after each transaction
            db.refresh(user)
            assert user.credits == expected_credits

        # Next request should fail with 402
        response = client.post("/smile/process", json=request_data, headers=auth_headers)
        assert response.status_code == 402

        # Credits should still be 0
        db.refresh(user)
        assert user.credits == 0

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_concurrent_access_safety():
    """
    Property: Concurrent access should maintain credit consistency
    This is a basic test - full concurrency testing would require more complex setup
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
        user = create_test_user(db, email="concurrent@example.com", credits=1)  # Only 1 credit
        auth_headers = get_auth_headers(user)

        request_data = {
            "original_image_path": "test_image.jpg",
            "shade": "A1"
        }

        # First request should succeed
        response1 = client.post("/smile/process", json=request_data, headers=auth_headers)
        assert response1.status_code == 200

        # Second request should fail (no credits left)
        response2 = client.post("/smile/process", json=request_data, headers=auth_headers)
        assert response2.status_code == 402

        # Verify final state
        db.refresh(user)
        assert user.credits == 0

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_invalid_input_preserves_credits():
    """
    Property: Invalid input should preserve credits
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
        user = create_test_user(db, email="invalid@example.com", credits=5)
        auth_headers = get_auth_headers(user)

        # Test with invalid data
        invalid_requests = [
            {},  # Empty request
            {"original_image_path": ""},  # Empty path
            {"shade": "INVALID"},  # Invalid shade
            {"original_image_path": "test.jpg"},  # Missing shade
        ]

        for invalid_request in invalid_requests:
            initial_credits = user.credits
            response = client.post("/smile/process", json=invalid_request, headers=auth_headers)
            
            # Should fail with 422 (validation error) or 400 (bad request)
            assert response.status_code in [400, 422], f"Expected validation error, got {response.status_code}"
            
            # Credits should remain unchanged
            db.refresh(user)
            assert user.credits == initial_credits, "Credits should not change on validation errors"

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)