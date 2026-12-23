// Checks the turning cube (js/talent/cube.js) and every lesson of its course. Run: node tools/kiem-tra-khoi.mjs
import { newCube, copyCube, run, inverse, simplify, scramble, isSolved, GOALS, nameOf, parseMove, applyMove, petals, whiteEdges, whiteCorners, cubies, homeTurns } from '../js/talent/cube.js';
import { BELTS, CUBE_LEVELS } from '../js/talent/cube-levels.js';
import { solve, newPlan, planLeft, look, STAGE_GOALS, fromFaces, toFaces, wrongPieces } from '../js/talent/cube-solve.js';
const REACH = { ...GOALS, ...STAGE_GOALS };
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
  if (l.kind === 'tap') {
    const there = cubies(run(newCube(3), inverse(l.set || ''))).filter(x => x.length === { centre: 1, edge: 2, corner: 3 }[l.what] && !(l.without && x.some(s => s.c === l.without)) && !(l.top && x[0].p[1] !== 2)).length;
    ok(l.set ? there === l.n : there >= l.n, `${l.key}: đủ khối để chạm (${there})`); continue;
  }
  if (l.mixed || l.kind === 'race') continue;
  l.rounds.forEach((sol, i) => {
    if (l.kind === 'follow') { run(newCube(l.size), sol); ok(true, `${l.key} lượt ${i + 1}: xoay được`); return; }
    const end = run(newCube(l.size), l.from || ''), c = run(copyCube(end), inverse(sol)), goal = REACH[l.goal];
    const first = goal(c), steps = simplify(sol); let early = 0;
    steps.forEach((m, k) => { applyMove(c, parseMove(m, l.size)); if (goal(c) && k < steps.length - 1) early = k + 1; });
    ok(!first && goal(c) && !early, `${l.key} lượt ${i + 1}: bắt đầu chưa xong, giải ${steps.length} lần xoay thì xong${first ? ' (ĐÃ XONG SẴN)' : ''}${early ? ` (xong sớm ở bước ${early})` : ''}`);
  });
}
// in the corner lessons the cross stays done, and the corner stands above its home before the spell
for (const k of ['3-2', '3-3', '3-4', '3-5']) { const l = CUBE_LEVELS.find(x => x.key === k); ok(l.rounds.every(sol => { const c = run(newCube(3), inverse(sol)); return whiteEdges(c) === 4 && whiteCorners(c) < 4; }), `${k}: dấu cộng còn nguyên lúc bắt đầu`); }
for (const l of CUBE_LEVELS.filter(x => x.focus === 'two' && x.belt === 4)) ok(l.rounds.every(sol => { const s = look(run(newCube(3), inverse(sol))); return s.wEdges === 4 && s.wCorners === 4 && s.middle < 4; }), `${l.key}: mặt trắng còn nguyên lúc bắt đầu`);
// every spell of a middle layer lesson brings one more edge home, never a yellow one down (4-7 lifts one out first)
for (const k of ['4-3', '4-5', '4-6', '4-8']) {
  const l = CUBE_LEVELS.find(x => x.key === k);
  ok(l.rounds.every(sol => {
    const n = (sol.match(/F/g) || []).length / 2, c = run(newCube(3), inverse(sol)), m = [look(c).middle];
    sol.split(/(?<=U' F' U F|U F U' F')\s*/).filter(Boolean).forEach(part => { run(c, part); m.push(look(c).middle); });
    return m[0] === 4 - n && m.length === n + 1 && m.every((x, i) => x === m[0] + i);
  }), `${k}: mỗi bài xoay đưa thêm đúng một cạnh về nhà`);
}
ok(look(run(newCube(3), inverse(CUBE_LEVELS.find(x => x.key === '4-8').rounds[0]))).middle === 0, '4-8: cả bốn cạnh đều chưa về');
for (const l of CUBE_LEVELS.filter(x => x.belt === 5 && !x.mixed)) ok(l.rounds.every(sol => STAGE_GOALS.two(run(newCube(3), inverse(sol)))), `${l.key}: hai tầng dưới còn nguyên lúc bắt đầu`);
// belt 6: only the pairs are missing; the short cross starts from the corner shape at the back left (or needs one top turn)
for (const l of CUBE_LEVELS.filter(x => x.belt === 6 && x.goal === 'two')) ok(l.rounds.every(sol => { const s = look(run(newCube(3), inverse(sol))), k = l.key === '6-5' ? 2 : 1; return s.wEdges === 4 && s.wCorners === 4 - k && s.middle === 4 - k; }), `${l.key}: chỉ thiếu đúng đôi bạn cần đưa vào`);
ok(CUBE_LEVELS.find(x => x.key === '6-6').rounds.every(sol => { const s = look(run(newCube(3), inverse(sol))); return s.middle === 4 && s.yEdgesUp === 2; }) && toFaces(run(newCube(3), inverse(CUBE_LEVELS.find(x => x.key === '6-6').rounds[0]))).U.replace(/[^Y]/g, '.')[1] === 'Y', '6-6: góc vuông vàng ở phía sau bên trái');
// back in place: from any way of holding the cube, middle layers turned too, yellow comes on top and green in front
for (const N of [3, 5, 7]) {
  let good = true, most = 0;
  for (let i = 0; i < 60; i++) {
    const c = run(newCube(N), scramble(N)), k = (N + 1) / 2;
    for (let j = 0; j < 6; j++) run(c, [['y', `${N}Rw`, `${N}Fw`, `${k}R`, `${k}U`, `${k}F`][Math.floor(Math.random() * 6)]]);
    const w = homeTurns(c), was = isSolved(c); run(c, w); most = Math.max(most, w.length);
    const mid = f => c.st.find(s => s.n.join() === f && s.p.filter(Boolean).length === 1).c;
    if (mid('0,1,0') !== 'Y' || mid('0,0,1') !== 'G' || was !== isSolved(c)) good = false;
  }
  ok(good && most <= 4, `${N}×${N}: Về chỗ cũ đưa vàng lên trên, xanh lá ra trước (nhiều nhất ${most} lần quay)`);
}
ok(homeTurns(newCube(3)).length === 0 && homeTurns(newCube(4)).length === 0, 'khối đang đúng hướng thì không quay gì');
// the pictures the lessons talk about
const up = sol => { const f = toFaces(run(newCube(3), inverse(sol))); return { e: [1, 3, 5, 7].filter(i => f.U[i] === 'Y').join(''), k: [0, 2, 6, 8].filter(i => f.U[i] === 'Y').join(''), f }; };
const of = k => CUBE_LEVELS.find(x => x.key === k).rounds.map(up);
ok(of('5-2')[0].e === '35' && of('5-3')[0].e === '13' && of('5-4')[0].e === '', '5-2 đường ngang, 5-3 góc vuông sau bên trái, 5-4 chấm');
ok(of('5-6')[0].k === '6' && of('5-7')[0].k === '6' && of('5-7')[1].k === '' && of('5-7')[1].f.L[2] === 'Y', '5-6, 5-7: đầu cá trước bên trái; chưa có cá thì ô vàng ở mặt trái sát phía trước');
ok(of('5-8')[0].f.B[0] === of('5-8')[0].f.B[2] && of('5-10')[0].f.B === 'BBBBBBBBB', '5-8 đèn pha ở phía sau, 5-10 mặt xong ở phía sau');
{ const c = run(newCube(3), inverse(CUBE_LEVELS.find(x => x.key === '4-7').rounds[0])), l = cubies(c).find(x => x.length === 2 && x[0].p.join() === '2,0,2'); ok(look(c).middle === 3 && l.map(s => s.c).sort().join('') === 'GO', '4-7: đúng chỗ nhưng ngược màu'); }

