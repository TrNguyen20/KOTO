const CACHE_VERSION = 'koto-pwa-v2';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const STATIC_ASSET_CACHE = `${CACHE_VERSION}-assets`;

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/images/koto_brand_emblem.jpg',
  '/images/tokyo_calligraphy_inkstone.jpg',
  '/images/tokyo_university_seminar.jpg',
  '/images/kissaten_interior_vignette.jpg',
  '/images/shinjuku_morning_commute.jpg',
  '/images/tanaka_profile_avatar.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== APP_SHELL_CACHE && k !== STATIC_ASSET_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function shouldBypassCache(url) {
  if (url.origin !== self.location.origin) {
    return true;
  }
  if (url.pathname.startsWith('/api/')) {
    return true;
  }
  if (url.pathname.startsWith('/_next/webpack-hmr')) {
    return true;
  }
  if (url.pathname.startsWith('/_next/image')) {
    return true;
  }
  return false;
}

function isHtmlResponse(response) {
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassCache(url)) {
    return;
  }

  // Document / app-shell navigations: network-first with cached shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && isHtmlResponse(response)) {
            const copy = response.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const direct = await caches.match(request);
          if (direct) return direct;
          const root = await caches.match('/');
          return (
            root ||
            new Response('Offline - KOTO App Shell Unavailable', {
              status: 503,
              statusText: 'Service Unavailable',
            })
          );
        })
    );
    return;
  }

  // Next.js JS/CSS chunks: strict network-first so dev/rebuild chunks never go stale,
  // never caching or serving HTML 404 pages to <script>/<link> tags.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(STATIC_ASSET_CACHE).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.ok && !isHtmlResponse(response)) {
            cache.put(request, response.clone());
            return response;
          }
          const cached = await cache.match(request);
          if (cached && !isHtmlResponse(cached)) {
            return cached;
          }
          if (isHtmlResponse(response)) {
            return Response.error();
          }
          return response;
        } catch {
          const cached = await cache.match(request);
          if (cached && !isHtmlResponse(cached)) {
            return cached;
          }
          return Response.error();
        }
      })
    );
    return;
  }

  // Static images, fonts & manifest: stale-while-revalidate with MIME guard
  const isStaticAsset =
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/manifest.webmanifest';

  if (isStaticAsset) {
    event.respondWith(
      caches.open(STATIC_ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && !isHtmlResponse(response)) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});
