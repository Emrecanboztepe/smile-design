# Design Document

## Overview

The Dentalux production deployment architecture transforms the localhost development environment into a scalable, secure, multi-tenant SaaS application hosted on Hetzner dedicated servers. The system employs a microservices architecture with containerized services orchestrated by Docker Compose, featuring PostgreSQL for data persistence, NextAuth.js for authentication, JWT for API security, and Nginx as a reverse proxy. The design prioritizes security, scalability, and operational simplicity while maintaining the existing AI smile enhancement capabilities powered by Replicate's SDXL API.

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Hetzner Server (Ubuntu)                   │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    Docker Compose Network                   │ │
│  │                                                             │ │
│  │  ┌──────────────┐         ┌──────────────┐                │ │
│  │  │    Nginx     │◄────────┤   Internet   │                │ │
│  │  │ Reverse Proxy│         │   (Port 80)  │                │ │
│  │  └──────┬───────┘         └──────────────┘                │ │
│  │         │                                                  │ │
│  │         ├─────────────┬──────────────┐                    │ │
│  │         │             │              │                    │ │
│  │  ┌──────▼──────┐ ┌───▼────────┐ ┌──▼──────────┐         │ │
│  │  │   Next.js   │ │  FastAPI   │ │ PostgreSQL  │         │ │
│  │  │  Frontend   │ │  Backend   │ │  Database   │         │ │
│  │  │  (Port 3000)│ │(Port 8000) │ │ (Port 5432) │         │ │
│  │  └─────────────┘ └────┬───────┘ └─────────────┘         │ │
│  │                       │                                   │ │
│  │                       │                                   │ │
│  │                  ┌────▼────────┐                         │ │
│  │                  │  Replicate  │                         │ │
│  │                  │  Cloud API  │                         │ │
│  │                  │   (SDXL)    │                         │ │
│  │                  └─────────────┘                         │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  Persistent Volumes:                                            │
│  • /var/lib/postgresql/data (Database)                         │
│  • /app/uploads (Generated Images)                             │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Frontend:**
- Next.js 14 (App Router)
- NextAuth.js 4.x (Authentication)
- TypeScript
- Tailwind CSS
- Framer Motion (Animations)

**Backend:**
- FastAPI 0.104+
- Python 3.10+
- SQLAlchemy 2.0 (ORM)
- Pydantic (Validation)
- python-jose (JWT)
- passlib + bcrypt (Password Hashing)
- Replicate API (AI Processing)

**Database:**
- PostgreSQL 15

**Infrastructure:**
- Docker & Docker Compose
- Nginx (Reverse Proxy)
- Ubuntu Linux (Hetzner)

**External Services:**
- Google OAuth 2.0
- Replicate Cloud GPU

## Components and Interfaces

### 1. Database Layer (PostgreSQL + SQLAlchemy)

#### Database Models

**User Model:**
```python
class User(Base):
    __tablename__ = "users"
    
    id: UUID (Primary Key)
    email: String(255) (Unique, Indexed)
    password_hash: String(255) (Nullable for OAuth users)
    provider: String(50) (google, credentials)
    is_admin: Boolean (Default: False)
    created_at: DateTime (Default: now())
    updated_at: DateTime (Auto-update)
    
    # Relationships
    generated_images: List[GeneratedImage]
```

**GeneratedImage Model:**
```python
class GeneratedImage(Base):
    __tablename__ = "generated_images"
    
    id: UUID (Primary Key)
    user_id: UUID (Foreign Key -> users.id)
    original_image_path: String(500)
    processed_image_path: String(500)
    shade: String(10) (VITA scale code)
    processing_time: Float
    created_at: DateTime (Default: now())
    
    # Relationships
    user: User
```

#### Database Connection

```python
# backend/db/database.py
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_async_engine(DATABASE_URL, echo=False)
SessionLocal = sessionmaker(engine, class_=AsyncSession)

async def get_db():
    async with SessionLocal() as session:
        yield session
```

### 2. Authentication Layer

#### NextAuth.js Configuration (Frontend)

**File:** `frontend/app/api/auth/[...nextauth]/route.ts`

```typescript
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        // Call backend /auth/login endpoint
        const response = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(credentials)
        });
        
        if (response.ok) {
          const user = await response.json();
          return user;
        }
        return null;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.isAdmin = user.is_admin;
        token.provider = account?.provider || "credentials";
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.email = token.email;
      session.user.isAdmin = token.isAdmin;
      return session;
    }
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};
```

