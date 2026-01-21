---
description: Production-Ready Critical Fixes - Step by Step Implementation
---

# 🚀 Production-Ready Critical Fixes - Implementation Plan

## 📋 Genel Bakış
Bu workflow, backend'i production-ready hale getirmek için kritik sorunları adım adım çözer.

---

## 🔴 PHASE 1: Güvenlik ve Konfigürasyon (30-45 dakika)

### ✅ Step 1.1: Environment Configuration (Pydantic Settings)
**Dosya:** `backend/config.py` (yeni)
**Amaç:** Environment variable yönetimini merkezileştir ve type-safe yap

```bash
pip install pydantic-settings
```

**Yapılacaklar:**
- [ ] `config.py` oluştur
- [ ] `.env` dosyasını güncelle
- [ ] `main.py`'de config kullan

---

### ✅ Step 1.2: CORS Configuration Fix
**Dosya:** `backend/main.py`
**Amaç:** Production'da wildcard CORS'u kaldır

**Yapılacaklar:**
- [ ] `.env`'e `ALLOWED_ORIGINS` ekle
- [ ] `main.py`'de CORS middleware'i güncelle
- [ ] Specific domains kullan

---

### ✅ Step 1.3: SECRET_KEY Güvenliği
**Dosya:** `backend/auth.py`, `backend/.env`
**Amaç:** Default SECRET_KEY'i kaldır, environment'tan oku

**Yapılacaklar:**
- [ ] `auth.py`'de SECRET_KEY'i config'den al
- [ ] `.env.example`'ı güncelle
- [ ] Production için güçlü key oluştur

---

## 🔴 PHASE 2: Rate Limiting (30 dakika)

### ✅ Step 2.1: SlowAPI Integration
**Dosya:** `backend/main.py`, `backend/routers/auth.py`
**Amaç:** Brute force ve DDoS koruması

```bash
pip install slowapi
```

**Yapılacaklar:**
- [ ] SlowAPI'yi main.py'ye ekle
- [ ] Login endpoint'ine rate limit ekle (5/minute)
- [ ] Register endpoint'ine rate limit ekle (3/minute)
- [ ] AI processing endpoint'ine rate limit ekle (10/hour)

---

## 🔴 PHASE 3: Async Database Operations (45 dakika)

### ✅ Step 3.1: AsyncPG Integration
**Dosya:** `backend/database.py`
**Amaç:** Non-blocking database operations

```bash
pip install asyncpg sqlalchemy[asyncio]
```

**Yapılacaklar:**
- [ ] `database.py`'yi async'e çevir
- [ ] `get_db()` dependency'yi async yap
- [ ] Connection pooling ekle

---

### ✅ Step 3.2: Router'ları Async'e Çevir
**Dosyalar:** `backend/routers/*.py`
**Amaç:** Async/await pattern kullan

**Yapılacaklar:**
- [ ] `auth.py` router'ını async yap
- [ ] `users.py` router'ını async yap
- [ ] `admin.py` router'ını async yap
- [ ] Database query'leri `await` ile çağır

---

## 🔴 PHASE 4: Structured Logging (20 dakika)

### ✅ Step 4.1: Structlog Integration
**Dosya:** `backend/logging_config.py` (yeni)
**Amaç:** JSON formatted, structured logging

```bash
pip install structlog
```

**Yapılacaklar:**
- [ ] `logging_config.py` oluştur
- [ ] Structlog configure et
- [ ] `main.py`'de logging'i başlat
- [ ] Print statement'ları logger'a çevir

---

## 🔴 PHASE 5: Background Tasks (Celery) (60 dakika)

### ✅ Step 5.1: Celery Setup
**Dosya:** `backend/celery_app.py` (yeni)
**Amaç:** AI processing'i background'a al

```bash
pip install celery redis
```

**Yapılacaklar:**
- [ ] `celery_app.py` oluştur
- [ ] Redis connection configure et
- [ ] Task decorator'ları ekle

---

### ✅ Step 5.2: Smile Processing Task
**Dosya:** `backend/tasks/smile_processing.py` (yeni)
**Amaç:** AI processing'i async task yap

**Yapılacaklar:**
- [ ] `process_smile_async` task oluştur
- [ ] `routers/smile.py`'yi güncelle
- [ ] Task status endpoint ekle
- [ ] Webhook notification ekle

---

## 🔴 PHASE 6: Error Tracking (Sentry) (15 dakika)

