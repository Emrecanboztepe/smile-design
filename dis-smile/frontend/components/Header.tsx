'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
  Sparkles,
  LayoutDashboard,
  Image as ImageIcon,
  Upload,
  Coins
} from 'lucide-react'
import { creditsAPI } from '../lib/api'
import { useCreditStore } from '../store/useCreditStore'

export default function Header() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isLoadingCredits, setIsLoadingCredits] = useState(false)

  // Zustand store'dan kredi bilgisini al
  const { credits, setCredits } = useCreditStore()

  // Kredi bilgisini çek
  useEffect(() => {
    // Önce session'daki veriyi göster (Hızlı ve güvenilir)
    if (session?.user?.credits !== undefined) {
      setCredits(session.user.credits as number)
    }

    if (session?.user) {
      fetchCredits()
    }
  }, [session])

  const fetchCredits = async () => {
    if (isLoadingCredits) return

    setIsLoadingCredits(true)
    try {
      const response = await creditsAPI.getBalance()
      const creditAmount = response.data.credits
      setCredits(creditAmount) // Store'a güncel veriyi yaz
    } catch (error: any) {
      console.error('❌ Kredi bilgisi alınamadı, session verisi kullanılıyor:', error)
      // Hata durumunda 0 YAPMA, mevcut değeri koru (Session'dan gelen)
    } finally {
      setIsLoadingCredits(false)
    }
  }

  const handleSignOut = async () => {
    await signOut({ redirect: false })
    router.push('/')
  }

  const isGuest = !session
  const isAdmin = session?.user?.role === 'admin'

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-800 premium-glass">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href={isGuest ? "/" : "/dashboard"} className="flex items-center space-x-2">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-8 w-8 text-gold-500" />
              <span className="text-2xl font-bold premium-gradient-text">
                DentalUX
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {isGuest ? (
              // Guest Navigation
              <>
                <Link
                  href="/"
                  className="premium-nav-item"
                >
                  Ana Sayfa
                </Link>
                <Link
                  href="/auth/signin"
                  className="premium-btn-secondary"
                >
                  Giriş Yap
                </Link>
                <Link
                  href="/auth/register"
                  className="premium-btn-primary"
                >
                  Üye Ol
                </Link>
              </>
            ) : (
              // Authenticated Navigation
              <>
                <Link
                  href="/dashboard"
                  className="premium-nav-item flex items-center space-x-2"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/upload"
                  className="premium-nav-item flex items-center space-x-2"
                >
                  <Upload className="h-4 w-4" />
                  <span>Yükle</span>
                </Link>
                <Link
                  href="/gallery"
                  className="premium-nav-item flex items-center space-x-2"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Galeri</span>
                </Link>

                {/* Kredi Göstergesi */}
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-gold-500/20 to-gold-600/20 border border-gold-500/30">
                  <Coins className="h-4 w-4 text-gold-500" />
                  <span className="text-sm font-semibold text-gold-500">
                    {isLoadingCredits ? (
                      <span className="animate-pulse">...</span>
                    ) : (
                      credits.toLocaleString()
                    )}
                  </span>
                  <span className="text-xs text-gold-400">Kredi</span>
                </div>

                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="premium-nav-item flex items-center space-x-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-gold-500 to-gold-600 flex items-center justify-center">
                      {session.user?.image ? (
                        <img
                          src={session.user.image}
                          alt="Avatar"
                          className="w-8 h-8 rounded-full"
                        />
                      ) : (
                        <User className="h-4 w-4 text-neutral-950" />
                      )}
                    </div>
                    <span className="font-medium">{session.user?.name}</span>
                    <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  <AnimatePresence>
                    {isDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-0 mt-2 w-48 premium-card shadow-lg"
                      >
                        <div className="py-2">
                          <Link
                            href="/profile"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-neutral-300 hover:text-gold-500 hover:bg-neutral-800/50 transition-colors duration-300"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <User className="h-4 w-4" />
                            <span>Profil Ayarları</span>
                          </Link>
                          <Link
                            href="/credits"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-neutral-300 hover:text-gold-500 hover:bg-neutral-800/50 transition-colors duration-300"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <Coins className="h-4 w-4" />
                            <span>Kredi Yönetimi</span>
                          </Link>
                          <Link
                            href="/settings"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-neutral-300 hover:text-gold-500 hover:bg-neutral-800/50 transition-colors duration-300"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <Settings className="h-4 w-4" />
                            <span>Ayarlar</span>
                          </Link>
                          <hr className="my-2 border-neutral-800" />
                          <button
                            onClick={handleSignOut}
                            className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-neutral-800/50 transition-colors duration-300"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Çıkış Yap</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            {/* Mobile menu implementation can be added here */}
          </div>
        </div>
      </div>
    </header>
  )
}