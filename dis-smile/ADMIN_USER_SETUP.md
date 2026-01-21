# Admin User Setup Guide

Complete guide for creating and managing admin users in the Dentalux SaaS platform.

## Overview

Admin users have elevated privileges in the Dentalux platform, including:
- Access to admin dashboard with system statistics
- User management capabilities
- Credit assignment and adjustment
- System health monitoring
- Data cleanup management

---

## 1. Creating Admin Users

### Method 1: Database Script (Recommended)

Create an admin user directly through the database using the provided script:

```bash
cd backend

# Activate virtual environment
source venv/bin/activate  # macOS/Linux
# OR
venv\Scripts\activate     # Windows

# Run admin creation script
python -c "
import sys
sys.path.append('.')

from auth import get_password_hash
from database import get_db
from models import User
from sqlalchemy.exc import IntegrityError

def create_admin_user(email, password, full_name):
    db = next(get_db())
    try:
        # Check if user already exists
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            print(f'User with email {email} already exists')
            if existing_user.role != 'admin':
                existing_user.role = 'admin'
                existing_user.is_premium = True
                existing_user.credits = 1000
                db.commit()
                print(f'Updated existing user {email} to admin role')
            return existing_user
        
        # Create new admin user
        admin_data = {
            'email': email,
            'full_name': full_name,
            'password_hash': get_password_hash(password),
            'credits': 1000,
            'is_premium': True,
            'role': 'admin',
            'provider': 'credentials'
        }
        
        admin_user = User(**admin_data)
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        
        print(f'Admin user created successfully:')
        print(f'  Email: {admin_user.email}')
        print(f'  Name: {admin_user.full_name}')
        print(f'  Role: {admin_user.role}')
        print(f'  Credits: {admin_user.credits}')
        print(f'  Premium: {admin_user.is_premium}')
        
        return admin_user
        
    except IntegrityError as e:
        db.rollback()
        print(f'Error creating admin user: {e}')
        return None
    except Exception as e:
        db.rollback()
        print(f'Unexpected error: {e}')
        return None
    finally:
        db.close()

# Create admin user
create_admin_user(
    email='admin@dentalux.com',
    password='admin123',  # Change this password!
    full_name='System Administrator'
)
"
```

### Method 2: API Registration + Database Update

1. **Register through API:**
```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@dentalux.com",
    "password": "admin123",
    "full_name": "System Administrator"
  }'
```

2. **Update role in database:**
```sql
-- Connect to database
psql -U dentalux_user -d dentalux_db

-- Update user role to admin
UPDATE users 
SET role = 'admin', is_premium = true, credits = 1000 
WHERE email = 'admin@dentalux.com';

-- Verify the update
SELECT id, email, full_name, role, is_premium, credits FROM users WHERE role = 'admin';
```

### Method 3: Interactive Python Script

Create a file `create_admin.py` in the backend directory:

```python
#!/usr/bin/env python3
"""
Interactive admin user creation script for Dentalux SaaS platform
"""

import sys
import getpass
from auth import get_password_hash
from database import get_db
from models import User
from sqlalchemy.exc import IntegrityError

def create_admin_interactive():
    print("=== Dentalux Admin User Creation ===\n")
    
    # Get user input
    email = input("Enter admin email: ").strip()
    if not email:
        print("Email is required!")
        return False
    
    full_name = input("Enter full name: ").strip()
    if not full_name:
        print("Full name is required!")
        return False
    
    password = getpass.getpass("Enter password: ")
    if len(password) < 6:
        print("Password must be at least 6 characters!")
        return False
    
    confirm_password = getpass.getpass("Confirm password: ")
    if password != confirm_password:
        print("Passwords do not match!")
        return False
    
    credits = input("Enter initial credits (default: 1000): ").strip()
    credits = int(credits) if credits.isdigit() else 1000
    
    # Confirm creation
    print(f"\nCreating admin user:")
    print(f"  Email: {email}")
    print(f"  Name: {full_name}")
    print(f"  Credits: {credits}")
    print(f"  Premium: True")
    print(f"  Role: admin")
    
    confirm = input("\nProceed? (y/N): ").strip().lower()
    if confirm != 'y':
        print("Admin creation cancelled.")
        return False
    
    # Create user
    db = next(get_db())
    try:
        # Check if user exists
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            print(f"User with email {email} already exists!")
            update = input("Update to admin role? (y/N): ").strip().lower()
            if update == 'y':
                existing_user.role = 'admin'
                existing_user.is_premium = True
                existing_user.credits = credits
                db.commit()
                print("User updated to admin role successfully!")
                return True
            else:
                return False
        
        # Create new admin
        admin_user = User(
            email=email,
            full_name=full_name,
            password_hash=get_password_hash(password),
            credits=credits,
            is_premium=True,
            role='admin',
            provider='credentials'
        )
        
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        
        print(f"\n✅ Admin user created successfully!")
        print(f"   User ID: {admin_user.id}")
        print(f"   Email: {admin_user.email}")
        print(f"   Created: {admin_user.created_at}")
        
        return True
        
    except IntegrityError as e:
        db.rollback()
        print(f"❌ Error: Email already exists or database constraint violation")
        return False
    except Exception as e:
        db.rollback()
        print(f"❌ Unexpected error: {e}")
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = create_admin_interactive()
    sys.exit(0 if success else 1)
```

