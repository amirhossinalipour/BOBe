/* مسیر مطالعه — PWA service worker */
const VERSION = 'masir-study-v1.3.4';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const scopeUrl = self.registration.scope;
const localUrl = (path) => new URL(path, scopeUrl).href;
const CORE_FILES = [
  localUrl('./'),
  localUrl('./index.html'),
  localUrl('./manifest.webmanifest'),
  localUrl('./icons/icon-192.png'),
  localUrl('./icons/icon-512.png'),
  localUrl('./icons/maskable-512.png'),
  localUrl('./icons/apple-touch-icon.png')
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(CORE_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('masir-study-') && name !== SHELL_CACHE && name !== RUNTIME_CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      await cache.put(localUrl('./index.html'), response.clone());
    }
    return response;
  } catch (error) {
    return (await cache.match(request, { ignoreSearch: true }))
      || (await cache.match(localUrl('./')))
      || (await cache.match(localUrl('./index.html')))
      || new Response('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مسیر مطالعه</title><body style="font-family:Tahoma;direction:rtl;padding:2rem;background:#0b102b;color:white"><h2>فعلاً آفلاینی</h2><p>برای بازشدن مسیر مطالعه، یک بار در حالت آنلاین برنامه رو باز کن تا فایل‌ها ذخیره بشن.</p></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone()).catch(() => {});
    return response;
  }).catch(() => null);
  return cached || await network || Response.error();
}

async function cacheFontRequest(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type !== 'opaque') await cache.put(request, response.clone());
    return response;
  } catch (error) {
    return cached || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
      event.respondWith(cacheFontRequest(request));
    }
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
