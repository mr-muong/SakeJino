// What the slides of js/course-pptx.js and the games of js/pptx-games.js share (THIET-KE-POWERPOINT.md): the templates,
// how big a text gets, and the frame of a slide. The look follows the model deck "Unit 9 – Eating Out": a title at the
// top, rows of light cards with numbered circles, answers in a strong colour. Slides are 960 × 540 points.

// ───── templates: flat colours, shapes on the slide master ─────
// ink text · bg background · head titles · card white cards · accent, two, deep strong colours · on text on them · t1, t2 light cards
const T = (id, name, c, deco, num, font = 'Arial') => ({ id, name, font, ink: c[0], bg: c[1], head: c[2], card: c[3], accent: c[4], on: c[5], two: c[6], deep: c[7], t1: c[8], t2: c[9], deco, num });
export const TEMPLATES = [
  T('cam', ['Cam và xanh lá', 'Orange and green'], ['#1f2a24', '#ffffff', '#d9560b', '#ffffff', '#d9560b', '#ffffff', '#008f4c', '#0b4f35', '#ffefe3', '#e6f5ec'],
    [{ x: 0, y: 513, w: 960, h: 27, color: 'two' }, { x: 880, y: 513, w: 80, h: 27, color: 'accent' }], { y: 513, h: 27, color: 'on' }, 'Calibri'),
  T('xanh', ['Trời xanh', 'Blue sky'], ['#12304f', '#f1f8ff', '#0b57a8', '#ffffff', '#1f6fbd', '#ffffff', '#177a5e', '#0d3560', '#d5e8fc', '#d6f1e6'], [{ x: 0, y: 0, w: 22, h: 540, color: 'accent' }], { y: 512, h: 22, color: 'head' }),
  T('bang', ['Bảng lớp', 'Chalkboard'], ['#f3f7f2', '#24483d', '#ffe08a', '#1d3b32', '#ffe08a', '#24483d', '#a9e8c4', '#f3f7f2', '#315a4d', '#2c5364'],
    [{ x: 0, y: 0, w: 960, h: 10, color: 'accent' }, { x: 0, y: 530, w: 960, h: 10, color: 'accent' }, { x: 0, y: 0, w: 10, h: 540, color: 'accent' }, { x: 950, y: 0, w: 10, h: 540, color: 'accent' }], { y: 508, h: 20, color: 'head' }),
  T('vo', ['Trang vở', 'Notebook'], ['#2b2b3a', '#fffdf5', '#b3261e', '#ffffff', '#b3261e', '#ffffff', '#2c5d8f', '#2b2b3a', '#fbe3df', '#e2ebf5'],
    [...Array.from({ length: 11 }, (_, i) => ({ x: 0, y: 30 + i * 48, w: 960, h: 1.5, color: 't2' })), { x: 24, y: 0, w: 2.5, h: 540, color: 'accent' }], { y: 512, h: 22, color: 'head' }),
  T('la', ['Vườn lá', 'Garden'], ['#21401c', '#f3faec', '#2f7a23', '#ffffff', '#2f7a23', '#ffffff', '#b8500a', '#21401c', '#daf0ca', '#fde8d0'], [{ x: 0, y: 518, w: 960, h: 22, color: 'accent' }], { y: 518, h: 22, color: 'on' }),
  T('don', ['Đơn giản', 'Simple'], ['#1b2240', '#ffffff', '#1b2240', '#ffffff', '#4f5bd5', '#ffffff', '#0d7a5f', '#1b2240', '#e7eafd', '#dff5ee'], [{ x: 40, y: 520, w: 96, h: 6, color: 'accent' }], { y: 512, h: 22, color: 'head' }),
  T('toi', ['Nền tối', 'Dark'], ['#edf0ff', '#171b33', '#9ef0ff', '#1f2544', '#9ef0ff', '#171b33', '#ffd27a', '#edf0ff', '#262c50', '#373252'], [{ x: 0, y: 534, w: 960, h: 6, color: 'accent' }], { y: 510, h: 22, color: 'head' }),
];

