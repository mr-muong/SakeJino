// A topic of a teacher's course as PowerPoint slides (THIET-KE-POWERPOINT.md). buildDeck() lays every slide out as boxes
// (960 × 540 points); the page's preview (js/course-ppt.js) and the file (js/pptx.js) draw the same boxes.
// Every activity is laid out once, with its answers in place: boxes marked rev: n are the answers (shown at click n),
// boxes marked gone are what an answer replaces. How the teacher wants the answers decides what becomes of them.
import { BOTTOM, box, chunk, clean, dot, fill, fit, heading, heightOf, isPic, letter, LINE_SOFT, mix, plain, rows, sizeFor, strong, suit, talkOf, TEMPLATES, TOP, W, X } from './pptx-kit.js';
import { gameSlides, GAMES, mixed, pickGames } from './pptx-games.js';
export { TEMPLATES, GAMES };

const SAY = {   // on the slides
  vi: { answers: 'Đáp án', q: 'Câu {i}.', pick: 'Chọn đáp án đúng', pairs: 'Nối các cặp đúng', words: 'Xếp các từ thành câu', steps: 'Xếp theo đúng thứ tự', groups: 'Xếp vào đúng nhóm', say: 'Nghe và nói theo', read: 'Đọc to', reading: 'Bài đọc' },
  en: { answers: 'Answers', q: 'Q{i}.', pick: 'Choose the correct answer', pairs: 'Match the pairs', words: 'Put the words in order', steps: 'Put in the right order', groups: 'Sort into groups', say: 'Listen and say', read: 'Read aloud', reading: 'Reading' },
};
const LABEL = {   // under the preview and in the notes, in the teacher's language
  vi: { cover: 'Bìa', part: 'Tên bài', ask: 'Câu hỏi', click: 'Câu hỏi, bấm hiện đáp án', answer: 'Đáp án', text: 'Bài đọc', speak: 'Luyện nói', right: 'Đáp án: {a}' },
  en: { cover: 'Cover', part: 'Lesson', ask: 'Question', click: 'Question, answers on click', answer: 'Answer', text: 'Reading', speak: 'Speaking', right: 'Answer: {a}' },
};

// ───── slides ─────
const cover = (title, sub, pic, label) => ({ cover: true, label, boxes: [
  { title: true, name: 'Title', x: X, y: 120, w: pic ? 610 : W, h: 170, pad: 0, size: fit([title], pic ? 610 : W, 170, 60, 22, { bold: true }) || 22, bold: true, color: 'head', anchor: 'b', paras: [title] },
  ...(sub ? [box('Subtitle', X, 306, 610, 60, [sub], { fill: 'two', color: 'on', bold: true, max: 26, min: 13, pad: 20 })] : []),
  ...(pic ? [{ name: 'Picture', x: 670, y: 130, w: 250, h: 250, pad: 0, size: 150, align: 'ctr', anchor: 'ctr', paras: [pic] }] : [])] });
const part = (title, pic, label) => ({ cover: true, label, boxes: [
  { name: 'Picture', x: 60, y: 140, w: 270, h: 230, pad: 0, size: 140, align: 'ctr', anchor: 'ctr', paras: [pic] },
  { title: true, name: 'Title', x: 360, y: 150, w: 540, h: 200, pad: 0, size: fit([title], 540, 200, 56, 20, { bold: true }) || 20, bold: true, color: 'head', anchor: 'ctr', paras: [title] }] });

