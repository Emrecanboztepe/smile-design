'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  User, 
  Mail, 
  Phone, 
  Building, 
  Shield, 
  Camera,
  Save,
  Eye,
  EyeOff,
  History,
  Star,
  Calendar,
  Edit3
} from 'lucide-react'
import { userAPI } from '../../lib/api'
import { formatDate } from '../../lib/utils'
import toast from 'react-hot-toast'

interface UserProfile {
  id: number
  email: string
  full_name: string
  phone?: string
  account_type: string
  company_name?: string
  tax_number?: string
  avatar_url?: string
  credits: number
  is_premium: boolean
  created_at: string
}

interface UserHistory {
  id: number
  shade: string
  created_at: string
  original_path: string
  processed_path: string
}

export default function ProfilePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('personal')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [history, setHistory] = useState<UserHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)

  // Form states
  const [personalForm, setPersonalForm] = useState({
    full_name: '',
    phone: '',
    account_type: 'individual',
    company_name: '',
    tax_number: ''
  })

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (session) {
      loadProfileData()
    }
  }, [session, status, router])

  const loadProfileData = async () => {
    try {
      setLoading(true)
      const [profileResponse, historyResponse] = await Promise.all([
        userAPI.getProfile(),
        userAPI.getHistory()
      ])
      
      const profileData = profileResponse.data
      setProfile(profileData)
      setPersonalForm({
        full_name: profileData.full_name || '',
        phone: profileData.phone || '',
        account_type: profileData.account_type || 'individual',
        company_name: profileData.company_name || '',
        tax_number: profileData.tax_number || ''
      })
      
      setHistory(historyResponse.data.history || [])
    } catch (error) {
      console.error('Profile load error:', error)
      toast.error('Profil bilgileri yüklenirken hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  const handlePersonalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      await userAPI.updateProfile(personalForm)
      toast.success('Profil bilgileri güncellendi')
      loadProfileData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Güncelleme başarısız')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('Yeni şifreler eşleşmiyor')
      return
    }

    if (passwordForm.new_password.length < 6) {
      toast.error('Yeni şifre en az 6 karakter olmalı')
      return
    }

    try {
      setSaving(true)
      await userAPI.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password
      })
      toast.success('Şifre başarıyla değiştirildi')
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: ''
      })
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Şifre değiştirme başarısız')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Dosya boyutu 5MB\'dan küçük olmalı')
      return
    }

    try {
      setSaving(true)
      await userAPI.uploadAvatar(file)
      toast.success('Profil fotoğrafı güncellendi')
      loadProfileData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Fotoğraf yükleme başarısız')
    } finally {
      setSaving(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="luxury-card p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-neutral-300">Profil yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    return null
  }

  const tabs = [
    { id: 'personal', label: 'Kişisel Bilgiler', icon: User },
    { id: 'security', label: 'Güvenlik', icon: Shield },
    { id: 'history', label: 'Geçmiş', icon: History }
  ]

  return (
    <div className="min-h-screen bg-neutral-950 py-8">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">
            <span className="luxury-gradient-text">Profil Ayarları</span>
          </h1>
          <p className="text-neutral-300 text-lg">
            Hesap bilgilerinizi yönetin ve güvenlik ayarlarınızı düzenleyin
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="luxury-card p-6 text-center">
              <div className="relative inline-block mb-4">
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-amber-500 to-yellow-600 flex items-center justify-center mx-auto">
                  {profile.avatar_url ? (
                    <img 
                      src={profile.avatar_url} 
                      alt="Avatar" 
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-12 w-12 text-neutral-950" />
                  )}
                </div>
                <label className="absolute bottom-0 right-0 p-2 bg-neutral-800 rounded-full cursor-pointer hover:bg-neutral-700 transition-colors">
                  <Camera className="h-4 w-4 text-amber-500" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
              
              <h3 className="text-xl font-bold text-white mb-1">{profile.full_name}</h3>
              <p className="text-neutral-400 text-sm mb-4">{profile.email}</p>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-400">Kredi:</span>
                  <span className="text-amber-500 font-semibold">{profile.credits}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-400">Durum:</span>
                  {profile.is_premium ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-amber-500/20 text-amber-500">
                      <Star className="h-3 w-3 mr-1" />
                      Premium
                    </span>
                  ) : (
                    <span className="text-neutral-500">Standart</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-400">Üyelik:</span>
                  <span className="text-neutral-300">{formatDate(profile.created_at).split(' ')[0]}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-3"
          >
            {/* Tabs */}
            <div className="flex space-x-1 mb-6 bg-neutral-900/50 p-1 rounded-lg">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-all duration-300 flex-1 justify-center ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-neutral-950'
                      : 'text-neutral-400 hover:text-amber-500 hover:bg-neutral-800/50'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="luxury-card p-6">
              {activeTab === 'personal' && (
                <form onSubmit={handlePersonalSubmit} className="space-y-6">
                  <div className="flex items-center space-x-2 mb-6">
                    <User className="h-5 w-5 text-amber-500" />
                    <h2 className="text-xl font-bold text-white">Kişisel Bilgiler</h2>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-2">
                        Ad Soyad *
                      </label>
                      <input
                        type="text"
                        value={personalForm.full_name}
                        onChange={(e) => setPersonalForm({...personalForm, full_name: e.target.value})}
                        className="luxury-input w-full"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-2">
                        Telefon
                      </label>
                      <input
                        type="tel"
                        value={personalForm.phone}
                        onChange={(e) => setPersonalForm({...personalForm, phone: e.target.value})}
                        className="luxury-input w-full"
                        placeholder="+90 5XX XXX XX XX"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-2">
                      Hesap Türü
                    </label>
                    <select
                      value={personalForm.account_type}
                      onChange={(e) => setPersonalForm({...personalForm, account_type: e.target.value})}
                      className="luxury-input w-full"
                    >
                      <option value="individual">Bireysel</option>
                      <option value="corporate">Kurumsal</option>
                    </select>
                  </div>

                  {personalForm.account_type === 'corporate' && (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                          Şirket Adı
                        </label>
                        <input
                          type="text"
                          value={personalForm.company_name}
                          onChange={(e) => setPersonalForm({...personalForm, company_name: e.target.value})}
                          className="luxury-input w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                          Vergi Numarası
                        </label>
                        <input
                          type="text"
                          value={personalForm.tax_number}
                          onChange={(e) => setPersonalForm({...personalForm, tax_number: e.target.value})}
                          className="luxury-input w-full"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="luxury-button flex items-center space-x-2"
                    >
                      <Save className="h-4 w-4" />
                      <span>{saving ? 'Kaydediliyor...' : 'Kaydet'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'security' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-6">
                  <div className="flex items-center space-x-2 mb-6">
                    <Shield className="h-5 w-5 text-amber-500" />
                    <h2 className="text-xl font-bold text-white">Güvenlik Ayarları</h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-2">
                        Mevcut Şifre *
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={passwordForm.current_password}
                          onChange={(e) => setPasswordForm({...passwordForm, current_password: e.target.value})}
                          className="luxury-input w-full pr-12"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-amber-500"
                        >
                          {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-2">
                        Yeni Şifre *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={passwordForm.new_password}
                          onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                          className="luxury-input w-full pr-12"
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-amber-500"
                        >
                          {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-neutral-400 mt-1">En az 6 karakter olmalı</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-2">
                        Yeni Şifre Tekrar *
                      </label>
                      <input
                        type="password"
                        value={passwordForm.confirm_password}
                        onChange={(e) => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                        className="luxury-input w-full"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="luxury-button flex items-center space-x-2"
                    >
                      <Shield className="h-4 w-4" />
                      <span>{saving ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'history' && (
                <div className="space-y-6">
                  <div className="flex items-center space-x-2 mb-6">
                    <History className="h-5 w-5 text-amber-500" />
                    <h2 className="text-xl font-bold text-white">İşlem Geçmişi</h2>
                  </div>

                  {history.length > 0 ? (
                    <div className="space-y-4">
                      {history.map((item) => (
                        <div key={item.id} className="bg-neutral-800/50 rounded-lg p-4 flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                              <Edit3 className="h-6 w-6 text-amber-500" />
                            </div>
                            <div>
                              <p className="text-white font-medium">Gülüş Analizi</p>
                              <p className="text-neutral-400 text-sm">Renk: {item.shade}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-neutral-300 text-sm">{formatDate(item.created_at)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <History className="h-12 w-12 text-neutral-600 mx-auto mb-4" />
                      <p className="text-neutral-400">Henüz işlem geçmişiniz bulunmuyor</p>
                      <p className="text-neutral-500 text-sm mt-2">İlk gülüş analizinizi yapmak için fotoğraf yükleyin</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}