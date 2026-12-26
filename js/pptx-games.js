// The games of a PowerPoint file (THIET-KE-POWERPOINT.md), after the six games of the model deck "Unit 9 – Eating Out":
// flip cards, who said it, memory match, sentence chef, pick a plate and the challenge board. They run on PowerPoint's own
// animations: a click on a card starts only that card (trig), a click elsewhere the next step (main); no macros.
// The questions come from the activities of the chosen lessons; pickGames() says which games have enough of them.
import { box, clean, dot, fill, fit, heading, isPic, letter, mix, rows, sizeFor, strong, talkOf, tint, TOP } from './pptx-kit.js';

export const GAMES = ['flip', 'who', 'memory', 'chef', 'plate', 'board'];
const TXT = {   // on the slides
  vi: { game: 'TRÒ {n}', next: 'TIẾP ➜', back: '◀ VỀ BẢNG ĐIỂM', start: '▶ BẮT ĐẦU', up: '⏰ HẾT GIỜ!',
    flip: ['LẬT THẺ', 'Nhìn thẻ, nói đáp án, rồi bấm vào thẻ để xem.'], who: ['AI NÓI CÂU NÀY?', 'Đọc câu, đoán người nói, rồi bấm vào câu để xem.'], sort: ['THUỘC NHÓM NÀO?', 'Đọc thẻ, chọn nhóm, rồi bấm vào thẻ để xem.'],
    memory: ['TÌM CẶP', 'Bấm hai thẻ. Tìm hai thẻ đi với nhau.'], chef: ['XẾP CÂU NHANH', 'Các từ bị trộn. Xếp lại thành câu. Bấm để xem đáp án.'],
    plate: ['CHỌN ĐĨA', 'Chọn một đĩa và trả lời câu hỏi trong 30 giây.'], board: ['THỬ THÁCH CẢ LỚP', 'Chọn chủ đề và số điểm. Bấm vào con số để mở câu hỏi.'],
    say: 'Nói bằng tiếng Anh:', match: 'Tìm từ hoặc kết quả đi với:', order: 'Xếp các từ thành câu:', choose: 'Chọn đáp án đúng:', kinds: ['Từ và nghĩa', 'Trắc nghiệm', 'Xếp câu'] },
  en: { game: 'GAME {n}', next: 'NEXT ➜', back: '◀ BACK TO MENU', start: '▶ START', up: '⏰ TIME’S UP!',
    flip: ['FLIP THE CARDS', 'Look at the card. Say the word. Then click the card to check.'], who: ['WHO SAID IT?', 'Read the line, choose a name, then click the line to check.'], sort: ['WHICH GROUP?', 'Read the card, choose a group, then click the card to check.'],
    memory: ['MEMORY MATCH', 'Click two cards. Find the two that go together.'], chef: ['SENTENCE CHEF', 'The words are mixed up. Make the sentence. Click to see the answer.'],
    plate: ['PICK A PLATE', 'Choose a plate. Answer the question. You have 30 seconds!'], board: ['CLASS CHALLENGE', 'Choose a topic and a number. Click the number to open the question.'],
    say: 'Say it in English:', match: 'What goes with this?', order: 'Put the words in order:', choose: 'Choose the correct answer:', kinds: ['Words', 'Quiz', 'Sentences'] },
};
const KEY = { vi: '\nQua slide tiếp theo: bấm nút ở góc phải dưới hoặc phím mũi tên phải. Bấm trượt ra ngoài thẻ thì slide không tự nhảy.', en: '\nNext slide: the button at the bottom right, or the right arrow key. A click beside a card does not change the slide.' };
const NOTE = {   // for the teacher
  vi: { flip: 'LẬT THẺ, khoảng 5 phút. Chia lớp 2 đội. Mỗi lượt một đội chọn thẻ và nói to đáp án. Bấm vào thẻ để xem. Đúng được 1 điểm. Nâng cao: đặt câu với từ vừa lật.\nĐáp án: {a}',
    who: 'AI NÓI CÂU NÀY, khoảng 4 phút. Đọc to từng câu, cả lớp đoán người nói, rồi bấm vào câu để hiện tên.\nĐáp án: {a}', sort: 'THUỘC NHÓM NÀO, khoảng 4 phút. Đọc to từng thẻ, cả lớp chọn nhóm, rồi bấm vào thẻ để hiện nhóm.\nĐáp án: {a}',
    memory: 'TÌM CẶP, khoảng 6 phút. Mỗi đội chọn 2 thẻ. Bấm để mở, bấm lại để úp. Đúng cặp thì để mở và được điểm, sai thì úp lại.\nCác cặp: {a}', chef: 'XẾP CÂU, khoảng 5 phút. Các nhóm viết câu đúng lên giấy, nhóm xong trước và đúng được điểm. Mỗi lần bấm chuột hiện một đáp án, từ trên xuống.\nĐáp án: {a}',
    plate: 'CHỌN ĐĨA, khoảng 8 phút. Gọi một bạn chọn số, bấm vào đĩa để hiện câu hỏi, bấm nút bắt đầu để đếm 30 giây. Trước lượt sau, bấm nút đó một lần nữa để đầy lại thanh thời gian.{a}', plateA: '\nGợi ý trả lời: {a}',
    board: 'THỬ THÁCH, khoảng 10 phút, chia 2–4 đội. Đội chọn chủ đề và số điểm, bấm vào con số để mở câu hỏi. Ở slide câu hỏi: bấm chuột một lần để hiện đáp án, rồi bấm nút về bảng điểm. {n} slide câu hỏi nằm ngay sau slide này và được ẩn, chỉ mở khi bấm vào số.', q: 'Câu {p} điểm. Bấm chuột một lần để hiện đáp án, rồi bấm nút về bảng điểm.\nĐáp án: {a}' },
  en: { flip: 'FLIP THE CARDS, about 5 minutes. Two teams. A team picks a card and says the answer. Click the card to check: 1 point. Harder: make a sentence with the word.\nAnswers: {a}',
    who: 'WHO SAID IT, about 4 minutes. Read each line aloud, the class guesses who says it, then click the line to show the name.\nAnswers: {a}', sort: 'WHICH GROUP, about 4 minutes. Read each card aloud, the class chooses a group, then click the card to show it.\nAnswers: {a}',
    memory: 'MEMORY MATCH, about 6 minutes. A team picks 2 cards. Click to open, click again to close. A pair stays open and scores.\nPairs: {a}', chef: 'SENTENCE CHEF, about 5 minutes. Groups write the sentence; the first right one scores. Each click shows one answer, from the top.\nAnswers: {a}',
    plate: 'PICK A PLATE, about 8 minutes. A student picks a number, click the plate to show the question, click start for 30 seconds. Click start once more to fill the bar again.{a}', plateA: '\nSample answers: {a}',
    board: 'CHALLENGE, about 10 minutes, 2–4 teams. A team picks a topic and a number; click the number to open the question. There: one click shows the answer, then go back to the board. The {n} question slides come right after this one and are hidden.', q: '{p} points. One click shows the answer, then go back to the board.\nAnswer: {a}' },
};