function quizSlide(at, q, i, seed) {
  const order = mix(q.a.slice(0, 4), `${seed}${i}${q.q}`), ok = order.indexOf(q.a[0]), pic = clean(q.pic), small = isPic(pic) && Array.from(pic).length <= 2;
  const ask = [[[`${fill(at.S.q, { i: i + 1 })}  `, { color: 'accent', bold: true }], [q.q]]], long = q.q.length > 110, qh = long || (pic && !small) ? 128 : 84;
  if (pic && !small) ask.push(pic);
  const top = TOP + qh + 14, rs = rows(order.length, { top, gap: 12, most: 78 }), h = rs[0].h, texts = order.map((a, k) => `${letter(k)}. ${a}`), size = sizeFor(texts, 700, h, 27, 11, { bold: true, pad: 8 });
  const boxes = [dot('Icon', 48, TOP + (qh - 64) / 2, 64, small ? pic : '?', small ? 't1' : 'two', small ? { size: 34 } : {}), box('Question', 136, TOP, 784, qh, ask, { bold: true, max: 32, min: 12, pad: 6, gap: 2 })];
  texts.forEach((s, k) => {
    const o = { x: 136, y: rs[k].y };
    boxes.push(box(`Option ${letter(k)}`, o.x, o.y, 784, h, [s], { fill: 'card', line: LINE_SOFT, pad: 24, size, ...(k === ok ? { gone: true } : {}) }));
    if (k === ok) boxes.push(box(`Correct ${letter(k)}`, o.x, o.y, 784, h, [s], { fill: 'two', color: 'on', bold: true, pad: 24, size, rev: 1 }), box('Tick', 850, o.y, 60, h, ['✔'], { size: 32, color: 'on', bold: true, align: 'ctr', pad: 0, rev: 1 }));
  });
  return { boxes: [...heading(at.left, at.title, at.S.pick), ...boxes], notes: `${letter(ok)}. ${q.a[0]}` };
}
// two columns to match: a numbered card, the letter of its answer (on click), a card with a letter
function pairSlide(at, sub, list, seed) {
  const right = mix(list.map(p => p[1]), seed), used = new Set(), rs = rows(list.length), h = rs[0].h, d = Math.min(46, h);
  // equal right sides (two sums with the same result) may swap: any of them is right
  const key = list.map(p => { const j = right.findIndex((x, y) => x === p[1] && !used.has(y)); used.add(j); return j; });
  const l = list.map(p => p[0]), r = right.map((s, i) => `${letter(i)}. ${s}`), s1 = sizeFor(l, 366, h, 24, 10, { bold: true }), s2 = sizeFor(r, 376, h, 24, 10);
  return { notes: key.map((j, i) => `${i + 1}${letter(j)}`).join(', '), boxes: [...heading(at.left, at.title, sub), ...list.flatMap((p, i) => { const { y } = rs[i], c = y + (h - d) / 2;
    return [dot(`Number ${i + 1}`, X, c, d, String(i + 1), 'accent'), box(`Left ${i + 1}`, 98, y, 366, h, [l[i]], { fill: 't1', size: s1, bold: true }),
      { ...dot(`Space ${i + 1}`, 481, c, d, '', 'card'), line: LINE_SOFT }, dot(`Key ${i + 1}`, 481, c, d, letter(key[i]), 'two', { rev: i + 1 }), box(`Right ${letter(i)}`, 544, y, 376, h, [r[i]], { fill: 't2', size: s2 })]; })] };
}
// numbered rows: a text and what goes with it on click (a sentence and its answer, a line and its meaning)
function rowSlide(at, sub, list, { from = 0, strongAnswer = false } = {}) {
  const two = list.some(r => r[1]), rs = rows(list.length, { most: 72 }), h = rs[0].h, d = Math.min(46, h), w1 = two ? 410 : 818;
  const s1 = sizeFor(list.map(r => r[0]), w1, h, 26, 10), s2 = two ? sizeFor(list.map(r => r[1]), 390, h, 26, 10, { bold: strongAnswer }) : 0;
  return { boxes: [...heading(at.left, at.title, sub), ...list.flatMap(([a, b, pic], i) => { const { y } = rs[i];
    return [dot(`Number ${from + i + 1}`, X, y + (h - d) / 2, d, pic || String(from + i + 1), pic ? 't1' : 'accent', pic ? { size: Math.round(d * 0.55) } : {}), box(`Text ${from + i + 1}`, 102, y, w1, h, [a], { fill: 't1', size: s1 }),
      ...(b ? [box(`Answer ${from + i + 1}`, 530, y, 390, h, [b], { size: s2, rev: i + 1, ...(strongAnswer ? { fill: 'two', color: 'on', bold: true } : { fill: 't2' }) })] : [])]; })] };
}
function stepSlide(at, sub, list, seed) {
  const m = mix(list, seed), rs = rows(list.length, { gap: 10 }), h = rs[0].h, d = Math.min(46, h), texts = m.map((s, i) => `${letter(i)}. ${s}`), size = sizeFor(texts, 818, h, 24, 10);
  return { notes: list.map(s => letter(m.indexOf(s))).join(' – '), boxes: [...heading(at.left, at.title, sub), ...m.flatMap((s, i) => { const { y } = rs[i], c = y + (h - d) / 2, n = list.indexOf(s) + 1;
    return [{ ...dot(`Space ${i + 1}`, X, c, d, '', 'card'), line: LINE_SOFT }, dot(`Order ${n}`, X, c, d, String(n), 'two', { rev: n }), box(`Step ${letter(i)}`, 102, y, 818, h, [texts[i]], { fill: i % 2 ? 't2' : 't1', size })]; })] };
}
function groupSlide(at, sub, gs, seed) {
  const words = mix(gs.flatMap(g => g.words), seed).join('   •   '), n = gs.length, w = (W - 12 * (n - 1)) / n, top = TOP + 124, hh = 50, size = Math.min(...gs.map(g => fit([g.words.join(', ')], w - 32, BOTTOM - top - hh - 24, 26, 10) || 10)), hs = sizeFor(gs.map(g => g.name), w, hh, 24, 10, { bold: true });
  return { notes: gs.map(g => `${g.name}: ${g.words.join(', ')}`).join('\n'), boxes: [...heading(at.left, at.title, sub), box('Words', X, TOP, W, 112, [words], { fill: 'card', line: LINE_SOFT, bold: true, align: 'ctr', max: 26 }),
    ...gs.flatMap((g, i) => { const x = X + i * (w + 12);
      return [box(`Group ${i + 1}`, x, top, w, hh, [g.name], { fill: strong(i), color: 'on', bold: true, align: 'ctr', size: hs }), { name: `Place ${i + 1}`, x, y: top + hh + 8, w, h: BOTTOM - top - hh - 8, pad: 0, size: 10, fill: i % 2 ? 't2' : 't1', round: true, paras: [] },
        box(`In group ${i + 1}`, x, top + hh + 8, w, BOTTOM - top - hh - 8, [g.words.join(', ')], { size, pad: 16, align: 'ctr', rev: i + 1 })]; })] };
}
// a text in one wide card, a talk in two; as many slides as it needs
function textSlides(at, sub, text) {
  const { rows: talk, names } = talkOf(text), cols = names.length ? 2 : 1, cw = (W - 12 * (cols - 1)) / cols, H = BOTTOM - TOP, gap = 6;
  // a line of a grammar box keeps its bold head ("▸ What is + noun?")
  const items = names.length ? talk : String(text).split('\n').map(clean).filter(Boolean).map(s => ({ who: '', s, head: /^▸/.test(s) }));
  const hang = size => (names.length ? Math.round(Math.max(...names.map(n => fitW(`${n}: `, size)))) + 6 : 0);
  const high = (list, size) => list.reduce((h, r, i) => h + heightOf([r.s], size, cw - 28 - (r.who || r.more ? hang(size) : 0), r.head) + (i ? gap : 0), 0);
  const flow = (size, room = H - 16) => {   // -> columns of rows; a row too long for the column is cut at a sentence, then at a word
    const out = [[]];
    const put = (r, join) => { const col = out[out.length - 1], last = col[col.length - 1], next = join && last ? [...col.slice(0, -1), { ...last, s: `${last.s} ${r.s}` }] : [...col, r];
      if (high(next, size) <= room || (!col.length && r.s.indexOf(' ') < 0)) { out[out.length - 1] = next; return; }
      if (!col.length) throw new Error('row'); out.push([]); put(join ? { ...r, who: '', more: names.length > 0 } : r, false); };
    for (const r of items) {
      if (high([r], size) <= room) { put(r, false); continue; }
      let first = true;
      for (const x of (r.s.match(/[^.!?…]+[.!?…]*["”’')\]]*\s*/g) || [r.s]).map(clean).filter(Boolean)) {
        if (high([{ ...r, s: x }], size) <= room) put({ ...r, s: x }, !first);
        else x.split(' ').forEach((wd, i) => put({ ...r, s: wd }, !first || i > 0));
        first = false;
      }
    }
    return out;
  };
  // as few slides as the smallest size needs, then the largest size that keeps to them, then the rows shared out evenly
  const low = cols === 2 ? 17 : 19, slidesOf = list => Math.ceil(list.length / cols), least = slidesOf(flow(low));
  let size = cols === 2 ? 24 : 28;
  while (size > low && slidesOf(flow(size)) > least) size--;
  let colsOf = flow(size);
  for (let room = Math.max(120, high(items, size) / (least * cols)); room < H - 16; room += size) { const x = flow(size, room); if (x.length <= least * cols) { colsOf = x; break; } }
  const pages = []; for (let i = 0; i < colsOf.length; i += cols) pages.push(colsOf.slice(i, i + cols));
  return pages.map((pg, k) => ({ boxes: [...heading(at.left, at.title, pages.length > 1 ? `${sub} (${k + 1}/${pages.length})` : sub), ...pg.map((list, c) => ({ name: names.length ? `Dialogue ${c + 1}` : 'Text', x: X + c * (cw + 12), y: TOP, w: cw, h: H, pad: 14, size, gap, anchor: 't', fill: 'card', round: true, line: LINE_SOFT, ...(names.length ? { hang: hang(size) } : {}),
    paras: list.map(r => (r.who ? [[`${r.who}:\t`, { color: strong(names.indexOf(r.who)), bold: true, tab: true }], [r.s]] : r.more ? [['\t', { tab: true }], [r.s]] : r.head ? [[r.s, { bold: true, color: 'head' }]] : names.length ? [[r.s, { flat: true }]] : r.s)) }))] }));
}
const fitW = (s, size) => { let n = 1; while (heightOf([s.replace(/ /g, '_')], size, n, true) > size * 1.3) n += 4; return n; };

// one activity -> [{ s: slide with its answers in place, notes, label }]
function actSlides(a, at, seed, max) {
  const { S } = at, out = [], add = (label, s) => out.push({ label, s });
  const quiz = qs => (qs || []).map(q => ({ ...q, q: clean(q.q), a: (q.a || []).map(clean).filter(Boolean) })).filter(q => q.q && q.a.length >= 2).forEach((q, i) => add('ask', quizSlide(at, q, i, seed)));
  if (a.t === 'quiz') quiz(max ? (a.qs || []).slice(0, max) : a.qs);
  else if (a.t === 'read' && clean(a.text)) { textSlides(at, clean(a.title) || S.reading, a.text).forEach(s => add('text', s)); quiz(a.qs); }
  else if (a.t === 'pairs') {
    const list = (a.pairs || []).map(p => p.map(clean)).filter(p => p[0] && p[1]), most = list.some(p => p[0].length > 60 || p[1].length > 60) ? 4 : 6;
    if (list.length >= 2) chunk(list, most).forEach((x, k) => add('ask', pairSlide(at, clean(a.title) || S.pairs, x, `${seed}${k}`)));
  } else if (a.t === 'order' && a.mode === 'steps') {
    const list = (a.list || []).map(clean).filter(Boolean);
    if (list.length >= 2) add('ask', stepSlide(at, S.steps, list, seed));
  } else if (a.t === 'order') {
    const list = (a.list || []).map(clean).filter(s => s.replace(/[.!?…]+$/, '').split(' ').length >= 2);
    let no = 0;
    if (list.length) chunk(max ? list.slice(0, max) : list, 5).forEach(x => { const s = rowSlide(at, S.words, x.map(y => [mixed(y, seed), y]), { from: no, strongAnswer: true }); s.notes = x.map((y, i) => `${no + i + 1}. ${y}`).join('\n'); no += x.length; add('ask', s); });
  } else if (a.t === 'groups') {
    const gs = (a.groups || []).map(g => ({ name: clean(g.name), words: (g.words || []).map(clean).filter(Boolean) })).filter(g => g.name && g.words.length);
    if (gs.length >= 2) add('ask', groupSlide(at, S.groups, gs, seed));
  } else if (a.t === 'speak') {
    const list = (a.lines || []).filter(x => clean(x.s)).map(x => [`${x.pic && !isPic(clean(x.pic)) ? `${clean(x.pic)} ` : ''}${clean(x.s)}`, clean(x.vi), isPic(clean(x.pic)) ? clean(x.pic) : '']);
    let no = 0;
    if (list.length) chunk(list, 5).forEach(x => { add('speak', rowSlide(at, clean(a.title) || (a.mode === 'read' ? S.read : S.say), x, { from: no })); no += x.length; });
  }
  return out;
}
const PIC = { quiz: '❓', pairs: '🧩', order: '🔤', groups: '🗂', speak: '💬', read: '📖' };
const picOf = l => { const a = (l.acts || []).find(x => PIC[x.t]); return a ? (a.t === 'read' && isPic(clean(a.emoji)) ? clean(a.emoji) : PIC[a.t]) : '📖'; };
// English on the slides when most of the sentences (speaking lines are always English) of the topic (or, without any, of the course) are English
const sentences = tps => tps.flatMap(tp => tp.lessons.flatMap(l => (l.acts || []).filter(a => a.t === 'order' || a.t === 'speak')));
export const guessText = (c, tp) => { let list = sentences([tp]); if (!list.length) list = sentences(c.topics || []); return list.length && list.filter(a => a.t === 'speak' || a.lang === 'en').length * 2 >= list.length ? 'en' : 'vi'; };

// opts: { lessons: [ids], tpl: template id, answers: 'click' (on the same slide) | 'after' | 'end' | 'no', notes: true, max: questions or
//   sentences of an activity (0: all), games: [ids of GAMES], text: 'vi' | 'en' on the slides, lang: 'vi' | 'en' in the notes,
//   bg: { bytes, type, w, h, dark: the picture is dark } the school's own background, logo: true (keep its top left corner free) }
// -> { title, theme, slides: [{ label, boxes, notes, cover, main, trig, noClick, hidden, key, game }], skipped: activities not in
//      the file (games that make their own questions), have: { game: number of questions found }, pick: { game: … }, empty }
export function buildDeck(c, tp, { lessons = null, tpl = TEMPLATES[0].id, answers = 'click', notes = true, max = 0, games = GAMES, text = guessText(c, tp), lang = 'vi', bg = null, logo = true } = {}) {
  const S = SAY[text] || SAY.vi, B = LABEL[lang] || LABEL.vi, tplOf = TEMPLATES.find(x => x.id === tpl) || TEMPLATES[0], theme = bg ? suit(tplOf, !!bg.dark) : tplOf, left = bg && logo ? 214 : X, seed = String(tp.id);
  const ls = tp.lessons.filter(l => !lessons || lessons.includes(l.id));
  const english = guessText(c, tp) === 'en';   // the lessons teach English, whatever the language of the instructions
  const { pick, have } = pickGames(ls, { english, max, text: SAY[text] ? text : 'vi', seed });
  const made = gameSlides(pick, games || [], { left, text: SAY[text] ? text : 'vi', lang: LABEL[lang] ? lang : 'vi', notes, seed, english });
  const slides = [cover(clean(tp.name), clean(c.name), isPic(clean(tp.icon)) ? clean(tp.icon) : '', B.cover)], end = [];
  let skipped = 0, shown = 0;
  ls.forEach((l, li) => {
    const parts = [], at = { S, left, title: clean(l.title) };
    (l.acts || []).forEach((a, i) => { const p = actSlides(a, at, `${tp.id}${l.id}${i}`, max); if (!p.length) skipped++; parts.push(...p); });
    if (parts.length) {
      shown++;
      slides.push(part(clean(l.title), picOf(l), B.part));
      const late = [];
      for (const { label, s } of parts) {
        const revs = [...new Set(s.boxes.map(b => b.rev).filter(Boolean))].sort((a, b) => a - b), note = notes && s.notes ? fill(B.right, { a: s.notes }) : '';
        const strip = b => { const { rev, gone, ...x } = b; return x; };
        if (answers === 'click' && revs.length) slides.push({ label: label === 'ask' ? B.click : B[label], notes: note, boxes: s.boxes.map(b => (b.rev ? { ...strip(b), hide: true } : strip(b))),
          main: revs.map(r => s.boxes.map((b, i) => (b.rev === r ? [i, 'in'] : null)).filter(Boolean)) });
        else {
          // a line and its meaning is one slide with both; the others get a slide of their own for the answer
          slides.push({ label: B[label], notes: note, boxes: s.boxes.filter(b => label === 'speak' || !b.rev).map(strip) });
          if (label === 'ask' && answers !== 'no') { const x = { label: B.answer, answer: true, notes: '', boxes: s.boxes.filter(b => !b.gone).map(strip) }; if (answers === 'end') late.push(x); else slides.push(x); }
        }
      }
      if (late.length) end.push(part(`${S.answers}: ${clean(l.title)}`, '✅', B.part), ...late);
    }
    made.filter(g => g.at === li).forEach(g => slides.push(...g.slides));
  });
  if (shown) made.filter(g => g.at === Infinity).forEach(g => slides.push(...g.slides));
  return { title: `${clean(c.name)} - ${clean(tp.name)}`, theme: { ...theme, name: theme.name[0], ...(bg ? { bgImage: bg, deco: [], num: { y: 513, h: 25, color: 'ink' } } : {}) }, slides: [...slides, ...end], skipped, have, pick, empty: !shown };
}
export { plain };
