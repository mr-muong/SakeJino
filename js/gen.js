// Level generators: each play of a generated level gets fresh numbers / words.
// A level definition with `gen` is turned into a concrete level (grid, texts, solution) by materialize().
//   gen.kind 'hundred' : hundred board (1-100). right +1, left -1, down +10, up -10.
//   gen.kind 'spell'   : collect letters in order to spell an English word.
//   gen.kind 'predict' : read a given program, tap where the hero stops (gen.fn: the program uses a ⭐ block).
//   gen.kind 'walk'    : collect items on a small map with rocks.
//   gen.kind 'shop'    : pay a price with coins (1, 2, 5, 10 thousand dong), exact money only.
//   gen.kind 'pick'    : pick up only the things named by an English word.
//   gen.kind 'times'   : hundred board, build a ⭐ block (+k) and run it n times (repeated addition).
//   gen.kind 'findbug' : a program with one wrong block, tap it (gen.base = a 'walk' or 'hundred' gen).
//   gen.bug: n         : any kind above gets a ready-made program with n mistakes to fix (Debug Cave).
// No browser dependency (tested by tools/kiem-tra-man.mjs).
import { shortestPath, simulate, endPoint, countBlocks, describe, editDistance, DIRS } from './engine.js';
import { wordPool, hasPic } from './words.js';
import { MINI_GENS } from './games/index.js';

export const HUNDRED_LABELS = { right: '+1', left: '−1', down: '+10', up: '−10' };

// How many puzzles each generated lesson has (seeds 1..PUZZLES). A fixed number, so the voice of every question can be
// made ahead (tools/tao-giong.mjs); a new puzzle is never the one just played.
export const PUZZLES = 12;
export function nextSeed(last = 0, rnd = Math.random) {
  const s = 1 + Math.floor(rnd() * (last ? PUZZLES - 1 : PUZZLES));
  return last && s >= last ? s + 1 : s;
}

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
  const make = GENS[def.gen.kind];
  for (let tries = 0; tries < 300; tries++) {
    let lv = make(def, r, opts);
    if (lv && def.gen.bug) lv = addBugs({ ...def, ...lv }, r, def.gen.bug);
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

// ───────── Shared helpers for the newer kinds ─────────
// Moves -> blocks: runs of 3 or more of the same arrow become a loop when loops are wanted.
export function compress(moves, loops) {
  const out = [];
  for (let i = 0; i < moves.length;) {
    let j = i;
    while (j < moves.length && moves[j] === moves[i]) j++;
    out.push(...run(j - i, moves[i], loops && j - i >= 3));
    i = j;
  }
  return out;
}
const DIR_NAMES = Object.keys(DIRS);
const clone = p => JSON.parse(JSON.stringify(p));
const cellsOf = (w, h) => Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]);

// ───────── Free walk: collect items among rocks ─────────
// gen: { w, h, items, rocks, water, minPath, maxPath }
function genWalk(def, r) {
  const { w, h, items = 2, rocks = 2, water = 0, minPath = 4, maxPath = 12 } = def.gen;
  const g = blankGrid(w, h);
  const cells = r.shuffle(cellsOf(w, h));
  const put = ch => { const [x, y] = cells.pop(); g[y][x] = ch; };
  put('S');
  for (let i = 0; i < items; i++) put('B');
  for (let i = 0; i < rocks; i++) put('#');
  for (let i = 0; i < water; i++) put('~');
  const lv = { grid: toRows(g) };
  const path = shortestPath(lv);
  if (!path || path.length < minPath || path.length > maxPath) return null;
  return {
    kind: 'walk', ...lv,
    say: pair('Nhặt hết {itemS} nhé!', 'Collect all the {items}!', {}),
    hints: [pair('Đi tới {item} gần nhất trước.', 'Go to the nearest {item} first.', {}),
      pair('Đường ngắn nhất có [n] bước.', 'The shortest path has [n] moves.', { n: path.length })],
  };
}

