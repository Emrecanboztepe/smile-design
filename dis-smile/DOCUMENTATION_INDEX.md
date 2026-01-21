# Dentalux SaaS Platform - Documentation Index

Complete documentation for the Dentalux SaaS platform setup, development, and deployment.

## 📚 Documentation Overview

This documentation covers all aspects of the Dentalux SaaS platform, from initial setup to production deployment and ongoing maintenance.

---

## 🚀 Getting Started

### Essential Setup Guides

| Document | Description | Audience |
|----------|-------------|----------|
| [Local Development Setup](LOCAL_DEVELOPMENT_SETUP.md) | Complete guide for setting up the development environment | Developers |
| [Google Cloud Setup](GOOGLE_CLOUD_SETUP.md) | Configure Google Cloud services (OAuth, Gemini AI) | Developers, DevOps |
| [Admin User Setup](ADMIN_USER_SETUP.md) | Create and manage admin users | Administrators |

### Quick Start Checklist

- [ ] Install prerequisites (Python 3.8+, Node.js 18+, PostgreSQL)
- [ ] Clone repository and set up project structure
- [ ] Configure Google Cloud Console (OAuth, Gemini AI)
- [ ] Set up local database and run migrations
- [ ] Configure environment variables
- [ ] Start backend and frontend servers
- [ ] Create admin user account
- [ ] Verify system functionality

---

## 🔧 Technical Documentation

### API and Integration

