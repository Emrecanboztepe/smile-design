'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Header from '../../components/Header'
import { 
  Users, 
  Image as ImageIcon, 
  TrendingUp, 
  DollarSign,
  Sparkles,
  Upload,
  Clock,
  Star,
  BarChart3,
  Activity,
  Code,
  Key,
  Copy,
  ExternalLink
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { adminAPI, userAPI } from '../../lib/api'

interface DashboardStats {
  users: {
    total_users: number
    new_users_today: number
    new_users_this_week: number
    new_users_this_month: number
  }
  processing: {
    total_processed: number
    processed_today: number
    processed_this_week: number
    processed_this_month: number
  }
  revenue: {
    total_revenue: number
    revenue_today: number
    revenue_this_week: number
    revenue_this_month: number
  }
}

interface UserProfile {
  id: number
  email: string
  full_name: string
  credits: number
  is_premium: boolean
  created_at: string
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [chartData, setChartData] = useState([])
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [origin, setOrigin] = useState("")

  const isAdmin = session?.user?.role === 'admin'

  useEffect(() => {
    // Dinamik URL için origin'i al
    setOrigin(window.location.origin)
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (session) {
      // GEÇICI ÇÖZÜM: Session'da eski email varsa temizle
      if (session.user?.email === 'admin@admin.com') {
        console.log('Eski session tespit edildi, temizleniyor...')
        fetch('/api/auth/signout', { method: 'POST' }).then(() => {
          router.push('/auth/signin')
        })
        return
      }
      
      loadDashboardData()
    }
  }, [session, status, router])

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    alert(`${label} kopyalandı!`)
  }

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      console.log('Loading user dashboard data...') // Debug log
      
      // Load user profile
      const profileResponse = await userAPI.getProfile()
      console.log('Profile response:', profileResponse.data) // Debug log
      setUserProfile(profileResponse.data)

      // Load admin stats if admin
      if (isAdmin) {
        console.log('Loading admin stats...') // Debug log
        const [statsResponse, chartResponse] = await Promise.all([
          adminAPI.getStats(),
          adminAPI.getUsageChart(6)
        ])
        console.log('Admin stats response:', statsResponse.data) // Debug log
        setStats(statsResponse.data)
        setChartData(chartResponse.data.data)
      }
    } catch (error: any) {
      console.error('Dashboard data load error:', error)
      console.error('Error response:', error.response?.data) // Debug log
      
      // 401/403 hatası alırsak session'ı temizle ve login'e yönlendir
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('Auth error detected, clearing session and redirecting...')
        // NextAuth session'ını temizle
        await fetch('/api/auth/signout', { method: 'POST' })
        router.push('/auth/signin')
        return
      }
      
      alert(`Dashboard verileri yüklenirken hata oluştu: ${error.response?.data?.detail || error.message}`)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="premium-card p-8 text-center">
          <div className="premium-spinner mx-auto mb-4"></div>
          <p className="text-neutral-300">Dashboard yükleniyor...</p>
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
          {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">
            <span className="premium-gradient-text">Dashboard</span>
          </h1>
          <p className="text-neutral-300 text-lg">
            Hoş geldin, <span className="text-gold-500 font-semibold">{session.user?.name}</span>
          </p>
        </div>

        {isAdmin ? (
          // Admin Dashboard
          <>
            {/* Admin KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/5 shadow-2xl rounded-lg p-6 group hover:scale-105 transition-transform duration-300 shadow-[0_0_20px_-5px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_-5px_rgba(245,158,11,0.4)]">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gold-500/20 rounded-lg">
                    <Users className="h-6 w-6 text-gold-500" />
                  </div>
                  <span className="text-xs text-neutral-400 font-medium">TOPLAM</span>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold text-white">{stats?.users.total_users || 0}</p>
                  <p className="text-sm text-neutral-400">Kullanıcı</p>
                  <p className="text-xs text-gold-500">+{stats?.users.new_users_today || 0} bugün</p>
                </div>
              </div>

              <div className="premium-card p-6 group hover:scale-105 transition-transform duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg">
                    <ImageIcon className="h-6 w-6 text-blue-500" />
                  </div>
                  <span className="text-xs text-neutral-400 font-medium">İŞLENEN</span>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold text-white">{stats?.processing.total_processed || 0}</p>
                  <p className="text-sm text-neutral-400">Fotoğraf</p>
                  <p className="text-xs text-blue-500">+{stats?.processing.processed_today || 0} bugün</p>
                </div>
              </div>

              <div className="premium-card p-6 group hover:scale-105 transition-transform duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-500/20 rounded-lg">
                    <DollarSign className="h-6 w-6 text-green-500" />
                  </div>
                  <span className="text-xs text-neutral-400 font-medium">GELİR</span>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold text-white">₺{stats?.revenue.total_revenue || 0}</p>
                  <p className="text-sm text-neutral-400">Toplam</p>
                  <p className="text-xs text-green-500">+₺{stats?.revenue.revenue_today || 0} bugün</p>
                </div>
              </div>

              <div className="premium-card p-6 group hover:scale-105 transition-transform duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-purple-500/20 rounded-lg">
                    <TrendingUp className="h-6 w-6 text-purple-500" />
                  </div>
                  <span className="text-xs text-neutral-400 font-medium">BÜYÜME</span>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold text-white">+{stats?.users.new_users_this_month || 0}</p>
                  <p className="text-sm text-neutral-400">Bu ay</p>
                  <p className="text-xs text-purple-500">Yeni kullanıcı</p>
                </div>
              </div>
            </div>

            {/* Usage Chart */}
            <div className="premium-card p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-gold-500" />
                  Aylık Kullanım Trendi
                </h2>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-gold-500 rounded-full mr-2"></div>
                    <span className="text-neutral-400">Kullanıcılar</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    <span className="text-neutral-400">İşlenen Fotoğraflar</span>
                  </div>
                </div>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorProcessed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="month" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#a3a3a3', fontSize: 12 }}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#a3a3a3', fontSize: 12 }}
                    />
                    <CartesianGrid strokeDasharray="3 3" stroke="#404040" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#171717', 
                        border: '1px solid #404040',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="users"
                      stroke="#f59e0b"
                      fillOpacity={1}
                      fill="url(#colorUsers)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="processed_images"
                      stroke="#3b82f6"
                      fillOpacity={1}
                      fill="url(#colorProcessed)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Admin Widget Integration Card */}
            {userProfile && (
              <div className="premium-card p-8 mb-8">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                  <Code className="h-6 w-6 mr-2 text-gold-500" />
                  Widget Entegrasyonu (Admin)
                </h2>
                <p className="text-neutral-300 mb-6">
                  Gülüş simülatörünü müşteri sitelerine entegre edin. Admin olarak tüm widget özelliklerine erişiminiz var.
                </p>

                <div className="space-y-6">
                  {/* API Key */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-2 flex items-center">
                      <Key className="h-4 w-4 mr-2 text-gold-500" />
                      Admin API Anahtarınız
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-neutral-800 border border-neutral-600 rounded-lg px-4 py-3 font-mono text-sm text-neutral-300">
                        {userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_admin_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}
                      </div>
                      <button
                        onClick={() => copyToClipboard(
                          userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_admin_key_${userProfile.id}_${userProfile.email.split('@')[0]}`,
                          'Admin API Key'
                        )}
                        className="bg-gold-500 hover:bg-gold-600 text-white p-3 rounded-lg transition-colors"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Embed Code */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-2">
                      Embed Kodu (HTML)
                    </label>
                    <div className="relative">
                      <textarea
                        readOnly
                        value={`<iframe src="${origin}/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_admin_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}" width="100%" height="600" frameborder="0" style="border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);"></iframe>`}
                        className="w-full bg-neutral-800 border border-neutral-600 rounded-lg px-4 py-3 font-mono text-sm text-neutral-300 resize-none h-24"
                      />
                      <button
                        onClick={() => copyToClipboard(
                          `<iframe src="${origin}/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_admin_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}" width="100%" height="600" frameborder="0" style="border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);"></iframe>`,
                          'Admin Embed kodu'
                        )}
                        className="absolute top-2 right-2 bg-gold-500 hover:bg-gold-600 text-white p-2 rounded-lg transition-colors"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Preview Button */}
                  <div className="flex items-center justify-between pt-4 border-t border-neutral-700">
                    <div className="text-sm text-neutral-400">
                      <p>• Admin widget - sınırsız kullanım</p>
                      <p>• Tüm premium özellikler aktif</p>
                      <p>• Müşteri sitelerinde test edilebilir</p>
                    </div>
                    <button
                      onClick={() => window.open(`/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_admin_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}`, '_blank')}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors flex items-center space-x-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Widget Önizleme</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          // User Dashboard
          <>
            {/* User Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="premium-card p-6 text-center">
                <div className="p-4 bg-gold-500/20 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Sparkles className="h-8 w-8 text-gold-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">{userProfile?.credits || 0}</h3>
                <p className="text-neutral-400">Kalan Kredi</p>
                {userProfile?.is_premium && (
                  <div className="mt-2">
                    <span className="premium-badge-warning">
                      <Star className="h-3 w-3 mr-1" />
                      Premium
                    </span>
                  </div>
                )}
              </div>

              <div className="premium-card p-6 text-center">
                <div className="p-4 bg-blue-500/20 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <ImageIcon className="h-8 w-8 text-blue-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">0</h3>
                <p className="text-neutral-400">İşlenen Fotoğraf</p>
              </div>

              <div className="premium-card p-6 text-center">
                <div className="p-4 bg-green-500/20 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Clock className="h-8 w-8 text-green-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  {userProfile?.created_at ? new Date(userProfile.created_at).toLocaleDateString('tr-TR') : '-'}
                </h3>
                <p className="text-neutral-400">Üyelik Tarihi</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="premium-card p-8 mb-8">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                <Activity className="h-6 w-6 mr-2 text-gold-500" />
                Hızlı İşlemler
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button 
                  onClick={() => router.push('/upload')}
                  className="premium-btn-primary text-left p-6 flex items-center space-x-4 w-full"
                >
                  <Upload className="h-8 w-8" />
                  <div>
                    <h3 className="font-semibold text-lg">Fotoğraf Yükle</h3>
                    <p className="text-sm opacity-80">Yeni bir gülüş analizi başlat</p>
                  </div>
                </button>
                
                <button 
                  onClick={() => router.push('/gallery')}
                  className="premium-btn-secondary text-left p-6 flex items-center space-x-4 w-full"
                >
                  <ImageIcon className="h-8 w-8" />
                  <div>
                    <h3 className="font-semibold text-lg">Galeri</h3>
                    <p className="text-sm opacity-80">Geçmiş işlemlerinizi görün</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Widget Integration Card */}
            {userProfile && (
              <div className="premium-card p-8 mb-8">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                  <Code className="h-6 w-6 mr-2 text-gold-500" />
                  Widget Entegrasyonu
                </h2>
                <p className="text-neutral-300 mb-6">
                  Gülüş simülatörünü kendi web sitenize entegre edin. Ziyaretçileriniz doğrudan sitenizde gülüş analizi yapabilir.
                </p>

                <div className="space-y-6">
                  {/* API Key */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-2 flex items-center">
                      <Key className="h-4 w-4 mr-2 text-gold-500" />
                      API Anahtarınız
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-neutral-800 border border-neutral-600 rounded-lg px-4 py-3 font-mono text-sm text-neutral-300">
                        {userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}
                      </div>
                      <button
                        onClick={() => copyToClipboard(
                          userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_key_${userProfile.id}_${userProfile.email.split('@')[0]}`,
                          'API Key'
                        )}
                        className="bg-gold-500 hover:bg-gold-600 text-white p-3 rounded-lg transition-colors"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Embed Code */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-2">
                      Embed Kodu (HTML)
                    </label>
                    <div className="relative">
                      <textarea
                        readOnly
                        value={`<iframe src="${origin}/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}" width="100%" height="600" frameborder="0" style="border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);"></iframe>`}
                        className="w-full bg-neutral-800 border border-neutral-600 rounded-lg px-4 py-3 font-mono text-sm text-neutral-300 resize-none h-24"
                      />
                      <button
                        onClick={() => copyToClipboard(
                          `<iframe src="${origin}/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}" width="100%" height="600" frameborder="0" style="border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);"></iframe>`,
                          'Embed kodu'
                        )}
                        className="absolute top-2 right-2 bg-gold-500 hover:bg-gold-600 text-white p-2 rounded-lg transition-colors"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Preview Button */}
                  <div className="flex items-center justify-between pt-4 border-t border-neutral-700">
                    <div className="text-sm text-neutral-400">
                      <p>• Widget kullanımı kredi tüketir</p>
                      <p>• Responsive tasarım</p>
                      <p>• Tüm modern tarayıcılarda çalışır</p>
                    </div>
                    <button
                      onClick={() => window.open(`/widget?apiKey=${userProfile.id === 1 ? 'dentalux_live_key_12345' : `dentalux_key_${userProfile.id}_${userProfile.email.split('@')[0]}`}`, '_blank')}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors flex items-center space-x-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Önizleme</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Recent Activity */}
        <div className="premium-card p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center">
            <Clock className="h-5 w-5 mr-2 text-gold-500" />
            Son Aktiviteler
          </h2>
          <div className="space-y-4">
            <div className="flex items-center space-x-4 p-4 bg-neutral-800/50 rounded-lg">
              <div className="p-2 bg-gold-500/20 rounded-lg">
                <Sparkles className="h-4 w-4 text-gold-500" />
              </div>
              <div className="flex-1">
                <p className="text-white font-medium">Hoş geldiniz!</p>
                <p className="text-neutral-400 text-sm">DentalUX'a katıldığınız için teşekkürler</p>
              </div>
              <span className="text-neutral-400 text-sm">Şimdi</span>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}