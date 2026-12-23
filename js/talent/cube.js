// The turning cube, any size N×N×N (2 to 7): the model only, no screen (tools/kiem-tra-khoi.mjs checks it).
// A cube is a list of stickers { id: small cube, p: [x, y, z] of that small cube, n: face normal, c: colour }.
// x right, y up, z towards the child. Positions go -(N-1), …, N-1 in steps of 2. Held yellow on top, green in front.
export const COLORS = { Y: '#ffd500', W: '#ffffff', G: '#00a651', B: '#1457d9', O: '#ff7a00', R: '#d6182b', X: '#6b7280' };   // X = not painted yet
const FACES = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };   // axis, side
const START = { R: 'O', L: 'R', U: 'Y', D: 'W', F: 'G', B: 'B' };

export function newCube(N = 3) {
  const st = [], m = N - 1;
  for (let x = -m; x <= m; x += 2) for (let y = -m; y <= m; y += 2) for (let z = -m; z <= m; z += 2) {
    const p = [x, y, z];
    for (const f of Object.keys(FACES)) {
      const [a, s] = FACES[f];
      if (p[a] !== s * m) continue;
      const n = [0, 0, 0]; n[a] = s;
      st.push({ id: p.join(), p: p.slice(), n, c: START[f] });
    }
  }
  return { N, st };
}
export const copyCube = c => ({ N: c.N, st: c.st.map(s => ({ ...s, p: s.p.slice(), n: s.n.slice() })) });

// a quarter turn of a vector about axis a (right-hand rule when q = 1)
export function quarter(v, a, q) {
  const b = (a + 1) % 3, c = (a + 2) % 3, r = v.slice();
  for (let i = 0; i < ((q % 4) + 4) % 4; i++) { const t = r[b]; r[b] = -r[c]; r[c] = t; }
  return r.map(x => x || 0);   // no -0
}

