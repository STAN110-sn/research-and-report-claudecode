import NextAuth from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import Google from 'next-auth/providers/google'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@rnr/database'
import { loginSchema } from '@rnr/shared'

const DEV_USER = {
  id: 'dev-user-id',
  email: 'dev@localhost',
  name: 'Dev User',
  image: null,
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // DB adapter is skipped in dev mode to avoid needing a real database
  ...(process.env.NODE_ENV !== 'development' && {
    adapter: PrismaAdapter(prisma),
  }),
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // Dev mode: accept any credentials → instant login
        if (process.env.NODE_ENV === 'development') {
          return {
            ...DEV_USER,
            email: (credentials?.email as string) || DEV_USER.email,
            name: (credentials?.email as string)?.split('@')[0] || DEV_USER.name,
          }
        }

        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        })
        if (!user?.passwordHash) return null

        const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash)
        if (!isValid) return null

        return { id: user.id, email: user.email, name: user.name, image: user.image }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id ?? DEV_USER.id
      }
      return token
    },
    session({ session, token }) {
      if (token.id) {
        session.user.id = token.id as string
      }
      return session
    },
  },
})
