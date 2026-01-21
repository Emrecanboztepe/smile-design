'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Users, 
  Image as ImageIcon, 
  TrendingUp, 
  DollarSign,
  Search,
  Filter,
  MoreVertical,
  UserPlus,
  CreditCard,
  Ban,
  UserCheck,
  Calendar,
  Activity
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { adminAPI } from '../../../lib/api'
import { formatDate } from '../../../lib/utils'
import toast from 'react-hot-toast'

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

interface User {
  id: number
  email: string
  full_name: string
  phone?: string
  account_type: string
  credits: number
  is_premium: boolean
  created_at: string
  last_login?: string
}

export default function AdminDashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [chartData, setChartData] = useState([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [usersLoading, setUsersLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalUsers, setTotalUsers] = useState(0)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showUserModal, setShowUserModal] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (session?.user?.role !== 'admin') {
      router.push('/dashboard')
      return
    }

    if (session) {
      loadDashboardData()
      loadUsers()
    }
  }, [session, status, router])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      console.log('Loading admin dashboard data...') // Debug log
      
      const [statsResponse, chartResponse] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsageChart(6)
      ])
      
      console.log('Stats response:', statsResponse.data) // Debug log
      console.log('Chart response:', chartResponse.data) // Debug log
      
      setStats(statsResponse.data)
      setChartData(chartResponse.data.data)
    } catch (error: any) {
      console.error('Dashboard data load error:', error)
      console.error('Error response:', error.response?.data) // Debug log
      console.error('Error status:', error.response?.status) // Debug log
      toast.error(`Dashboard verileri yüklenirken hata oluştu: ${error.response?.data?.detail || error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async (page = 1, search = '') => {
    try {
      setUsersLoading(true)
      console.log('Loading users...', { page, search }) // Debug log
      
      const response = await adminAPI.getUsers({
        page,
        per_page: 10,
        search: search || undefined
      })
      
      console.log('Users response:', response.data) // Debug log
      
      setUsers(response.data.users)
      setTotalUsers(response.data.total)
      setCurrentPage(page)
    } catch (error: any) {
      console.error('Users load error:', error)
      console.error('Error response:', error.response?.data) // Debug log
      toast.error(`Kullanıcılar yüklenirken hata oluştu: ${error.response?.data?.detail || error.message}`)
    } finally {
      setUsersLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadUsers(1, searchTerm)
  }

  const handleGiveCredits = async (userId: number, credits: number) => {
    try {
      await adminAPI.giveCredits(userId, credits, `Admin tarafından ${credits} kredi verildi`)
      toast.success(`${credits} kredi başarıyla verildi`)
      loadUsers(currentPage, searchTerm)
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Kredi verme işlemi başarısız')
    }
  }

  const handleBanUser = async (userId: number) => {
    try {
      await adminAPI.banUser(userId, 'Admin tarafından yasaklandı')
      toast.success('Kullanıcı durumu güncellendi')
      loadUsers(currentPage, searchTerm)
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'İşlem başarısız')
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="premium-card p-8 text-center">
          <div className="premium-spinner mx-auto mb-4"></div>
          <p className="text-neutral-300">Admin paneli yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (!session || session.user?.role !== 'admin') {
    return null
  }

  const totalPages = Math.ceil(totalUsers / 10)

  return (
    <div className="min-h-screen bg-neutral-950 py-8">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">
            <span className="premium-gradient-text">Admin Dashboard</span>
          </h1>
          <p className="text-neutral-300 text-lg">
            Sistem yönetimi ve kullanıcı kontrolü
          </p>
        </motion.div>

        {/* KPI Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <div className="premium-card p-6 group hover:scale-105 transition-transform duration-300">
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
        </motion.div>

        {/* Usage Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="premium-card p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Activity className="h-5 w-5 mr-2 text-gold-500" />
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
        </motion.div>

        {/* Users Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="premium-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Users className="h-5 w-5 mr-2 text-gold-500" />
              Kullanıcı Yönetimi
            </h2>
            
            {/* Search */}
            <form onSubmit={handleSearch} className="flex items-center space-x-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Kullanıcı ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="premium-input pl-10 w-64"
                />
              </div>
              <button type="submit" className="premium-btn-secondary px-4 py-2">
                <Filter className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-800">
                  <th className="text-left py-3 px-4 text-neutral-400 font-medium">Kullanıcı</th>
                  <th className="text-left py-3 px-4 text-neutral-400 font-medium">Hesap Türü</th>
                  <th className="text-left py-3 px-4 text-neutral-400 font-medium">Kredi</th>
                  <th className="text-left py-3 px-4 text-neutral-400 font-medium">Durum</th>
                  <th className="text-left py-3 px-4 text-neutral-400 font-medium">Kayıt Tarihi</th>
                  <th className="text-right py-3 px-4 text-neutral-400 font-medium">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {usersLoading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8">
                      <div className="premium-spinner mx-auto"></div>
                    </td>
                  </tr>
                ) : users.length > 0 ? (
                  users.map((user) => (
                    <tr key={user.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors">
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-white font-medium">{user.full_name}</p>
                          <p className="text-neutral-400 text-sm">{user.email}</p>
                          {user.phone && (
                            <p className="text-neutral-500 text-xs">{user.phone}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                          user.account_type === 'corporate' 
                            ? 'bg-blue-500/20 text-blue-500' 
                            : 'bg-neutral-500/20 text-neutral-400'
                        }`}>
                          {user.account_type === 'corporate' ? 'Kurumsal' : 'Bireysel'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-gold-500 font-semibold">{user.credits}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          {user.is_premium && (
                            <span className="premium-badge-warning">
                              Premium
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-neutral-300 text-sm">
                          {formatDate(user.created_at).split(' ')[0]}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleGiveCredits(user.id, 5)}
                            className="p-2 text-green-500 hover:bg-green-500/20 rounded-lg transition-colors"
                            title="5 Kredi Ver"
                          >
                            <CreditCard className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleBanUser(user.id)}
                            className="p-2 text-red-500 hover:bg-red-500/20 rounded-lg transition-colors"
                            title="Kullanıcıyı Yasakla/Aktifleştir"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-neutral-400">
                      Kullanıcı bulunamadı
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-neutral-400 text-sm">
                Toplam {totalUsers} kullanıcı, sayfa {currentPage} / {totalPages}
              </p>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => loadUsers(currentPage - 1, searchTerm)}
                  disabled={currentPage === 1}
                  className="premium-btn-secondary px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Önceki
                </button>
                <button
                  onClick={() => loadUsers(currentPage + 1, searchTerm)}
                  disabled={currentPage === totalPages}
                  className="premium-btn-secondary px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Sonraki
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}