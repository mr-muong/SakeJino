// Kiểm tra mọi màn chơi: giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc dùng Lặp.
// Chạy: node tools/kiem-tra-man.mjs
import { LEVELS, ZONES } from '../js/levels.js';
import { parseGrid, simulate, shortestPath, countBlocks, describe, referenceSolution, endPoint, editDistance, loopOnlyCost, fixCount } from '../js/engine.js';
import { materialize } from '../js/gen.js';
import { MINI_KINDS, CHECKS } from '../js/games/index.js';
import { CHARACTERS } from '../js/characters.js';
import { allLessons, reviewPart, partOf, allTopics, reviewLessons } from '../js/school/index.js';
import { autoPoints } from '../js/school/exam.js';
import { solvePoints, clauses } from '../js/school/solve.js';
import { makeTest, topicTestable } from '../js/school/exam-gen.js';
import { readFileSync, existsSync } from 'node:fs';
import { GRADES } from '../js/school/index.js';


let fail = 0;
const bad = (id, msg) => { fail++; console.log(`  ✗ ${id}: ${msg}`); return null; };

// Check one concrete level. Returns a one-line summary, or null after reporting a problem.
const usedKinds = (prog, acc = new Set()) => { for (const b of prog || []) { acc.add(b.t.startsWith('if') ? 'if' + (b.c || '') : b.t === 'on' ? 'on' + b.c : b.t); if (b.body) usedKinds(b.body, acc); } return acc; };
function checkMini(lv, id) {
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  const check = CHECKS[lv.kind];   // each game checks its own puzzle (js/games/<kind>.js)
  if (check) return check(lv, id, bad);
  return bad(id, 'loại trò chơi lạ ' + lv.kind);
}

