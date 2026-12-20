/* مسیر مطالعه — static offline app shell. User records remain in browser storage. */
const VERSION = '2026-12-20-42';
const APP_CACHE = `masir-motalehe-app-${VERSION}`;
const FONT_CACHE = 'masir-motalehe-fonts-v1';
const APP_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css?v=2026-12-20-42',
  './assets/js/app.js?v=2026-12-20-42',
  './assets/images/study-vignette.webp',
  './assets/images/ibn-sina-user.webp',
  './assets/images/farhang-user.webp',
  './assets/images/rezvani-user.webp',
  './assets/images/jalal-user.webp',
  './assets/images/mullasadra-user.webp',
  './assets/images/philosophy-logic-user-logo.png',
  './assets/images/arabic-keffiyeh-agal-original.png',
  './assets/images/tabatabaei-user.webp',
  './assets/images/tahereh-user.webp',
  './assets/images/shamloo-user.webp',
  './assets/images/ferdowsi-nader-lanjani.webp',
  './assets/images/khayyam-nader-lanjani.webp',
  './assets/images/gharib-kharazmi-university.webp',
  './assets/images/barzegar-user.webp',
  './assets/data/scholar-sources.json',
  './assets/images/masir-splash.webp',
  './assets/images/masir-splash-wide.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.addAll(APP_ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([APP_CACHE, FONT_CACHE]);
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('masir-motalehe-') && !keep.has(name))
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    return (await cache.match(request)) ||
      (await cache.match(new URL('./index.html', self.registration.scope).href)) ||
      Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(APP_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function fontCacheFirst(request) {
  const cache = await caches.open(FONT_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return cached || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
      event.respondWith(fontCacheFirst(request));
    }
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (['style', 'script', 'image', 'font'].includes(request.destination) ||
      APP_ASSETS.some(asset => new URL(asset, self.registration.scope).href === request.url)) {
    event.respondWith(cacheFirst(request));
  }
});
