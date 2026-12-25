/* SUNDAY EDIT — 베타 PWA 서비스 워커
 * - 정적 이미지·아이콘·Next 빌드 자산은 캐시 우선(cache-first)
 * - 페이지 이동은 네트워크 우선, 오프라인일 때 캐시된 '/' 로 폴백
 * - /api/* 는 항상 네트워크 (날씨·AI 변환은 캐시하지 않음)
 */
const CACHE_NAME = 'sunday-edit-v5';

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/images/mon.jpg',
  '/images/tue.jpg',
  '/images/wed.jpg',
  '/images/thu.jpg',
  '/images/fri.jpg',
  '/images/sat.jpg',
  '/images/sun.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // 항상 네트워크

  // 페이지 이동: 네트워크 우선 → 실패 시 캐시된 앱 셸
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/').then((hit) => hit || caches.match(req)))
    );
    return;
  }

  // 정적 자산: 캐시 우선 → 없으면 받아서 캐시
  const isStatic =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.json';

  if (isStatic) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req)
            .then((res) => {
              if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
              }
              return res;
            })
            .catch(() => hit)
      )
    );
  }
});