// Big Bud Isle: fewest Forward / Turn blocks (no loops) that win a turtle level, by search over (x, y, facing, items taken).
const ROUND = ['up', 'right', 'down', 'left'], STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
function turtleShortest(lv) {
  const map = parseGrid(lv.grid, lv.tokens);
  const items = map.batteries.map(b => `${b.x},${b.y}`);
  const all = (1 << items.length) - 1;
  const free = (x, y) => { const c = map.cell(x, y); return c !== null && !'#~T'.includes(c); };
  const start = [map.start.x, map.start.y, ROUND.indexOf(lv.face || 'right'), 0];
  const seen = new Set([start.join()]);
  let q = [start];
  for (let d = 0; q.length && d < 80; d++) {
    const next = [];
    for (const [x, y, f, m] of q) {
      if (m === all) return d;
      for (const mv of ['fwd', 'tl', 'tr']) {
        let nx = x, ny = y, nf = f, nm = m;
        if (mv === 'fwd') { nx += STEP[ROUND[f]][0]; ny += STEP[ROUND[f]][1]; if (!free(nx, ny)) continue; const i = items.indexOf(`${nx},${ny}`); if (i >= 0) nm |= 1 << i; }
        else nf = (f + (mv === 'tl' ? 3 : 1)) % 4;
        const k = [nx, ny, nf, nm].join();
        if (!seen.has(k)) { seen.add(k); next.push([nx, ny, nf, nm]); }
      }
    }
    q = next;
  }
  return null;
}
// Shape Studio (zone 11): fewest single blocks (Forward / Turn / Pen up / Pen down, no loops) that draw the whole picture
// without a smudge. lift = false: the pen may never be lifted. Returns the list of moves, or null.
function penShortest(lv, lift = true) {
  const map = parseGrid(lv.grid, lv.tokens);
  const items = map.batteries.map(b => `${b.x},${b.y}`);
  const all = (1 << items.length) - 1;
  const free = (x, y) => { const c = map.cell(x, y); return c !== null && !'#~T'.includes(c); };
  const start = [map.start.x, map.start.y, ROUND.indexOf(lv.face || 'right'), 0, 1];
  const seen = new Map([[start.join(), null]]);
  const moves = lift ? ['fwd', 'tl', 'tr', 'pu', 'pd'] : ['fwd', 'tl', 'tr'];
  const q = [start];
  for (let qi = 0; qi < q.length; qi++) {
    const [x, y, f, m, p] = q[qi];
    if (m === all) {
      const out = []; let s = [x, y, f, m, p].join();
      while (seen.get(s)) { const e = seen.get(s); out.unshift(e.mv); s = e.prev; }
      return out;
    }
    for (const mv of moves) {
      let nx = x, ny = y, nf = f, nm = m, np = p;
      if (mv === 'fwd') {
        nx += STEP[ROUND[f]][0]; ny += STEP[ROUND[f]][1];
        if (!free(nx, ny)) continue;
        const i = items.indexOf(`${nx},${ny}`);
        if (p) { if (i < 0 && !(nx === map.start.x && ny === map.start.y)) continue; if (i >= 0) nm |= 1 << i; }
      } else if (mv === 'pu' || mv === 'pd') { np = mv === 'pd' ? 1 : 0; if (np === p) continue; }
      else nf = (f + (mv === 'tl' ? 3 : 1)) % 4;
      const k = [nx, ny, nf, nm, np].join();
      if (!seen.has(k)) { seen.set(k, { prev: [x, y, f, m, p].join(), mv }); q.push([nx, ny, nf, nm, np]); }
    }
  }
  return null;
}
function checkPen(lv, id, palette) {
  const ref = lv.solution, fn = lv.solutionFn;
  const run = simulate(lv, ref, { fn });
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result} ${run.crash || ''}, còn ${run.remaining})`);
  for (const k of usedKinds([...ref, ...(fn || [])])) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  if (run.blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${run.blocks} khối > giới hạn ${lv.maxBlocks}`);
  const sp = penShortest(lv, palette.includes('pu'));
  if (!sp) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (lv.needLift && penShortest(lv, false)) return bad(id, 'không cần nhấc bút mà vẫn vẽ được');
  if (!lv.needLift && sp.some(m => m === 'pu')) return bad(id, 'màn này lại cần nhấc bút');
  if ((lv.loops || lv.fnLevel) && sp.length <= lv.maxBlocks) return bad(id, `không cần Lặp: từng khối một chỉ mất ${sp.length} ≤ ${lv.maxBlocks}`);
  // ⭐ levels: the model answer's moves cannot be written with Repeat alone within the limit
  const loopOnly = loopOnlyCost(run.steps.map(s => s.cmd));
  if (lv.fnLevel && loopOnly <= lv.maxBlocks) return bad(id, `không cần ⭐: chỉ Lặp mất ${loopOnly} khối`);
  const map = parseGrid(lv.grid, lv.tokens);
  return `${map.w}×${map.h} bút vẽ  3 sao = ${run.blocks} khối  ${describe(ref, 'Lặp')}${fn ? '   ⭐ = ' + describe(fn, 'Lặp') : ''}  từng khối: ${sp.length}${lv.needLift ? ', phải nhấc bút' : ''}${lv.fnLevel ? `, chỉ Lặp: ${loopOnly}` : ''}`;
}
function checkTurtle(lv, id, palette) {
  if (palette.includes('jump')) return checkJump(lv, id, palette);
  if (lv.pen) return checkPen(lv, id, palette);
  const ref = referenceSolution(lv);
  const run = simulate(lv, ref);
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result} ${run.crash || ''}, còn ${run.remaining})`);
  for (const k of usedKinds(ref)) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  if (lv.maxBlocks && run.blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${run.blocks} khối > giới hạn ${lv.maxBlocks}`);
  // big pictures (> 18 cells) are too many for the exact search: count the moves of the model answer instead
  const sp = parseGrid(lv.grid, lv.tokens).batteries.length > 18 ? run.steps.length : turtleShortest(lv);
  if (sp == null) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (lv.loops && sp <= lv.maxBlocks) return bad(id, `không cần Lặp: đi tới / rẽ chỉ mất ${sp} khối ≤ ${lv.maxBlocks}`);
  // an event level really needs its rules: without them the same main program does not win
  if (lv.events && simulate(lv, ref.filter(b => b.t !== 'on')).result === 'win') return bad(id, 'không cần luật Khi cũng thắng');
  if (lv.events && !ref.some(b => b.t === 'on')) return bad(id, 'màn sự kiện mà lời giải không có luật Khi');
  // and no shorter set of rules wins: try "Repeat until [Forward]" with every rule body of 1–3 moves
  if (lv.events) {
    const need = countBlocks(ref), evs = palette.filter(b => b.startsWith('on')).map(b => b.slice(2));
    const moves = ['fwd', 'tl', 'tr'], bodies = [null];
    for (const a of moves) { bodies.push([a]); for (const b of moves) { bodies.push([a, b]); for (const c of moves) bodies.push([a, b, c]); } }
    const tryRules = (k, prog) => {
      if (k === evs.length) {
        if (countBlocks(prog) < need && simulate(lv, prog).result === 'win') return describe(prog);
        return null;
      }
      for (const body of bodies) {
        const next = body ? [...prog, { t: 'on', c: evs[k], body: body.map(t => ({ t })) }] : prog;
        if (countBlocks(next) >= need) continue;
        const w = tryRules(k + 1, next); if (w) return w;
      }
      return null;
    };
    const short = tryRules(0, [{ t: 'until', body: [{ t: 'fwd' }] }]);
    if (short) return bad(id, `có lời giải ngắn hơn lời giải mẫu: ${short}`);
  }
  // a "Repeat until" level must not be won by just going forward
  if (palette.includes('until') && ref.some(b => b.body?.some(c => c.t === 'if')) && simulate(lv, [{ t: 'until', body: [{ t: 'fwd' }] }]).result === 'win') return bad(id, 'chỉ Lặp tới đích [Đi tới] đã thắng');
  const map = parseGrid(lv.grid, lv.tokens);
  return `${map.w}×${map.h} rẽ hướng (nhìn ${lv.face || 'right'})  3 sao = ${run.blocks} khối, ${run.steps.length} bước  ${describe(ref, 'Lặp', null, { if: 'Nếu', until: 'Lặp tới đích' })}  không Lặp cần ${sp} khối`;
}