#### JWT Authentication (Backend)

**File:** `backend/core/auth.py`

```python
from jose import JWTError, jwt
from passlib.context import CryptContext
from datetime import datetime, timedelta

SECRET_KEY = os.getenv("NEXTAUTH_SECRET")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 43200  # 30 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_admin_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
```

### 3. Backend API Endpoints

#### Authentication Endpoints

```python
# POST /auth/register
# Body: { email, password }
# Response: { id, email, is_admin, token }

# POST /auth/login
# Body: { email, password }
# Response: { id, email, is_admin, token }

# POST /auth/google
# Body: { google_token }
# Response: { id, email, is_admin, token }
```

#### Protected Smile Generation Endpoint

```python
# POST /generate-smile
# Headers: Authorization: Bearer <jwt_token>
# Body: FormData { image: File, shade: string }
# Response: { 
#   success: bool,
#   processed_image: base64,
#   original_image: base64,
#   style: string,
#   processing_time: float
# }

@app.post("/generate-smile")
async def generate_smile(
    image: UploadFile = File(...),
    shade: str = Form("A1"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Existing smile generation logic...
    
    # Save to database
    generated_image = GeneratedImage(
        id=uuid4(),
        user_id=current_user.id,
        original_image_path=original_path,
        processed_image_path=processed_path,
        shade=shade,
        processing_time=processing_time,
        created_at=datetime.utcnow()
    )
    db.add(generated_image)
    await db.commit()
    
    return response
```

#### Admin Endpoints

```python
# GET /admin/gallery
# Headers: Authorization: Bearer <jwt_token>
# Response: [
#   {
#     id, user_email, original_url, processed_url,
#     shade, processing_time, created_at
#   }
# ]

@app.get("/admin/gallery")
async def get_admin_gallery(
    admin_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(GeneratedImage)
        .options(joinedload(GeneratedImage.user))
        .order_by(GeneratedImage.created_at.desc())
    )
    images = result.scalars().all()
    
    return [
        {
            "id": str(img.id),
            "user_email": img.user.email,
            "original_url": f"/uploads/{img.original_image_path}",
            "processed_url": f"/uploads/{img.processed_image_path}",
            "shade": img.shade,
            "processing_time": img.processing_time,
            "created_at": img.created_at.isoformat()
        }
        for img in images
    ]
```

### 4. Frontend Components

#### Login Page

**File:** `frontend/app/login/page.tsx`

```typescript
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const handleEmailLogin = async () => {
    await signIn("credentials", {
      email,
      password,
      callbackUrl: "/"
    });
  };
  
  const handleGoogleLogin = async () => {
    await signIn("google", { callbackUrl: "/" });
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="glass-dark p-8 rounded-2xl max-w-md w-full">
        <h1>Welcome to Dentalux</h1>
        
        <button onClick={handleGoogleLogin}>
          Sign in with Google
        </button>
        
        <div className="divider">OR</div>
        
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />
        <button onClick={handleEmailLogin}>
          Sign in with Email
        </button>
      </div>
    </div>
  );
}
```

#### Admin Panel

**File:** `frontend/app/admin/page.tsx`

