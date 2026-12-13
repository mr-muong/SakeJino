// Mini-game 'lines' (grade 2, "Điểm, đoạn thẳng, đường thẳng, đường cong, ba điểm thẳng hàng").
//   modes: 'kind' (is it a segment, a straight line or a curve?), 'row' (are the three points in a straight row?),
//          'count' (how many segments join these points?)
// gen: { modes: [...], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

const KINDS = [['Đoạn thẳng', 'Line segment'], ['Đường thẳng', 'Straight line'], ['Đường cong', 'Curved line']];
const YESNO = [['Thẳng hàng', 'In a straight row'], ['Không thẳng hàng', 'Not in a straight row']];
const NAMES = ['A', 'B', 'C', 'D', 'M', 'N', 'O', 'P'];

function round(r, mode) {
  if (mode === 'kind') {
    const k = r.int(0, 2);
    const [p, q] = r.shuffle(NAMES).slice(0, 2);
    // a few shapes for each kind, drawn on a 300 x 130 board
    const y1 = r.int(20, 110), y2 = r.int(20, 110);
    const shape = k === 0 ? { x1: r.int(40, 90), y1, x2: r.int(210, 260), y2, p, q }
      : k === 1 ? { x1: 0, y1, x2: 300, y2 }
      : { d: r.pick(['M20 100 C 80 10, 150 10, 180 70 S 260 120, 285 40', 'M30 60 C 90 130, 200 130, 270 60', 'M20 30 Q 150 140 280 30', 'M40 110 C 40 20, 140 20, 150 65 S 260 110, 260 20']) };
    return { mode, k, shape, options: KINDS, answer: k, log: KINDS[k][0],
      ask: ['Hình vẽ dưới đây là gì?', 'What is this drawing?'],
      why: ['Đoạn thẳng có hai đầu là hai điểm. Đường thẳng kéo dài mãi về hai phía, không có đầu. Đường cong thì uốn lượn.',
        'A segment has two end points. A straight line goes on both ways with no ends. A curve bends.'] };
  }
  if (mode === 'row') {
    const yes = r.int(0, 1) === 0;
    const names = r.shuffle(NAMES).slice(0, 3);
    const x0 = r.int(30, 60), x1 = r.int(130, 170), x2 = r.int(240, 270);
    const y0 = r.int(20, 110), y2 = r.int(20, 110);
    const line = x => y0 + (y2 - y0) * (x - x0) / (x2 - x0);
    let y1 = line(x1);
    if (!yes) y1 = y1 > 65 ? y1 - r.int(35, 50) : y1 + r.int(35, 50);
    const pts = [[x0, y0], [x1, Math.round(y1)], [x2, y2]];
    return { mode, yes, pts, names, options: YESNO, answer: yes ? 0 : 1, log: `${names.join('')}: ${yes ? 'thẳng hàng' : 'không thẳng hàng'}`,
      ask: [`Ba điểm ${names.join(', ')} có thẳng hàng không? (Dùng thước kẻ thử nhé!)`, `Are the points ${names.join(', ')} in a straight row? (Try it with a ruler!)`],
      why: ['Đặt thước qua hai điểm ở hai đầu: nếu điểm ở giữa cũng nằm trên mép thước thì ba điểm thẳng hàng.',
        'Lay a ruler through the two end points: if the middle point is on the ruler too, the three points are in a row.'] };
  }
  // count: points on a straight row, every pair joined by a segment (2 points: 1, 3 points: 3, 4 points: 6) or a triangle / shape outline
  const n = r.int(2, 4);
  const names = NAMES.slice(0, n);
  const pts = names.map((_, i) => [40 + i * (220 / (n - 1)), 65]);
  const count = (n * (n - 1)) / 2;
  const opts = r.shuffle([...new Set([count, n - 1, count + 1, n])].filter(x => x > 0)).slice(0, 3);
  if (!opts.includes(count)) opts[0] = count;
  const options = r.shuffle(opts);
  return { mode, n, pts, names, options, answer: options.indexOf(count), log: `${n} điểm thẳng hàng: ${count} đoạn thẳng`,
    ask: [`Có bao nhiêu đoạn thẳng có hai đầu là hai trong các điểm ${names.join(', ')}?`, `How many segments have two of the points ${names.join(', ')} as their ends?`],
    why: ['Kể tên từng đoạn: bắt đầu từ điểm đầu tiên nối với từng điểm còn lại, rồi tới điểm thứ hai…',
      'Name each one: join the first point to every other point, then the second point…'] };
}

