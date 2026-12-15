// Sample content for a new teacher account ("dữ liệu mẫu"), so a teacher can look around before making her own:
// 2 classes (3A, 3B) with 5 student accounts each, 2 subjects (Toán 3, Tiếng Anh 3), 2 test frames, 5 tests in the bank,
// 2 exams (a mix of 3 tests and one from a single test) given to both classes, a grade frame and a grade book per class
// with some marks, and the Maths subject proposed as a shared course frame (the admin approves it or not).
// Everything is made through the public API with a short session of that teacher (server/api.mjs, demoRoute), so the
// same checks apply as when she makes it by hand. Names end in "(mẫu)" so they are easy to tell apart and delete.
// Questions and passages are our own (no textbook text).

export const DEMO_MARK = '(mẫu)';

const ch = (prompt, options, correct, points = 1) => ({ type: 'choice', prompt, options, correct, points });
const fi = (prompt, fields, points) => ({ type: 'fields', prompt, fields: fields.map(([label, answer]) => ({ label, answer })), points });
const wr = (prompt, answer, points) => ({ type: 'manual', prompt, answer, points });
const num = qs => qs.map((q, i) => ({ number: i + 1, ...q }));

// ── test frames (khung đề) ──
const F_MATH = { name: 'Toán 3 – kiểm tra 15 phút', grade: 3, subject: 'toan', term: 1, note: 'Mẫu: 4 trắc nghiệm, 2 điền, 1 tự luận (10 điểm)',
  parts: [{ title: 'Phần I – Trắc nghiệm', type: 'choice', count: 4, points: 1 }, { title: 'Phần II – Điền kết quả', type: 'fields', count: 2, points: 2 },
    { title: 'Phần III – Giải toán', type: 'manual', count: 1, points: 2 }] };
const F_ENG = { name: 'Tiếng Anh 3 – Unit test', grade: 3, subject: 'ta', term: 1, note: 'Mẫu: 6 trắc nghiệm, 2 điền từ, 1 viết (10 điểm)',
  parts: [{ title: 'Part 1 – Choose', type: 'choice', count: 6, points: 1 }, { title: 'Part 2 – Fill in', type: 'fields', count: 2, points: 1 },
    { title: 'Part 3 – Write', type: 'manual', count: 1, points: 2 }] };

