// A teacher's course <-> an Excel file (THIET-KE-NHAP-XUAT-EXCEL.md). No DOM here, so tools/ can run it in Node.
// Sheet "Chương trình": course name / icon / grade at the top, then one row per item under the column titles
// A Chủ đề · B Bài · C Hoạt động · D Nội dung · E Đúng / Vế phải · F–H Sai 1–3 · I Hình · J Tùy chọn · K Mã (hidden).
// An empty A / B / C cell means "the same as the row above". K keeps the topic and lesson ids ("t1/b3") so a file
// sent back keeps every lesson (and the kids' stars). readCourse checks every row and says what is wrong where.
import { writeXlsx, colName } from './xlsx.js';
import { CATALOG, catalogOf, gameValues } from './school/course-kit.js';
import { gradeName, parseGrade, PRE, UNI } from './school/index.js';

const SHEET = 'Chương trình', HELP = 'Hướng dẫn', IDS = 'Mã';
const HEAD = ['Chủ đề', 'Bài', 'Hoạt động', 'Nội dung', 'Đúng / Vế phải', 'Sai 1', 'Sai 2', 'Sai 3', 'Hình', 'Tùy chọn', 'Mã (đừng sửa)'];
const WIDTH = [24, 26, 14, 52, 26, 18, 18, 18, 7, 30, 9, 46];
// the kinds of activity as written in column C: [key, Vietnamese, English]
const KINDS = [['quiz', 'Trắc nghiệm', 'Quiz'], ['read', 'Bài đọc', 'Reading'], ['words', 'Xếp câu', 'Sentences'], ['steps', 'Xếp bước', 'Steps'],
  ['pairs', 'Nối cặp', 'Pairs'], ['groups', 'Chia nhóm', 'Groups'], ['speak', 'Luyện nói', 'Speaking'], ['game', 'Trò có sẵn', 'Game']];
const LIM = { topics: 30, lessons: 40, acts: 5, quiz: 40, readQs: 8, words: 20, steps: 8, pairs: 24, groups: 3, groupWords: 15, speak: 12, bytes: 800 * 1024 };
const ID = /^[a-z0-9]{1,10}$/;
const GRADES = [PRE, ...Array.from({ length: 12 }, (_, i) => i + 1), UNI];

const norm = s => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
// compare words the way a person means them: no case, no accents, single spaces
const key = s => norm(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ');
const kindOf = s => { const k = key(String(s).replace(/^\d+\s*[.)]?\s*/, '')); return KINDS.find(x => x.slice(1).some(n => key(n) === k))?.[0] || null; };
const kindName = k => KINDS.find(x => x[0] === k)[1];
const gradeText = g => gradeName(g)[0];
const gradeOf = s => { const k = key(s); if (!k) return null; if (/^(mam non|mau giao|preschool)$/.test(k)) return PRE; return parseGrade(s); };

// ───── game settings in words ─────
// a value's label; two values with the same label get the value in brackets: "ch hay tr [chtr3]"
const optLabel = (f, v) => {
  const o = f.opts.find(x => x[0] === v);
  if (!o) return String(v);
  const same = f.opts.filter(x => key(x[1][0]) === key(o[1][0])).length > 1;
  return same ? `${o[1][0]} [${o[0]}]` : o[1][0];
};
const optFind = (f, text) => {
  const m = /\[([^\]]+)\]\s*$/.exec(text);
  if (m) { const o = f.opts.find(x => String(x[0]) === m[1].trim()); if (o) return o; }
  const k = key(text);
  return f.opts.find(x => key(x[1][0]) === k) || f.opts.find(x => key(x[1][1]) === k) || f.opts.find(x => key(String(x[0])) === k) || null;
};
const gameOpts = (c, p) => { const v = gameValues(c, p); return c.fields.map(f => `${f.label[0]}: ${f.type === 'multi' ? v[f.key].map(x => optLabel(f, x)).join('; ') : optLabel(f, v[f.key])}`); };