// Jump levels (zone 10): the model answer wins within the limit, and the level really needs the jump block.
function checkJump(lv, id, palette) {
  const ref = lv.solution;
  const run = simulate(lv, ref);
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result} ${run.crash || ''})`);
  for (const k of usedKinds(ref)) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  if (run.blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${run.blocks} khối > giới hạn ${lv.maxBlocks}`);
  const sp = turtleShortest(lv);
  if (sp != null && sp <= lv.maxBlocks) return bad(id, `không cần nhảy: đi bộ mất ${sp} khối`);
  const map = parseGrid(lv.grid, lv.tokens);
  const items = map.batteries.length + map.picks.length;
  if (lv.loops !== false && palette.includes('loop') && items <= lv.maxBlocks) return bad(id, `chỉ nhảy tới từng món (${items} khối) cũng đủ`);
  return `${map.w}×${map.h} nhảy tới ô  3 sao = ${run.blocks} khối  ${describe(ref, 'Lặp', null, { h: map.h })}  đi bộ: ${sp == null ? 'không tới được' : sp + ' khối'}`;
}

function check(lv, id) {
  if (MINI_KINDS.has(lv.kind)) return checkMini(lv, id);
  const map = parseGrid(lv.grid, lv.tokens);
  const rows = lv.grid.map(r => r.length);
  if (new Set(rows).size !== 1) return bad(id, 'các hàng không đều độ dài ' + rows);
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  const zone = ZONES.find(z => z.id === lv.zone);
  if (!zone) return bad(id, 'vùng không tồn tại');
  const palette = lv.blocks || zone.blocks;
  if (lv.word && !lv.wordInfo?.emoji) return bad(id, 'màn ghép chữ thiếu wordInfo (hình và nghĩa của từ)');
  // the model answer must be buildable in the editor (js/app.js canHold / LOOP_DEPTH): Repeat at most 2 deep,
  // no Repeat or If inside an If, "Repeat until" only at the top
  const buildable = (bs, parent, loops) => (bs || []).every(b => {
    if ((b.t === 'until' || b.t === 'on') && parent !== 'root') return false;
    if (parent === 'on' && b.t === 'if') return false;
    if (parent === 'if' && (b.t === 'loop' || b.t === 'if')) return false;
    const n = loops + (b.t === 'loop' ? 1 : 0);
    if (n > 2) return false;
    return !b.body || buildable(b.body, b.t, n);
  });
  if (lv.solution && !buildable(lv.solution, 'root', 0)) return bad(id, 'lời giải mẫu không ghép được trong bảng lệnh (lồng quá sâu)');
  if (lv.turtle) return checkTurtle(lv, id, palette);
  if (lv.kind === 'predict') {
    const end = endPoint(lv, lv.program, lv.fn);
    if (end.crash) return bad(id, 'chương trình đoán đích bị đụng');
    if (lv.end && (end.x !== lv.end.x || end.y !== lv.end.y)) return bad(id, 'đáp án đoán đích sai');
    return `đoán đích: ${describe(lv.program)}${lv.fn ? '   ⭐ = ' + describe(lv.fn, 'Lặp', lv.labels) : ''}${lv.expr ? '   ' + lv.expr : ''}`;
  }
  if (lv.kind === 'findbug') {
    if (simulate(lv, lv.program).result === 'win') return bad(id, 'chương trình có bọ lại thắng');
    if (simulate(lv, lv.fixed).result !== 'win') return bad(id, 'chương trình đã sửa không thắng');
    if (editDistance(lv.program, lv.fixed) !== 1) return bad(id, 'bọ phải là đúng một khối');
    return `tìm bọ ở khối ${lv.bugPath}: ${describe(lv.program, 'Lặp', lv.labels)}`;
  }
  if (!map.batteries.length && !lv.word && !map.picks.length && !lv.price) return bad(id, 'không có vật phẩm');
  // Big paint pictures (> 18 cells) are too many for the exact search: use the moves of the model answer instead.
  const big = map.batteries.length > 18;
  const ref = referenceSolution(lv);
  const run = simulate(lv, ref, { fn: lv.solutionFn });
  const sp = big ? (run.result === 'win' ? run.steps.map(st => st.cmd) : null) : shortestPath(lv);
  if (!sp) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result}, còn ${run.remaining})`);
  for (const k of usedKinds([...ref, ...(lv.solutionFn || [])])) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  // The Repeat count picker offers 2-9 (2-15 when the solution needs more): a count above 15 cannot be chosen.
  const loopMax = bs => Math.max(0, ...(bs || []).map(b => Math.max(b.t === 'loop' ? b.n : 0, loopMax(b.body))));
  if (loopMax([...ref, ...(lv.solutionFn || [])]) > 15) return bad(id, 'lời giải cần Lặp hơn 15 lần, bảng chọn không có');
  const blocks = run.blocks;
  if (lv.maxBlocks && blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${blocks} khối > giới hạn ${lv.maxBlocks}`);
  let note = '';
  if (lv.bugged) {
    if (simulate(lv, lv.bugged, { fn: lv.buggedFn }).result === 'win') return bad(id, 'chương trình có bọ lại thắng');
    const d = fixCount(lv, ref, lv.solutionFn);
    if (d !== lv.fixes) return bad(id, `số chỗ sửa ${lv.fixes} khác khoảng cách thật ${d}`);
    note = `sửa ${d} chỗ từ: ${describe(lv.bugged, 'Lặp', lv.labels)}${lv.buggedFn ? '   ⭐ = ' + describe(lv.buggedFn, 'Lặp', lv.labels) : ''}`;
  } else if (lv.ifs || lv.fnLevel || lv.kind === 'times') {
    // the new block must really be needed: without it, the shortest path takes more blocks than allowed
    const without = palette.includes('loop') ? loopOnlyCost(sp) : sp.length;
    if (without <= lv.maxBlocks) return bad(id, `không cần ${lv.ifs ? 'Nếu' : '⭐'}: chỉ Lặp + mũi tên mất ${without} khối ≤ ${lv.maxBlocks}`);
    note = `giới hạn ${lv.maxBlocks}, không có ${lv.ifs ? 'Nếu' : '⭐'} cần ${without} khối`;
  } else if (lv.loops) {
    if (sp.length <= lv.maxBlocks) return bad(id, `đi thẳng không cần Lặp chỉ mất ${sp.length} khối ≤ ${lv.maxBlocks}`);
    note = `giới hạn ${lv.maxBlocks}, đường ngắn nhất ${sp.length} bước`;
  }
  const extra = lv.word || lv.pickWord || (lv.price ? `${lv.price} nghìn = ${lv.equation}` : lv.equation) || '';
  return `${map.w}×${map.h}  3 sao = ${String(blocks).padStart(2)} khối  ${extra ? extra + '  ' : ''}${describe(ref, 'Lặp', lv.labels)}${lv.solutionFn ? '   ⭐ = ' + describe(lv.solutionFn, 'Lặp', lv.labels) : ''}  ${note}`;
}

