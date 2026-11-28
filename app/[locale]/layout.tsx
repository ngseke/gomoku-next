import type { Metadata } from 'next'
import '../globals.css'
import { Providers } from '@/providers/Providers'
import { config } from '@fortawesome/fontawesome-svg-core'
import '@fortawesome/fontawesome-svg-core/styles.css'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/routing'
import { cn } from '@/modules/cn'
import { fontVariables } from './fonts'

config.autoAddCss = false

export const metadata: Metadata = {
  title: 'Gomoku Next',
  description: 'Gomoku Next',
}

export default async function RootLayout ({ children, params }: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  const messages = await getMessages()

  return (
    <html suppressHydrationWarning lang={locale}>
      <body
        className={cn(
          fontVariables,
          'font-sans',
          {
            'font-sans-ja': locale === 'ja',
          },
        )}
      >
        <Providers>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <div className="h-full">
              {children}
            </div>
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  )
}
