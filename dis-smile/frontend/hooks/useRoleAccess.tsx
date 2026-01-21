/**
 * React hook for role-based access control
 * Requirements: 10.2, 10.4, 10.5
 */
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { RoleManager, SecurityLogger } from '@/lib/security'

interface UseRoleAccessOptions {
  requiredRole: string
  redirectTo?: string
  allowHigher?: boolean
}

interface RoleAccessState {
  hasAccess: boolean
  isLoading: boolean
  userRole: string | null
  isAuthenticated: boolean
}

/**
 * Hook for checking role-based access permissions
 */
export function useRoleAccess(options: UseRoleAccessOptions): RoleAccessState {
  const { requiredRole, redirectTo = '/auth/signin', allowHigher = true } = options
  const { data: session, status } = useSession()
  const router = useRouter()
  const [hasAccess, setHasAccess] = useState(false)

  const isLoading = status === 'loading'
  const isAuthenticated = !!session
  const userRole = session?.user?.role || null

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      SecurityLogger.logAuthorizationFailure(requiredRole, 'unauthenticated')
      setHasAccess(false)
      if (redirectTo) {
        router.push(`${redirectTo}?callbackUrl=${encodeURIComponent(window.location.pathname)}`)
      }
      return
    }

    if (!userRole) {
      SecurityLogger.logAuthorizationFailure(requiredRole, 'no_role')
      setHasAccess(false)
      return
    }

    const hasRequiredRole = allowHigher 
      ? RoleManager.hasRole(userRole, requiredRole)
      : userRole === requiredRole

    if (!hasRequiredRole) {
      SecurityLogger.logAuthorizationFailure(requiredRole, userRole)
      setHasAccess(false)
      
      if (redirectTo) {
        // Redirect based on user's current role
        if (RoleManager.isAdmin(userRole) && requiredRole !== 'admin') {
          // Admin trying to access non-admin route, allow
          setHasAccess(true)
        } else if (userRole && requiredRole === 'admin') {
          // Non-admin trying to access admin route
          router.push('/dashboard')
        } else {
          router.push(redirectTo)
        }
      }
      return
    }

    setHasAccess(true)
  }, [isLoading, isAuthenticated, userRole, requiredRole, allowHigher, redirectTo, router])

  return {
    hasAccess,
    isLoading,
    userRole,
    isAuthenticated,
  }
}

/**
 * Hook for admin-only access
 */
export function useAdminAccess(redirectTo?: string) {
  return useRoleAccess({
    requiredRole: 'admin',
    redirectTo,
  })
}

/**
 * Hook for premium user access
 */
export function usePremiumAccess(redirectTo?: string) {
  return useRoleAccess({
    requiredRole: 'premium',
    redirectTo,
  })
}

/**
 * Hook for authenticated user access
 */
export function useAuthAccess(redirectTo?: string) {
  return useRoleAccess({
    requiredRole: 'user',
    redirectTo,
  })
}

/**
 * Component wrapper for role-based access control
 */
interface RoleGuardProps {
  requiredRole: string
  children: React.ReactNode
  fallback?: React.ReactNode
  redirectTo?: string
  allowHigher?: boolean
}

export function RoleGuard({
  requiredRole,
  children,
  fallback = null,
  redirectTo,
  allowHigher = true,
}: RoleGuardProps) {
  const { hasAccess, isLoading } = useRoleAccess({
    requiredRole,
    redirectTo,
    allowHigher,
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!hasAccess) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

/**
 * Admin-only component wrapper
 */
interface AdminGuardProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  redirectTo?: string
}

export function AdminGuard({ children, fallback, redirectTo }: AdminGuardProps) {
  return (
    <RoleGuard
      requiredRole="admin"
      fallback={fallback}
      redirectTo={redirectTo}
    >
      {children}
    </RoleGuard>
  )
}

/**
 * Premium user component wrapper
 */
export function PremiumGuard({ children, fallback, redirectTo }: AdminGuardProps) {
  return (
    <RoleGuard
      requiredRole="premium"
      fallback={fallback}
      redirectTo={redirectTo}
    >
      {children}
    </RoleGuard>
  )
}

/**
 * Authenticated user component wrapper
 */
export function AuthGuard({ children, fallback, redirectTo }: AdminGuardProps) {
  return (
    <RoleGuard
      requiredRole="user"
      fallback={fallback}
      redirectTo={redirectTo}
    >
      {children}
    </RoleGuard>
  )
}