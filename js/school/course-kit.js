// Teachers' own courses (THIET-KE-CHUONG-TRINH.md): the ready-made games a teacher may put in a lesson, each with a
// few settings in plain words, and how a course lesson becomes a playable lesson (the same shape as school/index.js).
// Every setting value here is one the built-in lessons already use (tools/kiem-tra-man.mjs plays them all).
import { SPELL_SETS } from '../games/vspell.js';
import { SORT3 } from '../games/vsort.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const opt = (v, vi, en = vi) => [v, [vi, en]];
const ROUNDS = { key: 'rounds', label: ['Số lượt', 'Rounds'], type: 'one', opts: [2, 3, 4, 5, 6].map(n => opt(n, String(n))), def: 4 };
const UNITS = [...range(1, 16).map(n => opt(n, `Lớp 2 · đến Unit ${n}`, `Grade 2 · up to Unit ${n}`)),
  ...range(0, 20).map(n => opt(100 + n, n ? `Lớp 3 · đến Unit ${n}` : 'Lớp 3 · Starter', n ? `Grade 3 · up to Unit ${n}` : 'Grade 3 · Starter'))];

// subject: 'toan' | 'tv' | 'ta'; fields: settings; make(v) -> { gen, unit? }
export const CATALOG = [
  // ── Toán ──
  { kind: 'num100', s: 'toan', icon: '💯', name: ['Số đến 100', 'Numbers to 100'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['tens', 'cmp'], opts: [opt('tens', 'Chục và đơn vị', 'Tens and ones'), opt('cmp', 'So sánh số', 'Compare'),
      opt('line', 'Tia số', 'Number line'), opt('nb', 'Số liền trước, liền sau', 'Before / after'), opt('terms', 'Số hạng, tổng, hiệu', 'Terms and sums'), opt('diff', 'Hơn kém bao nhiêu', 'How many more')] }, ROUNDS],
    make: v => ({ gen: { kind: 'num100', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'order', s: 'toan', icon: '🔢', name: ['Xếp số theo thứ tự', 'Put numbers in order'], fields: [
    { key: 'r', label: ['Các số', 'Numbers'], type: 'one', def: 'r100', opts: [opt('r100', 'Có 2 chữ số', 'Two digits'), opt('r1000', 'Có 3 chữ số', 'Three digits'),
      opt('r10000', 'Có 4 chữ số', 'Four digits'), opt('r100000', 'Có 5 chữ số', 'Five digits')] },
    { key: 'dir', label: ['Chiều', 'Direction'], type: 'one', def: 'up', opts: [opt('up', 'Bé đến lớn', 'Small to big'), opt('down', 'Lớn đến bé', 'Big to small')] }],
    make: v => { const [min, max] = { r100: [10, 99], r1000: [100, 999], r10000: [1000, 9999], r100000: [10000, 99999] }[v.r]; return { gen: { kind: 'order', what: 'numbers', n: 5, min, max, ...(v.dir === 'down' ? { dir: 'down' } : {}) } }; } },
  { kind: 'sum3', s: 'toan', icon: '➕', name: ['Cộng, trừ đặt tính', 'Column sums'], fields: [
    { key: 'r', label: ['Phạm vi', 'Range'], type: 'one', def: 'd2', opts: [opt('d2', 'Trong 100', 'Within 100'), opt('d3', 'Trong 1000', 'Within 1000')] },
    { key: 'op', label: ['Phép tính', 'Operation'], type: 'one', def: 'mix', opts: [opt('+', 'Cộng', 'Add'), opt('-', 'Trừ', 'Subtract'), opt('mix', 'Cả hai', 'Both')] },
    { key: 'carry', label: ['Có nhớ', 'Carrying'], type: 'one', def: 'yes', opts: [opt('no', 'Không nhớ', 'No'), opt('yes', 'Có nhớ', 'Yes')] }, ROUNDS],
    make: v => ({ gen: { kind: 'sum3', op: v.op, carry: v.carry === 'yes', rounds: v.rounds, ...(v.r === 'd2' ? { d2: true } : {}) } }) },
  { kind: 'mtable', s: 'toan', icon: '✖️', name: ['Bảng nhân, bảng chia', 'Times tables'], fields: [
    { key: 'tables', label: ['Bảng', 'Tables'], type: 'multi', def: [2, 5], opts: range(2, 9).map(n => opt(n, `Bảng ${n}`, `${n} table`)) },
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['mul', 'div'], opts: [opt('mul', 'Nhân', 'Multiply'), opt('div', 'Chia', 'Divide'), opt('link', 'Từ nhân ra chia', 'From × to :')] }, ROUNDS],
    make: v => ({ gen: { kind: 'mtable', tables: v.tables, modes: v.modes, rounds: v.rounds } }) },
  { kind: 'findx', s: 'toan', icon: '❓', name: ['Tìm thành phần chưa biết', 'Find the missing number'], fields: [
    { key: 'ops', label: ['Phép tính', 'Operations'], type: 'one', def: 'pm', opts: [opt('pm', 'Cộng, trừ', 'Add, subtract'), opt('md', 'Nhân, chia', 'Multiply, divide')] },
    { key: 'max', label: ['Phạm vi', 'Range'], type: 'one', def: 100, opts: [opt(100, 'Trong 100', 'Within 100'), opt(1000, 'Trong 1000', 'Within 1000')] }, ROUNDS],
    make: v => ({ gen: v.ops === 'pm' ? { kind: 'findx', ops: ['+', '-'], max: v.max, rounds: v.rounds } : { kind: 'findx', ops: ['×', ':'], tables: range(2, 9), rounds: v.rounds } }) },
  { kind: 'wordprob', s: 'toan', icon: '📝', name: ['Bài toán có lời văn', 'Word problems'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['them', 'bot'], opts: [opt('them', 'Thêm', 'Add to'), opt('bot', 'Bớt', 'Take away'),
      opt('hon', 'Nhiều hơn', 'More than'), opt('kem', 'Ít hơn', 'Fewer than'), opt('hk', 'Hơn kém bao nhiêu', 'How many more'), opt('kg', 'Ki-lô-gam', 'Kilograms'),
      opt('l', 'Lít', 'Litres'), opt('nhan', 'Phép nhân', 'Multiplying'), opt('chia', 'Phép chia', 'Dividing')] },
    { key: 'max', label: ['Số lớn nhất', 'Largest number'], type: 'one', def: 100, opts: [opt(20, '20'), opt(100, '100'), opt(500, '500')] }, ROUNDS],
    make: v => ({ gen: { kind: 'wordprob', modes: v.modes, max: v.max, rounds: v.rounds } }) },
  { kind: 'clock', s: 'toan', icon: '🕒', name: ['Xem đồng hồ', 'Read a clock'], fields: [
    { key: 'mins', label: ['Phút', 'Minutes'], type: 'one', def: 'half', opts: [opt('half', 'Giờ đúng, giờ rưỡi', 'O\'clock, half past'), opt('q', 'Thêm 15 phút', 'Quarters too')] },
    { key: 'add', label: ['Dạng bài', 'Kind'], type: 'one', def: 'read', opts: [opt('read', 'Đọc giờ', 'Read the time'), opt('after', 'Đọc giờ và giờ sau đó', 'And the time after a while')] }, ROUNDS],
    make: v => ({ gen: { kind: 'clock', mins: v.mins === 'q' ? [0, 15, 30, 45] : [0, 30], rounds: v.rounds, ...(v.add === 'after' ? { add: [30, 60] } : {}) } }) },
  { kind: 'measure', s: 'toan', icon: '📏', name: ['Đo độ dài', 'Measuring length'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['ruler', 'unit'], opts: [opt('ruler', 'Đọc thước', 'Read a ruler'), opt('unit', 'Chọn đơn vị', 'Pick the unit'), opt('convert', 'Đổi đơn vị', 'Convert units')] }, ROUNDS],
    make: v => ({ gen: { kind: 'measure', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'shapes', s: 'toan', icon: '🔺', name: ['Hình tam giác, tứ giác', 'Triangles and quadrilaterals'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['which', 'count'], opts: [opt('which', 'Nhận dạng hình', 'Which shape'), opt('count', 'Đếm hình', 'Count shapes')] }, ROUNDS],
    make: v => ({ gen: { kind: 'shapes', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'place', s: 'toan', icon: '🧱', name: ['Trăm, chục, đơn vị', 'Hundreds, tens, ones'], fields: [
    { key: 'mode', label: ['Dạng bài', 'Kind'], type: 'one', def: 'read', opts: [opt('read', 'Đọc số từ khối', 'Read the blocks'), opt('expand', 'Viết thành tổng', 'Expanded form')] }, ROUNDS],
    make: v => ({ gen: { kind: 'place', mode: v.mode, rounds: v.rounds } }) },
  { kind: 'calendar', s: 'toan', icon: '📅', name: ['Xem lịch', 'Calendar'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['weekday', 'next'], opts: [opt('weekday', 'Ngày trong tuần', 'Day of the week'), opt('first', 'Ngày đầu tháng', 'First of the month'),
      opt('next', 'Ngày tiếp theo', 'The next day'), opt('count', 'Đếm ngày', 'Count days')] }, ROUNDS],
    make: v => ({ gen: { kind: 'calendar', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'chart', s: 'toan', icon: '📊', name: ['Biểu đồ tranh', 'Picture graph'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['count', 'total'], opts: [opt('count', 'Đếm', 'Count'), opt('most', 'Nhiều nhất', 'The most'),
      opt('diff', 'Hơn kém', 'Difference'), opt('total', 'Tổng', 'Total')] }, ROUNDS],
    make: v => ({ gen: { kind: 'chart', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'pattern', s: 'toan', icon: '🪜', name: ['Đếm thêm (dãy số)', 'Skip counting'], fields: [
    { key: 'step', label: ['Đếm thêm', 'Count on by'], type: 'one', def: 2, opts: range(2, 9).map(n => opt(n, String(n))) }],
    make: v => ({ gen: { kind: 'pattern', mode: 'numbers', steps: [v.step], gaps: 2 } }) },
  { kind: 'part', s: 'toan', icon: '🍰', name: ['Một phần mấy', 'One part of'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['name', 'equal'], opts: [opt('name', 'Gọi tên phần', 'Name the part'), opt('equal', 'Chia đều', 'Equal parts'), opt('of', 'Tìm một phần của số', 'Part of a number')] }, ROUNDS],
    make: v => ({ gen: { kind: 'part', modes: v.modes, parts: range(2, 9), rounds: v.rounds } }) },
  { kind: 'math3', s: 'toan', icon: '🧮', name: ['Toán lớp 3 (nhiều dạng)', 'Grade 3 maths (many kinds)'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['mul21', 'div21'], opts: [opt('mul21', 'Nhân số có 2 chữ số', 'Two-digit ×'), opt('div21', 'Chia số có 2 chữ số', 'Two-digit :'),
      opt('rem', 'Chia có dư', 'Remainders'), opt('times', 'Gấp lên một số lần', 'Times as many'), opt('less', 'Giảm đi một số lần', 'Times fewer'),
      opt('mid', 'Trung điểm', 'Midpoint'), opt('circle', 'Hình tròn', 'Circles'), opt('angle', 'Góc vuông', 'Right angles'), opt('shape', 'Tên hình', 'Shape names'), opt('solid', 'Khối hộp, khối lập phương', 'Solids')] }, ROUNDS],
    make: v => ({ gen: { kind: 'math3', modes: v.modes, rounds: v.rounds } }) },
  { kind: 'pay', s: 'toan', icon: '💵', name: ['Trả tiền, trả lại tiền', 'Paying and change'], fields: [
    { key: 'mode', label: ['Dạng bài', 'Kind'], type: 'one', def: 'exact', opts: [opt('exact', 'Trả đủ tiền', 'Pay exactly'), opt('change', 'Trả lại tiền thừa', 'Give change')] }],
    make: v => ({ gen: v.mode === 'change' ? { kind: 'pay', mode: 'change', given: [20, 50] } : { kind: 'pay', mode: 'exact', min: 8, max: 39 } }) },
  // ── Tiếng Việt ──
  { kind: 'vspell', s: 'tv', icon: '✏️', name: ['Chính tả', 'Spelling'], fields: [
    { key: 'sets', label: ['Phần chính tả', 'Spelling sets'], type: 'multi', def: ['ck', 'ggh'], opts: Object.entries(SPELL_SETS).map(([k, x]) => [k, x.name]) }],
    make: v => ({ gen: { kind: 'vspell', sets: v.sets, rounds: 6 } }) },
  { kind: 'vsort', s: 'tv', icon: '🧺', name: ['Xếp từ, câu vào nhóm', 'Sort words and sentences'], fields: [
    { key: 'set', label: ['Nhóm', 'Groups'], type: 'one', def: 'kind2', opts: [opt('kind2', 'Từ chỉ sự vật, hoạt động', 'Things, actions'), opt('kind3', 'Sự vật, hoạt động, đặc điểm', 'Things, actions, qualities'),
      opt('topic', 'Từ theo chủ đề', 'Words by topic'), opt('pattern', 'Câu Ai là gì / làm gì / thế nào', 'Sentence patterns'),
      ...Object.entries(SORT3).filter(([, x]) => Object.keys(x.groups).length <= 4).map(([k, x]) => opt(k, `Lớp 3: ${Object.values(x.groups).map(g => g.name[0]).join(', ')}`, `Grade 3: ${Object.values(x.groups).map(g => g.name[1]).join(', ')}`))] }],
    make: v => ({ gen: { kind: 'vsort', set: v.set, n: v.set === 'pattern' ? 6 : 9 } }) },
  { kind: 'punct', s: 'tv', icon: '❗', name: ['Dấu câu', 'Punctuation'], fields: [
    { key: 'marks', label: ['Các dấu', 'Marks'], type: 'multi', min: 2, def: ['.', '?'], opts: [opt('.', 'Dấu chấm .', 'Full stop .'), opt('?', 'Dấu hỏi ?', 'Question mark ?'),
      opt('!', 'Dấu chấm than !', 'Exclamation !'), opt(',', 'Dấu phẩy ,', 'Comma ,'), opt(':', 'Dấu hai chấm :', 'Colon :'), opt('–', 'Dấu gạch ngang –', 'Dash –')] }],
    make: v => ({ gen: { kind: 'punct', marks: v.marks, rounds: 5 } }) },
  { kind: 'pairs', s: 'tv', icon: '↔️', name: ['Từ cùng nghĩa, trái nghĩa', 'Same and opposite words'], fields: [
    { key: 'modes', label: ['Dạng bài', 'Kinds'], type: 'multi', def: ['same', 'opp'], opts: [opt('same', 'Cùng nghĩa', 'Same meaning'), opt('opp', 'Trái nghĩa', 'Opposites')] },
    { key: 'book', label: ['Từ của', 'Words of'], type: 'one', def: 2, opts: [opt(2, 'Lớp 2', 'Grade 2'), opt(3, 'Lớp 3', 'Grade 3')] }],
    make: v => ({ gen: { kind: 'pairs', modes: v.modes, per: 4, ...(v.book === 3 ? { book: 3 } : {}) } }) },
  { kind: 'vorder', s: 'tv', icon: '🗂️', name: ['Sắp xếp từ thành câu', 'Words into a sentence'], fields: [
    { key: 'len', label: ['Độ dài câu', 'Sentence length'], type: 'one', def: 'a', opts: [opt('a', 'Ngắn (4–6 từ)', 'Short (4–6 words)'), opt('b', 'Vừa (5–7 từ)', 'Medium (5–7)'), opt('c', 'Dài (6–9 từ)', 'Long (6–9)')] }],
    make: v => ({ gen: { kind: 'vorder', len: { a: [4, 6], b: [5, 7], c: [6, 9] }[v.len] } }) },
  { kind: 'abc', s: 'tv', icon: '🔤', name: ['Bảng chữ cái', 'The alphabet'], fields: [
    { key: 'mode', label: ['Dạng bài', 'Kind'], type: 'one', def: 'order', opts: [opt('order', 'Xếp chữ cái theo thứ tự', 'Letters in order'), opt('next', 'Chữ đứng trước, đứng sau', 'Before and after')] }],
    make: v => ({ gen: v.mode === 'order' ? { kind: 'abc', mode: 'order', n: 5 } : { kind: 'abc', mode: 'next', rounds: 4 } }) },
  { kind: 'vread', s: 'tv', icon: '📖', name: ['Đọc hiểu (bài đọc có sẵn)', 'Reading (our passages)'], fields: [
    { key: 'level', label: ['Độ dài', 'Length'], type: 'one', def: 1, opts: [opt(1, 'Ngắn', 'Short'), opt(2, 'Dài hơn', 'Longer')] }],
    make: v => ({ gen: { kind: 'vread', level: v.level, qs: 3 } }) },
  // ── Tiếng Anh ──
  { kind: 'listen', s: 'ta', icon: '👂', name: ['Nghe từ, chọn hình', 'Listen and pick'], fields: [
    { key: 'unit', label: ['Từ vựng', 'Words'], type: 'one', def: 16, opts: UNITS }, ROUNDS],
    make: v => ({ gen: { kind: 'listen', rounds: v.rounds, choices: 4 }, unit: v.unit }) },
  { kind: 'guess', s: 'ta', icon: '🔡', name: ['Đánh vần từ tiếng Anh', 'Spell an English word'], fields: [
    { key: 'mode', label: ['Dạng bài', 'Kind'], type: 'one', def: 'fill', opts: [opt('fill', 'Điền chữ còn thiếu', 'Fill the gaps'), opt('scramble', 'Sắp xếp chữ cái', 'Unscramble'), opt('fix', 'Sửa chữ sai', 'Fix the wrong letter')] },
    { key: 'unit', label: ['Từ vựng', 'Words'], type: 'one', def: 16, opts: UNITS }],
    make: v => ({ gen: { kind: 'guess', mode: v.mode, len: [3, 8] }, unit: v.unit }) },
];
export const catalogOf = kind => CATALOG.find(c => c.kind === kind);

// A game activity's settings, completed with the defaults and checked against the allowed values
export function gameValues(c, p = {}) {
  const v = {};
  for (const f of c.fields) {
    const ok = new Set(f.opts.map(o => o[0]));
    if (f.type === 'multi') {
      const pick = (Array.isArray(p[f.key]) ? p[f.key] : []).filter(x => ok.has(x));
      v[f.key] = pick.length >= (f.min || 1) ? pick : f.def;
    } else v[f.key] = ok.has(p[f.key]) ? p[f.key] : f.def;
  }
  return v;
}

// One activity -> { gen, unit? } for gen.js materialize, or null when it cannot be played (an unknown game)
export function actGen(a) {
  if (a?.t === 'game') { const c = catalogOf(a.kind); return c ? c.make(gameValues(c, a.p)) : null; }
  return a?.t ? { gen: { kind: 'own', act: a } } : null;
}

// The ids used in the kids' progress: c<course>-<lesson>
export const courseLessonId = (cid, lid) => `c${cid}-${lid}`;

// A course lesson as a door-1 lesson (school/index.js shape): parts = its activities in turn
export function courseLesson(course, tp, l) {
  const parts = (l.acts || []).map(actGen).filter(Boolean);
  return { id: courseLessonId(course.id, l.id), school: true, course: course.id, topic: tp.id, title: [l.title || '…', l.title || '…'],
    parts: parts.map(p => p.gen), units: parts.map(p => p.unit), theme: 'school' };
}
