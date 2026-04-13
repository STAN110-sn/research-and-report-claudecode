import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { locales, defaultLocale } from '@/i18n/request'

const publicPaths = ['/login', '/register']

export default auth((req) => {
  const { pathname } = req.nextUrl
  const session = req.auth

  // Detect locale from cookie or accept-language
  const localeCookie = req.cookies.get('NEXT_LOCALE')?.value
  const locale = locales.includes(localeCookie as (typeof locales)[number])
    ? localeCookie!
    : defaultLocale

  // Redirect root to locale path
  if (pathname === '/') {
    return NextResponse.redirect(new URL(`/${locale}/${session ? 'dashboard' : 'login'}`, req.url))
  }

  // Check if path has a locale prefix
  const pathnameHasLocale = locales.some(
    (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
  )

  if (!pathnameHasLocale) {
    return NextResponse.redirect(new URL(`/${locale}${pathname}`, req.url))
  }

  // Extract locale from path
  const pathLocale = pathname.split('/')[1] as (typeof locales)[number]
  const pathWithoutLocale = pathname.replace(`/${pathLocale}`, '') || '/'

  // Protect dashboard routes
  const isPublicPath = publicPaths.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(p + '/')
  )

  if (!isPublicPath && !session) {
    return NextResponse.redirect(new URL(`/${locale}/login`, req.url))
  }

  if (isPublicPath && session) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, req.url))
  }

  const response = NextResponse.next()
  // Set locale cookie if changed
  if (pathLocale && pathLocale !== localeCookie) {
    response.cookies.set('NEXT_LOCALE', pathLocale, { path: '/', maxAge: 365 * 24 * 60 * 60 })
  }
  return response
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
