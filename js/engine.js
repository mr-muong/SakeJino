// Game engine: reads a map, runs the child's program, scores stars.
// No browser dependency, so it can be tested with Node.
// Spelling levels (level.word): lower-case letters on the map must be collected in word order;
// stepping on any other uncollected letter is a mistake (crash 'letter').

export const DIRS = {
  up: { dx: 0, dy: -1, icon: '↑', name: 'Lên' },
  right: { dx: 1, dy: 0, icon: '→', name: 'Phải' },
  down: { dx: 0, dy: 1, icon: '↓', name: 'Xuống' },
  left: { dx: -1, dy: 0, icon: '←', name: 'Trái' },
};

// Cells: . empty, S start, B collectible, # rock, ~ water, T tree, a-z letter tile
const BLOCKING = { '#': 'rock', '~': 'water', 'T': 'tree' };

export function parseGrid(grid) {
  const h = grid.length;
  const w = Math.max(...grid.map(r => r.length));
  let start = null;
  const batteries = [], letters = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = grid[y][x] || '.';
      if (c === 'S') start = { x, y };
      if (c === 'B') batteries.push({ x, y });
      if (c >= 'a' && c <= 'z') letters.push({ x, y, ch: c });
    }
  }
  if (!start) throw new Error('Map has no start S');
  const cell = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? null : (grid[y][x] || '.');
  return { w, h, start, batteries, letters, cell };
}

export const key = (x, y) => x + ',' + y;

export function countBlocks(program) {
  let n = 0;
  for (const b of program) {
    n += 1;
    if (b.t === 'loop') n += countBlocks(b.body);
  }
  return n;
}

// Trải chương trình thành danh sách lệnh đơn, kèm "đường dẫn" tới khối để tô sáng.
export function flatten(program, prefix = '') {
  const out = [];
  program.forEach((b, i) => {
    const path = prefix + i;
    if (b.t === 'loop') {
      for (let r = 0; r < b.n; r++) {
        for (const s of flatten(b.body, path + '.')) out.push({ ...s, loopPath: path, round: r + 1 });
      }
    } else {
      out.push({ cmd: b.t, path });
    }
  });
  return out;
}

// What happens when stepping onto (x, y) given what is collected so far.
// Returns { block: crashType } or { collect: 'B' | letter | null }.
function enter(map, word, got, spelled, x, y) {
  const c = map.cell(x, y);
  if (c === null) return { block: 'edge' };
  if (BLOCKING[c]) return { block: BLOCKING[c] };
  const k = key(x, y);
  if (c === 'B') return { collect: got.has(k) ? null : 'B' };
  if (c >= 'a' && c <= 'z') {
    if (got.has(k)) return { collect: null };
    if (word && c === word[spelled]) return { collect: c };
    return { block: 'letter' };
  }
  return { collect: null };
}

// Run the whole program and return every step for the UI to animate.
export function simulate(level, program, maxSteps = 300) {
  const map = parseGrid(level.grid);
  const word = level.word || '';
  let { x, y } = map.start;
  const got = new Set();
  let items = map.batteries.length, spelled = 0;
  const targets = items + word.length; // 0 targets (predict levels): run every command
  const done = () => targets > 0 && items === 0 && spelled === word.length;
  const steps = [];
  const cmds = flatten(program);
  let result = 'incomplete';
  let crash = null;
  for (let i = 0; i < cmds.length && i < maxSteps; i++) {
    const c = cmds[i];
    const d = DIRS[c.cmd];
    const nx = x + d.dx, ny = y + d.dy;
    const r = enter(map, word, got, spelled, nx, ny);
    if (r.block) {
      crash = r.block;
      steps.push({ ...c, x, y, event: 'crash', crash, toward: { x: nx, y: ny }, need: word[spelled] });
      result = 'crash';
      break;
    }
    x = nx; y = ny;
    let event = 'move';
    if (r.collect) {
      got.add(key(x, y));
      if (r.collect === 'B') { items--; event = 'collect'; } else { spelled++; event = 'letter'; }
    }
    steps.push({ ...c, x, y, event, remaining: items + word.length - spelled, spelled });
    if (done()) { result = 'win'; break; }
  }
  return { steps, result, crash, x, y, remaining: items + word.length - spelled, blocks: countBlocks(program), total: map.batteries.length + word.length };
}

// Shortest move list that wins (BFS over position + set of collected cells).
export function shortestPath(level) {
  const map = parseGrid(level.grid);
  const word = level.word || '';
  const targets = [...map.batteries, ...map.letters.filter(l => word.includes(l.ch))];
  const idx = new Map(targets.map((b, i) => [key(b.x, b.y), i]));
  const need = map.batteries.length + word.length;
  const startState = [map.start.x, map.start.y, 0];
  const seen = new Map([[startState.join(), null]]);
  const queue = [startState];
  const names = Object.keys(DIRS);
  const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y, m] = queue[qi];
    const got = new Set(targets.filter((_, i) => m & (1 << i)).map(b => key(b.x, b.y)));
    const spelled = [...got].filter(k => map.cell(...k.split(',').map(Number)) !== 'B').length;
    if (bits(m) === need) {
      const moves = [];
      let s = [x, y, m].join();
      while (seen.get(s)) { const p = seen.get(s); moves.unshift(p.move); s = p.prev; }
      return moves;
    }
    for (const n of names) {
      const nx = x + DIRS[n].dx, ny = y + DIRS[n].dy;
      const r = enter(map, word, got, spelled, nx, ny);
      if (r.block) continue;
      const bi = idx.get(key(nx, ny));
      const nm = r.collect ? (m | (1 << bi)) : m;
      const s = [nx, ny, nm].join();
      if (seen.has(s)) continue;
      seen.set(s, { prev: [x, y, m].join(), move: n });
      queue.push([nx, ny, nm]);
    }
  }
  return null;
}

// Lời giải mẫu: màn có sẵn lời giải thì dùng, không thì lấy đường ngắn nhất.
export function referenceSolution(level) {
  if (level.solution) return level.solution;
  const p = shortestPath(level);
  return p ? p.map(t => ({ t })) : [];
}

export function parBlocks(level) {
  return countBlocks(referenceSolution(level));
}

export function starsFor(level, blocks) {
  const par = parBlocks(level);
  if (blocks <= par) return 3;
  if (blocks <= par + (level.loops ? 1 : 2)) return 2;
  return 1;
}

// Short text of a program: "Repeat 3 × [ → ↓ ]". `labels` replaces arrows (e.g. +10 on the hundred board).
export function describe(program, word = 'Lặp', labels = null) {
  return program.map(b => b.t === 'loop'
    ? `${word} ${b.n} × [ ${describe(b.body, word, labels)} ]`
    : (labels?.[b.t] || DIRS[b.t].icon)).join('  ');
}

// Where the hero ends up (used by "predict" levels).
export function endPoint(level, program) {
  const sim = simulate({ ...level, word: '' , grid: level.grid.map(r => r.replace(/B/g, '.')) }, program);
  return { x: sim.x, y: sim.y, crash: sim.result === 'crash' };
}
