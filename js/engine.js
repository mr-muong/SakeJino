// Game engine: reads a map, runs the child's program, scores stars.
// No browser dependency, so it can be tested with Node.
//
// Map cells: . empty · S start · B collectible · # rock · ~ water · T tree · a-z letter tile
//            R red pad · U blue pad (walkable; "If" blocks test the pad under the hero)
//            1-9 token tile, described by level.tokens[digit]:
//              { coin: 5 }                 money in thousand dong; collect coins worth exactly level.price
//              { emoji, en, good: true }   pick it up (counts like a collectible)
//              { emoji, en, good: false }  wrong thing: stepping on it is a mistake (crash 'wrong')
// Spelling levels (level.word): letters must be collected in word order; another letter is a mistake (crash 'letter').
//
// Program blocks:
//   { t: 'up' | 'right' | 'down' | 'left' }
//   { t: 'loop', n, body: [...] }       repeat body n times
//   { t: 'if', c: 'R' | 'U', body }     run body only when the hero stands on that pad
//   { t: 'call' }                       run the child's own block ⭐ (the `fn` program)
// Big Bud Isle ("turtle" levels, level.turtle): the hero faces a direction (level.face, default right).
//   { t: 'fwd' } one step the way it faces · { t: 'tl' } / { t: 'tr' } turn left / right on the spot
//   { t: 'until', body }                repeat body until the level is won (no count)
//   If conditions besides the pads: 'F' blocked ahead · 'Lo' open on the left · 'Ro' open on the right
// Variable Valley (zone 9): one number box 🎒 (level.bag = its start value, default 0).
//   { t: 'set', v } box = v · { t: 'add', v } box + v · { t: 'fwdn' } go forward as many steps as the box holds
//   tokens { door: n }            a gate that only opens when the box holds exactly n (else crash 'door')
//   tokens { emoji, bag: k }      picking it up adds k to the box (not a goal item)
// Coordinate Bridge (zone 10): { t: 'jump', x, y } jumps straight to square (x, y), over water and rocks.
//   The board shows column letters and row numbers (row 1 at the bottom); the face reads "🦘 C4".
// Shape Studio (zone 11, level.pen + paint): the hero holds a pen, down at the start. { t: 'pu' } lifts it, { t: 'pd' } puts it down.
//   Pen down: every cell walked on is drawn; walking onto a cell that is not part of the picture (not 'B') is a smudge (crash 'smudge').
//   Pen up: the hero walks anywhere free and draws nothing.
// Event Tower (zone 12): { t: 'on', c, body } at the top of the program is an event rule ("When …"), not a step.
//   The rest of the program runs as usual; the rule's body runs by itself when its event happens:
//   c 'F' once before a Forward that would hit a wall (still blocked after the rule: the Forward bumps) ·
//   c 'R' / 'U' right after the hero steps onto a red / blue pad · c 'B' right after the hero picks up a collectible.
//   Moves made inside a rule do not start other rules. If the hero comes back to the same place, facing the same way,
//   at the same point of the program with nothing new picked up, it would go round for ever: result 'loop'.

export const DIRS = {
  up: { dx: 0, dy: -1, icon: '↑', name: 'Lên' },
  right: { dx: 1, dy: 0, icon: '→', name: 'Phải' },
  down: { dx: 0, dy: 1, icon: '↓', name: 'Xuống' },
  left: { dx: -1, dy: 0, icon: '←', name: 'Trái' },
};

export const PADS = {
  R: { icon: '🟥', name: ['ô đỏ', 'red square'] }, U: { icon: '🟦', name: ['ô xanh', 'blue square'] },
  // sensors (Big Bud Isle): what the hero sees around it
  F: { icon: '🧱', name: ['phía trước bị chặn', 'blocked ahead'], sensor: true },
  Lo: { icon: '↰', name: ['bên trái có đường', 'path on the left'], sensor: true },
  Ro: { icon: '↱', name: ['bên phải có đường', 'path on the right'], sensor: true },
};
// Events of zone 12 ({ t: 'on', c })
export const EVENTS = {
  F: { icon: '🧱', name: ['chạm tường', 'hitting a wall'] },
  R: { icon: '🟥', name: ['tới ô đỏ', 'reaching a red square'] },
  U: { icon: '🟦', name: ['tới ô xanh', 'reaching a blue square'] },
  B: { icon: '✋', name: ['nhặt được đồ', 'picking something up'] },
};

