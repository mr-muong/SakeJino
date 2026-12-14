// Start-up rescue (classic script, old-browser safe; the page's CSP allows only files of the site, no inline script).
// If the app has not replaced "Đang tải…" after a while, a broken offline copy (e.g. old and new files mixed after an
// update, or a file stored while the server was down) is the usual cause: clear the offline copy and load again, once;
// if that does not help, show a button that does the same.
(function () {
  var WAIT = 9000, KEY = 'dkp-boot-fix';
  function stuck() { var a = document.getElementById('app'); return !!a && /Đang tải/.test(a.textContent || ''); }
  function wipe(done) {
    var jobs = [];
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) { /* ignore */ }
    try { if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) { /* ignore */ }
    Promise.all(jobs).then(done, done);
  }
  function reload() { location.reload(); }
  function offer() {
    var a = document.getElementById('app'); if (!a) return;
    a.innerHTML = '<div style="max-width:420px;margin:3rem auto;padding:1.2rem;text-align:center;font:16px system-ui,sans-serif">' +
      '<p><b>Trang chưa tải xong.</b><br>The page did not finish loading.</p>' +
      '<p style="color:#555">Bấm nút dưới để xoá bản lưu cũ trên máy và tải lại (tài khoản, sao và tiến độ vẫn giữ trên máy chủ).</p>' +
      '<button id="dkp-fix" style="font:inherit;padding:.7em 1.2em;border-radius:12px;border:0;background:#0B44AE;color:#fff;cursor:pointer">Sửa lỗi tải trang / Fix loading</button></div>';
    document.getElementById('dkp-fix').onclick = function () { this.disabled = true; wipe(reload); };
  }
  setTimeout(function () {
    if (!stuck()) { try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } return; }
    var tried = false;
    try { tried = sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, '1'); } catch (e) { tried = true; }
    if (tried) offer(); else wipe(reload);
  }, WAIT);
})();
