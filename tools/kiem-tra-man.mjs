// Kiểm tra mọi màn chơi: giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc dùng Lặp.
// Chạy: node tools/kiem-tra-man.mjs
import { LEVELS, ZONES } from '../js/levels.js';
import { parseGrid, simulate, shortestPath, countBlocks, describe, referenceSolution, endPoint, editDistance, loopOnlyCost, fixCount } from '../js/engine.js';
import { materialize } from '../js/gen.js';
import { MINI_KINDS, CHECKS } from '../js/games/index.js';
import { CHARACTERS } from '../js/characters.js';
import { allLessons, reviewPart, partOf, allTopics, reviewLessons } from '../js/school/index.js';


let fail = 0;
const bad = (id, msg) => { fail++; console.log(`  ✗ ${id}: ${msg}`); return null; };

// Check one concrete level. Returns a one-line summary, or null after reporting a problem.
const usedKinds = (prog, acc = new Set()) => { for (const b of prog || []) { acc.add(b.t.startsWith('if') ? 'if' + (b.c || '') : b.t); if (b.body) usedKinds(b.body, acc); } return acc; };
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
  const sp = turtleShortest(lv);
  if (sp == null) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (lv.loops && sp <= lv.maxBlocks) return bad(id, `không cần Lặp: đi tới / rẽ chỉ mất ${sp} khối ≤ ${lv.maxBlocks}`);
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
