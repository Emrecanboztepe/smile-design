'use client'

import { useSession, signOut } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { useState, useEffect } from 'react'
import { userAPI } from '@/lib/api'

export default function Settings() {
  const { data: session, status } = useSession()
  const [notifications, setNotifications] = useState(true)
  const [emailUpdates, setEmailUpdates] = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Profil verilerini yükle
  useEffect(() => {
    const loadProfile = async () => {
      if (session?.accessToken) {
        try {
          const response = await userAPI.getProfile()
          setUserProfile(response.data)
        } catch (error) {
          console.error('Profile loading error:', error)
        }
      }
    }
    
    loadProfile()
  }, [session])

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    )
  }

  if (!session) {
    redirect('/auth/signin')
  }

  const handleDeleteAccount = async () => {
    if (!confirm('⚠️ Bu işlem geri alınamaz! Hesabınızı ve tüm verilerinizi kalıcı olarak silmek istediğinizden emin misiniz?')) {
      return
    }

    setIsDeleting(true)
    try {
      await fetch('/api/v1/users/me', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json'
        }
      })
      
      // Başarılı silme sonrası çıkış yap ve ana sayfaya yönlendir
      await signOut({ redirect: false })
      window.location.href = '/'
    } catch (error) {
      console.error('Account deletion error:', error)
      alert('Hesap silme işlemi başarısız oldu. Lütfen tekrar deneyin.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/5 shadow-2xl rounded-lg p-6">
        <h1 className="text-2xl font-bold text-white mb-6 premium-gradient-text">⚙️ Settings</h1>

        <div className="space-y-8">
          {/* Profile Info */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">👤 Profile Information</h2>
            <div className="space-y-4">
              <div className="bg-neutral-800/50 backdrop-blur-xl border border-white/10 rounded-lg p-4">
                <label className="text-sm font-medium text-gray-200 mb-2 block">Email Address</label>
                <div className="flex items-center space-x-3">
                  <input
                    type="email"
                    value={userProfile?.email || session?.user?.email || ''}
                    readOnly
                    disabled
                    className="flex-1 bg-neutral-700/30 border border-neutral-600/50 text-gray-400 rounded-lg px-4 py-2 cursor-not-allowed opacity-60"
                  />
                  <div className="text-amber-500 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                    🔒
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2 flex items-center">
                  <span className="w-1 h-1 bg-amber-500 rounded-full mr-2"></span>
                  Email adresi güvenlik nedeniyle değiştirilemez
                </p>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">🎨 Appearance</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-200">Dark Mode</label>
                  <p className="text-xs text-gray-400">Use dark theme (currently enabled)</p>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={darkMode}
                    onChange={(e) => setDarkMode(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-11 h-6 rounded-full transition-colors ${
                    darkMode ? 'bg-amber-500 shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)]' : 'bg-gray-600'
                  }`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                      darkMode ? 'translate-x-5' : 'translate-x-0'
                    } mt-0.5 ml-0.5`}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">🔔 Notifications</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-200">Push Notifications</label>
                  <p className="text-xs text-gray-400">Receive notifications about your image processing</p>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={notifications}
                    onChange={(e) => setNotifications(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-11 h-6 rounded-full transition-colors ${
                    notifications ? 'bg-amber-500 shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)]' : 'bg-gray-600'
                  }`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                      notifications ? 'translate-x-5' : 'translate-x-0'
                    } mt-0.5 ml-0.5`}></div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-200">Email Updates</label>
                  <p className="text-xs text-gray-400">Receive email updates about new features</p>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={emailUpdates}
                    onChange={(e) => setEmailUpdates(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-11 h-6 rounded-full transition-colors ${
                    emailUpdates ? 'bg-amber-500 shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)]' : 'bg-gray-600'
                  }`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                      emailUpdates ? 'translate-x-5' : 'translate-x-0'
                    } mt-0.5 ml-0.5`}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Account */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">🔐 Account Security</h2>
            <div className="space-y-4">
              <div className="bg-neutral-800/50 backdrop-blur-xl border border-white/10 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-200 mb-2">Change Password</h3>
                <p className="text-xs text-gray-400 mb-3">Update your password to keep your account secure</p>
                <button className="bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black px-4 py-2 rounded-lg font-bold transition-all text-sm shadow-[0_0_20px_-5px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_-5px_rgba(245,158,11,0.5)]">
                  Change Password
                </button>
              </div>
            </div>
          </div>

          {/* 🚨 DANGER ZONE */}
          <div className="border-t border-red-500/20 pt-8">
            <div className="bg-red-900/10 backdrop-blur-xl border border-red-500/30 rounded-lg p-6">
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center mr-3">
                  <span className="text-red-400 text-lg">⚠️</span>
                </div>
                <h3 className="text-lg font-semibold text-red-200">Danger Zone</h3>
              </div>
              
              <p className="text-red-300/80 text-sm mb-6 leading-relaxed">
                Bu işlem geri alınamaz. Hesabınızı sildiğinizde, tüm verileriniz, işlenmiş fotoğraflarınız ve kredi bakiyeniz kalıcı olarak silinecektir.
              </p>
              
              <button 
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="bg-red-800/80 hover:bg-red-700 text-red-200 px-6 py-3 rounded-lg font-semibold transition-all text-sm shadow-[0_0_20px_-5px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_-5px_rgba(239,68,68,0.6)] disabled:opacity-50 disabled:cursor-not-allowed border border-red-600/30 hover:border-red-500/50"
              >
                {isDeleting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-red-200 inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Hesap Siliniyor...
                  </>
                ) : (
                  <>
                    🗑️ Hesabı Kalıcı Olarak Sil
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Save Button */}
          <div className="pt-6 border-t border-neutral-700/50">
            <button className="bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black px-6 py-3 rounded-lg font-bold transition-all shadow-[0_0_30px_-5px_rgba(245,158,11,0.5)] hover:shadow-[0_0_50px_-10px_rgba(245,158,11,0.8)]">
              💾 Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}