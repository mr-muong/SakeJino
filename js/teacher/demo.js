// Sample content for a teacher account (server/demo.mjs): made by the teacher herself (overview, when she has no class yet)
// or by the admin for one teacher account (admin → Accounts). Shows what was made and the students' first passwords.
import { admin, demo } from '../account.js';
import { t, addText } from '../i18n.js';
import { ask } from '../dialog.js';

addText({
  dmTitle: ['Dữ liệu mẫu để dùng thử', 'Sample content to try'],
  dmSub: ['Tạo sẵn 2 lớp (mỗi lớp 5 học sinh), 2 môn học, khung đề, 5 đề mẫu, 2 bài thi đã giao và sổ điểm. Tên có chữ "(mẫu)"; cô xem, sửa hoặc xoá như dữ liệu của mình.',
    'Makes 2 classes (5 students each), 2 subjects, test frames, 5 tests, 2 given exams and grade books. Names end in "(mẫu)"; change or delete them like your own.'],
  dmMake: ['Tạo dữ liệu mẫu', 'Make sample content'],
  dmAsk: ['Tạo dữ liệu mẫu cho tài khoản "{u}"? (2 lớp, 10 tài khoản học sinh, môn học, đề, bài thi, sổ điểm)', 'Make sample content for "{u}"? (2 classes, 10 student accounts, subjects, tests, exams, grade books)'],
  dmBusy: ['Đang tạo dữ liệu mẫu…', 'Making sample content…'],
  dmDone: ['Đã tạo dữ liệu mẫu', 'Sample content made'],
  dmSum: ['{r} lớp · {s} học sinh · {c} môn · {f} khung đề · {x} đề · {e} bài thi (đã giao, hạn 7 ngày) · {b} sổ điểm', '{r} classes · {s} students · {c} subjects · {f} test frames · {x} tests · {e} exams (given, due in 7 days) · {b} grade books'],
  dmProposed: ['Môn "Toán 3" đã được gửi làm khung giáo trình chung (chờ quản trị duyệt).', 'The Maths subject was proposed as a shared course frame (waits for the admin).'],
  dmSlips: ['Tài khoản học sinh (mật khẩu tạm, học sinh đổi ở lần đăng nhập đầu). Dùng một tài khoản để xem trang của học sinh.', 'Student accounts (first passwords, changed at the first sign-in). Sign in with one to see the student pages.'],
  dmColRoom: ['Lớp', 'Class'], dmColName: ['Họ tên', 'Name'], dmColUser: ['Tên đăng nhập', 'Username'], dmColPw: ['Mật khẩu tạm', 'First password'],
  dmPrint: ['In phiếu', 'Print'],
  dmExists: ['Tài khoản này đã có dữ liệu mẫu (có lớp tên "(mẫu)").', 'This account already has the sample content.'],
  dmNotTeacher: ['Chỉ tài khoản giáo viên dùng được dữ liệu mẫu.', 'Only teacher accounts can have sample content.'],
});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// famId: the admin making it for a teacher account; none: the signed-in teacher
export async function makeDemo(H, famId, username, done) {
  if (!(await ask(t('dmAsk', { u: username })))) return;
  H.toast(t('dmBusy'));
  try {
    const r = await (famId ? admin.demo(famId) : demo());
    try { await done?.(); } catch { /* the page redraws later */ }
    showDemo(H, r.done, r.username);   // after the page redrew (a redraw closes the box)
  } catch (e) {
    H.toast(e.code === 'demo_exists' ? t('dmExists') : e.code === 'not_teacher' ? t('dmNotTeacher') : H.errText(e));
  }
}
function showDemo(H, d, username) {
  const kids = d.students.filter(s => s.kid);
  const w = H.modal(`<div class="pgate dm-box"><div class="pg-head"><span class="pg-ico">📦</span><div><h2>${t('dmDone')}</h2><small>${esc(username)}</small></div></div>
    <p>${t('dmSum', { r: d.rooms.length, s: kids.length, c: d.courses, f: d.frames, x: d.tests, e: d.exams, b: d.books })}</p>
    ${d.proposed ? `<small class="pg-note">${t('dmProposed')}</small>` : ''}
    <small class="pg-note">${t('dmSlips')}</small>
    <div class="dm-slips"><table class="co-table"><thead><tr><th>${t('dmColRoom')}</th><th>${t('dmColName')}</th><th>${t('dmColUser')}</th><th>${t('dmColPw')}</th></tr></thead><tbody>
      ${kids.map(s => `<tr><td>${esc(s.room)}</td><td>${esc(s.fullName)}</td><td><code>${esc(s.username)}</code></td><td><code>${esc(s.password)}</code></td></tr>`).join('')}</tbody></table></div>
    <div class="pg-btns"><button class="pbtn" data-m="print">🖨 ${t('dmPrint')}</button><button class="pbtn primary" data-m="close">OK</button></div></div>`, { cls: 'adult-modal wide' });
  w.querySelector('[data-m="close"]').onclick = () => H.closeModal();
  w.querySelector('[data-m="print"]').onclick = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!doctype html><meta charset="utf-8"><title>${t('dmColUser')}</title><style>body{font:14px sans-serif}table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px 10px}</style>
      <h3>${esc(username)}</h3>${w.querySelector('.dm-slips').innerHTML}`);
    win.document.close(); win.print();
  };
}
