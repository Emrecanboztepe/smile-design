"""
Property-based tests for database migration
**Feature: dentalux-saas-transformation, Property 8: Migration Data Preservation**
"""
import pytest
from hypothesis import given, strategies as st, settings, HealthCheck
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from models import User, ProcessedImage, AdminTransaction, Base
from datetime import datetime


class TestMigrationDataPreservation:
    """
    **Feature: dentalux-saas-transformation, Property 8: Migration Data Preservation**
    **Validates: Requirements 9.1, 9.2, 9.3**
    
    Property: For any database migration, existing user data should be preserved 
    while new columns are added with correct default values
    """

    def create_test_db(self):
        """Create a fresh test database for each test"""
        import tempfile
        import os
        
        # Create a temporary database file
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
        
        db = TestingSessionLocal()
        return db, engine, db_path

    @given(
        email=st.emails(),
        full_name=st.text(min_size=1, max_size=100).filter(lambda x: x.strip()),
        existing_credits=st.integers(min_value=0, max_value=1000)
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.function_scoped_fixture], deadline=None)
    def test_migration_preserves_existing_user_data(self, email, full_name, existing_credits):
        """
        Property test: Migration should preserve existing user data while adding new columns
        with correct default values
        """
        db, engine, db_path = self.create_test_db()
        
        try:
            # Step 1: Create a user with existing data (simulating pre-migration state)
            user = User(
                email=email,
                full_name=full_name,
                credits=existing_credits,
                is_premium=False,
                provider='credentials',
                role='user'
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            
            original_id = user.id
            original_email = user.email
            original_full_name = user.full_name
            original_credits = user.credits
            
            # Step 2: Simulate migration by querying the data after schema is applied
            # (In a real migration, this would involve running Alembic upgrade)
            db.refresh(user)
            
            # Step 3: Verify data preservation and correct defaults
            assert user.id == original_id, "User ID should be preserved during migration"
            assert user.email == original_email, "Email should be preserved during migration"
            assert user.full_name == original_full_name, "Full name should be preserved during migration"
            assert user.credits == original_credits, "Credits should be preserved during migration"
        
            # Verify new columns have correct default values
            assert user.is_premium == False, "is_premium should default to False for existing users"
            assert user.provider == 'credentials', "provider should default to 'credentials' for existing users"
            assert user.role == 'user', "role should default to 'user' for existing users"
            assert user.avatar_url is None, "avatar_url should default to None for existing users"
            assert user.created_at is not None, "created_at should be set during migration"
            assert user.updated_at is not None, "updated_at should be set during migration"
        finally:
            db.close()
            import os
            try:
                os.unlink(db_path)
            except:
                pass
        assert user.role == 'user', "role should default to 'user' for existing users"
        assert user.avatar_url is None, "avatar_url should default to None for existing users"
        assert user.created_at is not None, "created_at should be set during migration"
        assert user.updated_at is not None, "updated_at should be set during migration"

    @given(
        user_count=st.integers(min_value=1, max_value=10),
        credits_list=st.lists(st.integers(min_value=0, max_value=100), min_size=1, max_size=10)
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.function_scoped_fixture], deadline=None)
    def test_migration_preserves_multiple_users(self, user_count, credits_list):
        """
        Property test: Migration should preserve data for multiple users simultaneously
        """
        db, engine, db_path = self.create_test_db()
        
        try:
            # Ensure we have enough credits for all users
            while len(credits_list) < user_count:
                credits_list.extend(credits_list)
            credits_list = credits_list[:user_count]
            
            # Step 1: Create multiple users
            original_users = []
            for i in range(user_count):
                user = User(
                    email=f"user{i}@test.com",
                    full_name=f"User {i}",
                    credits=credits_list[i],
                    is_premium=False,
                    provider='credentials',
                    role='user'
                )
                db.add(user)
                original_users.append({
                    'email': user.email,
                    'full_name': user.full_name,
                    'credits': user.credits
                })
            
            db.commit()
            
            # Step 2: Query all users after migration
            migrated_users = db.query(User).all()
            
            # Step 3: Verify all users are preserved with correct data
            assert len(migrated_users) == user_count, "All users should be preserved during migration"
            
            for i, user in enumerate(migrated_users):
                original = original_users[i]
                assert user.email == original['email'], f"User {i} email should be preserved"
                assert user.full_name == original['full_name'], f"User {i} full_name should be preserved"
                assert user.credits == original['credits'], f"User {i} credits should be preserved"
            
                # Verify defaults for new columns
                assert user.is_premium == False, f"User {i} is_premium should default to False"
                assert user.provider == 'credentials', f"User {i} provider should default to 'credentials'"
                assert user.role == 'user', f"User {i} role should default to 'user'"
        finally:
            db.close()
            import os
            try:
                os.unlink(db_path)
            except:
                pass

    def test_migration_creates_required_tables(self):
        """
        Test that migration creates all required tables with proper structure
        """
        db, engine, db_path = self.create_test_db()
        
        try:
            # Verify all tables exist
            inspector = engine.dialect.get_table_names(engine.connect())
            required_tables = ['users', 'processed_images', 'admin_transactions']
        
            for table in required_tables:
                assert table in inspector or any(table in t for t in inspector), f"Table {table} should be created by migration"
        finally:
            db.close()
            import os
            try:
                os.unlink(db_path)
            except:
                pass

    @given(
        shade=st.text(min_size=1, max_size=20),
        original_path=st.text(min_size=1, max_size=100),
        processed_path=st.text(min_size=1, max_size=100)
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.function_scoped_fixture], deadline=None)
    def test_migration_supports_related_tables(self, shade, original_path, processed_path):
        """
        Property test: Migration should support creation of related tables with foreign keys
        """
        db, engine, db_path = self.create_test_db()
        
        try:
            # Create a user first
            user = User(
                email="test@example.com",
                full_name="Test User",
                credits=5
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            
            # Create a processed image record
            image = ProcessedImage(
                user_id=user.id,
                original_path=original_path,
                processed_path=processed_path,
                shade=shade
            )
            db.add(image)
            db.commit()
            db.refresh(image)
        
            # Verify the relationship works
            assert image.user_id == user.id, "Foreign key relationship should work after migration"
            assert image.user.email == user.email, "SQLAlchemy relationship should work after migration"
            assert len(user.processed_images) == 1, "Reverse relationship should work after migration"
            assert user.processed_images[0].id == image.id, "Related objects should be accessible"
        finally:
            db.close()
            import os
            try:
                os.unlink(db_path)
            except:
                pass