### ✅ Step 6.1: Sentry Integration
**Dosya:** `backend/main.py`
**Amaç:** Production error tracking

```bash
pip install sentry-sdk[fastapi]
```

**Yapılacaklar:**
- [ ] Sentry SDK'yi initialize et
- [ ] Environment ve release tag ekle
- [ ] Error context (user, request) ekle

---

## 🔴 PHASE 7: Health Checks (15 dakika)

### ✅ Step 7.1: Comprehensive Health Check
**Dosya:** `backend/routers/health.py` (yeni)
**Amaç:** Database, Redis, AI services health check

**Yapılacaklar:**
- [ ] Database connection check
- [ ] Redis connection check
- [ ] AI API key validation
- [ ] Disk space check

---

## 🔴 PHASE 8: Token Blacklist (30 dakika)

### ✅ Step 8.1: Redis Token Blacklist
**Dosya:** `backend/auth.py`, `backend/routers/auth.py`
**Amaç:** Logout sonrası token'ı geçersiz kıl

**Yapılacaklar:**
- [ ] Redis client oluştur
- [ ] `blacklist_token()` fonksiyonu
- [ ] `verify_token()` blacklist kontrolü ekle
- [ ] `/logout` endpoint ekle

---

## 🟡 PHASE 9: Email Verification (45 dakika)

### ✅ Step 9.1: Email Service Setup
**Dosya:** `backend/services/email.py` (yeni)
**Amaç:** Email verification ve password reset

```bash
pip install fastapi-mail
```

**Yapılacaklar:**
- [ ] Email service oluştur
- [ ] Verification token generate et
- [ ] Email template oluştur
- [ ] `/verify-email` endpoint ekle

---

## 🟡 PHASE 10: Cloud Storage (S3) (60 dakika)

### ✅ Step 10.1: AWS S3 Integration
**Dosya:** `backend/services/storage.py` (yeni)
**Amaç:** Local storage yerine S3 kullan

```bash
pip install boto3
```

**Yapılacaklar:**
- [ ] S3 client oluştur
- [ ] `upload_file()` fonksiyonu
- [ ] `delete_file()` fonksiyonu
- [ ] `routers/smile.py`'yi S3'e çevir
- [ ] Signed URL generation

---

## 📊 Implementation Checklist

### Öncelik 1 (Bugün - 3 saat)
- [ ] Step 1.1: Environment Configuration
- [ ] Step 1.2: CORS Fix
- [ ] Step 1.3: SECRET_KEY
- [ ] Step 2.1: Rate Limiting
- [ ] Step 4.1: Structured Logging
- [ ] Step 6.1: Sentry Integration
- [ ] Step 7.1: Health Checks

### Öncelik 2 (Yarın - 4 saat)
- [ ] Step 3.1: AsyncPG Integration
- [ ] Step 3.2: Async Routers
- [ ] Step 5.1: Celery Setup
- [ ] Step 5.2: Smile Processing Task
- [ ] Step 8.1: Token Blacklist

### Öncelik 3 (Bu Hafta - 3 saat)
- [ ] Step 9.1: Email Verification
- [ ] Step 10.1: S3 Integration

---

## 🎯 Success Criteria

### Güvenlik
- ✅ CORS sadece allowed domains
- ✅ SECRET_KEY environment'tan
- ✅ Rate limiting aktif
- ✅ Token blacklist çalışıyor

### Performance
- ✅ Async database operations
- ✅ Background AI processing
- ✅ Response time < 200ms (non-AI endpoints)

### Monitoring
- ✅ Structured logging
- ✅ Sentry error tracking
- ✅ Health checks passing

### Scalability
- ✅ Redis caching ready
- ✅ Celery workers ready
- ✅ S3 storage ready

---

## 📝 Notes

- Her step'ten sonra test et
- Git commit yap (atomic changes)
- `.env.example`'ı güncelle
- `requirements.txt`'yi güncelle
- README.md'yi güncelle

---

## 🚨 Rollback Plan

Eğer bir şey yanlış giderse:

```bash
# Git'e geri dön
git reset --hard HEAD~1

# Virtual environment'ı yeniden oluştur
rm -rf .venv
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Database'i reset et
alembic downgrade -1
alembic upgrade head
```

---

**Başlangıç Tarihi:** 2026-01-08  
**Tahmini Süre:** 10-12 saat  
**Zorluk:** Orta-Yüksek
