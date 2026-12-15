// A writing board under a written test question: the child writes the answer here with a finger or a pencil instead of
// on paper. Lined like a Vietnamese 'ô li' exercise book. On leaving the question the board becomes a picture that is
// sent like a photo of a paper answer (photos.js), so parents / the teacher mark it in the same place.
// The strokes are kept as points relative to the board's width: undo, turning the device and the picture all redraw them.
import { t, addText } from '../i18n.js';
import { sfx } from '../sound.js';

addText({
  padWrite: ['Con làm bài vào bảng dưới đây. Bài tự gửi cho Ba Mẹ khi con sang câu khác hoặc nộp bài.', 'Write your answer on the board below. It goes to your parents when you move on or hand in.'],
  padBoard: ['Bảng làm bài', 'Answer board'],
  padPen: ['Bút {c}', '{c} pen'],
  padBlack: ['đen', 'Black'], padBlue: ['xanh', 'Blue'], padRed: ['đỏ', 'Red'],
  padErase: ['Tẩy', 'Eraser'],
  padUndo: ['Hoàn tác', 'Undo'],
  padClear: ['Xoá hết', 'Clear all'],
  padClearAsk: ['Xoá hết bài trên bảng để viết lại?', 'Clear the board and start again?'],
  padMore: ['Thêm chỗ viết', 'More room'],
  padOr: ['Hoặc làm trên giấy rồi chụp ảnh:', 'Or write on paper and take a photo:'],
});

const PENS = [['#1b1f2a', 'padBlack'], ['#1d4ed8', 'padBlue'], ['#d32f2f', 'padRed']];
const START_H = 0.6, MORE_H = 0.35, MAX_H = 2.4;   // board height as a part of its width
const PEN_W = 0.0045, ERASE_W = 0.035;             // line widths as a part of the width
const ROWS = 56;                                   // small 'li' lines across the width (a big square = 4 of them)
const OUT_W = 1100;                                // width of the picture that is sent

export const newPad = () => ({ strokes: [], h: START_H, c: 0, erase: false, dirty: false });
export const padEmpty = p => !p || !p.strokes.some(s => !s.e);

// the 'ô li' lines: light lines every small step, darker every big square, upright lines every big square
function lines(g, w, h) {
  const s = w / ROWS;
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.lineWidth = Math.max(1, w / 1400);
  for (let i = 1, y = s; y < h; i++, y += s) {
    g.strokeStyle = i % 4 ? '#dfe4ee' : '#9fb0d0';
    g.beginPath(); g.moveTo(0, Math.round(y) + 0.5); g.lineTo(w, Math.round(y) + 0.5); g.stroke();
  }
  g.strokeStyle = '#b8c4dc';
  for (let x = s * 4; x < w; x += s * 4) { g.beginPath(); g.moveTo(Math.round(x) + 0.5, 0); g.lineTo(Math.round(x) + 0.5, h); g.stroke(); }
  g.strokeStyle = '#e9a3a3';   // the red margin line
  g.beginPath(); g.moveTo(Math.round(s * 4) + 0.5, 0); g.lineTo(Math.round(s * 4) + 0.5, h); g.stroke();
}
// the strokes, drawn on their own layer (the eraser takes ink away, not the lines)
function ink(g, p, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of p.strokes) {
    g.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    g.strokeStyle = s.e ? '#000' : PENS[s.c][0]; g.lineWidth = (s.e ? ERASE_W : PEN_W) * w;
    const q = s.pts;
    g.beginPath(); g.moveTo(q[0] * w, q[1] * w);
    if (q.length === 2) g.lineTo(q[0] * w + 0.01, q[1] * w);
    for (let i = 2; i < q.length; i += 2) g.lineTo(q[i] * w, q[i + 1] * w);
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
}

export function padHtml(p) {
  return `<div class="pad" data-pad>
    <p class="co-paper">✍️ ${t('padWrite')}</p>
    <div class="pad-bar">
      ${PENS.map(([c, k], i) => `<button class="art-pen ${!p.erase && p.c === i ? 'on' : ''}" data-pen="${i}" style="--pc:${c}" aria-label="${t('padPen', { c: t(k) })}"></button>`).join('')}
      <button class="art-pen erase ${p.erase ? 'on' : ''}" data-pen="e" aria-label="${t('padErase')}">🧽</button>
      <button class="btn" data-pad-undo>↶ ${t('padUndo')}</button>
      <button class="btn" data-pad-clear>🗑️ ${t('padClear')}</button>
    </div>
    <div class="pad-box" style="--ph:${p.h}"><canvas class="pad-bg" aria-hidden="true"></canvas><canvas class="pad-ink" aria-label="${t('padBoard')}"></canvas></div>
    ${p.h < MAX_H ? `<button class="btn pad-more" data-pad-more>＋ ${t('padMore')}</button>` : ''}
  </div>`;
}

