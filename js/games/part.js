// Mini-game 'part' (grade 3, Bài 14 "Một phần mấy"): one of n equal parts.
//   modes: 'name'  (a cake / bar cut into n equal parts, one coloured: it is 1/n, "một phần n")
//          'equal' (which picture has 1/n coloured? the others are cut into parts that are not equal, or colour 1/m)
//          'of'    (1/n of 12 sweets = ? sweets: share them into n equal groups)
// gen: { modes: [...], parts: [2, 3, 4, 5, 6, 8], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

const WORD = { 2: ['hai', 'a half'], 3: ['ba', 'a third'], 4: ['tư', 'a quarter'], 5: ['năm', 'a fifth'], 6: ['sáu', 'a sixth'], 7: ['bảy', 'a seventh'], 8: ['tám', 'an eighth'], 9: ['chín', 'a ninth'] };
const COLORS = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#e11d48'];

// A bar (rect) or a cake (circle) cut into parts; `cuts` = part sizes (sum 1), `on` = coloured part index.
function shapeSvg({ form, cuts, on, color }, size = 110) {
  if (form === 'bar') {
    let x = 0;
    const parts = cuts.map((c, i) => { const w = c * 200; const s = `<rect x="${x}" y="0" width="${w}" height="60" fill="${i === on ? color : '#fff'}" stroke="#334155" stroke-width="3"/>`; x += w; return s; });
    return `<svg viewBox="-3 -3 206 66" width="${size * 1.7}" height="${size * 0.55}">${parts.join('')}</svg>`;
  }
  let a = -Math.PI / 2;
  const parts = cuts.map((c, i) => {
    const b = a + c * 2 * Math.PI, large = c > 0.5 ? 1 : 0;
    const p = `M50 50 L${50 + 46 * Math.cos(a)} ${50 + 46 * Math.sin(a)} A46 46 0 ${large} 1 ${50 + 46 * Math.cos(b)} ${50 + 46 * Math.sin(b)} Z`;
    a = b;
    return `<path d="${p}" fill="${i === on ? color : '#fff'}" stroke="#334155" stroke-width="2.5"/>`;
  });
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${parts.join('')}</svg>`;
}
const equalCuts = n => Array(n).fill(1 / n);
// n parts that are clearly not equal (still summing to 1): one part twice the usual size, one part much smaller
function unequalCuts(r, n) {
  const w = n === 2 ? [2.2, 1] : Array.from({ length: n }, (_, i) => (i === 0 ? 2 : i === 1 ? 0.45 : 1));
  const s = w.reduce((a, b) => a + b, 0);
  return r.shuffle(w.map(x => x / s));
}
const frac = n => `1/${n}`;

function round(r, mode, parts) {
  const n = r.pick(parts), color = r.pick(COLORS), form = r.pick(['bar', 'cake']);
  if (mode === 'name') {
    const opts = r.shuffle([n, ...r.shuffle(parts.filter(m => m !== n)).slice(0, 2), ...(parts.length < 3 ? [n + 1] : [])].slice(0, 3)).map(frac);
    return { mode, n, shapes: [{ form, cuts: equalCuts(n), on: r.int(0, n - 1), color }], options: opts, answer: opts.indexOf(frac(n)), log: `tô màu ${frac(n)}`,
      ask: ['Phần tô màu là một phần mấy của hình?', 'What fraction of the shape is coloured?'],
      why: [`Chia thành ${n} phần bằng nhau, tô 1 phần: đó là một phần ${WORD[n][0]} (${frac(n)}).`, `${n} equal parts, 1 coloured: that is ${WORD[n][1]} (${frac(n)}).`] };
  }
  if (mode === 'equal') {
    const other = r.pick(parts.filter(m => m !== n)) || n + 1;
    const right = { form, cuts: equalCuts(n), on: r.int(0, n - 1), color };
    const wrong = r.shuffle([{ form, cuts: unequalCuts(r, n), on: 0, color }, { form, cuts: equalCuts(other), on: 0, color }]);
    const shapes = r.shuffle([right, ...wrong]);
    const opts = ['A', 'B', 'C'];
    return { mode, n, shapes, labels: true, options: opts, answer: shapes.indexOf(right), log: `chọn hình tô ${frac(n)}`,
      ask: [`Hình nào đã tô màu ${frac(n)} (một phần ${WORD[n][0]})?`, `Which picture has ${frac(n)} coloured?`],
      why: [`Phải chia thành ${n} phần <b>bằng nhau</b> và tô 1 phần.`, `It must be cut into ${n} <b>equal</b> parts with 1 part coloured.`] };
  }
  // 'of': 1/n of k*n sweets
  const k = r.int(2, 5), total = n * k;
  return { mode, n, total, sweets: { n, k, e: r.pick(['🍬', '🍓', '🍪', '🍊']) }, ...numberOptions(r, k, [k + 1, k - 1, total - k, n]), log: `${frac(n)} của ${total} = ${k}`,
    ask: [`${frac(n)} của ${total} là bao nhiêu?`, `What is ${frac(n)} of ${total}?`],
    why: [`Chia ${total} thành ${n} phần bằng nhau: ${total} : ${n} = ${k}.`, `Share ${total} into ${n} equal parts: ${total} : ${n} = ${k}.`] };
}

function genPart(def, r) {
  const g = def.gen, modes = g.modes || ['name', 'equal', 'of'], parts = g.parts || [2, 3, 4, 5, 6, 8], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length], parts));
  if (new Set(rounds.map(x => x.log)).size < rounds.length) return null;
  return {
    kind: 'part', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Một phần mấy: hình được chia thành mấy phần bằng nhau, tô màu mấy phần?', 'Fractions: how many equal parts, and how many are coloured?'),
    hints: [pair('Đếm số phần bằng nhau. Chia 4 phần bằng nhau, tô 1 phần là 1/4 (một phần tư).', 'Count the equal parts. 4 equal parts, 1 coloured is 1/4.'),
      pair('Muốn tìm 1/3 của 12, lấy 12 chia cho 3.', 'To find 1/3 of 12, divide 12 by 3.')],
  };
}

function picture(rd) {
  if (rd.sweets) {
    const { n, k, e } = rd.sweets;
    return `<div class="pt-sw">${Array.from({ length: n }, (_, i) => `<span class="pt-g" style="--d:${i * 0.12}s">${Array(k).fill(e).join('')}</span>`).join('')}</div>`;
  }
  return `<div class="pt-row">${rd.shapes.map((s, i) => `<figure class="pt-fig">${shapeSvg(s)}${rd.labels ? `<figcaption>${'ABC'[i]}</figcaption>` : ''}</figure>`).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (rd.mode === 'name' && rd.options[rd.answer] !== frac(rd.n)) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'equal') {
      const s = rd.shapes[rd.answer];
      if (s.cuts.length !== rd.n || s.cuts.some(c => Math.abs(c - 1 / rd.n) > 1e-9)) return bad(id, `hình đúng không chia đều: ${rd.log}`);
      if (rd.shapes.filter(t => t.cuts.length === rd.n && t.cuts.every(c => Math.abs(c - 1 / rd.n) < 1e-9)).length !== 1) return bad(id, `nhiều hình đúng: ${rd.log}`);
    }
    if (rd.mode === 'of' && +rd.options[rd.answer] * rd.n !== rd.total) return bad(id, `sai: ${rd.log}`);
  }
  return `một phần mấy: ${lv.expr}`;
}

export const css = `
.pt-row { display: flex; flex-wrap: wrap; gap: 1rem; justify-content: center; align-items: center; }
.pt-fig { margin: 0; text-align: center; animation: p-pop .4s both; }
.pt-fig figcaption { font-weight: 900; font-size: 1.3rem; }
.pt-sw { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.pt-g { display: inline-flex; flex-wrap: wrap; max-width: 6rem; justify-content: center; padding: .3rem .4rem; border: 3px dashed #8b5cf6; border-radius: 14px; background: #f5f3ff; font-size: 1.3rem; animation: p-pop .4s var(--d, 0s) both; }
`;

export default { kind: 'part', icon: '🍰', gen: genPart, screen: quizScreen(picture, ['Bé hiểu "một phần mấy" rồi!', 'You know your fractions!']), check, css };
