"""
Test configuration and fixtures
"""
import pytest
import os
import tempfile
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from database import Base, get_db
from main import app
from fastapi.testclient import TestClient

# Set testing environment variable to disable security middleware during tests
os.environ["TESTING"] = "true"

@pytest.fixture(scope="function")
def test_db():
    """Create a test database session with unique database per test"""
    # Create a unique temporary database file for each test
    db_fd, db_path = tempfile.mkstemp(suffix='.db')
    os.close(db_fd)  # Close the file descriptor, we just need the path
    
    try:
        engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        # Create tables
        Base.metadata.create_all(bind=engine)
        
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()
            engine.dispose()
    finally:
        # Clean up the temporary database file
        try:
            os.unlink(db_path)
        except OSError:
            pass

@pytest.fixture(scope="function")
def client(test_db):
    """Create a test client with database dependency override"""
    def override_get_db():
        try:
            yield test_db
        finally:
            pass
    
    # Clear any existing overrides first
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    
    with TestClient(app) as test_client:
        yield test_client
    
    # Clean up overrides after test
    app.dependency_overrides.clear()