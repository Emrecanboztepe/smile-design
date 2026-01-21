"""
Shared test utilities for property-based tests
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from database import get_db, Base
from models import User, ProcessedImage
from auth import create_access_token

class TestDatabaseManager:
    """Manages test database sessions for property-based tests"""
    
    def __init__(self, db_name: str):
        self.db_url = f"sqlite:///./{db_name}"
        self.engine = create_engine(
            self.db_url,
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        self._test_db_session = None
    
    def override_get_db(self):
        """Database dependency override for FastAPI"""
        if self._test_db_session is None:
            self._test_db_session = self.SessionLocal()
        try:
            yield self._test_db_session
        finally:
            pass  # Don't close the session here
    
    def setup_test_db(self):
        """Setup test database"""
        Base.metadata.drop_all(bind=self.engine)  # Clean slate
        Base.metadata.create_all(bind=self.engine)
        if self._test_db_session:
            self._test_db_session.close()
        self._test_db_session = self.SessionLocal()
        return self._test_db_session
    
    def cleanup_test_db(self):
        """Cleanup test database"""
        if self._test_db_session:
            self._test_db_session.close()
            self._test_db_session = None
        Base.metadata.drop_all(bind=self.engine)
    
    def clean_for_next_test(self):
        """Clean up data for next test while keeping session"""
        if self._test_db_session:
            self._test_db_session.rollback()
            self._test_db_session.query(User).delete()
            self._test_db_session.query(ProcessedImage).delete()
            self._test_db_session.commit()
    
    def get_session(self):
        """Get the current test database session"""
        return self._test_db_session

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