// ───────── Shop: pay the exact price with coins ─────────
export const COINS = { 1: 1, 2: 2, 3: 5, 4: 10 }; // token digit -> thousand dong
const GOODS = [
  ['🍎', 'quả táo', 'an apple'], ['🥭', 'quả xoài', 'a mango'], ['🍌', 'nải chuối', 'bananas'], ['🍉', 'quả dưa hấu', 'a watermelon'],
  ['🥖', 'ổ bánh mì', 'a loaf of bread'], ['🍦', 'cây kem', 'an ice cream'], ['🧃', 'hộp nước ép', 'a juice box'], ['✏️', 'cây bút chì', 'a pencil'],
  ['🎈', 'quả bóng bay', 'a balloon'], ['🪁', 'con diều', 'a kite'],
];
// gen: { w, h, coins: [values...] pool, count, pay: [min,max] coins to pay with, maxPath }
function genShop(def, r) {
  const { w, h, count = 5, pay = [2, 2], pool = [1, 2, 5, 10], rocks = 0, maxPath = 14 } = def.gen;
  const values = Array.from({ length: count }, () => r.pick(pool));
  const need = r.int(...pay);
  const chosen = r.shuffle(values.map((v, i) => i)).slice(0, need);
  const price = chosen.reduce((a, i) => a + values[i], 0);
  if (price > 50 || values.reduce((a, b) => a + b, 0) <= price) return null;
  const digit = v => Object.keys(COINS).find(k => COINS[k] === v);
  const g = blankGrid(w, h);
  const cells = r.shuffle(cellsOf(w, h));
  const put = ch => { const [x, y] = cells.pop(); g[y][x] = ch; };
  put('S');
  values.forEach(v => put(digit(v)));
  for (let i = 0; i < rocks; i++) put('#');
  const tokens = Object.fromEntries(Object.entries(COINS).map(([d, v]) => [d, { coin: v }]));
  const lv = { grid: toRows(g), tokens, price };
  const path = shortestPath(lv);
  if (!path || path.length > maxPath || path.length < 3) return null;
  // The sum paid along the shortest path, for the hint and the report
  const sim = simulate(lv, path.map(t => ({ t })));
  const paid = sim.steps.filter(s => s.event === 'coin').map(s => tokens[lv.grid[s.y][s.x]].coin);
  const [emoji, vi, en] = r.pick(GOODS);
  const v = { p: price, vi, en, emoji, sum: paid.join(' + ') };
  return {
    kind: 'shop', ...lv, buy: { emoji, vi, en }, equation: `${paid.join(' + ')} = ${price}`, expr: `${price} = ${paid.join(' + ')}`,
    say: pair('Mua [vi] [emoji] giá [p] nghìn đồng. Nhặt tiền sao cho vừa đủ [p] nghìn: nhặt thừa là không mua được!',
      'Buy [en] [emoji] for [p] thousand dong. Pick up coins that add up to exactly [p]: too much and you can\'t pay!', v),
    hints: [pair('Cộng dần số tiền mỗi lần nhặt, đừng vượt quá [p].', 'Add up each coin as you go. Don\'t go over [p].', v),
      pair('Một cách trả: [sum] = [p].', 'One way to pay: [sum] = [p].', v)],
  };
}