// Turning blocks: forward and turns, relative to where the hero faces.
export const TURNS = {
  fwd: { icon: '⬆', name: ['Đi tới', 'Forward'] },
  tl: { icon: '↺', name: ['Rẽ trái', 'Turn left'] },
  tr: { icon: '↻', name: ['Rẽ phải', 'Turn right'] },
};
// Number box blocks (zone 9)
export const VARS = {
  set: { icon: '🎒=', name: ['Đặt số vào hộp', 'Put a number in the box'] },
  add: { icon: '🎒+', name: ['Thêm vào hộp', 'Add to the box'] },
  fwdn: { icon: '⬆🎒', name: ['Đi 🎒 bước', 'Forward 🎒 steps'] },
};
// Pen blocks (zone 11)
export const PENS = {
  pu: { icon: '✏️↑', name: ['Nhấc bút', 'Pen up'] },
  pd: { icon: '✏️↓', name: ['Hạ bút', 'Pen down'] },
};
const BAG_MAX = 99, FWDN_MAX = 20;
const ROUND = ['up', 'right', 'down', 'left'];
export const turnFrom = (face, by) => ROUND[(ROUND.indexOf(face) + by + 4) % 4];
const isMove = t => !!DIRS[t] || !!TURNS[t] || !!PENS[t];

const BLOCKING = { '#': 'rock', '~': 'water', 'T': 'tree' };
const isDigit = c => c >= '1' && c <= '9';
const isLetter = c => c >= 'a' && c <= 'z';

export function parseGrid(grid, tokens = {}) {
  const h = grid.length;
  const w = Math.max(...grid.map(r => r.length));
  let start = null;
  const batteries = [], letters = [], coins = [], picks = [], bads = [], doors = [], bagpicks = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = grid[y][x] || '.';
      if (c === 'S') start = { x, y };
      if (c === 'B') batteries.push({ x, y });
      if (isLetter(c)) letters.push({ x, y, ch: c });
      if (isDigit(c)) {
        const tk = tokens[c] || {};
        if (tk.coin) coins.push({ x, y, d: c, value: tk.coin });
        else if (tk.door) doors.push({ x, y, d: c, need: tk.door });
        else if (tk.bag) bagpicks.push({ x, y, d: c, value: tk.bag });
        else if (tk.good) picks.push({ x, y, d: c });
        else bads.push({ x, y, d: c });
      }
    }
  }
  if (!start) throw new Error('Map has no start S');
  const cell = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? null : (grid[y][x] || '.');
  return { w, h, start, batteries, letters, coins, picks, bads, doors, bagpicks, cell };
}

export const key = (x, y) => x + ',' + y;

export function countBlocks(program = []) {
  let n = 0;
  for (const b of program) {
    n += 1;
    if (b.body) n += countBlocks(b.body);
  }
  return n;
}

// Program as a flat list of single moves (simple programs only: arrows and loops). Kept for callers that need it.
export function flatten(program, prefix = '') {
  const out = [];
  program.forEach((b, i) => {
    const path = prefix + i;
    if (b.t === 'loop') {
      for (let r = 0; r < b.n; r++) for (const s of flatten(b.body, path + '.')) out.push({ ...s, loopPath: path, round: r + 1 });
    } else if (DIRS[b.t]) out.push({ cmd: b.t, path });
  });
  return out;
}