// ───── what the lessons offer ─────
const words = s => s.replace(/[.!?…]+$/, '').split(' ');
export const mixed = (s, seed) => { const end = (/[.!?…]+$/.exec(s) || [''])[0], ws = s.slice(0, s.length - end.length).trim().split(' '); return `${mix(ws, `${seed}${s}`).join(' / ')}${end === '?' ? ' / ?' : ''}`; };
const uniq = (list, key) => { const seen = new Set(); return list.filter(x => { const k = key(x).toLowerCase(); return !seen.has(k) && seen.add(k); }); };
// n of the list, evenly from its start to its end
const spread = (list, n) => (list.length <= n ? list.slice() : Array.from({ length: n }, (_, i) => list[Math.floor(i * list.length / n)]));
// six lines, as even as can be over the names, short ones first
const fair = (list, names, seed) => {
  const by = names.map(n => mix(list.filter(x => x.who === n), `${seed}${n}`).sort((a, b) => (a.s.length > 64) - (b.s.length > 64))), out = [];
  for (let r = 0; out.length < 6 && by.some(x => x[r]); r++) by.forEach(x => { if (x[r] && out.length < 6) out.push(x[r]); });
  return mix(out, seed);
};
function collect(lessons, english, max) {
  const out = { cards: [], pairs: [], lines: [], groups: [], sents: [], asks: [], say: [], quiz: [] };
  lessons.forEach((l, li) => (l.acts || []).forEach(a => {
    if (a.t === 'pairs') (a.pairs || []).map(p => p.map(clean)).filter(p => p[0] && p[1]).forEach(p => {
      const swap = !isPic(p[0]) && (english || isPic(p[1]));   // an English word: show its meaning first
      out.pairs.push({ li, a: p[0], b: p[1] }); out.cards.push({ li, front: swap ? p[1] : p[0], back: swap ? p[0] : p[1] });
    });
    if (a.t === 'speak') (a.lines || []).map(x => ({ s: clean(x.s), vi: clean(x.vi), pic: clean(x.pic) })).filter(x => x.s).forEach(x => {
      if (x.pic || x.vi) out.cards.push({ li, front: x.pic || x.vi, back: x.s });
      if (x.vi) out.say.push({ li, vi: x.vi, s: x.s });
      if (/\?$/.test(x.s)) out.asks.push({ li, q: x.s, a: '' });
    });
    if (a.t === 'order' && a.mode !== 'steps') (a.list || []).map(clean).filter(Boolean).forEach((s, i) => {
      if (/\.\.|…|_/.test(s) || /^(yes|no),/i.test(s)) return;
      if (words(s).length >= 3 && words(s).length <= 11) out.sents.push({ li, s, shown: !max || i < max });
      if (/\?$/.test(s)) out.asks.push({ li, q: s, a: '', weak: true });
    });
    if (a.t === 'groups') { const gs = (a.groups || []).map(g => ({ name: clean(g.name), words: (g.words || []).map(clean).filter(Boolean) })).filter(g => g.name && g.words.length); if (gs.length >= 2 && gs.length <= 4) out.groups.push({ li, gs }); }
    if (a.t === 'read') {
      const { rows: talk, names } = talkOf(a.text);
      if (names.length && !names.includes('Q')) out.lines.push({ li, names, list: talk.filter(r => r.who && r.s.length >= 8 && r.s.length <= 90) });
      if (names.includes('Q')) talk.forEach((r, i) => { if (r.who === 'Q') out.asks.push({ li, q: r.s, a: talk[i + 1] && talk[i + 1].who === 'A' ? talk[i + 1].s : '' }); });
      // "Where are you from?  (Bạn đến từ đâu?)": a sentence and its meaning
      String(a.text || '').split('\n').forEach(s => { const m = /^\s*([A-Z][^()▸+\[\]]{6,70}[.?!])\s+\(([^()]{4,90}[.?!])\)\s*$/.exec(s); if (m && !/\.\./.test(s)) out.say.push({ li, vi: clean(m[2]), s: clean(m[1]) }); });
    }
    if (a.t === 'quiz' || a.t === 'read') (a.qs || []).map(q => ({ q: clean(q.q), pic: clean(q.pic), a: (q.a || []).map(clean).filter(Boolean) })).filter(q => q.q && q.a.length >= 2 && q.q.length <= 160).forEach((q, i) => out.quiz.push({ li, ...q, shown: !max || i < max }));
  }));
  out.cards = uniq(out.cards.filter(x => x.front.length <= 44 && x.back.length <= 32), x => x.front).filter((x, i, l) => l.findIndex(y => y.back === x.back) === i);
  out.pairs = uniq(uniq(out.pairs.filter(x => x.a.length <= 26 && x.b.length <= 30), x => x.a), x => x.b);
  out.sents = uniq(out.sents.filter(x => x.s.length <= 62), x => x.s);
  out.asks = uniq(out.asks.filter(x => x.q.length <= 80).sort((x, y) => (x.weak ? 1 : 0) - (y.weak ? 1 : 0)), x => x.q);
  out.say = uniq(out.say, x => x.s);
  return out;
}

