// Mini-game 'polyline': a broken line made of straight parts with their lengths in cm (grade 2).
//   modes: 'count' (how many straight parts?), 'total' (how long is it? = the sum of the parts)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

const NAMES = 'ABCDEF';

function genPolyline(def, r) {
  const g = def.gen;
  const modes = g.modes || ['count', 'total', 'total'];
  const rounds = modes.map(mode => {
    const k = r.int(2, mode === 'count' ? 5 : 4);
    const lens = Array.from({ length: k }, () => r.int(2, 9));
    // zigzag points in a 300 × 130 box, wider parts for longer lengths
    const total = lens.reduce((a, b) => a + b, 0);
    let x = 20;
    const pts = [[x, r.int(20, 110)]];
    for (const len of lens) {
      x += Math.round(260 * len / total);
      let y; do { y = r.int(15, 115); } while (Math.abs(y - pts[pts.length - 1][1]) < 35);
      pts.push([x, y]);
    }
    const name = NAMES.slice(0, k + 1);
    if (mode === 'count') {
      const o = numberOptions(r, k, [k + 1, k - 1, k + 2]);
      return { mode, lens, pts, name, ...o, log: `đường gấp khúc ${name}: ${k} đoạn`,
        ask: [`Đường gấp khúc ${name} gồm mấy đoạn thẳng?`, `How many straight parts does the broken line ${name} have?`],
        why: ['Mỗi đoạn thẳng nằm giữa hai điểm liền nhau. Đếm lại từng đoạn nhé.', 'Each straight part lies between two points next to each other. Count them again.'] };
    }
    const o = numberOptions(r, total, [total - lens[k - 1], total + 1, total - 1, total + 2, total + 10]);
    return { mode, lens, pts, name, options: o.options.map(v => `${v} cm`), answer: o.answer, log: `${lens.join(' + ')} = ${total} cm`,
      ask: [`Đường gấp khúc ${name} dài bao nhiêu?`, `How long is the broken line ${name}?`],
      why: [`Cộng độ dài tất cả các đoạn: ${lens.join(' + ')}.`, `Add the lengths of all the parts: ${lens.join(' + ')}.`] };
  });
  return {
    kind: 'polyline', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Đường gấp khúc gồm nhiều đoạn thẳng nối tiếp nhau. Độ dài đường gấp khúc là tổng độ dài các đoạn thẳng.', 'A broken line is made of straight parts joined end to end. Its length is the sum of its parts.'),
    hints: [pair('Mỗi đoạn thẳng nằm giữa hai chấm liền nhau, ví dụ đoạn AB, đoạn BC.', 'Each straight part lies between two dots next to each other, like AB and BC.'),
      pair('Độ dài = đoạn thứ nhất + đoạn thứ hai + … (đừng quên đoạn cuối).', 'Length = first part + second part + … (do not forget the last one).')],
  };
}

function picture(rd) {
  const segs = rd.lens.map((len, i) => {
    const [x1, y1] = rd.pts[i], [x2, y2] = rd.pts[i + 1];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return rd.mode === 'total' ? `<text x="${mx + 8}" y="${my - 6}" class="pl-len">${len} cm</text>` : '';
  }).join('');
  const dots = rd.pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" class="pl-dot"/><text x="${x}" y="${y < 40 ? y + 22 : y - 12}" class="pl-name">${rd.name[i]}</text>`).join('');
  return `<svg class="pl-svg" viewBox="0 0 320 135" role="img"><polyline points="${rd.pts.map(p => p.join(',')).join(' ')}" class="pl-line"/>${segs}${dots}</svg>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (rd.pts.length !== rd.lens.length + 1) return bad(id, 'số điểm sai');
    const want = rd.mode === 'count' ? String(rd.lens.length) : `${rd.lens.reduce((a, b) => a + b, 0)} cm`;
    if (String(rd.options[rd.answer]) !== want) return bad(id, `đáp án sai ${rd.options[rd.answer]} ≠ ${want}`);
  }
  return `đường gấp khúc: ${lv.expr}`;
}

export const css = `
.pl-svg { width: min(100%, 520px); display: block; margin: 0 auto; }
.pl-line { fill: none; stroke: var(--primary); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
.pl-dot { fill: var(--ink); }
.pl-name { font: 800 15px system-ui, sans-serif; fill: var(--ink); text-anchor: middle; }
.pl-len { font: 700 13px system-ui, sans-serif; fill: var(--muted); }
`;

export default { kind: 'polyline', icon: '📏', gen: genPolyline, screen: quizScreen(picture, ['Bé đo đường gấp khúc giỏi quá!', 'You measure broken lines like a pro!']), check, css };
