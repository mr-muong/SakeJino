// Mini-game 'wordprob': grade-2 word problems (our own stories): "thêm / bớt" (add to, take away),
// "nhiều hơn / ít hơn" (more than, fewer than) and sums with kg or litres. The picture acts the story out;
// the kid picks the right solution line (operation and answer together), like writing "Bài giải".
// gen: { modes: ['them', 'bot', 'hon', 'kem', 'hk' (how many more), 'kg', 'l', 'nhan', 'chia'], rounds, max }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

// [Vietnamese name with its classifier, English name, picture, place vi, place en]
const THINGS = [
  ['quả cam', 'oranges', '🍊', 'trên đĩa', 'on the plate'], ['con vịt', 'ducks', '🦆', 'dưới ao', 'in the pond'],
  ['cái kẹo', 'sweets', '🍬', 'trong hộp', 'in the box'], ['bông hoa', 'flowers', '🌸', 'trong vườn', 'in the garden'],
  ['con gà', 'hens', '🐔', 'trong sân', 'in the yard'], ['quyển vở', 'notebooks', '📒', 'trên bàn', 'on the desk'],
  ['quả bóng bay', 'balloons', '🎈', 'ở góc lớp', 'in the classroom corner'], ['con cá', 'fish', '🐟', 'trong bể', 'in the tank'],
];
const BIRDS = ['con chim', 'birds', '🐦', 'trên cành', 'on the branch'];
const PEOPLE = [['Lan', 'Hà'], ['Nam', 'Minh'], ['Mai', 'Bình']];
const unitWord = { kg: ['ki-lô-gam', 'kilograms', 'kg'], l: ['lít', 'litres', 'l'] };

// Solution lines: the right one, the wrong operation, and near misses
function lines(r, a, b, op, unit = '') {
  const res = op === '+' ? a + b : a - b, other = op === '+' ? a - b : a + b, o2 = op === '+' ? '−' : '+', o1 = op === '+' ? '+' : '−';
  const u = unit ? ` (${unit})` : '';
  const cand = [`${a} ${o1} ${b} = ${res}${u}`, `${a} ${o2} ${b} = ${other}${u}`, `${a} ${o1} ${b} = ${res + 1}${u}`, `${a} ${o1} ${b} = ${res - 1}${u}`];
  const opts = r.shuffle([...new Set(cand.filter((_, i) => i !== 1 || other > 0))]).slice(0, 4);
  if (!opts.includes(cand[0])) opts[0] = cand[0];
  const options = r.shuffle(opts);
  return { options, answer: options.indexOf(cand[0]), res };
}

// [thing vi (with classifier), en, picture, container vi, container en]
const GROUPS = [['quả cam', 'oranges', '🍊', 'đĩa', 'plates'], ['bông hoa', 'flowers', '🌷', 'bình', 'vases'], ['cái bánh', 'cakes', '🧁', 'hộp', 'boxes'],
  ['con cá', 'fish', '🐟', 'bể', 'tanks'], ['quyển vở', 'notebooks', '📒', 'chồng', 'piles'], ['chiếc đũa', 'chopsticks', '🥢', 'đôi', 'pairs']];
function groupRound(r, mode) {
  const t = r.pick([2, 5]), k = r.int(2, mode === 'nhan' ? 9 : 10), p = t * k;
  const [vi, en, e, cvi, cen] = t === 2 && r.int(0, 2) === 0 ? GROUPS[5] : r.pick(GROUPS.slice(0, 5));
  const cls = vi.split(' ')[0];
  let ask, right, wrong, log, a, b, res;
  if (mode === 'nhan') {
    [a, b, res] = [t, k, p];
    ask = [`Mỗi ${cvi} có ${t} ${vi}. Có ${k} ${cvi} như vậy. Hỏi có tất cả bao nhiêu ${vi}?`, `Each of the ${cen} has ${t} ${en}. There are ${k} ${cen}. How many ${en} altogether?`];
    right = `${t} × ${k} = ${p} (${cls})`; wrong = [`${t} + ${k} = ${t + k} (${cls})`, `${t} × ${k} = ${p + t} (${cls})`, `${t} × ${k} = ${p - 1} (${cls})`];
    log = `${t} × ${k} = ${p}`;
  } else if (r.int(0, 1) === 0) {
    [a, b, res] = [p, t, k];
    ask = [`Có ${p} ${vi}, chia đều vào ${t} ${cvi}. Hỏi mỗi ${cvi} có mấy ${vi}?`, `${p} ${en} are shared equally into ${t} ${cen}. How many in each?`];
    right = `${p} : ${t} = ${k} (${cls})`; wrong = [`${p} − ${t} = ${p - t} (${cls})`, `${p} : ${t} = ${k + 1} (${cls})`, `${p} + ${t} = ${p + t} (${cls})`];
    log = `${p} : ${t} = ${k}`;
  } else {
    [a, b, res] = [p, t, k];
    ask = [`Có ${p} ${vi}, xếp vào các ${cvi}, mỗi ${cvi} ${t} ${vi}. Hỏi xếp được mấy ${cvi}?`, `${p} ${en} go into ${cen}, ${t} in each. How many ${cen}?`];
    right = `${p} : ${t} = ${k} (${cvi})`; wrong = [`${p} − ${t} = ${p - t} (${cvi})`, `${p} : ${t} = ${k - 1} (${cvi})`, `${p} × ${t} = ${p * t} (${cvi})`];
    log = `${p} : ${t} = ${k}`;
  }
  const options = r.shuffle([right, ...r.shuffle([...new Set(wrong)].filter(w => w !== right && !/= 0 |= -/.test(w))).slice(0, 3)]);
  return { mode, a, b, res, e, ask, options, answer: options.indexOf(right), log };
}