// ───── course -> rows ─────
const qRow = q => [q.q, q.a[0] ?? '', q.a[1] ?? '', q.a[2] ?? '', q.a[3] ?? '', q.pic || ''];
// the rows of one activity, columns D..J
function actRows(a) {
  const j = list => list.filter(Boolean).join('\n');
  switch (a.t) {
    case 'quiz': return (a.qs.length ? a.qs : [{ q: '', a: [] }]).map((q, i) => [...qRow(q), i ? '' : `Số câu mỗi lượt: ${a.n || 5}`]);
    case 'read': return [[a.text, '', '', '', '', a.emoji || '', j([a.title && `Tiêu đề: ${a.title}`, `Ngôn ngữ: ${a.lang === 'en' ? 'English' : 'Tiếng Việt'}`])],
      ...a.qs.map(q => [...qRow(q), ''])];
    case 'order': return (a.list.length ? a.list : ['']).map((s, i) => [s, '', '', '', '', '', i ? '' : `Ngôn ngữ: ${a.lang === 'en' ? 'English' : 'Tiếng Việt'}`]);
    case 'pairs': return (a.pairs.length ? a.pairs : [['', '']]).map((p, i) => [p[0], p[1], '', '', '', '', i || !a.title ? '' : `Tiêu đề: ${a.title}`]);
    case 'groups': return a.groups.map(g => [g.name, g.words.join(', '), '', '', '', '', '']);
    case 'speak': return (a.lines.length ? a.lines : [{ s: '' }]).map((x, i) => [x.s, x.vi || '', '', '', '', x.pic || '',
      i ? '' : j([`Cách: ${a.mode === 'read' ? 'Đọc to' : 'Nói theo'}`, a.title && `Tiêu đề: ${a.title}`])]);
    case 'game': { const c = catalogOf(a.kind); return [[c ? c.name[0] : a.kind, '', '', '', '', '', c ? j(gameOpts(c, a.p)) : '']]; }
    default: return [];
  }
}
const actKind = a => (a.t === 'order' ? (a.mode === 'steps' ? 'steps' : 'words') : a.t);
// the rows of the sheet "Chương trình" (with styles)
function courseRows(c) {
  const rows = [
    [{ v: `${SHEET.toUpperCase()}: sửa nội dung ở đây. Cách điền từng cột: xem sheet "${HELP}".`, s: 'note' }],
    [{ v: 'Tên môn', s: 'bold' }, { v: c.name, s: 'meta' }],
    [{ v: 'Biểu tượng', s: 'bold' }, { v: c.icon, s: 'meta' }],
    [{ v: 'Lớp', s: 'bold' }, { v: gradeText(c.grade), s: 'meta' }],
    [],
    HEAD.map(h => ({ v: h, s: 'head' })),
  ];
  for (const tp of c.topics) {
    let first = true;
    const tpCell = () => (first ? `${tp.icon ? `${tp.icon} ` : ''}${tp.name}` : '');
    if (!tp.lessons.length) { rows.push([{ v: tpCell(), s: 'bold' }, '', '', '', '', '', '', '', '', '', `${tp.id}/`]); continue; }
    for (const l of tp.lessons) {
      let firstL = true;
      const acts = l.acts.length ? l.acts : [null];
      for (const a of acts) {
        const ar = a ? actRows(a) : [['', '', '', '', '', '', '']];
        ar.forEach((d, i) => {
          const ids = firstL ? `${first ? tp.id : ''}/${l.id}` : '';
          rows.push([{ v: tpCell(), s: 'bold' }, { v: firstL ? l.title : '', s: 'bold' }, i === 0 && a ? kindName(actKind(a)) : '',
            ...d.map(x => ({ v: x, s: 'wrap' })), ids]);
          first = false; firstL = false;
        });
      }
    }
  }
  return rows;
}
const programSheet = (rows, last) => ({
  name: SHEET, rows, freeze: 7, cols: WIDTH.slice(0, Math.max(11, last || 0)).map((w, k) => ({ w, hidden: k === 10 })),
  validations: [{ sqref: 'C7:C2000', list: KINDS.map(k => k[1]), title: 'Hoạt động', error: `Chọn một loại trong danh sách: ${KINDS.map(k => k[1]).join(', ')}.` },
    { sqref: 'B4', list: GRADES.map(gradeText), title: 'Lớp', error: 'Chọn lớp trong danh sách.' }],
});

