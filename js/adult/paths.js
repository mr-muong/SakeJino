// Where the grown-up pages live (THIET-KE-3-KHU.md): a teacher's pages are under #/co, a family's under #/ba-me.
// Pages shared by both (courses, tests, grade books) take their links from R, set by app.js from the account's role.
export const R = {};
const FAMILY = {
  home: '#/ba-me', courses: '#/ba-me/chuong-trinh', rooms: '#/ba-me/lop-hoc', students: '#/ba-me/hoc-sinh',
  tests: '#/ba-me/de', frames: '#/ba-me/lop-hoc/khung', account: '#/ba-me/gia-dinh', kid: '#/ba-me/lop',
  courseFrames: '#/ba-me/chuong-trinh/~khung', exams: '#/ba-me/de', testFrames: '#/ba-me/de',
};
const TEACHER = {
  home: '#/co', courses: '#/co/kho/mon', rooms: '#/co/lop', students: '#/co/hoc-sinh',
  tests: '#/co/kho/de', frames: '#/co/kho/khung-so', account: '#/co/tai-khoan', kid: '#/co/hoc-sinh',
  courseFrames: '#/co/kho/khung-mon', exams: '#/co/kho/thi', testFrames: '#/co/kho/khung-de',
};
export const setPaths = teacher => Object.assign(R, teacher ? TEACHER : FAMILY);
setPaths(false);

// a class page: #/co/lop/<id>, a grade book in it: #/co/lop/<id>.<book>
export const roomHash = (id, book) => `${R.rooms}/${id}${book ? `.${book}` : ''}`;
// an old teacher link under #/ba-me → its place under #/co (null: not a teacher page)
export function teacherHash(hash) {
  const m = hash.match(/^#\/ba-me(?:\/([^/]*))?(?:\/(.*))?$/);
  if (!m) return null;
  const [, sub = '', rest = ''] = m;
  if (sub === 'lop-hoc') return rest === 'khung' ? TEACHER.frames : rest.startsWith('khung.') ? `${TEACHER.frames}.${rest.slice(6)}` : rest ? `${TEACHER.rooms}/${rest}` : TEACHER.rooms;
  if (sub === 'chuong-trinh') return rest === '~khung' ? TEACHER.courseFrames : rest ? `${TEACHER.courses}/${rest}` : TEACHER.courses;
  if (sub === 'de') return rest ? `${TEACHER.tests}/${rest}` : TEACHER.tests;
  if (sub === 'hoc-sinh') return TEACHER.students;
  if (sub === 'lop' && rest) return `${TEACHER.kid}/${rest}`;
  if (sub === 'gia-dinh') return TEACHER.account;
  return TEACHER.home;
}
