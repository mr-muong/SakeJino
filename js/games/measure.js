// Mini-game 'measure': length in cm, dm, m, km (grade 2).
//   modes: 'ruler' (read an object on a ruler), 'unit' (pick the right unit), 'convert' (1 dm = 10 cm, 1 m = 10 dm = 100 cm, 1 km = 1000 m)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

const THINGS = [['✏️', 'bút chì', 'pencil'], ['🖍️', 'bút sáp', 'crayon'], ['🔑', 'chìa khóa', 'key'], ['🪥', 'bàn chải', 'toothbrush'], ['🥕', 'củ cà rốt', 'carrot'], ['🍌', 'quả chuối', 'banana'], ['🐛', 'con sâu', 'caterpillar']];
export const UNITS = ['cm', 'dm', 'm', 'km'];
// [sentence with … for the unit, English, unit]
const UNIT_FACTS = [
  ['Chiếc bút chì dài khoảng 15 …', 'A pencil is about 15 … long', 'cm'], ['Gang tay của em dài khoảng 12 …', 'Your hand span is about 12 …', 'cm'],
  ['Quyển sách dài khoảng 25 …', 'A book is about 25 … long', 'cm'], ['Chiếc lá bàng dài khoảng 20 …', 'A leaf is about 20 … long', 'cm'],
  ['Cái bàn học cao khoảng 7 …', 'A school desk is about 7 … tall', 'dm'], ['Chiếc cặp sách dài khoảng 4 …', 'A school bag is about 4 … long', 'dm'],
  ['Cửa lớp học cao khoảng 2 …', 'The classroom door is about 2 … tall', 'm'], ['Cột cờ trường em cao khoảng 10 …', 'The school flagpole is about 10 … tall', 'm'],
  ['Bể bơi dài khoảng 25 …', 'The swimming pool is about 25 … long', 'm'], ['Đường từ Hà Nội tới Hải Phòng dài khoảng 100 …', 'The road from Hanoi to Hai Phong is about 100 … long', 'km'],
  ['Ô tô chạy một giờ được khoảng 50 …', 'A car goes about 50 … in an hour', 'km'],
];
// [question, answer]
const CONVERT = [['1 dm = … cm', 10], ['1 m = … dm', 10], ['1 m = … cm', 100], ['1 km = … m', 1000], ['2 dm = … cm', 20], ['3 dm = … cm', 30],
  ['5 dm = … cm', 50], ['40 cm = … dm', 4], ['60 cm = … dm', 6], ['20 dm = … m', 2], ['100 cm = … m', 1]];

function genMeasure(def, r) {
  const g = def.gen;
  const modes = g.modes || ['ruler', 'unit', 'convert'];
  const usedFacts = new Set(), usedConv = new Set();
  const rounds = [];
  for (const mode of modes) {
    if (mode === 'ruler') {
      const [emoji, vi, en] = r.pick(THINGS);
      const from = r.pick(g.starts || [0, 0, 1, 2]), len = r.int(3, 12);
      const o = numberOptions(r, len, [from + len, len + 1, len - 1, len + 2]);
      rounds.push({ mode, emoji, from, len, options: o.options.map(v => `${v} cm`), answer: o.answer, log: `${vi} ${len} cm`,
        ask: [`${emoji} ${vi[0].toUpperCase() + vi.slice(1)} dài mấy xăng-ti-mét?`, `How many centimetres long is the ${en}?`],
        why: from ? [`Vật bắt đầu ở vạch ${from}, không phải vạch 0: lấy ${from + len} − ${from}.`, `It starts at mark ${from}, not 0: take ${from + len} − ${from}.`]
          : ['Đọc vạch ở đầu bên phải của vật, bắt đầu từ vạch 0.', 'Read the mark at the right end of the object, starting from 0.'] });
    } else if (mode === 'unit') {
      let f; do { f = r.pick(UNIT_FACTS); } while (usedFacts.has(f[0])); usedFacts.add(f[0]);
      rounds.push({ mode, options: UNITS, answer: UNITS.indexOf(f[2]), log: f[0].replace('…', f[2]),
        ask: [`${f[0]} Chọn đơn vị đúng.`, `${f[1]} Pick the right unit.`],
        why: ['Nghĩ xem vật đó to cỡ nào: cm cho vật nhỏ, dm bằng gang tay, m cho nhà cửa, km cho đường đi xa.', 'Think how big it is: cm for small things, dm about a hand span, m for rooms and doors, km for long roads.'] });
    } else {
      let c; do { c = r.pick(CONVERT); } while (usedConv.has(c[0])); usedConv.add(c[0]);
      const ans = c[1];
      const o = numberOptions(r, ans, [ans * 10, ans % 10 === 0 ? ans / 10 : ans + 1, ans + 10, 1, 10, 100]);
      rounds.push({ mode, q: c[0], options: o.options, answer: o.answer, log: c[0].replace('…', ans),
        ask: [`${c[0]}`, `${c[0]}`],
        why: ['Nhớ: 1 dm = 10 cm, 1 m = 10 dm = 100 cm, 1 km = 1000 m.', 'Remember: 1 dm = 10 cm, 1 m = 10 dm = 100 cm, 1 km = 1000 m.'] });
    }
  }
  return {
    kind: 'measure', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Đo độ dài: đọc thước, chọn đơn vị (cm, dm, m, km) và đổi đơn vị.', 'Measuring length: read the ruler, pick the unit (cm, dm, m, km) and change units.'),
    hints: [pair('Đặt vật từ vạch 0. Nếu vật không bắt đầu ở vạch 0 thì lấy vạch cuối trừ vạch đầu.', 'Objects start at 0. If not, take the end mark minus the start mark.'),
      pair('1 dm = 10 cm, 1 m = 10 dm = 100 cm, 1 km = 1000 m.', '1 dm = 10 cm, 1 m = 10 dm = 100 cm, 1 km = 1000 m.')],
  };
}

