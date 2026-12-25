// A topic of a teacher's course as PowerPoint slides (THIET-KE-POWERPOINT.md). buildDeck() lays every slide out as boxes
// (960 × 540 points); the page's preview (js/course-ppt.js) and the file (js/pptx.js) draw the same boxes.
// Text sizes are worked out here from an estimate of the letters' widths, so long content gets smaller, then more slides.

// ───── the site's own templates: flat colours, shapes on the slide master ─────
const T = (id, name, c, deco) => ({ id, name, font: 'Arial', ink: c[0], bg: c[1], head: c[2], card: c[3], accent: c[4], on: c[5], deco });
export const TEMPLATES = [
  T('xanh', ['Trời xanh', 'Blue sky'], ['#12304f', '#e8f3ff', '#0b57a8', '#ffffff', '#1f6fbd', '#ffffff'], [{ x: 0, y: 0, w: 22, h: 540, color: 'accent' }]),
  T('bang', ['Bảng lớp', 'Chalkboard'], ['#f3f7f2', '#24483d', '#ffe08a', '#315a4d', '#ffe08a', '#24483d'],
    [{ x: 0, y: 0, w: 960, h: 12, color: 'accent' }, { x: 0, y: 528, w: 960, h: 12, color: 'accent' }, { x: 0, y: 0, w: 12, h: 540, color: 'accent' }, { x: 948, y: 0, w: 12, h: 540, color: 'accent' }]),
  T('vo', ['Trang vở', 'Notebook'], ['#2b2b3a', '#fffdf5', '#b3261e', '#f3efe0', '#b3261e', '#ffffff'],
    [...Array.from({ length: 11 }, (_, i) => ({ x: 0, y: 30 + i * 48, w: 960, h: 1.5, color: 'card' })), { x: 40, y: 0, w: 2.5, h: 540, color: 'accent' }]),
  T('la', ['Vườn lá', 'Garden'], ['#21401c', '#eef7e6', '#2f7a23', '#ffffff', '#2f7a23', '#ffffff'],
    [{ x: 0, y: 522, w: 960, h: 18, color: 'accent' }, { shape: 'ellipse', x: 900, y: 488, w: 44, h: 44, color: 'accent' }, { shape: 'ellipse', x: 930, y: 504, w: 28, h: 28, color: 'accent' }]),
  T('don', ['Đơn giản', 'Simple'], ['#1b2240', '#ffffff', '#1b2240', '#eef1f8', '#4f5bd5', '#ffffff'], [{ x: 64, y: 518, w: 96, h: 6, color: 'accent' }]),
  T('toi', ['Nền tối', 'Dark'], ['#edf0ff', '#171b33', '#9ef0ff', '#262c50', '#9ef0ff', '#171b33'], [{ x: 0, y: 534, w: 960, h: 6, color: 'accent' }]),
];

// ───── how wide and high a text gets ─────
const width1 = ch => (/[iljtfrI.,:;'!|()\[\] ]/.test(ch) ? 0.31 : /[mwMW@%—…]/.test(ch) ? 0.88 : /[A-Z&]/.test(ch) ? 0.7 : ch.charCodeAt(0) > 0x2000 ? 1.1 : 0.557);
const wide = (s, size, bold) => { let w = 0; for (const ch of String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) w += width1(ch); return w * size * (bold ? 1.09 : 1.02); };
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
const LINE = 1.2;
const heightOf = (paras, size, w, bold, gap) => paras.reduce((h, p, i) => h + linesOf(p, size, w, bold) * size * LINE + (i ? gap : 0), 0);
// the largest size from max down to min at which the text fits; 0 when it does not even at min
function fit(paras, w, h, max, min, { bold = false, gap = 0 } = {}) {
  for (let s = max; s >= min; s--) if (heightOf(paras, s, w, bold, gap) <= h) return s;
  return 0;
}

// ───── small helpers ─────
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const chunk = (a, n) => { const k = Math.ceil(a.length / n), out = []; let i = 0; for (let j = 0; j < k; j++) { const m = Math.ceil((a.length - i) / (k - j)); out.push(a.slice(i, i + m)); i += m; } return out; };
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const seedOf = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; };
// always the same mix for the same content, so the preview is the file; never the right order when there is another one
function mix(list, seed) {
  const same = a => a.every((x, i) => x === list[i]);
  const r = rnd(seedOf(seed));
  for (let k = 0; k < 20; k++) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (!same(a)) return a;
  }
  return list.slice().reverse();
}
const letter = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i];

