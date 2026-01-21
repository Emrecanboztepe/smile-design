'use client'

import { useSession } from 'next-auth/react'
import { useState, useRef, useEffect } from 'react'
import DentalShadeSelector from './DentalShadeSelector'

interface UploadButtonProps {
  onUploadSuccess: () => void
}

export default function UploadButton({ onUploadSuccess }: UploadButtonProps) {
  const { data: session } = useSession()
  const [isUploading, setIsUploading] = useState(false)
  const [selectedShade, setSelectedShade] = useState('Natural')
  const [error, setError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Session kontrolü - eğer yoksa login'e yönlendir
  useEffect(() => {
    if (!session) {
      window.location.href = '/auth/signin'
    }
  }, [session])

  const handleFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB')
      return
    }

    setIsUploading(true)
    setError(null)
    setUploadProgress(0)

    // Progress simulation for premium UX
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + Math.random() * 15
      })
    }, 200)

    try {
      if (!session?.accessToken) {
        console.log("❌ [DEBUG] Session veya AccessToken yok!");
        console.log("🔍 [DEBUG] Session durumu:", session);
        alert("Oturum süreniz dolmuş veya token alınamamış. Lütfen tekrar giriş yapın.");
        return;
      }

      console.log("🚀 API İsteği Hazırlanıyor...");
      console.log("🔑 Header Token:", session?.accessToken ? "MEVCUT" : "YOK/UNDEFINED");
      console.log("📦 Body (FormData) - Shade:", selectedShade);
      console.log("📦 Body (FormData) - File:", file.name, file.size, "bytes");

      const formData = new FormData()
      formData.append('file', file)
      // Backend'in beklediği format: 'Natural' (büyük harf başlangıç)
      formData.append('shade', selectedShade)
      formData.append('style', 'natural') // Backend compatibility - lowercase

      console.log("📤 [DEBUG] İstek gönderiliyor...");

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/smile/generate-smile`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
          // Content-Type'ı FormData için otomatik ayarlanır, manuel eklemeyin
        },
        body: formData,
      })

      console.log("📥 [DEBUG] Response alındı:", response.status, response.statusText);

      // Complete progress
      clearInterval(progressInterval)
      setUploadProgress(100)

      if (!response.ok) {
        console.log("❌ [DEBUG] Response başarısız:", response.status);
        
        if (response.status === 401) {
          console.log("❌ [DEBUG] 401 Unauthorized - Token geçersiz veya süresi dolmuş");
          throw new Error('Session expired. Please sign in again.')
        }
        if (response.status === 403) {
          console.log("❌ [DEBUG] 403 Forbidden - Erişim reddedildi");
          throw new Error('Access denied. Please check your authentication.')
        }
        
        const errorData = await response.json().catch(() => ({}))
        console.log("❌ [DEBUG] Error response data:", errorData);
        throw new Error(errorData.detail || `Upload failed: ${response.status}`)
      }

      const result = await response.json()
      
      // Show success message
      alert(`✨ Success! ${result.message || 'Image processed successfully!'}`)
      
      // Refresh gallery
      onUploadSuccess()
      
      // Reset form
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
      clearInterval(progressInterval)
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  return (
    <>
      {/* 🌌 2026 Holographic Processing Modal */}
      {isUploading && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center">
          <div className="bg-neutral-900/90 backdrop-blur-xl border border-white/10 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl relative overflow-hidden">
            
            {/* Aurora Background Effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-transparent to-amber-900/20 animate-pulse"></div>
            
            <div className="relative z-10 text-center">
              <div className="relative mb-8">
                {/* Image Preview Container */}
                <div className="w-40 h-40 mx-auto bg-neutral-800/50 rounded-xl overflow-hidden relative border border-white/10">
                  
                  {/* 🔥 LAZER TARAYICI ANİMASYONU */}
                  <div 
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(90deg, 
                        transparent 0%, 
                        transparent 45%, 
                        rgba(245, 158, 11, 0.8) 50%, 
                        rgba(255, 215, 0, 0.9) 52%, 
                        rgba(245, 158, 11, 0.8) 54%, 
                        transparent 55%, 
                        transparent 100%
                      )`,
                      animation: 'laserScan 2.5s ease-in-out infinite',
                      transform: `translateY(${(uploadProgress / 100) * 160 - 20}px)`,
                      height: '4px',
                      boxShadow: '0 0 20px rgba(245, 158, 11, 0.8), 0 0 40px rgba(245, 158, 11, 0.4)'
                    }}
                  />
                  
                  {/* Placeholder Image */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-16 h-16 text-amber-500/60" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                    </svg>
                  </div>
                  
                  {/* Scanning Grid Overlay */}
                  <div className="absolute inset-0 opacity-30">
                    <div className="grid grid-cols-8 grid-rows-8 h-full w-full">
                      {Array.from({ length: 64 }).map((_, i) => (
                        <div 
                          key={i} 
                          className="border border-amber-500/20 animate-pulse" 
                          style={{ animationDelay: `${i * 0.05}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* AI Status Text */}
              <h3 className="text-xl font-bold text-white mb-3 animate-pulse">
                🤖 <span className="premium-gradient-text">Yapay Zeka Gülüşünüzü Analiz Ediyor</span>
              </h3>
              
              {/* Progress Bar */}
              <div className="w-full bg-neutral-700/50 rounded-full h-3 mb-4 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 h-3 rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(245,158,11,0.6)]"
                  style={{ 
                    width: `${uploadProgress}%`,
                    animation: 'shimmer 2s infinite'
                  }}
                />
              </div>
              
              {/* Progress Percentage */}
              <p className="text-amber-400 font-bold text-lg mb-2">
                {Math.round(uploadProgress)}% Tamamlandı
              </p>
              
              {/* Status Messages */}
              <div className="text-gray-400 text-sm space-y-1">
                {uploadProgress < 30 && <p className="animate-pulse">📸 Fotoğraf analiz ediliyor...</p>}
                {uploadProgress >= 30 && uploadProgress < 60 && <p className="animate-pulse">🦷 Diş yapısı tespit ediliyor...</p>}
                {uploadProgress >= 60 && uploadProgress < 90 && <p className="animate-pulse">✨ Gülüş iyileştirmesi uygulanıyor...</p>}
                {uploadProgress >= 90 && <p className="animate-pulse">🎯 Son dokunuşlar yapılıyor...</p>}
              </div>
              
              {/* Tech Info */}
              <div className="mt-6 text-xs text-neutral-500 space-y-1">
                <p>🔬 AI Model: SDXL Turbo + MediaPipe</p>
                <p>⚡ İşlem Süresi: ~15-30 saniye</p>
                <p>🎨 Ton: {selectedShade}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/5 shadow-2xl rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          📸 Upload New Photo
          <span className="ml-2 text-amber-500">✨</span>
        </h3>
        
        {error && (
          <div className="mb-4 p-3 bg-red-900/50 backdrop-blur-xl border border-red-500/30 rounded-md">
            <p className="text-sm text-red-200">❌ {error}</p>
          </div>
        )}

        <div className="space-y-4">
          {/* Premium Shade Selector */}
          <DentalShadeSelector
            selectedShade={selectedShade}
            onShadeChange={setSelectedShade}
            disabled={isUploading}
          />

          {/* File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={isUploading}
          />

          {/* Upload Button */}
          <button
            onClick={handleFileSelect}
            disabled={isUploading}
            className={`w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-bold rounded-md ${
              isUploading
                ? 'bg-gray-600 cursor-not-allowed text-gray-300'
                : 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 shadow-[0_0_30px_-5px_rgba(245,158,11,0.5)] hover:shadow-[0_0_50px_-10px_rgba(245,158,11,0.8)]'
            } transition-all`}
          >
            {isUploading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing with AI...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                🚀 Upload & Process Photo
              </>
            )}
          </button>

          <p className="text-xs text-gray-400 text-center">
            ✨ Supported formats: JPG, PNG, WebP • Max size: 10MB
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes laserScan {
          0% { 
            transform: translateY(-20px); 
            opacity: 0; 
          }
          10% { 
            opacity: 1; 
          }
          90% { 
            opacity: 1; 
          }
          100% { 
            transform: translateY(180px); 
            opacity: 0; 
          }
        }
        
        @keyframes shimmer {
          0% { 
            background-position: -200px 0; 
          }
          100% { 
            background-position: calc(200px + 100%) 0; 
          }
        }
      `}</style>
    </>
  )
}