import axios from 'axios'
import { getSession } from 'next-auth/react'

// 🚀 2026 Premium SaaS API Configuration
const isServer = typeof window === 'undefined';
const API_BASE_URL = isServer
  ? 'http://backend:8000'
  : 'http://127.0.0.1:8005';

const API_VERSION = '/api/v1'

// Create axios instance with Ultra-Premium configuration
const api = axios.create({
  baseURL: `${API_BASE_URL}${API_VERSION}`, // http://localhost:8001/api/v1 (sonunda / yok)
  headers: {
    'Content-Type': 'application/json',
    'X-API-Version': 'v1',
    'X-Client': 'Dentalux-Premium-SaaS'
  },
  timeout: 120000, // 2 minutes timeout for premium experience
})

// Add auth interceptor with premium error handling
api.interceptors.request.use(async (config) => {
  const session = await getSession()
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }
  return config
})

// Response interceptor for premium error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized with premium UX
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/signin?error=session_expired'
      }
    }
    return Promise.reject(error)
  }
)

export default api

// 🎯 Ultra-Premium API Functions
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  changePassword: (data: any) => api.put('/users/change-password', data),
  deleteAccount: () => api.delete('/users/me'), // Hesap silme endpoint'i
  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  getHistory: (params?: any) => api.get('/users/history', { params }),
}

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsageChart: (months?: number) => api.get('/admin/usage-chart', { params: { months } }),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  giveCredits: (userId: number, credits: number, reason?: string) =>
    api.post(`/admin/users/${userId}/credits`, { credits, reason }),
  banUser: (userId: number, reason?: string) =>
    api.put(`/admin/users/${userId}/ban`, { reason }),
}

export const smileAPI = {
  processImage: async (file: File, shade?: string) => {
    const formData = new FormData()
    formData.append('file', file)
    if (shade) formData.append('shade', shade)

    // Manually get session to avoid interceptor issues
    const session = await getSession()
    const token = session?.accessToken

    // Use Next.js Proxy Route to avoid CORS/Network issues
    return axios.post('/api/proxy/smile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        // No Authorization header needed here, session is handled by Next.js middleware/cookies
      },
      timeout: 120000
    })
  },
  getProcessingHistory: (params?: any) => api.get('/smile/history', { params }),
}

export const galleryAPI = {
  getImages: (params?: any) => api.get('/gallery', { params }),
  downloadImage: (imageId: number) => api.get(`/gallery/${imageId}/download`, {
    responseType: 'blob'
  }),
}

export const creditsAPI = {
  getBalance: () => api.get('/credits/balance'),
  getPurchaseOptions: () => api.get('/credits/packages'),
  createPurchaseAttempt: (data: any) => api.post('/credits/purchase-attempt', data),
  getPurchaseHistory: (params?: any) => api.get('/credits/history', { params }),
}

export const widgetAPI = {
  uploadImage: async (file: File, apiKey: string, shade?: string) => {
    const formData = new FormData()
    formData.append('file', file)
    if (shade) formData.append('shade', shade)

    // Widget API doesn't use auth interceptor, direct call
    return axios.post(
      `${API_BASE_URL}${API_VERSION}/widget/process?apiKey=${apiKey}`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000 // 60 seconds for AI processing
      }
    )
  },
  healthCheck: () => axios.get(`${API_BASE_URL}${API_VERSION}/widget/health`)
}