// ───── on the school's own background the texts must suit the picture, not the template's own background ─────
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, k) => `#${rgb(a).map((v, i) => Math.round(v * (1 - k) + rgb(b)[i] * k).toString(16).padStart(2, '0')).join('')}`;
export const light = c => { const [r, g, b] = c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };   // 0 black … 1 white
const DARK = 0.18;   // below it white text reads better than black
const ONLIGHT = {   // the two dark templates on a light picture
  bang: { ink: '#24483d', bg: '#ffffff', head: '#1d6b4c', card: '#ffffff', accent: '#1d6b4c', on: '#ffffff', two: '#8f5a00', deep: '#24483d', t1: '#e3f2e9', t2: '#fdf0d0' },
  toi: { ink: '#171b33', bg: '#ffffff', head: '#2b4fae', card: '#ffffff', accent: '#2b4fae', on: '#ffffff', two: '#8f5a00', deep: '#171b33', t1: '#e4eafc', t2: '#fdeed6' },
};
export function suit(th, dark) {
  if (dark === light(rgb(th.bg)) < DARK) return th;
  if (!dark) return { ...th, ...ONLIGHT[th.id] };
  const bg = '#1c2130', up = c => blend(c, '#ffffff', 0.6);
  return { ...th, ink: '#f5f7fb', bg, head: up(th.accent), card: '#262c3e', accent: up(th.accent), on: bg, two: up(th.two), deep: '#f5f7fb', t1: blend(bg, th.accent, 0.25), t2: blend(bg, th.two, 0.25) };
}

// ───── how wide and high a text gets (an estimate, on the safe side) ─────
const width1 = ch => (/[iljtfrI.,:;'!|()\[\] ]/.test(ch) ? 0.31 : /[mwMW@%—…]/.test(ch) ? 0.88 : /[A-Z&]/.test(ch) ? 0.7 : ch.charCodeAt(0) > 0x2000 ? 1.1 : 0.557);
const wide = (s, size, bold) => { let w = 0; for (const ch of String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) w += width1(ch); return w * size * (bold ? 1.13 : 1.02); };
function linesOf(s, size, w, bold) {
  let n = 1, x = 0;
  const sp = wide(' ', size, bold);
  for (const word of String(s).split(' ')) {
    const l = wide(word, size, bold);
    if (x && x + sp + l > w) { n++; x = l; } else x += (x ? sp : 0) + l;
    if (l > w) { n += Math.ceil(l / w) - 1; x = l % w; }
  }
  return n;
}
const LINE = 1.22;
// a paragraph is a string, or pieces [text, { color, bold, size }] on one line of text
export const plain = p => (Array.isArray(p) ? p.map(x => x[0]).join('') : p);
export const heightOf = (paras, size, w, bold, gap = 0) => paras.reduce((h, p, i) => h + linesOf(plain(p), size, w, bold) * size * LINE + (i ? gap : 0), 0);
// the largest size from max down to min at which the text fits; 0 when it does not even at min
export function fit(paras, w, h, max, min, { bold = false, gap = 0 } = {}) {
  for (let s = max; s >= min; s--) if (heightOf(paras, s, w, bold, gap) <= h && paras.every(p => plain(p).split(' ').every(x => s <= min + 2 || wide(x, s, bold) <= w))) return s;
  return 0;
}

// ───── small helpers ─────
export const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
export const chunk = (a, n) => { const k = Math.ceil(a.length / n), out = []; let i = 0; for (let j = 0; j < k; j++) { const m = Math.ceil((a.length - i) / (k - j)); out.push(a.slice(i, i + m)); i += m; } return out; };
export const letter = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i];
export const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k]);
// only signs, no letters or digits: a picture (🍜), not a word
export const isPic = s => !!s && Array.from(s).length <= 6 && !/[0-9A-Za-z\u00c0-\u1ef9+\-=?]/.test(s) && /[\u2190-\u2bff\ud800-\udfff]/.test(s);
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const seedOf = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; };
// always the same mix for the same content, so the preview is the file; never the right order when there is another one
export function mix(list, seed) {
  const same = a => a.every((x, i) => x === list[i]);
  const r = rnd(seedOf(seed));
  for (let k = 0; k < 20; k++) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (!same(a)) return a;
  }
  return list.slice().reverse();
}
// "Mai: Hi. My name is Mai." -> [{ who, s }], [] when the text is not a talk (two speakers, each at least twice)
export function talkOf(text) {
  const rows = String(text || '').split('\n').map(clean).filter(Boolean).map(s => { const m = /^([A-Z\u00c0-\u1ef9][^:.!?]{0,18}):\s+(.+)$/.exec(s); return m ? { who: m[1], s: m[2] } : { who: '', s }; });
  const n = {}; rows.forEach(r => { if (r.who) n[r.who] = (n[r.who] || 0) + 1; });
  const names = Object.keys(n).filter(k => n[k] >= 2);
  if (names.length < 2) return { rows: [], names: [] };
  return { names, rows: rows.map(r => (names.includes(r.who) ? r : { who: '', s: r.who ? `${r.who}: ${r.s}` : r.s })) };
}

