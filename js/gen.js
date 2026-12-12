// Level generators: each play of a generated level gets fresh numbers / words.
// A level definition with `gen` is turned into a concrete level (grid, texts, solution) by materialize().
//   gen.kind 'hundred' : hundred board (1-100). right +1, left -1, down +10, up -10.
//   gen.kind 'spell'   : collect letters in order to spell an English word.
//   gen.kind 'predict' : read a given program, tap where the hero stops.
// No browser dependency (tested by tools/kiem-tra-man.mjs).
import { shortestPath, simulate, endPoint, countBlocks, describe, DIRS } from './engine.js';
import { wordPool } from './words.js';

export const HUNDRED_LABELS = { right: '+1', left: '−1', down: '+10', up: '−10' };

// Small seeded random generator (mulberry32) so a seed always gives the same level.
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = arr => arr[Math.floor(next() * arr.length)];
  next.shuffle = arr => { const b = [...arr]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  return next;
}

const L = (n, ...body) => ({ t: 'loop', n, body: body.map(t => ({ t })) });
// One run of `n` moves in direction d: a loop when loops are wanted and n > 1.
const run = (n, d, loops) => (n === 0 ? [] : loops && n > 1 ? [L(n, d)] : Array.from({ length: n }, () => ({ t: d })));

const blankGrid = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'));
const toRows = g => g.map(r => r.join(''));
const sub = (s, v) => s.replace(/\[(\w+)\]/g, (m, k) => (k in v ? v[k] : m));
const pair = (vi, en, v) => [sub(vi, v), sub(en, v)];

export function materialize(def, seed = 1, opts = {}) {
  if (!def.gen) return def;
  const r = rng(seed);
  const make = { hundred: genHundred, spell: genSpell, predict: genPredict }[def.gen.kind];
  for (let tries = 0; tries < 300; tries++) {
    const lv = make(def, r, opts);
    if (lv) return { ...def, ...lv, seed };
  }
  throw new Error('Could not generate level ' + def.id);
}

// ───────── Hundred board ─────────
// Number on (col, row) of the full board: row * 10 + col + 1.
const numAt = (c, r) => r * 10 + c + 1;

// Rows shown: the rows used, padded to at least `min` rows.
function windowRows(r1, r2, min = 3) {
  let a = Math.min(r1, r2), b = Math.max(r1, r2);
  while (b - a + 1 < min) { if (b < 9) b++; else a--; }
  return [a, b];
}

function hundredGrid(start, goal) {
  const [ra, rb] = windowRows(start.r, goal.r);
  const g = blankGrid(10, rb - ra + 1);
  g[start.r - ra][start.c] = 'S';
  if (goal) g[goal.r - ra][goal.c] = 'B';
  return { grid: toRows(g), first: numAt(0, ra) };
}

