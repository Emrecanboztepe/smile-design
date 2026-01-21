'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Header from '../../components/Header'
import {
  Upload as UploadIcon,
  Image as ImageIcon,
  Sparkles,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Camera,
  Palette
} from 'lucide-react'
import { smileAPI, creditsAPI } from '../../lib/api'
import { useCreditStore } from '../../store/useCreditStore'
import toast from 'react-hot-toast'

interface UploadResult {
  success: boolean
  processed_image: string
  original_image: string
  shade: string
  remaining_credits: number
  message: string
}

export default function UploadPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedShade, setSelectedShade] = useState('Natural')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  // Zustand store'dan kredi yönetimi
  const { credits, setCredits, decrement, increment } = useCreditStore()

  // Sayfa yüklendiğinde kredi bilgisini çek
  useEffect(() => {
    // Session'dan gelen krediyi kullan (Backup)
    if (session?.user?.credits !== undefined) {
      setCredits(session.user.credits as number)
    }

    if (session?.user) {
      fetchUserCredits()
    }
  }, [session])

  const fetchUserCredits = async () => {
    try {
      console.log('💰 [Upload] Fetching user credits...')
      const response = await creditsAPI.getBalance()
      console.log('💰 [Upload] Credits response:', response.data)
      setCredits(response.data.credits)
    } catch (error) {
      console.error('❌ [Upload] Failed to fetch credits:', error)
      // Hata durumunda 0 SET ETME, session verisine güven.
    }
  }

  // Dental shade options
  const shadeOptions = [
    { value: 'Natural', label: 'Natural', color: '#F5F5DC' },
    { value: 'A1', label: 'A1 - Light', color: '#F8F6F0' },
    { value: 'A2', label: 'A2 - Medium Light', color: '#F5F2E8' },
    { value: 'A3', label: 'A3 - Medium', color: '#F0EBD8' },
    { value: 'B1', label: 'B1 - Light Yellow', color: '#F6F4E6' },
    { value: 'B2', label: 'B2 - Medium Yellow', color: '#F3F0D8' },
    { value: 'C1', label: 'C1 - Light Gray', color: '#F4F4F0' },
    { value: 'C2', label: 'C2 - Medium Gray', color: '#F0F0E8' },
    { value: 'OM1', label: 'OM1 - Ultra White', color: '#FFFFFF' },
    { value: 'OM2', label: 'OM2 - Bright White', color: '#FEFEFE' }
  ]

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }
  }, [session, status, router])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileSelect = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Lütfen bir resim dosyası seçin')
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Dosya boyutu 10MB\'dan küçük olmalıdır')
      return
    }

    setSelectedFile(file)

    // Create preview URL
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    const newPreviewUrl = URL.createObjectURL(file)
    setPreviewUrl(newPreviewUrl)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Lütfen bir dosya seçin')
      return
    }

    // Debug: Kredi durumunu logla
    console.log('🔍 [DEBUG] Kredi kontrolü:', { credits, type: typeof credits })

    // 1. Kredi kontrolü
    if (credits < 1) {
      console.log('❌ [DEBUG] Yetersiz kredi tespit edildi:', credits)

      // Basit alert ile test et
      alert('Yetersiz Bakiye! Kredi yükleyin.')

      // Kredi yükleme sayfasına yönlendir
      router.push('/credits')

      return
    }

    console.log('✅ [DEBUG] Kredi yeterli, işlem başlatılıyor')

    setIsUploading(true)

    // 2. Optimistic UI - Krediyi anında düş
    decrement()
    console.log('📉 [DEBUG] Kredi düşürüldü (optimistic)')

    try {
      console.log('🚀 Starting upload...', { file: selectedFile.name, shade: selectedShade })

      const response = await smileAPI.processImage(selectedFile, selectedShade)
      console.log('✅ Upload successful:', response.data)

      // 3. Backend'den dönen güncel kredi ile doğrula
      if (response.data.remaining_credits !== undefined) {
        setCredits(response.data.remaining_credits)
      }

      setUploadResult(response.data)
      toast.success('Fotoğraf başarıyla işlendi!')

    } catch (error: any) {
      console.error('❌ Upload error:', error)
      console.error('Error response:', error.response?.data)

      // 4. Hata durumunda krediyi iade et
      increment()

      const errorMessage = error.response?.data?.detail || error.message || 'Yükleme başarısız'
      toast.error(`Hata: ${errorMessage}\nKrediniz iade edildi.`)
    } finally {
      setIsUploading(false)
    }
  }

  const resetUpload = () => {
    setSelectedFile(null)
    setUploadResult(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="premium-card p-8 text-center">
          <div className="premium-spinner mx-auto mb-4"></div>
          <p className="text-neutral-300">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-neutral-950">
      <Header />
      <div className="py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8"
          >
            <div className="flex items-center mb-4">
              <button
                onClick={() => router.back()}
                className="premium-btn-ghost mr-4"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-4xl font-bold mb-2">
                  <span className="premium-gradient-text">Fotoğraf Yükle</span>
                </h1>
                <p className="text-neutral-300 text-lg">
                  Gülüş analizinizi başlatmak için fotoğrafınızı yükleyin
                </p>
              </div>
            </div>
          </motion.div>

          {!uploadResult ? (
            <div className="grid md:grid-cols-2 gap-8">
              {/* Upload Section */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="premium-card p-6"
              >
                <h2 className="text-xl font-bold text-white mb-6 flex items-center">
                  <Camera className="h-5 w-5 mr-2 text-gold-500" />
                  Fotoğraf Seçin
                </h2>

                {/* Drag & Drop Area */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${dragActive
                      ? 'border-gold-500 bg-gold-500/10'
                      : selectedFile
                        ? 'border-green-500 bg-green-500/10'
                        : 'border-neutral-600 hover:border-neutral-500'
                    }`}
                >
                  {selectedFile ? (
                    <div className="space-y-4">
                      {previewUrl && (
                        <div className="w-32 h-32 mx-auto rounded-lg overflow-hidden">
                          <img
                            src={previewUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                        <p className="text-white font-medium">{selectedFile.name}</p>
                        <p className="text-neutral-400 text-sm">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        onClick={resetUpload}
                        className="premium-btn-secondary text-sm"
                      >
                        Farklı Dosya Seç
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <UploadIcon className="h-12 w-12 text-neutral-400 mx-auto" />
                      <div>
                        <p className="text-white font-medium mb-2">
                          Fotoğrafınızı buraya sürükleyin
                        </p>
                        <p className="text-neutral-400 text-sm mb-4">
                          veya dosya seçmek için tıklayın
                        </p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileInputChange}
                          className="hidden"
                          id="file-input"
                        />
                        <label
                          htmlFor="file-input"
                          className="premium-btn-secondary cursor-pointer inline-block"
                        >
                          Dosya Seç
                        </label>
                      </div>
                      <p className="text-xs text-neutral-500">
                        Desteklenen formatlar: JPG, PNG, WebP • Maksimum: 10MB
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Shade Selection */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="premium-card p-6"
              >
                <h2 className="text-xl font-bold text-white mb-6 flex items-center">
                  <Palette className="h-5 w-5 mr-2 text-gold-500" />
                  Diş Tonu Seçin
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {shadeOptions.map((shade) => (
                    <button
                      key={shade.value}
                      onClick={() => setSelectedShade(shade.value)}
                      className={`p-3 rounded-xl border-2 transition-all duration-300 text-left ${selectedShade === shade.value
                          ? 'border-gold-500 bg-gold-500/10'
                          : 'border-neutral-700 hover:border-neutral-600'
                        }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-6 h-6 rounded-full border border-neutral-600"
                          style={{ backgroundColor: shade.color }}
                        />
                        <div>
                          <p className="text-white text-sm font-medium">
                            {shade.label}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-6 p-4 bg-neutral-800/50 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <Sparkles className="h-5 w-5 text-gold-500 mt-0.5" />
                    <div>
                      <p className="text-white text-sm font-medium mb-1">
                        AI Gülüş Analizi
                      </p>
                      <p className="text-neutral-400 text-xs">
                        Seçtiğiniz ton ile en uygun gülüş tasarımını oluşturacağız
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          ) : (
            /* Upload Result */
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="premium-card p-8 text-center"
            >
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-6" />
              <h2 className="text-2xl font-bold text-white mb-4">
                Analiz Tamamlandı!
              </h2>
              <p className="text-neutral-300 mb-8">
                {uploadResult.message}
              </p>

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div>
                  <h3 className="text-sm font-medium text-neutral-300 mb-2">Orijinal</h3>
                  <div className="aspect-square bg-neutral-800 rounded-lg overflow-hidden">
                    <img
                      src={uploadResult.original_image}
                      alt="Orijinal"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-neutral-300 mb-2">İşlenmiş</h3>
                  <div className="aspect-square bg-neutral-800 rounded-lg overflow-hidden">
                    <img
                      src={uploadResult.processed_image}
                      alt="İşlenmiş"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => router.push('/gallery')}
                  className="premium-btn-primary"
                >
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Galeriye Git
                </button>
                <button
                  onClick={resetUpload}
                  className="premium-btn-secondary"
                >
                  Yeni Fotoğraf Yükle
                </button>
              </div>
            </motion.div>
          )}

          {/* Upload Button */}
          {selectedFile && !uploadResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 text-center"
            >
              <button
                onClick={handleUpload}
                disabled={isUploading}
                className={`premium-btn-primary px-8 py-4 text-lg ${isUploading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
              >
                {isUploading ? (
                  <>
                    <div className="premium-spinner mr-3"></div>
                    AI ile İşleniyor...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-2" />
                    Gülüş Analizini Başlat
                  </>
                )}
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}