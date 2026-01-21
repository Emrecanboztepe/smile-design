import NextAuth from "next-auth"

declare module "next-auth" {
  interface Session {
    accessToken?: string
    user: {
      id: string
      email: string
      name: string
      role: string
      credits: number
      image?: string
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: string
    credits: number
    accessToken?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    id?: string
    role?: string
    credits?: number
  }
}