// ───────── Pick only the things named in English ─────────
const PICKABLE = w => hasPic(w) && !['square', 'quiz', 'six', 'music', 'swim', 'jump', 'ride', 'draw', 'sea', 'road', 'field', 'water', 'rain', 'party', 'sand', 'river', 'sail'].includes(w.en);
// gen: { w, h, good: [min,max], bad, kinds, rocks, maxPath }
function genPick(def, r, opts) {
  const { w, h, good = [2, 3], bad = 3, kinds = 2, rocks = 0, maxPath = 14 } = def.gen;
  const pool = wordPool(opts.unit || 0).filter(PICKABLE);
  const target = r.pick(pool);
  const others = r.shuffle(wordPool(0).filter(PICKABLE).filter(x => x.emoji !== target.emoji && x.en !== target.en)).slice(0, kinds);
  const tokens = { 1: { emoji: target.emoji, en: target.en, good: true } };
  others.forEach((o, i) => (tokens[i + 2] = { emoji: o.emoji, en: o.en, good: false }));
  const g = blankGrid(w, h);
  const cells = r.shuffle(cellsOf(w, h));
  const put = ch => { const [x, y] = cells.pop(); g[y][x] = ch; };
  put('S');
  const n = r.int(...good);
  for (let i = 0; i < n; i++) put('1');
  for (let i = 0; i < bad; i++) put(String(2 + (i % kinds)));
  for (let i = 0; i < rocks; i++) put('#');
  const lv = { grid: toRows(g), tokens };
  const path = shortestPath(lv);
  if (!path || path.length > maxPath) return null;
  // a wrong thing must stand in the way of at least one straight route, otherwise it is too easy
  const W = target.en.toUpperCase();
  const v = { W, n, vi: target.vi };
  return {
    kind: 'pick', ...lv, wordInfo: target, pickWord: target.en,
    say: pair('Chỉ nhặt [W]! Có [n] cái [W] trên đường. Giẫm vào đồ khác là sai đó.',
      'Pick up only the [W]! There are [n] of them. Stepping on anything else is a mistake.', v),
    hints: [pair('[W] nghĩa là [vi]. Bấm 🔊 để nghe đọc.', '[W] means [vi] in Vietnamese. Press 🔊 to hear it.', v),
      pair('Đi vòng qua những hình không phải [W].', 'Go around the pictures that are not [W].', v)],
  };
}

// ───────── Times: build a ⭐ block worth +k, run it n times ─────────
// gen: { ks: [k...], n: [min,max] }   k = tens * 10 + ones (ones <= 2)
function genTimes(def, r) {
  const k = r.pick(def.gen.ks), n = r.int(...def.gen.n);
  const a = Math.floor(k / 10), b = k % 10;
  const c0 = r.int(0, 9 - b * n), r0 = r.int(0, 9 - a * n);
  if (c0 < 0 || r0 < 0) return null;
  const start = { c: c0, r: r0 }, goal = { c: c0 + b * n, r: r0 + a * n };
  const { grid, first } = hundredGrid(start, goal);
  const fn = [...run(a, 'down'), ...run(b, 'right')];
  const main = Array.from({ length: n }, () => ({ t: 'call' }));
  const s = numAt(c0, r0), e = numAt(goal.c, goal.r);
  const maxBlocks = countBlocks(fn) + n;
  if (maxBlocks >= n * (a + b)) return null; // ⭐ must save blocks
  const adds = Array(n).fill(k).join(' + ');
  const v = { s, e, k, n, adds, kd: describe(fn, 'Lặp', HUNDRED_LABELS), kn: k * n };
  return {
    kind: 'times', grid, first, labels: HUNDRED_LABELS, solution: main, solutionFn: fn, maxBlocks, loops: true,
    equation: `${k} × ${n} = ${k * n}`, expr: `${s} + ${adds} = ${e}`, start: s, goal: e,
    say: pair('Đi từ [s] tới [e] bằng [n] bước nhảy giống nhau, mỗi bước +[k]. Làm khối ⭐ = +[k] rồi dùng nó [n] lần!',
      'Go from [s] to [e] in [n] equal jumps of +[k]. Build a ⭐ block worth +[k], then use it [n] times!', v),
    hints: [pair('+[k] = [kd]. Đặt những khối đó vào khối ⭐.', '+[k] = [kd]. Put those blocks inside ⭐.', v),
      pair('[adds] = [kn], tức là [k] × [n] = [kn]. Chương trình chính chỉ cần [n] khối ⭐.', '[adds] = [kn], so [k] × [n] = [kn]. The main program needs just [n] ⭐ blocks.', v)],
  };
}

