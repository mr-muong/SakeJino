// Mini-game 'shapes': triangles, four-sided shapes (quadrilaterals) and circles (grade 2).
//   modes: 'which' (which of A-D is a quadrilateral / triangle?), 'count' (how many quadrilaterals / triangles?)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

// Corner points in a 100 × 100 box. A square and a rectangle are four-sided shapes too.
const SHAPES = {
  tri: [[[50, 8], [94, 90], [6, 90]], [[10, 10], [92, 88], [10, 88]], [[20, 20], [95, 55], [30, 92]], [[5, 80], [60, 12], [95, 80]]],
  quad: [[[12, 12], [88, 12], [88, 88], [12, 88]], [[4, 28], [96, 28], [96, 76], [4, 76]], [[50, 4], [94, 50], [50, 96], [6, 50]],
    [[28, 15], [72, 15], [95, 85], [5, 85]], [[15, 20], [85, 8], [92, 80], [8, 92]], [[20, 10], [96, 30], [80, 90], [4, 60]]],
  pent: [[[50, 5], [95, 38], [78, 92], [22, 92], [5, 38]]],
  circle: [null],
};
const NAME = { tri: ['hình tam giác', 'triangle'], quad: ['hình tứ giác', 'four-sided shape'] };
const FILLS = ['#fca5a5', '#93c5fd', '#fde68a', '#86efac', '#c4b5fd', '#f9a8d4', '#fdba74'];

function genShapes(def, r) {
  const modes = def.gen.modes || ['which', 'count'];
  const rounds = modes.map(mode => {
    const target = r.pick(['quad', 'quad', 'tri']);
    const others = ['tri', 'quad', 'pent', 'circle'].filter(t => t !== target);
    const shape = t => ({ t, v: r.int(0, SHAPES[t].length - 1), fill: r.pick(FILLS), rot: r.pick([0, 0, 15, -20, 30]) });
    if (mode === 'which') {
      const list = r.shuffle([shape(target), ...r.shuffle(others).slice(0, 3).map(shape)]);
      const i = list.findIndex(s => s.t === target);
      return { mode, target, list, labels: true, options: ['A', 'B', 'C', 'D'], answer: i, log: `chọn ${NAME[target][0]}`,
        ask: [`Hình nào là ${NAME[target][0]}?`, `Which one is a ${NAME[target][1]}?`],
        why: [target === 'quad' ? 'Hình tứ giác có 4 cạnh và 4 đỉnh. Đếm số cạnh của từng hình.' : 'Hình tam giác có 3 cạnh và 3 đỉnh. Đếm số cạnh của từng hình.',
          target === 'quad' ? 'A four-sided shape has 4 sides and 4 corners. Count the sides of each shape.' : 'A triangle has 3 sides and 3 corners. Count the sides of each shape.'] };
    }
    const k = r.int(2, 4), n = r.int(6, 8);
    const list = r.shuffle([...Array.from({ length: k }, () => shape(target)), ...Array.from({ length: n - k }, () => shape(r.pick(others)))]);
    const o = numberOptions(r, k, [k + 1, k - 1, k + 2, n - k]);
    return { mode, target, list, labels: false, ...o, log: `đếm ${NAME[target][0]}: ${k}`,
      ask: [`Có mấy ${NAME[target][0]}?`, `How many ${NAME[target][1]}s are there?`],
      why: [`Đếm từng hình có ${target === 'quad' ? 4 : 3} cạnh. Hình vuông và hình chữ nhật cũng là hình tứ giác.`, `Count each shape with ${target === 'quad' ? 4 : 3} sides. Squares and rectangles have 4 sides too.`] };
  });
  return {
    kind: 'shapes', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Hình tam giác có 3 cạnh. Hình tứ giác có 4 cạnh (hình vuông, hình chữ nhật cũng là hình tứ giác). Nhìn kỹ rồi trả lời.',
      'A triangle has 3 sides. A four-sided shape has 4 sides (squares and rectangles are four-sided too). Look closely and answer.'),
    hints: [pair('Đếm số cạnh: dùng ngón tay đi một vòng quanh hình.', 'Count the sides: trace around the shape with your finger.'),
      pair('Hình tròn không có cạnh thẳng nào. Hình 5 cạnh không phải hình tứ giác.', 'A circle has no straight sides. A five-sided shape is not four-sided.')],
  };
}

const svg = s => {
  const body = s.t === 'circle' ? `<circle cx="50" cy="50" r="42"/>` : `<polygon points="${SHAPES[s.t][s.v].map(p => p.join(',')).join(' ')}"/>`;
  return `<svg viewBox="0 0 100 100" class="sh-svg" style="fill:${s.fill}"><g transform="rotate(${s.rot} 50 50)">${body}</g></svg>`;
};
function picture(rd) {
  return `<div class="sh-row ${rd.labels ? 'labels' : ''}">${rd.list.map((s, i) => `<figure>${svg(s)}${rd.labels ? `<figcaption>${'ABCD'[i]}</figcaption>` : ''}</figure>`).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const k = rd.list.filter(s => s.t === rd.target).length;
    if (rd.mode === 'which' && (k !== 1 || rd.list[rd.answer].t !== rd.target)) return bad(id, 'chọn hình sai');
    if (rd.mode === 'count' && rd.options[rd.answer] !== k) return bad(id, 'đếm hình sai');
  }
  return `hình: ${lv.expr}`;
}

export const css = `
.sh-row { display: flex; flex-wrap: wrap; justify-content: center; gap: .5rem; max-width: 560px; margin: 0 auto; }
.sh-row figure { margin: 0; display: grid; justify-items: center; }
.sh-svg { width: clamp(52px, 17vw, 84px); height: auto; stroke: var(--ink); stroke-width: 3; stroke-linejoin: round; }
.sh-row figcaption { font-weight: 800; }
`;

export default { kind: 'shapes', icon: '🔷', gen: genShapes, screen: quizScreen(picture, ['Bé nhận ra các hình rất nhanh!', 'You spot shapes so fast!']), check, css };
