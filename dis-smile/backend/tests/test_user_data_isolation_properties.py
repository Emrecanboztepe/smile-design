"""
Property-based tests for user data isolation functionality
**Feature: dentalux-saas-transformation, Property 6: User Data Isolation**
**Validates: Requirements 6.1**
"""
import pytest
import tempfile
import os
from hypothesis import given, strategies as st, settings, HealthCheck
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from datetime import datetime, timedelta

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

def create_test_user(db, email: str, full_name: str = "Test User", credits: int = 2, is_premium: bool = False) -> User:
    """Create a test user in the database"""
    user = User(
        email=email,
        full_name=full_name,
        password_hash="hashed_password",
        credits=credits,
        is_premium=is_premium,
        provider="credentials",
        role="user"
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def create_test_image(db, user_id: int, shade: str = "A1", days_old: int = 0) -> ProcessedImage:
    """Create a test processed image in the database"""
    created_at = datetime.utcnow() - timedelta(days=days_old)
    
    image = ProcessedImage(
        user_id=user_id,
        original_path=f"/uploads/original_{user_id}_{days_old}.jpg",
        processed_path=f"/uploads/processed_{user_id}_{days_old}.jpg",
        shade=shade,
        ai_report="Test AI report",
        created_at=created_at
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image

# Hypothesis strategies for generating test data
valid_email_strategy = st.builds(
    lambda local, domain, suffix: f"{local}@{domain}.{suffix}",
    local=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122)),
    domain=st.text(min_size=1, max_size=20, alphabet=st.characters(min_codepoint=97, max_codepoint=122)),
    suffix=st.sampled_from(["com", "org", "net"])
)

valid_full_name_strategy = st.text(min_size=1, max_size=100).filter(lambda x: x.strip())
shade_strategy = st.sampled_from(["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3", "D1", "D2", "D3"])

@given(
    user_count=st.integers(min_value=2, max_value=5),
    images_per_user=st.integers(min_value=1, max_value=3)
)
@settings(max_examples=10, deadline=10000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_user_data_isolation(user_count, images_per_user):
    """
    Property 6: User Data Isolation
    For any authenticated user accessing their gallery, the system should display 
    only images belonging to that specific user
    **Validates: Requirements 6.1**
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
        
        # Create multiple users with their own images
        users = []
        user_images = {}  # user_id -> list of image_ids
        
        for i in range(user_count):
            user = create_test_user(
                db, 
                f"user{i}@example.com", 
                f"User {i}",
                credits=5
            )
            users.append(user)
            user_images[user.id] = []
            
            # Create images for this user
            for j in range(images_per_user):
                image = create_test_image(
                    db, 
                    user.id, 
                    shade=f"A{j+1}",
                    days_old=j
                )
                user_images[user.id].append(image.id)
        
        # Store user emails before closing the session
        user_data = [(user.id, user.email) for user in users]
        
        db.close()
        
        # Test each user's gallery access
        for user_id, user_email in user_data:
            # Create access token for this user
            access_token = create_access_token(data={"sub": user_email})
            headers = {"Authorization": f"Bearer {access_token}"}
            
            # Request user's gallery (this endpoint needs to be implemented)
            response = client.get("/gallery", headers=headers)
            
            # The endpoint should return 200 and only this user's images
            assert response.status_code == 200, f"Gallery access failed for user {user_id}"
            
            gallery_data = response.json()
            assert "images" in gallery_data, "Gallery response should contain 'images' field"
            
            returned_images = gallery_data["images"]
            
            # Property 6: User Data Isolation
            # Verify only this user's images are returned
            expected_image_count = len(user_images[user_id])
            actual_image_count = len(returned_images)
            
            assert actual_image_count == expected_image_count, \
                f"User {user_id} should see {expected_image_count} images, got {actual_image_count}"
            
            # Verify all returned images belong to this user
            for image_data in returned_images:
                assert "user_id" in image_data, "Image data should include user_id"
                assert image_data["user_id"] == user_id, \
                    f"Image {image_data.get('id')} should belong to user {user_id}, but belongs to {image_data['user_id']}"
            
            # Verify the specific images are the ones we created for this user
            returned_image_ids = {img["id"] for img in returned_images}
            expected_image_ids = set(user_images[user_id])
            
            assert returned_image_ids == expected_image_ids, \
                f"User {user_id} should see images {expected_image_ids}, got {returned_image_ids}"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

@given(
    target_user_images=st.integers(min_value=1, max_value=3),
    other_user_images=st.integers(min_value=1, max_value=3)
)
@settings(max_examples=5, deadline=5000, suppress_health_check=[HealthCheck.function_scoped_fixture])
def test_property_cross_user_isolation(target_user_images, other_user_images):
    """
    Property: Users should never see other users' images in their gallery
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
        
        # Create target user
        target_user = create_test_user(db, "target@example.com", "Target User")
        target_image_ids = []
        
        for i in range(target_user_images):
            image = create_test_image(db, target_user.id, shade=f"A{i+1}")
            target_image_ids.append(image.id)
        
        # Create other user with different images
        other_user = create_test_user(db, "other@example.com", "Other User")
        other_image_ids = []
        
        for i in range(other_user_images):
            image = create_test_image(db, other_user.id, shade=f"B{i+1}")
            other_image_ids.append(image.id)
        
        # Store user data before closing session
        target_user_email = target_user.email
        target_user_id = target_user.id
        
        db.close()
        
        # Access target user's gallery
        access_token = create_access_token(data={"sub": target_user_email})
        headers = {"Authorization": f"Bearer {access_token}"}
        
        response = client.get("/gallery", headers=headers)
        assert response.status_code == 200
        
        gallery_data = response.json()
        returned_images = gallery_data["images"]
        returned_image_ids = {img["id"] for img in returned_images}
        
        # Verify no cross-contamination
        assert len(returned_image_ids.intersection(other_image_ids)) == 0, \
            "Target user should not see other user's images"
        
        # Verify target user sees their own images
        assert returned_image_ids == set(target_image_ids), \
            "Target user should see exactly their own images"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)

def test_property_empty_gallery_for_new_user():
    """
    Property: New users with no processed images should see empty gallery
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
        
        # Create user with no images
        user = create_test_user(db, "newuser@example.com", "New User")
        
        # Store user data before closing session
        user_email = user.email
        
        db.close()
        
        # Access user's gallery
        access_token = create_access_token(data={"sub": user_email})
        headers = {"Authorization": f"Bearer {access_token}"}
        
        response = client.get("/gallery", headers=headers)
        assert response.status_code == 200
        
        gallery_data = response.json()
        assert "images" in gallery_data
        assert len(gallery_data["images"]) == 0, "New user should have empty gallery"

    finally:
        app.dependency_overrides.clear()
        cleanup_test_db(engine, db_path)