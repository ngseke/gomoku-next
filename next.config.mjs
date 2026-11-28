import createNextIntlPlugin from 'next-intl/plugin'

const { projectId } = JSON.parse(process.env.NEXT_PUBLIC_FIREBASE_CONFIG)

const withNextIntl = createNextIntlPlugin('./i18n.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Not using next/image; disable /_next/image to reduce attack surface
  images: { unoptimized: true },
  async rewrites () {
    return [
      {
        source: '/__/auth/:path*',
        destination: `https://${projectId}.firebaseapp.com/__/auth/:path*`,
      },
    ]
  },
}

export default withNextIntl(nextConfig)
