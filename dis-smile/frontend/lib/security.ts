/**
 * Frontend security utilities for Dentalux SaaS platform
 * Requirements: 10.2, 10.4, 10.5
 */
import { getSession } from 'next-auth/react'

/**
 * CSRF token management
 */
class CSRFTokenManager {
  private static token: string | null = null
  private static tokenExpiry: number = 0

  /**
   * Get CSRF token from backend
   */
  static async getCSRFToken(): Promise<string> {
    // Check if we have a valid cached token
    if (this.token && Date.now() < this.tokenExpiry) {
      return this.token
    }

    try {
      const session = await getSession()
      if (!session?.accessToken) {
        throw new Error('No valid session')
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/csrf-token`, {
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to get CSRF token')
      }

      const data = await response.json()
      this.token = data.csrf_token
      this.tokenExpiry = Date.now() + 30 * 60 * 1000 // 30 minutes

      if (!this.token) {
        throw new Error('Invalid CSRF token received')
      }

      return this.token
    } catch (error) {
      console.error('Failed to get CSRF token:', error)
      throw error
    }
  }

  /**
   * Clear cached token (e.g., on logout)
   */
  static clearToken(): void {
    this.token = null
    this.tokenExpiry = 0
  }
}

/**
 * Secure API client with CSRF protection
 */
export class SecureAPIClient {
  private baseURL: string

  constructor(baseURL: string = process.env.NEXT_PUBLIC_API_URL || '') {
    this.baseURL = baseURL
  }

  /**
   * Make authenticated API request with CSRF protection
   */
  async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const session = await getSession()
    if (!session?.accessToken) {
      throw new Error('Authentication required')
    }

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.accessToken}`,
      ...options.headers,
    }

    // Add CSRF token for state-changing operations
    if (options.method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method.toUpperCase())) {
      try {
        const csrfToken = await CSRFTokenManager.getCSRFToken()
        ;(headers as Record<string, string>)['X-CSRF-Token'] = csrfToken
      } catch (error) {
        console.warn('Failed to get CSRF token, proceeding without it:', error)
      }
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new APIError(response.status, errorData.message || 'Request failed', errorData)
    }

    return response.json()
  }

  /**
   * GET request
   */
  async get<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' })
  }

  /**
   * POST request
   */
  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  /**
   * PUT request
   */
  async put<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  /**
   * DELETE request
   */
  async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  }
}

/**
 * Custom API error class
 */
export class APIError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: any
  ) {
    super(message)
    this.name = 'APIError'
  }
}

/**
 * Input sanitization utilities
 */
export class InputSanitizer {
  /**
   * Sanitize HTML input to prevent XSS
   */
  static sanitizeHTML(input: string): string {
    const div = document.createElement('div')
    div.textContent = input
    return div.innerHTML
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number')
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character')
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  }

  /**
   * Remove potentially dangerous characters from input
   */
  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/javascript:/gi, '') // Remove javascript protocol
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .trim()
  }
}

/**
 * Security event logging for frontend
 */
export class SecurityLogger {
  /**
   * Log security events to console (in production, send to logging service)
   */
  static logEvent(eventType: string, details: Record<string, any>): void {
    const logData = {
      timestamp: new Date().toISOString(),
      eventType,
      userAgent: navigator.userAgent,
      url: window.location.href,
      ...details,
    }

    // In production, this would be sent to a logging service
    console.warn('Frontend Security Event:', JSON.stringify(logData))
  }

  /**
   * Log authentication events
   */
  static logAuthEvent(event: 'login' | 'logout' | 'session_expired', userId?: string): void {
    this.logEvent('authentication', {
      event,
      userId,
    })
  }

  /**
   * Log authorization failures
   */
  static logAuthorizationFailure(requiredRole: string, userRole?: string): void {
    this.logEvent('authorization_failure', {
      requiredRole,
      userRole,
    })
  }

  /**
   * Log suspicious activities
   */
  static logSuspiciousActivity(activity: string, details?: Record<string, any>): void {
    this.logEvent('suspicious_activity', {
      activity,
      ...details,
    })
  }
}

/**
 * Role-based access control utilities
 */
export class RoleManager {
  private static roleHierarchy = {
    'user': 0,
    'premium': 1,
    'moderator': 2,
    'admin': 3,
    'superadmin': 4,
  } as const

  /**
   * Check if user has required role
   */
  static hasRole(userRole: string, requiredRole: string): boolean {
    const userLevel = this.roleHierarchy[userRole as keyof typeof this.roleHierarchy] ?? -1
    const requiredLevel = this.roleHierarchy[requiredRole as keyof typeof this.roleHierarchy] ?? 999

    return userLevel >= requiredLevel
  }

  /**
   * Get user's role level
   */
  static getRoleLevel(role: string): number {
    return this.roleHierarchy[role as keyof typeof this.roleHierarchy] ?? -1
  }

  /**
   * Check if user is admin or higher
   */
  static isAdmin(role: string): boolean {
    return this.hasRole(role, 'admin')
  }

  /**
   * Check if user is premium or higher
   */
  static isPremium(role: string): boolean {
    return this.hasRole(role, 'premium')
  }
}

// Create default API client instance
export const apiClient = new SecureAPIClient()

// Export CSRF token manager for manual use
export { CSRFTokenManager }