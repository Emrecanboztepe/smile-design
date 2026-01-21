#!/usr/bin/env python3
"""
Create admin user for testing
"""
import sys
import os
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent / "backend"
sys.path.append(str(backend_path))

# Change to backend directory for relative database path
os.chdir(backend_path)

# Load environment variables
try:
    from dotenv import load_dotenv
    load_dotenv(".env")
except ImportError:
    pass

from database import get_db
from models import User
from auth import get_password_hash

def create_admin():
    db = next(get_db())
    
    try:
        # Check if admin exists
        admin = db.query(User).filter(User.email == "admin@dentalux.com").first()
        
        if admin:
            print("✅ Admin user already exists")
            admin.role = 'admin'
            admin.credits = 99999
            admin.is_premium = True
            db.commit()
            print(f"📧 Email: {admin.email}")
            print(f"🔑 Password: admin123")
            print(f"💰 Credits: {admin.credits}")
        else:
            print("🔧 Creating new admin user...")
            
            password_hash = get_password_hash("admin123")
            
            new_admin = User(
                email="admin@dentalux.com",
                full_name="Admin User",
                password_hash=password_hash,
                role='admin',
                credits=99999,
                is_premium=True,
                provider='credentials',
                account_type='individual'
            )
            
            db.add(new_admin)
            db.commit()
            
            print("🎉 Admin user created successfully!")
            print(f"📧 Email: admin@dentalux.com")
            print(f"🔑 Password: admin123")
            print(f"💰 Credits: 99999")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()