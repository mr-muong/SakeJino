// Mini-game 'num100' (grade 2, chủ đề 1 "Ôn tập và bổ sung"): numbers to 100.
//   modes: 'tens'  (47 = 4 chục 7 đơn vị, with tens rods and ones cubes)
//          'cmp'   (compare two numbers: >, <, =)
//          'line'  (tia số: the missing number on a number line, step 1 or 10)
//          'nb'    (số liền trước / số liền sau)
//          'terms' (số hạng, tổng; số bị trừ, số trừ, hiệu)
//          'diff'  (hơn, kém nhau bao nhiêu: 17 hơn 9 là 8)
// gen: { modes: [...], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

const ADD_NAMES = [['Số hạng', 'Addend'], ['Tổng', 'Sum']];
const SUB_NAMES = [['Số bị trừ', 'Minuend'], ['Số trừ', 'Subtrahend'], ['Hiệu', 'Difference']];

function nearby(r, right, more, lo = 0, hi = 100) {
  const w = [...new Set([right + 1, right - 1, right + 10, right - 10, ...more].filter(x => x >= lo && x <= hi && x !== right))];
  const options = r.shuffle([right, ...r.shuffle(w).slice(0, 3)]);
  return { options, answer: options.indexOf(right) };
}

function round(r, mode) {
  if (mode === 'tens') {
    const t = r.int(1, 9), o = r.int(0, 9), n = t * 10 + o;
    const right = `${t} chục ${o} đơn vị`;
    const wrong = [`${o} chục ${t} đơn vị`, `${t} chục ${(o + 1) % 10} đơn vị`, `${Math.max(1, t - 1)} chục ${o} đơn vị`].filter(x => x !== right);
    const options = r.shuffle([right, ...[...new Set(wrong)].slice(0, 3)]);
    return { mode, n, t, o, options, answer: options.indexOf(right), log: `${n} = ${right}`,
      ask: [`Số <b>${n}</b> gồm mấy chục và mấy đơn vị?`, `How many tens and ones make <b>${n}</b>?`],
      why: [`Chữ số ${t} ở hàng chục, chữ số ${o} ở hàng đơn vị.`, `${t} is in the tens place, ${o} in the ones place.`] };
  }
  if (mode === 'cmp') {
    let a = r.int(10, 99), b = r.int(10, 99);
    const k = r.int(0, 5);
    if (k === 0) b = a; else if (k <= 2) b = Math.floor(a / 10) * 10 + r.int(0, 9); // same tens: look at the ones
    const right = a > b ? '>' : a < b ? '<' : '=';
    const options = ['>', '<', '='];
    return { mode, a, b, options, answer: options.indexOf(right), log: `${a} ${right} ${b}`,
      ask: [`Điền dấu: ${a} ? ${b}`, `Which sign: ${a} ? ${b}`],
      why: [Math.floor(a / 10) === Math.floor(b / 10) ? 'Hai số có cùng chữ số hàng chục: so sánh chữ số hàng đơn vị.' : 'So sánh chữ số hàng chục trước: số nào có hàng chục lớn hơn thì lớn hơn.',
        Math.floor(a / 10) === Math.floor(b / 10) ? 'Same tens digit: compare the ones.' : 'Compare the tens first: more tens means bigger.'] };
  }
  if (mode === 'line') {
    const step = r.int(0, 2) === 0 ? 10 : 1;
    const start = step === 10 ? r.int(0, 4) * 10 : r.int(0, 93);
    const ticks = Array.from({ length: 6 }, (_, i) => start + i * step);
    const hole = r.int(1, 5), right = ticks[hole];
    return { mode, step, ticks, hole, ...nearby(r, right, [right + step, right - step], 0, 100), log: `tia số ${ticks.map((x, i) => (i === hole ? '?' : x)).join(', ')}: ${right}`,
      ask: [`Số nào còn thiếu trên tia số?`, `Which number is missing on the number line?`],
      why: [`Trên tia số này, mỗi vạch hơn vạch trước ${step}.`, `On this number line each mark is ${step} more than the one before.`] };
  }
  if (mode === 'nb') {
    const n = r.int(11, 98), after = r.int(0, 1) === 1, right = after ? n + 1 : n - 1;
    return { mode, n, after, ...nearby(r, right, [after ? n - 1 : n + 1, n]), log: `số liền ${after ? 'sau' : 'trước'} của ${n} là ${right}`,
      ask: after ? [`Số liền sau của <b>${n}</b> là số nào?`, `Which number comes just after <b>${n}</b>?`] : [`Số liền trước của <b>${n}</b> là số nào?`, `Which number comes just before <b>${n}</b>?`],
      why: after ? [`Số liền sau thì hơn 1: ${n} + 1 = ${right}.`, `Just after means 1 more: ${n} + 1 = ${right}.`] : [`Số liền trước thì kém 1: ${n} − 1 = ${right}.`, `Just before means 1 less: ${n} − 1 = ${right}.`] };
  }
  if (mode === 'terms') {
    if (r.int(0, 1) === 0) {
      const a = r.int(10, 60), b = r.int(1, 99 - a), c = a + b, which = r.int(0, 2), val = [a, b, c][which];
      if (new Set([a, b, c]).size < 3) return round(r, mode);
      const ans = which === 2 ? 1 : 0;
      return { mode, eq: `${a} + ${b} = ${c}`, options: ADD_NAMES, answer: ans, log: `${a} + ${b} = ${c}: ${val} là ${ADD_NAMES[ans][0].toLowerCase()}`,
        ask: [`Trong phép cộng ${a} + ${b} = ${c}, số <b>${val}</b> gọi là gì?`, `In ${a} + ${b} = ${c}, what is <b>${val}</b> called?`],
        why: ['Hai số cộng với nhau là số hạng, kết quả là tổng.', 'The numbers added are addends; the answer is the sum.'] };
    }
    const a = r.int(20, 99), b = r.int(1, a - 1), c = a - b, which = r.int(0, 2), val = [a, b, c][which];
    if (new Set([a, b, c]).size < 3) return round(r, mode);
    return { mode, eq: `${a} − ${b} = ${c}`, options: SUB_NAMES, answer: which, log: `${a} − ${b} = ${c}: ${val} là ${SUB_NAMES[which][0].toLowerCase()}`,
      ask: [`Trong phép trừ ${a} − ${b} = ${c}, số <b>${val}</b> gọi là gì?`, `In ${a} − ${b} = ${c}, what is <b>${val}</b> called?`],
      why: ['Số bị trừ đứng trước dấu trừ, số trừ đứng sau, kết quả là hiệu.', 'The first number is the minuend, then the subtrahend; the answer is the difference.'] };
  }
  // diff: hơn, kém nhau bao nhiêu
  const a = r.int(8, 20), b = r.int(2, a - 2), d = a - b, more = r.int(0, 1) === 1;
  return { mode, a, b, ...nearby(r, d, [a + b, d + 2], 1, 40), log: `${a} hơn ${b} là ${d}`,
    ask: more ? [`${a} hơn ${b} bao nhiêu?`, `How much more is ${a} than ${b}?`] : [`${b} kém ${a} bao nhiêu?`, `How much less is ${b} than ${a}?`],
    why: [`Lấy số lớn trừ số bé: ${a} − ${b} = ${d}. Vậy ${a} hơn ${b} là ${d}, ${b} kém ${a} là ${d}.`, `Big minus small: ${a} − ${b} = ${d}.`] };
}