// ───── the help sheet ─────
function helpSheet() {
  const H = (v) => [{ v, s: 'head' }, { v: '', s: 'head' }];
  const B = (a, b) => [{ v: a, s: 'bold' }, { v: b, s: 'wrap' }];
  const rows = [
    [{ v: 'HƯỚNG DẪN ĐIỀN FILE CHƯƠNG TRÌNH MÔN HỌC', s: 'bold' }],
    [{ v: `Sửa nội dung ở sheet "${SHEET}", rồi vào trang của môn bấm "Nhập Excel". Trang kiểm tra từng dòng và báo lỗi nếu có; chỉ lưu khi file không còn lỗi.`, s: 'wrap' }],
    [{ v: 'File có thể là cả môn hoặc chỉ vài chủ đề. File một chủ đề: nút "⬆ Excel" ở chủ đề đó để thay nội dung chủ đề; "Thêm chủ đề từ Excel" để thêm chủ đề mới vào cuối môn. Sửa ít thì tải ít: file ngắn, AI đọc nhanh và ít nhầm.', s: 'wrap' }],
    [],
    H('Cách sắp xếp'),
    B('Trên cùng', 'Tên môn, Biểu tượng (một emoji), Lớp (Mầm non, Lớp 1 … Lớp 12, Sinh viên).'),
    B('Mỗi dòng', 'Một mục: một câu hỏi, một cặp, một câu, một nhóm hoặc một trò. Dòng trống được bỏ qua.'),
    B('Cột A Chủ đề', 'Ghi tên khi bắt đầu chủ đề mới; để trống = vẫn chủ đề ở trên. Biểu tượng viết trước tên: "👋 Unit 1 – Greetings".'),
    B('Cột B Bài', 'Ghi tên khi bắt đầu bài mới trong chủ đề; để trống = vẫn bài ở trên.'),
    B('Cột C Hoạt động', `Chọn trong ô có sẵn khi bắt đầu hoạt động mới của bài; để trống = vẫn hoạt động ở trên. Mỗi bài 1–${LIM.acts} hoạt động, học sinh chơi lần lượt.`),
    B('Cột J Tùy chọn', 'Ghi ở dòng đầu của hoạt động, mỗi tùy chọn một dòng trong ô (Alt+Enter) hoặc cách nhau dấu |, dạng "Tên: giá trị".'),
    B('Cột K Mã', 'Cột ẩn, trang tự ghi để học sinh giữ sao của bài cũ. Đừng sửa. Bài mới không cần mã; chép dòng để nhân bản một bài thì bài sau tự được mã mới.'),
    [],
    H('Từng loại hoạt động'),
    B('Trắc nghiệm', 'Mỗi dòng một câu hỏi. D: câu hỏi · E: đáp án đúng · F–H: 1 đến 3 đáp án sai · I: hình (emoji, không bắt buộc).\nJ: "Số câu mỗi lượt: 5" (mỗi lần chơi lấy ngẫu nhiên bấy nhiêu câu, 1–20).'),
    B('Bài đọc', 'Dòng đầu: D là cả đoạn văn (xuống dòng bằng Alt+Enter), I là hình. Các dòng sau: câu hỏi như Trắc nghiệm (D câu hỏi, E đúng, F–H sai), 1–8 câu.\nJ: "Tiêu đề: …" và "Ngôn ngữ: English" hoặc "Ngôn ngữ: Tiếng Việt" (English thì nút 🔊 đọc giọng tiếng Anh).'),
    B('Xếp câu', 'Mỗi dòng một câu ở cột D; học sinh xếp các từ thành câu. J: "Ngôn ngữ: English" hoặc "Tiếng Việt".'),
    B('Xếp bước', 'Mỗi dòng một bước ở cột D, viết theo đúng thứ tự (2–8 bước); học sinh xếp lại. J: "Ngôn ngữ: English" hoặc "Tiếng Việt".'),
    B('Nối cặp', 'Mỗi dòng một cặp: D vế trái, E vế phải (2–24 cặp). J: "Tiêu đề: …" (không bắt buộc).'),
    B('Chia nhóm', 'Mỗi dòng một nhóm (2–3 nhóm): D tên nhóm, E các từ cách nhau dấu phẩy (tối đa 15 từ).'),
    B('Luyện nói', 'Tiếng Anh. Mỗi dòng một câu (1–12 câu): D câu tiếng Anh, E nghĩa tiếng Việt (không bắt buộc), I hình (emoji, không bắt buộc).\nJ: "Cách: Nói theo" (nghe câu mẫu rồi nhấn giữ 🎤 nói theo) hoặc "Cách: Đọc to" (đọc to lần lượt từng câu, chạm 🎤 một lần, tự dừng khi im lặng; hợp với câu dài); "Tiêu đề: …" (không bắt buộc). Máy tô xanh từ nghe rõ; bản ghi gửi cho phụ huynh / cô nghe.'),
    B('Trò có sẵn', 'Một dòng: D tên trò (danh sách bên dưới), J các tùy chọn của trò. Tùy chọn không ghi thì dùng giá trị mặc định. Chọn nhiều giá trị thì cách nhau dấu chấm phẩy ;'),
    [],
    H('Giới hạn'),
    B('Cả môn', `Tối đa ${LIM.topics} chủ đề, ${LIM.lessons} bài mỗi chủ đề, ${LIM.acts} hoạt động mỗi bài, 800 KB.`),
    B('Độ dài', 'Câu hỏi 300 ký tự (Bài đọc 200), đáp án 120, đoạn văn 3000, vế nối cặp 80, câu luyện nói 300 (nghĩa 200), tên chủ đề 80, tên bài 120.'),
    [],
    H('Các trò có sẵn và tùy chọn'),
  ];
  for (const c of CATALOG) {
    const subj = { toan: 'Toán', tv: 'Tiếng Việt', ta: 'Tiếng Anh' }[c.s] || '';
    const d = gameValues(c, {});
    rows.push(B(`${c.icon} ${c.name[0]}`, `${subj}. ${c.fields.map(f => `${f.label[0]}${f.type === 'multi' ? ' (chọn nhiều)' : ''}: ${f.opts.map(o => optLabel(f, o[0])).join(' | ')}. Mặc định: ${
      f.type === 'multi' ? d[f.key].map(x => optLabel(f, x)).join('; ') : optLabel(f, d[f.key])}`).join('\n')}`));
  }
  rows.push([], H('Lời dặn cho AI (chép đoạn này cùng tài liệu của cô)'),
    [{ v: '', s: 'bold' }, { v: `Bạn là trợ lý soạn bài. Đọc tài liệu đính kèm (Word / PowerPoint / PDF) và điền nội dung bài học vào sheet "${SHEET}" của file Excel này.
Làm đúng các quy tắc ở sheet "${HELP}": giữ nguyên tên cột và vị trí cột, không thêm cột, không thêm sheet, không sửa cột K và sheet "${IDS}".
Mỗi dòng một mục; cột A chỉ ghi ở dòng bắt đầu chủ đề, cột B chỉ ghi ở dòng bắt đầu bài, cột C chỉ ghi ở dòng bắt đầu hoạt động và chỉ dùng đúng tên loại: ${KINDS.map(k => k[1]).join(', ')}.
Mỗi bài 1–5 hoạt động. Trắc nghiệm luôn có 1 đáp án đúng (cột E) và 1–3 đáp án sai (cột F–H). Chỉ dùng tên trò và tùy chọn có trong danh sách "Các trò có sẵn".
Tự viết câu hỏi và đáp án dựa trên nội dung tài liệu; trả lại đúng file .xlsx này.`, s: 'wrap' }]);
  return { name: HELP, rows, cols: [{ w: 30 }, { w: 110 }] };
}
const idsSheet = (c, part) => ({ name: IDS, hidden: true, rows: [['Môn', c.id || ''], ['Xuất lúc', new Date().toISOString()], ['Mẫu', 'sakejino-course-1'],
  ...(part ? [['Chủ đề', c.topics.map(tp => tp.id).join(' ')]] : [])] });