// the challenge board: 2–3 columns of 3 questions. A column is a lesson ("Vocabulary (1)" and "(2)" are one), or a kind of question
function boardOf(d, lessons, L, seed) {
  const all = [...d.pairs.map(x => ({ li: x.li, k: 0, lv: 1, pair: x })), ...d.quiz.map(x => ({ li: x.li, k: 1, lv: 2, quiz: x, shown: x.shown })),
    ...d.say.map(x => ({ li: x.li, k: 0, lv: 2, say: x })), ...d.sents.map(x => ({ li: x.li, k: 2, lv: 3, sent: x, shown: x.shown }))];
  const by = (key) => { const m = new Map(); all.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m].filter(([, v]) => v.length >= 3); };
  const name = t => clean(clean(t).replace(/^[\d.]+\s*[.):-]?\s*/, '').replace(/\s*\(\d+\)\s*$/, '')) || clean(t);
  let cols = by(x => name(lessons[x.li].title));
  if (cols.length < 2) cols = by(x => x.k).sort((a, b) => a[0] - b[0]).map(([k, v]) => [L.kinds[k], v]);
  if (cols.length < 2) return null;
  const used = new Set();
  return spread(cols, 3).map(([title, list]) => {
    const pick = [];
    for (let r = 0; r < 3; r++) {   // a new kind first, then one that is not on the slides already
      const rest = mix(list, `${seed}${title}${r}`).filter(x => !used.has(x)), kinds = new Set(pick.map(x => `${x.k}${x.lv}`));
      rest.sort((x, y) => (kinds.has(`${x.k}${x.lv}`) - kinds.has(`${y.k}${y.lv}`)) || ((x.shown ? 1 : 0) - (y.shown ? 1 : 0)));
      pick.push(rest[0]); used.add(rest[0]);
    }
    return { title, list: pick.sort((x, y) => x.lv - y.lv) };
  });
}

