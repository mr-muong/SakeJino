// Word groups ('wgroup'): a test question where the child drags words into groups (từ chỉ sự vật / hoạt động / đặc điểm…).
//   src 'list'     - "Xếp các từ sau vào hai nhóm: con diều, chẻ, …": the words are cards; marked by the page
//   src 'text'     - "Tìm trong bài và viết lại: 2 từ chỉ sự vật, 2 từ chỉ hoạt động": words dragged out of the reading
//   src 'sentence' - "Viết lại 2 từ chỉ hoạt động có trong câu sau: …": words dragged out of that sentence
// Built from a written ('manual') question whose prompt and model answer read as one (wgroupOf); anything else stays written.
// Two words next to each other dropped in the same group join into one ("hộp" + "bút" → "hộp bút").
// The model answer of a 'find' question lists examples only: a word in it is right, a word in another group's list is
// wrong, any other word waits for a grown-up's ✅ / ❌ (the mark string: one '1' / '0' per such word, in order).
// No DOM here except the html helpers; the exam page wires the drag (games/kit.js dragDrop).
import { t, addText } from '../i18n.js';
import { sfx } from '../sound.js';

addText({
  wgList: ['Kéo từng thẻ chữ vào đúng nhóm (hoặc chạm thẻ rồi chạm nhóm).', 'Drag each word card into its group (or tap the card, then the group).'],
  wgText: ['Kéo chữ trong bài đọc ở trên vào đúng nhóm (hoặc chạm chữ rồi chạm nhóm). Hai chữ liền nhau thả vào cùng nhóm thành một từ, như "hộp bút".',
    'Drag words from the reading above into the right group (or tap a word, then the group). Two words side by side in one group make one word.'],
  wgSent: ['Kéo chữ trong câu vào nhóm (hoặc chạm chữ rồi chạm nhóm). Hai chữ liền nhau thả vào cùng nhóm thành một từ.',
    'Drag words of the sentence into the group (or tap a word, then the group). Two words side by side make one word.'],
  wgUndo: ['Chạm vào từ đã xếp để bỏ ra.', 'Tap a word in a group to take it out.'],
  wgNeed: ['{n} từ', '{n} words'],
  wgDel: ['Bỏ ra', 'Take out'],
  wgOk: ['Đúng', 'Right'], wgBad: ['Chưa đúng', 'Not right'], wgAsk: ['Ba Mẹ xem', 'For a grown-up'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wnorm = s => String(s ?? '').toLowerCase().normalize('NFC').replace(/[.,;:!?"“”'()«»…]/g, '').replace(/\s+/g, ' ').trim();
const NUMW = { một: 1, hai: 2, ba: 3, bốn: 4, năm: 5 };
const numOf = s => NUMW[String(s).toLowerCase()] || +s || 0;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const noNote = s => String(s).replace(/\s*\([^()]*\)\s*\.?\s*$/, '').trim();   // "… (Mỗi từ đúng 0,25đ …)"
const list = s => String(s).split(/\s*[,;]\s*/).map(x => x.trim().replace(/[.]+$/, '').replace(/^Ví dụ:\s*/i, '')).filter(Boolean);

// "Từ chỉ sự vật: hộp bút, bút chì · Từ chỉ hoạt động: vẽ, mở" → [{ name, key }]
function groupsOfAnswer(a) {
  const out = [];
  for (const part of noNote(a).split(/\s*[·•|]\s*/)) {
    const m = /^(Từ(?: ngữ)? chỉ [^:]+?)\s*:\s*(.+)$/i.exec(part.trim());
    if (!m) return null;
    out.push({ name: cap(m[1].trim()), key: list(m[2]) });
  }
  return out.length ? out : null;
}

// The words of a text, each with the punctuation around it kept apart: [{ w, pre, post }]
export function tokens(text) {
  return String(text || '').split(/\s+/).filter(Boolean).map(x => {
    const pre = (/^[“"'(«\[–-]+/.exec(x) || [''])[0], rest = x.slice(pre.length);
    const post = (/[.,;:!?…”"')»\]]+$/.exec(rest) || [''])[0];
    return { w: rest.slice(0, rest.length - post.length), pre, post };
  });
}

// A written question read as word groups, or null
export function wgroupOf(q, passage) {
  if (!q || q.type !== 'manual' || !q.answer) return null;
  const P = String(q.prompt).replace(/\s+/g, ' ').trim();
  let m;
  if ((m = /^(Xếp các từ(?: ngữ)? (?:sau )?vào (?:\S+) nhóm)\s*:\s*(.+?)\s+Từ(?: ngữ)? chỉ /i.exec(P))) {
    const groups = groupsOfAnswer(q.answer), words = list(m[2]);
    if (!groups || groups.length < 2) return null;
    const all = groups.flatMap(g => g.key.map(wnorm));
    if (words.length !== all.length || !words.every(w => all.includes(wnorm(w)))) return null;
    return { ...q, type: 'wgroup', src: 'list', show: `${m[1]}:`, words, groups: groups.map(g => ({ ...g, need: g.key.length })) };
  }
  if ((m = /^(Tìm (?:trong|ở) (?:bài(?: đọc)?|đoạn(?: văn)?) và viết lại\s*:\s*(.+?\.))/i.exec(P)) && passage) {
    const groups = groupsOfAnswer(q.answer);
    const want = [], re = /(\d+|một|hai|ba|bốn|năm) (từ(?: ngữ)? chỉ [^,.]+)/gi;
    for (let x = re.exec(m[2]); x; x = re.exec(m[2])) want.push({ need: numOf(x[1]), name: cap(x[2].trim()) });
    if (!groups || !want.length || want.length !== groups.length) return null;
    const out = want.map(w => { const g = groups.find(x => wnorm(x.name) === wnorm(w.name)); return g && { ...w, key: g.key }; });
    if (out.some(x => !x || !x.need)) return null;
    return { ...q, type: 'wgroup', src: 'text', show: m[1], groups: out };
  }
  if ((m = /^(Viết lại (\d+|một|hai|ba|bốn|năm) (từ(?: ngữ)? chỉ .+?) có trong câu sau\s*:)\s*(.+)$/i.exec(P))) {
    const need = numOf(m[2]), key = list(noNote(q.answer));
    if (!need || !key.length) return null;
    return { ...q, type: 'wgroup', src: 'sentence', show: m[1], text: m[4], groups: [{ name: cap(m[3].trim()), need, key }] };
  }
  return null;
}
// a test with its written word-group questions made into wgroup ones
export const withGroups = test => (test ? { ...test, questions: test.questions.map(q => wgroupOf(q, test.passage) || q) } : test);

// ───── the answer: { g: [[{ t, s?, e? }]] } (s / e: the first and last word of the text, for 'text' / 'sentence') ─────
export const wgAns = (q, a) => ({ g: q.groups.map((_, i) => (a && Array.isArray(a.g) && Array.isArray(a.g[i]) ? a.g[i].filter(x => x && x.t) : [])) });
export const wgDone = (q, a) => { const A = wgAns(q, a); return q.src === 'list' ? A.g.flat().length >= q.words.length : q.groups.every((g, i) => A.g[i].length >= g.need); };
export const wgHasWork = (q, a) => wgAns(q, a).g.some(x => x.length);

// Marking: each item 'ok' | 'bad' | 'ask' (si: its place in the mark string); pts: the share of the points (0…1)
export function wgGrade(q, a, mark) {
  const A = wgAns(q, a), m = typeof mark === 'string' && mark !== 'skip' ? mark : '';
  let si = 0, got = 0, total = 0, waits = false;
  const cells = A.g.map((items, gi) => {
    const g = q.groups[gi], keyN = g.key.map(wnorm), other = q.groups.filter((_, j) => j !== gi).flatMap(x => x.key.map(wnorm));
    let right = 0;
    const st = items.map(it => {
      const w = wnorm(it.t);
      if (keyN.includes(w)) { right++; return { st: 'ok' }; }
      if (q.src === 'list' || other.includes(w)) return { st: 'bad' };
      const c = { st: 'ask', si: si++ }; const v = m[c.si];
      if (v === '1') right++; else if (v !== '0') waits = true;
      return c;
    });
    got += Math.min(right, g.need); total += g.need;
    return st;
  });
  return { cells, sayCount: si, waits, pts: total ? got / total : 0 };
}
export const wgPending = (q, a) => (wgGrade(q, a, '').sayCount ? 'skip' : '');
// points, to the quarter point
export const wgPoints = (q, a, mark, P) => Math.round(wgGrade(q, a, mark).pts * P * 4) / 4;

// ───── the question on the test page ─────
// The reading (src 'text') with its words to drag; used words show the colour of their group
export function wgTextHtml(q, a, text) {
  const A = wgAns(q, a), used = {};
  A.g.forEach((items, gi) => items.forEach(it => { for (let i = it.s; i <= it.e; i++) used[i] = gi; }));
  return tokens(text).map((x, i) => `${esc(x.pre)}${x.w ? `<span class="wg-t ${used[i] != null ? `used g${used[i]}` : ''}" data-drag="t${i}">${esc(x.w)}</span>` : ''}${esc(x.post)}`).join(' ');
}
export function wgHtml(q, a) {
  const A = wgAns(q, a), placed = new Set(A.g.flat().map(x => wnorm(x.t)));
  const tray = q.src === 'list' ? `<div class="wg-tray" data-drop="tray">${q.words.map((w, i) => (placed.has(wnorm(w)) ? '' : `<span class="wg-card" data-drag="w${i}">${esc(w)}</span>`)).join('')}</div>`
    : q.src === 'sentence' ? `<p class="wg-sent">${wgTextHtml(q, a, q.text)}</p>` : '';
  return `<div class="wg" data-wg>
    <p class="muted small">🧩 ${t(q.src === 'list' ? 'wgList' : q.src === 'text' ? 'wgText' : 'wgSent')} ${t('wgUndo')}</p>
    ${tray}
    <div class="wg-groups n${q.groups.length}">${q.groups.map((g, gi) => `<div class="wg-group g${gi}" data-drop="g${gi}">
      <div class="wg-head">${esc(g.name)}${q.src !== 'list' ? ` <small>(${t('wgNeed', { n: g.need })})</small>` : ''}</div>
      <div class="wg-in">${A.g[gi].map((it, ii) => `<span class="wg-card in" data-drag="p${gi}.${ii}">${esc(it.t)}<span class="wg-x" aria-hidden="true">✕</span></span>`).join('')}
        ${q.src !== 'list' ? Array.from({ length: Math.max(0, g.need - A.g[gi].length) }, () => '<span class="wg-slot"></span>').join('') : ''}</div></div>`).join('')}</div>
  </div>`;
}

// A drop: el (a card, a word of the text, a placed word) onto tgt (a group, the tray). Returns the new answer or null.
export function wgDrop(q, a, src, dst, textOf) {
  const A = wgAns(q, a), g = A.g;
  const take = id => { const [gi, ii] = id.split('.').map(Number); return g[gi]?.splice(ii, 1)[0]; };
  if (dst === 'tray') { if (src[0] === 'p') { take(src.slice(1)); return A; } return null; }
  if (dst[0] !== 'g') return null;
  const gi = +dst.slice(1), into = g[gi];
  if (!into) return null;
  if (src[0] === 'p') {   // moved from one group to another
    if (src.slice(1).split('.')[0] === String(gi)) return null;
    const it = take(src.slice(1));
    if (!it) return null;
    if (q.src !== 'list' && into.length >= q.groups[gi].need) into.pop();
    into.push(it); return A;
  }
  if (src[0] === 'w') { into.push({ t: q.words[+src.slice(1)] }); return A; }
  if (src[0] === 't') {
    const i = +src.slice(1), toks = tokens(textOf), w = toks[i]?.w;
    if (!w) return null;
    // a word already used is moved: taken out of where it was
    for (const items of g) for (let k = items.length - 1; k >= 0; k--) { const it = items[k]; if (i >= it.s && i <= it.e) { if (it.s === it.e) items.splice(k, 1); else return null; } }
    const next = into.find(it => it.e === i - 1 && !/[.,;:!?…]/.test(toks[it.e].post)), prev = into.find(it => it.s === i + 1 && !/[.,;:!?…]/.test(toks[i].post));
    if (next) { next.e = i; next.t = `${next.t} ${w}`; return A; }
    if (prev) { prev.s = i; prev.t = `${w} ${prev.t}`; return A; }
    if (into.length >= q.groups[gi].need) into.pop();   // a full group: the new word takes the last one's place
    into.push({ t: w, s: i, e: i }); return A;
  }
  return null;
}
export function wgRemove(q, a, id) { const A = wgAns(q, a), [gi, ii] = id.split('.').map(Number); A.g[gi]?.splice(ii, 1); return A; }

// ───── the child's groups in a review or on the marking page ─────
// marks: show the page's ✓ / ✗; say: the grown-up's ✅ / ❌ on the words that wait (the mark string so far)
export function wgWorkHtml(q, a, { marks = false, say = null } = {}) {
  const A = wgAns(q, a), G = wgGrade(q, a, typeof say === 'string' ? say : '');
  if (!A.g.some(x => x.length)) return `<p class="muted small">—</p>`;
  return `<div class="wg-work">${q.groups.map((g, gi) => `<div><b>${esc(g.name)}:</b> ${A.g[gi].map((it, ii) => {
    const c = G.cells[gi][ii];
    const btns = say != null && c.st === 'ask' ? `<span class="co-pick wg-saymark" data-si="${c.si}">
      <button class="co-opt sm ${say[c.si] === '1' ? 'on' : ''}" data-say="1" aria-label="${t('wgOk')}">✅</button>
      <button class="co-opt sm ${say[c.si] === '0' ? 'on' : ''}" data-say="0" aria-label="${t('wgBad')}">❌</button></span>` : '';
    const ic = !marks ? '' : c.st === 'ok' ? ' ✔️' : c.st === 'bad' ? ' ✖️' : say == null ? ' ❔' : '';
    return `<span class="wg-wi">${esc(it.t)}${ic}${btns}</span>`;
  }).join(' ') || '—'}</div>`).join('')}</div>`;
}
// The ✅ / ❌ of a work block: the mark string as the grown-up taps (null while a word is not marked yet)
export function wgBindMarks(box, q, a, mark, onChange) {
  const n = wgGrade(q, a, '').sayCount;
  const m = Array.from({ length: n }, (_, i) => (typeof mark === 'string' && /^[01]$/.test(mark[i] || '') ? mark[i] : ''));
  const out = () => (m.every(Boolean) ? m.join('') : null);
  box.querySelectorAll('.wg-saymark').forEach(sp => sp.querySelectorAll('[data-say]').forEach(x => x.onclick = () => {
    m[+sp.dataset.si] = x.dataset.say; sfx.pick();
    sp.querySelectorAll('[data-say]').forEach(y => y.classList.toggle('on', y === x));
    onChange(out());
  }));
  return n ? out() : '';
}
