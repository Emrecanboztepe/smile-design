'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface CleanupStatus {
  total_images: number
  premium_user_images: number
  regular_user_images: number
  retention_analysis: {
    [key: string]: {
      eligible_for_cleanup: number
      premium_preserved: number
      total_old_images: number
    }
  }
  timestamp: string
}

interface CleanupPreview {
  dry_run: boolean
  retention_days: number
  eligible_images_count: number
  preview: Array<{
    image_id: number
    user_id: number
    user_email: string
    created_at: string
    days_old: number
  }>
  message: string
}

interface CleanupResult {
  success: boolean
  retention_days: number
  statistics: {
    database_records_removed: number
    files_deleted: number
    files_failed_to_delete: number
    total_size_freed_mb: number
  }
  message: string
}

export default function AdminCleanup() {
  const { data: session } = useSession()
  const [status, setStatus] = useState<CleanupStatus | null>(null)
  const [preview, setPreview] = useState<CleanupPreview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retentionDays, setRetentionDays] = useState(15)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [executingCleanup, setExecutingCleanup] = useState(false)
  const [lastCleanupResult, setLastCleanupResult] = useState<CleanupResult | null>(null)

  useEffect(() => {
    fetchCleanupStatus()
  }, [])

  const fetchCleanupStatus = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/cleanup/status`, {
        headers: {
          'Authorization': `Bearer ${session?.user?.id}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch cleanup status')
      }

      const data = await response.json()
      setStatus(data)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const runPreview = async () => {
    try {
      setError(null)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/cleanup?retention_days=${retentionDays}&dry_run=true`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.user?.id}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to run cleanup preview')
      }

      const data = await response.json()
      setPreview(data)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run preview')
    }
  }

  const executeCleanup = async () => {
    try {
      setExecutingCleanup(true)
      setError(null)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/cleanup?retention_days=${retentionDays}&dry_run=false`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.user?.id}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to execute cleanup')
      }

      const data = await response.json()
      setLastCleanupResult(data)
      setShowConfirmDialog(false)
      setPreview(null)
      
      // Refresh status after cleanup
      await fetchCleanupStatus()

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to execute cleanup')
    } finally {
      setExecutingCleanup(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRetentionColor = (days: number) => {
    if (days <= 7) return 'text-red-600'
    if (days <= 15) return 'text-yellow-600'
    return 'text-green-600'
  }

  if (loading && !status) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Data Cleanup Management</h1>
        <p className="mt-2 text-gray-600">Manage automated data cleanup and retention policies</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {lastCleanupResult && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800">Cleanup Completed Successfully</h3>
              <div className="mt-2 text-sm text-green-700">
                <p>{lastCleanupResult.message}</p>
                <ul className="mt-2 list-disc list-inside">
                  <li>Database records removed: {lastCleanupResult.statistics.database_records_removed}</li>
                  <li>Files deleted: {lastCleanupResult.statistics.files_deleted}</li>
                  <li>Storage freed: {lastCleanupResult.statistics.total_size_freed_mb.toFixed(2)} MB</li>
                </ul>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => setLastCleanupResult(null)}
                  className="text-green-800 hover:text-green-900 text-sm font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Current Status Overview */}
      {status && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Current Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm">📁</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Images</dt>
                      <dd className="text-lg font-medium text-gray-900">{status.total_images.toLocaleString()}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm">⭐</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Premium Protected</dt>
                      <dd className="text-lg font-medium text-gray-900">{status.premium_user_images.toLocaleString()}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-gray-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm">👤</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Regular Users</dt>
                      <dd className="text-lg font-medium text-gray-900">{status.regular_user_images.toLocaleString()}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Retention Analysis */}
      {status && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Retention Analysis</h2>
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {Object.entries(status.retention_analysis).map(([period, data]) => {
                const days = parseInt(period.replace('_days', ''))
                return (
                  <li key={period} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className={`text-2xl ${getRetentionColor(days)}`}>
                            {days <= 7 ? '🔴' : days <= 15 ? '🟡' : '🟢'}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            Images older than {days} days
                          </div>
                          <div className="text-sm text-gray-500">
                            {data.eligible_for_cleanup} eligible for cleanup, {data.premium_preserved} premium protected
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">
                            {data.total_old_images} total
                          </div>
                          <div className="text-sm text-gray-500">
                            {data.eligible_for_cleanup > 0 ? 
                              `${((data.eligible_for_cleanup / data.total_old_images) * 100).toFixed(1)}% cleanable` :
                              'None cleanable'
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Cleanup Controls */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Cleanup Controls</h2>
        <div className="bg-white shadow rounded-lg p-6">
          <div className="space-y-6">
            {/* Retention Period Selector */}
            <div>
              <label htmlFor="retention-days" className="block text-sm font-medium text-gray-700">
                Retention Period (days)
              </label>
              <div className="mt-1 flex items-center space-x-4">
                <input
                  type="number"
                  id="retention-days"
                  min="1"
                  max="365"
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(parseInt(e.target.value) || 15)}
                  className="block w-32 border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                <div className="text-sm text-gray-500">
                  Images older than this will be eligible for cleanup (premium users excluded)
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={runPreview}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Preview Cleanup
              </button>
              <button
                onClick={() => setShowConfirmDialog(true)}
                disabled={!preview || loading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Execute Cleanup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Results */}
      {preview && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Cleanup Preview</h2>
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">Preview Mode</h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>{preview.message}</p>
                </div>
              </div>
            </div>
          </div>

          {preview.preview.length > 0 && (
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Sample Images to be Deleted
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Showing first 10 of {preview.eligible_images_count} eligible images
                </p>
              </div>
              <ul className="divide-y divide-gray-200">
                {preview.preview.map((image) => (
                  <li key={image.image_id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-red-100 rounded-md flex items-center justify-center">
                            <span className="text-red-600 text-sm">🗑️</span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            Image ID: {image.image_id}
                          </div>
                          <div className="text-sm text-gray-500">
                            User: {image.user_email}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900">
                          {image.days_old} days old
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(image.created_at)}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                    <span className="text-red-600">⚠️</span>
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Confirm Data Cleanup
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        This action will permanently delete {preview?.eligible_images_count || 0} images 
                        older than {retentionDays} days from non-premium users. This action cannot be undone.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={executeCleanup}
                  disabled={executingCleanup}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {executingCleanup ? 'Executing...' : 'Execute Cleanup'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmDialog(false)}
                  disabled={executingCleanup}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}