// -> { id: { ok, need, have } } for the page, and the picked contents
export function pickGames(lessons, { english, max, text, seed }) {
  const L = TXT[text], d = collect(lessons, english, max), pick = {}, have = {};
  const four = n => Math.floor(n / 4) * 4;
  have.flip = d.cards.length; if (have.flip >= 4) pick.flip = spread(d.cards, Math.min(12, four(have.flip)));
  const talk = d.lines.filter(x => x.names.length <= 4).flatMap(x => x.list.map(r => ({ li: x.li, s: r.s, who: r.who, set: x })));
  if (talk.length >= 4 && new Set(talk.map(x => x.who)).size >= 2) {   // one talk, its longest
    const set = d.lines.filter(x => x.names.length <= 4).sort((a, b) => b.list.length - a.list.length)[0], lines = set.list.map(r => ({ li: set.li, s: r.s, who: r.who }));
    have.who = lines.length;
    if (have.who >= 4) pick.who = { kind: 'who', list: fair(lines, set.names, `${seed}who`), names: set.names };
  }
  if (!pick.who && d.groups.length) {
    const g = d.groups.slice().sort((a, b) => b.gs.reduce((n, x) => n + x.words.length, 0) - a.gs.reduce((n, x) => n + x.words.length, 0))[0], list = g.gs.flatMap(x => x.words.map(w => ({ li: g.li, s: w, who: x.name })));
    have.who = list.length; if (list.length >= 4) pick.who = { kind: 'sort', list: fair(list, g.gs.map(x => x.name), `${seed}sort`), names: g.gs.map(x => x.name) };
  }
  have.who = have.who || 0;
  { const flipped = new Set((pick.flip || []).flatMap(x => [x.front, x.back])), fresh = d.pairs.filter(x => !flipped.has(x.a)), list = fresh.length >= 5 ? fresh : d.pairs;
    have.memory = d.pairs.length; if (have.memory >= 4) pick.memory = spread(list, 5); }
  { const fresh = d.sents.filter(x => !x.shown), list = fresh.length >= 5 ? fresh : d.sents; have.chef = d.sents.length; if (have.chef >= 3) pick.chef = spread(list, 5); }
  { let list = d.asks.filter(x => !x.weak); if (list.length < 4) list = d.asks; if (list.length < 4) list = d.say.map(x => ({ li: x.li, q: x.vi, a: x.s }));
    have.plate = list.length; if (list.length >= 4) pick.plate = spread(list, Math.min(8, four(list.length))); }
  const b = boardOf(d, lessons, L, seed); have.board = b ? 9 : 0; if (b) pick.board = b;
  return { pick, have };
}
// after which lesson a game comes: once all its questions were taught (the board: at the very end)
const lastOf = (id, p) => (id === 'board' ? Infinity : Math.max(...(id === 'who' ? p.list : p).map(x => x.li)));

