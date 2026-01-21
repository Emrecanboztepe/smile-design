'use client'

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionText?: string
  onAction?: () => void
  className?: string
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionText,
  onAction,
  className = ""
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`text-center py-16 px-8 ${className}`}
    >
      {/* Premium Background Effect */}
      <div className="relative max-w-md mx-auto">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-yellow-500/5 to-amber-600/10 rounded-full blur-3xl"></div>
        
        {/* Icon Container */}
        <div className="relative mb-8">
          <div className="w-24 h-24 mx-auto bg-gradient-to-br from-amber-400/20 via-yellow-500/20 to-amber-600/20 rounded-full flex items-center justify-center border border-amber-500/30 backdrop-blur-sm">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-full flex items-center justify-center shadow-lg">
              <Icon className="h-8 w-8 text-black" />
            </div>
          </div>
          
          {/* Floating particles */}
          <div className="absolute top-4 left-8 w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
          <div className="absolute top-12 right-6 w-1 h-1 bg-yellow-500 rounded-full animate-pulse delay-500"></div>
          <div className="absolute bottom-8 left-12 w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse delay-1000"></div>
        </div>

        {/* Content */}
        <div className="relative space-y-4">
          <h3 className="text-2xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent">
            {title}
          </h3>
          
          <p className="text-neutral-400 text-lg leading-relaxed max-w-sm mx-auto">
            {description}
          </p>

          {/* Action Button */}
          {actionText && onAction && (
            <motion.button
              onClick={onAction}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="mt-8 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:via-yellow-600 hover:to-amber-700 text-black font-bold px-8 py-3 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl inline-flex items-center space-x-2"
            >
              <Icon className="h-5 w-5" />
              <span>{actionText}</span>
            </motion.button>
          )}
        </div>

        {/* Premium Glow Effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/5 to-transparent animate-pulse"></div>
      </div>
    </motion.div>
  )
}

// Preset configurations for common empty states
export const EmptyStatePresets = {
  noData: {
    title: "Henüz Veri Yok",
    description: "İlk verileriniz eklendiğinde burada görünecek"
  },
  noImages: {
    title: "İlk Gülüşünüzü Oluşturun",
    description: "Fotoğraf yükleyerek AI destekli gülüş analizinizi başlatın"
  },
  noHistory: {
    title: "Geçmiş İşlem Yok",
    description: "İşlemleriniz tamamlandıkça burada görünecek"
  },
  noResults: {
    title: "Sonuç Bulunamadı",
    description: "Arama kriterlerinizi değiştirerek tekrar deneyin"
  },
  noCredits: {
    title: "Kredi Gerekli",
    description: "Bu işlemi gerçekleştirmek için kredi satın alın"
  }
}