| Document | Description | Audience |
|----------|-------------|----------|
| [API Documentation](API_DOCUMENTATION.md) | Complete REST API reference with examples | Developers, Integrators |
| [Authentication Flow](API_DOCUMENTATION.md#authentication-flow) | NextAuth + JWT implementation details | Developers |
| [Error Handling](API_DOCUMENTATION.md#error-handling) | Error codes and troubleshooting | Developers |

### Architecture and Design

| Document | Description | Audience |
|----------|-------------|----------|
| [Design Document](.kiro/specs/dentalux-saas-transformation/design.md) | System architecture and component design | Developers, Architects |
| [Requirements Document](.kiro/specs/dentalux-saas-transformation/requirements.md) | Functional and technical requirements | Product Managers, Developers |
| [Implementation Tasks](.kiro/specs/dentalux-saas-transformation/tasks.md) | Development task breakdown | Developers |

---

## 🏗️ Development Workflow

### Development Environment

```bash
# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # macOS/Linux
pip install -r requirements.txt
alembic upgrade head
uvicorn main:app --reload

# Frontend setup
cd frontend
npm install
npm run dev
```

### Testing Strategy

```bash
# Backend tests
cd backend
pytest tests/ -v

# Frontend tests
cd frontend
npm test

# Property-based tests
pytest tests/test_*_properties.py -v
```

### Code Quality

```bash
# Backend linting
cd backend
flake8 .
black .

# Frontend linting
cd frontend
npm run lint
npm run type-check
```

---

## 🔐 Security and Authentication

### Authentication Methods

1. **Credentials Authentication**
   - Email/password login
   - JWT token-based sessions
   - Password hashing with bcrypt

2. **Google OAuth Integration**
   - Social login with Google
   - Profile data synchronization
   - Automatic user creation/update

### Security Features

- **Rate Limiting**: Prevent API abuse
- **CSRF Protection**: Cross-site request forgery prevention
- **Input Validation**: Comprehensive request validation
- **Security Headers**: HTTP security headers middleware
- **Role-Based Access**: Admin and user role separation

---

## 📊 System Administration

### Admin Dashboard Features

| Feature | Description | Access Level |
|---------|-------------|--------------|
| User Management | View, search, and manage users | Admin |
| Credit Management | Assign credits to users | Admin |
| System Health | Monitor database, API, and services | Admin |
| Analytics | User statistics and usage metrics | Admin |
| Data Cleanup | Manage retention policies | Admin |

### Database Management

```bash
# Create migration
cd backend
alembic revision --autogenerate -m "Description"

# Apply migration
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

### User Management

```bash
# Create admin user
python create_admin.py

# List users
psql -U dentalux_user -d dentalux_db -c "SELECT * FROM users;"

# Update user role
psql -U dentalux_user -d dentalux_db -c "UPDATE users SET role='admin' WHERE email='user@example.com';"
```

---

## 🎨 Frontend Components

### Key Components

| Component | Purpose | Location |
|-----------|---------|----------|
| `Header` | Navigation and user info | `frontend/components/Header.tsx` |
| `ErrorDisplay` | Error handling UI | `frontend/components/ErrorDisplay.tsx` |
| `LoadingStates` | Loading indicators | `frontend/components/LoadingStates.tsx` |

### Pages Structure

```
frontend/app/
├── auth/
│   ├── signin/          # Login page
│   └── register/        # Registration page
├── admin/
│   ├── dashboard/       # Admin dashboard
│   ├── users/          # User management
│   ├── health/         # System health
│   └── cleanup/        # Data cleanup
├── credits/            # Credit purchase
└── dashboard/          # User gallery
```

---

## 🔄 API Endpoints Reference

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | User registration |
| POST | `/auth/login` | User login |
| POST | `/auth/oauth/google` | Google OAuth |

### Core Functionality

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/smile/process` | Process image for teeth whitening |
| GET | `/gallery/images` | Get user's processed images |
| GET | `/credits/balance` | Get user's credit balance |

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/dashboard/stats` | Dashboard statistics |
| GET | `/admin/users` | User management |
| POST | `/admin/users/{id}/credits` | Add credits to user |
| GET | `/admin/health` | System health check |

---

## 🧪 Testing Documentation

### Test Categories

1. **Unit Tests**
   - Individual function testing
   - Component isolation testing
   - Mock-based testing

2. **Property-Based Tests**
   - Universal property validation
   - Random input generation
   - Correctness verification

3. **Integration Tests**
   - API endpoint testing
   - Database interaction testing
   - Authentication flow testing

### Running Tests

```bash
# All backend tests
cd backend
pytest tests/ -v

# Specific test category
pytest tests/test_user_registration_properties.py -v
pytest tests/test_credit_transaction_properties.py -v
pytest tests/test_admin_authorization_properties.py -v

# Frontend tests
cd frontend
npm test
npm run test:e2e
```

---

## 🚀 Deployment Guide

### Environment Configuration

**Production Environment Variables:**

```env
# Backend (.env)
DATABASE_URL=postgresql://user:pass@host:5432/dentalux_prod
SECRET_KEY=production_secret_key
GEMINI_API_KEY=production_gemini_key
CORS_ORIGINS=["https://yourdomain.com"]

# Frontend (.env.local)
NEXTAUTH_URL=https://yourdomain.com
GOOGLE_CLIENT_ID=production_client_id
GOOGLE_CLIENT_SECRET=production_client_secret
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose -f docker-compose.prod.yml up -d

# Check logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

---

## 🔍 Troubleshooting

### Common Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| Database connection failed | Check PostgreSQL service and credentials | [Local Setup](LOCAL_DEVELOPMENT_SETUP.md#database-setup) |
| OAuth redirect mismatch | Verify Google Cloud Console settings | [Google Cloud Setup](GOOGLE_CLOUD_SETUP.md#oauth-configuration) |
| Admin access denied | Check user role in database | [Admin Setup](ADMIN_USER_SETUP.md#admin-role-verification) |
| API authentication failed | Verify JWT token and NextAuth configuration | [API Docs](API_DOCUMENTATION.md#authentication-headers) |

### Debug Commands

```bash
# Check backend health
curl http://localhost:8000/health

# Test database connection
psql -U dentalux_user -d dentalux_db -c "SELECT 1;"

# Verify admin user
psql -U dentalux_user -d dentalux_db -c "SELECT email, role FROM users WHERE role='admin';"

# Check frontend build
cd frontend && npm run build
```

---

## 📈 Performance Optimization

### Backend Optimization

- Database indexing for frequently queried fields
- Connection pooling for database connections
- Caching for static data and API responses
- Async processing for image operations

### Frontend Optimization

- Image optimization and lazy loading
- Code splitting and bundle optimization
- CDN integration for static assets
- Service worker for offline functionality

---

## 🔒 Security Best Practices

### Development Security

- Never commit secrets to version control
- Use environment variables for configuration
- Implement proper input validation
- Regular dependency updates

### Production Security

- HTTPS enforcement
- Security headers implementation
- Rate limiting and DDoS protection
- Regular security audits

---

## 📞 Support and Resources

### Getting Help

- **Documentation Issues**: Create GitHub issue
- **Bug Reports**: Use issue template with reproduction steps
- **Feature Requests**: Submit enhancement proposals
- **Security Issues**: Report privately to security team

### External Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## 📝 Contributing

### Development Guidelines

1. Follow existing code style and conventions
2. Write tests for new functionality
3. Update documentation for changes
4. Submit pull requests with clear descriptions

### Code Review Process

1. Automated testing must pass
2. Code review by team member
3. Documentation updates included
4. Security considerations addressed

---

This documentation index provides a comprehensive overview of all available documentation for the Dentalux SaaS platform. Use the links above to navigate to specific topics and detailed guides.