function genLines(def, r) {
  const g = def.gen, modes = g.modes || ['kind', 'row'], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length]));
  if (modes.includes('kind') && n >= 3 && new Set(rounds.filter(x => x.mode === 'kind').map(x => x.k)).size < Math.min(3, rounds.filter(x => x.mode === 'kind').length)) return null;
  return {
    kind: 'lines', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Nhìn hình vẽ thật kỹ rồi chọn câu trả lời đúng.', 'Look at the drawing carefully, then pick the right answer.'),
    hints: [pair('Đoạn thẳng có hai đầu. Đường thẳng không có đầu, kéo dài mãi. Đường cong uốn lượn.', 'A segment has two ends. A straight line has no ends. A curve bends.'),
      pair('Ba điểm thẳng hàng khi cùng nằm trên một đường thẳng.', 'Three points are in a row when they are on one straight line.')],
  };
}

const dot = (x, y, name, d = 0) => `<circle cx="${x}" cy="${y}" r="7" class="ln-dot" style="--d:${d}s"/>${name ? `<text x="${x}" y="${y - 11}" class="ln-name">${name}</text>` : ''}`;
function picture(rd) {
  let body = '';
  if (rd.mode === 'kind') {
    const s = rd.shape;
    if (rd.k === 0) body = `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" class="ln-draw"/>${dot(s.x1, s.y1, s.p, 0.6)}${dot(s.x2, s.y2, s.q, 0.8)}`;
    else if (rd.k === 1) body = `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" class="ln-draw"/>`;
    else body = `<path d="${s.d}" class="ln-draw"/>`;
  } else if (rd.mode === 'row') {
    body = rd.pts.map(([x, y], i) => dot(x, y, rd.names[i], i * 0.25)).join('') + `<line x1="${rd.pts[0][0]}" y1="${rd.pts[0][1]}" x2="${rd.pts[2][0]}" y2="${rd.pts[2][1]}" class="ln-ruler"/>`;
  } else {
    body = `<line x1="${rd.pts[0][0]}" y1="65" x2="${rd.pts[rd.n - 1][0]}" y2="65" class="ln-draw"/>` + rd.pts.map(([x, y], i) => dot(x, y, rd.names[i], i * 0.2)).join('');
  }
  return `<svg class="ln-svg" viewBox="0 0 300 130" role="img">${body}</svg>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (rd.mode === 'row') {
      const [[ax, ay], [bx, by], [cx, cy]] = rd.pts;
      const cross = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / Math.hypot(cx - ax, cy - ay);
      if (rd.yes ? cross > 1.5 : cross < 20) return bad(id, `ba điểm sai: ${rd.log} (lệch ${cross.toFixed(1)})`);
    }
    if (rd.mode === 'count' && rd.options[rd.answer] !== (rd.n * (rd.n - 1)) / 2) return bad(id, `đếm sai: ${rd.log}`);
  }
  return `điểm, đoạn thẳng, đường: ${lv.expr}`;
}

export const css = `
.ln-svg { width: min(100%, 26rem); display: block; margin: 0 auto; background: #fffdf5; border: 2px dashed #cbd5e1; border-radius: 12px; overflow: visible; }
.ln-draw { stroke: #2563eb; stroke-width: 5; fill: none; stroke-linecap: round; stroke-dasharray: 600; stroke-dashoffset: 600; animation: ln-draw 1.2s ease-out forwards; }
.ln-ruler { stroke: #f59e0b; stroke-width: 10; stroke-opacity: .25; stroke-linecap: round; opacity: 0; animation: p-pop .4s 1.6s forwards; }
.ln-dot { fill: #e11d48; animation: p-pop .35s var(--d, 0s) both; transform-box: fill-box; transform-origin: center; }
.ln-name { font: 800 19px system-ui, sans-serif; text-anchor: middle; fill: #111; }
@keyframes ln-draw { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) { .ln-draw { animation: none; stroke-dashoffset: 0; } .ln-ruler { animation: none; opacity: 1; } }
`;

export default { kind: 'lines', icon: '📍', gen: genLines, screen: quizScreen(picture, ['Bé phân biệt được điểm, đoạn thẳng, đường thẳng rồi!', 'You know points, segments and lines!']), check, css };
