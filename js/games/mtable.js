// Mini-game 'mtable' (grade 2, chủ đề 8): multiplication and division facts of the 2 and 5 tables.
//   modes: 'add' (2 + 2 + 2 = ? as a multiplication), 'mul' (5 × 3 = ?), 'div' (10 : 2 = ?),
//          'name' (thừa số / tích, số bị chia / số chia / thương), 'link' (2 × 4 = 8, so 8 : 2 = ?)
// gen: { tables: [2, 5], modes: [...], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

const NAMES_X = [['Thừa số', 'Factor'], ['Tích', 'Product']];
const NAMES_D = [['Số bị chia', 'Dividend'], ['Số chia', 'Divisor'], ['Thương', 'Quotient']];

function nearby(r, right, more) {
  const w = [...new Set([right + 1, right - 1, right + 2, ...more].filter(x => x > 0 && x !== right))];
  const options = r.shuffle([right, ...r.shuffle(w).slice(0, 3)]);
  return { options, answer: options.indexOf(right) };
}

function round(r, mode, tables) {
  const t = r.pick(tables), k = r.int(1, 10), p = t * k;
  if (mode === 'add') {
    const n = r.int(2, 5);
    const right = `${t} × ${n}`, opts = r.shuffle([right, `${n} × ${t}`, `${t} + ${n}`].filter((x, i, a) => a.indexOf(x) === i));
    return { mode, t, n, show: { e: t === 2 ? '🧦' : '🖐️', groups: n, per: t }, options: opts, answer: opts.indexOf(right), log: `${Array(n).fill(t).join(' + ')} = ${right}`,
      ask: [`${Array(n).fill(t).join(' + ')} = ${t * n}. Viết thành phép nhân nào?`, `${Array(n).fill(t).join(' + ')} = ${t * n}. Which multiplication is it?`],
      why: [`${t} được lấy ${n} lần: viết ${t} × ${n}.`, `${t} taken ${n} times: write ${t} × ${n}.`] };
  }
  if (mode === 'mul') {
    const L = nearby(r, p, [p + t, p - t, t + k]);
    return { mode, show: { e: t === 2 ? '🧦' : '🖐️', groups: k, per: t }, ...L, log: `${t} × ${k} = ${p}`,
      ask: [`${t} × ${k} = ?`, `${t} × ${k} = ?`], why: [`Đếm thêm ${t}: ${Array.from({ length: k }, (_, i) => t * (i + 1)).join(', ')}.`, `Count on in ${t}s: ${Array.from({ length: k }, (_, i) => t * (i + 1)).join(', ')}.`] };
  }
  if (mode === 'div' || mode === 'link') {
    const L = nearby(r, k, [t, k + 2]);
    const ask = mode === 'link' ? [`Biết ${t} × ${k} = ${p}. Vậy ${p} : ${t} = ?`, `${t} × ${k} = ${p}. So ${p} : ${t} = ?`] : [`${p} : ${t} = ?`, `${p} : ${t} = ?`];
    return { mode, show: { e: '🍬', groups: t, per: k, share: true }, ...L, log: `${p} : ${t} = ${k}`, ask,
      why: [`Nhớ bảng nhân ${t}: ${t} × ${k} = ${p}, nên ${p} : ${t} = ${k}.`, `Think of the ${t} table: ${t} × ${k} = ${p}, so ${p} : ${t} = ${k}.`] };
  }
  // name ('namex' multiplication, 'named' division, 'name' either)
  if (mode === 'namex' || (mode === 'name' && r.int(0, 1) === 0)) {
    const which = r.int(0, 2), names = ['thừa số thứ nhất', 'thừa số thứ hai', 'tích'];
    const val = [t, k, p][which], ans = which === 2 ? 1 : 0;
    if (new Set([t, k, p]).size < 3) return round(r, mode === 'namex' ? 'namex' : 'mul', tables);
    return { mode, show: null, eq: `${t} × ${k} = ${p}`, mark: which, options: NAMES_X, answer: ans, log: `${t} × ${k} = ${p}: ${val} là ${NAMES_X[ans][0].toLowerCase()}`,
      ask: [`Trong phép nhân ${t} × ${k} = ${p}, số <b>${val}</b> gọi là gì?`, `In ${t} × ${k} = ${p}, what is <b>${val}</b> called?`],
      why: ['Hai số nhân với nhau là thừa số, kết quả là tích.', 'The numbers multiplied are factors; the answer is the product.'] };
  }
  const which = r.int(0, 2), val = [p, t, k][which];
  if (new Set([p, t, k]).size < 3) return round(r, mode === 'named' ? 'named' : 'div', tables);
  return { mode, show: null, eq: `${p} : ${t} = ${k}`, mark: which, options: NAMES_D, answer: which, log: `${p} : ${t} = ${k}: ${val} là ${NAMES_D[which][0].toLowerCase()}`,
    ask: [`Trong phép chia ${p} : ${t} = ${k}, số <b>${val}</b> gọi là gì?`, `In ${p} : ${t} = ${k}, what is <b>${val}</b> called?`],
    why: ['Số bị chia đứng trước dấu chia, số chia đứng sau, kết quả là thương.', 'Dividend before the sign, divisor after it, the answer is the quotient.'] };
}

