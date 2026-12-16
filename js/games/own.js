// Mini-game 'own': a teacher's own activity (THIET-KE-CHUONG-TRINH.md), shown with the screens we already have.
// gen: { kind: 'own', act } where act is what the teacher typed in the course editor (server/courses.mjs cleans it):
//   quiz   { qs: [{ q, pic, a: [right, wrong…] }], n }      -> multiple choice (this file's screen, kit.js quizScreen)
//   read   { title, emoji, text, lang, qs: [{ q, a }] }    -> the 'vread' reading screen (lang 'en': English voice)
//   order  { mode: 'words' | 'steps', lang, list }          -> the 'order' cards (one sentence, or the steps in order)
//   pairs  { title, pairs: [[a, b]] }                       -> the 'pairs' matching screen, rounds of up to 5
//   groups { groups: [{ name, words }] }                    -> the 'vsort' baskets
//   speak  { mode: 'say' | 'read', title, lines: [{ s, vi, pic }] } -> the 'speak' screen (English; read: tap to start, in order)
// The teacher's text is escaped wherever a screen prints it as HTML.
import { quizScreen, pair, esc } from './kit.js';
import { quizProblem } from './shared.js';

const clean = s => String(s ?? '').trim();
const uniq = a => [...new Set(a.map(clean).filter(Boolean))];

