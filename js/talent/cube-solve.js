// Solves any 3×3 the way the course teaches it (flower, cross, white face, middle layer, yellow cross, yellow face,
// yellow corners, yellow edges), so the steps shown to a child are the ones they learn. Held yellow on top.
// solve(cube) → { steps: [{ stage, why, moves }] } or { error: 'flip' | 'twist' | 'swap' } for a cube that cannot exist.
import { newCube, copyCube, run, inverse, simplify, isSolved, cubies, COLORS } from './cube.js';

export const SPELL = "R U R' U'", TO_RIGHT = "U R U' R' U' F' U F", TO_LEFT = "U' L' U L U F U' F'",
  CROSS = "F R U R' U' F'", FISH = "R U R' U R U2 R'", CORNERS = "R' F R' B2 R F' R' B2 R2", EDGES = "R U' R U R U R U' R' U' R2";
export const STAGES = ['flower', 'cross', 'white', 'middle', 'ycross', 'yface', 'ycorners', 'yedges'];

const key = n => n.join();
// what is right now, all relative to the centres
export function look(c) {
  const list = cubies(c), mid = {};
  list.forEach(l => { if (l.length === 1) mid[key(l[0].n)] = l[0].c; });
  const has = (l, x) => l.some(s => s.c === x), ok = l => l.every(s => mid[key(s.n)] === s.c), top = l => l.some(s => s.c === 'Y' && s.n[1] === 1);
  const e = list.filter(l => l.length === 2), k = list.filter(l => l.length === 3), n = (a, f) => a.filter(f).length;
  const yk = k.filter(l => has(l, 'Y'));
  return {
    held: mid['0,1,0'] === 'Y',
    petals: n(e, l => l.some(s => s.c === 'W' && s.n[1] === 1)),
    wEdges: n(e, l => has(l, 'W') && ok(l)), wCorners: n(k, l => has(l, 'W') && ok(l)),
    middle: n(e, l => !has(l, 'W') && !has(l, 'Y') && ok(l)),
    yEdgesUp: n(e, l => has(l, 'Y') && top(l)), yCornersUp: n(yk, top), yCornersHome: n(yk, ok), yEdgesHome: n(e, l => has(l, 'Y') && ok(l)),
  };
}
const white = s => s.wEdges === 4 && s.wCorners === 4, two = s => white(s) && s.middle === 4, ycross = s => two(s) && s.yEdgesUp === 4;
export const STAGE_GOALS = {
  two: c => two(look(c)), ycross: c => ycross(look(c)),
  yface: c => { const s = look(c); return ycross(s) && s.yCornersUp === 4; },
  ycorners: c => { const s = look(c); return ycross(s) && s.yCornersHome === 4; },
};

const T = ['', 'U', "U'", 'U2'], Y = ['', 'y', "y'", 'y2'];
const join = (...a) => a.filter(Boolean).join(' ');
const size = a => a.split(' ').reduce((n, m) => n + (m ? (/2$/.test(m) ? 2 : 1) : 0), 0);
const after = (c, a) => run(copyCube(c), a);

// the shortest way of a few face turns to one more white edge that is a petal or already home (depth first, deeper and deeper)
function morePetals(c) {
  const done = s => s.petals + s.wEdges, now = done(look(c)), FACES = ['U', 'D', 'L', 'R', 'F', 'B'];
  // only the white edges matter: follow them alone, it is much faster
  const small = { N: 3, st: cubies(c).filter(l => l.length === 1 || (l.length === 2 && l.some(s => s.c === 'W'))).flat() };
  let found = null;
  const dig = (cube, path, left, last) => {
    if (found) return;
    if (!left) { if (done(look(cube)) > now) found = path; return; }
    for (const f of FACES) if (f !== last) for (const t of ['', "'", '2']) { dig(after(cube, f + t), path.concat(f + t), left - 1, f); if (found) return; }
  };
  for (let d = 1; d <= 5 && !found; d++) dig(small, [], d, '');
  return found.join(' ');
}
// the shortest of these ways that reaches the goal
function best(c, ways, goal) {
  let win = null;
  for (const w of ways) if ((!win || size(w) < size(win)) && goal(after(c, w))) win = w;
  return win;
}
// (before, spell) up to n times: fewest spells first
function repeat(c, before, spell, n, goal) {
  let ways = [''];
  if (goal(c)) return '';
  for (let i = 0; i < n; i++) {
    ways = ways.flatMap(w => before.map(b => join(w, b, spell)));
    const w = best(c, ways, goal); if (w !== null) return w;
  }
  return null;
}

