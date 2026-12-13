// Mini-game 'solids' (grade 2, chủ đề 9 "Khối trụ, khối cầu"): which solid shape does a thing look like?
//   modes: 'which' (this thing is shaped like a…), 'find' (which of these things is a cylinder / sphere?)
// gen: { modes: [...], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

export const SOLIDS = [['Khối trụ', 'Cylinder'], ['Khối cầu', 'Sphere'], ['Khối hộp chữ nhật', 'Cuboid'], ['Khối lập phương', 'Cube']];
// [picture, name vi, name en, solid index]
const THINGS = [['🥫', 'hộp sữa', 'a tin', 0], ['🧻', 'cuộn giấy', 'a paper roll', 0], ['🪵', 'khúc gỗ', 'a log', 0], ['🔋', 'cục pin', 'a battery', 0], ['🕯️', 'cây nến', 'a candle', 0], ['🥁', 'cái trống', 'a drum', 0],
  ['⚽', 'quả bóng', 'a ball', 1], ['🌍', 'quả địa cầu', 'a globe', 1], ['🍊', 'quả cam', 'an orange', 1], ['🔮', 'quả cầu', 'a crystal ball', 1], ['🎱', 'bi-a', 'a pool ball', 1], ['🏀', 'bóng rổ', 'a basketball', 1],
  ['📦', 'thùng các-tông', 'a box', 2], ['🎁', 'hộp quà', 'a gift box', 2], ['🧱', 'viên gạch', 'a brick', 2], ['📕', 'quyển sách', 'a book', 2],
  ['🎲', 'con xúc xắc', 'a dice', 3], ['🧊', 'viên đá', 'an ice cube', 3]];

function round(r, mode) {
  if (mode === 'find') {
    const want = r.int(0, 1);
    const right = r.pick(THINGS.filter(t => t[3] === want));
    const others = r.shuffle(THINGS.filter(t => t[3] !== want)).slice(0, 2);
    const opts = r.shuffle([right, ...others]);
    return { mode, pics: null, options: opts.map(t => [`${t[0]} ${t[1]}`, `${t[0]} ${t[2]}`]), answer: opts.indexOf(right), solid: want, log: `${SOLIDS[want][0]}: ${right[1]}`,
      ask: [`Vật nào có dạng <b>${SOLIDS[want][0].toLowerCase()}</b>?`, `Which thing is a <b>${SOLIDS[want][1].toLowerCase()}</b>?`],
      why: ['Khối trụ có hai mặt đáy tròn, lăn được khi đặt nằm. Khối cầu tròn đều, lăn về mọi phía.', 'A cylinder has two round faces and rolls on its side. A sphere is round all over and rolls every way.'] };
  }
  const t = r.pick(THINGS);
  const others = r.shuffle([0, 1, 2, 3].filter(i => i !== t[3])).slice(0, 2);
  const opts = r.shuffle([t[3], ...others]);
  return { mode, pics: t[0], options: opts.map(i => SOLIDS[i]), answer: opts.indexOf(t[3]), solid: t[3], log: `${t[1]}: ${SOLIDS[t[3]][0].toLowerCase()}`,
    ask: [`${t[1].charAt(0).toUpperCase() + t[1].slice(1)} có dạng khối gì?`, `What solid shape is ${t[2]}?`],
    why: ['Nhìn hình dáng: có mặt tròn và dài (khối trụ), tròn đều (khối cầu), hay có các mặt phẳng hình chữ nhật, hình vuông (khối hộp).', 'Look at it: round and long (cylinder), round all over (sphere), or flat faces (box shapes).'] };
}

function genSolids(def, r) {
  const g = def.gen, modes = g.modes || ['which', 'find'], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length]));
  if (new Set(rounds.map(x => x.log)).size < rounds.length) return null;
  return {
    kind: 'solids', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Khối trụ, khối cầu: nhìn đồ vật rồi chọn đúng dạng khối.', 'Cylinders and spheres: look at the thing and pick its solid shape.'),
    hints: [pair('Khối trụ giống hộp sữa: hai đầu tròn, thân thẳng. Khối cầu giống quả bóng.', 'A cylinder is like a tin: two round ends, straight sides. A sphere is like a ball.'),
      pair('Khối hộp và khối lập phương có các mặt phẳng, có góc cạnh.', 'Cuboids and cubes have flat faces and corners.')],
  };
}

const SHAPES = ['<svg viewBox="0 0 60 70"><ellipse cx="30" cy="12" rx="22" ry="8" fill="#bae6fd" stroke="#0369a1" stroke-width="3"/><path d="M8 12v44a22 8 0 0 0 44 0V12" fill="#7dd3fc" stroke="#0369a1" stroke-width="3"/></svg>',
  '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#fca5a5" stroke="#b91c1c" stroke-width="3"/><ellipse cx="30" cy="30" rx="26" ry="8" fill="none" stroke="#b91c1c" stroke-width="2" stroke-dasharray="4 3"/></svg>'];
function picture(rd) {
  const ref = `<div class="sd-ref">${SHAPES.map((s, i) => `<span>${s}<b>${SOLIDS[i][0]}</b></span>`).join('')}</div>`;
  return rd.pics ? `<div class="sd-pic"><span class="sd-big">${rd.pics}</span>${ref}</div>` : `<div class="sd-pic">${ref}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const pick = rd.options[rd.answer][0];
    if (rd.mode === 'which' && pick !== SOLIDS[rd.solid][0]) return bad(id, `sai: ${rd.log}`);
    if (rd.mode === 'find' && !THINGS.some(t => pick === `${t[0]} ${t[1]}` && t[3] === rd.solid)) return bad(id, `sai: ${rd.log}`);
  }
  return `khối trụ, khối cầu: ${lv.expr}`;
}

export const css = `
.sd-pic { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; justify-content: center; }
.sd-big { font-size: 4rem; animation: p-bob 1.6s ease-in-out infinite; }
.sd-ref { display: flex; gap: .8rem; }
.sd-ref span { display: grid; justify-items: center; font-size: .8rem; }
.sd-ref svg { width: 3.2rem; height: 3.4rem; animation: p-pop .4s both; }
`;

export default { kind: 'solids', icon: '🧊', gen: genSolids, screen: quizScreen(picture, ['Bé nhận ra khối trụ, khối cầu rồi!', 'You know cylinders and spheres!']), check, css };