const samples = [];  // generated levels, for the text check below
// Door 1 lessons (and their shorter review parts) are generated levels too
const SCHOOL = [...allLessons().flatMap(l => l.parts.map((_, k) => partOf(l, k))), ...allTopics().filter(tp => tp.review).flatMap(tp => reviewLessons(tp).map(reviewPart))];
for (const def of [...LEVELS, ...SCHOOL]) {
  if (!def.gen) { const r = check(def, def.id); if (r) console.log(`  ✓ ${def.id.padEnd(5)} ${r}`); continue; }
  // Generated: try many seeds (and every English unit for spelling)
  let ok = 0, first = null;
  for (let seed = 1; seed <= 150; seed++) {
    const unit = def.unit ?? seed % 9;
    let lv;
    try { lv = materialize(def, seed, { unit }); } catch (e) { bad(def.id, e.message); break; }
    const r = check(lv, `${def.id} (seed ${seed})`);
    if (!r) break;
    ok++; first = first || r;
    if (seed <= 2) samples.push(lv);
  }
  if (ok === 150 && !def.id.includes('~')) console.log(`  ✓ ${def.id.padEnd(5)} [150 bài sinh ngẫu nhiên] ví dụ: ${first}`);
}
// Door 1 tests: one layout for every test. A question is well formed, its pictures exist and the key gets full points.
function checkQ(at, q) {
  if (!q.prompt || !(q.points > 0) || /undefined|NaN|null/.test(JSON.stringify(q))) return bad(at, `đề hỏng: ${JSON.stringify(q).slice(0, 160)}`);
  if (q.img && !existsSync(new URL(`../de-co/img/${q.img}`, import.meta.url))) return bad(at, `thiếu hình ${q.img}`);
  if (q.type === 'choice') {
    if (!(q.options?.length > 1 && q.correct >= 0 && q.correct < q.options.length)) return bad(at, 'đáp án sai chỗ');
    if (new Set(q.options).size !== q.options.length) return bad(at, `đáp án trùng: ${q.options.join(' | ')}`);
    if (autoPoints(q, q.correct) !== q.points) return bad(at, 'chấm sai');
  } else if (q.type === 'fields') {
    if (!q.fields?.length || q.fields.some(f => !f.answer || (f.choices && (!f.choices.includes(f.answer) || new Set(f.choices).size !== f.choices.length)))) return bad(at, `ô điền hỏng: ${JSON.stringify(q.fields).slice(0, 160)}`);
    if (Math.abs(autoPoints(q, q.fields.map(f => f.answer)) - q.points) > 1e-9) return bad(at, 'chấm sai');
  } else if (q.type === 'manual') { if (!q.answer) return bad(at, 'thiếu đáp án cho Ba Mẹ'); }
  else if (q.type === 'speak') {   // read aloud: sentences the speech check can take (letters, comma, apostrophe, end mark)
    if (!q.lines?.length || q.lines.some(l => !/^[A-Za-z0-9 ,'’]+[.?!]$/.test(l.s))) return bad(at, `câu đọc to lạ: ${JSON.stringify(q.lines)}`);
    if (autoPoints(q, q.lines.map(() => 'p:0000000000000000')) !== 0) return bad(at, 'câu nói phải chấm theo người lớn / máy, không tự chấm');
  }
  else if (q.type === 'solve') {   // a 'Bài giải' problem: the key's own steps get full marks, nothing gets none
    const parts = q.key?.parts || [];
    if (!parts.length || !q.answer || clauses(q.prompt).length < 1) return bad(at, 'bài giải thiếu bước');
    const ln = [], f = {};
    parts.forEach(p => { f[p.id] = p.ans; p.lines.forEach(l => ln.push(l.say ? { p: p.id, k: 'say', t: l.say } : { p: p.id, k: 'calc', x: l.calc })); });
    const key = { v: 2, ln, f };
    if (Math.abs(solvePoints(q, key, '1'.repeat(ln.length), q.points || 1) - (q.points || 1)) > 1e-9) return bad(at, 'bài giải chấm sai');
    if (solvePoints(q, { st: [], f: '' }, '', q.points || 1) !== 0) return bad(at, 'bài giải trống mà có điểm');
  }
  else return bad(at, `dạng câu lạ ${q.type}`);
  return true;
}
{
  const co = JSON.parse(readFileSync(new URL('../de-co/de.json', import.meta.url), 'utf8'));
  let n = 0;
  for (const e of co.exams) for (const q of e.questions) { n++; checkQ(`${e.id} câu ${q.number}`, q); }
  console.log(`  ✓ ${co.exams.length} đề ôn của lớp 2C6: ${n} câu đúng dạng, đủ hình`);
  // Generated tests follow the same layout: Toán 10 câu / 10 điểm, Tiếng Việt 12 câu / 16 điểm, Tiếng Anh 10–12 câu
  const SHAPE = { toan: [10, 10], tv: [12, 16], ta: [null, null] };
  let made = 0, qs = 0;
  for (const g of GRADES.filter(g => !g.soon)) for (const sj of g.subjects) for (const term of [1, 2]) for (const end of [false, true]) {
    if (sj.topics.some(tp => tp.term === term && tp.soon)) continue; // tests open when the whole term is built
    const name = `${sj.id} k${term} ${end ? 'ck' : 'gk'}`;
    for (let seed = 1; seed <= 300; seed++) {
      const tst = makeTest({ grade: g.id, subject: sj.id, term, end }, seed);
      const total = tst.questions.reduce((a, q) => a + q.points, 0), [cnt, pt] = SHAPE[sj.id];
      if (cnt && (tst.questions.length !== cnt || Math.abs(total - pt) > 1e-9)) { bad(`${name} seed ${seed}`, `${tst.questions.length} câu / ${total} điểm`); break; }
      if (sj.id === 'ta' && tst.questions.length !== (end ? 12 : 10)) { bad(`${name} seed ${seed}`, `${tst.questions.length} câu`); break; }
      if (sj.id === 'tv' && !tst.passage) { bad(`${name} seed ${seed}`, 'thiếu bài đọc'); break; }
      const texts = tst.questions.map(q => q.prompt + (q.options || []).join() + JSON.stringify(q.fields || ''));
      if (new Set(texts).size !== texts.length) { bad(`${name} seed ${seed}`, 'hai câu giống hệt nhau'); break; }
      if (!tst.questions.every((q, k) => checkQ(`${name} seed ${seed} câu ${k + 1}`, q))) break;
      made++; qs += tst.questions.length;
    }
  }
  console.log(`  ✓ ${made} đề tự sinh (3 môn × 2 học kì × giữa / cuối kì × 300): ${qs} câu đúng khuôn đề`);
  // topic tests (English, grade-2 maths): 10 questions
  let topicMade = 0;
  for (const g of GRADES.filter(g => !g.soon)) for (const sj of g.subjects) for (const tp of sj.topics.filter(tp => topicTestable(g.id, sj.id, tp))) {
    for (let seed = 1; seed <= 100; seed++) {
      const tst = makeTest({ grade: g.id, subject: sj.id, term: tp.term, end: false, topic: tp.n }, seed), name = `${sj.id} lớp ${g.id} chủ đề ${tp.n} seed ${seed}`;
      if (tst.questions.length !== 10) { bad(name, `${tst.questions.length} câu`); break; }
      const texts = tst.questions.map(q => q.prompt + (q.options || []).join() + JSON.stringify(q.fields || ''));
      if (new Set(texts).size !== texts.length) { bad(name, 'hai câu giống hệt nhau'); break; }
      if (!tst.questions.every((q, k) => checkQ(`${name} câu ${k + 1}`, q))) break;
      topicMade++;
    }
  }
  console.log(`  ✓ ${topicMade} đề theo chủ đề đúng khuôn`);
}
// Every {token} in level and zone texts must exist in every character's vocabulary, in both languages.
const texts = [];
for (const lv of [...LEVELS.filter(l => !l.gen), ...samples]) texts.push([lv.id, lv.title], [lv.id, lv.say], ...lv.hints.map(h => [lv.id, h]), ...(lv.sayFix ? [[lv.id, lv.sayFix]] : []));
for (const z of ZONES) for (const k of ['name', 'intro']) if (z[k]) texts.push([`zone ${z.id}`, z[k]]);
let tokenFail = 0;
for (const ch of CHARACTERS) {
  for (const li of [0, 1]) {
    const v = ch.vocab[li];
    for (const [where, pair] of texts) {
      for (const [, k] of pair[li].matchAll(/\{(\w+)\}/g)) {
        const low = k.charAt(0).toLowerCase() + k.slice(1);
        if (!(k in v) && !(low in v)) { tokenFail++; bad(where, `${ch.id}/${li ? 'en' : 'vi'}: thiếu từ {${k}}`); }
      }
    }
  }
  for (const k of ['rock', 'water', 'tree', 'edge']) if (!ch.crash[k]) bad(ch.id, `thiếu câu khi đụng ${k}`);
  if (ch.homeStages.length !== 6) bad(ch.id, 'cần đủ 6 giai đoạn nhà');
}
console.log(`  ${tokenFail ? '✗' : '✓'} Lời thoại đủ từ cho ${CHARACTERS.length} nhân vật × 2 ngôn ngữ`);

console.log(fail ? `\n${fail} lỗi` : `\nTất cả ${LEVELS.length} màn và ${allLessons().length} bài học (Cửa 1) đều ổn.`);
process.exit(fail ? 1 : 0);
