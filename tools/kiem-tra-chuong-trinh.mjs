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
  { t: 'speak', mode: 'say', title: 'Greetings', lines: [{ s: 'Mai: Hello, I\'m Mai!', vi: 'Xin chào', pic: '👋' }, { s: 'Nice to meet you.', vi: '', pic: '' }] },
  { t: 'speak', mode: 'read', title: '', lines: [{ s: 'My name is Linh. I am a student at the university, and I study English every day.', vi: '', pic: '' }] },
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

// Excel (THIET-KE-NHAP-XUAT-EXCEL.md): every course goes out to a file and back in unchanged; broken files say where
const { courseToXlsx, readCourse, markErrors, SAMPLE } = await import('../js/course-xlsx.js');
const { readXlsx, writeXlsx } = await import('../js/xlsx.js');
const { cleanCourse } = await import('../server/courses.mjs');
const same = a => (a.t === 'game' ? { t: 'game', kind: a.kind, p: gameValues(CATALOG.find(c => c.kind === a.kind), a.p) }
  : a.t === 'read' ? { ...a, emoji: a.emoji || '📖', qs: a.qs.map(q => ({ ...q, pic: q.pic || '' })) }
  : a.t === 'quiz' ? { ...a, qs: a.qs.map(q => ({ ...q, pic: q.pic || '' })) } : a);
const shape = c => JSON.stringify({ n: c.name, i: c.icon, g: c.grade, t: c.topics.map(tp => [tp.id, tp.name, tp.icon, tp.tests, tp.lessons.map(l => [l.id, l.title, l.acts.map(same)])]) });
let xn = 0;
async function round(what, c) {
  xn++;
  const r = readCourse(await readXlsx(courseToXlsx(c)), c);
  if (r.errors.length) return fail(`Excel ${what}`, r.errors.slice(0, 3).map(e => `dòng ${e.r} ${e.c}: ${e.msg}`).join(' / '));
  const want = shape(cleanCourse(c)), got = shape(cleanCourse(r.course));
  if (want !== got) { let k = 0; while (want[k] === got[k]) k++; fail(`Excel ${what}`, `khác sau khi nhập lại: …${want.slice(k - 40, k + 60)} ≠ …${got.slice(k - 40, k + 60)}`); }
}
for (const tpl of courseTemplates()) await round(tpl.id, tpl.course);
const every = { name: 'Mọi trò', icon: '🧪', grade: 3, color: '#5b7cfa', topics: [{ id: 't1', name: 'Trò có sẵn', icon: '🎮', tests: [], lessons: CATALOG.flatMap(c =>
  [{ id: `g${c.kind}`, title: c.name[0], acts: [{ t: 'game', kind: c.kind, p: {} }] },
    ...c.fields.filter(f => f.type === 'multi').map(f => ({ id: `m${c.kind}`.slice(0, 10), title: `${c.name[0]} nhiều`, acts: [{ t: 'game', kind: c.kind, p: { [f.key]: f.opts.map(o => o[0]) } }] }))]).slice(0, 40) },
  { id: 't2', name: 'Của cô', icon: '✍️', tests: ['de-1'], lessons: OWN.map((a, i) => ({ id: `o${i}`, title: `Bài ${i}`, acts: [a] })) }] };
