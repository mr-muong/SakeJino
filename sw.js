// Chạy ngoại tuyến cho Đảo Khám Phá.
// Khác với trang lớp 2C6: tải lỗi một file thì thử lại file đó, không xóa hết;
// khi có mạng luôn lấy bản mới ở nền, nên nội dung cập nhật mà không cần nút "nhận bản cập nhật".
const VERSION = 'dkp-v155';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/app.js', './js/boot.js', './js/talent/art.js', './js/talent/cube.js', './js/talent/cube-levels.js', './js/talent/cube-view.js', './js/talent/cube-solve.js', './js/talent/cube-help.js', './js/talent/cube-play.js', './js/talent/cube-race.js', './js/parents.js', './js/guide.js', './js/mic.js', './js/admin.js', './js/admin-import.js', './js/admin-tpl.js', './js/course-edit.js', './js/course-excel.js', './js/course-ppt.js', './js/course-pptx.js', './js/pptx.js', './js/pptx-kit.js', './js/pptx-games.js', './js/course-view.js', './js/course-xlsx.js', './js/course-from-school.js', './js/xlsx.js', './js/rooms.js', './js/speak-ui.js', './js/gradebook.js', './js/grade-calc.js', './js/shared-tpl.js', './js/teacher/index.js', './js/teacher/tests.js', './js/teacher/demo.js', './js/school/mix.js', './js/adult/shell.js', './js/adult/paths.js', './js/school/scan-import.js', './js/home.js', './js/cards.js', './js/cards-data.js', './js/collection.js', './js/gifts.js', './js/season.js', './js/admin-season.js', './js/account.js', './js/engine.js', './js/characters.js', './js/gen.js', './js/words.js', './js/levels.js', './js/store.js', './js/i18n.js', './js/sound.js', './js/speech-texts.js', './js/art.js',
  './js/school/index.js', './js/school/lop-2.js', './js/school/lop-3.js', './js/school/lop-3-ta.js', './js/school/lop-3-tv.js', './js/school/screens.js', './js/school/pics.js', './js/school/teach.js', './js/school/teach-lop2.js', './js/school/exam.js', './js/school/exam-gen.js', './js/school/photos.js', './js/school/solve.js', './js/school/course.js', './js/school/course-kit.js', './de-co/de.json',
  './js/zones/helpers.js', './js/zones/zone-01.js', './js/zones/zone-02.js', './js/zones/zone-03.js', './js/zones/zone-04.js', './js/zones/zone-05.js', './js/zones/zone-06.js', './js/zones/zone-07.js', './js/zones/zone-08.js', './js/zones/zone-09.js', './js/zones/zone-10.js', './js/zones/zone-11.js', './js/zones/zone-12.js',
  './js/games/balance.js', './js/games/bars.js', './js/games/box.js', './js/games/builder.js', './js/games/cashier.js', './js/games/cipher.js', './js/games/clock.js', './js/games/compass.js', './js/games/compound.js', './js/games/coord.js', './js/games/crossword.js', './js/games/fence.js', './js/games/fixsum.js', './js/games/gridword.js', './js/games/group.js', './js/games/guess.js', './js/games/index.js', './js/games/jigsaw.js', './js/games/jugs.js', './js/games/kit.js', './js/games/lab.js', './js/games/listen.js', './js/games/machine.js', './js/games/numword.js', './js/games/order.js', './js/games/pairs.js', './js/games/pattern.js', './js/games/pay.js', './js/games/piggy.js', './js/games/place.js', './js/games/punct.js', './js/games/pyramid.js', './js/games/rules.js', './js/games/secret.js', './js/games/shared.js', './js/games/signs.js', './js/games/sort.js', './js/games/sudoku.js', './js/games/vorder.js', './js/games/vread.js', './js/games/vsort.js', './js/games/vspell.js', './js/games/weigh.js', './js/games/polyline.js', './js/games/measure.js', './js/games/calendar.js', './js/games/chart.js', './js/games/chance.js', './js/games/shapes.js', './js/games/wordprob.js', './js/games/abc.js', './js/games/lines.js', './js/games/dayhours.js', './js/games/mtable.js', './js/games/num100.js', './js/games/sum3.js', './js/games/solids.js', './js/games/findx.js', './js/games/part.js', './js/games/math3.js', './js/games/own.js', './js/games/speak.js', './js/games/read.js', './js/games/write.js', './js/games/read-texts.js',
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