function picture(rd) {
  if (rd.mode === 'ruler') {
    const u = 24, x0 = 14;
    const ticks = Array.from({ length: 16 }, (_, i) => `<line x1="${x0 + i * u}" y1="70" x2="${x0 + i * u}" y2="${i % 5 === 0 ? 88 : 82}" class="ms-tick"/><text x="${x0 + i * u}" y="102" class="ms-num">${i}</text>`).join('');
    return `<svg class="ms-svg" viewBox="0 0 400 110" role="img">
      <rect x="${x0 + rd.from * u}" y="38" width="${rd.len * u}" height="22" rx="8" class="ms-obj"/><text x="${x0 + rd.from * u + 4}" y="55" class="ms-emo">${rd.emoji}</text>
      <rect x="4" y="66" width="392" height="42" rx="6" class="ms-ruler"/>${ticks}
      <line x1="${x0 + rd.from * u}" y1="34" x2="${x0 + rd.from * u}" y2="70" class="ms-guide"/><line x1="${x0 + (rd.from + rd.len) * u}" y1="34" x2="${x0 + (rd.from + rd.len) * u}" y2="70" class="ms-guide"/></svg>`;
  }
  return `<div class="ms-big">${rd.mode === 'unit' ? '📏' : '🔁'}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (rd.mode === 'ruler' && (rd.options[rd.answer] !== `${rd.len} cm` || rd.from + rd.len > 15)) return bad(id, 'thước sai');
    if (rd.mode === 'unit' && !UNIT_FACTS.some(f => rd.log === f[0].replace('…', f[2]) && UNITS[rd.answer] === f[2])) return bad(id, 'đơn vị sai');
    if (rd.mode === 'convert') { const c = CONVERT.find(x => x[0] === rd.q); if (!c || rd.options[rd.answer] !== c[1]) return bad(id, 'đổi đơn vị sai'); }
  }
  return `đo độ dài: ${lv.expr}`;
}

export const css = `
.ms-svg { width: min(100%, 560px); display: block; margin: 0 auto; }
.ms-ruler { fill: #fde68a; stroke: #b45309; stroke-width: 2; }
.ms-tick { stroke: #78350f; stroke-width: 2; }
.ms-num { font: 700 12px system-ui, sans-serif; fill: #78350f; text-anchor: middle; }
.ms-obj { fill: color-mix(in srgb, var(--primary) 30%, transparent); stroke: var(--primary); stroke-width: 2; }
.ms-emo { font-size: 16px; }
.ms-guide { stroke: var(--primary); stroke-width: 1.5; stroke-dasharray: 3 3; }
.ms-big { font-size: 2.6rem; text-align: center; }
`;

export default { kind: 'measure', icon: '📐', gen: genMeasure, screen: quizScreen(picture, ['Bé đo và đổi đơn vị rất giỏi!', 'Great measuring!']), check, css };
