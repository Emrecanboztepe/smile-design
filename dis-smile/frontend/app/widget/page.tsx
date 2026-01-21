'use client'

import { Suspense } from 'react'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Download,
  RotateCcw,
  Zap
} from 'lucide-react'
import toast from 'react-hot-toast'
import { widgetAPI } from '../../lib/api'

interface ProcessingResult {
  id: number
  original_image: string
  processed_image: string
  shade: string
  credits_remaining: number
  processing_time: string
  ai_report: string
}

function WidgetContent() {
  const searchParams = useSearchParams()
  const apiKey = searchParams.get('apiKey')

  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [selectedShade, setSelectedShade] = useState('Natural')
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<ProcessingResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const shades = [
    { value: 'Natural', label: 'Doğal', color: '#F5F5DC' },
    { value: 'A1', label: 'A1 - Açık', color: '#FFFEF7' },
    { value: 'A2', label: 'A2 - Orta', color: '#FFF8E7' },
    { value: 'BL1', label: 'BL1 - Beyaz', color: '#FFFFFF' },
    { value: 'OM1', label: 'OM1 - Premium', color: '#FFF9F0' }
  ]

  useEffect(() => {
    if (!apiKey) {
      setError('API Key gerekli. Lütfen geçerli bir widget URL\'si kullanın.')
    }
  }, [apiKey])

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      toast.error('Lütfen geçerli bir resim dosyası seçin')
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) { // 10MB limit
      toast.error('Dosya boyutu 10MB\'dan küçük olmalıdır')
      return
    }

    setFile(selectedFile)
    setResult(null)
    setError(null)

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string)
    }
    reader.readAsDataURL(selectedFile)
  }

  const processImage = async () => {
    if (!file || !apiKey) return

    setProcessing(true)
    setError(null)

    try {
      console.log('🚀 Widget işlem başlatılıyor...', { file: file.name, shade: selectedShade, apiKey: apiKey.substring(0, 10) + '...' })

      // Widget API kullanarak işlem yap
      const response = await widgetAPI.uploadImage(file, apiKey, selectedShade)

      console.log('📊 Widget API Yanıtı:', response.data) // Debug için

      // KRİTİK DÜZELTME: Her türlü yanıt formatını destekle
      // Backend 'image_base64', 'processed_image', 'url', 'data' dönebilir
      const responseData = response.data.data || response.data

      if (response.data.success && responseData) {
        // Güvenli görsel URL oluşturma
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'

        // Processed image için tüm olasılıkları kontrol et
        let processedImageSrc = null
        if (responseData.image_base64) {
          // Base64 format
          processedImageSrc = responseData.image_base64.startsWith('data:')
            ? responseData.image_base64
            : `data:image/jpeg;base64,${responseData.image_base64}`
        } else if (responseData.processed_image) {
          // URL format
          processedImageSrc = responseData.processed_image.startsWith('http')
            ? responseData.processed_image
            : `${API_BASE_URL}${responseData.processed_image}`
        } else if (responseData.url) {
          // Direct URL
          processedImageSrc = responseData.url
        } else if (responseData.filename) {
          // Filename format
          processedImageSrc = `${API_BASE_URL}/uploads/${responseData.filename}`
        }

        // Original image için de aynı mantık
        let originalImageSrc = null
        if (responseData.original_image) {
          originalImageSrc = responseData.original_image.startsWith('http')
            ? responseData.original_image
            : `${API_BASE_URL}${responseData.original_image}`
        }

        console.log('🖼️ Görsel URL\'leri:', {
          processedImageSrc,
          originalImageSrc,
          rawData: responseData
        })

        if (processedImageSrc) {
          // Result state'ini güncelle
          const resultData = {
            id: responseData.id || Date.now(),
            original_image: originalImageSrc || previewUrl || '',
            processed_image: processedImageSrc,
            shade: responseData.shade || selectedShade,
            credits_remaining: responseData.credits_remaining || responseData.remaining_credits || 0,
            processing_time: responseData.processing_time || '2-3 saniye',
            ai_report: responseData.ai_report || responseData.message || 'Gülüş analizi tamamlandı'
          }

          setResult(resultData)
          toast.success('Gülüş analizi tamamlandı!')
        } else {
          throw new Error("Görsel verisi alınamadı - Backend yanıtında görsel bulunamadı")
        }
      } else {
        throw new Error(response.data.message || 'İşlem başarısız')
      }
    } catch (error: any) {
      console.error("❌ Widget Error:", error);

      // Hatayı ayrıştır
      let errorMessage = "Bir hata oluştu.";

      if (error.response) {
        // Backend'den gelen hata (422, 500 vs)
        const errorData = error.response.data;

        if (errorData?.detail) {
          // Eğer detail bir array ise (Pydantic validation error)
          if (Array.isArray(errorData.detail)) {
            errorMessage = errorData.detail.map((err: any) => err.msg || err).join(', ');
          } else if (typeof errorData.detail === 'object') {
            errorMessage = JSON.stringify(errorData.detail);
          } else {
            errorMessage = errorData.detail;
          }
        } else if (errorData?.message) {
          errorMessage = errorData.message;
        } else {
          errorMessage = `Sunucu hatası (${error.response.status})`;
        }
      } else if (error.message) {
        // Network hatası vs.
        errorMessage = error.message;
      }

      // State'i güncelle (artık object değil string olacak)
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setProcessing(false)
    }
  }

  const resetWidget = () => {
    setFile(null)
    setPreviewUrl(null)
    setResult(null)
    setError(null)
    setSelectedShade('Natural')
  }

  const downloadImage = (imageUrl: string, filename: string) => {
    try {
      console.log('📥 İndirme başlatılıyor:', { imageUrl, filename })

      // URL'nin tam olup olmadığını kontrol et
      let fullUrl = imageUrl
      if (!imageUrl.startsWith('http') && !imageUrl.startsWith('data:')) {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'
        fullUrl = `${API_BASE_URL}${imageUrl}`
      }

      if (imageUrl.startsWith('data:')) {
        // Base64 image için direkt download
        const link = document.createElement('a')
        link.href = imageUrl
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        toast.success('Görsel indirildi!')
      } else {
        // URL image için fetch ve download
        fetch(fullUrl)
          .then(response => response.blob())
          .then(blob => {
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = filename
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
            toast.success('Görsel indirildi!')
          })
          .catch(error => {
            console.error('İndirme hatası:', error)
            toast.error('Görsel indirilemedi')
          })
      }
    } catch (error) {
      console.error('İndirme hatası:', error)
      toast.error('Görsel indirilemedi')
    }
  }

  if (!apiKey) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center p-4">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-8 text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">API Key Gerekli</h2>
          <p className="text-neutral-300">Bu widget'ı kullanmak için geçerli bir API Key gereklidir.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              Gülüş Simülatörü
            </span>
          </h1>
          <p className="text-neutral-300">Fotoğrafınızı yükleyin ve yeni gülüşünüzü görün</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              {/* File Upload Area */}
              <div
                className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${dragActive
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-neutral-600 bg-neutral-800/50 backdrop-blur-sm'
                  } ${file ? 'border-green-500 bg-green-500/10' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />

                {previewUrl ? (
                  <div className="space-y-4">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-w-xs max-h-48 mx-auto rounded-lg shadow-lg"
                    />
                    <div className="flex items-center justify-center space-x-2 text-green-400">
                      <CheckCircle className="h-5 w-5" />
                      <span>Fotoğraf hazır</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="h-16 w-16 text-neutral-400 mx-auto" />
                    <div>
                      <p className="text-lg font-semibold text-white mb-2">
                        Fotoğrafınızı buraya sürükleyin
                      </p>
                      <p className="text-neutral-400">
                        veya <span className="text-amber-500 font-medium">tıklayarak seçin</span>
                      </p>
                      <p className="text-sm text-neutral-500 mt-2">
                        JPG, PNG - Maksimum 10MB
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Shade Selection */}
              {file && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-neutral-800/50 backdrop-blur-sm rounded-2xl p-6"
                >
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Sparkles className="h-5 w-5 mr-2 text-amber-500" />
                    Diş Tonu Seçin
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {shades.map((shade) => (
                      <button
                        key={shade.value}
                        onClick={() => setSelectedShade(shade.value)}
                        className={`p-3 rounded-xl border-2 transition-all duration-200 ${selectedShade === shade.value
                          ? 'border-amber-500 bg-amber-500/20'
                          : 'border-neutral-600 bg-neutral-700/50 hover:border-neutral-500'
                          }`}
                      >
                        <div
                          className="w-8 h-8 rounded-full mx-auto mb-2 border border-neutral-400"
                          style={{ backgroundColor: shade.color }}
                        />
                        <p className="text-sm font-medium text-white">{shade.label}</p>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Process Button */}
              {file && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center"
                >
                  <button
                    onClick={processImage}
                    disabled={processing}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-neutral-600 disabled:to-neutral-700 text-white font-semibold py-4 px-8 rounded-xl transition-all duration-200 flex items-center space-x-2 mx-auto"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                        <span>İşleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="h-5 w-5" />
                        <span>Gülüş Analizi Başlat</span>
                      </>
                    )}
                  </button>
                </motion.div>
              )}

              {/* Error Display */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center"
                >
                  <AlertCircle className="h-6 w-6 text-red-500 mx-auto mb-2" />
                  <p className="text-red-400">{error}</p>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {/* Before/After Comparison */}
              <div className="bg-neutral-800/50 backdrop-blur-sm rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-6 text-center">
                  Sonuçlarınız Hazır! 🎉
                </h3>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="text-center">
                    <h4 className="text-lg font-semibold text-white mb-3">Öncesi</h4>
                    <div className="relative w-full max-w-sm mx-auto">
                      <img
                        src={result.original_image}
                        alt="Original"
                        className="w-full rounded-lg shadow-lg bg-neutral-700"
                        onError={(e) => {
                          console.error("Orijinal resim yükleme hatası:", e);
                          // Fallback olarak preview URL kullan
                          if (previewUrl && e.currentTarget.src !== previewUrl) {
                            e.currentTarget.src = previewUrl;
                          }
                        }}
                        onLoad={() => console.log("✅ Orijinal resim yüklendi")}
                      />
                    </div>
                  </div>

                  <div className="text-center">
                    <h4 className="text-lg font-semibold text-white mb-3">
                      Sonrası ({result.shade})
                    </h4>
                    <div className="relative w-full max-w-sm mx-auto">
                      {result.processed_image ? (
                        <img
                          src={result.processed_image}
                          alt="Processed"
                          className="w-full rounded-lg shadow-lg bg-neutral-700"
                          onError={(e) => {
                            console.error("İşlenmiş resim yükleme hatası:", e);
                            console.error("Hatalı URL:", result.processed_image);
                            toast.error("İşlenmiş görsel yüklenemedi");
                          }}
                          onLoad={() => {
                            console.log("✅ İşlenmiş resim başarıyla yüklendi");
                            console.log("✅ Yüklenen URL:", result.processed_image);
                          }}
                        />
                      ) : (
                        <div className="w-full h-64 bg-neutral-700 rounded-lg flex items-center justify-center">
                          <div className="text-center text-neutral-400">
                            <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                            <p>Görsel yüklenemedi</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 mt-6 justify-center">
                  <button
                    onClick={() => downloadImage(result.processed_image, `smile_${result.shade.toLowerCase()}.jpg`)}
                    className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2"
                  >
                    <Download className="h-5 w-5" />
                    <span>Sonucu İndir</span>
                  </button>

                  <button
                    onClick={resetWidget}
                    className="bg-neutral-700 hover:bg-neutral-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>Yeni Analiz</span>
                  </button>
                </div>

                {/* Credits Info */}
                <div className="text-center mt-4 text-sm text-neutral-400">
                  Kalan kredi: {result.credits_remaining}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Powered by Dentalux */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-8"
        >
          <div className="inline-flex items-center space-x-2 bg-neutral-800/30 backdrop-blur-sm rounded-full px-4 py-2 text-sm text-neutral-400">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Powered by</span>
            <span className="font-semibold text-amber-500">DentalUX</span>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default function WidgetPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-neutral-900 flex items-center justify-center p-4"><div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent"></div></div>}>
      <WidgetContent />
    </Suspense>
  )
}