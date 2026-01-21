# Dentalux SaaS Backend

FastAPI backend for the Dentalux smile makeover SaaS platform with user management, credit system, and admin dashboard.

## Features

- **Enhanced User Model**: Full name, credits, premium status, OAuth provider support
- **Credit System**: Token-based billing for smile processing operations
- **Admin Dashboard**: User management and system monitoring
- **Database Migrations**: Alembic-based schema versioning
- **Property-Based Testing**: Comprehensive test coverage with Hypothesis

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Set Up Database

Create a `.env` file with your database configuration:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/dentalux
```

For development, you can use SQLite:
```env
DATABASE_URL=sqlite:///./dentalux.db
```

### 3. Run Migration

```bash
python run_migration.py
```

### 4. Start the Server

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health

## Database Schema

### Users Table
- `id`: Primary key
- `email`: Unique user email
- `full_name`: Required full name for SaaS
- `credits`: Default 2 credits for new users
- `is_premium`: Premium subscription status
- `provider`: 'google' or 'credentials'
- `avatar_url`: Google profile image URL
- `role`: 'user' or 'admin'
- `created_at`, `last_login`, `updated_at`: Timestamps

### Processed Images Table
- Links to users with cascade delete
- Stores original/processed paths and AI reports
- Retention tracking for cleanup policies

### Admin Transactions Table
- Audit log for admin actions
- Credit assignments and user modifications

## Testing

Run the property-based tests:

```bash
pytest tests/test_migration_properties.py -v
```

The tests verify:
- **Migration Data Preservation**: Existing data is preserved during schema updates
- **Default Values**: New columns get correct default values
- **Table Creation**: All required tables are created with proper structure
- **Relationships**: Foreign key relationships work correctly

## Migration System

The backend uses Alembic for database migrations:

- **Migration Files**: `alembic/versions/`
- **Configuration**: `alembic.ini`
- **Environment**: `alembic/env.py`

To create a new migration:
```bash
alembic revision --autogenerate -m "Description"
```

To apply migrations:
```bash
alembic upgrade head
```

## Architecture

- **FastAPI**: Modern Python web framework
- **SQLAlchemy**: ORM with PostgreSQL/SQLite support
- **Alembic**: Database migration management
- **Pydantic**: Data validation and serialization
- **Hypothesis**: Property-based testing framework

## Next Steps

1. Implement authentication endpoints
2. Add credit system business logic
3. Create admin dashboard API
4. Integrate with Next.js frontend
5. Set up production deployment