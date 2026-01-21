"""
Property-based tests for credit round trip functionality
**Feature: dentalux-saas-transformation, Property 10: Credit Deduction Round Trip**
**Validates: Requirements 3.3, 3.4**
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
credits_with_sufficient_strategy = st.integers(min_value=1, max_value=10)
valid_image_path_strategy = st.text(min_size=1, max_size=50).filter(lambda x: x.strip())
valid_shade_strategy = st.sampled_from(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3'])

@given(
    initial_credits=credits_with_sufficient_strategy,
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=20, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_credit_deduction_round_trip(initial_credits, image_path, shade):
    """
    Property 10: Credit Deduction Round Trip
    For any user with credits, performing a successful smile processing operation
    and then checking the credit balance should show exactly one less credit than before
    **Validates: Requirements 3.3, 3.4**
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
        # Create test database session
        db = TestingSessionLocal()

        # Create user with specified initial credits (≥1)
        user = create_test_user(db, email=f"roundtrip_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        # Record initial credit balance
        initial_balance = initial_credits

        # Prepare request data
        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        # Act: Perform smile processing operation
        response = client.post("/smile/process", json=request_data, headers=auth_headers)

        # Assert: Operation should succeed
        assert response.status_code == 200, f"Processing failed with status {response.status_code}: {response.text}"

        # Check credit balance after operation
        credits_response = client.get("/smile/credits", headers=auth_headers)
        assert credits_response.status_code == 200

        final_balance = credits_response.json()["credits"]

        # Property 10: Credit Deduction Round Trip
        # Requirement 3.3: Credits should be decremented by exactly 1
        assert final_balance == initial_balance - 1, f"Expected {initial_balance - 1} credits, got {final_balance}"

        # Verify response consistency
        response_data = response.json()
        assert response_data["remaining_credits"] == final_balance

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    initial_credits=credits_with_sufficient_strategy,
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=10, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_multiple_operations_round_trip(initial_credits, image_path, shade):
    """
    Property: Multiple operations should maintain round trip consistency
    Each operation should decrement credits by exactly 1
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
        user = create_test_user(db, email=f"multi_round_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        current_balance = initial_credits

        # Perform multiple operations (up to 3 or until credits run out)
        operations_to_perform = min(3, initial_credits)

        for i in range(operations_to_perform):
            # Check balance before operation
            credits_response = client.get("/smile/credits", headers=auth_headers)
            assert credits_response.status_code == 200
            balance_before = credits_response.json()["credits"]
            assert balance_before == current_balance

            # Perform operation
            response = client.post("/smile/process", json=request_data, headers=auth_headers)
            assert response.status_code == 200

            # Update expected balance
            current_balance -= 1

            # Check balance after operation
            credits_response = client.get("/smile/credits", headers=auth_headers)
            assert credits_response.status_code == 200
            balance_after = credits_response.json()["credits"]
            assert balance_after == current_balance

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    initial_credits=credits_with_sufficient_strategy,
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=10, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_credit_persistence_round_trip(initial_credits, image_path, shade):
    """
    Property: Credit changes should persist across different client sessions
    Requirement 3.4: Changes should be persisted immediately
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

    try:
        db = TestingSessionLocal()
        user = create_test_user(db, email=f"persist_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        # First client session
        client1 = TestClient(app)
        response1 = client1.post("/smile/process", json=request_data, headers=auth_headers)
        assert response1.status_code == 200

        # Second client session - should see the updated credits
        client2 = TestClient(app)
        credits_response = client2.get("/smile/credits", headers=auth_headers)
        assert credits_response.status_code == 200

        final_credits = credits_response.json()["credits"]
        assert final_credits == initial_credits - 1

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_credit_balance_endpoint_consistency():
    """
    Property: Credit balance endpoint should always return current database state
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
        user = create_test_user(db, email="balance@example.com", credits=5)
        auth_headers = get_auth_headers(user)

        # Check initial balance
        response = client.get("/smile/credits", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["credits"] == 5

        # Perform an operation
        request_data = {
            "original_image_path": "test_image.jpg",
            "shade": "A1"
        }

        process_response = client.post("/smile/process", json=request_data, headers=auth_headers)
        assert process_response.status_code == 200

        # Check balance again
        response = client.get("/smile/credits", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["credits"] == 4

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    initial_credits=st.integers(min_value=1, max_value=5),
    image_path=valid_image_path_strategy,
    shade=valid_shade_strategy
)
@settings(max_examples=5, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_exhaustion_round_trip(initial_credits, image_path, shade):
    """
    Property: Using all credits should result in zero balance and subsequent failures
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
        user = create_test_user(db, email=f"exhaust_{initial_credits}_{hash(image_path)}@example.com", credits=initial_credits)
        auth_headers = get_auth_headers(user)

        request_data = {
            "original_image_path": image_path.strip(),
            "shade": shade
        }

        # Use all credits
        for i in range(initial_credits):
            response = client.post("/smile/process", json=request_data, headers=auth_headers)
            assert response.status_code == 200

        # Check that credits are exhausted
        credits_response = client.get("/smile/credits", headers=auth_headers)
        assert credits_response.status_code == 200
        assert credits_response.json()["credits"] == 0

        # Next operation should fail
        response = client.post("/smile/process", json=request_data, headers=auth_headers)
        assert response.status_code == 402

        db.close()

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)