function genNum100(def, r) {
  const g = def.gen, modes = g.modes || ['tens', 'cmp'], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length]));
  if (new Set(rounds.map(x => x.log)).size < rounds.length) return null;
  return {
    kind: 'num100', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Các số đến 100: nhìn hình, nghĩ kỹ rồi chọn đáp án đúng.', 'Numbers to 100: look at the picture, think, then pick the answer.'),
    hints: [pair('Số có hai chữ số: chữ số bên trái là hàng chục, bên phải là hàng đơn vị.', 'Two-digit numbers: the left digit is tens, the right digit is ones.'),
      pair('Liền sau là thêm 1, liền trước là bớt 1.', 'Just after is 1 more, just before is 1 less.')],
  };
}

const rods = (t, o) => `<div class="n1-blocks">${Array.from({ length: t }, (_, i) => `<span class="n1-rod" style="--d:${i * 0.08}s"></span>`).join('')}
  <span class="n1-ones">${Array.from({ length: o }, (_, i) => `<span class="n1-one" style="--d:${0.6 + i * 0.06}s"></span>`).join('')}</span></div>`;
function lineSvg(rd) {
  const x = i => 25 + i * 50;
  return `<svg class="p-svg n1-line" viewBox="0 0 300 70" role="img"><line x1="10" y1="30" x2="290" y2="30" stroke="#334155" stroke-width="3"/><polygon points="290,30 280,24 280,36" fill="#334155"/>
    ${rd.ticks.map((v, i) => `<line x1="${x(i)}" y1="22" x2="${x(i)}" y2="38" stroke="#334155" stroke-width="3"/>
    <text x="${x(i)}" y="60" text-anchor="middle" font-size="17" font-weight="800" fill="${i === rd.hole ? '#e11d48' : '#0f172a'}">${i === rd.hole ? '?' : v}</text>`).join('')}</svg>`;
}
function picture(rd) {
  if (rd.mode === 'tens') return rods(rd.t, rd.o);
  if (rd.mode === 'line') return lineSvg(rd);
  if (rd.mode === 'cmp') return `<div class="n1-cmp"><b>${rd.a}</b><span>?</span><b>${rd.b}</b></div>`;
  if (rd.mode === 'nb') return `<div class="n1-cmp"><b class="${rd.after ? '' : 'q'}">${rd.after ? rd.n : '?'}</b><b class="${rd.after ? 'q' : ''}">${rd.after ? '?' : rd.n}</b></div>`;
  if (rd.mode === 'terms') return `<div class="n1-cmp"><b>${rd.eq}</b></div>`;
  return `<div class="n1-diff"><div>${'🔵'.repeat(rd.b)}<span class="n1-x">${'🔵'.repeat(rd.a - rd.b)}</span></div><div>${'🟠'.repeat(rd.b)}</div></div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const got = rd.options[rd.answer];
    if (rd.mode === 'tens' && got !== `${rd.t} chục ${rd.o} đơn vị`) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'cmp' && got !== (rd.a > rd.b ? '>' : rd.a < rd.b ? '<' : '=')) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'line' && (got !== rd.ticks[rd.hole] || rd.ticks.some((v, i) => i && v - rd.ticks[i - 1] !== rd.step))) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'nb' && got !== rd.n + (rd.after ? 1 : -1)) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'diff' && got !== rd.a - rd.b) return bad(id, `sai: ${rd.log}`);
  }
  return `số đến 100: ${lv.expr}`;
}

export const css = `
.n1-blocks { display: flex; gap: 5px; align-items: flex-end; justify-content: center; min-height: 9rem; }
.n1-rod { width: 14px; height: 140px; border-radius: 4px; background: repeating-linear-gradient(#38bdf8 0 12px, #0369a1 12px 14px); animation: p-pop .4s var(--d, 0s) both; }
.n1-ones { display: grid; grid-template-columns: repeat(3, 14px); gap: 2px; margin-left: 8px; }
.n1-one { width: 14px; height: 14px; border-radius: 3px; background: #f59e0b; animation: p-pop .3s var(--d, 0s) both; }
.n1-cmp { display: flex; gap: 1rem; justify-content: center; align-items: center; font-size: clamp(2rem, 8vw, 2.8rem); font-weight: 900; }
.n1-cmp span, .n1-cmp .q { color: #e11d48; }
.n1-cmp b { animation: p-pop .4s both; }
.n1-diff { display: grid; gap: .3rem; justify-content: center; font-size: 1.2rem; letter-spacing: -2px; }
.n1-line { width: min(100%, 30rem); max-width: none; }
.n1-x { outline: 3px dashed #e11d48; outline-offset: 2px; border-radius: 8px; }
`;

export default { kind: 'num100', icon: '💯', gen: genNum100, screen: quizScreen(picture, ['Bé nắm chắc các số đến 100 rồi!', 'You know your numbers to 100!']), check, css };
