"""
Manual migration script to add verification fields to users table
"""
import sqlite3
import os
from pathlib import Path

# Get database path (Parent directory of backend)
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = os.path.join(BASE_DIR, "dentalux.db")

def migrate():
    print(f"Migrating database at {DB_PATH}")
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Check if columns exist
        cursor.execute("PRAGMA table_info(users)")
        columns = [row[1] for row in cursor.fetchall()]
        
        # Add is_verified
        if 'is_verified' not in columns:
            print("Adding is_verified column...")
            cursor.execute("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT 0 NOT NULL")
        else:
            print("is_verified column already exists.")
            
        # Add verification_token
        if 'verification_token' not in columns:
            print("Adding verification_token column...")
            cursor.execute("ALTER TABLE users ADD COLUMN verification_token VARCHAR(255)")
        else:
            print("verification_token column already exists.")
            
        # Add verification_token_expires_at
        if 'verification_token_expires_at' not in columns:
            print("Adding verification_token_expires_at column...")
            cursor.execute("ALTER TABLE users ADD COLUMN verification_token_expires_at DATETIME")
        else:
            print("verification_token_expires_at column already exists.")
            
        # Create BlacklistedToken table
        print("Checking blacklisted_tokens table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS blacklisted_tokens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                token VARCHAR(500) NOT NULL UNIQUE,
                blacklisted_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
                expires_at DATETIME NOT NULL
            )
        """)
        # Create index on token
        cursor.execute("CREATE INDEX IF NOT EXISTS ix_blacklisted_tokens_token ON blacklisted_tokens (token)")
        print("✅ blacklisted_tokens table ready.")
            
        conn.commit()
        print("✅ Migration successful!")
        
    except Exception as e:
        conn.rollback()
        print(f"❌ Migration failed: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
