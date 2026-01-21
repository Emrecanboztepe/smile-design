# 🚀 GitHub Yedekleme ve Yeni Cihazda Kurulum Rehberi

Bu rehber, projenizi GitHub'a yedekleme ve başka bir cihazda çalıştırma adımlarını içerir.

---

## 📤 GitHub'a Yedekleme

### 1. GitHub Repository Oluşturma

1. [GitHub](https://github.com) hesabınıza giriş yapın
2. Sağ üst köşeden "+" > "New repository" seçin
3. Repository bilgilerini girin:
   - **Repository name**: `dentalux`
   - **Description**: `AI-Powered Teeth Whitening Simulation Platform`
   - **Visibility**: Public veya Private
   - **Initialize**: Boş bırakın (zaten bir proje var)
4. "Create repository" butonuna tıklayın

### 2. Git Yapılandırması

```bash
# Git kullanıcı bilgilerini ayarlayın (ilk kez kullanıyorsanız)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 3. Projeyi Git'e Bağlama

```bash
# Proje dizinine gidin
cd dentalux

# Git repository'sini başlatın (zaten varsa atlayın)
git init

# Tüm dosyaları ekleyin
git add .

# İlk commit'i yapın
git commit -m "Initial commit: Production-ready Dentalux v1.0.0"

# GitHub repository'sini remote olarak ekleyin
git remote add origin https://github.com/YOUR_USERNAME/dentalux.git

# Ana branch'i main olarak ayarlayın
git branch -M main

# Kodu GitHub'a gönderin
git push -u origin main
```

### 4. Hassas Dosyaları Kontrol Edin

Aşağıdaki dosyaların `.gitignore`'da olduğundan emin olun:

```
.env
.env.local
backend/.env
frontend/.env.local
*.db
*.log
__pycache__/
node_modules/
.venv/
uploads/
```

### 5. GitHub Actions (Opsiyonel)

CI/CD için GitHub Actions workflow'u:

```bash
mkdir -p .github/workflows
```

`.github/workflows/ci.yml` dosyası oluşturun:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  backend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      - name: Run tests
        run: |
          cd backend
          pytest

  frontend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: |
          cd frontend
          npm ci
      - name: Run tests
        run: |
          cd frontend
          npm test
      - name: Build
        run: |
          cd frontend
          npm run build
```

---

## 📥 Yeni Cihazda Kurulum

### 1. Gereksinimleri Yükleyin

#### Windows

**Python 3.11:**
```bash
# Python.org'dan indirin ve yükleyin
# https://www.python.org/downloads/
```

**Node.js 18:**
```bash
# nodejs.org'dan indirin ve yükleyin
# https://nodejs.org/
```

**Git:**
```bash
# git-scm.com'dan indirin ve yükleyin
# https://git-scm.com/download/win
```

#### Linux (Ubuntu/Debian)

```bash
# Python 3.11
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip

# Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Git
sudo apt install git
```

#### macOS

```bash
# Homebrew ile
brew install python@3.11 node@18 git
```

### 2. Projeyi Klonlayın

```bash
# Repository'yi klonlayın
git clone https://github.com/YOUR_USERNAME/dentalux.git
cd dentalux
```

### 3. Backend Kurulumu

```bash
# Backend dizinine gidin
cd backend

# Sanal ortam oluşturun
python -m venv .venv

# Sanal ortamı aktifleştirin
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate

# Bağımlılıkları yükleyin
pip install -r requirements.txt

# .env dosyasını oluşturun
cp .env.example .env

# .env dosyasını düzenleyin (API anahtarlarını ekleyin)
# Windows: notepad .env
# Linux/Mac: nano .env
```

### 4. Dlib Model Dosyasını İndirin

```bash
# Model dosyasını indirin
# Windows PowerShell:
Invoke-WebRequest -Uri "http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2" -OutFile "shape_predictor_68_face_landmarks.dat.bz2"

# Linux/Mac:
wget http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2

# Dosyayı çıkartın
# Windows: 7-Zip veya WinRAR kullanın
# Linux/Mac:
bzip2 -d shape_predictor_68_face_landmarks.dat.bz2

# models/ klasörüne taşıyın
# Windows:
move shape_predictor_68_face_landmarks.dat models\
# Linux/Mac:
mv shape_predictor_68_face_landmarks.dat models/
```

### 5. Veritabanını Oluşturun

```bash
# Hala backend dizininde ve .venv aktif olmalı

# Migration'ları çalıştırın
python -m alembic upgrade head

# Seed data'yı yükleyin
python seed_data.py

# Admin kullanıcı oluşturun
python scripts/create_superuser.py
```

### 6. Frontend Kurulumu

```bash
# Frontend dizinine gidin
cd ../frontend

# Bağımlılıkları yükleyin
npm install

# .env.local dosyasını oluşturun
cp .env.local.example .env.local

# .env.local dosyasını düzenleyin
# Windows: notepad .env.local
# Linux/Mac: nano .env.local
```

### 7. Uygulamayı Çalıştırın

**Terminal 1 - Backend:**
```bash
cd backend
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Linux/Mac
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 8. Tarayıcıda Açın

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## 🔧 Ortam Değişkenleri

### Backend (.env)

```env
# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key_here

# Database
DATABASE_URL=sqlite:///./dentalux.db

# JWT Secret (32+ karakter)
SECRET_KEY=your_very_long_secret_key_at_least_32_characters

# Google OAuth (Opsiyonel)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Server
HOST=0.0.0.0
PORT=8000

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
```

### Frontend (.env.local)

```env
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:8000

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here_32_characters

# Google OAuth (Opsiyonel)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

---

## 🔑 API Anahtarları Nasıl Alınır?

### Google Gemini API Key

1. [Google AI Studio](https://makersuite.google.com/app/apikey) adresine gidin
2. Google hesabınızla giriş yapın
3. "Create API Key" butonuna tıklayın
4. API key'i kopyalayın ve `.env` dosyasına ekleyin

### Google OAuth Credentials (Opsiyonel)

1. [Google Cloud Console](https://console.cloud.google.com/) adresine gidin
2. Yeni bir proje oluşturun veya mevcut projeyi seçin
3. "APIs & Services" > "Credentials" sayfasına gidin
4. "Create Credentials" > "OAuth 2.0 Client ID" seçin
5. Application type: "Web application"
6. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://yourdomain.com/api/auth/callback/google`
7. Client ID ve Client Secret'i kopyalayın

---

## 🐳 Docker ile Kurulum (Alternatif)

### 1. Docker ve Docker Compose Yükleyin

**Windows/Mac:**
- [Docker Desktop](https://www.docker.com/products/docker-desktop) indirin ve yükleyin

**Linux:**
```bash
sudo apt install docker.io docker-compose
```

### 2. Docker ile Çalıştırın

```bash
# Projeyi klonlayın
git clone https://github.com/YOUR_USERNAME/dentalux.git
cd dentalux

# .env dosyalarını oluşturun
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# .env dosyalarını düzenleyin

# Docker Compose ile başlatın
docker-compose up --build

# Arka planda çalıştırmak için:
docker-compose up -d
```

### 3. Durdurma

```bash
# Durdur
docker-compose down

# Verileri de sil
docker-compose down -v
```

---

## 🔍 Sorun Giderme

### Git Push Hatası

**Hata:** `Permission denied (publickey)`

**Çözüm:**
```bash
# SSH key oluşturun
ssh-keygen -t ed25519 -C "your.email@example.com"

# SSH key'i GitHub'a ekleyin
# https://github.com/settings/keys

# Veya HTTPS kullanın
git remote set-url origin https://github.com/YOUR_USERNAME/dentalux.git
```

### Port Zaten Kullanımda

**Windows:**
```bash
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
lsof -ti:8000 | xargs kill -9
```

### Python Modül Bulunamadı

```bash
# Sanal ortamın aktif olduğundan emin olun
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate

# Bağımlılıkları yeniden yükleyin
pip install -r requirements.txt
```

### Node Modül Hatası

```bash
# node_modules'u silin ve yeniden yükleyin
rm -rf node_modules package-lock.json
npm install
```

---

## 📋 Kontrol Listesi

### GitHub'a Yedekleme
- [ ] Git kurulu
- [ ] GitHub repository oluşturuldu
- [ ] .gitignore dosyası kontrol edildi
- [ ] Hassas dosyalar hariç tutuldu
- [ ] İlk commit yapıldı
- [ ] Kod GitHub'a push edildi
- [ ] README.md güncellendi

### Yeni Cihazda Kurulum
- [ ] Python 3.11+ kurulu
- [ ] Node.js 18+ kurulu
- [ ] Git kurulu
- [ ] Repository klonlandı
- [ ] Backend bağımlılıkları yüklendi
- [ ] Frontend bağımlılıkları yüklendi
- [ ] Dlib model dosyası indirildi
- [ ] .env dosyaları oluşturuldu
- [ ] API anahtarları eklendi
- [ ] Veritabanı oluşturuldu
- [ ] Admin kullanıcı oluşturuldu
- [ ] Backend çalışıyor
- [ ] Frontend çalışıyor
- [ ] Tarayıcıda test edildi

---

## 🆘 Destek

Sorun yaşıyorsanız:

1. **Dokümantasyonu kontrol edin:**
   - [SETUP.md](SETUP.md)
   - [ARCHITECTURE.md](ARCHITECTURE.md)
   - [API_DOCUMENTATION.md](API_DOCUMENTATION.md)

2. **GitHub Issues:**
   - Benzer bir issue var mı kontrol edin
   - Yoksa yeni issue açın

3. **Logları kontrol edin:**
   - Backend: Terminal çıktısı
   - Frontend: Browser console (F12)

---

**Başarılı kurulum dileriz! 🎉**