// ───────── Find the wrong block ─────────
// gen: { base: { kind: 'walk' | 'hundred', ... }, loops }
// One block of a correct program is changed; the child taps it. Exactly one block can be fixed by changing it.
function genFindBug(def, r, opts) {
  const base = GENS[def.gen.base.kind]({ ...def, gen: def.gen.base }, r, opts);
  if (!base) return null;
  const lv = { ...def, ...base };
  const good = lv.solution || compress(shortestPath(lv), def.gen.loops);
  const spots = [];
  good.forEach((b, i) => { spots.push([i]); if (b.body) b.body.forEach((_, j) => spots.push([i, j])); });
  const [i, j] = r.pick(spots);
  const program = clone(good);
  const blk = j == null ? program[i] : program[i].body[j];
  if (blk.t === 'loop') blk.n = r.pick([blk.n - 1, blk.n + 1].filter(n => n >= 2 && n <= 9));
  else blk.t = r.pick(DIR_NAMES.filter(d => d !== blk.t));
  if (simulate(lv, program).result === 'win') return null;
  // Only the changed block may fix the program: try every one-block change elsewhere
  const variants = b => (b.t === 'loop' ? [2, 3, 4, 5, 6, 7, 8, 9].filter(n => n !== b.n).map(n => ({ ...b, n })) : DIR_NAMES.filter(d => d !== b.t).map(d => ({ t: d })));
  for (const [a, c] of spots) {
    if (a === i && c === j) continue;
    for (const alt of variants(c == null ? program[a] : program[a].body[c])) {
      const p = clone(program);
      if (c == null) p[a] = { ...alt, body: p[a].body }; else p[a].body[c] = alt;
      if (simulate(lv, p).result === 'win') return null;
    }
  }
  const bugPath = j == null ? String(i) : `${i}.${j}`;
  const hundred = !!lv.labels;
  const v = { s: lv.start, e: lv.goal };
  return {
    ...base, kind: 'findbug', program, fixed: good, bugPath, solution: good, expr: lv.equation,
    say: hundred
      ? pair('Chương trình này phải đi từ [s] tới [e], nhưng có MỘT khối sai. Bấm ▶ Chạy thử để xem, rồi chạm vào khối sai.',
        'This program should go from [s] to [e], but ONE block is wrong. Press ▶ Try it to watch, then tap the wrong block.', v)
      : pair('Chương trình này phải nhặt hết {itemS}, nhưng có MỘT khối sai. Bấm ▶ Chạy thử để xem, rồi chạm vào khối sai.',
        'This program should collect all the {items}, but ONE block is wrong. Press ▶ Try it to watch, then tap the wrong block.', v),
    hints: [pair('Xem {hero} đi lệch ở chỗ nào. Khối sai nằm ngay trước chỗ đó.', 'Watch where {hero} goes off track. The wrong block is right there.', v),
      pair('Dùng ngón tay đi theo từng khối, so với đường đúng.', 'Follow each block with your finger and compare with the right path.', v)],
  };
}

// ───────── Debug Cave: give a program with mistakes to fix ─────────
// Mistakes: change one arrow, remove a block, add a wrong arrow, change a loop count.
function addBugs(lv, r, count) {
  if (lv.solutionFn) return addFnBug(lv, r);
  const good = lv.solution || compress(shortestPath(lv), lv.gen?.loops);
  let start = clone(good);
  for (let k = 0; k < count; k++) {
    const kind = r.pick(['turn', 'turn', 'drop', 'extra', 'count']);
    const spots = [];
    start.forEach((b, i) => { spots.push([start, i]); if (b.body) b.body.forEach((_, j) => spots.push([b.body, j])); });
    const [arr, i] = r.pick(spots);
    const b = arr[i];
    if (kind === 'count' || b.t === 'loop') {
      if (b.t !== 'loop') return null;
      b.n = r.pick([b.n - 1, b.n + 1].filter(n => n >= 2 && n <= 9));
    } else if (kind === 'turn') b.t = r.pick(DIR_NAMES.filter(d => d !== b.t));
    else if (kind === 'drop') { if (arr.length < 2) return null; arr.splice(i, 1); }
    else arr.splice(i, 0, { t: r.pick(DIR_NAMES) });
  }
  if (simulate(lv, start).result === 'win') return null;
  const fixes = editDistance(start, good);
  if (fixes < 1) return null;
  return {
    ...lv, bugged: start, fixes, solution: good, maxBlocks: Math.max(lv.maxBlocks || 0, countBlocks(good) + 3),
    sayFix: pair('{Hero} đã viết sẵn chương trình nhưng có [n] chỗ sai. Bấm Chạy để xem, rồi sửa thật ít thôi nhé!',
      '{Hero} wrote this program but it has [n] mistake[s]. Press Run to see, then fix it with as few changes as you can!',
      { n: count, s: count > 1 ? 's' : '' }),
  };
}