// Wire a board drawn by padHtml; returns a function that unhooks it
export function bindPad(root, p, changed = () => {}) {
  const box = root.querySelector('.pad-box'), bg = root.querySelector('.pad-bg'), cv = root.querySelector('.pad-ink');
  const gb = bg.getContext('2d'), g = cv.getContext('2d');
  let W = 0;
  const draw = () => {
    const r = box.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    W = r.width;
    if (!W) return;
    for (const c of [bg, cv]) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    gb.setTransform(dpr, 0, 0, dpr, 0, 0); lines(gb, r.width, r.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); ink(g, p, r.width);
  };
  // a narrow phone: a fresh board starts at least 300 px tall (as a part of the width, like every board)
  const w0 = box.getBoundingClientRect().width;
  if (w0 && !p.strokes.length && w0 * p.h < 300) { p.h = Math.min(MAX_H, 300 / w0); box.style.setProperty('--ph', p.h); }
  const ro = new ResizeObserver(draw); ro.observe(box);
  draw();
  let cur = null;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / W, (e.clientY - r.top) / W]; };
  const seg = (s, i) => {   // draw just the newest piece of a stroke
    const q = s.pts;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    g.strokeStyle = s.e ? '#000' : PENS[s.c][0]; g.lineWidth = (s.e ? ERASE_W : PEN_W) * W;
    g.beginPath(); g.moveTo(q[i - 2] * W, q[i - 1] * W); g.lineTo(q[i] * W, q[i + 1] * W); g.stroke();
    g.globalCompositeOperation = 'source-over';
  };
  const down = e => {
    if (e.button > 0 || !W) return;
    e.preventDefault(); cv.setPointerCapture?.(e.pointerId);
    const [x, y] = at(e);
    cur = { c: p.c, e: p.erase, pts: [x, y] };
    p.strokes.push(cur); p.dirty = true;
    seg({ ...cur, pts: [x, y, x + 0.0002, y] }, 2);
  };
  const move = e => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = at(ev), q = cur.pts;
      if (Math.abs(x - q[q.length - 2]) + Math.abs(y - q[q.length - 1]) < 0.0015) continue;
      q.push(x, y); seg(cur, q.length - 2);
    }
  };
  const up = () => { if (cur) { cur = null; changed(); } };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const click = ev => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.pen != null) {
      p.erase = b.dataset.pen === 'e'; if (!p.erase) p.c = +b.dataset.pen; sfx.tap();
      root.querySelectorAll('.pad-bar .art-pen').forEach(x => x.classList.toggle('on', x === b));
    } else if (b.hasAttribute('data-pad-undo')) {
      if (p.strokes.pop()) { p.dirty = true; sfx.tap(); draw(); changed(); }
    } else if (b.hasAttribute('data-pad-clear')) {
      if (p.strokes.length && confirm(t('padClearAsk'))) { p.strokes = []; p.dirty = true; draw(); changed(); }
    } else if (b.hasAttribute('data-pad-more')) {
      p.h = Math.min(MAX_H, p.h + MORE_H); box.style.setProperty('--ph', p.h); sfx.tap();
      if (p.h >= MAX_H) b.remove();
    }
  };
  root.addEventListener('click', click);
  return () => { ro.disconnect(); root.removeEventListener('click', click); };
}

// The board as a JPEG Blob (made at once, without waiting: the picture must be ready when the test is handed in).
// Only the part that has writing is kept (down to the last line written, never shorter than the starting board).
export function padBlob(p) {
  if (padEmpty(p)) return null;
  let bottom = 0;
  for (const s of p.strokes) if (!s.e) for (let i = 1; i < s.pts.length; i += 2) bottom = Math.max(bottom, s.pts[i]);
  const hr = Math.min(p.h, Math.max(START_H, bottom + 0.06));
  const w = OUT_W, h = Math.round(w * hr);
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const layer = document.createElement('canvas'); layer.width = w; layer.height = h;
  const go = out.getContext('2d'); lines(go, w, h);
  ink(layer.getContext('2d'), p, w);
  go.drawImage(layer, 0, 0);
  const url = out.toDataURL('image/jpeg', 0.72), bin = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: 'image/jpeg' });
}