// ── 5 tests of the bank (3 Maths of one frame, 2 English of the other) ──
const MATH = [
  { title: 'Toán 3 – Đề A', level: 'Ôn số đến 1000, bảng nhân 6', questions: num([
    ch('Số 507 đọc là:', ['Năm trăm linh bảy', 'Năm trăm bảy mươi', 'Năm mươi bảy', 'Bảy trăm linh năm'], 0),
    ch('6 × 7 = ?', ['36', '42', '48', '54'], 1),
    ch('Số liền sau của 399 là:', ['398', '390', '400', '409'], 2),
    ch('Số nào lớn nhất?', ['689', '698', '869', '896'], 3),
    fi('Tính nhẩm:', [['6 × 4 =', '24'], ['6 × 9 =', '54']], 2),
    fi('Đặt tính rồi tính:', [['356 + 127', '483'], ['642 − 218', '424']], 2),
    wr('Mỗi hộp có 6 cái bánh. Hỏi 8 hộp như thế có bao nhiêu cái bánh?', 'Số cái bánh: 6 × 8 = 48 (cái). Đáp số: 48 cái bánh.', 2)]) },
  { title: 'Toán 3 – Đề B', level: 'Ôn số đến 1000, bảng nhân 6', questions: num([
    ch('Số "sáu trăm hai mươi tư" viết là:', ['6024', '624', '642', '6204'], 1),
    ch('6 × 8 = ?', ['42', '46', '48', '56'], 2),
    ch('Số liền trước của 500 là:', ['499', '501', '490', '510'], 0),
    ch('Số nào bé nhất?', ['541', '514', '415', '451'], 2),
    fi('Tính nhẩm:', [['6 × 3 =', '18'], ['6 × 10 =', '60']], 2),
    fi('Đặt tính rồi tính:', [['248 + 365', '613'], ['700 − 352', '348']], 2),
    wr('Lớp 3A có 6 tổ, mỗi tổ có 5 bạn. Hỏi lớp 3A có bao nhiêu bạn?', 'Số bạn: 5 × 6 = 30 (bạn). Đáp số: 30 bạn.', 2)]) },
  { title: 'Toán 3 – Đề C', level: 'Ôn số đến 1000, bảng nhân 6', questions: num([
    ch('Số gồm 8 trăm, 0 chục và 3 đơn vị là:', ['830', '803', '380', '8003'], 1),
    ch('6 × 6 = ?', ['30', '36', '42', '12'], 1),
    ch('Số tròn chục liền sau 470 là:', ['471', '460', '480', '500'], 2),
    ch('Dãy số nào xếp từ bé đến lớn?', ['325, 352, 523', '352, 325, 523', '523, 352, 325', '325, 523, 352'], 0),
    fi('Tính nhẩm:', [['6 × 5 =', '30'], ['6 × 2 =', '12']], 2),
    fi('Đặt tính rồi tính:', [['419 + 286', '705'], ['561 − 147', '414']], 2),
    wr('Mẹ mua 6 bó hoa, mỗi bó có 7 bông. Hỏi mẹ mua tất cả bao nhiêu bông hoa?', 'Số bông hoa: 7 × 6 = 42 (bông). Đáp số: 42 bông hoa.', 2)]) },
];
const ENG = [
  { title: 'Tiếng Anh 3 – Unit test A', level: 'Hello · My name · My family', questions: num([
    ch('— Hello, I\'m Nam. — ___, Nam. I\'m Mai.', ['Goodbye', 'Hi', 'Thanks', 'Yes'], 1),
    ch('What\'s your name?', ['I\'m fine.', 'My name\'s Linh.', 'I\'m eight.', 'Bye.'], 1),
    ch('How old are you? — I\'m ___ years old.', ['eight', 'book', 'name', 'blue'], 0),
    ch('This is my ___. She is my mother\'s mother.', ['brother', 'father', 'grandmother', 'friend'], 2),
    ch('Chọn từ khác loại:', ['father', 'mother', 'sister', 'pencil'], 3),
    ch('— How are you? — ___', ['I\'m fine, thank you.', 'I\'m Nam.', 'Yes, it is.', 'Goodbye.'], 0),
    fi('Điền chữ còn thiếu:', [['f _ m i l y', 'a'], ['s i s t _ r', 'e']], 1),
    fi('Điền từ: Nice to ___ you.', [['Nice to … you', 'meet']], 1),
    wr('Viết 2 câu giới thiệu về em (tên và tuổi).', 'Ví dụ: My name is Lan. I am eight years old.', 2)]) },
  { title: 'Tiếng Anh 3 – Unit test B', level: 'Hello · My name · My family', questions: num([
    ch('— Goodbye, Mai. — ___, Nam.', ['Hello', 'Bye', 'Fine', 'Thanks'], 1),
    ch('— Who\'s that? — ___ my brother.', ['It\'s', 'I\'m', 'He', 'Are'], 0),
    ch('I\'m ___ years old.', ['nine', 'pen', 'red', 'school'], 0),
    ch('This is my ___. He is my father\'s father.', ['grandfather', 'sister', 'mother', 'teacher'], 0),
    ch('Chọn từ khác loại:', ['one', 'two', 'ten', 'book'], 3),
    ch('— Nice to meet you. — ___', ['Nice to meet you, too.', 'I\'m eight.', 'Yes, I am.', 'Bye.'], 0),
    fi('Điền chữ còn thiếu:', [['b r o t h _ r', 'e'], ['m o t h _ r', 'e']], 1),
    fi('Điền từ: How ___ you?', [['How … you?', 'are']], 1),
    wr('Viết 2 câu về gia đình em (Ví dụ: This is my …).', 'Ví dụ: This is my mother. This is my brother.', 2)]) },
];

