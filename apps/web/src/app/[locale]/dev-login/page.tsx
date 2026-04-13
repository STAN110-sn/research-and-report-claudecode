'use client'

import { useEffect } from 'react'
import { signIn } from 'next-auth/react'
import { useParams } from 'next/navigation'

// Dev-only: automatically signs in with a mock user and redirects to dashboard.
// This page is only reachable in NODE_ENV=development.
export default function DevLoginPage() {
  const params = useParams()
  const locale = params.locale as string

  useEffect(() => {
    signIn('credentials', {
      email: 'dev@localhost',
      password: 'dev',
      callbackUrl: `/${locale}/dashboard`,
      redirect: true,
    })
  }, [locale])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-gray-500">Dev mode: signing in automatically...</p>
      </div>
    </div>
  )
}
