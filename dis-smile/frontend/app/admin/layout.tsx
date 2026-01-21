'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Users, 
  BarChart3, 
  Settings, 
  Activity,
  Shield
} from 'lucide-react'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (session && session.user?.role !== 'admin') {
      router.push('/dashboard')
      return
    }
  }, [session, status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="luxury-card p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-neutral-300">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (!session || session.user?.role !== 'admin') {
    return null
  }

  const navigation = [
    {
      name: 'Dashboard',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      current: pathname === '/admin/dashboard'
    },
    {
      name: 'Kullanıcılar',
      href: '/admin/users',
      icon: Users,
      current: pathname === '/admin/users'
    },
    {
      name: 'İstatistikler',
      href: '/admin/stats',
      icon: BarChart3,
      current: pathname === '/admin/stats'
    },
    {
      name: 'Sistem Sağlığı',
      href: '/admin/health',
      icon: Activity,
      current: pathname === '/admin/health'
    },
    {
      name: 'Temizlik',
      href: '/admin/cleanup',
      icon: Settings,
      current: pathname === '/admin/cleanup'
    }
  ]

  return (
    <div className="min-h-screen bg-neutral-950">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-neutral-900/50 backdrop-blur-sm border-r border-neutral-800 min-h-screen">
          <div className="p-6">
            <div className="flex items-center space-x-2 mb-8">
              <Shield className="h-8 w-8 text-amber-500" />
              <div>
                <h1 className="text-xl font-bold luxury-gradient-text">Admin Panel</h1>
                <p className="text-neutral-400 text-sm">Sistem Yönetimi</p>
              </div>
            </div>

            <nav className="space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                    item.current
                      ? 'bg-amber-500 text-neutral-950'
                      : 'text-neutral-400 hover:text-amber-500 hover:bg-neutral-800/50'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  )
}