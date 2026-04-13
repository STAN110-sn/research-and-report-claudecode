import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { locales, defaultLocale } from '@/i18n/config'

const publicPaths = ['/login', '/register', '/dev-login']

export default auth((req) => {
  const { pathname } = req.nextUrl
  const session = req.auth

  const localeCookie = req.cookies.get('NEXT_LOCALE')?.value
  const locale = locales.includes(localeCookie as (typeof locales)[number])
    ? localeCookie!
    : defaultLocale

  // Redirect root
  if (pathname === '/') {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, req.url))
  }

  // Ensure locale prefix
  const pathnameHasLocale = locales.some(
    (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
  )
  if (!pathnameHasLocale) {
    return NextResponse.redirect(new URL(`/${locale}${pathname}`, req.url))
  }

  const pathLocale = pathname.split('/')[1] as (typeof locales)[number]
  const pathWithoutLocale = pathname.replace(`/${pathLocale}`, '') || '/'

  const isPublicPath = publicPaths.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(p + '/')
  )

  if (!isPublicPath && !session) {
    // Dev mode: redirect to auto-login endpoint instead of login page
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.redirect(new URL(`/${locale}/dev-login`, req.url))
    }
    return NextResponse.redirect(new URL(`/${locale}/login`, req.url))
  }

  if (isPublicPath && session && !pathWithoutLocale.startsWith('/dev-login')) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, req.url))
  }

  const response = NextResponse.next()
  if (pathLocale && pathLocale !== localeCookie) {
    response.cookies.set('NEXT_LOCALE', pathLocale, { path: '/', maxAge: 365 * 24 * 60 * 60 })
  }
  return response
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