// Walk a program block by block. `here()` gives the cell under the hero right now (for If blocks).
// Yields { cmd, path, loopPath?, round?, ifPath?, callPath? }. Paths of the ⭐ block's body start with "f.".
function* walk(blocks, prefix, ctx, inFn = false) {
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], path = prefix + i;
    if (b.t === 'loop') {
      for (let r = 0; r < b.n; r++) {
        for (const s of walk(b.body, path + '.', ctx, inFn)) yield { ...s, loopPath: path, round: r + 1, loopN: b.n };
      }
    } else if (b.t === 'until') {
      // repeat until the level is won; stop when a whole round does nothing (no endless loop)
      for (let r = 1; r <= 400 && !ctx.done(); r++) {
        let any = false;
        for (const s of walk(b.body, path + '.', ctx, inFn)) { any = true; yield { ...s, loopPath: path, round: r, loopN: 0 }; if (ctx.done()) break; }
        if (!any) break;
      }
    } else if (b.t === 'if') {
      const ok = ctx.test(b.c);
      ctx.checks.push({ path, ok });
      if (ok) for (const s of walk(b.body, path + '.', ctx, inFn)) yield { ...s, ifPath: path };
    } else if (b.t === 'on') {
      continue; // an event rule runs by itself (simulate), not in order
    } else if (b.t === 'call') {
      if (inFn) continue; // ⭐ inside ⭐ is not allowed (no endless loops)
      for (const s of walk(ctx.fn || [], 'f.', ctx, true)) yield { ...s, callPath: path };
    } else if (b.t === 'set' || b.t === 'add') {
      yield { cmd: b.t, v: b.v, path };
    } else if (b.t === 'jump') {
      yield { cmd: 'jump', to: { x: b.x, y: b.y }, path };
    } else if (b.t === 'fwdn') {
      const n = Math.max(0, Math.min(FWDN_MAX, ctx.bag()));
      for (let k = 1; k <= n; k++) yield { cmd: 'fwd', path, rep: k, repN: n };
    } else if (isMove(b.t)) {
      yield { cmd: b.t, path };
    }
  }
}

const blockedAt = (map, x, y) => { const c = map.cell(x, y); return c === null || !!BLOCKING[c]; };

// What the level asks for, and how far the hero got. Used by simulate() and shortestPath().
function goalOf(level, map) {
  const word = level.word || '';
  const items = map.batteries.length + map.picks.length;
  const price = level.price || 0;
  return { word, items, price, targets: items + word.length + (price ? 1 : 0) };
}

// What happens when stepping onto (x, y). `st` = { got: Set, spelled, money }.
// Returns { block: crashType } or { collect: 'B' | 'pick' | 'coin' | letter | null, value? }.
function enter(level, map, goal, st, x, y) {
  const c = map.cell(x, y);
  if (c === null) return { block: 'edge' };
  if (BLOCKING[c]) return { block: BLOCKING[c] };
  const k = key(x, y);
  if (level.pen) {
    if (!st.pen) return { collect: null };                       // pen up: just walking
    if (c !== 'B' && !st.got.has(k)) return { block: 'smudge' };  // pen down off the picture
  }
  if (st.got.has(k)) return { collect: null };
  if (c === 'B') return { collect: 'B' };
  if (isLetter(c)) {
    if (goal.word && c === goal.word[st.spelled]) return { collect: c };
    return { block: 'letter' };
  }
  if (isDigit(c)) {
    const tk = (level.tokens || {})[c] || {};
    if (tk.coin) return st.money + tk.coin > goal.price ? { block: 'over' } : { collect: 'coin', value: tk.coin };
    if (tk.door) return st.bag === tk.door ? { collect: null } : { block: 'door', need: tk.door };
    if (tk.bag) return { collect: 'bag', value: tk.bag };
    if (tk.good) return { collect: 'pick' };
    return { block: 'wrong' };
  }
  return { collect: null };
}