function genOwn(def, r) {
  const a = def.gen.act || {};
  if (a.t === 'quiz') {
    const qs = (a.qs || []).filter(q => clean(q.q) && uniq(q.a || []).length >= 2);
    if (!qs.length) return null;
    const rounds = r.shuffle(qs).slice(0, Math.max(1, Math.min(a.n || 5, qs.length))).map(q => {
      const right = clean(q.a[0]), options = r.shuffle(uniq(q.a));
      return { ask: [esc(q.q), esc(q.q)], pic: clean(q.pic), options, answer: options.indexOf(right), log: `${clean(q.q)} → ${right}`,
        ...(clean(q.pic) ? {} : { why: pair('Chưa đúng, đọc kỹ câu hỏi rồi thử lại nhé.', 'Not quite. Read the question again and try once more.') }) };
    });
    return { kind: 'own', rounds, expr: rounds.map(x => x.log).join(' | '),
      say: pair('Đọc câu hỏi rồi chọn đáp án đúng nhé.', 'Read the question and pick the right answer.'),
      hints: [pair('Đọc thật chậm câu hỏi, gạch chân từ quan trọng trong đầu.', 'Read the question slowly and spot the key words.'),
        pair('Loại bỏ trước những đáp án chắc chắn sai.', 'First cross out the answers that are surely wrong.')] };
  }
  if (a.t === 'read') {
    const qs = (a.qs || []).filter(q => clean(q.q) && uniq(q.a || []).length >= 2)
      .map(q => ({ q: clean(q.q), answer: clean(q.a[0]), options: r.shuffle(uniq(q.a)) }));
    if (!clean(a.text) || !qs.length) return null;
    const emoji = esc(clean(a.emoji) || '📖');
    return { kind: 'vread', title2: clean(a.title) || '📖', emoji, scene: [emoji], text: clean(a.text), qs, own: true, expr: clean(a.title), en: a.lang === 'en',
      say: pair('Đọc đoạn văn (bấm 🔊 để nghe), rồi trả lời từng câu hỏi bên dưới.', 'Read the passage (press 🔊 to hear it), then answer each question below.'),
      hints: [pair('Câu trả lời có trong đoạn văn. Tìm câu có từ giống trong câu hỏi.', 'The answer is in the passage. Find the sentence with the same words as the question.'),
        pair('Đọc lại chậm từng câu, lấy ngón tay dò theo dòng chữ.', 'Read each sentence again slowly, following the line with your finger.')] };
  }
  if (a.t === 'order' && a.mode === 'steps') {
    const steps = (a.list || []).map(clean).filter(Boolean).slice(0, 8);
    if (steps.length < 2) return null;
    const cards = steps.map((s, i) => ({ id: i, big: esc(s), vi: '', en: '' }));
    // a teacher's steps may be a dialogue or a story: no talk of 'steps' or computers
    return { kind: 'order', cards, start: null, steps: true, title2: ['🪜 Xếp theo đúng thứ tự', '🪜 Put them in order'],
      winText: pair('Đúng thứ tự rồi!', 'Right order!'),
      say: pair('Kéo các thẻ vào ô theo đúng thứ tự, từ đầu đến cuối.', 'Drag the cards into the boxes in order, from first to last.'),
      hints: [pair('Thẻ nào đứng đầu tiên?', 'Which card comes first?'), pair('Thẻ đầu tiên là "[first]".', 'The first card is "[first]".', { first: esc(steps[0]) })] };
  }
  if (a.t === 'order') {
    const list = (a.list || []).map(clean).filter(s => s.replace(/[.!?…]+$/, '').split(/\s+/).length >= 2);
    if (!list.length) return null;
    const one = r.pick(list), mark = (/[.!?…]+$/.exec(one) || ['.'])[0];   // the sentence's own end mark (a question keeps its ?)
    const words = one.replace(/[.!?…]+$/, '').split(/\s+/).map(esc);
    const cards = words.map((w, i) => ({ id: i, big: w, vi: '', en: '' }));
    return { kind: 'order', cards, start: null, words: true, vi: a.lang !== 'en', sentence: words.join(' '), mark, alts: [], winText: pair('Đúng rồi, câu đã đúng thứ tự!', 'Right, the sentence is in order!'),
      title2: ['🧩 Xếp các thẻ thành câu đúng', '🧩 Make the right sentence'],
      say: pair('Kéo các thẻ từ vào ô để thành một câu đúng.', 'Drag the word cards into the boxes to make a right sentence.'),
      hints: [pair('Câu thường bắt đầu bằng người hoặc vật, rồi tới việc làm.', 'A sentence usually starts with who or what, then what they do.'),
        pair('Từ đầu tiên là "[first]".', 'The first word is "[first]".', { first: words[0] })] };
  }
  if (a.t === 'pairs') {
    const seenL = new Set(), seenR = new Set(), ps = [];
    for (const p of r.shuffle(a.pairs || [])) {
      const [x, y] = [clean(p?.[0]), clean(p?.[1])];
      // a word on both sides ("marketing = marketing") would match two ways: left out
      if (!x || !y || x === y || seenL.has(x) || seenR.has(y) || seenL.has(y) || seenR.has(x)) continue;
      seenL.add(x); seenR.add(y); ps.push([x, y]);
    }
    if (ps.length < 2) return null;
    const use = ps.slice(0, 15), n = Math.ceil(use.length / 5), per = Math.ceil(use.length / n);
    const title = clean(a.title) || 'Nối cho đúng';
    const rounds = Array.from({ length: n }, (_, k) => use.slice(k * per, k * per + per)).filter(c => c.length >= 2)
      .map(c => ({ mode: 'own', title: [`🔗 ${title}`, `🔗 ${title}`], left: c.map(p => p[0]), right: r.shuffle(c.map(p => p[1])), match: Object.fromEntries(c) }));
    return { kind: 'pairs', rounds, expr: use.map(p => `${p[0]}–${p[1]}`).join(', '),
      say: pair('Kéo mỗi thẻ ở dưới vào ô trống cạnh đúng bạn của nó ở trên.', 'Drag each card below into the empty box next to its partner above.'),
      hints: [pair('Làm cặp chắc chắn trước, các cặp còn lại sẽ dễ hơn.', 'Do the pairs you are sure of first; the rest get easier.'),
        pair('Đọc to từng cặp xem có hợp không.', 'Say each pair aloud to hear whether it fits.')] };
  }
  if (a.t === 'speak') {
    // a speaker's name at the start of either line ("Mai: …") is shown once, under the picture, for both lines
    const who = t => /^([A-ZÀ-Ỹ][\wÀ-ỹ'’. -]{0,20}):\s+(.+)$/.exec(t);
    const lines = (a.lines || []).map(x => {
      const s = clean(x?.s), vi = clean(x?.vi), ws = who(s), wv = who(vi);
      return { s: ws ? ws[2] : s, vi: wv ? wv[2] : vi, who: (ws || wv || [])[1] || '', emoji: clean(x?.pic) || (a.mode === 'read' ? '📖' : '🗣️') };
    }).filter(x => x.s).slice(0, 12);
    if (!lines.length) return null;
    const read = a.mode === 'read';
    return { kind: 'speak', own: true, tap: read, rounds: lines, expr: clean(a.title) || lines.map(x => x.s).join(' | '),
      say: read ? pair('Đọc to từng câu: chạm 🎤 rồi đọc, máy tự dừng khi bé im lặng. Bấm 🔊 nếu muốn nghe mẫu.', 'Read each sentence aloud: tap 🎤 and read; it stops when you are quiet. Press 🔊 to hear it first.')
        : pair('Bấm 🔊 nghe câu mẫu, rồi nhấn giữ 🎤 trong lúc nói theo. Máy sẽ tô xanh những từ nghe rõ!', 'Press 🔊 to hear the sentence, then hold 🎤 while you say it. The words the machine hears clearly turn green!'),
      hints: [pair('Nói to, rõ từng từ, không cần nhanh. Bấm 🐢 để nghe chậm.', 'Speak loudly and clearly, one word at a time. Press 🐢 to hear it slowly.'),
        pair('Từ màu vàng là từ máy chưa nghe rõ: nghe mẫu lại rồi nói thêm lần nữa.', 'Yellow words were not clear: listen again, then say it once more.')] };
  }
  if (a.t === 'groups') {
    const gs = (a.groups || []).map(g => ({ name: clean(g.name), words: uniq(g.words || []) })).filter(g => g.name && g.words.length).slice(0, 3);
    if (gs.length < 2) return null;
    const seen = new Set(), per = Math.max(2, Math.floor(9 / gs.length));
    let items = [];
    gs.forEach((g, k) => { for (const w of r.shuffle(g.words)) { if (items.filter(x => x.g === `g${k}`).length >= per) break; if (seen.has(w)) continue; seen.add(w); items.push({ text: w, g: `g${k}` }); } });
    items = r.shuffle(items).map((x, i) => ({ ...x, id: i }));
    const baskets = gs.map((g, k) => ({ k: `g${k}`, name: [esc(g.name), esc(g.name)], ask: ['', ''] }));
    return { kind: 'vsort', set: 'own', items, baskets, long: items.some(x => x.text.length > 16),
      say: pair('Kéo từng thẻ vào đúng giỏ của nó.', 'Drag each card into the right basket.'),
      hints: [pair(`Các giỏ: ${gs.map(g => esc(g.name)).join(', ')}.`, `The baskets: ${gs.map(g => esc(g.name)).join(', ')}.`),
        pair('Đọc thẻ, hỏi: thẻ này thuộc giỏ nào?', 'Read the card and ask: which basket does it belong to?')] };
  }
  return null;
}

const picture = rd => (rd.pic ? `<div class="own-pic">${esc(rd.pic)}</div>` : '');

export function check(lv, id, bad) {
  if (lv.kind !== 'own') return `bài của cô: ${lv.kind}`;
  const p = quizProblem(lv); if (p) return bad(id, p);
  return `trắc nghiệm của cô: ${lv.expr}`;
}

export const css = `
.own-pic { font-size: clamp(3rem, 12vw, 4.5rem); text-align: center; line-height: 1.2; }
`;

export default { kind: 'own', icon: '🏫', gen: genOwn, screen: quizScreen(picture, ['Bé làm đúng hết rồi!', 'You got them all!']), check, css };