// The sheets of a course's Excel file; ids: only these topics (a file of a few topics or of one)
export function courseSheets(c, ids = null) {
  const part = Array.isArray(ids) && ids.length < c.topics.length;
  const cc = part ? { ...c, topics: c.topics.filter(tp => ids.includes(tp.id)) } : c;
  return [programSheet(courseRows(cc)), helpSheet(), idsSheet(cc, part)];
}
export const courseToXlsx = (c, ids) => writeXlsx(courseSheets(c, ids));

// A new empty form with one example lesson for every kind of activity (our own content)
export const SAMPLE = {
  name: 'Môn mới', icon: '📘', grade: 2, topics: [{
    id: '', name: 'Chủ đề mẫu: Con vật quanh em', icon: '🐾', lessons: [
      { id: '', title: 'Bài 1. Trắc nghiệm và nối cặp', acts: [
        { t: 'quiz', n: 2, qs: [{ q: 'Con gì kêu "meo meo"?', pic: '🐱', a: ['con mèo', 'con chó', 'con gà'] }, { q: 'Con gì có cái vòi dài?', pic: '🐘', a: ['con voi', 'con hổ', 'con thỏ', 'con khỉ'] }] },
        { t: 'pairs', title: 'Con vật – tiếng kêu', pairs: [['con chó', 'gâu gâu'], ['con gà', 'ò ó o'], ['con vịt', 'cạp cạp']] }] },
      { id: '', title: 'Bài 2. Đọc và xếp câu', acts: [
        { t: 'read', title: 'Chú mèo Mướp', emoji: '🐈', lang: 'vi', text: 'Nhà em có chú mèo tên là Mướp.\nMướp có bộ lông vằn và đôi mắt tròn xoe.\nBuổi tối, Mướp nằm cạnh bếp cho ấm.',
          qs: [{ q: 'Chú mèo tên là gì?', pic: '', a: ['Mướp', 'Mun', 'Miu'] }, { q: 'Buổi tối Mướp nằm ở đâu?', pic: '', a: ['cạnh bếp', 'trên cây', 'ngoài sân'] }] },
        { t: 'order', mode: 'words', lang: 'vi', list: ['Chú mèo đang ngủ.', 'Em cho gà ăn thóc.'] }] },
      { id: '', title: 'Bài 3. Xếp bước và chia nhóm', acts: [
        { t: 'order', mode: 'steps', lang: 'vi', list: ['Rửa sạch bát của cún.', 'Đổ thức ăn vào bát.', 'Đặt bát xuống cho cún ăn.'] },
        { t: 'groups', groups: [{ name: 'Sống dưới nước', words: ['cá', 'tôm', 'cua'] }, { name: 'Sống trên cạn', words: ['mèo', 'chó', 'gà'] }] }] },
      { id: '', title: 'Bài 4. Trò có sẵn và luyện nói', acts: [{ t: 'game', kind: 'mtable', p: {} }, { t: 'quiz', n: 1, qs: [{ q: 'In English, "con mèo" is …', pic: '🐱', a: ['cat', 'dog'] }] },
        { t: 'speak', mode: 'say', title: '', lines: [{ s: 'I have a cat.', vi: 'Tôi có một con mèo.', pic: '🐱' }, { s: 'The dog is big.', vi: 'Con chó to.', pic: '🐶' }] }] },
    ], tests: [],
  }],
};
export const sampleXlsx = () => courseToXlsx(SAMPLE);
export const sampleSheets = () => courseSheets(SAMPLE);

// ───── rows -> course, with the errors ─────
const say = {
  noSheet: `Không thấy dòng tiêu đề cột (Chủ đề | Bài | Hoạt động | …). Hãy dùng file tải từ trang (nút Tải về Excel hoặc Tải file mẫu).`,
};
// options of column J: "Name: value" per line or between |; bare words allowed for a few
const optsOf = s => norm(s).split(/\n|\s\|\s|\|/).map(x => x.trim()).filter(Boolean).map(x => { const k = x.indexOf(':'); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : ['', x]; });
const LANG = s => { const k = key(s); return /^(english|tieng anh|en|anh)$/.test(k) ? 'en' : /^(tieng viet|vietnamese|vi|viet)$/.test(k) ? 'vi' : null; };