function round(r, mode, max) {
  if (mode === 'nhan' || mode === 'chia') return groupRound(r, mode);
  if (mode === 'kg' || mode === 'l') {
    const take = r.int(0, 1) === 1;
    const a = r.int(take ? 4 : 2, take ? max : max - 2), b = take ? r.int(1, a - 1) : r.int(1, max - a);
    const [uvi, uen, us] = unitWord[mode];
    const L = lines(r, a, b, take ? '-' : '+', us);
    const story = mode === 'kg'
      ? (take ? [`Bao gạo nặng ${a} kg. Mẹ lấy ra ${b} kg để nấu cơm. Hỏi bao gạo còn lại bao nhiêu ${uvi}?`, `The rice bag weighs ${a} kg. Mum takes out ${b} kg to cook. How many ${uen} are left?`]
        : [`Bao gạo nặng ${a} kg, bao đỗ nặng ${b} kg. Hỏi cả hai bao nặng bao nhiêu ${uvi}?`, `The rice bag weighs ${a} kg and the bean bag ${b} kg. How many ${uen} do they weigh together?`])
      : (take ? [`Can có ${a} l nước. Bố rót ra ${b} l để tưới cây. Hỏi can còn lại bao nhiêu ${uvi} nước?`, `The can holds ${a} l of water. Dad pours out ${b} l for the plants. How many ${uen} are left?`]
        : [`Can thứ nhất có ${a} l nước, can thứ hai có ${b} l nước. Hỏi cả hai can có bao nhiêu ${uvi} nước?`, `The first can has ${a} l of water and the second ${b} l. How many ${uen} altogether?`]);
    return { mode, a, b, take, unit: mode, ask: story, ...L, log: `${a} ${take ? '−' : '+'} ${b} = ${L.res} ${us}` };
  }
  if (mode === 'them' || mode === 'bot') {
    const t = mode === 'bot' ? (r.int(0, 1) ? BIRDS : r.pick(THINGS)) : r.pick(THINGS);
    const a = mode === 'bot' ? r.int(5, max) : r.int(2, max - 2), b = mode === 'bot' ? r.int(1, a - 2) : r.int(1, Math.min(9, max - a));
    const op = mode === 'them' ? '+' : '-';
    const [vi, en, e, pvi, pen] = t;
    const ask = mode === 'them'
      ? [`${cap(pvi)} có ${a} ${vi}. Có thêm ${b} ${vi} nữa. Hỏi ${pvi} có tất cả bao nhiêu ${vi}?`, `There are ${a} ${en} ${pen}. ${b} more come. How many ${en} are there now?`]
      : t === BIRDS ? [`${cap(pvi)} có ${a} con chim. ${b} con bay đi. Hỏi ${pvi} còn lại bao nhiêu con chim?`, `There are ${a} birds ${pen}. ${b} fly away. How many birds are left?`]
        : [`${cap(pvi)} có ${a} ${vi}. Bé lấy đi ${b} ${vi}. Hỏi ${pvi} còn lại bao nhiêu ${vi}?`, `There are ${a} ${en} ${pen}. You take away ${b}. How many are left?`];
    const L = lines(r, a, b, op, vi.split(' ')[0]);
    return { mode, a, b, e, ask, ...L, log: `${a} ${op === '+' ? '+' : '−'} ${b} = ${L.res} (${mode === 'them' ? 'thêm' : 'bớt'})` };
  }
  if (mode === 'hk') {
    // hơn, kém nhau bao nhiêu: both amounts are known, find the difference
    const [p1, p2] = r.pick(PEOPLE), [vi, en, e] = r.pick(THINGS);
    const a = r.int(6, max), b = r.int(2, a - 2), d = a - b, cls = vi.split(' ')[0];
    const right = `${a} − ${b} = ${d} (${cls})`;
    const wrong = [`${a} + ${b} = ${a + b} (${cls})`, `${a} − ${b} = ${d + 1} (${cls})`, `${a} − ${b} = ${d - 1} (${cls})`].filter(w => !w.includes('= 0 '));
    const options = r.shuffle([right, ...wrong]);
    return { mode, a, b, e, p1, p2, res: d, options, answer: options.indexOf(right), log: `${a} − ${b} = ${d} (hơn kém)`,
      ask: r.int(0, 1) ? [`${p1} có ${a} ${vi}, ${p2} có ${b} ${vi}. Hỏi ${p1} có nhiều hơn ${p2} bao nhiêu ${vi}?`, `${p1} has ${a} ${en} and ${p2} has ${b}. How many more does ${p1} have?`]
        : [`${p1} có ${a} ${vi}, ${p2} có ${b} ${vi}. Hỏi ${p2} có ít hơn ${p1} bao nhiêu ${vi}?`, `${p1} has ${a} ${en} and ${p2} has ${b}. How many fewer does ${p2} have?`] };
  }
  // hon / kem: the second has b more (or fewer) than the first
  const [p1, p2] = r.pick(PEOPLE), t = r.pick(THINGS);
  const [vi, en, e] = t;
  const a = mode === 'hon' ? r.int(3, max - 2) : r.int(5, max), b = mode === 'hon' ? r.int(1, Math.min(9, max - a)) : r.int(1, a - 2);
  const ask = mode === 'hon'
    ? [`${p1} có ${a} ${vi}. ${p2} có nhiều hơn ${p1} ${b} ${vi}. Hỏi ${p2} có bao nhiêu ${vi}?`, `${p1} has ${a} ${en}. ${p2} has ${b} more than ${p1}. How many ${en} does ${p2} have?`]
    : [`${p1} có ${a} ${vi}. ${p2} có ít hơn ${p1} ${b} ${vi}. Hỏi ${p2} có bao nhiêu ${vi}?`, `${p1} has ${a} ${en}. ${p2} has ${b} fewer than ${p1}. How many ${en} does ${p2} have?`];
  const L = lines(r, a, b, mode === 'hon' ? '+' : '-', vi.split(' ')[0]);
  return { mode, a, b, e, p1, p2, ask, ...L, log: `${a} ${mode === 'hon' ? '+' : '−'} ${b} = ${L.res} (${mode === 'hon' ? 'nhiều hơn' : 'ít hơn'})` };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function genWordprob(def, r) {
  const g = def.gen, max = g.max || 20, modes = g.modes || ['them', 'bot'];
  const n = g.rounds || 3;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length], max));
  return {
    kind: 'wordprob', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Đọc bài toán, nhìn hình rồi chọn dòng bài giải đúng: đúng phép tính và đúng kết quả.',
      'Read the problem, look at the picture, then pick the right solution line: the right operation and the right answer.'),
    hints: [pair('"Thêm", "tất cả", "nhiều hơn" thì làm phép cộng. "Bớt", "bay đi", "còn lại", "ít hơn" thì làm phép trừ.',
      '"More", "altogether" and "more than" mean add. "Take away", "fly away", "left" and "fewer than" mean subtract.'),
    pair('Đếm hình để kiểm tra lại kết quả.', 'Count the pictures to check your answer.')],
  };
}

