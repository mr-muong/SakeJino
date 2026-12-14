// Checks the teachers' course kit (js/school/course-kit.js, js/games/own.js): every ready-made game of the catalog
// with its default settings and with each setting value alone, and sample own activities, make good puzzles.
// Run: node tools/kiem-tra-chuong-trinh.mjs
import { CATALOG, gameValues, actGen } from '../js/school/course-kit.js';
import { materialize } from '../js/gen.js';
import { CHECKS } from '../js/games/index.js';

let bad = 0, n = 0;
const fail = (what, msg) => { bad++; console.log(`✗ ${what}: ${msg}`); return ''; };
function play(what, a) {
  const g = actGen(a);
  if (!g) return fail(what, 'không dựng được');
  for (let seed = 1; seed <= 25; seed++) {
    n++;
    let lv;
    try { lv = materialize({ id: 'x', gen: g.gen }, seed, { unit: g.unit ?? 0 }); } catch (e) { return fail(what, e.message); }
    const chk = CHECKS[lv.kind];
    if (!chk) return fail(what, `không có màn ${lv.kind}`);
    let msg = '';
    chk(lv, what, (id, m) => { msg = m; return ''; });
    if (msg) return fail(what, `${msg} (seed ${seed})`);
  }
}
for (const c of CATALOG) {
  play(`${c.kind} mặc định`, { t: 'game', kind: c.kind, p: {} });
  for (const f of c.fields) for (const [v] of f.opts) {
    const p = { ...gameValues(c, {}), [f.key]: f.type === 'multi' ? (f.min > 1 ? [v, ...f.def.filter(x => x !== v)].slice(0, f.min) : [v]) : v };
    play(`${c.kind} ${f.key}=${v}`, { t: 'game', kind: c.kind, p });
  }
}
const OWN = [
  { t: 'quiz', n: 3, qs: [{ q: 'Thủ đô <b>Việt Nam</b>?', pic: '🇻🇳', a: ['Hà Nội', 'Huế', 'Đà Nẵng'] }, { q: '2 + 2 = ?', a: ['4', '5'] }, { q: 'Mèo kêu?', a: ['meo meo', 'gâu gâu', 'ò ó o', 'cạp cạp'] }] },
  { t: 'read', title: 'Con mèo', emoji: '🐱', text: 'Nhà em có con mèo mướp. Nó thích bắt chuột.', qs: [{ q: 'Mèo thích gì?', a: ['bắt chuột', 'ngủ', 'ăn cá'] }] },
  { t: 'order', mode: 'words', lang: 'vi', list: ['Em đi học đúng giờ.', 'Mẹ nấu cơm'] },
  { t: 'order', mode: 'words', lang: 'en', list: ['I like apples'] },
  { t: 'order', mode: 'steps', list: ['Đánh răng', 'Rửa mặt', 'Ăn sáng', 'Đi học'] },
  { t: 'pairs', title: 'Nối phép tính', pairs: [['2 + 3', '5'], ['4 + 4', '8'], ['10 - 1', '9'], ['6 + 1', '7'], ['3 × 3', 'chín'], ['1 + 1', '2'], ['5 + 5', '10']] },
  { t: 'groups', groups: [{ name: 'Con vật', words: ['mèo', 'chó', 'gà', 'vịt'] }, { name: 'Đồ vật', words: ['bàn', 'ghế', 'bút'] }] },
];
OWN.forEach((a, i) => play(`của cô #${i + 1} ${a.t}`, a));
// the ready-made courses for classes (server/mau): every activity of every lesson
const { courseTemplates } = await import('../server/courses.mjs');
let tl = 0;
for (const tpl of courseTemplates()) for (const tp of tpl.course.topics) for (const l of tp.lessons) {
  tl++;
  if (!l.acts.length) fail(`${tpl.id} ${tp.name} ${l.title}`, 'bài không có hoạt động');
  l.acts.forEach((a, i) => play(`${tpl.id} · ${tp.name} · ${l.title} #${i + 1}`, a));
}
if (!courseTemplates().length) fail('mẫu', 'không đọc được mẫu nào trong server/mau');
console.log(bad ? `${bad} lỗi / ${n} màn` : `Tất cả ${n} màn đều ổn: ${CATALOG.length} trò có sẵn, ${OWN.length} hoạt động mẫu, ${tl} bài của các chương trình mẫu.`);
process.exit(bad ? 1 : 0);
