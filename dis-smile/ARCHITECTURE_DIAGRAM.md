# 🏗️ Dentalux - Mimari Şema

## Sistem Mimarisi Diyagramı

### Genel Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                    Next.js 14 Frontend                              │    │
│  │                      (Port 3000)                                    │    │
│  │                                                                     │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │    │
│  │  │  Pages   │  │Components│  │  Redux   │  │NextAuth  │          │    │
│  │  │  (TSX)   │  │  (TSX)   │  │  Store   │  │  Auth    │          │    │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │    │
│  │                                                                     │    │
│  │  • TypeScript • Tailwind CSS • Framer Motion • Axios              │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↕ HTTP/REST API
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY LAYER                                  │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                    FastAPI Backend                                  │    │
│  │                      (Port 8000)                                    │    │
│  │                                                                     │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │    │
│  │  │   CORS   │  │   JWT    │  │   Rate   │  │  Error   │          │    │
│  │  │Middleware│  │   Auth   │  │ Limiting │  │ Handler  │          │    │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │    │
│  │                                                                     │    │
│  │  • Uvicorn • Pydantic • SQLAlchemy • Alembic                      │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↕
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BUSINESS LOGIC LAYER                                 │
│                                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │   Auth   │  │ Credits  │  │  Smile   │  │ Gallery  │  │  Widget  │    │
│  │  Router  │  │  Router  │  │  Router  │  │  Router  │  │  Router  │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│                                                                              │
│  ┌──────────┐  ┌──────────┐                                                │
│  │  Admin   │  │  Users   │                                                │
│  │  Router  │  │  Router  │                                                │
│  └──────────┘  └──────────┘                                                │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↕
┌─────────────────────────────────────────────────────────────────────────────┐
│                          PROCESSING LAYER                                    │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                  AI & Image Processing                              │    │
│  │                                                                     │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │    │
│  │  │   OpenCV     │  │     Dlib     │  │  Gemini AI   │            │    │
│  │  │    Image     │  │   Facial     │  │   Analysis   │            │    │
│  │  │  Processing  │  │  Landmarks   │  │              │            │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘            │    │
│  │                                                                     │    │
│  │  • Face Detection • Teeth Segmentation • Whitening • AI Report    │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↕
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA LAYER                                        │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                      SQLite Database                                │    │
│  │                                                                     │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │    │
│  │  │  Users   │  │ Credits  │  │ Gallery  │  │ API Keys │          │    │
│  │  │  Table   │  │  Table   │  │  Table   │  │  Table   │          │    │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │    │
│  │                                                                     │    │
│  │  ┌──────────┐                                                      │    │
│  │  │ Sessions │                                                      │    │
│  │  │  Table   │                                                      │    │
│  │  └──────────┘                                                      │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                      File Storage                                   │    │
│  │                                                                     │    │
│  │  • Uploaded Images (backend/uploads/)                              │    │
│  │  • Processed Images (backend/uploads/)                             │    │
│  │  • ML Models (backend/models/)                                     │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## İşlem Akış Diyagramı

### Diş Beyazlatma İşlem Akışı

