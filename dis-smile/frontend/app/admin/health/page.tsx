'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface SystemHealth {
  status: string
  database_status: string
  redis_status: string | null
  disk_usage_percent: number | null
  memory_usage_percent: number | null
  uptime_seconds: number | null
  timestamp: string
}

export default function AdminHealth() {
  const { data: session } = useSession()
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  useEffect(() => {
    fetchHealthData()
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchHealthData, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchHealthData = async () => {
    try {
      setError(null)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/health`, {
        headers: {
          'Authorization': `Bearer ${session?.user?.id}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch system health')
      }

      const data = await response.json()
      setHealth(data)
      setLastRefresh(new Date())

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'healthy':
        return 'text-green-800 bg-green-100'
      case 'degraded':
        return 'text-yellow-800 bg-yellow-100'
      case 'unhealthy':
        return 'text-red-800 bg-red-100'
      case 'not_configured':
        return 'text-gray-800 bg-gray-100'
      default:
        return 'text-gray-800 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'healthy':
        return '✅'
      case 'degraded':
        return '⚠️'
      case 'unhealthy':
        return '❌'
      case 'not_configured':
        return '⚪'
      default:
        return '❓'
    }
  }

  const formatUptime = (seconds: number | null) => {
    if (!seconds) return 'Unknown'
    
    const now = Math.floor(Date.now() / 1000)
    const uptimeSeconds = now - seconds
    
    const days = Math.floor(uptimeSeconds / 86400)
    const hours = Math.floor((uptimeSeconds % 86400) / 3600)
    const minutes = Math.floor((uptimeSeconds % 3600) / 60)
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`
    } else {
      return `${minutes}m`
    }
  }

  const formatPercentage = (value: number | null) => {
    if (value === null) return 'N/A'
    return `${value.toFixed(1)}%`
  }

  const getUsageColor = (percentage: number | null) => {
    if (percentage === null) return 'bg-gray-200'
    if (percentage < 50) return 'bg-green-500'
    if (percentage < 80) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  if (loading && !health) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Health</h1>
          <p className="mt-2 text-gray-600">Monitor system status and performance metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </div>
          <button
            onClick={fetchHealthData}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading system health</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={fetchHealthData}
                  className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-2 rounded-md text-sm font-medium"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {health && (
        <>
          {/* Overall Status */}
          <div className="mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="text-4xl">
                      {getStatusIcon(health.status)}
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Overall System Status</dt>
                      <dd className="flex items-center">
                        <div className="text-2xl font-bold text-gray-900 mr-3">
                          {health.status.charAt(0).toUpperCase() + health.status.slice(1)}
                        </div>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(health.status)}`}>
                          {health.status}
                        </span>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Service Status */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Service Status</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Database Status */}
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="text-2xl">
                        {getStatusIcon(health.database_status)}
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Database</dt>
                        <dd className="flex items-center">
                          <div className="text-lg font-medium text-gray-900 mr-2">
                            PostgreSQL
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(health.database_status)}`}>
                            {health.database_status}
                          </span>
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              {/* Redis Status */}
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="text-2xl">
                        {getStatusIcon(health.redis_status || 'not_configured')}
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Redis Cache</dt>
                        <dd className="flex items-center">
                          <div className="text-lg font-medium text-gray-900 mr-2">
                            Redis
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(health.redis_status || 'not_configured')}`}>
                            {health.redis_status || 'not_configured'}
                          </span>
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* System Metrics */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">System Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Disk Usage */}
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <dt className="text-sm font-medium text-gray-500 truncate">Disk Usage</dt>
                      <dd className="text-2xl font-bold text-gray-900">
                        {formatPercentage(health.disk_usage_percent)}
                      </dd>
                    </div>
                    <div className="text-2xl">💾</div>
                  </div>
                  {health.disk_usage_percent !== null && (
                    <div className="mt-4">
                      <div className="bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${getUsageColor(health.disk_usage_percent)}`}
                          style={{ width: `${Math.min(health.disk_usage_percent, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Memory Usage */}
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <dt className="text-sm font-medium text-gray-500 truncate">Memory Usage</dt>
                      <dd className="text-2xl font-bold text-gray-900">
                        {formatPercentage(health.memory_usage_percent)}
                      </dd>
                    </div>
                    <div className="text-2xl">🧠</div>
                  </div>
                  {health.memory_usage_percent !== null && (
                    <div className="mt-4">
                      <div className="bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${getUsageColor(health.memory_usage_percent)}`}
                          style={{ width: `${Math.min(health.memory_usage_percent, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* System Uptime */}
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <dt className="text-sm font-medium text-gray-500 truncate">System Uptime</dt>
                      <dd className="text-2xl font-bold text-gray-900">
                        {formatUptime(health.uptime_seconds)}
                      </dd>
                    </div>
                    <div className="text-2xl">⏱️</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Health Check Details */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Health Check Details</h3>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Last Check</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(health.timestamp).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Check Frequency</dt>
                  <dd className="mt-1 text-sm text-gray-900">Every 30 seconds</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Database Connection</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(health.database_status)}`}>
                      {health.database_status}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Cache Status</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(health.redis_status || 'not_configured')}`}>
                      {health.redis_status || 'Not Configured'}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </>
      )}
    </div>
  )
}