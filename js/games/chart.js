// Mini-game 'chart': a picture graph (grade 2): rows of pictures, one picture = one thing.
//   modes: 'count' (how many 🍎?), 'most' / 'least' (which kind?), 'diff' (how many more?), 'total' (how many in all?)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

// [emoji, vi, en] kinds; `all` = the word for all of them; `title` = what the graph shows
const SETS = [
  { title: ['Số quả trong giỏ', 'Fruit in the basket'], all: ['quả', 'pieces of fruit'], kinds: [['🍎', 'táo', 'apples'], ['🍊', 'cam', 'oranges'], ['🍌', 'chuối', 'bananas'], ['🍐', 'lê', 'pears']] },
  { title: ['Con vật ở trang trại', 'Animals on the farm'], all: ['con vật', 'animals'], kinds: [['🐔', 'gà', 'hens'], ['🦆', 'vịt', 'ducks'], ['🐷', 'lợn', 'pigs'], ['🐄', 'bò', 'cows']] },
  { title: ['Đồ chơi của lớp', 'Toys in the class'], all: ['đồ chơi', 'toys'], kinds: [['⚽', 'quả bóng', 'balls'], ['🪀', 'yo-yo', 'yo-yos'], ['🧸', 'gấu bông', 'teddy bears'], ['🪁', 'con diều', 'kites']] },
  { title: ['Hoa trong vườn', 'Flowers in the garden'], all: ['bông hoa', 'flowers'], kinds: [['🌹', 'hoa hồng', 'roses'], ['🌻', 'hoa hướng dương', 'sunflowers'], ['🌷', 'hoa tulip', 'tulips']] },
];

function genChart(def, r) {
  const g = def.gen;
  const set = r.pick(SETS);
  // all different counts, so "most" and "least" have one answer
  const counts = r.shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, set.kinds.length);
  const rows = set.kinds.map((k, i) => ({ emoji: k[0], vi: k[1], en: k[2], n: counts[i] }));
  const kindOpts = rows.map(x => [`${x.emoji} ${x.vi}`, `${x.emoji} ${x.en}`]);
  const rounds = (g.modes || ['count', 'most', 'diff', 'total']).map(mode => {
    if (mode === 'count') {
      const x = r.pick(rows);
      const o = numberOptions(r, x.n, [x.n + 1, x.n - 1, x.n + 2]);
      return { mode, ...o, log: `biểu đồ: ${x.vi} = ${x.n}`, ask: [`Có bao nhiêu ${x.emoji} ${x.vi}?`, `How many ${x.en} ${x.emoji}?`],
        why: ['Đếm từng hình trong hàng đó.', 'Count each picture in that row.'] };
    }
    if (mode === 'most' || mode === 'least') {
      const n = (mode === 'most' ? Math.max : Math.min)(...rows.map(x => x.n));
      const i = rows.findIndex(x => x.n === n);
      return { mode, options: kindOpts, answer: i, log: `biểu đồ: nhiều nhất / ít nhất là ${rows[i].vi}`,
        ask: mode === 'most' ? ['Loại nào nhiều nhất?', 'Which kind has the most?'] : ['Loại nào ít nhất?', 'Which kind has the fewest?'],
        why: ['Hàng dài nhất là nhiều nhất, hàng ngắn nhất là ít nhất.', 'The longest row has the most, the shortest row has the fewest.'] };
    }
    if (mode === 'diff') {
      const [a, b] = r.shuffle(rows).slice(0, 2).sort((p, q) => q.n - p.n);
      const d = a.n - b.n;
      const o = numberOptions(r, d, [a.n + b.n, d + 1, d - 1, a.n]);
      return { mode, ...o, log: `${a.n} − ${b.n} = ${d}`,
        ask: [`${a.emoji} ${a.vi} nhiều hơn ${b.emoji} ${b.vi} bao nhiêu?`, `How many more ${a.en} ${a.emoji} than ${b.en} ${b.emoji}?`],
        why: [`Lấy số ${a.vi} trừ số ${b.vi}: ${a.n} − ${b.n}.`, `Take ${a.n} − ${b.n}.`] };
    }
    const sum = rows.reduce((s, x) => s + x.n, 0);
    const o = numberOptions(r, sum, [sum + 1, sum - 1, sum + 10, sum - rows[0].n]);
    return { mode, ...o, log: `${rows.map(x => x.n).join(' + ')} = ${sum}`,
      ask: [`Có tất cả bao nhiêu ${set.all[0]}?`, `How many ${set.all[1]} are there in all?`],
      why: [`Cộng số hình của tất cả các hàng: ${rows.map(x => x.n).join(' + ')}.`, `Add all the rows: ${rows.map(x => x.n).join(' + ')}.`] };
  });
  return {
    kind: 'chart', title: set.title, rows, rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Biểu đồ tranh: mỗi hình là một vật. Đếm hình ở từng hàng để trả lời câu hỏi.', 'A picture graph: each picture stands for one thing. Count the pictures in each row to answer.'),
    hints: [pair('Đếm hình trong từng hàng và ghi nhớ số của mỗi hàng.', 'Count the pictures in each row and remember each number.'),
      pair('"Nhiều hơn bao nhiêu" là phép trừ; "tất cả" là phép cộng.', '"How many more" means take away; "in all" means add.')],
  };
}

function picture(rd, H, lv) {
  return `<div class="ch-graph"><div class="ch-title">${H.tr(lv.title)}</div>${lv.rows.map(x =>
    `<div class="ch-row"><span class="ch-name">${x.emoji} ${H.tr([x.vi, x.en])}</span><span class="ch-pics">${Array.from({ length: 8 }, (_, i) => `<i class="${i < x.n ? '' : 'off'}">${i < x.n ? x.emoji : ''}</i>`).join('')}</span></div>`).join('')}</div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  const ns = lv.rows.map(x => x.n);
  if (new Set(ns).size !== ns.length) return bad(id, 'hai hàng bằng nhau');
  for (const rd of lv.rounds) {
    const a = rd.options[rd.answer];
    if (rd.mode === 'total' && a !== ns.reduce((s, n) => s + n, 0)) return bad(id, 'tổng sai');
    if (rd.mode === 'most' && lv.rows[rd.answer].n !== Math.max(...ns)) return bad(id, 'nhiều nhất sai');
    if (rd.mode === 'least' && lv.rows[rd.answer].n !== Math.min(...ns)) return bad(id, 'ít nhất sai');
    if ((rd.mode === 'count' || rd.mode === 'diff') && !(a > 0)) return bad(id, 'số sai');
  }
  return `biểu đồ ${lv.rows.map(x => x.emoji + x.n).join(' ')}: ${lv.expr}`;
}

export const css = `
.ch-graph { max-width: 520px; margin: 0 auto; border: 3px solid var(--line); border-radius: 14px; padding: .5rem; background: var(--card); }
.ch-title { text-align: center; font-weight: 800; margin-bottom: .3rem; }
.ch-row { display: grid; grid-template-columns: minmax(6.5em, auto) 1fr; align-items: center; gap: .4rem; border-top: 1px dashed var(--line); padding: .2rem 0; }
.ch-name { font-weight: 700; font-size: .9rem; }
.ch-pics { display: grid; grid-template-columns: repeat(8, 1fr); }
.ch-pics i { font-style: normal; text-align: center; font-size: clamp(1rem, 4.2vw, 1.5rem); line-height: 1.4; }
`;

export default { kind: 'chart', icon: '📊', gen: genChart, screen: quizScreen(picture, ['Bé đọc biểu đồ tranh rất giỏi!', 'You read picture graphs really well!']), check, css };