// ───── the slides ─────
export function gameSlides(pick, on, { left, text, lang, notes, seed, english }) {
  const L = TXT[text], N = NOTE[lang], out = [];
  const order = GAMES.filter(id => on.includes(id) && pick[id]).map((id, i) => ({ id, at: lastOf(id, pick[id]), i })).sort((a, b) => a.at - b.at || a.i - b.i);
  const frame = (no, id) => {
    const [name, how] = L[id], x = left + 108;
    return [{ name: 'Game label', x: left, y: 20, w: 96, h: 44, pad: 4, size: 19, bold: true, color: 'on', fill: 'deep', round: true, align: 'ctr', anchor: 'ctr', paras: [fill(L.game, { n: no })] },
      { ...heading(x, name)[0] }, { name: 'How to play', x: left, y: 70, w: 920 - left, h: 30, pad: 0, size: fit([how], 920 - left, 30, 18, 11) || 11, anchor: 'ctr', paras: [how] }];
  };
  const next = () => ({ name: 'Next button', x: 806, y: 470, w: 114, h: 34, pad: 4, size: 16, bold: true, color: 'on', fill: 'accent', round: true, align: 'ctr', anchor: 'ctr', paras: [L.next], jump: 'next' });
  // turns [box, 'in' | 'out', ms, delay, filter] into box numbers
  const made = (no, id, boxes, o) => {
    const ix = clicks => clicks.map(c => c.map(([b, ...r]) => [boxes.indexOf(b), ...r]));
    return { label: `${fill(L.game, { n: no })} · ${L[id][0]}`, game: true, boxes, ...(o.main ? { main: ix(o.main) } : {}), ...(o.trig ? { trig: o.trig.map(([b, c]) => [boxes.indexOf(b), ix(c)]), noClick: true } : {}), ...(o.key ? { key: o.key } : {}), notes: notes ? o.notes : '' };
  };
  const card = (name, x, y, w, h, s, o = {}) => box(name, x, y, w, h, [s], { align: 'ctr', bold: true, pad: 8, max: isPic(s) ? 58 : 26, min: 11, ...o });

  order.forEach(({ id, at }, i) => {
    const no = i + 1, p = pick[id], trig = [], slides = [];
    if (id === 'flip') {
      const n = Math.ceil(p.length / 4), h = n === 1 ? 180 : n === 2 ? 170 : 110, boxes = frame(no, 'flip'), w = 211;
      const f = sizeFor(p.filter(x => !isPic(x.front)).map(x => x.front), w, h, 26, 11, { bold: true, pad: 8 }), b = sizeFor(p.filter(x => !isPic(x.back)).map(x => x.back), w, h, 26, 11, { bold: true, pad: 8 });
      p.forEach((x, k) => { const cx = 40 + (k % 4) * 223, cy = 108 + (k >> 2) * (h + 12);
        const under = card(`Word ${k + 1}`, cx, cy, w, h, x.back, { fill: 'two', color: 'on', ...(isPic(x.back) ? {} : { size: b }) });
        const top = card(`Card ${k + 1}`, cx, cy, w, h, x.front, { fill: 't1', line: { color: 'accent', w: 1.5 }, ...(isPic(x.front) ? {} : { size: f }) });
        boxes.push(under, top); trig.push([top, [[[top, 'out']]]]); });
      slides.push(made(no, 'flip', [...boxes, next()], { trig, notes: fill(N.flip, { a: p.map(x => `${x.front} – ${x.back}`).join('; ') }) + KEY[lang] }));
    }
    if (id === 'who') {
      const boxes = frame(no, p.kind), rs = rows(p.list.length, { top: 106, bottom: 462, gap: 9, most: 58 }), size = sizeFor(p.list.map((x, k) => `${k + 1}. ${x.s}`), 664, rs[0].h, 22, 11, { pad: 16 }), ns = sizeFor(p.names, 204, rs[0].h, 24, 11, { bold: true, pad: 6 });
      const cols = ['two', 'accent', 'deep', 'two'];
      p.list.forEach((x, k) => { const { y, h } = rs[k];
        const line = box(`Line ${k + 1}`, 40, y, 664, h, [[[`${k + 1}. `, { color: 'accent', bold: true }], [x.s]]], { fill: tint(k), size, pad: 16 });
        const who = box(`Name ${k + 1}`, 716, y, 204, h, [x.who], { fill: cols[p.names.indexOf(x.who)], color: 'on', bold: true, align: 'ctr', pad: 6, size: ns, hide: true });
        boxes.push(line, who); trig.push([line, [[[who, 'in']]]]); });
      slides.push(made(no, p.kind, [...boxes, next()], { trig, notes: fill(N[p.kind], { a: p.list.map((x, k) => `${k + 1} ${x.who}`).join(', ') }) + KEY[lang] }));
    }
    if (id === 'memory') {
      const n = p.length, w = (880 - 12 * (n - 1)) / n, h = 168, right = mix(p.map(x => x.b), `${seed}memory`), faces = [...p.map(x => x.a), ...right], boxes = frame(no, 'memory');
      const size = sizeFor(faces.filter(s => !isPic(s)), w, h, 24, 11, { bold: true, pad: 6 });
      faces.forEach((s, k) => { const cx = 40 + (k % n) * (w + 12), cy = 108 + (k < n ? 0 : h + 12), c = k < n ? 'accent' : 'two';
        const face = card(`Face ${k + 1}`, cx, cy, w, h, s, { fill: k < n ? 't1' : 't2', line: { color: c, w: 1.5 }, pad: 6, ...(isPic(s) ? {} : { size }) });
        const back = card(`Back ${k + 1}`, cx, cy, w, h, String(k + 1), { fill: c, color: 'on', size: 60, pad: 0 }), area = { name: `Click area ${k + 1}`, x: cx, y: cy, w, h, pad: 0, size: 10, fill: 'card', clear: true, round: true, paras: [] };
        boxes.push(face, back, area); trig.push([area, Array.from({ length: 6 }, () => [[[back, 'out', 250]], [[back, 'in', 250]]]).flat()]); });
      slides.push(made(no, 'memory', [...boxes, next()], { trig, notes: fill(N.memory, { a: p.map((x, k) => `${k + 1}–${n + 1 + right.indexOf(x.b)} ${x.a} / ${x.b}`).join('; ') }) + KEY[lang] }));
    }
    if (id === 'chef') {
      const boxes = frame(no, 'chef'), rs = rows(p.length, { top: 108, bottom: 500, gap: 11, most: 72 }), h = rs[0].h, q = p.map(x => mixed(x.s, seed)), main = [];
      const s1 = sizeFor(q, 410, h, 22, 11), s2 = sizeFor(p.map(x => x.s), 388, h, 22, 11, { bold: true });
      p.forEach((x, k) => { const { y } = rs[k], a = box(`Answer ${k + 1}`, 532, y, 388, h, [x.s], { fill: 'two', color: 'on', bold: true, size: s2, hide: true });
        boxes.push(dot(`Number ${k + 1}`, 42, y + h / 2 - 25, 50, String(k + 1), 'accent'), box(`Mixed words ${k + 1}`, 110, y, 410, h, [q[k]], { fill: 't1', size: s1 }), a); main.push([[a, 'in']]); });
      slides.push(made(no, 'chef', boxes, { main, notes: fill(N.chef, { a: p.map((x, k) => `${k + 1}. ${x.s}`).join(' ') }) }));
    }
    if (id === 'plate') {
      const boxes = frame(no, 'plate'), size = sizeFor(p.map(x => x.q), 211, 164, 22, 12, { bold: true, pad: 10 });
      p.forEach((x, k) => { const cx = 40 + (k % 4) * 223, cy = 108 + (k >> 2) * 176 + (p.length <= 4 ? 80 : 0);
        const q = box(`Question ${k + 1}`, cx, cy, 211, 164, [x.q], { fill: tint(k), bold: true, align: 'ctr', pad: 10, size }), table = { name: `Table ${k + 1}`, x: cx, y: cy, w: 211, h: 164, pad: 0, size: 10, fill: 'deep', round: true, paras: [] };
        const plate = dot(`Plate ${k + 1}`, cx + 36, cy + 12, 140, String(k + 1), 'card', { color: strong(k), size: 54, line: { color: strong(k), w: 9 } });
        boxes.push(q, table, plate); trig.push([plate, [[[plate, 'out'], [table, 'out']]]]); });
      const btn = { ...next(), name: 'Start button', x: 40, y: 466, w: 130, h: 38, paras: [L.start], jump: null }, track = { name: 'Timer track', x: 182, y: 472, w: 604, h: 26, pad: 0, size: 10, fill: 't2', round: true, paras: [] }, bar = { ...track, name: 'Timer bar', fill: 'two' };
      const up = box('Time is up', 690, 18, 230, 44, [L.up], { bold: true, color: 'accent', align: 'r', pad: 0, size: 24, hide: true });
      trig.push([btn, Array.from({ length: 4 }, () => [[[bar, 'out', 30000, 0, 'wipe(right)'], [up, 'in', 200, 30000]], [[bar, 'in', 200], [up, 'out', 200]]]).flat()]);
      const say = p.filter(x => x.a);
      slides.push(made(no, 'plate', [...boxes, btn, track, bar, up, next()], { trig, notes: fill(N.plate, { a: say.length ? fill(N.plateA, { a: p.map((x, k) => (x.a ? `${k + 1}. ${x.a}` : '')).filter(Boolean).join(' ') }) : '' }) + KEY[lang] }));
    }
    if (id === 'board') {
      const w = (880 - 14 * (p.length - 1)) / p.length, boxes = frame(no, 'board'), hs = sizeFor(p.map(c => c.title), w, 60, 24, 11, { bold: true, pad: 6 }), qs = [];
      p.forEach((c, ci) => { const x = 40 + ci * (w + 14);
        boxes.push(box(`Topic ${ci + 1}`, x, 108, w, 60, [c.title], { fill: 'deep', color: 'on', bold: true, align: 'ctr', pad: 6, size: hs }));
        c.list.forEach((it, r) => {
          const pts = (r + 1) * 100, key = `q${ci}-${r}`;
          boxes.push(box(`${c.title} ${pts}`, x, 180 + r * 94, w, 82, [String(pts)], { fill: tint(ci), line: { color: strong(ci), w: 1.5 }, color: 'head', bold: true, align: 'ctr', pad: 0, size: 44, jump: key, link: true }));
          let how, q, a;
          if (it.pair) { const p0 = it.pair, sw = d => (d ? [p0.b, p0.a] : [p0.a, p0.b]); [q, a] = sw(english && !isPic(p0.a)); how = english && !isPic(q) && !/\d/.test(q) ? L.say : L.match; q = [q]; }
          else if (it.say) { how = L.say; q = [it.say.vi]; a = it.say.s; }
          else if (it.sent) { how = L.order; q = [mixed(it.sent.s, seed)]; a = it.sent.s; }
          else { const opts = mix(it.quiz.a.slice(0, 4), `${seed}${it.quiz.q}`); how = L.choose; const list = opts.map((o, k) => `${letter(k)}. ${o}`.replace(/ /g, o.length <= 40 ? '\u00a0' : ' ')); q = [it.quiz.pic ? `${it.quiz.pic}  ${it.quiz.q}` : it.quiz.q, ...(opts.some(o => o.length > 24) ? list : [list.join('     ')])]; a = `${letter(opts.indexOf(it.quiz.a[0]))}. ${it.quiz.a[0]}`; }
          const ans = box('Answer', 40, 306, 880, 124, [a], { fill: 'two', color: 'on', bold: true, align: 'ctr', pad: 24, max: 36, min: 12, hide: true });
          qs.push({ label: `${c.title} – ${pts}`, hidden: true, game: true, key, noClick: true, boxes: [...heading(left, `${c.title} – ${pts}`, how), box('Question', 40, TOP, 880, 180, q, { fill: 't1', bold: true, align: 'ctr', pad: 24, gap: 10, max: 38, min: 12 }), ans,
            { ...next(), name: 'Back button', x: 350, y: 448, w: 260, h: 46, size: 19, paras: [L.back], jump: 'board' }], main: [], notes: notes ? fill(N.q, { p: pts, a }) : '' });
          qs[qs.length - 1].main = [[[qs[qs.length - 1].boxes.indexOf(ans), 'in']]];
        }); });
      slides.push({ ...made(no, 'board', [...boxes, next()], { key: 'board', notes: fill(N.board, { n: qs.length }) }), noClick: true }, ...qs);
    }
    out.push({ at, slides });
  });
  return out;
}
