import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function POST(req: NextRequest) {
    try {
        const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })

        if (!token) {
            return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 })
        }

        const formData = await req.formData()

        // Docker içindeki Backend URL'i
        const backendUrl = process.env.INTERNAL_API_URL || 'http://backend:8000'

        // Backend'e fetch isteği (formData ile)
        const response = await fetch(`${backendUrl}/api/v1/smile/generate-smile`, {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': `Bearer ${token.accessToken}`,
                // 'Content-Type': 'multipart/form-data', // fetch kendisi ayarlar boundary'i
            },
        })

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ detail: 'Backend Error' }))
            return NextResponse.json(errorData, { status: response.status })
        }

        const data = await response.json()
        return NextResponse.json(data)

    } catch (error: any) {
        console.error('Proxy Error:', error)
        return NextResponse.json({ detail: error.message || 'Proxy Failed' }, { status: 500 })
    }
}

export const config = {
    api: {
        bodyParser: false, // Next.js body parser'ı devre dışı bırak (FormData için) -> App Router'da gerek yok ama eskiden vardı.
    },
}
