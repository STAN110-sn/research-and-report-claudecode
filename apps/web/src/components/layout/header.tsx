'use client'

import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { locales } from '@/i18n/request'
import type { Locale } from '@/i18n/request'

interface HeaderProps {
  locale: string
  userName?: string | null
  userImage?: string | null
}

export default function Header({ locale, userName, userImage }: HeaderProps) {
  const t = useTranslations()
  const pathname = usePathname()
  const router = useRouter()

  const switchLocale = (newLocale: Locale) => {
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`)
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${365 * 24 * 60 * 60}`
    router.push(newPath)
  }

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <div />
      <div className="flex items-center gap-4">
        {/* Locale switcher */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          {locales.map((l) => (
            <button
              key={l}
              onClick={() => switchLocale(l)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                l === locale ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {l === 'ja' ? '日本語' : 'EN'}
            </button>
          ))}
        </div>

        {/* User avatar */}
        <div className="flex items-center gap-2">
          {userImage ? (
            <img src={userImage} alt={userName ?? ''} className="w-8 h-8 rounded-full" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
              {userName?.charAt(0).toUpperCase() ?? 'U'}
            </div>
          )}
          <span className="text-sm text-gray-700 hidden md:block">{userName}</span>
        </div>
      </div>
    </header>
  )
}
