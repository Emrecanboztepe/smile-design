# 🚀 Dentalux - Kurulum Rehberi

## 📋 Gereksinimler

### Sistem Gereksinimleri
- **Python**: 3.8 veya üzeri
- **Node.js**: 18.0 veya üzeri
- **npm**: 9.0 veya üzeri
- **Git**: En son sürüm

### API Anahtarları
- **Google Gemini API Key**: [Google AI Studio](https://makersuite.google.com/app/apikey)'dan alınabilir
- **Google OAuth Credentials** (Opsiyonel): [Google Cloud Console](https://console.cloud.google.com/)

---

## 🔧 Kurulum Adımları

### 1. Projeyi Klonlayın

```bash
git clone <repository-url>
cd dentalux
```

### 2. Backend Kurulumu

#### 2.1. Sanal Ortam Oluşturun

**Windows:**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
```

**Linux/Mac:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

#### 2.2. Bağımlılıkları Yükleyin

```bash
pip install -r requirements.txt
```

#### 2.3. Dlib Model Dosyasını İndirin

1. [Dlib Model](http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2) dosyasını indirin
2. `.bz2` dosyasını çıkartın
3. `shape_predictor_68_face_landmarks.dat` dosyasını `backend/models/` klasörüne kopyalayın

#### 2.4. Ortam Değişkenlerini Ayarlayın

```bash
cp .env.example .env
```

`.env` dosyasını düzenleyin:

```env
# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key_here

# Database
DATABASE_URL=sqlite:///./dentalux.db

# JWT Secret
SECRET_KEY=your_secret_key_here_min_32_characters

# Google OAuth (Opsiyonel)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Server
HOST=0.0.0.0
PORT=8000
```

#### 2.5. Veritabanını Oluşturun

```bash
python -m alembic upgrade head
python seed_data.py
```

#### 2.6. Admin Kullanıcı Oluşturun

```bash
python scripts/create_superuser.py
```

### 3. Frontend Kurulumu

#### 3.1. Bağımlılıkları Yükleyin

```bash
cd frontend
npm install
```

#### 3.2. Ortam Değişkenlerini Ayarlayın

```bash
cp .env.local.example .env.local
```

`.env.local` dosyasını düzenleyin:

```env
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:8000

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here

# Google OAuth (Opsiyonel)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

---

## ▶️ Uygulamayı Çalıştırma

### Backend'i Başlatın

```bash
cd backend
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Linux/Mac
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend şu adreste çalışacak: http://localhost:8000

### Frontend'i Başlatın

Yeni bir terminal açın:

```bash
cd frontend
npm run dev
```

Frontend şu adreste çalışacak: http://localhost:3000

---

## 🧪 Test Etme

### Backend API Testi

```bash
curl http://localhost:8000/health
```

Beklenen yanıt:
```json
{
  "status": "healthy",
  "version": "1.0.0"
}
```

### Frontend Testi

Tarayıcınızda http://localhost:3000 adresini açın ve:
1. Kayıt olun veya giriş yapın
2. Bir fotoğraf yükleyin
3. Diş beyazlatma işlemini test edin

---

## 🐳 Docker ile Kurulum (Opsiyonel)

### Development Ortamı

```bash
docker-compose -f docker-compose.dev.yml up --build
```

### Production Ortamı

```bash
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🔍 Sorun Giderme

### "Model file not found" Hatası

**Çözüm:** `shape_predictor_68_face_landmarks.dat` dosyasının `backend/models/` klasöründe olduğundan emin olun.

### "No face detected" Hatası

**Çözüm:**
- Fotoğrafın net ve iyi aydınlatılmış olduğundan emin olun
- Yüzün tam görünür olduğundan emin olun
- Dişlerin görünür olduğundan emin olun

### Backend Bağlantı Hatası

**Çözüm:**
- Backend'in 8000 portunda çalıştığından emin olun
- CORS ayarlarını kontrol edin
- `.env` dosyasındaki `NEXT_PUBLIC_API_URL` değerini kontrol edin

### Port Zaten Kullanımda

**Çözüm:**
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

---

## 📚 Ek Kaynaklar

- [API Dokümantasyonu](API_DOCUMENTATION.md)
- [Mimari Dokümantasyonu](ARCHITECTURE.md)
- [Google Cloud Kurulumu](GOOGLE_CLOUD_SETUP.md)
- [Admin Kullanıcı Yönetimi](ADMIN_USER_SETUP.md)

---

## 🆘 Destek

Sorun yaşıyorsanız:
1. GitHub Issues'da arama yapın
2. Yeni bir issue açın
3. Detaylı hata mesajlarını ve log'ları ekleyin

---

**Başarılı kurulum dileriz! 🎉**
