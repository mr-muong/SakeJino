// Mini-game 'chance': certain, possible or impossible (grade 2). A box of balls; "take one ball: you get a red one" is…
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

const COLORS = [['đỏ', 'red', '🔴'], ['xanh dương', 'blue', '🔵'], ['vàng', 'yellow', '🟡'], ['xanh lá', 'green', '🟢']];
export const CHANCE = [['Chắc chắn', 'Certain'], ['Có thể', 'Possible'], ['Không thể', 'Impossible']];

// what you get when every ball in `box` (list of colour indexes) is equally likely: 0 certain, 1 possible, 2 impossible
export const chanceOf = (box, c) => (box.every(b => b === c) ? 0 : box.includes(c) ? 1 : 2);

function genChance(def, r) {
  const n = def.gen.rounds || 4;
  // every answer at least once, then one more at random
  const wants = r.shuffle([0, 1, 2, ...Array.from({ length: Math.max(0, n - 3) }, () => r.int(0, 2))]).slice(0, n);
  const rounds = wants.map(want => {
    const cs = r.shuffle([0, 1, 2, 3]);
    let box, c;
    if (want === 0) { c = cs[0]; box = Array(r.int(3, 6)).fill(c); }
    else if (want === 1) { c = cs[0]; box = r.shuffle([...Array(r.int(1, 4)).fill(c), ...Array(r.int(1, 4)).fill(cs[1])]); }
    else { c = cs[2]; box = r.shuffle([...Array(r.int(2, 4)).fill(cs[0]), ...Array(r.int(0, 3)).fill(cs[1])]); }
    const [vi, en] = COLORS[c];
    return { box, c, options: CHANCE, answer: want, log: `bóng ${vi}: ${CHANCE[want][0]}`,
      ask: [`Nhắm mắt lấy 1 quả bóng trong hộp. Lấy được bóng <b>${vi}</b> là…`, `Close your eyes and take 1 ball from the box. Getting a <b>${en}</b> ball is…`],
      why: ['Chắc chắn: hộp chỉ có bóng màu đó. Có thể: có màu đó và cả màu khác. Không thể: hộp không có màu đó.',
        'Certain: the box only has that colour. Possible: it has that colour and others. Impossible: that colour is not in the box.'] };
  });
  return {
    kind: 'chance', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Nhìn các quả bóng trong hộp. Lấy ra 1 quả mà không nhìn: việc đó chắc chắn xảy ra, có thể xảy ra hay không thể xảy ra?',
      'Look at the balls in the box. Take one out without looking: is it certain, possible or impossible?'),
    hints: [pair('Chắc chắn: quả nào cũng đúng màu đó. Không thể: không có quả nào màu đó.', 'Certain: every ball is that colour. Impossible: no ball is that colour.'),
      pair('Có thể: trong hộp có màu đó nhưng cũng có màu khác.', 'Possible: the box has that colour, but other colours too.')],
  };
}

function picture(rd) {
  return `<div class="cc-box">${rd.box.map(b => `<span>${COLORS[b][2]}</span>`).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) if (chanceOf(rd.box, rd.c) !== rd.answer) return bad(id, `sai: hộp ${rd.box} màu ${rd.c}`);
  if (lv.rounds.length >= 3 && new Set(lv.rounds.map(x => x.answer)).size < 3) return bad(id, 'thiếu một loại đáp án');
  return `chắc chắn / có thể / không thể: ${lv.expr}`;
}

export const css = `
.cc-box { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem; max-width: 300px; margin: 0 auto; padding: .8rem 1rem 1rem;
  border: 4px solid #a16207; border-top-width: 10px; border-radius: 6px 6px 18px 18px; background: #fef3c7; font-size: clamp(1.6rem, 7vw, 2.2rem); }
`;

export default { kind: 'chance', icon: '🎲', gen: genChance, screen: quizScreen(picture, ['Bé hiểu chắc chắn, có thể, không thể rồi!', 'You know certain, possible and impossible!']), check, css };
