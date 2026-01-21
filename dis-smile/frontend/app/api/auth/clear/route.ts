import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    // Tüm auth cookie'lerini temizle
    const response = NextResponse.json({ success: true, message: 'Session cleared' })
    
    // NextAuth cookie'lerini temizle
    const cookiesToClear = [
      'next-auth.session-token',
      'next-auth.csrf-token', 
      '__Secure-next-auth.session-token',
      '__Host-next-auth.csrf-token'
    ]
    
    cookiesToClear.forEach(cookieName => {
      response.cookies.set(cookieName, '', {
        expires: new Date(0),
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      })
    })
    
    return response
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to clear session' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return POST(request)
}