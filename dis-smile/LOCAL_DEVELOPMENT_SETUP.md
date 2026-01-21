# Local Development Environment Setup Guide

Complete guide for setting up the Dentalux SaaS platform on your local development machine.

## System Requirements

### Minimum Requirements
- **OS**: Windows 10/11, macOS 10.15+, or Ubuntu 18.04+
- **RAM**: 8GB (16GB recommended)
- **Storage**: 5GB free space
- **Internet**: Stable connection for API calls

### Required Software
- **Python**: 3.8 or higher
- **Node.js**: 18.0 or higher
- **PostgreSQL**: 12 or higher
- **Git**: Latest version

---

## 1. Prerequisites Installation

### Python Installation

**Windows:**
1. Download Python from [python.org](https://www.python.org/downloads/)
2. Run installer and check "Add Python to PATH"
3. Verify installation:
```cmd
python --version
pip --version
```

**macOS:**
```bash
# Using Homebrew (recommended)
brew install python@3.11

# Verify installation
python3 --version
pip3 --version
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install python3 python3-pip python3-venv
python3 --version
pip3 --version
```

### Node.js Installation

**Windows/macOS:**
1. Download from [nodejs.org](https://nodejs.org/)
2. Run installer with default settings
3. Verify installation:
```bash
node --version
npm --version
```

**Ubuntu/Debian:**
```bash
# Using NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

### PostgreSQL Installation

**Windows:**
1. Download from [postgresql.org](https://www.postgresql.org/download/windows/)
2. Run installer and remember the password for 'postgres' user
3. Add PostgreSQL bin directory to PATH

**macOS:**
```bash
# Using Homebrew
brew install postgresql@14
brew services start postgresql@14

# Create database user
createuser -s postgres
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Set password for postgres user
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'your_password';"
```

---

## 2. Project Setup

### Clone Repository
```bash
git clone <repository-url>
cd dentalux-saas
```

### Project Structure Overview
```
dentalux-saas/
├── backend/                 # FastAPI backend
│   ├── alembic/            # Database migrations
│   ├── routers/            # API endpoints
│   ├── tests/              # Backend tests
│   ├── models.py           # Database models
│   ├── main.py             # FastAPI app
│   └── requirements.txt    # Python dependencies
├── frontend/               # Next.js frontend
│   ├── app/                # Next.js 14 app directory
│   ├── components/         # React components
│   ├── lib/                # Utility functions
│   └── package.json        # Node.js dependencies
└── docs/                   # Documentation
```

---

## 3. Database Setup

### Create Database
```bash
# Connect to PostgreSQL
psql -U postgres -h localhost

# Create database and user
CREATE DATABASE dentalux_db;
CREATE USER dentalux_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE dentalux_db TO dentalux_user;

# Exit PostgreSQL
\q
```

### Verify Database Connection
```bash
psql -U dentalux_user -d dentalux_db -h localhost
# Should connect successfully
\q
```

---

## 4. Backend Setup

### Navigate to Backend Directory
```bash
cd backend
```

### Create Virtual Environment
**Windows:**
```cmd
python -m venv venv
venv\Scripts\activate
```

**macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### Install Dependencies
```bash
# Upgrade pip first
pip install --upgrade pip

# Install requirements
pip install -r requirements.txt
```

### Environment Configuration
```bash
# Copy environment template
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
# Database Configuration
DATABASE_URL=postgresql://dentalux_user:your_secure_password@localhost/dentalux_db

# JWT Configuration
SECRET_KEY=your_super_secret_jwt_key_change_in_production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# NextAuth Secret (must match frontend)
NEXTAUTH_SECRET=your_nextauth_secret_here

# Google Gemini AI (optional)
GEMINI_API_KEY=your_gemini_api_key_here

# File Upload Configuration
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760  # 10MB

# Security Configuration
CORS_ORIGINS=["http://localhost:3000"]
RATE_LIMIT_CALLS=100
RATE_LIMIT_PERIOD=60

# Development Settings
DEBUG=true
TESTING=false
```

### Database Migration
```bash
# Initialize Alembic (if not already done)
alembic init alembic

# Run migrations
alembic upgrade head

# Verify tables were created
psql -U dentalux_user -d dentalux_db -c "\dt"
```

### Create Admin User
```bash
# Run the admin creation script
python -c "
from auth import create_user, get_password_hash
from database import get_db
from models import User

# Create admin user
admin_data = {
    'email': 'admin@dentalux.com',
    'full_name': 'Admin User',
    'password_hash': get_password_hash('admin123'),
    'credits': 1000,
    'is_premium': True,
    'role': 'admin'
}

db = next(get_db())
admin_user = User(**admin_data)
db.add(admin_user)
db.commit()
print('Admin user created successfully')
"
```

### Start Backend Server
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Expected Output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [xxxxx] using StatReload
INFO:     Started server process [xxxxx]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

### Test Backend
Open another terminal and test:
```bash
# Health check
curl http://localhost:8000/health

# Expected response:
# {"status":"healthy","service":"dentalux-backend"}
```

---

## 5. Frontend Setup

### Navigate to Frontend Directory
```bash
cd ../frontend  # From backend directory
# OR
cd frontend     # From project root
```

### Install Dependencies
```bash
# Using npm
npm install

# OR using yarn
yarn install
```

### Environment Configuration
```bash
# Copy environment template
cp .env.local.example .env.local
```

Edit `.env.local` file:
```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here  # Must match backend

# Google OAuth (from Google Cloud Console)
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here

# Backend API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000

# Development Settings
NODE_ENV=development
```

### Start Frontend Server
```bash
# Using npm
npm run dev

# OR using yarn
yarn dev
```

**Expected Output:**
```
  ▲ Next.js 14.1.0
  - Local:        http://localhost:3000
  - Ready in 2.1s
```

---

## 6. Verification and Testing

### System Health Check
1. **Backend Health**: http://localhost:8000/health
2. **Frontend**: http://localhost:3000
3. **API Documentation**: http://localhost:8000/docs

### Test User Registration
1. Go to http://localhost:3000/auth/register
2. Fill in the registration form
3. Verify user is created in database:
```bash
psql -U dentalux_user -d dentalux_db -c "SELECT * FROM users;"
```

### Test Authentication Flow
1. Go to http://localhost:3000/auth/signin
2. Try both credential and Google OAuth login
3. Verify session data in browser developer tools

### Test Admin Dashboard
1. Login with admin credentials (admin@dentalux.com / admin123)
2. Navigate to http://localhost:3000/admin/dashboard
3. Verify admin functionality works

---

## 7. Development Workflow

### Running Tests

**Backend Tests:**
```bash
cd backend
pytest tests/ -v
```

**Frontend Tests:**
```bash
cd frontend
npm test
# OR
yarn test
```

### Database Management

**Create New Migration:**
```bash
cd backend
alembic revision --autogenerate -m "Description of changes"
alembic upgrade head
```

**Reset Database:**
```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE dentalux_db;"
psql -U postgres -c "CREATE DATABASE dentalux_db;"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE dentalux_db TO dentalux_user;"

# Run migrations
alembic upgrade head
```

### Code Quality

**Backend Linting:**
```bash
cd backend
flake8 .
black .
```

**Frontend Linting:**
```bash
cd frontend
npm run lint
npm run type-check
```

---

## 8. Troubleshooting

### Common Backend Issues

**"ModuleNotFoundError"**
```bash
# Ensure virtual environment is activated
source venv/bin/activate  # macOS/Linux
venv\Scripts\activate     # Windows

# Reinstall dependencies
pip install -r requirements.txt
```

**"Database connection failed"**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql  # Linux
brew services list | grep postgresql  # macOS

# Verify database exists
psql -U postgres -l | grep dentalux_db
```

**"Port 8000 already in use"**
```bash
# Find and kill process using port 8000
lsof -ti:8000 | xargs kill -9  # macOS/Linux
netstat -ano | findstr :8000   # Windows
```

### Common Frontend Issues

**"Module not found"**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**"NextAuth configuration error"**
- Verify `NEXTAUTH_SECRET` matches between frontend and backend
- Check Google OAuth credentials are correct
- Ensure redirect URIs are configured in Google Cloud Console

**"API connection failed"**
- Verify backend is running on port 8000
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Verify CORS configuration in backend

### Database Issues

**"Permission denied"**
```bash
# Grant proper permissions
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE dentalux_db TO dentalux_user;"
```

**"Migration failed"**
```bash
# Check current migration status
alembic current

# Downgrade and retry
alembic downgrade -1
alembic upgrade head
```

---

## 9. Development Tools

### Recommended VS Code Extensions
- Python
- Pylance
- ES7+ React/Redux/React-Native snippets
- Tailwind CSS IntelliSense
- PostgreSQL
- Thunder Client (API testing)

### Database Management Tools
- **pgAdmin**: Web-based PostgreSQL administration
- **DBeaver**: Universal database tool
- **TablePlus**: Modern database management tool

### API Testing Tools
- **Thunder Client**: VS Code extension
- **Postman**: Standalone application
- **curl**: Command line tool

---

## 10. Performance Optimization

### Backend Optimization
```bash
# Install production ASGI server
pip install gunicorn

# Run with multiple workers
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

### Frontend Optimization
```bash
# Build for production
npm run build

# Analyze bundle size
npm run analyze
```

### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_processed_images_user_id ON processed_images(user_id);
```

---

## 11. Environment Variables Reference

### Backend Environment Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `SECRET_KEY` | JWT signing key | Yes | - |
| `NEXTAUTH_SECRET` | NextAuth secret (must match frontend) | Yes | - |
| `GEMINI_API_KEY` | Google Gemini AI API key | No | - |
| `DEBUG` | Enable debug mode | No | `false` |
| `CORS_ORIGINS` | Allowed CORS origins | No | `["http://localhost:3000"]` |

### Frontend Environment Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NEXTAUTH_URL` | NextAuth base URL | Yes | - |
| `NEXTAUTH_SECRET` | NextAuth secret (must match backend) | Yes | - |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | Yes | - |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | Yes | - |
| `NEXT_PUBLIC_API_URL` | Backend API URL | Yes | - |

---

This completes the local development environment setup. You should now have a fully functional Dentalux SaaS platform running locally with all features enabled.