const SAY = {
  vi: { cover: 'Bìa', part: 'Tên bài', ask: 'Câu hỏi', answer: 'Đáp án', answers: 'Đáp án', text: 'Bài đọc', speak: 'Luyện nói', q: 'Câu {i}/{n}',
    pairs: 'Nối các cặp đúng', words: 'Xếp các từ thành câu', steps: 'Xếp theo đúng thứ tự', groups: 'Xếp vào đúng nhóm', say: 'Nghe và nói theo', read: 'Đọc to', reading: 'Bài đọc', right: 'Đáp án: {a}' },
  en: { cover: 'Cover', part: 'Lesson', ask: 'Question', answer: 'Answer', answers: 'Answers', text: 'Reading', speak: 'Speaking', q: 'Question {i}/{n}',
    pairs: 'Match the pairs', words: 'Put the words in order', steps: 'Put in the right order', groups: 'Sort into groups', say: 'Listen and say', read: 'Read aloud', reading: 'Reading', right: 'Answer: {a}' },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k]);

// ───── slides ─────
const X = 64, W = 832, TOP = 128, BOTTOM = 506;
const titleBox = (s, h = 80) => ({ title: true, name: 'Title', x: X, y: 32, w: W, h, size: fit([s], W, h, 34, 16, { bold: true }) || 16, bold: true, color: 'head', anchor: 'ctr', paras: [s] });
const cover = (title, sub, label) => ({ cover: true, label, boxes: [
  { title: true, name: 'Title', x: X, y: 130, w: W, h: 160, size: fit([title], W, 160, 54, 24, { bold: true }) || 24, bold: true, color: 'head', anchor: 'b', paras: [title] },
  ...(sub ? [{ name: 'Subtitle', x: X, y: 304, w: W, h: 80, size: fit([sub], W, 80, 26, 14) || 14, paras: [sub] }] : [])] });