Run the script:
```bash
cd backend
python create_admin.py
```

---

## 2. Default Admin Credentials

### Production Security Warning
**⚠️ IMPORTANT**: Change default passwords immediately in production!

### Default Admin Account
- **Email**: `admin@dentalux.com`
- **Password**: `admin123`
- **Role**: `admin`
- **Credits**: 1000
- **Premium**: `true`

### First Login Steps
1. Login at: http://localhost:3000/auth/signin
2. Use default credentials above
3. **Immediately change password** through profile settings
4. Verify admin dashboard access: http://localhost:3000/admin/dashboard

---

## 3. Admin Role Verification

### Check Admin Status via Database
```sql
-- Connect to database
psql -U dentalux_user -d dentalux_db

-- List all admin users
SELECT id, email, full_name, role, is_premium, credits, created_at 
FROM users 
WHERE role = 'admin';

-- Check specific user
SELECT id, email, full_name, role, is_premium, credits 
FROM users 
WHERE email = 'admin@dentalux.com';
```

### Check Admin Status via API
```bash
# Login to get JWT token
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@dentalux.com",
    "password": "admin123"
  }' | jq -r '.access_token')

# Test admin endpoint access
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/admin/dashboard/stats
```

Expected response for admin user:
```json
{
  "total_users": 5,
  "new_users_today": 1,
  "total_smiles_generated": 25,
  "total_credits_consumed": 45,
  "premium_users": 2,
  "active_users_last_7_days": 8
}
```

---

## 4. Admin Capabilities

### Dashboard Access
- **URL**: http://localhost:3000/admin/dashboard
- **Features**:
  - User statistics and analytics
  - System health monitoring
  - Recent activity logs
  - Performance metrics

### User Management
- **URL**: http://localhost:3000/admin/users
- **Features**:
  - View all users with pagination
  - Search users by email or name
  - Filter by role and status
  - Add credits to user accounts
  - View user activity history

### System Health
- **URL**: http://localhost:3000/admin/health
- **Features**:
  - Database connection status
  - API response times
  - System resource usage
  - Service availability

### Data Cleanup Management
- **URL**: http://localhost:3000/admin/cleanup
- **Features**:
  - View cleanup statistics
  - Manual cleanup triggers
  - Retention policy management
  - Storage usage monitoring

---

## 5. Managing Multiple Admins

### Creating Additional Admins

```python
# Script to create multiple admins
admins = [
    {
        'email': 'admin1@dentalux.com',
        'full_name': 'Primary Administrator',
        'password': 'secure_password_1'
    },
    {
        'email': 'admin2@dentalux.com',
        'full_name': 'Secondary Administrator',
        'password': 'secure_password_2'
    }
]

for admin_data in admins:
    create_admin_user(
        email=admin_data['email'],
        password=admin_data['password'],
        full_name=admin_data['full_name']
    )
```

### Admin Role Hierarchy (Future Enhancement)
Consider implementing different admin levels:
- **Super Admin**: Full system access
- **Admin**: User management and statistics
- **Moderator**: Limited user management

---

## 6. Security Best Practices

### Password Requirements
- Minimum 8 characters
- Include uppercase, lowercase, numbers
- Use special characters
- Avoid common passwords
- Regular password rotation

