// Photos of written answers (THIET-KE-TAI-KHOAN.md, đợt 3). The child photographs the paper answer of a written
// question; a parent (or the teacher of a linked class) looks at it while marking (server/photos.mjs).
// The photo is made small on the device first: longest side 1400 px, grey with more contrast (handwriting stays clear),
// JPEG 60 % -> about 60-120 KB instead of 3-5 MB. It waits in this device's IndexedDB until the server has it, so a
// test done without network sends its photos later.
const MAX_SIDE_GREY = 1400, QUALITY = 0.6;
const DB = 'dkp-photos', STORE = 'queue';
const urls = new Map();   // photo id -> a local object URL (this device took it)

export const newPhotoId = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
export const photoSrc = id => urls.get(id) || `/api/photos/${id}`;

// a picture file from the camera -> a small grey JPEG Blob (color: a gift's picture keeps its colours, 900 px)
export async function shrink(file, { color = false } = {}) {
  const MAX_SIDE = color ? 900 : MAX_SIDE_GREY;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);   // (browsers turn the photo the right way up from its EXIF)
    if (color) return await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('jpeg'))), 'image/jpeg', 0.75));
    const d = g.getImageData(0, 0, w, h), p = d.data;
    // grey, then stretch the levels between the darkest and lightest 1 % (paper white, ink dark)
    const hist = new Uint32Array(256);
    for (let i = 0; i < p.length; i += 4) { const y = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = y; hist[y]++; }
    const cut = (w * h) / 100;
    let lo = 0, hi = 255;
    for (let s = 0; lo < 255 && (s += hist[lo]) < cut;) lo++;
    for (let s = 0; hi > 0 && (s += hist[hi]) < cut;) hi--;
    const span = Math.max(40, hi - lo);
    for (let i = 0; i < p.length; i += 4) { const y = Math.max(0, Math.min(255, ((p[i] - lo) * 255) / span)); p[i] = p[i + 1] = p[i + 2] = y; }
    g.putImageData(d, 0, 0);
    return await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('jpeg'))), 'image/jpeg', QUALITY));
  } finally { URL.revokeObjectURL(url); }
}

// ── the waiting photos (IndexedDB) ──
function idb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function tx(mode, fn) {
  const db = await idb();
  return new Promise((ok, no) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE), r = fn(st);
    t.oncomplete = () => { db.close(); ok(r?.result); }; t.onerror = () => { db.close(); no(t.error); };
  });
}
const putQ = item => tx('readwrite', st => st.put(item));
const dropQ = id => tx('readwrite', st => st.delete(id));
const allQ = () => tx('readonly', st => st.getAll());

async function upload(it) {
  const qs = new URLSearchParams({ kid: it.kid, exam: it.exam, att: it.att, q: it.q });
  const r = await fetch(`/api/photos/${it.id}?${qs}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'image/jpeg' }, body: it.blob });
  if (r.ok) return 'ok';
  const j = await r.json().catch(() => ({}));
  // the server will never take it (too big, account full, kid gone): stop trying; anything else: later
  return ['photo_quota', 'too_big', 'too_many', 'bad_photo', 'no_kid', 'taken'].includes(j.error) ? j.error : 'later';
}

// Keep a new photo and send it (now, or when the network is back). Returns the server's 'no' reason if any.
// (replace: the id of an older picture of the same answer board, taken away first so it does not count twice)
export async function addPhoto({ id, kid, exam, att, q, blob, replace }) {
  urls.set(id, URL.createObjectURL(blob));
  if (sessionStorage.getItem('dkp.view')) return '';   // the admin's 'view as a kid': shown here, never sent
  if (replace) await removePhoto(replace);
  const it = { id, kid, exam, att, q, blob, at: Date.now() };
  try { await putQ(it); } catch { /* private mode: just try now */ }
  let res = 'later';
  try { res = await upload(it); } catch { /* offline */ }
  if (res !== 'later') dropQ(id).catch(() => {});
  return res === 'ok' || res === 'later' ? '' : res;
}
export async function removePhoto(id) {
  const u = urls.get(id); if (u) URL.revokeObjectURL(u);
  urls.delete(id);
  await dropQ(id).catch(() => {});
  await fetch(`/api/photos/${id}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
}
// send what is still waiting (page start, network back)
let busy = false;
export async function flushPhotos() {
  if (busy || typeof indexedDB === 'undefined') return;
  busy = true;
  try {
    for (const it of await allQ()) {
      if (!urls.has(it.id)) urls.set(it.id, URL.createObjectURL(it.blob));
      let res = 'later';
      try { res = await upload(it); } catch { break; }   // offline: the rest later too
      if (res !== 'later' || Date.now() - it.at > 30 * 86400000) await dropQ(it.id);
    }
  } catch { /* no IndexedDB */ } finally { busy = false; }
}
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flushPhotos());
  setTimeout(() => flushPhotos(), 4000);
}

// Small pictures of a question's photos; a tap opens the photo big
export const thumbsHtml = (ids, { edit = false } = {}) => (ids || []).map(id => `<span class="co-ph">
  <a href="${photoSrc(id)}" target="_blank" rel="noopener"><img src="${photoSrc(id)}" alt="📷" loading="lazy"></a>
  ${edit ? `<button class="co-phx" data-phx="${id}" aria-label="✕">✕</button>` : ''}</span>`).join('');