// the solver: any mixed cube, with the stages in order; and cubes that cannot exist
{
  let done = 0, most = 0; const N = 200;
  for (let i = 0; i < N; i++) {
    const c = run(newCube(3), scramble(3, 25)), s = solve(fromFaces(toFaces(c)));
    if (!s.steps || wrongPieces(toFaces(c)).length) continue;
    const m = s.steps.flatMap(x => x.moves); run(c, m); most = Math.max(most, m.length); if (isSolved(c)) done++;
  }
  ok(done === N, `bộ giải: ${done}/${N} khối xáo ngẫu nhiên giải xong (nhiều nhất ${most} lần xoay)`);
  // hints one turn at a time (lesson 5-13), with a wrong turn now and then: always comes to an end
  let hinted = 0;
  for (let i = 0; i < 30; i++) {
    const c = run(newCube(3), scramble(3, 25)), played = []; let plan = null, k = 0;
    while (!isSolved(c) && k++ < 600) {
      let way = plan && planLeft(plan, played);
      if (!way || !way.length) { plan = newPlan(c, played.length); way = plan.moves; }
      const m = k % 40 === 0 ? 'L' : way[0]; played.push(m); run(c, [m]);
    }
    if (isSolved(c)) hinted++;
  }
  // after a wrong turn and its way back, the hint goes on with the plan and never takes the good turn back
  let steady = 0;
  for (let i = 0; i < 30; i++) {
    const c = run(newCube(3), scramble(3, 25)), plan = newPlan(c, 0), at = 5 + i, wrong = plan.moves[at].startsWith('L') ? 'R' : 'L', played = plan.moves.slice(0, at).concat(wrong);
    const backTo = planLeft(plan, played); played.push(backTo[0]);
    const good = planLeft(plan, played)[0]; played.push(good);
    if (backTo[0] === `${wrong}'` && good === plan.moves[at] && planLeft(plan, played)[0] === plan.moves[at + 1]) steady++;
  }
  ok(steady === 30, `gợi ý sau khi xoay nhầm: ${steady}/30 lần đi tiếp đúng kế hoạch`);
  ok(hinted === 30, `gợi ý từng lần xoay: ${hinted}/30 khối giải xong, kể cả khi bé xoay nhầm`);
  const start = run(newCube(3), scramble(3, 25)), swapTwo = (f, a, b) => { const g = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, [...v]])); const x = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = x; return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.join('')])); };
  const f = toFaces(start), flipped = swapTwo(f, ['U', 7], ['F', 1]);
  ok(!wrongPieces(flipped).length && solve(fromFaces(flipped)).error === 'flip', 'một cạnh bị lật: báo không giải được');
  const twisted = swapTwo(swapTwo(f, ['U', 8], ['F', 2]), ['F', 2], ['R', 0]);
  ok(!wrongPieces(twisted).length && solve(fromFaces(twisted)).error === 'twist', 'một góc bị vặn: báo không giải được');
  const two = swapTwo(swapTwo(f, ['U', 7], ['U', 5]), ['F', 1], ['R', 1]);
  ok(!wrongPieces(two).length && solve(fromFaces(two)).error === 'swap', 'hai cạnh đổi chỗ: báo không giải được');
  ok(wrongPieces(swapTwo(f, ['U', 8], ['F', 2])).length === 3, 'góc tô nhầm (soi gương): chỉ đúng 3 ô phải xem lại');
}
const flip = CUBE_LEVELS.find(x => x.key === '2-4');
ok(flip.rounds.every(sol => petals(run(newCube(3), [...flip.from.split(' '), ...inverse(sol)])) === 3), '2-4: chỉ một cánh bị lật');
ok(BELTS.every((b, i) => b.id === i + 1 && b.name.length === 2 && (b.soon || b.levels.length >= 5)), 'các cấp độ đủ tên và màn');
console.log(bad ? `\n${bad} / ${n} kiểm tra khối xoay bị lỗi.` : `\nTất cả ${n} kiểm tra khối xoay đều ổn.`);
process.exit(bad ? 1 : 0);
