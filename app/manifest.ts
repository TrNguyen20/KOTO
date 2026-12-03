import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'KOTO (言登) — Làm chủ Tiếng Nhật JLPT N5–N1',
    short_name: 'KOTO',
    description:
      'Ứng dụng học tiếng Nhật Minna no Nihongo N5–N1 với thẻ SRS SM-2, KanjiVG, AI Sensei và hỗ trợ học offline.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F7F3EB',
    theme_color: '#9E2F26',
    categories: ['education', 'productivity'],
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