// ───── moves ─────
// "R" clockwise as seen from that face, "R'" back, "R2" twice, "2R" only the second layer, "3Rw" / "Rw" the outer 3 / 2
// layers, "y" the whole cube like U. → { a: axis, lo, hi: layers, q: quarter turns }
const MOVE = /^(\d?)([RLUDFB])(w?)(['2]?)$/;
export function parseMove(name, N) {
  const m = N - 1, turn = x => (x === "'" ? -1 : x === '2' ? 2 : 1);
  const y = /^y(['2]?)$/.exec(name);
  if (y) return { a: 1, lo: -m, hi: m, q: -turn(y[1]) };
  const g = MOVE.exec(name); if (!g) throw new Error(`bad move ${name}`);
  const [a, s] = FACES[g[2]], depth = +g[1] || (g[3] ? 2 : 1);
  const inner = s * (m - 2 * (depth - 1)), outer = g[3] ? s * m : inner;
  return { a, lo: Math.min(inner, outer), hi: Math.max(inner, outer), q: -s * turn(g[4]) };
}
export function applyMove(c, mv) {
  for (const s of c.st) if (s.p[mv.a] >= mv.lo && s.p[mv.a] <= mv.hi) { s.p = quarter(s.p, mv.a, mv.q); s.n = quarter(s.n, mv.a, mv.q); }
  return c;
}
export const toMoves = alg => (Array.isArray(alg) ? alg : String(alg).trim().split(/\s+/).filter(Boolean));
export const run = (c, alg) => { for (const m of toMoves(alg)) applyMove(c, parseMove(m, c.N)); return c; };
const base = m => m.replace(/['2]$/, ''), power = m => (/'$/.test(m) ? 3 : /[^0-9]2$/.test(m) ? 2 : 1);
export const inverse = alg => toMoves(alg).slice().reverse().map(m => base(m) + ["'", '2', ''][power(m) - 1]);
// one quarter per entry, turns that cancel taken out: "R R' U2" → ["U", "U"]
export function simplify(alg) {
  const out = [];
  for (const m of toMoves(alg)) {
    const last = out[out.length - 1];
    if (last && last[0] === base(m)) { last[1] = (last[1] + power(m)) % 4; if (!last[1]) out.pop(); } else out.push([base(m), power(m)]);
  }
  return out.flatMap(([b, k]) => (k === 1 ? [b] : k === 2 ? [b, b] : [`${b}'`]));
}
// the name of one layer's quarter turn made with a finger
export function nameOf(N, a, layer, q) {
  const m = N - 1, side = layer > 0 || (layer === 0) ? 1 : -1;
  const f = Object.keys(FACES).find(k => FACES[k][0] === a && FACES[k][1] === side);
  const depth = (m - Math.abs(layer)) / 2 + 1;
  return `${depth > 1 ? depth : ''}${f}${q === -side ? '' : "'"}`;
}
export function scramble(N, n = N === 2 ? 9 : N * 7) {
  const out = []; let prev = -1;
  while (out.length < n) {
    const f = 'RLUDFB'[Math.floor(Math.random() * 6)], a = FACES[f][0];
    if (a === prev) continue;
    prev = a;
    const d = 1 + Math.floor(Math.random() * Math.floor(N / 2));
    out.push(`${d > 1 ? d : ''}${f}${['', "'", '2'][Math.floor(Math.random() * 3)]}`);
  }
  return out;
}

// The whole turns that bring yellow back on top and green to the front (odd sizes: their centres tell where that is)
export function homeTurns(c) {
  const mid = c.st.filter(s => s.p.filter(Boolean).length === 1), n = x => mid.find(s => s.c === x).n.join();
  if (c.N % 2 === 0) return [];
  const all = ['y', `${c.N}Rw`, `${c.N}Fw`].flatMap(m => [m, `${m}'`]), home = x => x.Y === '0,1,0' && x.G === '0,0,1';
  let ways = [{ path: [], Y: n('Y'), G: n('G') }];
  for (;;) {
    const hit = ways.find(home); if (hit) return hit.path;
    ways = ways.flatMap(w => all.map(m => { const mv = parseMove(m, c.N), go = v => quarter(v.split(',').map(Number), mv.a, mv.q).join(); return { path: [...w.path, m], Y: go(w.Y), G: go(w.G) }; }));
  }
}

// ───── what is already right ─────
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const isSolved = c => {
  const seen = {};
  return c.st.every(s => { const k = s.n.join(); if (!seen[k]) seen[k] = s.c; return seen[k] === s.c; });
};
// 3×3 only: a small cube with one sticker is a centre, two an edge, three a corner
export function cubies(c) {
  const by = {};
  for (const s of c.st) (by[s.id] || (by[s.id] = [])).push(s);
  return Object.values(by);
}
export const kindOf = list => ['', 'centre', 'edge', 'corner'][list.length];
const centres = c => cubies(c).filter(l => l.length === 1).map(l => l[0]);
// the flower: white edge stickers around the yellow centre
export function petals(c) {
  const y = centres(c).find(s => s.c === 'Y').n;
  return cubies(c).filter(l => l.length === 2 && l.some(s => s.c === 'W' && same(s.n, y))).length;
}
const right = (l, cs) => l.every(s => cs.find(x => same(x.n, s.n)).c === s.c);
export const whiteEdges = c => { const cs = centres(c); return cubies(c).filter(l => l.length === 2 && l.some(s => s.c === 'W') && right(l, cs)).length; };
export const whiteCorners = c => { const cs = centres(c); return cubies(c).filter(l => l.length === 3 && l.some(s => s.c === 'W') && right(l, cs)).length; };
export const GOALS = {
  solved: isSolved,
  flower: c => petals(c) === 4,
  cross: c => whiteEdges(c) === 4,
  white: c => whiteEdges(c) === 4 && whiteCorners(c) === 4,
};
