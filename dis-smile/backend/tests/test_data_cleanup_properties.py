"""
Property-based tests for data cleanup and retention functionality
**Feature: dentalux-saas-transformation, Property 7: Premium Data Retention**
**Validates: Requirements 8.1, 8.2, 8.3, 8.4**
"""
import pytest
import os
import tempfile
from datetime import datetime, timedelta
from hypothesis import given, strategies as st, settings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base
from models import User, ProcessedImage
from cleanup_script import DataCleanupService

# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_data_cleanup.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def setup_test_db():
    """Setup test database"""
    Base.metadata.create_all(bind=engine)

def cleanup_test_db():
    """Cleanup test database"""
    Base.metadata.drop_all(bind=engine)

def create_test_user(db, email="test@example.com", is_premium=False):
    """Create a test user"""
    user = User(
        email=email,
        full_name="Test User",
        credits=5,
        is_premium=is_premium,
        provider='credentials',
        role='user'
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def create_test_image(db, user_id, days_old=0, create_files=True):
    """Create a test processed image with specified age"""
    # Create temporary files if requested
    original_path = None
    processed_path = None
    
    if create_files:
        # Create temporary files
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as f:
            f.write(b'fake image data')
            original_path = f.name
        
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as f:
            f.write(b'fake processed image data')
            processed_path = f.name
    else:
        original_path = f"/tmp/original_{user_id}_{days_old}.jpg"
        processed_path = f"/tmp/processed_{user_id}_{days_old}.jpg"
    
    # Create image record with specified age
    created_at = datetime.utcnow() - timedelta(days=days_old)
    
    image = ProcessedImage(
        user_id=user_id,
        original_path=original_path,
        processed_path=processed_path,
        shade="A1",
        ai_report="Test report",
        created_at=created_at
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image

# Hypothesis strategies
user_count_strategy = st.integers(min_value=1, max_value=5)
image_age_strategy = st.integers(min_value=0, max_value=30)
retention_days_strategy = st.integers(min_value=1, max_value=20)

@given(
    premium_user_count=user_count_strategy,
    regular_user_count=user_count_strategy,
    image_age_days=image_age_strategy,
    retention_days=retention_days_strategy
)
@settings(max_examples=20, deadline=15000)
def test_property_premium_data_retention(premium_user_count, regular_user_count, image_age_days, retention_days):
    """
    Property 7: Premium Data Retention
    For any cleanup operation, premium users' images should be preserved regardless of age, 
    while non-premium users' images older than retention period should be removed
    **Validates: Requirements 8.1, 8.2, 8.3, 8.4**
    """
    setup_test_db()
    
    try:
        db = TestingSessionLocal()
        cleanup_service = DataCleanupService(SQLALCHEMY_DATABASE_URL)
        
        # Create premium users and their images
        premium_users = []
        premium_images = []
        for i in range(premium_user_count):
            user = create_test_user(db, f"premium{i}@example.com", is_premium=True)
            premium_users.append(user)
            
            # Create image with specified age
            image = create_test_image(db, user.id, days_old=image_age_days, create_files=False)
            premium_images.append(image)
        
        # Create regular users and their images
        regular_users = []
        regular_images = []
        for i in range(regular_user_count):
            user = create_test_user(db, f"regular{i}@example.com", is_premium=False)
            regular_users.append(user)
            
            # Create image with specified age
            image = create_test_image(db, user.id, days_old=image_age_days, create_files=False)
            regular_images.append(image)
        
        # Record initial state
        initial_premium_images = len(premium_images)
        initial_regular_images = len(regular_images)
        
        # Run cleanup
        stats = cleanup_service.run_cleanup(retention_days=retention_days)
        
        # Verify premium users' images are preserved (Requirement 8.4)
        remaining_premium_images = db.query(ProcessedImage).join(User).filter(User.is_premium == True).count()
        assert remaining_premium_images == initial_premium_images, \
            f"Premium images should be preserved: expected {initial_premium_images}, got {remaining_premium_images}"
        
        # Verify regular users' images are handled according to retention policy
        remaining_regular_images = db.query(ProcessedImage).join(User).filter(User.is_premium == False).count()
        
        if image_age_days >= retention_days:
            # Images should be deleted (Requirement 8.1, 8.2)
            expected_regular_images = 0
            assert remaining_regular_images == expected_regular_images, \
                f"Old regular user images should be deleted: expected {expected_regular_images}, got {remaining_regular_images}"
            
            # Verify cleanup statistics (Requirement 8.5)
            assert stats['database_records_removed'] == initial_regular_images
            assert stats['images_processed'] == initial_regular_images
        else:
            # Images should be preserved (within retention period)
            expected_regular_images = initial_regular_images
            assert remaining_regular_images == expected_regular_images, \
                f"Recent regular user images should be preserved: expected {expected_regular_images}, got {remaining_regular_images}"
            
            # No cleanup should have occurred
            assert stats['database_records_removed'] == 0
            assert stats['images_processed'] == 0
        
        # Verify no errors occurred
        assert stats['errors'] == 0, f"Cleanup should not have errors, got {stats['errors']}"
        
        db.close()
        
    finally:
        cleanup_test_db()

@given(
    user_count=st.integers(min_value=1, max_value=3),
    images_per_user=st.integers(min_value=1, max_value=3),
    retention_days=st.integers(min_value=5, max_value=15)
)
@settings(max_examples=10, deadline=10000)
def test_property_file_deletion_consistency(user_count, images_per_user, retention_days):
    """
    Property: File deletion should be consistent with database record removal
    When database records are deleted, corresponding files should also be deleted
    **Validates: Requirements 8.2, 8.3**
    """
    setup_test_db()
    
    try:
        db = TestingSessionLocal()
        cleanup_service = DataCleanupService(SQLALCHEMY_DATABASE_URL)
        
        # Create regular users with old images and actual files
        created_files = []
        for i in range(user_count):
            user = create_test_user(db, f"user{i}@example.com", is_premium=False)
            
            for j in range(images_per_user):
                # Create image older than retention period
                image = create_test_image(db, user.id, days_old=retention_days + 1, create_files=True)
                created_files.extend([image.original_path, image.processed_path])
        
        # Verify files exist before cleanup
        for file_path in created_files:
            assert os.path.exists(file_path), f"Test file should exist: {file_path}"
        
        # Run cleanup
        stats = cleanup_service.run_cleanup(retention_days=retention_days)
        
        # Verify all database records were removed
        remaining_images = db.query(ProcessedImage).count()
        assert remaining_images == 0, f"All images should be deleted, got {remaining_images}"
        
        # Verify all files were deleted (Requirement 8.3)
        for file_path in created_files:
            assert not os.path.exists(file_path), f"File should be deleted: {file_path}"
        
        # Verify statistics consistency
        expected_records = user_count * images_per_user
        assert stats['database_records_removed'] == expected_records
        assert stats['files_deleted'] == len(created_files)
        
        db.close()
        
    finally:
        # Clean up any remaining test files
        for file_path in created_files:
            if os.path.exists(file_path):
                try:
                    os.remove(file_path)
                except OSError:
                    pass
        cleanup_test_db()

@given(
    mixed_user_count=st.integers(min_value=2, max_value=4),
    retention_days=st.integers(min_value=10, max_value=20)
)
@settings(max_examples=10, deadline=10000)
def test_property_mixed_user_types_cleanup(mixed_user_count, retention_days):
    """
    Property: Cleanup should correctly handle mixed premium and regular users
    Only non-premium users' old images should be affected
    **Validates: Requirements 8.1, 8.4**
    """
    setup_test_db()
    
    try:
        db = TestingSessionLocal()
        cleanup_service = DataCleanupService(SQLALCHEMY_DATABASE_URL)
        
        premium_images_count = 0
        regular_old_images_count = 0
        regular_new_images_count = 0
        
        for i in range(mixed_user_count):
            # Alternate between premium and regular users
            is_premium = (i % 2 == 0)
            user = create_test_user(db, f"user{i}@example.com", is_premium=is_premium)
            
            # Create old image (older than retention period)
            old_image = create_test_image(db, user.id, days_old=retention_days + 5, create_files=False)
            
            # Create new image (within retention period)
            new_image = create_test_image(db, user.id, days_old=retention_days - 5, create_files=False)
            
            if is_premium:
                premium_images_count += 2  # Both old and new images
            else:
                regular_old_images_count += 1  # Only old image should be deleted
                regular_new_images_count += 1  # New image should be preserved
        
        # Run cleanup
        stats = cleanup_service.run_cleanup(retention_days=retention_days)
        
        # Verify premium users' images are all preserved
        remaining_premium_images = db.query(ProcessedImage).join(User).filter(User.is_premium == True).count()
        assert remaining_premium_images == premium_images_count, \
            f"All premium images should be preserved: expected {premium_images_count}, got {remaining_premium_images}"
        
        # Verify only old regular user images were deleted
        remaining_regular_images = db.query(ProcessedImage).join(User).filter(User.is_premium == False).count()
        assert remaining_regular_images == regular_new_images_count, \
            f"Only new regular images should remain: expected {regular_new_images_count}, got {remaining_regular_images}"
        
        # Verify cleanup statistics
        assert stats['database_records_removed'] == regular_old_images_count
        assert stats['images_processed'] == regular_old_images_count
        
        db.close()
        
    finally:
        cleanup_test_db()

def test_property_empty_database_cleanup():
    """
    Property: Cleanup should handle empty database gracefully
    No errors should occur when there are no images to clean up
    """
    setup_test_db()
    
    try:
        cleanup_service = DataCleanupService(SQLALCHEMY_DATABASE_URL)
        
        # Run cleanup on empty database
        stats = cleanup_service.run_cleanup(retention_days=15)
        
        # Verify no operations occurred
        assert stats['images_processed'] == 0
        assert stats['database_records_removed'] == 0
        assert stats['files_deleted'] == 0
        assert stats['errors'] == 0
        
    finally:
        cleanup_test_db()

def test_property_retention_info_accuracy():
    """
    Property: Retention info should accurately reflect user status and image ages
    Premium users should show retention guarantee, regular users should show countdown
    """
    setup_test_db()
    
    try:
        db = TestingSessionLocal()
        cleanup_service = DataCleanupService(SQLALCHEMY_DATABASE_URL)
        
        # Create premium user with images
        premium_user = create_test_user(db, "premium@example.com", is_premium=True)
        create_test_image(db, premium_user.id, days_old=20, create_files=False)
        
        # Create regular user with images of different ages
        regular_user = create_test_user(db, "regular@example.com", is_premium=False)
        create_test_image(db, regular_user.id, days_old=5, create_files=False)  # Recent
        create_test_image(db, regular_user.id, days_old=20, create_files=False)  # Old
        
        # Get retention info for premium user
        premium_info = cleanup_service.get_retention_info(premium_user.id)
        assert premium_info['is_premium'] is True
        assert "retention guarantee" in premium_info['retention_policy']
        assert premium_info['images_count'] == 1
        
        # Get retention info for regular user
        regular_info = cleanup_service.get_retention_info(regular_user.id)
        assert regular_info['is_premium'] is False
        assert "automatic deletion" in regular_info['retention_policy']
        assert regular_info['images_count'] == 2
        assert len(regular_info['retention_info']) == 2
        
        # Check that old image is marked for deletion
        old_image_info = next(info for info in regular_info['retention_info'] if info['days_remaining'] <= 0)
        assert old_image_info['will_be_deleted'] is True
        
        db.close()
        
    finally:
        cleanup_test_db()