// Run the whole program and return every step for the UI to animate.
// opts.fn = the child's ⭐ block. Steps carry `event`: move | collect | letter | coin | crash.
export function simulate(level, program, opts = {}) {
  const maxSteps = opts.maxSteps || 300;
  const map = parseGrid(level.grid, level.tokens);
  const goal = goalOf(level, map);
  let { x, y } = map.start;
  let face = level.face || 'right';
  const st = { got: new Set(), spelled: 0, money: 0, bag: level.bag || 0, pen: true };
  if (level.pen) st.got.add(key(x, y)); // the start cell is drawn
  let items = goal.items;
  const left = () => items + goal.word.length - st.spelled + (goal.price && st.money !== goal.price ? 1 : 0);
  const done = () => goal.targets > 0 && left() === 0; // 0 targets (predict levels): run every command
  const steps = [];
  const checks = [];
  const look = by => { const d = DIRS[turnFrom(face, by)]; return blockedAt(map, x + d.dx, y + d.dy); };
  const test = c => (c === 'F' ? look(0) : c === 'Lo' ? !look(-1) : c === 'Ro' ? !look(1) : map.cell(x, y) === c);
  const ctx = { here: () => map.cell(x, y), test, done, fn: opts.fn, checks, bag: () => st.bag };
  let result = 'incomplete', crash = null, n = 0;
  // Event rules (zone 12): run a rule's body; its moves start no other rule
  const rules = program.map((b, i) => ({ b, path: String(i) })).filter(r => r.b.t === 'on');
  const seen = new Set();
  let looped = false;
  const ruleOf = c => rules.find(r => r.b.c === c);
  function* fire(r) {
    checks.push({ path: r.path, ok: true });
    for (const s of walk(r.b.body, `${r.path}.`, ctx)) yield { ...s, ifPath: r.path };
  }
  function* withEvents(gen) {
    for (const c of gen) {
      if (c.cmd === 'fwd' && ruleOf('F') && look(0)) yield* fire(ruleOf('F'));
      if (!c.ifPath?.match(/^\d+$/) || program[+c.ifPath]?.t !== 'on') { // a main-program step: same state again = endless
        const k = `${c.path}|${c.loopN ? c.round : ''}|${x},${y},${face}|${st.got.size},${st.spelled},${st.money},${st.bag}`;
        if (seen.has(k)) { looped = true; return; }
        seen.add(k);
      }
      yield c;
      const last = steps[steps.length - 1];
      if (!last || last.event === 'crash' || done() || !['move', 'collect', 'letter', 'coin', 'bagpick'].includes(last.event)) continue;
      const here = map.cell(x, y);
      if ((here === 'R' || here === 'U') && ruleOf(here)) yield* fire(ruleOf(here));
      if (last.event === 'collect' && ruleOf('B')) yield* fire(ruleOf('B'));
    }
  }
  const stream = rules.length ? withEvents(walk(program, '', ctx)) : walk(program, '', ctx);
  for (const c of stream) {
    if (n++ >= maxSteps) break;
    if (c.cmd === 'set' || c.cmd === 'add') { // change the number box
      st.bag = Math.max(0, Math.min(BAG_MAX, c.cmd === 'set' ? c.v : st.bag + c.v));
      steps.push({ ...c, x, y, face, event: 'bag', bag: st.bag, remaining: left(), spelled: st.spelled, money: st.money });
      continue;
    }
    if (c.cmd === 'pu' || c.cmd === 'pd') { // lift or put down the pen
      st.pen = c.cmd === 'pd';
      steps.push({ ...c, x, y, face, event: 'pen', pen: st.pen, remaining: left(), spelled: st.spelled, money: st.money, bag: st.bag });
      continue;
    }
    if (c.cmd === 'tl' || c.cmd === 'tr') { // turn on the spot
      face = turnFrom(face, c.cmd === 'tl' ? -1 : 1);
      steps.push({ ...c, x, y, face, event: 'turn', remaining: left(), spelled: st.spelled, money: st.money, bag: st.bag });
      continue;
    }
    let d;
    if (c.cmd === 'jump') d = { dx: c.to.x - x, dy: c.to.y - y };
    else {
      d = DIRS[c.cmd === 'fwd' ? face : c.cmd];
      if (c.cmd !== 'fwd' && level.turtle) face = c.cmd;
    }
    const nx = x + d.dx, ny = y + d.dy;
    const r = enter(level, map, goal, st, nx, ny);
    if (r.block) {
      crash = r.block;
      steps.push({ ...c, x, y, face, dx: Math.sign(d.dx), dy: Math.sign(d.dy), event: 'crash', crash, toward: { x: nx, y: ny }, need: r.need ?? goal.word[st.spelled], money: st.money, bag: st.bag });
      result = 'crash';
      break;
    }
    x = nx; y = ny;
    let event = 'move';
    if (r.collect) {
      st.got.add(key(x, y));
      if (r.collect === 'B' || r.collect === 'pick') { items--; event = 'collect'; }
      else if (r.collect === 'coin') { st.money += r.value; event = 'coin'; }
      else if (r.collect === 'bag') { st.bag = Math.min(BAG_MAX, st.bag + r.value); event = 'bagpick'; }
      else { st.spelled++; event = 'letter'; }
    }
    steps.push({ ...c, x, y, face, dx: d.dx, dy: d.dy, event, pen: st.pen, remaining: left(), spelled: st.spelled, money: st.money, bag: st.bag });
    if (done()) { result = 'win'; break; }
  }
  if (looped && result === 'incomplete') result = 'loop'; // event rules that send the hero round for ever
  return {
    steps, result, crash, x, y, face, remaining: left(), money: st.money, bag: st.bag, checks,
    blocks: countBlocks(program) + countBlocks(opts.fn || []),
    total: goal.targets,
  };
}