```typescript
export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.isAdmin) {
    redirect("/");
  }
  
  const response = await fetch(`${API_URL}/admin/gallery`, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`
    }
  });
  
  const images = await response.json();
  
  return (
    <div className="container mx-auto p-8">
      <h1>Admin Gallery</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {images.map((img) => (
          <div key={img.id} className="glass-dark p-4 rounded-xl">
            <div className="grid grid-cols-2 gap-2">
              <img src={img.original_url} alt="Original" />
              <img src={img.processed_url} alt="Processed" />
            </div>
            <div className="mt-4 text-sm">
              <p>User: {img.user_email}</p>
              <p>Shade: {img.shade}</p>
              <p>Time: {img.processing_time}s</p>
              <p>Date: {new Date(img.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

#### Protected Route Middleware

**File:** `frontend/middleware.ts`

```typescript
export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/admin/:path*",
    // Add other protected routes
  ]
};
```

### 5. Docker Compose Configuration

**File:** `docker-compose.prod.yml`

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: dentalux
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - dentalux-network
    restart: always
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    environment:
      DATABASE_URL: postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@db:5432/dentalux
      NEXTAUTH_SECRET: ${NEXTAUTH_SECRET}
      REPLICATE_API_TOKEN: ${REPLICATE_API_TOKEN}
      GEMINI_API_KEY: ${GEMINI_API_KEY}
    volumes:
      - uploads:/app/uploads
    depends_on:
      db:
        condition: service_healthy
    networks:
      - dentalux-network
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    environment:
      NEXTAUTH_URL: ${NEXTAUTH_URL}
      NEXTAUTH_SECRET: ${NEXTAUTH_SECRET}
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET}
      NEXT_PUBLIC_API_URL: http://backend:8000
    depends_on:
      - backend
    networks:
      - dentalux-network
    restart: always

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d
      - uploads:/usr/share/nginx/html/uploads:ro
      - ./certbot/conf:/etc/letsencrypt
      - ./certbot/www:/var/www/certbot
    depends_on:
      - frontend
      - backend
    networks:
      - dentalux-network
    restart: always

volumes:
  pgdata:
  uploads:

networks:
  dentalux-network:
    driver: bridge
```

### 6. Nginx Configuration

**File:** `nginx/conf.d/default.conf`

```nginx
upstream frontend {
    server frontend:3000;
}

upstream backend {
    server backend:8000;
}

server {
    listen 80;
    server_name smilep.vercel.app;
    
    client_max_body_size 20M;
    
    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Backend API
    location /api {
        rewrite ^/api/(.*) /$1 break;
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Static uploads
    location /uploads {
        alias /usr/share/nginx/html/uploads;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
```

## Data Models

### User Entity

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | Primary Key | Unique user identifier |
| email | String(255) | Unique, Not Null, Indexed | User email address |
| password_hash | String(255) | Nullable | Bcrypt hashed password (null for OAuth) |
| provider | String(50) | Not Null | Authentication provider (google, credentials) |
| is_admin | Boolean | Default: False | Admin privilege flag |
| created_at | DateTime | Default: now() | Account creation timestamp |
| updated_at | DateTime | Auto-update | Last modification timestamp |

### GeneratedImage Entity

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | Primary Key | Unique image record identifier |
| user_id | UUID | Foreign Key, Not Null, Indexed | Reference to users.id |
| original_image_path | String(500) | Not Null | Relative path to original image |
| processed_image_path | String(500) | Not Null | Relative path to processed image |
| shade | String(10) | Not Null | VITA shade code used |
| processing_time | Float | Not Null | AI processing duration in seconds |
| created_at | DateTime | Default: now() | Generation timestamp |

### Database Relationships

- User → GeneratedImage: One-to-Many
- GeneratedImage → User: Many-to-One (with cascade delete)

## Error Handling

### Authentication Errors

| Error Code | Scenario | Response |
|------------|----------|----------|
| 401 | Missing JWT token | `{"detail": "Not authenticated"}` |
| 401 | Invalid JWT token | `{"detail": "Invalid token"}` |
| 401 | Expired JWT token | `{"detail": "Token expired"}` |
| 401 | Invalid credentials | `{"detail": "Incorrect email or password"}` |
| 403 | Non-admin accessing admin route | `{"detail": "Admin access required"}` |
| 409 | Email already registered | `{"detail": "Email already exists"}` |

### API Errors

| Error Code | Scenario | Response |
|------------|----------|----------|
| 400 | Invalid file type | `{"detail": "Invalid file type. Please upload an image."}` |
| 400 | File too large | `{"detail": "File too large. Maximum size is 10MB."}` |
| 400 | No face detected | `{"detail": "Yüz algılanamadı. Lütfen yüzünüzün net göründüğü bir fotoğraf yükleyin."}` |
| 500 | Database connection error | `{"detail": "Database error occurred"}` |
| 500 | Replicate API error | `{"detail": "AI processing failed"}` |
| 503 | Service unavailable | `{"detail": "Service temporarily unavailable"}` |

### Error Logging Strategy

```python
import logging
from logging.handlers import RotatingFileHandler

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        RotatingFileHandler('logs/app.log', maxBytes=10485760, backupCount=5),
        logging.StreamHandler()
    ]
)

# Never log sensitive data
logger.info(f"User {user.id} generated image")  # ✅ Good
logger.info(f"User {user.email} with password {pwd}")  # ❌ Bad
```

## Testing Strategy

### Unit Testing

**Backend Unit Tests (pytest):**

```python
# tests/test_auth.py
def test_password_hashing():
    """Test password hashing and verification"""
    password = "SecurePass123!"
    hashed = get_password_hash(password)
    assert verify_password(password, hashed)
    assert not verify_password("WrongPass", hashed)

def test_jwt_token_creation():
    """Test JWT token generation"""
    data = {"sub": "user-123", "email": "test@example.com"}
    token = create_access_token(data)
    assert token is not None
    assert len(token) > 0

# tests/test_models.py
async def test_user_creation(db_session):
    """Test user model creation"""
    user = User(
        id=uuid4(),
        email="test@example.com",
        password_hash=get_password_hash("password"),
        provider="credentials",
        is_admin=False
    )
    db_session.add(user)
    await db_session.commit()
    
    retrieved = await db_session.get(User, user.id)
    assert retrieved.email == "test@example.com"
```

**Frontend Unit Tests (Jest + React Testing Library):**

```typescript
// __tests__/LoginPage.test.tsx
describe('LoginPage', () => {
  it('renders login form', () => {
    render(<LoginPage />);
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
  });
  
  it('calls signIn on form submission', async () => {
    const mockSignIn = jest.fn();
    (signIn as jest.Mock) = mockSignIn;
    
    render(<LoginPage />);
    fireEvent.change(screen.getByPlaceholderText('Email'), {
      target: { value: 'test@example.com' }
    });
    fireEvent.click(screen.getByText('Sign in with Email'));
    
    expect(mockSignIn).toHaveBeenCalledWith('credentials', expect.any(Object));
  });
});
```

### Integration Testing

**API Integration Tests:**

```python
# tests/integration/test_api.py
async def test_protected_endpoint_requires_auth(client):
    """Test that /generate-smile requires authentication"""
    response = await client.post("/generate-smile", files={"image": test_image})
    assert response.status_code == 401

async def test_admin_endpoint_requires_admin_role(client, regular_user_token):
    """Test that /admin/gallery requires admin role"""
    response = await client.get(
        "/admin/gallery",
        headers={"Authorization": f"Bearer {regular_user_token}"}
    )
    assert response.status_code == 403

async def test_full_smile_generation_flow(client, user_token, test_image):
    """Test complete smile generation with authentication"""
    response = await client.post(
        "/generate-smile",
        files={"image": test_image},
        data={"shade": "A1"},
        headers={"Authorization": f"Bearer {user_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "processed_image" in data
```

### Property-Based Testing

Property-based tests will be defined after prework analysis in the Correctness Properties section below.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Authentication Properties

**Property 1: OAuth authentication creates or retrieves user**
*For any* valid Google OAuth token, the system should either create a new user record or retrieve an existing one, and establish an authenticated session with valid JWT
**Validates: Requirements 1.2**

**Property 2: Credential verification succeeds for valid users**
*For any* registered user with correct password, the authentication system should verify credentials successfully and establish an authenticated session
**Validates: Requirements 1.3**

**Property 3: Invalid credentials are rejected**
*For any* invalid email/password combination (non-existent email or wrong password), the authentication system should reject the attempt and return an error
**Validates: Requirements 1.4**

**Property 4: Expired sessions require re-authentication**
*For any* expired session token, protected endpoints should reject requests and require re-authentication
**Validates: Requirements 1.5**

### Authorization Properties

**Property 5: Unauthenticated requests to protected endpoints are blocked**
*For any* request to /generate-smile without valid JWT, the system should reject with 401 or redirect to login
**Validates: Requirements 2.1**

**Property 6: Valid JWT grants access to protected endpoints**
*For any* request with valid JWT token, the system should allow access to protected endpoints
**Validates: Requirements 2.2**

**Property 7: Invalid JWT tokens are rejected with 401**
*For any* request with invalid or expired JWT, the system should return 401 unauthorized status
**Validates: Requirements 2.3**

**Property 8: Generated images are associated with authenticated user**
*For any* smile generation by authenticated user, the GeneratedImage record in database should have user_id matching the authenticated user
**Validates: Requirements 2.4**

**Property 9: Admin flag controls admin endpoint access**
*For any* user with is_admin=true, admin endpoints should be accessible; for any user with is_admin=false, admin endpoints should return 403
**Validates: Requirements 2.5**

### Database Persistence Properties

**Property 10: User registration creates complete record**
*For any* valid registration data, the system should create a User record containing all required fields (id, email, password_hash, is_admin, created_at)
**Validates: Requirements 3.2**

**Property 11: Smile generation creates complete image record**
*For any* successful smile generation, the system should create a GeneratedImage record with all required fields (id, user_id, original_image_path, processed_image_path, shade, created_at)
**Validates: Requirements 3.3**

**Property 12: Database errors don't expose sensitive information**
*For any* database operation failure, the error response should not contain sensitive database details (connection strings, table names, SQL queries)
**Validates: Requirements 3.5**

### Admin Panel Properties

**Property 13: Admin panel verifies admin flag**
*For any* request to admin panel route, the system should verify is_admin=true before rendering
**Validates: Requirements 4.1**

**Property 14: Non-admins are denied admin panel access**
*For any* user with is_admin=false attempting to access admin panel, the system should deny access and redirect
**Validates: Requirements 4.2**

**Property 15: Admin panel displays all image records**
*For any* state of the database, the admin panel should display a number of image cards equal to the count of GeneratedImage records
**Validates: Requirements 4.3**

**Property 16: Image cards contain all required metadata**
*For any* displayed image card in admin panel, it should contain original image, processed image, user email, shade, and creation timestamp
**Validates: Requirements 4.4**

**Property 17: Image files are loaded from storage**
*For any* GeneratedImage record with valid paths, the admin panel should successfully load and display both image files
**Validates: Requirements 4.5**

### Docker Persistence Properties

**Property 18: Database data persists across container restarts**
*For any* data written to PostgreSQL before container restart, the data should still be present after restart
**Validates: Requirements 5.2**

**Property 19: Nginx routes requests correctly**
*For any* request to root path (/), Nginx should route to frontend; for any request to /api path, Nginx should route to backend
**Validates: Requirements 5.5**

### Security Properties

**Property 20: Passwords are never stored in plaintext**
*For any* user password stored in database, the password_hash field should be bcrypt hashed (starting with $2b$ or $2a$) and never equal to the plaintext password
**Validates: Requirements 6.2**

**Property 21: JWT tokens are properly signed and have expiration**
*For any* generated JWT token, it should be verifiable with NEXTAUTH_SECRET and contain an exp (expiration) claim
**Validates: Requirements 6.3**

**Property 22: Security headers are present in responses**
*For any* HTTP response from Nginx, it should include X-Frame-Options, X-Content-Type-Options, and X-XSS-Protection headers
**Validates: Requirements 6.4**

**Property 23: PostgreSQL is network isolated**
*For any* connection attempt to PostgreSQL from outside Docker network, the connection should be refused
**Validates: Requirements 6.5**

### Image Storage Properties

**Property 24: Smile generation saves both images**
*For any* successful smile generation, both original and processed image files should exist in the storage volume
**Validates: Requirements 7.1**

**Property 25: Image filenames are unique**
*For any* two saved images, their filenames should be different (UUID-based uniqueness)
**Validates: Requirements 7.2**

**Property 26: Image URLs are valid**
*For any* GeneratedImage record, the constructed URLs should point to existing files in storage
**Validates: Requirements 7.3**

**Property 27: Image responses include caching headers**
*For any* image served through the API, the response should include Cache-Control headers
**Validates: Requirements 7.4**

**Property 28: Images persist across Docker restarts**
*For any* images saved before Docker Compose restart, the files should still exist after restart
**Validates: Requirements 7.5**

### Backend API Properties

**Property 29: Protected endpoints validate JWT**
*For any* request to /generate-smile, the system should extract and validate JWT from Authorization header
**Validates: Requirements 8.1**

**Property 30: Valid JWT allows processing**
*For any* request with valid JWT, the system should extract user_id and proceed with smile generation
**Validates: Requirements 8.2**

**Property 31: Invalid JWT returns 401**
*For any* request with invalid or missing JWT, the system should return 401 status code
**Validates: Requirements 8.3**

**Property 32: Generated images link to correct user**
*For any* successful smile generation, the GeneratedImage.user_id should match the authenticated user's ID from JWT
**Validates: Requirements 8.4**

### Frontend Authentication Properties

**Property 33: Successful authentication stores complete session**
*For any* successful authentication (Google or credentials), the session should contain user_id, email, and is_admin fields
**Validates: Requirements 9.2**

**Property 34: Protected API requests include JWT**
*For any* API request to protected endpoint from authenticated frontend, the Authorization header should be present with Bearer token
**Validates: Requirements 9.3**

**Property 35: Authenticated users see user info**
*For any* active authenticated session, the navigation should display user information and logout option
**Validates: Requirements 9.5**

### Deployment Properties

**Property 36: Service failures trigger automatic restart**
*For any* service health check failure, Docker Compose should attempt automatic restart according to restart policy
**Validates: Requirements 10.4**