// book: readXlsx result; old: the course being replaced (to keep tests and say what changes), or null
export function readCourse(book, old = null) {
  const errors = [];
  const sh = book.sheets.find(s => key(s.name) === key(SHEET)) || book.sheets.find(s => !s.hidden) || book.sheets[0];
  const rows = (sh?.rows || []).map(r => Array.from({ length: 11 }, (_, k) => norm(r[k])));
  const bad = (r, c, msg) => errors.push({ r: r + 1, c, msg });
  const head = rows.findIndex(r => key(r[0]) === key('Chủ đề') && key(r[2]).startsWith(key('Hoạt động')));
  const src = (book.sheets.find(s => key(s.name) === key(IDS))?.rows || []).find(r => key(r[0]) === 'mon')?.[1] || '';
  if (head < 0) { errors.push({ r: 0, c: '', msg: say.noSheet }); return { course: null, errors, sheet: sh?.name, src }; }

  // the subject's name, icon and grade above the titles
  const meta = {};
  rows.slice(0, head).forEach((r, i) => { const k = key(r[0]); if (k) meta[k] = { v: r[1], r: i }; });
  const name = meta['ten mon']?.v || '';
  if (!name) bad(meta['ten mon']?.r ?? 1, 'B', 'Chưa có tên môn (ô bên phải "Tên môn").');
  else if (name.length > 60) bad(meta['ten mon'].r, 'B', 'Tên môn dài quá 60 ký tự.');
  const icon = meta['bieu tuong']?.v || old?.icon || '📘';
  if (icon.length > 16) bad(meta['bieu tuong'].r, 'B', 'Biểu tượng chỉ một emoji.');
  let grade = old?.grade ?? 2;
  if (meta['lop']?.v) { const g = gradeOf(meta['lop'].v); if (g == null) bad(meta['lop'].r, 'B', `"${meta['lop'].v}" không phải lớp (Mầm non, Lớp 1 … Lớp 12, Sinh viên).`); else grade = g; }

  // walk the rows: topics, lessons, activities (each activity keeps its rows for the checks below)
  const topics = [], used = new Set(), kept = id => (ID.test(id) && !used.has(id) ? (used.add(id), id) : '');
  let tp = null, ls = null, act = null;
  for (let r = head + 1; r < rows.length; r++) {
    const c = rows[r];
    if (c.slice(0, 10).every(x => !x)) continue;
    const [tid, lid] = c[10].split('/');
    if (c[0]) {
      const words = c[0].split(/\s+/), hasIcon = words.length > 1 && !/[\p{L}\p{N}]/u.test(words[0]);
      tp = { id: kept(tid || ''), name: hasIcon ? words.slice(1).join(' ') : c[0], icon: hasIcon ? words[0] : '📗', lessons: [], r };
      if (tp.name.length > 80) bad(r, 'A', 'Tên chủ đề dài quá 80 ký tự.');
      if (hasIcon && tp.icon.length > 16) bad(r, 'A', 'Biểu tượng chủ đề chỉ một emoji.');
      topics.push(tp); ls = null; act = null;
    }
    if (c[1]) {
      if (!tp) { bad(r, 'A', 'Bài này chưa thuộc chủ đề nào: ghi tên chủ đề ở cột A (dòng này hoặc một dòng ở trên).'); tp = { id: '', name: 'Chủ đề', icon: '📗', lessons: [], r }; topics.push(tp); }
      ls = { id: kept(lid || ''), title: c[1], acts: [], r };
      if (c[1].length > 120) bad(r, 'B', 'Tên bài dài quá 120 ký tự.');
      tp.lessons.push(ls); act = null;
    }
    if (c[2]) {
      const k = kindOf(c[2]);
      if (!k) { bad(r, 'C', `"${c[2]}" không phải loại hoạt động. Chọn trong ô có sẵn: ${KINDS.map(x => x[1]).join(', ')}.`); act = { k: null, rows: [], r }; }
      else if (!ls) { bad(r, 'B', 'Hoạt động này chưa thuộc bài nào: ghi tên bài ở cột B.'); act = { k: null, rows: [], r }; }
      else { act = { k, rows: [], r }; ls.acts.push(act); }
    }
    if (c.slice(3, 10).some(Boolean)) {
      if (!act) { if (c[1] || c[0]) bad(r, 'C', 'Chưa chọn loại hoạt động ở cột C.'); else bad(r, 'C', 'Dòng này chưa thuộc hoạt động nào: chọn loại ở cột C.'); continue; }
      act.rows.push({ r, c });
    }
  }
  if (!topics.length) bad(head + 1, 'A', 'File chưa có chủ đề nào.');
  if (topics.length > LIM.topics) bad(topics[LIM.topics].r, 'A', `Quá ${LIM.topics} chủ đề.`);

  // each activity: its rows into the shape the editor and the server use
  const build = a => {
    const first = a.rows[0], rs = a.rows;
    const nm = kindName(a.k);
    const empty = (row, cols, why) => cols.forEach(k => { if (row.c[k]) bad(row.r, colName(k), why || `Cột ${colName(k)} không dùng cho ${nm}.`); });
    const long = (row, k, n, what) => { if (row.c[k].length > n) bad(row.r, colName(k), `${what} dài quá ${n} ký tự.`); };
    const opts = (row, names) => {   // column J of the first row -> { name: value }
      const out = {};
      if (!row) return out;
      for (const [n, v] of optsOf(row.c[9])) {
        const k = names.find(x => x.keys.some(y => key(y) === key(n)) || (!n && x.bare && x.bare(v)));
        if (!k) { bad(row.r, 'J', `"${n ? `${n}: ${v}` : v}" không phải tùy chọn của ${nm}${names.length ? ` (dùng: ${names.map(x => `${x.keys[0]}: …`).join(', ')})` : ''}.`); continue; }
        out[k.id] = n ? v : k.bare(v);
      }
      return out;
    };
    rs.slice(1).forEach(row => { if (row.c[9]) bad(row.r, 'J', 'Tùy chọn chỉ ghi ở dòng đầu của hoạt động.'); });
    const question = (row, qlen) => {
      const q = row.c[3], a = [row.c[4], ...row.c.slice(5, 8).filter(Boolean)];
      if (!q) bad(row.r, 'D', 'Chưa có câu hỏi (cột D).');
      else long(row, 3, qlen, 'Câu hỏi');
      if (!row.c[4]) bad(row.r, 'E', 'Chưa có đáp án đúng (cột E).');
      if (a.length < 2) bad(row.r, 'F', 'Cần ít nhất 1 đáp án sai (cột F).');
      if (!row.c[5] && (row.c[6] || row.c[7])) bad(row.r, 'F', 'Đáp án sai ghi từ cột F trước.');
      a.forEach((x, i) => { if (x.length > 120) bad(row.r, colName(4 + i), 'Đáp án dài quá 120 ký tự.'); });
      if (new Set(a.map(key)).size < a.filter(Boolean).length) bad(row.r, 'E', 'Có hai đáp án giống nhau.');
      if (row.c[8].length > 16) bad(row.r, 'I', 'Hình chỉ một emoji.');
      return { q, pic: row.c[8], a: a.filter(Boolean) };
    };
    const lang = { id: 'lang', keys: ['Ngôn ngữ', 'Language'], bare: LANG };
    const title = { id: 'title', keys: ['Tiêu đề', 'Title'] };
    switch (a.k) {
      case 'quiz': {
        const o = opts(first, [{ id: 'n', keys: ['Số câu mỗi lượt', 'Số câu', 'Questions'], bare: v => (/^\d+$/.test(v) ? v : null) }]);
        let n = 5;
        if (o.n != null) { n = parseInt(o.n, 10); if (!(n >= 1 && n <= 20)) { bad(first.r, 'J', 'Số câu mỗi lượt là số từ 1 đến 20.'); n = 5; } }
        if (!rs.length) bad(a.r, 'D', 'Trắc nghiệm chưa có câu hỏi nào.');
        if (rs.length > LIM.quiz) bad(rs[LIM.quiz].r, 'D', `Trắc nghiệm tối đa ${LIM.quiz} câu.`);
        return { t: 'quiz', n, qs: rs.map(row => question(row, 300)) };
      }
      case 'read': {
        if (!first || !first.c[3]) { bad(first ? first.r : a.r, 'D', 'Dòng đầu của Bài đọc là đoạn văn (cột D).'); return null; }
        empty(first, [4, 5, 6, 7], 'Dòng đầu của Bài đọc chỉ có đoạn văn: các câu hỏi viết ở các dòng dưới.');
        long(first, 3, 3000, 'Đoạn văn');
        if (first.c[8].length > 16) bad(first.r, 'I', 'Hình chỉ một emoji.');
        const o = opts(first, [title, lang]);
        if (o.lang !== undefined && !LANG(o.lang)) bad(first.r, 'J', 'Ngôn ngữ là English hoặc Tiếng Việt.');
        if ((o.title || '').length > 120) bad(first.r, 'J', 'Tiêu đề dài quá 120 ký tự.');
        const qs = rs.slice(1);
        if (!qs.length) bad(first.r, 'D', 'Bài đọc cần ít nhất 1 câu hỏi (viết ở dòng dưới đoạn văn).');
        if (qs.length > LIM.readQs) bad(qs[LIM.readQs].r, 'D', `Bài đọc tối đa ${LIM.readQs} câu hỏi.`);
        return { t: 'read', title: o.title || '', emoji: first.c[8] || '📖', text: first.c[3], lang: LANG(o.lang || '') || 'vi', qs: qs.map(row => question(row, 200)) };
      }
      case 'words': case 'steps': {
        const o = opts(first, [lang]);
        if (o.lang !== undefined && !LANG(o.lang)) bad(first.r, 'J', 'Ngôn ngữ là English hoặc Tiếng Việt.');
        rs.forEach(row => {
          empty(row, [4, 5, 6, 7, 8]);
          if (!row.c[3]) bad(row.r, 'D', a.k === 'words' ? 'Chưa có câu (cột D).' : 'Chưa có bước (cột D).');
          long(row, 3, 200, a.k === 'words' ? 'Câu' : 'Bước');
          if (a.k === 'words' && row.c[3] && row.c[3].split(/\s+/).length < 2) bad(row.r, 'D', 'Câu cần ít nhất 2 từ để xếp.');
        });
        const max = a.k === 'words' ? LIM.words : LIM.steps, min = a.k === 'words' ? 1 : 2;
        if (rs.length < min) bad(a.r, 'D', a.k === 'words' ? 'Xếp câu chưa có câu nào.' : 'Xếp bước cần ít nhất 2 bước.');
        if (rs.length > max) bad(rs[max].r, 'D', `${nm} tối đa ${max} dòng.`);
        return { t: 'order', mode: a.k === 'steps' ? 'steps' : 'words', lang: LANG(o.lang || '') || 'vi', list: rs.map(row => row.c[3]).filter(Boolean) };
      }
      case 'pairs': {
        const o = opts(first, [title]);
        if ((o.title || '').length > 80) bad(first.r, 'J', 'Tiêu đề dài quá 80 ký tự.');
        rs.forEach(row => {
          empty(row, [5, 6, 7, 8]);
          if (!row.c[3]) bad(row.r, 'D', 'Chưa có vế trái (cột D).');
          if (!row.c[4]) bad(row.r, 'E', 'Chưa có vế phải (cột E).');
          long(row, 3, 80, 'Vế trái'); long(row, 4, 80, 'Vế phải');
        });
        if (rs.length < 2) bad(a.r, 'D', 'Nối cặp cần ít nhất 2 cặp.');
        if (rs.length > LIM.pairs) bad(rs[LIM.pairs].r, 'D', `Nối cặp tối đa ${LIM.pairs} cặp.`);
        return { t: 'pairs', title: o.title || '', pairs: rs.map(row => [row.c[3], row.c[4]]) };
      }
      case 'groups': {
        opts(first, []);
        const groups = rs.map(row => {
          empty(row, [5, 6, 7, 8]);
          const words = row.c[4].split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
          if (!row.c[3]) bad(row.r, 'D', 'Chưa có tên nhóm (cột D).');
          long(row, 3, 60, 'Tên nhóm');
          if (!words.length) bad(row.r, 'E', 'Chưa có từ nào trong nhóm (cột E, cách nhau dấu phẩy).');
          if (words.length > LIM.groupWords) bad(row.r, 'E', `Mỗi nhóm tối đa ${LIM.groupWords} từ.`);
          if (words.some(w => w.length > 80)) bad(row.r, 'E', 'Có từ dài quá 80 ký tự.');
          return { name: row.c[3], words };
        });
        if (rs.length < 2 || rs.length > LIM.groups) bad(a.r, 'D', 'Chia nhóm cần 2 hoặc 3 nhóm (mỗi nhóm một dòng).');
        return { t: 'groups', groups };
      }
      case 'speak': {
        const o = opts(first, [{ id: 'mode', keys: ['Cách', 'Cách luyện', 'How', 'Mode'] }, title]);
        let mode = 'say';
        if (o.mode !== undefined) {
          const m = key(o.mode);
          if (/^(doc to|doc|read|read aloud)$/.test(m)) mode = 'read';
          else if (!/^(noi theo|nghe roi noi theo|say|repeat)$/.test(m)) bad(first.r, 'J', 'Cách là "Nói theo" hoặc "Đọc to".');
        }
        if ((o.title || '').length > 120) bad(first.r, 'J', 'Tiêu đề dài quá 120 ký tự.');
        rs.forEach(row => {
          empty(row, [5, 6, 7]);
          if (!row.c[3]) bad(row.r, 'D', 'Chưa có câu (cột D).');
          else if (!/[A-Za-z]/.test(row.c[3])) bad(row.r, 'D', 'Luyện nói dùng câu tiếng Anh.');
          long(row, 3, 300, 'Câu'); long(row, 4, 200, 'Nghĩa');
          if (row.c[8].length > 16) bad(row.r, 'I', 'Hình chỉ một emoji.');
        });
        if (!rs.length) bad(a.r, 'D', 'Luyện nói chưa có câu nào.');
        if (rs.length > LIM.speak) bad(rs[LIM.speak].r, 'D', `Luyện nói tối đa ${LIM.speak} câu.`);
        return { t: 'speak', mode, title: o.title || '', lines: rs.map(row => ({ s: row.c[3], vi: row.c[4], pic: row.c[8] })) };
      }
      case 'game': {
        if (!first) { bad(a.r, 'D', 'Chưa có tên trò (cột D).'); return null; }
        rs.slice(1).forEach(row => bad(row.r, 'D', 'Trò có sẵn chỉ một dòng: mỗi trò là một hoạt động riêng.'));
        empty(first, [4, 5, 6, 7, 8]);
        const g = CATALOG.find(x => key(x.name[0]) === key(first.c[3]) || key(x.name[1]) === key(first.c[3]) || x.kind === key(first.c[3]));
        if (!g) { bad(first.r, 'D', `"${first.c[3]}" không phải trò có sẵn. Xem danh sách ở sheet "${HELP}".`); return null; }
        const p = {};
        for (const [n, v] of optsOf(first.c[9])) {
          const f = g.fields.find(x => key(x.label[0]) === key(n) || key(x.label[1]) === key(n) || x.key === n);
          if (!f) { bad(first.r, 'J', `"${n || v}" không phải tùy chọn của trò "${g.name[0]}" (dùng: ${g.fields.map(x => x.label[0]).join(', ')}).`); continue; }
          if (f.type === 'multi') {
            const vals = [];
            for (const piece of v.split(';').map(x => x.trim()).filter(Boolean)) {
              const o = optFind(f, piece);
              if (o) { vals.push(o[0]); continue; }
              const sub = piece.split(',').map(x => x.trim()).filter(Boolean).map(x => optFind(f, x));
              if (sub.length > 1 && sub.every(Boolean)) vals.push(...sub.map(x => x[0]));
              else bad(first.r, 'J', `${f.label[0]}: "${piece}" không có. Chọn trong: ${f.opts.map(x => optLabel(f, x[0])).join(' | ')}.`);
            }
            if (vals.length < (f.min || 1) && !errors.some(e => e.r === first.r + 1 && e.c === 'J')) bad(first.r, 'J', `${f.label[0]}: chọn ít nhất ${f.min || 1}.`);
            p[f.key] = [...new Set(vals)];
          } else {
            const o = optFind(f, v);
            if (!o) bad(first.r, 'J', `${f.label[0]}: "${v}" không có. Chọn một trong: ${f.opts.map(x => optLabel(f, x[0])).join(' | ')}.`);
            else p[f.key] = o[0];
          }
        }
        return { t: 'game', kind: g.kind, p };
      }
      default: return null;
    }
  };

  const newId = (p) => { let id; do id = p + Math.random().toString(36).slice(2, 7); while (used.has(id)); used.add(id); return id; };
  const oldTp = new Map((old?.topics || []).map(x => [x.id, x]));
  const course = {
    name, icon, grade, color: old?.color || '#5b7cfa',
    topics: topics.slice(0, LIM.topics).map(t => {
      if (t.lessons.length > LIM.lessons) bad(t.lessons[LIM.lessons].r, 'B', `Chủ đề "${t.name}" quá ${LIM.lessons} bài.`);
      return {
        id: t.id || newId('t'), name: t.name, icon: t.icon, tests: oldTp.get(t.id)?.tests || [],
        lessons: t.lessons.map(l => {
          if (l.acts.length > LIM.acts) bad(l.r, 'B', `Bài "${l.title}" có ${l.acts.length} hoạt động, tối đa ${LIM.acts}.`);
          return { id: l.id || newId('b'), title: l.title, acts: l.acts.filter(a => a.k).map(build).filter(Boolean) };
        }),
      };
    }),
  };
  if (old?.origin) course.origin = old.origin;
  if (JSON.stringify(course).length > LIM.bytes) bad(head, 'A', 'Cả môn lớn quá 800 KB: chia thành hai môn.');
  errors.sort((a, b) => a.r - b.r);
  return { course: errors.length ? null : course, draft: course, errors, sheet: sh.name, src };
}

