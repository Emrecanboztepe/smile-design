'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts'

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

export default function AdminStats() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/admin/stats`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch statistics')
      }

      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Prepare chart data
  const userTypeData = stats ? [
    { name: 'Regular Users', value: Math.max(0, stats.users.total_users - 8), color: '#F59E0B' },
    { name: 'Premium Users', value: 8, color: '#EAB308' }
  ] : []

  const monthlyData = [
    { name: 'Jan', users: 45, smiles: 120 },
    { name: 'Feb', users: 52, smiles: 145 },
    { name: 'Mar', users: 48, smiles: 132 },
    { name: 'Apr', users: 61, smiles: 178 },
    { name: 'May', users: 55, smiles: 156 },
    { name: 'Jun', users: 67, smiles: 201 }
  ]

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent">
            Statistics
          </h1>
          <p className="mt-2 text-gray-300">Loading premium analytics...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/20 rounded-lg p-6 relative overflow-hidden">
              {/* Premium shimmer effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/10 to-transparent animate-pulse"></div>
              <div className="relative">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-yellow-600 rounded-lg animate-pulse"></div>
                  <div className="ml-4 flex-1">
                    <div className="h-4 bg-gradient-to-r from-amber-200/20 to-yellow-200/20 rounded w-3/4 mb-2 animate-pulse"></div>
                    <div className="h-8 bg-gradient-to-r from-amber-300/30 to-yellow-300/30 rounded w-1/2 animate-pulse"></div>
                  </div>
                </div>
                <div className="h-3 bg-gradient-to-r from-amber-200/10 to-yellow-200/10 rounded w-2/3 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent">
            Statistics
          </h1>
          <p className="mt-2 text-gray-300">Error loading premium analytics</p>
        </div>
        <div className="bg-gradient-to-br from-red-900/50 via-red-800/30 to-red-900/50 border border-red-500/50 rounded-lg p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-amber-500/5"></div>
          <div className="relative">
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-lg">⚠️</span>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-red-200">Connection Error</h3>
                <p className="text-red-300">{error}</p>
              </div>
            </div>
            <button
              onClick={fetchStats}
              className="bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:via-yellow-600 hover:to-amber-700 text-black px-6 py-3 rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              🔄 Retry Connection
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent">
          Platform Statistics
        </h1>
        <p className="mt-2 text-gray-300">Comprehensive overview of premium analytics</p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">👥</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">Total Users</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      {stats.users.total_users.toLocaleString()}
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  +{stats.users.new_users_today} new today
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">😊</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">Smiles Generated</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      {stats.processing.total_processed.toLocaleString()}
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  {stats.processing.processed_today} processed today
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">⭐</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">Premium Users</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      8
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  {stats.users.new_users_this_week} new this week
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">💰</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">Revenue</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      ₺{stats.revenue.total_revenue.toLocaleString()}
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  ₺{stats.revenue.revenue_today} today
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">📈</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">Conversion Rate</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      {stats.users.total_users > 0 ? ((8 / stats.users.total_users) * 100).toFixed(1) : 0}%
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  Free to Premium conversion
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 overflow-hidden shadow-2xl rounded-lg relative">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5"></div>
            <div className="p-6 relative">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-lg flex items-center justify-center shadow-lg">
                    <span className="text-black text-lg font-bold">🎯</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">This Month</dt>
                    <dd className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                      {stats.processing.processed_this_month.toLocaleString()}
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-amber-400 font-medium">
                  Smiles processed this month
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Monthly Growth Chart */}
        <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 p-6 rounded-lg shadow-2xl relative">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5 rounded-lg"></div>
          <h3 className="text-lg font-medium bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-4 relative">
            Monthly Growth
          </h3>
          <div className="relative">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#404040" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f1f1f',
                    border: '1px solid #f59e0b',
                    borderRadius: '8px',
                    color: '#fff',
                    boxShadow: '0 10px 25px rgba(245, 158, 11, 0.2)'
                  }}
                />
                <Bar dataKey="users" fill="url(#goldGradient1)" name="New Users" />
                <Bar dataKey="smiles" fill="url(#goldGradient2)" name="Smiles Generated" />
                <defs>
                  <linearGradient id="goldGradient1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                  <linearGradient id="goldGradient2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#eab308" />
                    <stop offset="100%" stopColor="#ca8a04" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Distribution */}
        <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-amber-500/30 p-6 rounded-lg shadow-2xl relative">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-yellow-500/5 rounded-lg"></div>
          <h3 className="text-lg font-medium bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-4 relative">
            User Distribution
          </h3>
          <div className="relative">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={userTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f1f1f',
                    border: '1px solid #f59e0b',
                    borderRadius: '8px',
                    color: '#fff',
                    boxShadow: '0 10px 25px rgba(245, 158, 11, 0.2)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}