function quizSlide(q, order, ok, tag, label) {
  const small = { name: 'Number', x: X, y: 16, w: W, h: 20, size: 13, color: 'accent', bold: true, paras: [tag] };
  const pic = clean(q.pic), tall = q.q.length > 90 ? 130 : 90, top = 36 + tall + 18;
  const boxes = [{ ...titleBox(q.q, tall), y: 38, ...(pic ? { w: W - 120, size: fit([q.q], W - 120, tall, 32, 14, { bold: true }) || 14 } : { size: fit([q.q], W, tall, 32, 14, { bold: true }) || 14 }) }, small];
  if (pic) boxes.push({ name: 'Picture', x: X + W - 100, y: 38, w: 100, h: 90, size: fit([pic], 100, 90, 60, 12) || 12, align: 'ctr', anchor: 'ctr', paras: [pic] });
  const rows = Math.ceil(order.length / 2), gap = 16, w = (W - gap) / 2, h = Math.min(120, (BOTTOM - top - gap * (rows - 1)) / rows);
  const texts = order.map((a, i) => `${i === ok ? '✓ ' : ''}${letter(i)}. ${a}`);
  const size = Math.min(...texts.map(s => fit([s], w - 40, h - 20, 32, 11, { bold: true }) || 11));
  texts.forEach((s, i) => boxes.push({ name: `Option ${letter(i)}`, x: X + (i % 2) * (w + gap), y: top + (i >> 1) * (h + gap), w, h, pad: 16, round: true, size, anchor: 'ctr', paras: [s],
    fill: i === ok ? 'accent' : 'card', color: i === ok ? 'on' : 'ink', bold: i === ok }));
  return { label, boxes };
}
// how many rows of a table stay readable on one slide: { per, rowH, size }
function tablePlan(rows, { boldFirst = false, share = 0.5, most = 7, whole = false } = {}) {
  const cols = [W * share, W * (1 - share)];
  const plan = per => { const rowH = Math.min(70, (BOTTOM - TOP) / per);
    return { per, rowH, size: Math.min(...rows.map(r => Math.min(...r.map((s, k) => fit([s], cols[k] - 24, rowH - 8, 30, 9, { bold: boldFirst && !k }) || 9)))) }; };
  let p = plan(Math.min(most, rows.length));
  for (let per = p.per - 1; !whole && p.size < 20 && per >= 2; per--) { const q = plan(per); if (q.size > p.size) p = q; }
  return p;
}
// a table over as many slides as it needs (whole: always one, its letters belong together)
function tableSlides(title, rows, { label, boldFirst = false, share = 0.5, ...o } = {}) {
  const cols = [W * share, W * (1 - share)], p = tablePlan(rows, { boldFirst, share, ...(o.whole ? { ...o, most: rows.length } : o) });
  return chunk(rows, p.per).map(part => ({ label, rows: part, boxes: [titleBox(title), { name: 'Table', x: X, y: TOP, w: W, size: p.size, table: { cols, rowH: p.rowH, rows: part, boldFirst } }] }));
}
function textSlides(title, text, label) {
  const h = BOTTOM - TOP, gap = 8, paras = String(text).split('\n').map(clean).filter(Boolean);
  const box = (list, size) => ({ name: 'Text', x: X, y: TOP, w: W, h, size, gap, paras: list });
  const one = fit(paras, W, h, 28, 20, { gap });
  if (one) return [{ label, boxes: [titleBox(title), box(paras, one)] }];
  const SIZE = 22, pages = [[]];
  const put = (s, join) => {   // add a piece to the page (join: to its last paragraph) or start the next page
    const page = pages[pages.length - 1], next = join && page.length ? [...page.slice(0, -1), `${page[page.length - 1]} ${s}`] : [...page, s];
    if (heightOf(next, SIZE, W, false, gap) <= h) { pages[pages.length - 1] = next; return true; }
    if (!page.length) return false;
    pages.push([]); return put(s, false);
  };
  for (const p of paras) {
    if (heightOf([...pages[pages.length - 1], p], SIZE, W, false, gap) <= h) { put(p, false); continue; }
    let first = true;
    for (const s of p.match(/[^.!?…]+[.!?…]*["”’')\]]*\s*/g) || [p]) {   // sentence by sentence, a too long one word by word
      const x = clean(s); if (!x) continue;
      if (heightOf([x], SIZE, W, false, gap) <= h) put(x, !first);
      else x.split(' ').forEach((wd, i) => put(wd, !first || i > 0));
      first = false;
    }
  }
  return pages.map((list, i) => ({ label, boxes: [titleBox(pages.length > 1 ? `${title} (${i + 1}/${pages.length})` : title), box(list, SIZE)] }));
}
function groupSlide(title, groups, words, label) {   // words: the cards still to sort (question) or null (answer)
  const boxes = [titleBox(title)], n = groups.length, gap = 16, w = (W - gap * (n - 1)) / n;
  let top = TOP;
  if (words) {
    const flat = words.join('   •   '), h = 150;
    boxes.push({ name: 'Words', x: X, y: TOP, w: W, h, size: fit([flat], W, h, 26, 12, { bold: true }) || 12, bold: true, anchor: 'ctr', align: 'ctr', paras: [flat] });
    top = TOP + h + 16;
  }
  const size = Math.min(...groups.map(g => fit([g.name, ...(words ? [] : g.words)], w - 40, BOTTOM - top - 24, 26, 10, { bold: true, gap: 4 }) || 10));
  groups.forEach((g, i) => {
    const x = X + i * (w + gap), hh = heightOf([g.name], size, w - 32, true, 0) + 20;
    boxes.push({ name: 'Group', x, y: top, w, h: BOTTOM - top, fill: 'card', round: true, pad: 16, size, gap: 4, anchor: 't', paras: [], });
    boxes.push({ name: 'Group name', x, y: top + 4, w, h: hh, pad: 16, size, bold: true, color: 'head', align: 'ctr', anchor: 'ctr', paras: [g.name] });
    if (!words) boxes.push({ name: 'Group words', x, y: top + hh + 4, w, h: BOTTOM - top - hh - 8, pad: 16, size, gap: 4, align: 'ctr', paras: g.words });
  });
  return { label, boxes };
}

// one activity -> pairs [question slide(s), answer slide(s), what to put in the notes]
function actSlides(a, L, seed, max) {
  const out = [];
  const quiz = qs => { const good = (qs || []).map(q => ({ ...q, q: clean(q.q), a: (q.a || []).map(clean).filter(Boolean) })).filter(q => q.q && q.a.length >= 2);
    good.forEach((q, i) => { const order = mix(q.a.slice(0, 4), `${seed}${i}${q.q}`), ok = order.indexOf(q.a[0]), tag = fill(L.q, { i: i + 1, n: good.length });
      out.push({ ask: [quizSlide(q, order, -1, tag, L.ask)], answer: [quizSlide(q, order, ok, tag, L.answer)], notes: fill(L.right, { a: `${letter(ok)}. ${q.a[0]}` }) }); }); };
  if (a.t === 'quiz') quiz(max ? (a.qs || []).slice(0, max) : a.qs);
  else if (a.t === 'read' && clean(a.text)) { out.push({ ask: textSlides(clean(a.title) || L.reading, a.text, L.text) }); quiz(a.qs); }
  else if (a.t === 'pairs') {
    const title = clean(a.title) || L.pairs, pairs = (a.pairs || []).map(p => p.map(clean)).filter(p => p[0] && p[1]);
    if (pairs.length >= 2) chunk(pairs, Math.max(3, tablePlan(pairs.map((p, i) => [`${i + 1}. ${p[0]}`, `A. ${p[1]}`]), { most: 6 }).per)).forEach((part, k) => {
      const right = mix(part.map(p => p[1]), `${seed}${k}`);
      // equal right sides (two sums with the same result) may swap: any of them is right
      const used = new Set(), key = part.map((p, i) => { const j = right.findIndex((x, y) => x === p[1] && !used.has(y)); used.add(j); return `${i + 1}${letter(j)}`; }).join(', ');
      out.push({ ask: tableSlides(title, part.map((p, i) => [`${i + 1}. ${p[0]}`, `${letter(i)}. ${right[i]}`]), { label: L.ask, whole: true }),
        answer: tableSlides(title, part, { label: L.answer, boldFirst: true, whole: true }), notes: fill(L.right, { a: key }) });
    });
  } else if (a.t === 'order' && a.mode === 'steps') {
    const list = (a.list || []).map(clean).filter(Boolean);
    if (list.length >= 2) { const m = mix(list, seed); out.push({ ask: tableSlides(L.steps, m.map((s, i) => [`${letter(i)}.`, s]), { label: L.ask, share: 0.1, whole: true }),
      answer: tableSlides(L.steps, list.map((s, i) => [`${i + 1}.`, s]), { label: L.answer, share: 0.1, whole: true }), notes: fill(L.right, { a: list.map(s => letter(m.indexOf(s))).join(' – ') }) }); }
  } else if (a.t === 'order') {
    const list = (a.list || []).map(clean).filter(s => s.replace(/[.!?…]+$/, '').split(' ').length >= 2);
    let no = 0;
    if (list.length) chunk(list, 4).forEach(part => {
      const at = no; no += part.length;
      const row = part.map((s, i) => { const end = (/[.!?…]+$/.exec(s) || [''])[0], ws = s.slice(0, s.length - end.length).trim().split(' '); return [`${at + i + 1}.`, `${mix(ws, `${seed}${s}`).join(' / ')}${end ? ` (${end})` : ''}`]; });
      const right = part.map((s, i) => [`${at + i + 1}.`, s]);
      out.push({ ask: tableSlides(L.words, row, { label: L.ask, share: 0.08 }), answer: tableSlides(L.words, right, { label: L.answer, share: 0.08 }), notes: right.map(r => r.join(' ')).join('\n') });
    });
  } else if (a.t === 'groups') {
    const gs = (a.groups || []).map(g => ({ name: clean(g.name), words: (g.words || []).map(clean).filter(Boolean) })).filter(g => g.name && g.words.length);
    if (gs.length >= 2) out.push({ ask: [groupSlide(L.groups, gs, mix(gs.flatMap(g => g.words), seed), L.ask)], answer: [groupSlide(L.groups, gs, null, L.answer)], notes: gs.map(g => `${g.name}: ${g.words.join(', ')}`).join('\n') });
  } else if (a.t === 'speak') {
    const rows = (a.lines || []).filter(x => clean(x.s)).map(x => [`${x.pic ? `${clean(x.pic)} ` : ''}${clean(x.s)}`, clean(x.vi)]);
    if (rows.length) out.push({ ask: tableSlides(clean(a.title) || (a.mode === 'read' ? L.read : L.say), rows, { label: L.speak, boldFirst: true, share: 0.58, most: 5 }) });
  }
  return out;
}

// opts: { lessons: [ids], tpl: template id, answers: 'after' | 'end' | 'no', notes: true, max: questions of a quiz (0: all), lang: 'vi' | 'en' }
// -> { title, theme, slides: [{ label, boxes, notes, cover }], skipped: activities not in the file (games that make their own questions) }
export function buildDeck(c, tp, { lessons = null, tpl = 'xanh', answers = 'after', notes = true, max = 0, lang = 'vi' } = {}) {
  const L = SAY[lang] || SAY.vi, theme = TEMPLATES.find(x => x.id === tpl) || TEMPLATES[0];
  const ls = tp.lessons.filter(l => !lessons || lessons.includes(l.id));
  const slides = [cover(clean(tp.name), clean(c.name), L.cover)], end = [];
  let skipped = 0, shown = 0;
  for (const l of ls) {
    const parts = [];
    (l.acts || []).forEach((a, i) => { const p = actSlides(a, L, `${tp.id}${l.id}${i}`, max); if (!p.length) skipped++; parts.push(...p); });
    if (!parts.length) continue;
    shown++;
    slides.push(cover(clean(l.title), '', L.part));
    const late = [];
    for (const p of parts) {
      p.ask.forEach((s, i) => slides.push({ ...s, notes: notes && p.notes && !i ? p.notes : '' }));
      if (p.answer && answers === 'after') slides.push(...p.answer);
      if (p.answer && answers === 'end') late.push(...p.answer);
    }
    if (late.length) end.push(cover(`${L.answers}: ${clean(l.title)}`, '', L.part), ...late);
  }
  return { title: `${clean(c.name)} - ${clean(tp.name)}`, theme: { ...theme, name: theme.name[0] }, slides: [...slides, ...end], skipped, empty: !shown };
}
