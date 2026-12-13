// Mini-game 'findx' (grade 3, Bài 3 and Bài 13): find the missing part of a sum, difference, product or quotient.
//   ops: '+' (? + 45 = 120, 45 + ? = 120), '-' (? - 45 = 75, 120 - ? = 75), '×' (? × 6 = 42), ':' (? : 7 = 8, 56 : ? = 7)
//   The kid picks the number; the "why" names the rule (số hạng = tổng - số hạng kia…).
// gen: { ops: ['+', '-'], max: 1000, tables: [2..9], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

const RULE = {
  '+': ['Muốn tìm số hạng, lấy tổng trừ đi số hạng kia.', 'To find a missing addend, take the other addend away from the sum.'],
  '-a': ['Muốn tìm số bị trừ, lấy hiệu cộng với số trừ.', 'To find the first number, add the difference and the number taken away.'],
  '-b': ['Muốn tìm số trừ, lấy số bị trừ trừ đi hiệu.', 'To find the number taken away, subtract the difference from the first number.'],
  '×': ['Muốn tìm thừa số, lấy tích chia cho thừa số kia.', 'To find a missing factor, divide the product by the other factor.'],
  ':a': ['Muốn tìm số bị chia, lấy thương nhân với số chia.', 'To find the dividend, multiply the quotient by the divisor.'],
  ':b': ['Muốn tìm số chia, lấy số bị chia chia cho thương.', 'To find the divisor, divide the dividend by the quotient.'],
};

function round(r, op, max, tables) {
  const first = r.int(0, 1) === 0;
  let a, b, c, x, eq, rule, calc;
  if (op === '+') {
    c = r.int(Math.min(20, max), max); a = r.int(1, c - 1); b = c - a;
    x = first ? a : b; eq = first ? `? + ${b} = ${c}` : `${a} + ? = ${c}`; rule = RULE['+']; calc = `${c} - ${first ? b : a} = ${x}`;
  } else if (op === '-') {
    a = r.int(Math.min(20, max), max); b = r.int(1, a - 1); c = a - b;
    x = first ? a : b; eq = first ? `? - ${b} = ${c}` : `${a} - ? = ${c}`; rule = RULE[first ? '-a' : '-b']; calc = first ? `${c} + ${b} = ${a}` : `${a} - ${c} = ${b}`;
  } else if (op === '×') {
    const t = r.pick(tables), k = r.int(2, 10); c = t * k;
    x = first ? k : t; eq = first ? `? × ${t} = ${c}` : `${k} × ? = ${c}`; rule = RULE['×']; calc = `${c} : ${first ? t : k} = ${x}`;
  } else {
    const t = r.pick(tables), k = r.int(2, 10); a = t * k;  // a : t = k
    x = first ? a : t; eq = first ? `? : ${t} = ${k}` : `${a} : ? = ${k}`; rule = RULE[first ? ':a' : ':b']; calc = first ? `${k} × ${t} = ${a}` : `${a} : ${k} = ${t}`;
  }
  const near = op === '+' || op === '-' ? [x + 10, x - 10, x + 1, x - 1, x + 100] : [x + 1, x - 1, x + 2, x * 2];
  return { op, eq, x, ...numberOptions(r, x, near), log: eq.replace('?', `[${x}]`),
    ask: ['Số nào thay cho dấu ? thì phép tính đúng?', 'Which number makes it right?'],
    why: [`${rule[0]} ${calc}.`, `${rule[1]} ${calc}.`] };
}

function genFindx(def, r) {
  const g = def.gen, ops = g.ops || ['+', '-'], max = g.max || 100, tables = g.tables || [2, 3, 4, 5], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, ops[i % ops.length], max, tables));
  if (new Set(rounds.map(x => x.log)).size < rounds.length) return null;
  return {
    kind: 'findx', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Tìm số còn thiếu: số nào thay cho dấu ? thì phép tính đúng?', 'Find the missing number: which number makes the sum right?'),
    hints: [pair('Nhìn xem dấu ? đứng ở chỗ nào: số hạng, số bị trừ, số trừ, thừa số, số bị chia hay số chia.', 'Look where the ? is: an addend, the first number, the number taken away, a factor, the dividend or the divisor.'),
      pair('Thử lại: đặt số em chọn vào chỗ dấu ? rồi tính xem có đúng không.', 'Check: put your number in place of ? and work it out.')],
  };
}

const picture = rd => `<div class="fx-eq">${rd.eq.split(' ').map(p => `<span class="${p === '?' ? 'q' : ''}">${p}</span>`).join(' ')}</div>`;

function solve(eq, x) {
  const [l, c] = eq.split(' = '), [a, op, b] = l.split(' ').map(v => (v === '?' ? x : v));
  const v = op === '+' ? +a + +b : op === '-' ? +a - +b : op === '×' ? +a * +b : +a / +b;
  return v === +c;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (+rd.options[rd.answer] !== rd.x || !solve(rd.eq, rd.x)) return bad(id, `sai: ${rd.eq} / ${rd.x}`);
    if (rd.options.filter(o => solve(rd.eq, +o)).length !== 1) return bad(id, `nhiều đáp án: ${rd.eq}`);
    if (rd.x <= 0) return bad(id, `số không dương: ${rd.eq}`);
  }
  return `tìm số: ${lv.expr}`;
}

export const css = `
.fx-eq { font-size: 2.3rem; font-weight: 900; text-align: center; letter-spacing: .04em; }
.fx-eq .q { display: inline-block; min-width: 1.6em; border: 3px dashed #e11d48; border-radius: 12px; color: #e11d48; animation: p-pop .5s both; }
`;

export default { kind: 'findx', icon: '❓', gen: genFindx, screen: quizScreen(picture, ['Bé tìm số giỏi quá!', 'Great number finding!']), check, css };