// ⭐ levels: the main program is right, one arrow inside ⭐ is wrong.
function addFnBug(lv, r) {
  const fn = clone(lv.solutionFn);
  const i = r.int(0, fn.length - 1);
  fn[i] = { t: r.pick(DIR_NAMES.filter(d => d !== fn[i].t)) };
  if (simulate(lv, lv.solution, { fn }).result === 'win') return null;
  return {
    ...lv, bugged: clone(lv.solution), buggedFn: fn, fixes: 1,
    sayFix: pair('Khối ⭐ của {hero} có một mũi tên sai. Chạy thử rồi sửa khối ⭐ nhé!', 'One arrow inside {hero}\'s ⭐ block is wrong. Run it, then fix the ⭐ block!', {}),
  };
}

// Predict with a ⭐ block on the hundred board: ⭐ = small jump, main = several ⭐ (and maybe one arrow).
function genPredictFn(def, r) {
  const a = r.int(0, 2), b = r.int(a ? 0 : 1, 2);
  const fn = [...run(a, r.pick(['down', 'down', 'up'])), ...run(b, r.pick(['right', 'right', 'left']))];
  const n = r.int(...(def.gen.n || [2, 3]));
  const main = Array.from({ length: n }, () => ({ t: 'call' }));
  if (r() < 0.5) main.splice(r.int(1, n - 1), 0, { t: r.pick(DIR_NAMES) });
  const g = blankGrid(10, 10);
  const sx = r.int(0, 9), sy = r.int(0, 9);
  g[sy][sx] = 'S';
  const full = toRows(g);
  const sim = simulate({ grid: full }, main, { fn });
  if (sim.result === 'crash' || sim.steps.length < 3) return null;
  const ys = [sy, ...sim.steps.map(s => s.y)];
  const [ra, rb] = windowRows(Math.min(...ys), Math.max(...ys));
  const g2 = blankGrid(10, rb - ra + 1);
  g2[sy - ra][sx] = 'S';
  const grid = toRows(g2);
  const end = endPoint({ grid }, main, fn);
  if (end.crash) return null;
  const STEP = { right: 1, left: -1, down: 10, up: -10 };
  const val = p => p.reduce((acc, bl) => acc + (bl.t === 'call' ? val(fn) : bl.t === 'loop' ? bl.n * val(bl.body) : STEP[bl.t]), 0);
  const start = numAt(sx, sy), answer = numAt(end.x, end.y + ra), k = val(fn);
  const terms = main.map(bl => (bl.t === 'call' ? k : STEP[bl.t]));
  const sign = v => `${v < 0 ? '−' : '+'} ${Math.abs(v)}`;
  const expr = `${start} ${terms.map(sign).join(' ')} = ${answer}`;
  if (answer < 1 || answer > 100 || answer === start) return null;
  const v = { s: start, k: (k >= 0 ? '+' : '−') + Math.abs(k) };
  return {
    kind: 'predict', board: 'hundred', grid, first: numAt(0, ra), labels: HUNDRED_LABELS, program: main, fn, start, answer, expr, end,
    say: pair('Khối ⭐ có giá trị [k]. Bắt đầu ở số [s], chạy xong chương trình thì {hero} dừng ở số mấy? Chạm vào số đó.',
      'The ⭐ block is worth [k]. Starting at [s], where does {hero} stop? Tap that number.', v),
    hints: [pair('Mỗi lần gặp ⭐ là [k].', 'Every ⭐ means [k].', v),
      pair('Cộng lần lượt từng khối: [expr]', 'Add one block at a time: [expr]', { expr: `${start} ${terms.map(sign).join(' ')} = ?` })],
  };
}

const GENS = { ...MINI_GENS, hundred: genHundred, spell: genSpell, predict: (def, r, o) => (def.gen.fn ? genPredictFn(def, r, o) : genPredict(def, r, o)), walk: genWalk, shop: genShop, pick: genPick, times: genTimes, findbug: genFindBug };
