
import sys
import os
from sqlalchemy import create_engine, text
from passlib.context import CryptContext

# Setup database connection
DB_PATH = "c:/Users/user/CascadeProjects/smile-design/dis-smile/dentalux.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"
engine = create_engine(DATABASE_URL)

# Setup password context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_admin():
    print(f"Connecting to database: {DB_PATH}")
    with engine.connect() as conn:
        result = conn.execute(text("SELECT email, password_hash, role FROM users WHERE email='admin@dentalux.com'"))
        user = result.fetchone()
        
        if not user:
            print("❌ Admin user NOT FOUND")
            return
            
        print(f"✅ Users found: {user.email}, Role: {user.role}")
        print(f"   Hash: {user.password_hash}")
        
        # Verify password
        password = "admin123"
        try:
            is_valid = pwd_context.verify(password, user.password_hash)
            if is_valid:
                print("✅ Password verification SUCCESSFUL")
            else:
                print("❌ Password verification FAILED")
        except Exception as e:
            print(f"❌ Error verifying password: {e}")

if __name__ == "__main__":
    verify_admin()