export function solve(cube) {
  const c = copyCube(cube), steps = [];
  const go = (stage, why, alg) => { const moves = simplify(alg); if (moves.length) { run(c, moves); steps.push({ stage, why, moves }); } };
  if (!look(c).held) return { error: 'held' };
  for (let s = look(c); s.petals + s.wEdges < 4; s = look(c)) go('flower', 'petal', morePetals(c));
  for (let s = look(c); s.wEdges < 4; s = look(c)) {
    const n = s.wEdges;
    go('cross', 'down', best(c, T.flatMap(u => ['F2', 'R2', 'B2', 'L2'].map(f => join(u, f))), x => { const z = look(x); return z.wEdges > n && z.wEdges + z.petals === 4; }));
  }
  const spells = [1, 2, 3, 4, 5].map(k => Array(k).fill(SPELL).join(' ').replace(/ U'$/, ''));
  for (let s = look(c); s.wCorners < 4; s = look(c)) {
    const n = s.wCorners, w = best(c, Y.flatMap(y => T.flatMap(u => spells.map(k => join(y, u, k)))), x => { const z = look(x); return z.wEdges === 4 && z.wCorners > n; });
    if (w !== null) { go('white', 'corner', w); continue; }
    // every white corner left is stuck in the bottom layer: lift one out
    const lost = Y.find(y => { const x = after(c, y), l = cubies(x).find(q => q.length === 3 && key(q[0].p) === '2,-2,2'); return l.some(q => q.c === 'W') && look(after(x, spells[0])).wCorners === n; });
    go('white', 'lift', join(lost, spells[0]));
  }
  for (let s = look(c); s.middle < 4; s = look(c)) {
    const n = s.middle, good = x => { const z = look(x); return white(z) && z.middle > n; };
    const w = best(c, Y.flatMap(y => T.flatMap(u => [TO_RIGHT, TO_LEFT].map(k => join(y, u, k)))), good);
    if (w !== null) { go('middle', w.endsWith(TO_RIGHT) ? 'right' : 'left', w); continue; }
    const lost = Y.find(y => { const x = after(c, y), l = cubies(x).find(q => q.length === 2 && key(q[0].p) === '2,0,2'); return !l.some(q => q.c === 'Y') && look(after(x, TO_RIGHT)).middle === n; });
    go('middle', 'lift', join(lost, TO_RIGHT));
  }
  let w = repeat(c, T, CROSS, 3, STAGE_GOALS.ycross); if (w === null) return { error: 'flip' }; go('ycross', 'ycross', w);
  w = repeat(c, T, FISH, 3, STAGE_GOALS.yface); if (w === null) return { error: 'twist' }; go('yface', 'yface', w);
  const lined = x => T.some(u => STAGE_GOALS.ycorners(after(x, u)));
  w = repeat(c, T, CORNERS, 2, lined); if (w === null) return { error: 'swap' };
  go('ycorners', 'ycorners', join(w, T.find(u => STAGE_GOALS.ycorners(after(c, join(w, u))))));
  w = repeat(c, Y, EDGES, 2, isSolved); if (w === null) return { error: 'swap' }; go('yedges', 'yedges', w);
  return { steps };
}

// Hints one at a time: keep to the plan { at: turns made before it, moves } while the child follows it (in the middle of a
// spell the cube looks broken, so solving again there would change its mind for ever). A few other turns are turned back;
// after more than that the child does something of their own: null = make a new plan.
export const newPlan = (c, at) => ({ at, moves: simplify(solve(c).steps.flatMap(s => s.moves)) });
export function planLeft(plan, played) {
  if (played.length < plan.at) return null;
  const done = simplify(played.slice(plan.at)); let k = 0;   // a wrong turn that was turned back is gone
  while (k < done.length && done[k] === plan.moves[k]) k++;
  if (done.length - k > 3) return null;
  return simplify([...inverse(done.slice(k)), ...plan.moves.slice(k)]);
}

// ───── a real cube, typed in face by face ─────
// Each face is seen straight on: F, R, B, L with yellow on top; U tipped towards the child, D tipped away (green next to both)
export const SIDES = ['F', 'R', 'B', 'L', 'U', 'D'];
const PLACE = {
  F: (r, k) => [[k, -r, 1], [0, 0, 1]], R: (r, k) => [[1, -r, -k], [1, 0, 0]], B: (r, k) => [[-k, -r, -1], [0, 0, -1]],
  L: (r, k) => [[-1, -r, k], [-1, 0, 0]], U: (r, k) => [[k, 1, r], [0, 1, 0]], D: (r, k) => [[k, -1, -r], [0, -1, 0]],
};
export const CENTRE = { F: 'G', R: 'O', B: 'B', L: 'R', U: 'Y', D: 'W' };
const spot = (f, i) => { const [p, n] = PLACE[f](Math.floor(i / 3) - 1, i % 3 - 1); return `${p.map(x => x * 2 || 0)}|${n}`; };
// faces: { F: 'GGG…' (9 letters, X = not known yet), … } ↔ cube
export function fromFaces(faces) {
  const c = newCube(3), at = {};
  c.st.forEach(s => { at[`${s.p}|${s.n}`] = s; });
  SIDES.forEach(f => { for (let i = 0; i < 9; i++) at[spot(f, i)].c = faces[f][i]; });
  return c;
}
export function toFaces(c) {
  const at = {}, out = {};
  c.st.forEach(s => { at[`${s.p}|${s.n}`] = s.c; });
  SIDES.forEach(f => { out[f] = Array.from({ length: 9 }, (_, i) => at[spot(f, i)]).join(''); });
  return out;
}
// small cubes that do not exist or are there twice → the stickers to look at again: [{ side, i }]
export function wrongPieces(faces) {
  const norm = l => {   // colours read clockwise around a corner, starting at the smallest: a mirrored corner is another one
    const s = l.slice();
    if (s.length === 3) {
      const [a, b, d] = s.map(x => x.n), det = a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
      if (det < 0) s.reverse();
      while (s[0].c !== s.map(x => x.c).sort()[0]) s.push(s.shift());
      return s.map(x => x.c).join('');
    }
    return s.map(x => x.c).sort().join('');
  };
  const real = new Set(cubies(newCube(3)).map(norm)), seen = {};
  cubies(fromFaces(faces)).forEach(l => { const k = norm(l); (seen[k] || (seen[k] = [])).push(l); });
  const bad = new Set();
  Object.keys(seen).forEach(k => { if (!real.has(k) || seen[k].length > 1) seen[k].flat().forEach(s => bad.add(`${s.p}|${s.n}`)); });
  return SIDES.flatMap(side => Array.from({ length: 9 }, (_, i) => ({ side, i }))).filter(x => bad.has(spot(x.side, x.i)));
}
export const PAINTS = Object.keys(COLORS).filter(k => k !== 'X');
