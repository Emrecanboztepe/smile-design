"""
Database models for Dentalux SaaS platform
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class User(Base):
    """Enhanced User model with SaaS-specific fields"""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)  # Required field for SaaS
    password_hash = Column(String(255), nullable=True)  # Nullable for OAuth users
    credits = Column(Integer, default=2, nullable=False)  # Default 2 credits for new users
    is_premium = Column(Boolean, default=False, nullable=False)  # Premium subscription status
    provider = Column(String(50), default='credentials', nullable=False)  # 'google' or 'credentials'
    avatar_url = Column(Text, nullable=True)  # Google profile image URL
    role = Column(String(20), default='user', nullable=False, index=True)  # 'user' or 'admin'
    api_key = Column(String(255), unique=True, nullable=True, index=True)  # Widget API Key
    
    # Premium SaaS fields
    account_type = Column(String(20), default='individual', nullable=False)  # 'individual' or 'corporate'
    phone = Column(String(20), nullable=True)  # Phone number
    tax_number = Column(String(50), nullable=True)  # Tax number for corporate accounts
    company_name = Column(String(255), nullable=True)  # Company name for corporate accounts
    
    created_at = Column(DateTime, default=func.now(), nullable=False, index=True)
    last_login = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), nullable=False)
    
    # Email Verification
    is_verified = Column(Boolean, default=False, nullable=False)
    verification_token = Column(String(255), nullable=True, index=True)
    verification_token_expires_at = Column(DateTime, nullable=True)

    # Relationships
    processed_images = relationship("ProcessedImage", back_populates="user", cascade="all, delete-orphan")
    admin_transactions_given = relationship("AdminTransaction", foreign_keys="AdminTransaction.admin_id", back_populates="admin")
    admin_transactions_received = relationship("AdminTransaction", foreign_keys="AdminTransaction.target_user_id", back_populates="target_user")


class ProcessedImage(Base):
    """Image processing records with user association and retention tracking"""
    __tablename__ = "processed_images"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    original_path = Column(Text, nullable=False)
    processed_path = Column(Text, nullable=False)
    shade = Column(String(20), nullable=False)
    ai_report = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now(), nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="processed_images")


class BlacklistedToken(Base):
    """Store tokens that have been logged out"""
    __tablename__ = "blacklisted_tokens"

    id = Column(Integer, primary_key=True, index=True)
    token = Column(String(500), unique=True, index=True, nullable=False)
    blacklisted_at = Column(DateTime, default=func.now(), nullable=False)
    expires_at = Column(DateTime, nullable=False)


class AdminTransaction(Base):
    """Admin transaction log for audit logging"""
    __tablename__ = "admin_transactions"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    target_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    transaction_type = Column(String(50), nullable=False)  # e.g., 'credit_assignment', 'user_update'
    amount = Column(Integer, nullable=True)  # For credit transactions
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now(), nullable=False)

    # Relationships
    admin = relationship("User", foreign_keys=[admin_id], back_populates="admin_transactions_given")
    target_user = relationship("User", foreign_keys=[target_user_id], back_populates="admin_transactions_received")


class PurchaseAttempt(Base):
    """Purchase attempt logging for future payment integration"""
    __tablename__ = "purchase_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    package_name = Column(String(50), nullable=False)  # 'Starter', 'Pro', 'Elite'
    credits = Column(Integer, nullable=False)
    price = Column(String(20), nullable=False)
    status = Column(String(20), default='attempted', nullable=False)  # 'attempted', 'completed', 'failed'
    created_at = Column(DateTime, default=func.now(), nullable=False, index=True)

    # Relationships
    user = relationship("User")