// gen: { tens: [min,max], ones: [min,max], sign: '+' | '-' | 'mix', loops, maxBlocks }
function genHundred(def, r) {
  const { tens, ones, sign = '+', loops = false } = def.gen;
  const a = r.int(...tens), b = r.int(...ones);
  if (a + b === 0) return null;
  // Direction of the tens part and the ones part.
  const mix = sign === 'mix' ? r.pick(['+-', '-+']) : sign === '+' ? '++' : '--';
  const vd = mix[0] === '+' ? 'down' : 'up';
  const hd = mix[1] === '+' ? 'right' : 'left';
  const dr = vd === 'down' ? a : -a, dc = hd === 'right' ? b : -b;
  const c0 = r.int(Math.max(0, -dc), Math.min(9, 9 - dc));
  const r0 = r.int(Math.max(0, -dr), Math.min(9, 9 - dr));
  const start = { c: c0, r: r0 }, goal = { c: c0 + dc, r: r0 + dr };
  const s = numAt(c0, r0), e = numAt(goal.c, goal.r);
  if (s === e || e < 1 || e > 100) return null;
  const { grid, first } = hundredGrid(start, goal);
  const solution = [...run(a, vd, loops), ...run(b, hd, loops)];
  if (loops && a + b <= def.maxBlocks) return null; // loops must be needed
  if (loops && countBlocks(solution) > def.maxBlocks) return null;

  const tensTxt = a ? `${a} × ${vd === 'down' ? '+10' : '−10'}` : '';
  const onesTxt = b ? `${b} × ${hd === 'right' ? '+1' : '−1'}` : '';
  const steps = [tensTxt, onesTxt].filter(Boolean).join(', ');
  const part = (n, unit) => (n ? ` ${n > 0 ? '+' : '−'} ${Math.abs(n) * unit}` : '');
  const eq = `${s}${part(dr, 10)}${part(dc, 1)} = ${e}`;
  const v = { s, e, sa: Math.floor(s / 10), sb: s % 10, ea: Math.floor(e / 10), eb: e % 10, steps };
  return {
    kind: 'hundred', grid, first, labels: HUNDRED_LABELS, solution: loops ? solution : undefined, equation: eq, start: s, goal: e,
    say: pair('Đi từ số [s] tới số [e]! Xuống một hàng là +10, lên một hàng là −10, sang phải +1, sang trái −1.',
      'Go from [s] to [e]! Down a row is +10, up a row is −10, right is +1, left is −1.', v),
    hints: [
      pair('[s] có [sa] chục [sb] đơn vị. [e] có [ea] chục [eb] đơn vị. Đổi hàng chục trước, rồi hàng đơn vị.',
        '[s] has [sa] tens and [sb] ones. [e] has [ea] tens and [eb] ones. Fix the tens first, then the ones.', v),
      pair('Cần: [steps].', 'You need: [steps].', v),
    ],
  };
}

// ───────── Spelling path ─────────
// gen: { len: [min,max], w, h, decoys, rocks }
function genSpell(def, r, opts) {
  const { len, w, h, decoys = 0, rocks = 0 } = def.gen;
  const pool = wordPool(opts.unit || 0).filter(x => x.en.length >= len[0] && x.en.length <= len[1]);
  const word = r.pick(pool.length ? pool : wordPool(0).filter(x => x.en.length <= len[1]));
  const cells = r.shuffle(Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]));
  const g = blankGrid(w, h);
  const put = ch => { const [x, y] = cells.pop(); g[y][x] = ch; };
  put('S');
  for (const ch of word.en) put(ch);
  const others = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !word.en.includes(c)));
  for (let i = 0; i < decoys; i++) put(others[i]);
  for (let i = 0; i < rocks; i++) put('#');
  const lv = { grid: toRows(g), word: word.en };
  const path = shortestPath(lv);
  if (!path || path.length > (def.gen.maxPath || 16) || path.length < word.en.length + 1) return null;
  const W = word.en.toUpperCase();
  const v = { W, vi: word.vi, first: W[0], order: [...W].join(' → ') };
  return {
    kind: 'spell', ...lv, wordInfo: word,
    say: pair('Nhặt chữ cái theo đúng thứ tự để ghép thành từ [W] ([vi]). Giẫm vào chữ khác là bị kẹt đó!',
      'Collect the letters in order to spell [W]. Stepping on another letter gets you stuck!', v),
    hints: [pair('Chữ đầu tiên là [first]. Đi tới đó trước.', 'The first letter is [first]. Go there first.', v),
      pair('Thứ tự: [order]. Đi vòng qua những chữ khác.', 'Order: [order]. Go around the other letters.', v)],
  };
}