// Shortest list of moves that wins (BFS over position + set of collected cells).
export function shortestPath(level) {
  const map = parseGrid(level.grid, level.tokens);
  const goal = goalOf(level, map);
  const targets = [...map.batteries, ...map.picks, ...map.letters.filter(l => goal.word.includes(l.ch)), ...map.coins];
  const idx = new Map(targets.map((b, i) => [key(b.x, b.y), i]));
  const stateOf = m => {
    const got = new Set(), st = { got, spelled: 0, money: 0 };
    let items = 0;
    targets.forEach((b, i) => {
      if (!(m & (1 << i))) return;
      got.add(key(b.x, b.y));
      const c = map.cell(b.x, b.y);
      if (c === 'B' || (isDigit(c) && !level.tokens[c].coin)) items++;
      else if (isDigit(c)) st.money += level.tokens[c].coin;
      else st.spelled++;
    });
    st.items = items;
    return st;
  };
  const won = st => st.items === goal.items && st.spelled === goal.word.length && st.money === goal.price;
  const startState = [map.start.x, map.start.y, 0];
  const seen = new Map([[startState.join(), null]]);
  const queue = [startState];
  const names = Object.keys(DIRS);
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y, m] = queue[qi];
    const st = stateOf(m);
    if (won(st) && goal.targets > 0) {
      const moves = [];
      let s = [x, y, m].join();
      while (seen.get(s)) { const p = seen.get(s); moves.unshift(p.move); s = p.prev; }
      return moves;
    }
    for (const n of names) {
      const nx = x + DIRS[n].dx, ny = y + DIRS[n].dy;
      const r = enter(level, map, goal, st, nx, ny);
      if (r.block) continue;
      const nm = r.collect && idx.has(key(nx, ny)) ? (m | (1 << idx.get(key(nx, ny)))) : m;
      const s = [nx, ny, nm].join();
      if (seen.has(s)) continue;
      seen.set(s, { prev: [x, y, m].join(), move: n });
      queue.push([nx, ny, nm]);
    }
  }
  return null;
}

// Reference solution: the level's own one if it has it, otherwise the shortest path.
export function referenceSolution(level) {
  if (level.solution) return level.solution;
  const p = shortestPath(level);
  return p ? p.map(t => ({ t })) : [];
}

export function parBlocks(level) {
  return countBlocks(referenceSolution(level)) + countBlocks(level.solutionFn || []);
}

export function starsFor(level, blocks) {
  const par = parBlocks(level);
  if (blocks <= par) return 3;
  if (blocks <= par + (level.loops ? 1 : 2)) return 2;
  return 1;
}