```
┌─────────────┐
│   User      │
│  Uploads    │
│   Image     │
└──────┬──────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Frontend Validation                    │
│  • File type check (JPEG, PNG)         │
│  • File size check (< 10MB)            │
│  • Image dimensions                     │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  API Request                            │
│  POST /smile/process                    │
│  • image: File                          │
│  • shade: String (A1/B1/Natural)       │
│  • Authorization: Bearer <token>        │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Backend Authentication                 │
│  • Verify JWT token                     │
│  • Check user permissions               │
│  • Load user data                       │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Credit Check                           │
│  • Check user credit balance            │
│  • Verify sufficient credits (1 credit) │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Save Original Image                    │
│  • Generate unique filename             │
│  • Save to uploads/ directory           │
│  • Store file path                      │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Face Detection (Dlib)                  │
│  • Load 68-point landmark model         │
│  • Detect face in image                 │
│  • Extract facial landmarks             │
│  • Identify mouth region                │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Teeth Segmentation (OpenCV)            │
│  • Convert BGR to LAB color space       │
│  • Create teeth mask                    │
│  • Apply morphological operations       │
│  • Refine mask edges                    │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Whitening Process (OpenCV)             │
│  • Increase L channel (brightness)      │
│  • Decrease B channel (yellow removal)  │
│  • Apply Gaussian blur                  │
│  • Convert LAB back to BGR              │
│  • Blend with original                  │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  AI Analysis (Google Gemini)            │
│  • Send image to Gemini API             │
│  • Request smile analysis               │
│  • Generate professional report         │
│  • Extract recommendations              │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Save Processed Image                   │
│  • Generate unique filename             │
│  • Save to uploads/ directory           │
│  • Store file path                      │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Deduct Credits                         │
│  • Subtract 1 credit from balance       │
│  • Create transaction record            │
│  • Update user credits                  │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Save to Gallery                        │
│  • Create gallery entry                 │
│  • Link to user                         │
│  • Store metadata                       │
│  • Save AI report                       │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Return Results                         │
│  • Original image (base64)              │
│  • Processed image (base64)             │
│  • AI report (text)                     │
│  • Shade used                           │
│  • Success message                      │
└──────┬──────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────┐
│  Frontend Display                       │
│  • Show before/after comparison         │
│  • Display AI report                    │
│  • Enable download                      │
│  • Update credit balance                │
└─────────────────────────────────────────┘
```

---

## Kimlik Doğrulama Akışı

```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  Client  │         │ Frontend │         │ Backend  │
└────┬─────┘         └────┬─────┘         └────┬─────┘
     │                    │                     │
     │ 1. Login Request   │                     │
     │───────────────────>│                     │
     │                    │                     │
     │                    │ 2. POST /auth/login │
     │                    │────────────────────>│
     │                    │                     │
     │                    │ 3. Validate         │
     │                    │    Credentials      │
     │                    │<────────────────────│
     │                    │                     │
     │                    │ 4. Generate JWT     │
     │                    │<────────────────────│
     │                    │                     │
     │ 5. Store Token     │                     │
     │<───────────────────│                     │
     │                    │                     │
     │ 6. API Request     │                     │
     │    + JWT Token     │                     │
     │───────────────────>│────────────────────>│
     │                    │                     │
     │                    │ 7. Verify JWT       │
     │                    │<────────────────────│
     │                    │                     │
     │ 8. Response        │                     │
     │<───────────────────│<────────────────────│
     │                    │                     │
```

---

## Veritabanı İlişki Diyagramı

```
┌─────────────────────┐
│       Users         │
├─────────────────────┤
│ id (PK)            │
│ email              │◄────────┐
│ username           │         │
│ hashed_password    │         │
│ full_name          │         │
│ is_active          │         │
│ is_admin           │         │
│ created_at         │         │
└─────────────────────┘         │
         ▲                      │
         │                      │
         │ user_id (FK)         │
         │                      │
┌────────┴────────┐    ┌────────┴────────┐
│    Credits      │    │    Gallery      │
├─────────────────┤    ├─────────────────┤
│ id (PK)        │    │ id (PK)        │
│ user_id (FK)   │    │ user_id (FK)   │
│ amount         │    │ original_image │
│ transaction_   │    │ processed_image│
│   type         │    │ shade          │
│ description    │    │ ai_report      │
│ created_at     │    │ created_at     │
└─────────────────┘    └─────────────────┘
         ▲                      ▲
         │                      │
         │ user_id (FK)         │
         │                      │
┌────────┴────────┐    ┌────────┴────────┐
│    API Keys     │    │    Sessions     │
├─────────────────┤    ├─────────────────┤
│ id (PK)        │    │ id (PK)        │
│ user_id (FK)   │    │ user_id (FK)   │
│ key            │    │ token          │
│ name           │    │ expires_at     │
│ is_active      │    │ created_at     │
│ created_at     │    └─────────────────┘
└─────────────────┘
```

