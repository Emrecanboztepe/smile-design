import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

const handler = NextAuth({
  providers: [
    // Google OAuth - Sadece geçerli credentials varsa ekle
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_CLIENT_ID !== 'dummy' && process.env.GOOGLE_CLIENT_SECRET !== 'dummy' ? [
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      })
    ] : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Backend Login İsteği - API v1 Format
        try {
          // Docker ortamında internal URL (backend:8000) kullan, yoksa public URL
          const apiUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
          const loginUrl = `${apiUrl}/api/v1/auth/login`;

          console.log('🔍 Login attempt:', credentials.email);
          console.log('🔗 API URL:', loginUrl);

          const res = await fetch(loginUrl, {
            method: 'POST',
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
            headers: { "Content-Type": "application/json" }
          });

          const user = await res.json();

          console.log('📊 Login response status:', res.status);
          console.log('📊 Login response data:', user);

          // Eğer hata varsa null dön
          if (!res.ok || !user.access_token) {
            console.log('❌ Login failed:', user);
            return null;
          }

          console.log('✅ Login successful for:', user.user.email);

          // Backend'den gelen veriyi NextAuth User objesine eşle
          return {
            id: user.user.id.toString(),
            email: user.user.email,
            name: user.user.full_name,
            role: user.user.role,
            credits: user.user.credits,
            accessToken: user.access_token // KRİTİK NOKTA: Token burada yakalanıyor
          };
        } catch (error) {
          console.error('🚨 NextAuth login error:', error);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // İlk giriş anında user objesindeki token'ı JWT'ye aktar
      if (user) {
        token.accessToken = user.accessToken;
        token.id = user.id;
        token.role = user.role;
        token.credits = user.credits;
      }

      if (account?.provider === 'google' && user) {
        try {
          const apiUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
          const oauthUrl = `${apiUrl}/api/v1/auth/oauth/google`;

          const response = await fetch(oauthUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: user.email,
              full_name: user.name,
              avatar_url: user.image,
              provider: 'google',
            }),
          });

          if (response.ok) {
            const userData = await response.json();
            token.credits = userData.credits;
            token.role = userData.role;
            token.id = userData.user_id.toString();
            token.accessToken = userData.access_token; // Store the JWT token
          }
        } catch (error) {
          console.error('OAuth backend sync error:', error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      // Her session isteğinde JWT'deki token'ı Session'a aktar
      session.accessToken = token.accessToken as string;
      session.user.id = token.id as string;
      session.user.role = token.role as string;
      session.user.credits = token.credits as number;
      return session;
    }
  },
  pages: {
    signIn: '/auth/signin',
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // Update session every 24 hours
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
});

export { handler as GET, handler as POST };