'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Header from '../../components/Header'
import { 
  Image as ImageIcon, 
  Calendar, 
  Download, 
  Eye, 
  Search,
  Grid,
  List
} from 'lucide-react'
import { galleryAPI } from '../../lib/api'

interface ProcessedImage {
  id: number
  shade: string
  original_path: string
  processed_path: string
  ai_report: string
  created_at: string
}

export default function GalleryPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [images, setImages] = useState<ProcessedImage[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedImage, setSelectedImage] = useState<ProcessedImage | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (session) {
      loadImages()
    }
  }, [session, status, router])

  const loadImages = async () => {
    try {
      setLoading(true)
      const response = await galleryAPI.getImages()
      setImages(response.data.images || [])
    } catch (error: any) {
      console.error('Images load error:', error)
      alert(`Galeri yüklenirken hata oluştu: ${error.response?.data?.detail || error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleImageClick = (image: ProcessedImage) => {
    setSelectedImage(image)
    setShowModal(true)
  }

  const handleDownload = (imagePath: string, filename: string) => {
    const link = document.createElement('a')
    link.href = imagePath
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const filteredImages = images.filter(image =>
    image.shade.toLowerCase().includes(searchTerm.toLowerCase()) ||
    new Date(image.created_at).toLocaleDateString('tr-TR').toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-neutral-950">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="premium-card p-8 text-center">
            <div className="premium-spinner mx-auto mb-4"></div>
            <p className="text-neutral-300">Galeri yükleniyor...</p>
          </div>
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
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">
              <span className="premium-gradient-text">Galeri</span>
            </h1>
            <p className="text-neutral-300 text-lg">
              İşlenmiş gülüş analizlerinizi görüntüleyin
            </p>
          </div>

          <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/5 shadow-2xl rounded-lg p-6 mb-8">
            <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Ton veya tarih ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="premium-input pl-10 w-full"
                />
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'grid' 
                      ? 'bg-gold-500/20 text-gold-500' 
                      : 'text-neutral-400 hover:text-gold-500'
                  }`}
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'list' 
                      ? 'bg-gold-500/20 text-gold-500' 
                      : 'text-neutral-400 hover:text-gold-500'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            {filteredImages.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredImages.map((image) => (
                  <div
                    key={image.id}
                    className="bg-neutral-900/60 backdrop-blur-xl border border-white/5 shadow-2xl rounded-lg p-4 group hover:scale-105 transition-transform duration-300 cursor-pointer shadow-[0_0_20px_-5px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_-5px_rgba(245,158,11,0.4)]"
                    onClick={() => handleImageClick(image)}
                  >
                    <div className="aspect-square bg-neutral-800 rounded-lg mb-4 flex items-center justify-center overflow-hidden">
                      <img
                        src={image.processed_path}
                        alt={`Gülüş analizi - ${image.shade}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-image.svg'
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="premium-badge-warning">
                          {image.shade}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownload(image.processed_path, `smile-${image.shade}-${image.id}.jpg`)
                          }}
                          className="p-1 text-neutral-400 hover:text-gold-500 transition-colors"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-neutral-400 text-sm flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(image.created_at).toLocaleDateString('tr-TR')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="premium-card p-16 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/10 via-transparent to-amber-900/10 animate-pulse"></div>
                
                <div className="relative z-10">
                  <div className="relative inline-block mb-8">
                    <ImageIcon className="h-24 w-24 text-neutral-600 mx-auto animate-float" />
                    <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full flex items-center justify-center animate-pulse">
                      <span className="text-black text-sm font-bold">✨</span>
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-bold text-white mb-3 premium-gradient-text">
                    Henüz Gülüş Analizi Yok
                  </h3>
                  <p className="text-neutral-400 mb-8 max-w-md mx-auto leading-relaxed">
                    İlk yapay zeka destekli gülüş analizinizi yapmak için bir fotoğraf yükleyin. 
                    Sonuçlarınız burada görünecek.
                  </p>
                  
                  <button
                    onClick={() => router.push('/upload')}
                    className="premium-btn-primary text-lg px-8 py-4 shadow-[0_0_40px_-10px_rgba(245,158,11,0.6)] hover:shadow-[0_0_60px_-10px_rgba(245,158,11,0.8)] transform hover:scale-105 transition-all duration-300"
                  >
                    <ImageIcon className="h-5 w-5 mr-2" />
                    🚀 İlk Analizini Başlat
                  </button>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12 text-sm">
                    <div className="flex items-center justify-center space-x-2 text-neutral-500">
                      <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
                      <span>AI Destekli Analiz</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2 text-neutral-500">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                      <span>Anında Sonuç</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2 text-neutral-500">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <span>HD Kalite</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && selectedImage && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="premium-card p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">
                Gülüş Analizi - {selectedImage.shade}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-medium text-neutral-300 mb-2">Orijinal</h4>
                <div className="aspect-square bg-neutral-800 rounded-lg overflow-hidden">
                  <img
                    src={selectedImage.original_path}
                    alt="Orijinal fotoğraf"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-image.jpg'
                    }}
                  />
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-neutral-300 mb-2">İşlenmiş</h4>
                <div className="aspect-square bg-neutral-800 rounded-lg overflow-hidden">
                  <img
                    src={selectedImage.processed_path}
                    alt="İşlenmiş fotoğraf"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-image.jpg'
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-medium text-neutral-300 mb-2">AI Analiz Raporu</h4>
              <div className="premium-card p-4 bg-neutral-800/50">
                <pre className="text-neutral-300 text-sm whitespace-pre-wrap">
                  {selectedImage.ai_report}
                </pre>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-4 mt-6">
              <button
                onClick={() => handleDownload(selectedImage.original_path, `original-${selectedImage.id}.jpg`)}
                className="premium-btn-secondary"
              >
                <Download className="h-4 w-4 mr-2" />
                Orijinali İndir
              </button>
              <button
                onClick={() => handleDownload(selectedImage.processed_path, `processed-${selectedImage.id}.jpg`)}
                className="premium-btn-primary"
              >
                <Download className="h-4 w-4 mr-2" />
                İşlenmişi İndir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}