// Big numbers (chủ đề 4: within 100) show as one picture with its count instead of a long row
const many = (n, e, cls = '', start = 0) => n > 20 ? `<span class="wp-tag ${cls}" style="--d:${start}s">${e}<b>${n}</b></span>` : Array.from({ length: n }, (_, i) => `<span class="p-it ${cls || 'pop'}" style="--d:${start + i * 0.06}s">${e}</span>`).join('');
function picture(rd) {
  if (rd.mode === 'nhan') return `<div class="wp-pic">${Array.from({ length: rd.b }, (_, k) => `<span class="wp-grp" style="--d:${0.2 + k * 0.25}s">${Array(rd.a).fill(rd.e).join('')}</span>`).join('')}</div>`;
  if (rd.mode === 'chia') return `<div class="wp-pic"><div class="wp-row">${Array.from({ length: rd.a }, (_, i) => `<span class="p-it pop" style="--d:${i * 0.04}s">${rd.e}</span>`).join('')}</div><span class="wp-op">:</span><span class="wp-badge">${rd.b}</span></div>`;
  if (rd.unit) {
    const tag = (v, e, d) => `<span class="wp-tag" style="--d:${d}s">${e}<b>${v} ${rd.unit}</b></span>`;
    const e = rd.unit === 'kg' ? ['🌾', '🫘'] : ['🪣', '🪣'];
    return `<div class="wp-pic">${tag(rd.a, e[0], 0)}<span class="wp-op">${rd.take ? '−' : '+'}</span>${tag(rd.b, rd.take ? (rd.unit === 'kg' ? '🍚' : '🪴') : e[1], 0.5)}</div>`;
  }
  if (rd.mode === 'them') return `<div class="wp-pic"><div class="wp-row">${many(rd.a, rd.e)}</div><span class="wp-op">+</span><div class="wp-row add">${many(rd.b, rd.e, 'arrive', 0.8)}</div></div>`;
  if (rd.mode === 'bot') return `<div class="wp-pic"><div class="wp-row">${many(rd.a - rd.b, rd.e)}${many(rd.b, rd.e, 'fly', 1)}</div></div>`;
  if (rd.mode === 'hk') return `<div class="wp-pic col"><div class="wp-line"><b>${rd.p1}</b><div class="wp-row">${many(rd.a, rd.e)}</div></div><div class="wp-line"><b>${rd.p2}</b><div class="wp-row">${many(rd.b, rd.e)}<span class="wp-q">?</span></div></div></div>`;
  return `<div class="wp-pic col"><div class="wp-line"><b>${rd.p1}</b><div class="wp-row">${many(rd.a, rd.e)}</div></div>
    <div class="wp-line"><b>${rd.p2}</b><div class="wp-row q"><span class="wp-q">?</span><span class="wp-badge">${rd.mode === 'hon' ? '+' : '−'}${rd.b}</span></div></div></div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const want = rd.mode === 'nhan' ? rd.a * rd.b : rd.mode === 'chia' ? rd.a / rd.b
      : rd.mode === 'hk' ? rd.a - rd.b : rd.mode === 'them' || rd.mode === 'hon' || (rd.unit && !rd.take) ? rd.a + rd.b : rd.a - rd.b;
    if (rd.res !== want || want <= 0) return bad(id, `sai: ${rd.log}`);
    if (!String(rd.options[rd.answer]).includes(`= ${want}`)) return bad(id, `đáp án sai: ${rd.options[rd.answer]}`);
  }
  return `toán có lời văn: ${lv.expr}`;
}

export const css = `
.wp-pic { display: flex; gap: .6rem; align-items: center; justify-content: center; flex-wrap: wrap; padding: .6rem; border-radius: 14px; background: linear-gradient(#eaf7ff, #fffaf0); min-height: 5rem; }
.wp-pic.col { flex-direction: column; align-items: stretch; }
.wp-row { display: flex; flex-wrap: wrap; gap: 2px; max-width: 18rem; justify-content: center; }
.wp-row .p-it { font-size: 1.6rem; }
.wp-row.q { align-items: center; gap: .5rem; }
.wp-line { display: grid; grid-template-columns: 4rem 1fr; align-items: center; gap: .4rem; }
.wp-q { font-size: 2rem; font-weight: 900; color: #e8553a; }
.wp-badge { background: #fde68a; border: 2px solid var(--line); border-radius: 10px; padding: 0 .4rem; font-weight: 800; }
.wp-op { font-size: 2rem; font-weight: 900; }
.wp-grp { display: inline-flex; flex-wrap: wrap; max-width: 7rem; justify-content: center; padding: .25rem; border: 3px solid #f59e0b; border-radius: 14px; background: #fffbeb; font-size: 1.25rem; animation: p-pop .4s var(--d, 0s) both; }
.wp-tag { display: grid; justify-items: center; font-size: 2.6rem; animation: p-pop .45s var(--d, 0s) both; }
.wp-tag b { font-size: 1rem; background: #fff; border: 2px solid var(--line); border-radius: 8px; padding: 0 .4rem; }
.game-wordprob .qz-ask { font-size: 1.1rem; line-height: 1.5; }
.game-wordprob .qz-opt { font-size: 1.05rem; }
`;

export default { kind: 'wordprob', icon: '📝', gen: genWordprob, screen: quizScreen(picture, ['Bé giải toán có lời văn giỏi lắm!', 'Great problem solving!']), check, css };
