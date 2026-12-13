// Chạy ngoại tuyến cho Đảo Khám Phá.
// Khác với trang lớp 2C6: tải lỗi một file thì thử lại file đó, không xóa hết;
// khi có mạng luôn lấy bản mới ở nền, nên nội dung cập nhật mà không cần nút "nhận bản cập nhật".
const VERSION = 'dkp-v5';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/app.js', './js/account.js', './js/engine.js', './js/characters.js', './js/gen.js', './js/mini.js', './js/games.js', './js/words.js', './js/vietnamese.js', './js/grid.js', './js/games2.js', './js/levels.js', './js/store.js', './js/i18n.js', './js/sound.js', './js/art.js',
  './icons/icon.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];

async function fetchRetry(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { cache: 'reload' });
      if (r.ok) return r;
    } catch { /* thử lại */ }
    await new Promise(res => setTimeout(res, 500 * (i + 1)));
  }
  return null;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(FILES.map(async f => {
      const r = await fetchRetry(f);
      if (r) await cache.put(f, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Có mạng: lấy bản mới nhất (và lưu lại). Mất mạng hoặc mạng chậm quá 3 giây: dùng bản đã lưu.
// Nhờ vậy mỗi lần cập nhật từ GitHub, con mở trang là thấy ngay bản mới.
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return; // account data: always live
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const slot = req.mode === 'navigate' ? './index.html' : req;
    const fresh = fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(slot, r.clone());
      return r;
    });
    const timeout = new Promise(res => setTimeout(res, 3000, null));
    try {
      const r = await Promise.race([fresh, timeout]);
      if (r && r.ok) return r;
    } catch { /* mất mạng */ }
    const cached = await cache.match(slot, { ignoreSearch: true });
    if (cached) return cached;
    try { return await fresh; } catch {
      return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
