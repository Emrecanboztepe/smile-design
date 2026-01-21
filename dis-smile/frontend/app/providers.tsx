'use client'

import { SessionProvider } from 'next-auth/react'
import { Toaster } from 'react-hot-toast'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#171717',
            color: '#fff',
            border: '1px solid #404040',
            borderRadius: '8px',
          },
          success: {
            iconTheme: {
              primary: '#f59e0b',
              secondary: '#171717',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#171717',
            },
          },
        }}
      />
    </SessionProvider>
  )
}