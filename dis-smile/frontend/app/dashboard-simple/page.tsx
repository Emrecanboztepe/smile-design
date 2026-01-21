'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function SimpleDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  if (status === 'loading') {
    return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">
      Yükleniyor...
    </div>
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <h1 className="text-4xl font-bold mb-8">🎉 Dashboard Çalışıyor!</h1>
      
      <div className="bg-neutral-800 p-6 rounded-lg mb-6">
        <h2 className="text-2xl mb-4">Session Bilgileri:</h2>
        <pre className="text-sm bg-neutral-900 p-4 rounded overflow-auto">
          {JSON.stringify(session, null, 2)}
        </pre>
      </div>
      
      <div className="space-y-4">
        <button 
          onClick={() => router.push('/dashboard')}
          className="bg-blue-500 hover:bg-blue-600 px-6 py-3 rounded-lg"
        >
          Normal Dashboard'a Git
        </button>
        
        <button 
          onClick={() => fetch('/api/auth/signout', { method: 'POST' }).then(() => router.push('/auth/signin'))}
          className="bg-red-500 hover:bg-red-600 px-6 py-3 rounded-lg ml-4"
        >
          Çıkış Yap
        </button>
      </div>
    </div>
  )
}