// What saving would change against the course now: lessons added / changed / removed (by id)
export function diffCourse(old, next) {
  // the same activity written two ways (a game with or without its default settings, an empty picture) is the same
  const canon = a => { const c = a.t === 'game' && catalogOf(a.kind); return c ? { t: 'game', kind: a.kind, p: gameValues(c, a.p) }
    : a.qs ? { ...a, emoji: a.t === 'read' ? a.emoji || '📖' : a.emoji, qs: a.qs.map(q => ({ q: q.q, pic: q.pic || '', a: q.a })) } : a; };
  const flat = c => new Map((c?.topics || []).flatMap(tp => tp.lessons.map(l => [l.id, JSON.stringify({ t: l.title, a: l.acts.map(canon) })])));
  const a = flat(old), b = flat(next);
  const out = { add: 0, change: 0, same: 0, drop: [] };
  for (const [id, v] of b) { if (!a.has(id)) out.add++; else if (a.get(id) !== v) out.change++; else out.same++; }
  for (const tp of old?.topics || []) for (const l of tp.lessons) if (!b.has(l.id)) out.drop.push(l.title);
  return out;
}

// The teacher's own file again with the wrong cells in red and a column L "Lỗi" (bytes)
export const markErrors = (book, errors) => writeXlsx(markedSheets(book, errors));
export function markedSheets(book, errors) {
  const sh = book.sheets.find(s => key(s.name) === key(SHEET)) || book.sheets.find(s => !s.hidden) || book.sheets[0];
  const byRow = new Map();
  for (const e of errors) if (e.r) { const x = byRow.get(e.r) || { cols: new Set(), msgs: [] }; if (e.c) x.cols.add(e.c); x.msgs.push(e.msg); byRow.set(e.r, x); }
  const head = sh.rows.findIndex(r => key(r[0]) === key('Chủ đề'));
  const rows = sh.rows.map((r, i) => {
    const e = byRow.get(i + 1);
    const cells = Array.from({ length: 11 }, (_, k) => {
      const v = r[k] ?? '', s = e?.cols.has(colName(k)) ? 'bad' : i === head ? 'head' : k > 2 && k < 10 ? 'wrap' : k < 2 && i > head ? 'bold' : '';
      return s ? { v, s } : v;
    });
    if (i === head) cells.push({ v: 'Lỗi (trang ghi, sửa xong thì xóa cũng được)', s: 'head' });
    else if (e) cells.push({ v: e.msgs.join('\n'), s: 'bad' });
    return cells;
  });
  const ids = book.sheets.find(s => key(s.name) === key(IDS));
  return [{ ...programSheet(rows, 12), cols: WIDTH.map((w, k) => ({ w, hidden: k === 10 })) }, helpSheet(), { name: IDS, hidden: true, rows: ids?.rows || [] }];
}

