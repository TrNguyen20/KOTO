import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#9E2F26',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'KOTO (言登) — Japanese Language Mastery Ecosystem',
  description:
    'An editorial Japanese language learning workspace covering JLPT N5–N1, kanji intelligence, grammar studio, listening & shadowing lab, and an adaptive AI Sensei tutor.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KOTO (言登)',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'KOTO (言登) — Japanese Language Mastery Ecosystem',
    description:
      'An editorial Japanese language learning workspace covering JLPT N5–N1, kanji intelligence, grammar studio, listening & shadowing lab, and an adaptive AI Sensei tutor.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KOTO (言登) — Japanese Language Mastery Ecosystem',
    description:
      'An editorial Japanese language learning workspace covering JLPT N5–N1, kanji intelligence, grammar studio, listening & shadowing lab, and an adaptive AI Sensei tutor.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        className="bg-surface text-on-surface antialiased selection:bg-primary-fixed selection:text-on-primary-fixed"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