const seen = new Set(); every.topics[0].lessons = every.topics[0].lessons.filter(l => !seen.has(l.id) && seen.add(l.id));
await round('mọi loại hoạt động', every);
const sample = readCourse(await readXlsx(courseToXlsx(SAMPLE)));
if (sample.errors.length) fail('Excel file mẫu', sample.errors.map(e => `dòng ${e.r} ${e.c}: ${e.msg}`).join(' / '));
// broken files: each must give an error on the right row and column
const H = ['Chủ đề', 'Bài', 'Hoạt động', 'Nội dung', 'Đúng / Vế phải', 'Sai 1', 'Sai 2', 'Sai 3', 'Hình', 'Tùy chọn', 'Mã'];
const top = [[''], ['Tên môn', 'Thử'], ['Biểu tượng', '🧪'], ['Lớp', 'Lớp 2'], [], H];
const BROKEN = [
  ['đáp án đúng trống', [['Chủ đề 1', 'Bài 1', 'Trắc nghiệm', 'Câu?', '', 'sai']], 7, 'E'],
  ['loại sai', [['Chủ đề 1', 'Bài 1', 'Trac nghiemm', 'Câu?', 'a', 'b']], 7, 'C'],
  ['thiếu đáp án sai', [['Chủ đề 1', 'Bài 1', 'Trắc nghiệm', 'Câu?', 'a']], 7, 'F'],
  ['bài chưa có chủ đề', [['', 'Bài 1', 'Nối cặp', 'a', 'b'], ['', '', '', 'c', 'd']], 7, 'A'],
  ['dòng không thuộc hoạt động', [['Chủ đề 1', 'Bài 1'], ['', '', '', 'lạc', 'x']], 8, 'C'],
  ['6 hoạt động', [['Chủ đề 1', 'Bài 1', 'Xếp câu', 'Em đi học.'], ...Array.from({ length: 5 }, () => ['', '', 'Xếp câu', 'Em đi học.'])], 7, 'B'],
  ['cột thừa ở nối cặp', [['Chủ đề 1', 'Bài 1', 'Nối cặp', 'a', 'b', 'c'], ['', '', '', 'd', 'e']], 7, 'F'],
  ['tùy chọn trò sai', [['Chủ đề 1', 'Bài 1', 'Trò có sẵn', 'Bảng nhân, bảng chia', '', '', '', '', '', 'Bảng: 13']], 7, 'J'],
  ['tên trò sai', [['Chủ đề 1', 'Bài 1', 'Trò có sẵn', 'Bảng cửu chương']], 7, 'D'],
  ['bài đọc không có câu hỏi', [['Chủ đề 1', 'Bài 1', 'Bài đọc', 'Một đoạn văn.']], 7, 'D'],
  ['chia nhóm một nhóm', [['Chủ đề 1', 'Bài 1', 'Chia nhóm', 'Nhóm', 'a, b']], 7, 'D'],
  ['lớp sai', [['Chủ đề 1', 'Bài 1', 'Xếp câu', 'Em đi học.']], 4, 'B', r => { r[3] = ['Lớp', 'Lớp 15']; }],
];
for (const [what, body, row, col, edit] of BROKEN) {
  xn++;
  const rows = [...top.map(r => [...r]), ...body];
  if (edit) edit(rows);
  const book = await readXlsx(writeXlsx([{ name: 'Chương trình', rows }]));
  const r = readCourse(book);
  if (r.course || !r.errors.some(e => e.r === row && e.c === col)) fail(`Excel lỗi "${what}"`, `cần lỗi ở dòng ${row} cột ${col}, có: ${r.errors.map(e => `${e.r}${e.c} ${e.msg}`).join(' / ') || 'không lỗi'}`);
  const marked = await readXlsx(markErrors(book, r.errors));
  if (!marked.sheets[0].rows[row - 1]?.[11]) fail(`Excel lỗi "${what}"`, 'file đánh dấu lỗi không có cột Lỗi');
}
// a good file in another layout: Google Sheets / a hand-made file with only the sheet and no ids
{
  xn++;
  const rows = [...top, ['👋 Chào hỏi', 'Bài 1', 'Trắc nghiệm', 'Hello là gì?', 'xin chào', 'tạm biệt', '', '', '👋', 'Số câu: 1'],
    ['', 'Bài 2', 'Trò có sẵn', 'Bảng nhân, bảng chia', '', '', '', '', '', 'Bảng: 3, 4 | Dạng bài: nhân'], ['', '', 'bai doc', 'Hi.\nI am Tom.', '', '', '', '', '', 'English'], ['', '', '', 'Who?', 'Tom', 'Ann']];
  const r = readCourse(await readXlsx(writeXlsx([{ name: 'Sheet1', rows }])));
  if (r.errors.length) fail('Excel file tự làm', r.errors.map(e => `dòng ${e.r} ${e.c}: ${e.msg}`).join(' / '));
  else if (r.course.topics[0].icon !== '👋' || r.course.topics[0].lessons[1].acts[1].lang !== 'en' || r.course.topics[0].lessons[1].acts[0].p.tables?.join() !== '3,4') fail('Excel file tự làm', JSON.stringify(r.course.topics[0]).slice(0, 300));
}
// "Lấy bài có sẵn": every school topic copied into a course plays, and goes through Excel unchanged
const { topicToCourse } = await import('../js/course-from-school.js');
const { allTopics } = await import('../js/school/index.js');
{
  const used = new Set(), nid = p => { let i; do i = p + Math.random().toString(36).slice(2, 7); while (used.has(i)); used.add(i); return i; };
  const copied = allTopics().map(tp => ({ tp, ...topicToCourse(tp, nid) }));
  let cl = 0, ca = 0, cs = 0;
  for (const { tp, topic, skipped } of copied) {
    cs += skipped;
    for (const l of topic.lessons) { cl++; l.acts.forEach((a, i) => { ca++; play(`chép ${tp.id} · ${l.title} #${i + 1}`, a); }); }
  }
  for (let i = 0; i < copied.length; i += 30) await round(`chép chủ đề ${i + 1}–${Math.min(i + 30, copied.length)}`, { name: 'Chép', icon: '📚', grade: 2, color: '#5b7cfa', topics: copied.slice(i, i + 30).map(x => x.topic) });
  console.log(`Lấy bài có sẵn: ${cl} bài, ${ca} hoạt động, ${cs} phần chưa chép được.`);
}
// compressed file, a file of one topic into that topic / added at the end, a file of two topics into one topic
{
  const { packXlsx } = await import('../js/xlsx.js');
  const { courseSheets, mergeTopics, diffCourse } = await import('../js/course-xlsx.js');
  const a1 = courseTemplates()[0].course, small = courseToXlsx(a1).length;
  const packed = await packXlsx(courseSheets(a1));
  xn++;
  if (packed.length > small / 3) fail('Excel nén', `${packed.length} byte (không nén ${small})`);
  if (shape(cleanCourse(readCourse(await readXlsx(packed), a1).course)) !== shape(cleanCourse(a1))) fail('Excel nén', 'đọc lại khác');
  const k = 3, tp = a1.topics[k];
  const one = readCourse(await readXlsx(await packXlsx(courseSheets(a1, [tp.id]))));
  xn++;
  if (one.errors.length || one.course.topics.length !== 1) fail('Excel một chủ đề', one.errors.map(e => e.msg).join(' / ') || `${one.course.topics.length} chủ đề`);
  else {
    one.course.topics[0].lessons[0].title += ' (sửa)';
    const m = mergeTopics({ ...a1, topics: a1.topics.map((x, i) => (i === k ? { ...x, tests: ['de-1'] } : x)) }, one.course, k);
    const d = m.course && diffCourse(m.part.old, m.part.now);
    if (m.error || m.course.topics.length !== a1.topics.length || m.course.topics[k].id !== tp.id || m.course.topics[k].tests[0] !== 'de-1' || d.change !== 1 || d.add || d.drop.length
      || shape(cleanCourse({ ...m.course, topics: m.course.topics.filter((_, i) => i !== k) })) !== shape(cleanCourse({ ...a1, topics: a1.topics.filter((_, i) => i !== k) })))
      fail('Excel nhập vào chủ đề', m.error || JSON.stringify(d));
    const add = mergeTopics({ ...a1, topics: a1.topics.slice(0, 5) }, one.course);
    const ids = add.course ? add.course.topics.flatMap(x => [x.id, ...x.lessons.map(l => l.id)]) : [];
    if (add.error || add.course.topics.length !== 6 || new Set(ids).size !== ids.length) fail('Excel thêm chủ đề', add.error || 'mã trùng');
    const two = readCourse(await readXlsx(courseToXlsx(a1, [a1.topics[1].id, a1.topics[2].id])));
    if (!mergeTopics(a1, two.course, 0).error) fail('Excel nhập 2 chủ đề vào 1', 'không báo lỗi');
    if (!mergeTopics(a1, a1, null).error) fail('Excel thêm quá 30 chủ đề', 'không báo lỗi');
  }
}
console.log(`Excel: ${xn} lần thử.`);

