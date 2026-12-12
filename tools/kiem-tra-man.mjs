// Kiểm tra mọi màn chơi: giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc dùng Lặp.
// Chạy: node tools/kiem-tra-man.mjs
import { LEVELS, ZONES } from '../js/levels.js';
import { parseGrid, simulate, shortestPath, countBlocks, describe, referenceSolution, endPoint } from '../js/engine.js';
import { materialize } from '../js/gen.js';
import { CHARACTERS } from '../js/characters.js';

let fail = 0;
const bad = (id, msg) => { fail++; console.log(`  ✗ ${id}: ${msg}`); return null; };

// Check one concrete level. Returns a one-line summary, or null after reporting a problem.
function check(lv, id) {
  const map = parseGrid(lv.grid);
  const rows = lv.grid.map(r => r.length);
  if (new Set(rows).size !== 1) return bad(id, 'các hàng không đều độ dài ' + rows);
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  if (!ZONES.find(z => z.id === lv.zone)) return bad(id, 'vùng không tồn tại');
  if (lv.kind === 'predict') {
    const end = endPoint(lv, lv.program);
    if (end.crash) return bad(id, 'chương trình đoán đích bị đụng');
    if (end.x !== lv.end.x || end.y !== lv.end.y) return bad(id, 'đáp án đoán đích sai');
    return `đoán đích: ${describe(lv.program)}`;
  }
  if (!map.batteries.length && !lv.word) return bad(id, 'không có vật phẩm');
  const sp = shortestPath(lv);
  if (!sp) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  const ref = referenceSolution(lv);
  const run = simulate(lv, ref);
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result}, còn ${run.remaining})`);
  const blocks = countBlocks(ref);
  let note = '';
  if (lv.loops) {
    if (blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${blocks} khối > giới hạn ${lv.maxBlocks}`);
    if (sp.length <= lv.maxBlocks) return bad(id, `đi thẳng không cần Lặp chỉ mất ${sp.length} khối ≤ ${lv.maxBlocks}`);
    note = `giới hạn ${lv.maxBlocks}, đường ngắn nhất ${sp.length} bước`;
  }
  return `${map.w}×${map.h}  3 sao = ${String(blocks).padStart(2)} khối  ${lv.word ? lv.word + '  ' : ''}${lv.equation ? lv.equation + '  ' : ''}${describe(ref, 'Lặp', lv.labels)}  ${note}`;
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
for (const lv of [...LEVELS.filter(l => !l.gen), ...samples]) texts.push([lv.id, lv.title], [lv.id, lv.say], ...lv.hints.map(h => [lv.id, h]));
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
