"""
Async database configuration and session management
"""
import os
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from config import settings

# VERİTABANI YOLU SABITLEME - Split-Brain Riskini Önleme
BASE_DIR = Path(__file__).resolve().parent.parent 
DB_PATH = os.path.join(BASE_DIR, "dentalux.db")

# Database URL - Convert to async
DATABASE_URL = settings.database_url

# Convert PostgreSQL URL to async version
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://")
elif DATABASE_URL.startswith("sqlite:///"):
    # SQLite async support
    DATABASE_URL = DATABASE_URL.replace("sqlite:///", "sqlite+aiosqlite:///")

# Create async engine with connection pooling
# Configure engine arguments based on database type
engine_args = {
    "echo": False,  # Set to True for SQL query logging
    "pool_pre_ping": True,  # Verify connections before using
    "pool_recycle": 3600,  # Recycle connections after 1 hour
}

if "postgresql" in DATABASE_URL:
    engine_args["pool_size"] = 20
    engine_args["max_overflow"] = 10

# Create async engine with connection pooling
engine = create_async_engine(
    DATABASE_URL,
    **engine_args
)

# Create async session maker
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Create Base class for models
Base = declarative_base()


async def get_db():
    """Async dependency to get database session"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


# Sync version for backward compatibility (will be deprecated)
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sync_engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if "sqlite" in settings.database_url else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)


def get_db_sync():
    """Sync dependency to get database session (deprecated)"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()