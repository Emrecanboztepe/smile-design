#!/usr/bin/env python3
"""
Script to run database migrations for Dentalux SaaS platform
"""
import os
import sys
from sqlalchemy import create_engine, text
from database import Base, DATABASE_URL
from models import User, ProcessedImage, AdminTransaction

def run_migration():
    """Run the database migration"""
    print("Starting Dentalux SaaS database migration...")
    
    try:
        # Create engine
        engine = create_engine(DATABASE_URL)
        
        # Test connection
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            print("✓ Database connection successful")
        
        # Create all tables
        Base.metadata.create_all(bind=engine)
        print("✓ Database tables created successfully")
        
        # Verify tables exist
        with engine.connect() as conn:
            # Check if users table has the new columns
            result = conn.execute(text("PRAGMA table_info(users)"))
            columns = [row[1] for row in result.fetchall()]
            
            required_columns = ['id', 'email', 'full_name', 'credits', 'is_premium', 
                              'provider', 'avatar_url', 'role', 'created_at', 'last_login', 'updated_at']
            
            missing_columns = [col for col in required_columns if col not in columns]
            if missing_columns:
                print(f"✗ Missing columns in users table: {missing_columns}")
                return False
            else:
                print("✓ Users table has all required columns")
        
        # Verify other tables exist
        tables = Base.metadata.tables.keys()
        print(f"✓ Created tables: {', '.join(tables)}")
        
        print("\n🎉 Migration completed successfully!")
        print("\nNext steps:")
        print("1. Update your .env file with the correct DATABASE_URL")
        print("2. Run the FastAPI server: uvicorn main:app --reload")
        print("3. Check the API docs at: http://localhost:8000/docs")
        
        return True
        
    except Exception as e:
        print(f"✗ Migration failed: {e}")
        return False

if __name__ == "__main__":
    success = run_migration()
    sys.exit(0 if success else 1)