function genMtable(def, r) {
  const g = def.gen, tables = g.tables || [2, 5], modes = g.modes || ['mul', 'div'], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length], tables));
  if (new Set(rounds.map(x => x.log)).size < rounds.length) return null;
  return {
    kind: 'mtable', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Phép nhân, phép chia: nhìn hình, nhớ bảng nhân rồi chọn đáp án đúng.', 'Times and sharing: look at the picture, think of the table, pick the answer.'),
    hints: [pair('Phép nhân là cộng nhiều số giống nhau: 2 × 3 = 2 + 2 + 2.', 'Multiplying is adding the same number: 2 × 3 = 2 + 2 + 2.'),
      pair('Phép chia ngược với phép nhân: 2 × 4 = 8 nên 8 : 2 = 4.', 'Dividing undoes multiplying: 2 × 4 = 8, so 8 : 2 = 4.')],
  };
}

function picture(rd) {
  if (!rd.show) {
    const parts = rd.eq.split(' ');
    const idx = [0, 2, 4][rd.mark];
    return `<div class="mt-eq">${parts.map((x, i) => `<span class="${i === idx ? 'on' : ''}">${x}</span>`).join(' ')}</div>`;
  }
  const { e, groups, per, share } = rd.show;
  const box = k => `<span class="mt-g" style="--d:${k * 0.15}s">${Array(per).fill(e).join('')}</span>`;
  return `<div class="mt-pic ${share ? 'share' : ''}">${Array.from({ length: groups }, (_, k) => box(k)).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const pick = String(Array.isArray(rd.options[rd.answer]) ? rd.options[rd.answer][0] : rd.options[rd.answer]);
    const m = rd.log.match(/^(\d+) ([×:]) (\d+) = (\d+)/);
    if (m && !rd.mode.startsWith('name')) {
      const [, a, op, b, c] = m;
      if ((op === '×' ? +a * +b : +a / +b) !== +c) return bad(id, `sai: ${rd.log}`);
      if ((rd.mode === 'mul' && +pick !== +c) || ((rd.mode === 'div' || rd.mode === 'link') && +pick !== +c)) return bad(id, `đáp án sai: ${rd.log} / ${pick}`);
    }
    if (rd.mode === 'add' && pick !== `${rd.t} × ${rd.n}`) return bad(id, `sai: ${rd.log}`);
  }
  return `bảng nhân, chia: ${lv.expr}`;
}

export const css = `
.mt-pic { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.mt-g { display: inline-flex; flex-wrap: wrap; max-width: 6.5rem; justify-content: center; padding: .3rem .4rem; border: 3px solid #f59e0b; border-radius: 14px; background: #fffbeb; font-size: 1.3rem; animation: p-pop .4s var(--d, 0s) both; }
.mt-pic.share .mt-g { border-color: #8b5cf6; background: #f5f3ff; }
.mt-eq { font-size: 2.2rem; font-weight: 900; text-align: center; letter-spacing: .05em; }
.mt-eq span.on { color: #e11d48; text-decoration: underline wavy; }
`;

export default { kind: 'mtable', icon: '✖️', gen: genMtable, screen: quizScreen(picture, ['Bé thuộc bảng nhân, bảng chia rồi!', 'You know the times tables!']), check, css };