// ───────── Predict where the hero stops ─────────
// gen: { board: 'grid' | 'hundred', w, h, segs: [min,max], loops, rocks }
function genPredict(def, r) {
  const { board = 'grid', segs = [2, 3], loops = false } = def.gen;
  const w = board === 'hundred' ? 10 : def.gen.w, h = board === 'hundred' ? 10 : def.gen.h;
  const dirs = Object.keys(DIRS);
  const program = [];
  let x = r.int(0, w - 1), y = r.int(0, h - 1);
  const sx = x, sy = y;
  let minY = y, maxY = y;
  const n = r.int(...segs);
  let last = null;
  for (let i = 0; i < n; i++) {
    const d = r.pick(dirs.filter(k => k !== last && !(last && DIRS[k].dx === -DIRS[last].dx && DIRS[k].dy === -DIRS[last].dy)));
    const room = d === 'right' ? w - 1 - x : d === 'left' ? x : d === 'down' ? h - 1 - y : y;
    if (room < 1) continue;
    const k = r.int(1, Math.min(room, board === 'hundred' && (d === 'down' || d === 'up') ? 5 : 4));
    program.push(...run(k, d, loops && k > 1));
    x += DIRS[d].dx * k; y += DIRS[d].dy * k; last = d;
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  if (program.length < 3 || (x === sx && y === sy)) return null;
  if (loops && !program.some(b => b.t === 'loop')) return null;

  let grid, first, start, answer, ra = 0;
  if (board === 'hundred') {
    let rb; [ra, rb] = windowRows(minY, maxY);
    const g = blankGrid(10, rb - ra + 1);
    g[sy - ra][sx] = 'S';
    grid = toRows(g); first = numAt(0, ra); start = numAt(sx, sy); answer = numAt(x, y);
  } else {
    const g = blankGrid(w, h);
    g[sy][sx] = 'S';
    // a few rocks off the path, for scenery
    const lvTmp = { grid: toRows(g) };
    const onPath = new Set(simulate(lvTmp, program).steps.map(s => s.x + ',' + s.y).concat(sx + ',' + sy));
    const free = r.shuffle(Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]).filter(([a, b]) => !onPath.has(a + ',' + b)));
    for (let i = 0; i < (def.gen.rocks || 0) && free.length; i++) { const [a, b] = free.pop(); g[b][a] = '#'; }
    grid = toRows(g);
  }
  const end = endPoint({ grid }, program);
  if (end.crash || end.x !== x || end.y !== y - ra) return null;
  const labels = board === 'hundred' ? HUNDRED_LABELS : null;
  // Maths sentence for the parents' report, e.g. "31 + 1 + 20 − 1 = 51"
  const STEP = { right: 1, left: -1, down: 10, up: -10 };
  const terms = program.map(b => (b.t === 'loop' ? b.n * b.body.reduce((a, c) => a + STEP[c.t], 0) : STEP[b.t]));
  const expr = board === 'hundred' ? `${start}${terms.map(v => ` ${v < 0 ? '−' : '+'} ${Math.abs(v)}`).join('')} = ${answer}` : null;
  const v = { s: start, prog: describe(program, 'Lặp', labels), progEn: describe(program, 'Repeat', labels) };
  return {
    kind: 'predict', board, grid, first, labels, program, start, answer, expr, end: { x, y: y - ra },
    say: board === 'hundred'
      ? pair('Bắt đầu ở số [s]. Chạy xong chương trình thì {hero} dừng ở số mấy? Chạm vào số đó.',
        'Start at [s]. Where does {hero} stop after the program? Tap that number.', v)
      : pair('Đọc chương trình. {Hero} sẽ dừng ở ô nào? Chạm vào ô đó.', 'Read the program. Where will {hero} stop? Tap that square.', v),
    hints: [
      board === 'hundred'
        ? pair('Mỗi +10 là thêm một chục, mỗi +1 là thêm một đơn vị. Tính từng lệnh một.', 'Each +10 adds a ten, each +1 adds a one. Work it out one command at a time.', v)
        : pair('Dùng ngón tay đi theo từng mũi tên trên bàn chơi.', 'Follow each arrow with your finger on the board.', v),
      loops ? pair('Lặp 3 × [ → ] nghĩa là đi → ba lần.', 'Repeat 3 × [ → ] means → three times.', v)
        : pair('Chương trình: [prog]', 'Program: [progEn]', v),
    ],
  };
}
