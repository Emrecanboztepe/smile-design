'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface User {
  id: number
  email: string
  full_name: string
  credits: number
  is_premium: boolean
  provider: string
  role: string
  created_at: string
  last_login: string | null
}

interface UserListResponse {
  users: User[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

interface CreditAssignmentModal {
  isOpen: boolean
  user: User | null
}

export default function AdminUsers() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [creditModal, setCreditModal] = useState<CreditAssignmentModal>({ isOpen: false, user: null })
  const [creditsToAdd, setCreditsToAdd] = useState(1)
  const [creditDescription, setCreditDescription] = useState('')
  const [assigningCredits, setAssigningCredits] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [currentPage, searchTerm])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '20',
      })

      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim())
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${session?.user?.id}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }

      const data: UserListResponse = await response.json()
      setUsers(data.users)
      setTotalPages(data.total_pages)
      setTotal(data.total)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchUsers()
  }

  const openCreditModal = (user: User) => {
    setCreditModal({ isOpen: true, user })
    setCreditsToAdd(1)
    setCreditDescription('')
  }

  const closeCreditModal = () => {
    setCreditModal({ isOpen: false, user: null })
    setCreditsToAdd(1)
    setCreditDescription('')
  }

  const assignCredits = async () => {
    if (!creditModal.user) return

    try {
      setAssigningCredits(true)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${creditModal.user.id}/credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.user?.id}`,
        },
        body: JSON.stringify({
          user_id: creditModal.user.id,
          credits_to_add: creditsToAdd,
          description: creditDescription || `Admin assigned ${creditsToAdd} credits`,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to assign credits')
      }

      const result = await response.json()
      
      // Update the user in the list
      setUsers(users.map(user => 
        user.id === creditModal.user!.id 
          ? { ...user, credits: result.new_credit_balance }
          : user
      ))

      closeCreditModal()
      
      // Show success message (you could use a toast library here)
      alert(`Successfully ${creditsToAdd > 0 ? 'added' : 'removed'} ${Math.abs(creditsToAdd)} credits ${creditsToAdd > 0 ? 'to' : 'from'} ${creditModal.user.full_name}`)

    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to assign credits')
    } finally {
      setAssigningCredits(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRoleBadge = (role: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    if (role === 'admin') {
      return `${baseClasses} bg-red-100 text-red-800`
    }
    return `${baseClasses} bg-gray-100 text-gray-800`
  }

  const getProviderBadge = (provider: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    if (provider === 'google') {
      return `${baseClasses} bg-blue-100 text-blue-800`
    }
    return `${baseClasses} bg-gray-100 text-gray-800`
  }

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">User Management</h1>
        <p className="mt-2 text-gray-300">Manage users, assign credits, and monitor activity</p>
      </div>

      {/* Search and Filters */}
      <div className="mb-6">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by email or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full rounded-md bg-neutral-800 border-neutral-700 text-white placeholder-gray-400 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-bold rounded-md shadow-sm text-black bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-all"
          >
            Search
          </button>
        </form>
      </div>

      {/* Results Summary */}
      <div className="mb-4">
        <p className="text-sm text-gray-300">
          Showing {users.length} of {total} users
          {searchTerm && ` matching "${searchTerm}"`}
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-900/50 border border-red-700 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-200">Error loading users</h3>
              <div className="mt-2 text-sm text-red-300">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={fetchUsers}
                  className="bg-red-800 hover:bg-red-700 text-red-200 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-neutral-900 border border-neutral-800 shadow-xl overflow-hidden sm:rounded-lg">
        <ul className="divide-y divide-neutral-700">
          {users.map((user) => (
            <li key={user.id}>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center">
                        <span className="text-sm font-medium text-black">
                          {user.full_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center">
                        <div className="text-sm font-medium text-white">
                          {user.full_name}
                        </div>
                        <div className="ml-2">
                          <span className={user.role === 'admin' 
                            ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900/50 text-red-300 border border-red-700"
                            : "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-800 text-gray-300 border border-neutral-600"
                          }>
                            {user.role}
                          </span>
                        </div>
                        {user.is_premium && (
                          <div className="ml-2">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-900/50 text-amber-300 border border-amber-700">
                              Premium
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="text-sm text-gray-400">
                        {user.email}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className="text-sm font-medium text-amber-400">
                        {user.credits} credits
                      </div>
                      <div className="text-sm text-gray-400">
                        <span className={user.provider === 'google'
                          ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/50 text-blue-300 border border-blue-700"
                          : "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-800 text-gray-300 border border-neutral-600"
                        }>
                          {user.provider}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => openCreditModal(user)}
                      className="inline-flex items-center px-3 py-2 border border-neutral-600 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-200 bg-neutral-800 hover:bg-neutral-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-colors"
                    >
                      Edit Credits
                    </button>
                  </div>
                </div>
                <div className="mt-2 sm:flex sm:justify-between">
                  <div className="sm:flex">
                    <div className="mr-6 flex items-center text-sm text-gray-500">
                      <span>Joined: {formatDate(user.created_at)}</span>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                      <span>Last login: {formatDate(user.last_login)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing page <span className="font-medium">{currentPage}</span> of{' '}
                <span className="font-medium">{totalPages}</span>
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Credit Assignment Modal */}
      {creditModal.isOpen && creditModal.user && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-black opacity-75"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className="inline-block align-bottom bg-neutral-900 border border-neutral-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-neutral-900 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-white">
                      Manage Credits for {creditModal.user.full_name}
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-400">
                        Current balance: <span className="text-amber-400 font-medium">{creditModal.user.credits} credits</span>
                      </p>
                    </div>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label htmlFor="credits" className="block text-sm font-medium text-gray-200">
                          Credits to add/remove (use negative numbers to remove)
                        </label>
                        <input
                          type="number"
                          id="credits"
                          min="-1000"
                          max="1000"
                          value={creditsToAdd}
                          onChange={(e) => setCreditsToAdd(parseInt(e.target.value) || 0)}
                          className="mt-1 block w-full bg-neutral-800 border-neutral-700 text-white rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 sm:text-sm"
                          placeholder="Enter positive number to add, negative to remove"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          New balance will be: {Math.max(0, creditModal.user.credits + creditsToAdd)} credits
                        </p>
                      </div>
                      <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-200">
                          Description (optional)
                        </label>
                        <input
                          type="text"
                          id="description"
                          value={creditDescription}
                          onChange={(e) => setCreditDescription(e.target.value)}
                          placeholder="Reason for credit adjustment..."
                          className="mt-1 block w-full bg-neutral-800 border-neutral-700 text-white rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 sm:text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-neutral-800 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={assignCredits}
                  disabled={assigningCredits || creditsToAdd === 0}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-base font-bold text-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {assigningCredits ? 'Processing...' : creditsToAdd > 0 ? 'Add Credits' : 'Remove Credits'}
                </button>
                <button
                  type="button"
                  onClick={closeCreditModal}
                  disabled={assigningCredits}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-neutral-600 shadow-sm px-4 py-2 bg-neutral-800 text-base font-medium text-gray-200 hover:bg-neutral-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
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