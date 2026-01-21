# DentalUX Backend Scripts

Bu klasör DentalUX backend'i için yardımcı scriptleri içerir.

## 📥 Model İndirme Scripti

### `download_models.py`

Bu script dlib face landmarks modelini otomatik olarak indirir ve kurar.

**Kullanım:**
```bash
cd backend
python scripts/download_models.py
```

**Ne yapar:**
- `backend/models` klasörünü oluşturur
- `shape_predictor_68_face_landmarks.dat` dosyasının varlığını kontrol eder
- Eğer yoksa http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2 adresinden indirir
- İndirme sırasında progress bar gösterir
- Otomatik olarak .bz2 arşivinden çıkarır
- Geçici dosyaları temizler

**Gereksinimler:**
- requests
- tqdm

Bu kütüphaneler `requirements.txt` dosyasında mevcuttur.

**Örnek Çıktı:**
```
🦷 DentalUX Model İndirme Scripti
==================================================

📥 1. Adım: Model dosyası indiriliyor...
İndirme İlerlemesi: 100%|████████| 68.0M/68.0M [00:30<00:00, 2.27MB/s]
✅ İndirme tamamlandı!

📦 2. Adım: Arşiv çıkartılıyor...
Arşiv Çıkarma: 100%|████████| 204M/204M [00:05<00:00, 40.8MB/s]
✅ Arşiv çıkarma tamamlandı!

🧹 3. Adım: Geçici dosyalar temizleniyor...
✅ Temizlik tamamlandı!

🎉 Model kurulumu başarıyla tamamlandı!
📍 Model konumu: backend/models/shape_predictor_68_face_landmarks.dat
📊 Dosya boyutu: 99.7 MB
```