// A file's topics into a course: at = index of the one topic it replaces, or null to add them at the end.
// The replaced topic keeps its id and pinned tests; an id the rest of the course already uses gets a new one.
// -> { course, part: { old, now } (the topics before / after, for diffCourse) } or { error }
export function mergeTopics(old, file, at = null) {
  const tps = file.topics;
  if (at != null && tps.length !== 1) return { error: `File này có ${tps.length} chủ đề. Nhập vào một chủ đề thì file chỉ được có đúng 1 chủ đề; file nhiều chủ đề hãy dùng "Nhập Excel" của cả môn hoặc "Thêm chủ đề từ Excel".` };
  if (at == null && old.topics.length + tps.length > LIM.topics) return { error: `Môn chỉ có tối đa ${LIM.topics} chủ đề (đang có ${old.topics.length}, file có ${tps.length}).` };
  const into = at != null ? old.topics[at] : null;
  const used = new Set(old.topics.filter(tp => tp !== into).flatMap(tp => [tp.id, ...tp.lessons.map(l => l.id)]));
  if (into) used.add(into.id);
  const fresh = (id, p) => { if (id && ID.test(id) && !used.has(id)) { used.add(id); return id; } let n; do n = p + Math.random().toString(36).slice(2, 7); while (used.has(n)); used.add(n); return n; };
  const now = tps.map(tp => ({ ...tp, id: into ? into.id : fresh(tp.id, 't'), tests: into ? into.tests || [] : [], lessons: tp.lessons.map(l => ({ ...l, id: fresh(l.id, 'b') })) }));
  const topics = into ? old.topics.map(tp => (tp === into ? now[0] : tp)) : [...old.topics, ...now];
  const course = { ...old, topics };
  if (JSON.stringify({ name: course.name, topics }).length > LIM.bytes) return { error: 'Cả môn sẽ lớn quá 800 KB: chia thành hai môn.' };
  return { course, part: { old: { topics: into ? [into] : [] }, now: { topics: now } } };
}