### Account Security
```python
# Enable additional security for admin accounts
def enhance_admin_security(user_id):
    db = next(get_db())
    user = db.query(User).filter(User.id == user_id).first()
    
    if user and user.role == 'admin':
        # Force password change on first login
        user.force_password_change = True
        
        # Enable two-factor authentication (future feature)
        user.two_factor_enabled = True
        
        # Set account expiry (optional)
        user.account_expires_at = datetime.utcnow() + timedelta(days=365)
        
        db.commit()
```

### Access Logging
Monitor admin activities:
```python
# Log admin actions
def log_admin_action(admin_id, action, target_user_id=None, details=None):
    log_entry = AdminActionLog(
        admin_id=admin_id,
        action=action,
        target_user_id=target_user_id,
        details=details,
        timestamp=datetime.utcnow(),
        ip_address=request.client.host
    )
    db.add(log_entry)
    db.commit()
```

---

## 7. Troubleshooting Admin Issues

### Common Problems

**"Access Denied" on Admin Pages**
```sql
-- Check user role
SELECT email, role FROM users WHERE email = 'your_admin_email';

-- Update role if needed
UPDATE users SET role = 'admin' WHERE email = 'your_admin_email';
```

**Admin Dashboard Not Loading**
1. Check browser console for JavaScript errors
2. Verify API endpoints are accessible
3. Check NextAuth session includes role information
4. Verify CORS settings allow admin requests

**Database Connection Issues**
```bash
# Test database connection
cd backend
python -c "
from database import get_db
try:
    db = next(get_db())
    print('Database connection successful')
    db.close()
except Exception as e:
    print(f'Database connection failed: {e}')
"
```

### Reset Admin Password
```sql
-- Connect to database
psql -U dentalux_user -d dentalux_db

-- Reset password (use Python to generate hash)
-- First, generate password hash:
-- python -c "from auth import get_password_hash; print(get_password_hash('new_password'))"

UPDATE users 
SET password_hash = '$2b$12$...'  -- Use generated hash
WHERE email = 'admin@dentalux.com';
```

---

## 8. Admin User Maintenance

### Regular Tasks

**Monthly Admin Review:**
```sql
-- Review admin users
SELECT 
    id, 
    email, 
    full_name, 
    last_login,
    created_at,
    CASE 
        WHEN last_login < NOW() - INTERVAL '30 days' THEN 'Inactive'
        ELSE 'Active'
    END as status
FROM users 
WHERE role = 'admin'
ORDER BY last_login DESC;
```

**Audit Admin Actions:**
```sql
-- Review recent admin activities (if logging is implemented)
SELECT 
    a.email as admin_email,
    al.action,
    al.timestamp,
    u.email as target_user
FROM admin_action_logs al
JOIN users a ON al.admin_id = a.id
LEFT JOIN users u ON al.target_user_id = u.id
WHERE al.timestamp > NOW() - INTERVAL '7 days'
ORDER BY al.timestamp DESC;
```

### Backup Admin Access
Always maintain at least two admin accounts to prevent lockout:

```python
# Ensure backup admin exists
def ensure_backup_admin():
    db = next(get_db())
    admin_count = db.query(User).filter(User.role == 'admin').count()
    
    if admin_count < 2:
        print("Warning: Less than 2 admin users exist!")
        print("Consider creating a backup admin account.")
    
    return admin_count
```

---

## 9. Production Deployment Considerations

### Environment Variables
```env
# Production admin settings
ADMIN_EMAIL=admin@yourcompany.com
ADMIN_PASSWORD=generate_secure_password
FORCE_ADMIN_PASSWORD_CHANGE=true
ADMIN_SESSION_TIMEOUT=3600  # 1 hour
```

### Security Hardening
1. **Change default credentials immediately**
2. **Enable HTTPS for all admin access**
3. **Implement IP whitelisting for admin users**
4. **Set up monitoring and alerting for admin actions**
5. **Regular security audits and password rotations**

### Monitoring Setup
```python
# Monitor admin login attempts
def monitor_admin_logins():
    # Log all admin login attempts
    # Alert on failed attempts
    # Track login patterns
    pass
```

---

This completes the admin user setup guide. Remember to follow security best practices and regularly review admin access and activities.