// ── 2 subjects (môn học) ──
const q = (text, right, ...wrong) => ({ q: text, a: [right, ...wrong] });
const MATH_COURSE = { name: `Toán 3 ${DEMO_MARK}`, icon: '🔢', color: '#2f80ed', grade: 3, topics: [
  { id: 't1', name: 'Ôn tập các số đến 1000', icon: '💯', lessons: [
    { id: 'l1', title: 'Đọc, viết các số có ba chữ số', acts: [{ t: 'quiz', n: 5, qs: [
      q('Số 345 đọc là gì?', 'Ba trăm bốn mươi lăm', 'Ba trăm năm mươi tư', 'Ba bốn năm'),
      q('Số gồm 7 trăm, 2 chục, 9 đơn vị là:', '729', '792', '297'),
      q('Số "chín trăm linh một" viết là:', '901', '910', '9001'),
      q('Trong số 586, chữ số 8 ở hàng nào?', 'Hàng chục', 'Hàng trăm', 'Hàng đơn vị'),
      q('Số liền sau của 699 là:', '700', '698', '609')] }] },
    { id: 'l2', title: 'So sánh và sắp xếp số', acts: [{ t: 'order', mode: 'steps', lang: 'vi', list: ['209', '290', '902', '920'] },
      { t: 'groups', groups: [{ name: 'Bé hơn 500', words: ['123', '499', '305', '87'] }, { name: 'Lớn hơn 500', words: ['501', '999', '760', '612'] }] }] },
    { id: 'l3', title: 'Cộng, trừ có nhớ trong phạm vi 1000', acts: [{ t: 'quiz', n: 4, qs: [
      q('256 + 138 = ?', '394', '384', '494'), q('500 − 125 = ?', '375', '385', '425'),
      q('467 + 233 = ?', '700', '690', '600'), q('812 − 409 = ?', '403', '413', '503')] }] }], tests: [] },
  { id: 't2', name: 'Bảng nhân 6, bảng chia 6', icon: '✖️', lessons: [
    { id: 'l4', title: 'Bảng nhân 6', acts: [{ t: 'pairs', title: 'Nối phép nhân với kết quả', pairs: [['6 × 2', '12'], ['6 × 4', '24'], ['6 × 5', '30'], ['6 × 7', '42'], ['6 × 8', '48'], ['6 × 9', '54']] }] },
    { id: 'l5', title: 'Bảng chia 6', acts: [{ t: 'quiz', n: 4, qs: [
      q('24 : 6 = ?', '4', '6', '3'), q('42 : 6 = ?', '7', '6', '8'), q('54 : 6 = ?', '9', '8', '6'), q('60 : 6 = ?', '10', '6', '1')] }] },
    { id: 'l6', title: 'Bài toán có lời văn', acts: [{ t: 'read', title: 'Vườn cà chua', emoji: '🍅', lang: 'vi',
      text: 'Bà trồng 6 luống cà chua. Mỗi luống có 8 cây. Hôm nay bà hái được 5 rổ cà chua, mỗi rổ có 6 quả.',
      qs: [q('Bà trồng tất cả bao nhiêu cây cà chua?', '48 cây', '14 cây', '42 cây'), q('Bà hái được bao nhiêu quả?', '30 quả', '11 quả', '36 quả')] }] }], tests: [] }] };
const ENG_COURSE = { name: `Tiếng Anh 3 ${DEMO_MARK}`, icon: '🇬🇧', color: '#eb5757', grade: 3, topics: [
  { id: 'u1', name: 'Unit 1 – Hello', icon: '👋', lessons: [
    { id: 'e1', title: 'Greetings', acts: [{ t: 'pairs', title: 'Match', pairs: [['Hello', 'Xin chào'], ['Goodbye', 'Tạm biệt'], ['Thank you', 'Cảm ơn'], ['Nice to meet you', 'Rất vui được gặp bạn']] }] },
    { id: 'e2', title: 'Make sentences', acts: [{ t: 'order', mode: 'words', lang: 'en', list: ['Nice to meet you', 'How are you', 'I am fine thank you'] }] }], tests: [] },
  { id: 'u2', name: 'Unit 2 – My family', icon: '👨‍👩‍👧', lessons: [
    { id: 'e3', title: 'Family words', acts: [{ t: 'groups', groups: [{ name: 'Family', words: ['father', 'mother', 'brother', 'sister'] }, { name: 'School things', words: ['pen', 'book', 'ruler', 'bag'] }] }] },
    { id: 'e4', title: 'Read: My family', acts: [{ t: 'read', title: 'My family', emoji: '🏠', lang: 'en',
      text: 'Hello. My name is Mai. I am eight years old. This is my family. This is my father. This is my mother. And this is my little brother, Nam.',
      qs: [q('How old is Mai?', 'Eight', 'Nine', 'Seven'), q('Who is Nam?', 'Her brother', 'Her father', 'Her friend')] }] }], tests: [] }] };