// ───── the frame of a slide ─────
export const X = 40, W = 880, TOP = 112, BOTTOM = 504;
export const LINE_SOFT = { color: 'two', w: 1.5, alpha: 0.35 };
// a box whose text takes the largest size that fits (o.size: a fixed one)
export function box(name, x, y, w, h, paras, o = {}) {
  const list = Array.isArray(paras) ? paras : [paras], pad = o.pad ?? 12, { max = 24, min = 10, ...rest } = o;
  return { name, x, y, w, h, pad, anchor: 'ctr', round: !!(o.fill || o.line) && !o.oval, paras: list.filter(p => p !== ''),
    size: o.size || fit(list, w - pad * 2 - (o.hang || 0), h - Math.min(pad, 8), max, min, { bold: o.bold, gap: o.gap }) || min, ...rest };
}
export const sizeFor = (texts, w, h, max, min, o = {}) => Math.min(max, ...texts.map(s => fit([s], w - (o.pad ?? 12) * 2, h - 8, max, min, o) || min));
export const dot = (name, x, y, d, s, color, o = {}) => ({ name, x, y, w: d, h: d, pad: 0, oval: true, fill: color, color: 'on', bold: true, align: 'ctr', anchor: 'ctr', size: Math.round(d * 0.48), paras: [s], ...o });
// left: where the title starts (further right when the school's own background has a logo in the corner)
export const heading = (left, title, sub) => [
  { title: true, name: 'Title', x: left, y: 14, w: 920 - left, h: 56, pad: 0, size: fit([title], 920 - left, 56, 34, 14, { bold: true }) || 14, bold: true, color: 'head', anchor: 'ctr', paras: [title] },
  ...(sub ? [{ name: 'Subtitle', x: left, y: 70, w: 920 - left, h: 32, pad: 0, size: fit([sub], 920 - left, 32, 21, 11, { bold: true }) || 11, bold: true, color: 'deep', anchor: 'ctr', paras: [sub] }] : [])];
// n equal rows between top and bottom, each at most `most` high
export function rows(n, { top = TOP, bottom = BOTTOM, gap = 12, most = 66 } = {}) {
  const h = Math.min(most, (bottom - top - gap * (n - 1)) / n);
  return Array.from({ length: n }, (_, i) => ({ y: top + i * (h + gap), h }));
}
export const tint = i => (i % 2 ? 't2' : 't1');
export const strong = i => (i % 2 ? 'two' : 'accent');