// PowerPoint (THIET-KE-POWERPOINT.md): every topic makes slides that stay on the slide, with well-formed parts, the right
// answer marked, no answers in the file when she wants none, and the same slides each time
const { buildDeck, TEMPLATES } = await import('../js/course-pptx.js');
const { pptxParts } = await import('../js/pptx.js');
const wellFormed = x => { const st = [], re = /<(\/?)([\w:]+)((?:\s+[\w:]+="[^"<]*")*)\s*(\/?)>|<\?[^>]*\?>|<|&(?!(?:amp|lt|gt|quot);)/g; let m;
  while ((m = re.exec(x))) { if (m[0].startsWith('<?')) continue; if (!m[2]) return `ký tự lạ ở ${m.index}`; if (m[1]) { if (st.pop() !== m[2]) return `đóng sai </${m[2]}>`; } else if (!m[4]) st.push(m[2]); }
  return st.length ? `chưa đóng <${st.pop()}>` : ''; };
let pn = 0;
const odd = { id: 't9', name: 'Chủ đề <b> & "lạ"', lessons: [{ id: 'l1', title: 'Dài', acts: [
  { t: 'read', title: 'Dài', text: `${'Một câu khá dài để kiểm tra việc chia trang. '.repeat(60)}\n${'từ '.repeat(500)}`, qs: [{ q: 'a < b & c?', a: ['đúng'.repeat(30), 'sai'] }] },
  { t: 'pairs', title: '', pairs: Array.from({ length: 24 }, (_, i) => [`vế trái khá là dài số ${i}`, 'x'.repeat(i * 4 + 1)]) }, { t: 'quiz', qs: [] }, { t: 'game', kind: 'mtable', p: {} }] }] };
for (const [what, c, tp] of [...courseTemplates().flatMap(x => x.course.topics.map(tp => [x.id, x.course, tp])), ['mẫu', SAMPLE, SAMPLE.topics[0]], ['mọi loại', every, every.topics[1]], ['chữ lạ', every, odd]]) {
  for (const answers of ['after', 'end', 'no']) {
    pn++;
    const where = `PowerPoint ${what} · ${tp.name} · ${answers}`, o = { answers, tpl: TEMPLATES[pn % TEMPLATES.length].id, max: pn % 2 ? 5 : 0 }, d = buildDeck(c, tp, o);
    if (d.empty) { fail(where, 'không có slide'); continue; }
    if (JSON.stringify(d.slides) !== JSON.stringify(buildDeck(c, tp, o).slides)) fail(where, 'hai lần ra khác nhau');
    d.slides.forEach((s, i) => { for (const b of s.boxes) { const h = b.table ? b.table.rowH * b.table.rows.length : b.h;
      if (!(b.x >= 0 && b.y >= 0 && b.x + b.w <= 960.5 && b.y + h <= 540.5 && b.size >= 9)) fail(where, `slide ${i + 1} · ${b.name}: ra ngoài slide hoặc chữ quá nhỏ (${b.size})`); } });
    const marked = d.slides.filter(s => s.boxes.some(b => /^✓ /.test(b.paras?.[0] || ''))).length, asked = d.slides.filter(s => s.boxes.some(b => b.name === 'Number')).length;
    if (answers === 'no' ? marked : marked * 2 !== asked) fail(where, `${asked} slide câu hỏi, ${marked} slide có đáp án`);
    for (const [name, data] of pptxParts(d)) { const e = wellFormed(new TextDecoder().decode(data)); if (e) { fail(where, `${name}: ${e}`); break; } }
  }
}
{ // the answer slide marks the right answer; the notes name its letter; the long text keeps every word
  const d = buildDeck(every, { id: 'q', name: 'q', lessons: [{ id: 'q', title: 'q', acts: [OWN[0]] }] });
  OWN[0].qs.forEach((q, i) => { const s = d.slides[3 + i * 2], m = s.boxes.find(b => /^✓ /.test(b.paras[0])).paras[0].slice(2); if (m.slice(3) !== q.a[0] || d.slides[2 + i * 2].notes !== `Đáp án: ${m}`) fail('PowerPoint đáp án', `${q.q}: ${m}`); });
  const words = buildDeck(every, odd).slides.filter(s => s.label === 'Bài đọc').flatMap(s => s.boxes[1].paras).join(' ').split(/\s+/).length, want = odd.lessons[0].acts[0].text.trim().split(/\s+/).length;
  if (words !== want) fail('PowerPoint bài đọc dài', `${words} từ, đúng ra ${want}`);
}
console.log(`PowerPoint: ${pn} lần thử.`);
console.log(bad ? `${bad} lỗi / ${n} màn` : `Tất cả ${n} màn đều ổn: ${CATALOG.length} trò có sẵn, ${OWN.length} hoạt động mẫu, ${tl} bài của các chương trình mẫu.`);
process.exit(bad ? 1 : 0);
