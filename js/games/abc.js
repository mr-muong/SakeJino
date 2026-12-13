// Mini-game 'abc': the Vietnamese alphabet (29 letters, "bảng chữ cái" in grade 2).
// mode 'order': put 4–6 letters that follow each other in order (shown with the 'order' cards screen);
// mode 'next': which letter comes right after / before? (quiz).
// gen: { mode: 'order' | 'next', n, rounds, from, to } (from / to: part of the alphabet, as letter indexes)
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

export const ABC = ['a', 'ă', 'â', 'b', 'c', 'd', 'đ', 'e', 'ê', 'g', 'h', 'i', 'k', 'l', 'm', 'n', 'o', 'ô', 'ơ', 'p', 'q', 'r', 's', 't', 'u', 'ư', 'v', 'x', 'y'];

function genAbc(def, r) {
  const g = def.gen;
  const lo = g.from || 0, hi = Math.min(ABC.length - 1, g.to ?? ABC.length - 1);
  if (g.mode === 'order') {
    const n = g.n || 5;
    const s = r.int(lo, hi - n + 1);
    const letters = ABC.slice(s, s + n);
    const cards = letters.map((w, i) => ({ id: i, big: w, vi: '', en: '' }));
    return {
      kind: 'order', cards, start: null, words: true, vi: true, sentence: letters.join(' '), alts: [], title2: ['🔤 a ă â b c …', '🔤 a ă â b c …'],
      say: pair('Xếp các chữ cái theo đúng thứ tự trong bảng chữ cái tiếng Việt.', 'Put the letters in the order of the Vietnamese alphabet.'),
      hints: [pair('Đọc thầm bảng chữ cái từ đầu: a, ă, â, b, c, d, đ, e, ê…', 'Say the alphabet from the start: a, ă, â, b, c, d, đ, e, ê…'),
        pair('Chữ đứng đầu là "[first]".', 'The first letter is "[first]".', { first: letters[0] })],
    };
  }
  const n = g.rounds || 4;
  const rounds = Array.from({ length: n }, () => {
    const after = r.int(0, 1) === 1;
    const i = after ? r.int(Math.max(lo, 0), hi - 1) : r.int(Math.max(lo, 1), hi);
    const right = ABC[after ? i + 1 : i - 1];
    const near = [ABC[i], ABC[i + 2], ABC[i - 2], ABC[after ? i - 1 : i + 1]].filter(x => x && x !== right);
    const options = r.shuffle([right, ...r.shuffle([...new Set(near)]).slice(0, 3)]);
    return { letter: ABC[i], after, options, answer: options.indexOf(right), log: `${after ? 'sau' : 'trước'} ${ABC[i]}: ${right}`,
      ask: after ? [`Chữ cái nào đứng ngay <b>sau</b> chữ <b>${ABC[i]}</b>?`, `Which letter comes right <b>after</b> <b>${ABC[i]}</b>?`]
        : [`Chữ cái nào đứng ngay <b>trước</b> chữ <b>${ABC[i]}</b>?`, `Which letter comes right <b>before</b> <b>${ABC[i]}</b>?`],
      why: ['Đọc bảng chữ cái ở trên, tìm chữ đó rồi nhìn sang bên cạnh.', 'Find the letter in the alphabet above and look next to it.'] };
  });
  return {
    kind: 'abc', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Bảng chữ cái tiếng Việt có 29 chữ cái. Tìm chữ cái đứng trước hoặc đứng sau.', 'The Vietnamese alphabet has 29 letters. Find the letter before or after.'),
    hints: [pair('Chữ có dấu mũ, dấu móc đứng ngay sau chữ gốc: a, ă, â; o, ô, ơ; u, ư.', 'Letters with marks come right after the plain letter: a, ă, â; o, ô, ơ; u, ư.'),
      pair('Đọc to từ chữ a để tìm.', 'Say it aloud from a to find it.')],
  };
}

// The alphabet strip; letters of this round light up (the asked letter, a gap for the answer)
function picture(rd) {
  const i = ABC.indexOf(rd.letter), gap = rd.after ? i + 1 : i - 1;
  return `<div class="abc-strip">${ABC.map((c, k) => `<span class="${k === i ? 'on' : ''} ${k === gap ? 'gap' : ''}">${k === gap ? '?' : c}</span>`).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const i = ABC.indexOf(rd.letter);
    if (rd.options[rd.answer] !== ABC[rd.after ? i + 1 : i - 1]) return bad(id, `sai: ${rd.log}`);
  }
  return `bảng chữ cái: ${lv.expr}`;
}

export const css = `
.abc-strip { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; max-width: 34rem; margin: 0 auto; }
.abc-strip span { width: 2.1rem; height: 2.3rem; display: grid; place-items: center; font-size: 1.25rem; font-weight: 800; border-radius: 8px; background: #fff; border: 2px solid #cbd5e1; }
.abc-strip span.on { background: #fde68a; border-color: var(--line); animation: p-bob 1.4s ease-in-out infinite; }
.abc-strip span.gap { background: #fee2e2; border: 2px dashed #e11d48; color: #e11d48; }
`;

export default { kind: 'abc', icon: '🔤', gen: genAbc, screen: quizScreen(picture, ['Bé thuộc bảng chữ cái rồi!', 'You know the alphabet!']), check, css };