const ROOMS = [
  { name: `Lớp 3A ${DEMO_MARK}`, kids: ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Khánh Chi', 'Phạm Đức Duy', 'Hoàng Ngọc Hân'] },
  { name: `Lớp 3B ${DEMO_MARK}`, kids: ['Vũ Tuấn Kiệt', 'Đặng Bảo Linh', 'Bùi Quang Minh', 'Đỗ Thu Ngân', 'Ngô Hải Phong'] },
];
// grade frame: weighted groups for a primary class (the teacher can change it in Khung sổ điểm)
const col = (id, name, w, max = 10) => ({ id, name, w, kind: 'col', max });
const GRADE_FRAME = { scale: 10, decimals: 1, items: [
  { id: 'tx', name: 'Thường xuyên', w: 40, kind: 'group', open: true, items: [col('tx1', 'Kiểm tra 15 phút', 50), col('tx2', 'Bài tập về nhà', 50)] },
  { id: 'gk', name: 'Giữa kì I', w: 20, kind: 'group', open: true, items: [col('gk1', 'Bài thi giữa kì', 100)] },
  { id: 'ck', name: 'Cuối kì I', w: 40, kind: 'group', open: true, items: [col('ck1', 'Bài thi cuối kì', 100)] }] };
const HOMEWORK = [9, 8, 10, 7, 8.5];   // 'Bài tập về nhà' marks, one per student in order

// Make everything. call(method, path, body) → the JSON answer (throws on an error answer).
export async function makeDemo(call) {
  const have = (await call('GET', '/api/rooms')).rooms || [];
  if (have.some(r => r.name.endsWith(DEMO_MARK))) { const e = new Error('demo_exists'); e.code = 'demo_exists'; throw e; }
  const out = { rooms: [], students: [], tests: 0, exams: 0, books: 0 };
  // test frames and the bank
  const fm = (await call('POST', '/api/lib/frames', { frame: F_MATH })).frame;
  const fe = (await call('POST', '/api/lib/frames', { frame: F_ENG })).frame;
  const add = test => call('POST', '/api/lib/mine', { test });
  const math = [], eng = [];
  for (const x of MATH) math.push(await add({ ...x, grade: 3, subject: 'toan', term: 1, frame: fm.id }));
  for (const x of ENG) eng.push(await add({ ...x, grade: 3, subject: 'ta', term: 1, frame: fe.id }));
  out.tests = math.length + eng.length;
  // exams: the 3 Maths tests mixed (choices shuffled), and English from test A
  const [base, ...rest] = math;
  const e1 = await add({ kind: 'exam', grade: 3, subject: 'toan', term: 1, title: `Kiểm tra 15 phút – Toán 3 (trộn 3 đề)`, level: base.level, frame: fm.id,
    questions: base.questions, mix: { pool: base.questions.map((_, k) => rest.map(x => x.questions[k])), options: true, from: math.map(x => x.id) } });
  const e2 = await add({ kind: 'exam', grade: 3, subject: 'ta', term: 1, title: 'Unit test – Tiếng Anh 3', level: eng[0].level, frame: fe.id, questions: eng[0].questions });
  out.exams = 2;
  // subjects (pinned: the Maths exam to topic 2, the English one to unit 2)
  MATH_COURSE.topics[1].tests = [e1.id]; ENG_COURSE.topics[1].tests = [e2.id];
  const cm = (await call('POST', '/api/courses/mine', { course: { ...MATH_COURSE, origin: { kind: 'own', id: '', name: '' } } })).course;
  const ce = (await call('POST', '/api/courses/mine', { course: { ...ENG_COURSE, origin: { kind: 'own', id: '', name: '' } } })).course;
  // a grade frame of her own
  const gf = (await call('POST', '/api/frames', { name: `Khung điểm Tiểu học ${DEMO_MARK}`, book: GRADE_FRAME })).frame;
  // classes, students, grade books, given exams
  for (const r of ROOMS) {
    const room = (await call('POST', '/api/rooms', { name: r.name, grade: 3, courses: [cm.id, ce.id] })).room;
    const made = (await call('POST', `/api/rooms/${room.id}/students`, { students: r.kids.map(fullName => ({ fullName })) })).students;
    out.rooms.push({ id: room.id, name: room.name, code: room.code });
    out.students.push(...made.map(s => ({ ...s, room: room.name })));
    const kids = made.filter(s => s.kid).map(s => s.kid);
    const book = (await call('POST', `/api/rooms/${room.id}/books`, { name: `Sổ điểm Toán – ${r.name}`, frame: `f:${gf.id}` })).book;
    out.books++;
    const cols = [];
    const walk = items => items.forEach(n => (n.kind === 'col' ? cols.push(n) : walk(n.items || [])));
    walk(book.items);
    const hw = cols.find(c => c.name === 'Bài tập về nhà'), quiz = cols.find(c => c.name === 'Kiểm tra 15 phút');
    if (hw) await call('PUT', `/api/books/${book.id}/scores`, { changes: kids.map((kid, i) => ({ col: hw.id, kid, v: HOMEWORK[i % HOMEWORK.length] })) });
    if (quiz) await call('POST', `/api/books/${book.id}/link`, { col: quiz.id, exam: e1.id });   // fills itself when students do the exam
    for (const e of [e1, e2]) await call('POST', '/api/assign', { examId: e.id, title: e.title, grade: 3, subject: e.subject, term: 1, days: 7, kids });
  }
  // the Maths subject proposed as a shared course frame (waits for the admin)
  try { await call('POST', '/api/shared/propose', { kind: 'course', source: cm.id, name: 'Toán 3 – học kì 1', note: 'Môn mẫu của dữ liệu dùng thử', replaces: '' }); out.proposed = true; }
  catch { out.proposed = false; }
  out.courses = 2; out.frames = 2;
  return out;
}
