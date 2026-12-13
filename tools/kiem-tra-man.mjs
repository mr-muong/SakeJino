// Kiểm tra mọi màn chơi: giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc dùng Lặp.
// Chạy: node tools/kiem-tra-man.mjs
import { LEVELS, ZONES } from '../js/levels.js';
import { parseGrid, simulate, shortestPath, countBlocks, describe, referenceSolution, endPoint, editDistance, loopOnlyCost, fixCount } from '../js/engine.js';
import { materialize } from '../js/gen.js';
import { MINI_KINDS, beltOk, minSwaps, fewestNotes, pyramidSolve, sudokuCount } from '../js/mini.js';
import { CHARACTERS } from '../js/characters.js';

let fail = 0;
const bad = (id, msg) => { fail++; console.log(`  ✗ ${id}: ${msg}`); return null; };

// Check one concrete level. Returns a one-line summary, or null after reporting a problem.
const usedKinds = (prog, acc = new Set()) => { for (const b of prog || []) { acc.add(b.t.startsWith('if') ? 'if' + (b.c || '') : b.t); if (b.body) usedKinds(b.body, acc); } return acc; };
// Mini-games (no map): each kind has one right answer, and the numbers are right.
const evalSum = text => { const m = text.match(/^(\d+) ([+−]) (\d+)$/); return m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]; };
function checkMini(lv, id) {
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  const inRange = x => Number.isInteger(x) && x >= 0 && x <= 100;
  switch (lv.kind) {
    case 'order': {
      if (lv.cards.some((c, i) => c.id !== i)) return bad(id, 'thẻ sai số thứ tự');
      if (lv.numbers) { const v = lv.cards.map(c => +c.big); if (new Set(v).size !== v.length) return bad(id, 'số trùng'); }
      if (lv.start && (minSwaps(lv.start) !== lv.gen.swaps || lv.start.every((x, i) => x === i))) return bad(id, 'thứ tự sai ban đầu không đúng số lần đổi');
      return `xếp thẻ: ${lv.cards.map(c => c.big).join(' ')}${lv.start ? `  (bắt đầu ${lv.start.join('')})` : ''}`;
    }
    case 'guess': {
      const w = lv.word;
      if (lv.mode === 'fix') {
        const diff = [...w].filter((c, i) => lv.shown[i] !== c).length;
        if (diff !== 1 || lv.shown[lv.bad] === w[lv.bad] || !lv.tiles.includes(w[lv.bad])) return bad(id, 'chữ sai không đúng');
        return `sửa chữ: ${lv.shown} → ${w}`;
      }
      const need = lv.holes.map(i => w[i]).sort().join('');
      const have = [...lv.tiles];
      for (const c of need) { const i = have.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ để điền'); have.splice(i, 1); }
      return `đoán chữ (${lv.mode}): ${[...w].map((c, i) => (lv.holes.includes(i) ? '_' : c)).join('')} = ${w}  thẻ ${lv.tiles.join('')}`;
    }
    case 'jigsaw': {
      const ans = lv.pieces.map(p => p.answer);
      if (new Set(ans).size !== ans.length) return bad(id, 'hai mảnh cùng đáp số');
      if (lv.words) { if (new Set(lv.pieces.map(p => p.label)).size !== lv.pieces.length) return bad(id, 'hai mảnh cùng từ'); }
      else for (const p of lv.pieces) if (evalSum(p.label) !== p.answer || !inRange(p.answer)) return bad(id, `sai phép ${p.label}`);
      if (lv.pieces.length !== lv.size * lv.size) return bad(id, 'thiếu mảnh');
      return `ghép hình ${lv.size}×${lv.size} ${lv.picture}: ${lv.pieces.map(p => p.expr).join(', ')}`;
    }
    case 'fixsum': {
      const wrong = lv.rows.map((r, i) => (evalSum(r.text) !== r.c ? i : -1)).filter(i => i >= 0);
      if (wrong.length !== 1 || wrong[0] !== lv.bug) return bad(id, 'phải có đúng một phép sai');
      if (evalSum(lv.rows[lv.bug].text) !== lv.right || lv.choices.filter(c => c === lv.right).length !== 1) return bad(id, 'đáp án đúng không có trong thẻ');
      if (lv.rows.some(r => !inRange(r.c))) return bad(id, 'số ngoài 0–100');
      return `sửa phép tính: ${lv.rows.map(r => `${r.text}=${r.c}`).join(', ')}  thẻ ${lv.choices}`;
    }
    case 'sort': {
      const y = lv.items.filter(i => i.yes).length, n = lv.items.length - y;
      if (y < 2 || n < 2) return bad(id, 'mỗi giỏ cần ít nhất 2 thẻ');
      if (lv.gen.rule === 'equals') for (const it of lv.items) { const c = evalSum(it.big); if ((c === +lv.rule[0].match(/\d+/)[0]) !== it.yes || !inRange(c)) return bad(id, `sai: ${it.big}`); }
      if (lv.gen.rule === 'compare') for (const it of lv.items) if ((+it.big > +lv.rule[0].match(/\d+/)[0]) !== it.yes) return bad(id, `sai: ${it.big}`);
      return `phân loại "${lv.rule[0]}": ✅ ${lv.items.filter(i => i.yes).map(i => i.big).join(' ')} | ❌ ${lv.items.filter(i => !i.yes).map(i => i.big).join(' ')}`;
    }
    case 'rules': {
      const exits = Object.keys(lv.want).filter(d => lv.want[d].length);
      const biggest = exits.reduce((a, d) => (lv.want[d].length > lv.want[a].length ? d : a), exits[0]);
      const rules = exits.filter(d => d !== biggest).flatMap(d => lv.want[d].map(c => ({ c, d })));
      if (rules.length !== lv.minRules || !beltOk(lv, rules, biggest)) return bad(id, 'lời giải mẫu không đúng');
      if (lv.rows < lv.minRules) return bad(id, 'thiếu dòng luật');
      for (const k of lv.kinds) if (!lv.queue.includes(k.emoji)) return bad(id, `băng chuyền thiếu ${k.emoji}`);
      return `băng chuyền ${lv.queue.join('')}: ${rules.map(r => `Nếu ${r.c} thì ${r.d}`).join(', ')}, còn lại ${biggest}`;
    }
    case 'pay': {
      if (!(lv.target > 0 && lv.target <= 100) || lv.minNotes !== fewestNotes(lv.target)) return bad(id, 'số tiền sai');
      if (lv.mode === 'change' && lv.given - lv.price !== lv.target) return bad(id, 'tiền thối sai');
      return `${lv.mode === 'change' ? `thối ${lv.given} − ${lv.price} = ${lv.target}` : `trả ${lv.price}`} nghìn, ít nhất ${lv.minNotes} tờ`;
    }
    case 'pattern': {
      if (!lv.gaps.length || lv.gaps.some(g => !lv.tray.includes(lv.seq[g]))) return bad(id, 'thiếu hạt / số để điền');
      if (lv.numbers) {
        const v = lv.seq.map(Number);
        if (v.some((x, i) => i && x - v[i - 1] !== lv.step) || v.some(x => !inRange(x))) return bad(id, 'dãy số sai');
        if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'thẻ trùng');
      } else {
        const u = lv.unit.length;
        if (lv.seq.some((x, i) => x !== lv.unit[i % u])) return bad(id, 'chuỗi không lặp đúng');
        if (lv.gaps[0] < u) return bad(id, 'ô trống nằm trong đoạn lặp đầu tiên');
      }
      return `chuỗi: ${lv.seq.map((x, i) => (lv.gaps.includes(i) ? '_' : x)).join(' ')}  thẻ ${lv.tray.join(' ')}`;
    }
    case 'machine': {
      if (lv.mode === 'rule') {
        if (lv.pairs.some(([a, b]) => b - a !== lv.k)) return bad(id, 'cặp số sai');
        if (lv.ruleCards.filter(c => c === lv.rule).length !== 1) return bad(id, 'luật đúng không duy nhất');
        // no other rule card fits all the pairs
        const val = c => (c[0] === '+' ? +c.slice(1) : -c.slice(1));
        if (lv.ruleCards.some(c => c !== lv.rule && lv.pairs.every(([a, b]) => a + val(c) === b))) return bad(id, 'hai luật cùng đúng');
        if (!lv.nums.includes(lv.answer) || lv.answer !== lv.ask + lv.k || !inRange(lv.answer)) return bad(id, 'đáp số sai');
        return `máy đoán luật ${lv.rule}: ${lv.pairs.map(p => p.join('→')).join(', ')}, ${lv.ask}→${lv.answer}`;
      }
      if (lv.answers.some((a, i) => a !== lv.inputs[i] + lv.k || !inRange(a) || !lv.nums.includes(a))) return bad(id, 'đáp số máy sai');
      if (new Set(lv.nums).size !== lv.nums.length) return bad(id, 'thẻ trùng');
      return `máy ${lv.expr}`;
    }
    case 'group': {
      if (lv.boxes * lv.per !== lv.total || !lv.nums.includes(lv.answer) || new Set(lv.nums).size !== lv.nums.length) return bad(id, 'phép nhân / chia sai');
      if (lv.answer !== (lv.mode === 'divide' ? lv.per : lv.total)) return bad(id, 'đáp án sai');
      return `nhóm ${lv.expr}  thẻ ${lv.nums}`;
    }
    case 'compound': {
      for (const r of lv.rounds) if (r.a + r.b !== r.word || !lv.tray.includes(r.a) || !lv.tray.includes(r.b)) return bad(id, `ghép từ sai ${r.word}`);
      if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'nửa từ trùng');
      return `ghép từ: ${lv.rounds.map(r => `${r.a}+${r.b}`).join(', ')}`;
    }
    case 'pyramid': {
      for (let i = 1; i < lv.rows.length; i++) lv.rows[i].forEach((v, j) => { if (v !== lv.rows[i - 1][j] + lv.rows[i - 1][j + 1]) throw new Error('tháp cộng sai'); });
      if (lv.rows.flat().some(v => !inRange(v) || v <= 0)) return bad(id, 'số ngoài 1–100');
      if (!pyramidSolve(lv.rows, lv.holes)) return bad(id, 'tháp không suy ra được');
      if (lv.holes.some(([i, j]) => !lv.tray.includes(lv.rows[i][j]))) return bad(id, 'thiếu thẻ');
      return `tháp: ${[...lv.rows].reverse().map(r => r.join(' ')).join(' / ')}  trống ${lv.holes.length}`;
    }
    case 'sudoku': {
      const ok = g => g.every(r => new Set(r).size === 4) && [0, 1, 2, 3].every(x => new Set(g.map(r => r[x])).size === 4)
        && [0, 2].every(by => [0, 2].every(bx => new Set([g[by][bx], g[by][bx + 1], g[by + 1][bx], g[by + 1][bx + 1]]).size === 4));
      if (!ok(lv.sol)) return bad(id, 'lời giải sai luật');
      if (sudokuCount(lv.puzzle) !== 1) return bad(id, 'không duy nhất một lời giải');
      return `ô số 4×4: ${lv.blanks} ô trống`;
    }
    case 'balance': {
      for (const r of lv.rounds) {
        const sum = r.left.reduce((a, b) => a + b, 0);
        if (sum !== r.known + r.answer || r.answer <= 0 || sum > 100 || !r.choices.includes(r.answer) || new Set(r.choices).size !== r.choices.length) return bad(id, `cân sai ${r.expr}`);
      }
      return `cân: ${lv.rounds.map(r => r.expr).join(' | ')}`;
    }
    case 'crossword': {
      const { across: a, down: d, cells } = lv;
      if ([...a.en].some((c, i) => cells[`${a.x + i},${a.y}`] !== c) || [...d.en].some((c, i) => cells[`${d.x},${d.y + i}`] !== c)) return bad(id, 'ô chữ lệch');
      const need = Object.keys(cells).filter(k => !lv.shown.includes(k)).map(k => cells[k]);
      const tray = [...lv.tray];
      for (const c of need) { const i = tray.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ'); tray.splice(i, 1); }
      return `ô chữ: ${a.en} / ${d.en}`;
    }
    case 'cipher': {
      for (const c of lv.code) {
        if (evalSum(c.sum) !== c.n || lv.key.find(k => k.n === c.n)?.c !== c.c) return bad(id, `mật mã sai ${c.sum}`);
      }
      if (new Set(lv.key.map(k => k.n)).size !== lv.key.length || new Set(lv.key.map(k => k.c)).size !== lv.key.length) return bad(id, 'bảng mã trùng');
      if (lv.code.map(c => c.c).join('') !== lv.word) return bad(id, 'từ sai');
      return `mật thư: ${lv.word} (${lv.code.map(c => c.sum).join(', ')})`;
    }
    case 'builder': return `tự thiết kế ${lv.w}×${lv.h}, cần ${lv.items} món, đường ≥ ${lv.minPath}`;
    case 'listen': {
      for (const r of lv.rounds) {
        if (r.choices.filter(c => c.en === r.word.en).length !== 1) return bad(id, 'đáp án nghe không duy nhất');
        if (new Set(r.choices.map(c => c.emoji)).size !== r.choices.length) return bad(id, 'hình trùng');
      }
      return `nghe: ${lv.rounds.map(r => r.word.en).join(', ')}`;
    }
  }
  return bad(id, 'loại trò chơi lạ ' + lv.kind);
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
for (const def of LEVELS) {
  if (!def.gen) { const r = check(def, def.id); if (r) console.log(`  ✓ ${def.id.padEnd(5)} ${r}`); continue; }
  // Generated: try many seeds (and every English unit for spelling)
  let ok = 0, first = null;
  for (let seed = 1; seed <= 150; seed++) {
    const unit = seed % 9;
    let lv;
    try { lv = materialize(def, seed, { unit }); } catch (e) { bad(def.id, e.message); break; }
    const r = check(lv, `${def.id} (seed ${seed})`);
    if (!r) break;
    ok++; first = first || r;
    if (seed <= 2) samples.push(lv);
  }
  if (ok === 150) console.log(`  ✓ ${def.id.padEnd(5)} [150 bài sinh ngẫu nhiên] ví dụ: ${first}`);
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

console.log(fail ? `\n${fail} lỗi` : `\nTất cả ${LEVELS.length} màn đều ổn.`);
process.exit(fail ? 1 : 0);