// ── Debugging levels: how far is the child's program from the buggy start? ──
// A program as a list of tokens: arrows, "L3(" … ")" for loops, "I R(" … ")" for If, "*" for ⭐.
export function tokens(program) {
  const out = [];
  for (const b of program) {
    if (b.t === 'loop') out.push(`L${b.n}(`, ...tokens(b.body), ')');
    else if (b.t === 'until') out.push('U(', ...tokens(b.body), ')');
    else if (b.t === 'if') out.push(`I${b.c}(`, ...tokens(b.body), ')');
    else if (b.t === 'on') out.push(`O${b.c}(`, ...tokens(b.body), ')');
    else if (b.t === 'call') out.push('*');
    else if (b.t === 'set' || b.t === 'add') out.push(`${b.t}${b.v}`);
    else if (b.t === 'jump') out.push(`J${b.x},${b.y}`);
    else out.push(b.t);
  }
  return out;
}

// Number of single changes (add, remove, change one block or one loop count) between two programs.
export function editDistance(a, b) {
  const x = tokens(a), y = tokens(b);
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

// Stars for a fixed bug: 3 when the child changed no more than needed.
export function fixStars(level, program, fn = []) {
  const used = fixCount(level, program, fn);
  if (used <= level.fixes) return 3;
  if (used <= level.fixes + 2) return 2;
  return 1;
}

// Changes made to a ready-made buggy program (main program, plus the ⭐ block when it was given too).
export function fixCount(level, program, fn = []) {
  return editDistance(level.bugged, program) + (level.buggedFn ? editDistance(level.buggedFn, fn) : 0);
}

// Fewest blocks a program needs for this list of moves using only arrows and loops
// (each part is one arrow, or a loop of a short pattern). Used to check that If / ⭐ levels really need them.
export function loopOnlyCost(moves) {
  const n = moves.length;
  const best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i] === Infinity) continue;
    best[i + 1] = Math.min(best[i + 1], best[i] + 1);
    for (let p = 1; 2 * p <= n - i; p++) {
      const pat = moves.slice(i, i + p);
      if (pat.length < p) break;
      let k = 1;
      while (i + (k + 1) * p <= n && moves.slice(i + k * p, i + (k + 1) * p).join() === pat.join()) k++;
      for (let r = 2; r <= Math.min(k, 9); r++) best[i + r * p] = Math.min(best[i + r * p], best[i] + 1 + p);
    }
  }
  return best[n];
}

// Short text of a program: "Repeat 3 × [ → ↓ ]". `labels` replaces arrows (e.g. +10 on the hundred board).
export function describe(program, word = 'Lặp', labels = null, words = {}) {
  return program.map(b => b.t === 'loop'
    ? `${word} ${b.n} × [ ${describe(b.body, word, labels, words)} ]`
    : b.t === 'until' ? `${words.until || 'Lặp tới đích'} [ ${describe(b.body, word, labels, words)} ]`
      : b.t === 'if' ? `${words.if || 'Nếu'} ${PADS[b.c].icon} [ ${describe(b.body, word, labels, words)} ]`
      : b.t === 'on' ? `${words.on || 'Khi'} ${EVENTS[b.c].icon} [ ${describe(b.body, word, labels, words)} ]`
        : b.t === 'call' ? '⭐'
          : b.t === 'jump' ? `🦘${'ABCDEFGH'[b.x]}${words.h ? words.h - b.y : b.y}`
          : b.t === 'set' ? `🎒=${b.v}` : b.t === 'add' ? `🎒+${b.v}` : b.t === 'fwdn' ? '⬆🎒'
          : TURNS[b.t] ? TURNS[b.t].icon : PENS[b.t] ? PENS[b.t].icon
            : (labels?.[b.t] || DIRS[b.t].icon)).join('  ');
}

// Where the hero ends up (used by "predict" levels).
export function endPoint(level, program, fn) {
  const sim = simulate({ ...level, word: '', price: 0, tokens: {}, grid: level.grid.map(r => r.replace(/[B1-9]/g, '.')) }, program, { fn });
  return { x: sim.x, y: sim.y, crash: sim.result === 'crash' };
}
