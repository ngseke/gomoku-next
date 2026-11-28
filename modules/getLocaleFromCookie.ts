import { locales } from '@/i18n'
import { type Locale } from '@/types/Locale'
import { hasLocale } from 'next-intl'
import { cookies, headers } from 'next/headers'

function matchAcceptLanguage (acceptLanguage: string | null): Locale {
  const tags = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=')
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 }
    })
    .filter(({ tag }) => tag)
    .sort((a, b) => b.q - a.q)

  for (const { tag } of tags) {
    if (/^zh-(hant|tw|hk|mo)\b/.test(tag)) return 'zh-Hant'
    const language = tag.split('-')[0]
    if (hasLocale(locales, language)) return language
  }

  return undefined
}

/**
 * next-intl v4 only sets the `NEXT_LOCALE` cookie when the locale differs
 * from the one negotiated from `Accept-Language`, so fall back to that.
 */
export async function getLocaleFromCookie (): Promise<Locale> {
  const cookieLocale = (await cookies()).get('NEXT_LOCALE')?.value
  if (hasLocale(locales, cookieLocale)) return cookieLocale

  return matchAcceptLanguage((await headers()).get('Accept-Language'))
}
