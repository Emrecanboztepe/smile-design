# 🦷 Dentalux - AI Smile Makeover

**Production-Ready AI-Powered Teeth Whitening Simulation**

Transform smiles with cutting-edge AI technology combining OpenCV, Dlib, and Google Gemini.

---

## ✨ Features

- 🎨 **Advanced Teeth Whitening:** LAB color space manipulation for natural results
- 🤖 **AI Analysis:** Google Gemini 1.5 Flash powered professional dental assessment
- 🖼️ **Before/After Comparison:** Interactive slider for visual comparison
- 🎭 **3 Whitening Shades:** Natural, B1, A1 (Hollywood White)
- ⚡ **Fast Processing:** 5-15 seconds per image
- 📱 **Responsive Design:** Works on desktop and mobile
- 🔒 **Privacy First:** No data storage, all processing is temporary

---

## 🏗️ Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **OpenCV** - Image processing
- **Dlib** - Facial landmark detection
- **Google Gemini AI** - Professional smile analysis
- **Uvicorn** - ASGI server

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **React Compare Slider** - Before/after comparison

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 18+
- Google Gemini API Key

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd smile-makeover
```

2. **Download Dlib Model**
```bash
# Download from: http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2
# Extract and place in: backend/models/shape_predictor_68_face_landmarks.dat
```

3. **Setup Backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
uvicorn main:app --reload
```

4. **Setup Frontend**
```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

5. **Open Browser**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

---

## 📖 Complete Documentation

### 🚀 Setup & Deployment
- **[Setup Guide](SETUP.md)** - Complete installation and setup instructions
- **[GitHub Setup](GITHUB_SETUP.md)** - GitHub backup and new device setup
- **[Google Cloud Setup](GOOGLE_CLOUD_SETUP.md)** - Configure OAuth and Gemini AI
- **[Admin User Setup](ADMIN_USER_SETUP.md)** - Create and manage admin accounts

### 🔧 Technical Documentation
- **[Architecture](ARCHITECTURE.md)** - System architecture and design
- **[API Documentation](API_DOCUMENTATION.md)** - Complete REST API reference
- **[Project Report](PROJECT_REPORT.md)** - Comprehensive project overview
- **[Documentation Index](DOCUMENTATION_INDEX.md)** - All documentation links

### 🤝 Contributing
- **[Contributing Guide](CONTRIBUTING.md)** - How to contribute to the project
- **[Local Development Setup](LOCAL_DEVELOPMENT_SETUP.md)** - Development environment setup

---

## 🎯 How It Works

### 1. Image Upload
User uploads a photo with visible teeth

### 2. Face Detection
Dlib's 68-point facial landmark model detects face and mouth region

### 3. Teeth Whitening
- Convert to LAB color space
- Increase L (Lightness) channel
- Reduce B (Yellow-Blue) channel to remove yellowness
- Apply Gaussian blur for smooth edges
- Convert back to BGR

### 4. AI Analysis
Google Gemini analyzes the smile and provides professional assessment

### 5. Results
- Interactive before/after comparison
- Downloadable images
- AI-generated report

---

## 🎨 Whitening Shades

| Shade | Description | Use Case |
|-------|-------------|----------|
| **Natural** | Subtle whitening (10% brightness) | Daily use, natural look |
| **B1** | Moderate whitening (20% brightness) | Balanced result |
| **A1** | Maximum whitening (40% brightness) | Hollywood white, special occasions |

---

## 📊 API Endpoints

### `GET /`
Health check and API information

### `GET /health`
System status check

### `POST /process`
Process image with teeth whitening

**Request:**
- `image`: Image file (multipart/form-data)
- `shade`: Whitening shade (A1, B1, Natural)

**Response:**
```json
{
  "success": true,
  "processed_image": "data:image/jpeg;base64,...",
  "original_image": "data:image/jpeg;base64,...",
  "ai_report": "Professional analysis...",
  "shade": "A1",
  "message": "Success message"
}
```

---

## 🔧 Configuration

### Backend (.env)
```env
GEMINI_API_KEY=your_api_key_here
DLIB_MODEL_PATH=models/shape_predictor_68_face_landmarks.dat
HOST=0.0.0.0
PORT=8000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🐛 Troubleshooting

### "Model file not found"
Ensure `shape_predictor_68_face_landmarks.dat` is in `backend/models/`

### "No face detected"
- Use clear, well-lit photos
- Ensure face is visible
- Teeth should be visible

### "Backend connection failed"
- Check if backend is running on port 8000
- Verify CORS settings

---

## 📝 License

MIT License - See LICENSE file for details

---

## ⚠️ Disclaimer

This application is for **simulation purposes only**. Results are not medical advice. Consult a licensed dentist for actual dental treatment.

---

## 🤝 Contributing

Contributions are welcome! Please read CONTRIBUTING.md for guidelines.

---

## 📧 Contact

For support or inquiries, please open an issue on GitHub.

---

**Made with ❤️ and AI**
