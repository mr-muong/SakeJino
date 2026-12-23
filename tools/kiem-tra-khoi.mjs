// Checks the turning cube (js/talent/cube.js) and every lesson of its course. Run: node tools/kiem-tra-khoi.mjs
import { newCube, copyCube, run, inverse, simplify, scramble, isSolved, GOALS, nameOf, parseMove, applyMove, petals, whiteEdges, whiteCorners, cubies } from '../js/talent/cube.js';
import { BELTS, CUBE_LEVELS } from '../js/talent/cube-levels.js';
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) bad++; console.log(`  ${c ? '✓' : '✗'} ${msg}`); };
const key = c => c.st.map(s => s.p.join() + s.n.join() + s.c).sort().join('|');

for (let N = 2; N <= 7; N++) {
  const c = newCube(N), count = {};
  c.st.forEach(s => { count[s.c] = (count[s.c] || 0) + 1; });
  const alg = scramble(N), mid = run(copyCube(c), alg);
  ok(c.st.length === 6 * N * N && Object.values(count).every(x => x === N * N) && isSolved(c), `${N}×${N}: đủ ô, mỗi màu ${N * N} ô`);
  ok(!isSolved(mid) && key(run(mid, inverse(alg))) === key(c), `${N}×${N}: xáo rồi xoay ngược lại thì về như cũ`);
  // every finger turn has a name that makes the same turn
  let same = true;
  for (let a = 0; a < 3; a++) for (let l = -(N - 1); l <= N - 1; l += 2) for (const q of [1, -1]) {
    const m = parseMove(nameOf(N, a, l, q), N); if (m.a !== a || m.lo !== l || m.hi !== l || m.q !== q) same = false;
  }
  ok(same, `${N}×${N}: xoay bằng tay đúng lớp, đúng chiều`);
}
// known facts of the real cube: how often a turn sequence must be repeated to come back
const order = alg => { const c = newCube(3), k = key(c); let i = 0; do { run(c, alg); i++; } while (key(c) !== k && i < 2000); return i; };
ok(order("R U R' U'") === 6 && order('R U') === 105 && order("R U'") === 63 && order('R2 U2') === 6, 'số lần lặp giống khối thật (6, 105, 63, 6)');
// R brings the front up; U brings the front to the left ('phải lên', 'trên trái')
const at = (c, nrm, p) => c.st.find(s => s.n.join() === nrm && s.p.join() === p).c;
ok(at(run(newCube(3), 'R'), '0,1,0', '2,2,0') === 'G' && at(run(newCube(3), 'U'), '-1,0,0', '-2,2,0') === 'G', 'R là phải lên, U là trên sang trái');
ok(simplify("R R' U2 F F F").join(' ') === "U U F'", 'gộp các lần xoay triệt tiêu nhau');

ok(new Set(CUBE_LEVELS.map(l => l.id)).size === CUBE_LEVELS.length, 'mã màn không trùng');
for (const l of CUBE_LEVELS) {
  if (l.kind === 'tap') { ok(cubies(newCube(3)).filter(x => x.length === { centre: 1, edge: 2, corner: 3 }[l.what]).length >= l.n, `${l.key}: đủ khối để chạm`); continue; }
  l.rounds.forEach((sol, i) => {
    if (l.kind === 'follow') { run(newCube(l.size), sol); ok(true, `${l.key} lượt ${i + 1}: xoay được`); return; }
    const end = run(newCube(l.size), l.from || ''), c = run(copyCube(end), inverse(sol)), goal = GOALS[l.goal];
    const first = goal(c), steps = simplify(sol); let early = 0;
    steps.forEach((m, k) => { applyMove(c, parseMove(m, l.size)); if (goal(c) && k < steps.length - 1) early = k + 1; });
    ok(!first && goal(c) && !early, `${l.key} lượt ${i + 1}: bắt đầu chưa xong, giải ${steps.length} lần xoay thì xong${first ? ' (ĐÃ XONG SẴN)' : ''}${early ? ` (xong sớm ở bước ${early})` : ''}`);
  });
}
// in the corner lessons the cross stays done, and the corner stands above its home before the spell
for (const k of ['3-2', '3-3', '3-4', '3-5']) { const l = CUBE_LEVELS.find(x => x.key === k); ok(l.rounds.every(sol => { const c = run(newCube(3), inverse(sol)); return whiteEdges(c) === 4 && whiteCorners(c) < 4; }), `${k}: dấu cộng còn nguyên lúc bắt đầu`); }
const flip = CUBE_LEVELS.find(x => x.key === '2-4');
ok(flip.rounds.every(sol => petals(run(newCube(3), [...flip.from.split(' '), ...inverse(sol)])) === 3), '2-4: chỉ một cánh bị lật');
ok(BELTS.every((b, i) => b.id === i + 1 && b.name.length === 2 && (b.soon || b.levels.length >= 5)), 'các cấp độ đủ tên và màn');
console.log(bad ? `\n${bad} / ${n} kiểm tra khối xoay bị lỗi.` : `\nTất cả ${n} kiểm tra khối xoay đều ổn.`);
process.exit(bad ? 1 : 0);