---

## Deployment Mimarisi

```
┌─────────────────────────────────────────────────────────────┐
│                    CLOUD INFRASTRUCTURE                      │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │              Load Balancer / CDN                   │    │
│  │              (Cloudflare / Vercel Edge)            │    │
│  └───────────────────┬────────────────────────────────┘    │
│                      │                                      │
│         ┌────────────┴────────────┐                        │
│         │                         │                        │
│  ┌──────▼──────┐          ┌──────▼──────┐                │
│  │  Frontend   │          │   Backend   │                │
│  │  (Vercel)   │          │  (Railway)  │                │
│  │             │          │             │                │
│  │  Next.js    │          │  FastAPI    │                │
│  │  Static     │          │  Uvicorn    │                │
│  │  Assets     │          │  Python     │                │
│  └─────────────┘          └──────┬──────┘                │
│                                  │                        │
│                           ┌──────▼──────┐                │
│                           │  Database   │                │
│                           │ (PostgreSQL)│                │
│                           │  or SQLite  │                │
│                           └──────┬──────┘                │
│                                  │                        │
│                           ┌──────▼──────┐                │
│                           │File Storage │                │
│                           │   (AWS S3)  │                │
│                           │  or Local   │                │
│                           └─────────────┘                │
└─────────────────────────────────────────────────────────────┘
```

---

## Güvenlik Katmanları

```
┌─────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Layer 1: Network Security                                  │
│  ┌────────────────────────────────────────────────────┐    │
│  │ • HTTPS/TLS Encryption                             │    │
│  │ • Firewall Rules                                   │    │
│  │ • DDoS Protection                                  │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
│  Layer 2: Application Security                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │ • CORS Protection                                  │    │
│  │ • Rate Limiting                                    │    │
│  │ • Input Validation                                 │    │
│  │ • XSS Protection                                   │    │
│  │ • CSRF Protection                                  │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
│  Layer 3: Authentication & Authorization                    │
│  ┌────────────────────────────────────────────────────┐    │
│  │ • JWT Token Authentication                         │    │
│  │ • Password Hashing (bcrypt)                        │    │
│  │ • Role-Based Access Control                        │    │
│  │ • Session Management                               │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
│  Layer 4: Data Security                                     │
│  ┌────────────────────────────────────────────────────┐    │
│  │ • SQL Injection Prevention (ORM)                   │    │
│  │ • Data Encryption at Rest                          │    │
│  │ • Secure File Upload                               │    │
│  │ • Data Isolation (User-specific)                   │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Ölçeklenebilirlik Mimarisi

```
┌─────────────────────────────────────────────────────────────┐
│              HORIZONTAL SCALING ARCHITECTURE                 │
│                                                              │
│                    ┌──────────────┐                         │
│                    │Load Balancer │                         │
│                    └──────┬───────┘                         │
│                           │                                  │
│        ┌──────────────────┼──────────────────┐              │
│        │                  │                  │              │
│   ┌────▼────┐        ┌────▼────┐       ┌────▼────┐        │
│   │Backend  │        │Backend  │       │Backend  │        │
│   │Instance │        │Instance │       │Instance │        │
│   │   #1    │        │   #2    │       │   #3    │        │
│   └────┬────┘        └────┬────┘       └────┬────┘        │
│        │                  │                  │              │
│        └──────────────────┼──────────────────┘              │
│                           │                                  │
│                    ┌──────▼───────┐                         │
│                    │   Database   │                         │
│                    │   (Shared)   │                         │
│                    └──────────────┘                         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

**Bu mimari şema, Dentalux projesinin teknik yapısını görsel olarak açıklamaktadır.**
