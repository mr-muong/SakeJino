// Mini-game 'sum3' (grade 2, chủ đề 12): add and subtract three-digit numbers written in columns (trăm, chục, đơn vị).
// The picture is the column sum with a place-value header; the kid picks the right result.
// gen: { op: '+' | '-' | 'mix', carry: true | false, rounds, round10: true (round hundreds / tens only) }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

const digits = n => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
// does a + b (or a − b) carry / borrow in any column?
function carries(a, b, op) {
  const [x, y] = [digits(a), digits(b)];
  if (op === '+') return x[2] + y[2] > 9 || x[1] + y[1] + (x[2] + y[2] > 9 ? 1 : 0) > 9;
  return x[2] < y[2] || x[1] - (x[2] < y[2] ? 1 : 0) < y[1];
}

function round(r, op, carry, round10) {
  for (let tries = 0; tries < 300; tries++) {
    let a, b;
    if (round10) { a = r.int(1, 9) * (r.int(0, 1) ? 100 : 10) + (r.int(0, 1) ? r.int(1, 9) * 10 : 0); b = r.int(1, 9) * (r.int(0, 1) ? 100 : 10); }
    else { a = r.int(op === '+' ? 100 : 200, op === '+' ? 899 : 999); b = r.int(op === '+' ? 10 : 10, op === '+' ? 999 - a : a - 1); }
    if (op === '+' && a + b > 1000) continue;
    if (op === '-' && b >= a) continue;
    if (!round10 && carries(a, b, op) !== carry) continue;
    if (a < 100) continue;
    const c = op === '+' ? a + b : a - b;
    // near misses: forgot the carry / borrow, slipped a column, swapped tens
    const miss = op === '+' ? [c - 10, c - 100, c + 10, c + 1] : [c + 10, c + 100, c - 10, c - 1];
    const w = [...new Set(miss.filter(x => x > 0 && x !== c && x < 1001))];
    const options = r.shuffle([c, ...r.shuffle(w).slice(0, 3)]);
    return { a, b, op, c, options, answer: options.indexOf(c), log: `${a} ${op === '+' ? '+' : '−'} ${b} = ${c}`,
      ask: [`Đặt tính rồi tính: ${a} ${op === '+' ? '+' : '−'} ${b} = ?`, `Work it out in columns: ${a} ${op === '+' ? '+' : '−'} ${b} = ?`],
      why: op === '+' ? ['Cộng từ phải sang trái: đơn vị, rồi chục, rồi trăm. Được 10 thì viết 0, nhớ 1 sang hàng bên trái.', 'Add right to left: ones, tens, hundreds. 10 or more: write the ones, carry 1.']
        : ['Trừ từ phải sang trái. Số trên bé hơn số dưới thì mượn 1 chục (hoặc 1 trăm) ở hàng bên trái.', 'Subtract right to left. If the top digit is smaller, borrow 1 from the next column.'] };
  }
  return null;
}

function genSum3(def, r) {
  const g = def.gen, n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, g.op === 'mix' ? (i % 2 ? '-' : '+') : g.op || '+', g.carry ?? false, !!g.round10));
  if (rounds.some(x => !x)) return null;
  return {
    kind: 'sum3', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Đặt tính thẳng cột: trăm thẳng trăm, chục thẳng chục, đơn vị thẳng đơn vị. Tính rồi chọn kết quả đúng.',
      'Line the numbers up: hundreds, tens and ones in their columns. Work it out, then pick the answer.'),
    hints: [pair('Tính từ phải sang trái, bắt đầu ở hàng đơn vị.', 'Work right to left, starting with the ones.'),
      pair('Nhớ 1 hoặc mượn 1 thì đừng quên cộng / trừ ở hàng bên trái nhé.', 'If you carry or borrow 1, remember it in the next column.')],
  };
}

function picture(rd) {
  const cells = n => digits(n).map((d, i) => `<td>${(i === 0 && n < 100) || (i === 1 && n < 10) ? '' : d}</td>`).join('');
  return `<table class="s3"><tr><td></td><th class="h0">T</th><th class="h1">C</th><th class="h2">Đ</th></tr>
    <tr><td class="s3-op" rowspan="2">${rd.op === '+' ? '+' : '−'}</td>${cells(rd.a)}</tr><tr>${cells(rd.b)}</tr>
    <tr class="s3-res"><td></td><td>?</td><td>?</td><td>?</td></tr></table>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const c = rd.op === '+' ? rd.a + rd.b : rd.a - rd.b;
    if (c !== rd.c || rd.options[rd.answer] !== c || c < 0 || c > 1000) return bad(id, `sai: ${rd.log}`);
  }
  return `tính cột số có ba chữ số: ${lv.expr}`;
}

export const css = `
.s3 { margin: 0 auto; border-collapse: collapse; font-size: clamp(1.8rem, 7vw, 2.4rem); font-weight: 900; font-variant-numeric: tabular-nums; }
.s3 td, .s3 th { width: 1.4em; text-align: center; padding: 0 .1em; line-height: 1.25; }
.s3 th { font-size: .4em; color: #fff; border-radius: 6px; }
.s3 th.h0 { background: #0ea5e9; } .s3 th.h1 { background: #22c55e; } .s3 th.h2 { background: #f59e0b; }
.s3 td.s3-op { vertical-align: middle; color: #e11d48; }
.s3 tr.s3-res td + td { border-top: 4px solid currentColor; color: #e11d48; }
.s3 td { animation: p-pop .35s both; }
`;

export default { kind: 'sum3', icon: '🧾', gen: genSum3, screen: quizScreen(picture, ['Bé tính cột số có ba chữ số giỏi lắm!', 'Great column sums!']), check, css };
