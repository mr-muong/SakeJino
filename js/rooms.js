// A teacher's classes (THIET-KE-GIAO-VIEN.md), in the Teacher's Corner: #/ba-me/lop-hoc/moi (new class) and
// #/ba-me/lop-hoc/<id> (one class: name and grade, class code and sign-up, the courses it uses, its students).
// P: the corner's page parts from parents.js { head, row, group, icon }.
import { R } from './adult/paths.js';
import { acct, rooms, courses, classes, refreshMe, editKid, books, frames, shared, assign, speakLevels } from './account.js';
import { pickerHtml, bindPickers, hintHtml, bindHints } from './speak-ui.js';
import { renderBook, renderFrames } from './gradebook.js';
import { shName } from './shared-tpl.js';
import { forgetCourses } from './course-edit.js';

// 'Nguyễn Văn An' → 'annv' (the server picks the same, then adds a number if it is taken)
const plain = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
export function userFrom(full) {
  const w = plain(full).split(/[^a-z0-9]+/).filter(Boolean);
  if (!w.length) return '';
  const b = (w[w.length - 1] + w.slice(0, -1).map(x => x[0]).join('')).slice(0, 24);
  return b.length < 3 ? (b + 'hs').slice(0, 3) : b;
}
import { t, tr, addText } from './i18n.js';
import { gradeName, PRE, UNI } from './school/index.js';
import { ask } from './dialog.js';

addText({
  rmNew: ['Tạo lớp mới', 'New class'],
  rmName: ['Tên lớp', 'Class name'],
  rmNamePh: ['Ví dụ: 2C6, Tiếng Anh A1 – nhóm 1', 'e.g. 2C6, English A1 – group 1'],
  rmGrade: ['Khối / cấp học', 'Grade'],
  rmCreate: ['Tạo lớp', 'Create the class'],
  rmInfo: ['Thông tin lớp', 'About the class'],
  rmSave: ['Lưu', 'Save'],
  rmSaved: ['Đã lưu.', 'Saved.'],
  rmCode: ['Mã lớp', 'Class code'],
  rmCodeSub: ['Phụ huynh nhập mã này ở mục "Lớp học của con" để nối con vào lớp; sinh viên nhập ở trang đăng nhập (mục "Có mã lớp") để tự tạo tài khoản.',
    'A family types it under "My child\'s class" to add their child; students type it on the sign-in page ("Class code") to make their own account.'],
  rmCopyCode: ['Chép mã', 'Copy'],
  rmCopied: ['Đã chép mã lớp.', 'Class code copied.'],
  rmNewCode: ['Đổi mã', 'New code'],
  rmNewCodeAsk: ['Đổi mã lớp? Mã cũ sẽ thôi dùng được; học sinh đã vào lớp vẫn ở lại.', 'Make a new code? The old one stops working; students already in stay.'],
  rmSignup: ['Cho học sinh tự đăng ký bằng mã lớp', 'Students may sign up with the class code'],
  rmSignupSub: ['Tắt khi lớp đã đủ người. Phụ huynh vẫn nối con vào lớp được.', 'Turn off when the class is complete. Families can still add their child.'],
  rmMax: ['Số học sinh tối đa', 'Most students'],
  rmMaxSub: ['0 = không giới hạn riêng cho lớp', '0 = no limit for this class'],
  rmCourses: ['Môn học của lớp', 'The class\'s subjects'],
  rmCoursesSub: ['Bật môn nào thì học sinh của lớp học môn đó. Một môn dùng được cho nhiều lớp.', 'Turn a subject on for the class to learn it. One subject can serve several classes.'],
  rmNoCourses: ['Cô chưa có môn nào.', 'You have no subjects yet.'],
  rmEditCourses: ['Soạn môn học / dùng khung mẫu', 'Write subjects / use a template'],
  rmTopics: ['{n} chủ đề', '{n} topics'],
  rmStudents: ['Học sinh ({n})', 'Students ({n})'],
  rmNoStudents: ['Lớp chưa có học sinh. Đưa mã lớp cho phụ huynh / sinh viên, hoặc thêm hồ sơ học trên máy này.', 'No students yet. Give the class code to families / students, or add a profile on this device.'],
  rmOwn: ['Học trên máy của lớp', 'Learns on the class device'],
  rmLinked: ['Tài khoản riêng / học ở nhà · từ {d}', 'Own account / at home · since {d}'],
  rmAddOwn: ['Thêm học sinh mới học trên máy này', 'Add a new student on this device'],
  rmMove: ['Đưa hồ sơ cũ vào lớp này', 'Move an old profile here'],
  rmMoveSub: ['Hồ sơ còn trong tài khoản cô (chưa có tài khoản riêng), đang ở lớp khác hoặc chưa xếp lớp', 'Profiles still in your account (no own account yet), in another class or none'],
  rmMovePick: ['Chọn học sinh…', 'Pick a student…'],
  rmMoveBtn: ['Đưa vào', 'Move'],
  rmMoved: ['Đã đưa {name} vào lớp.', '{name} moved here.'],
  rmFrom: ['đang ở {cls}', 'in {cls}'],
  rmFromNone: ['chưa xếp lớp', 'no class'],
  rmUnlinkAsk: ['Cho học sinh này rời lớp? Kết quả của em vẫn còn trong tài khoản của em.', 'Let this student leave the class? Their results stay in their own account.'],
  rmDelete: ['Xoá lớp', 'Delete the class'],
  rmDeleteNote: ['Học sinh rời lớp, tài khoản và kết quả của các em vẫn còn. Lớp nằm ở mục "Lớp đã xoá" của trang Lớp học, khôi phục được.',
    'Its students leave it; their accounts and results stay. The class goes to "Deleted classes" on the Classes page and can be restored.'],
  rmDeleteAsk: ['Xoá lớp {name}?', 'Delete class {name}?'],
  rmDelKids: ['{n} học sinh sẽ rời lớp. Tài khoản và kết quả của các em vẫn còn.', '{n} students leave the class. Their accounts and results stay.'],
  rmDelGiven: ['{n} em do cô cấp tài khoản sẽ nằm ở trang Học sinh, mục "Chưa xếp lớp".', '{n} students with an account from you go to "In no class" on the Students page.'],
  rmDelBooks: ['{n} sổ điểm được cất cùng lớp.', '{n} grade books are put away with it.'],
  rmDelCourses: ['Môn học vẫn còn trong kho của cô.', 'The subjects stay in your library.'],
  rmDelBack: ['Khôi phục được ở mục "Lớp đã xoá".', 'You can restore it under "Deleted classes".'],
  rmDelType: ['Gõ tên lớp để xác nhận', 'Type the class name to confirm'],
  rmDelWrong: ['Tên lớp chưa đúng.', 'The name does not match.'],
  rmDeleted: ['Đã xoá lớp {name}.', 'Class {name} deleted.'],
  rmEdit: ['Sửa lớp', 'Edit the class'],
  rmNoName: ['Nhập tên lớp.', 'Type the class name.'],
  rmClasses: ['Lớp của tôi', 'My classes'],
  rmPick: ['Môn học cho lớp', 'Subjects for the class'],
  rmPickSub: ['Chọn môn của cô hoặc khung mẫu (khung mẫu tạo một bản riêng để cô sửa). Đổi lại được ở trang lớp.', 'Pick your subjects or a ready-made course (a template makes your own copy to edit). You can change it on the class page.'],
  rmMineH: ['Môn của tôi', 'My subjects'],
  rmTplH: ['Khung mẫu', 'Ready-made courses'],
  rmUseTpl: ['Dùng khung mẫu cho lớp', 'Use a ready-made course'],
  rmTplMade: ['Đã tạo môn "{name}" từ khung mẫu và bật cho lớp.', 'Made "{name}" from the template and turned it on for the class.'],
  saAdd: ['Thêm học sinh (cấp tài khoản)', 'Add students (give accounts)'],
  saAddLead: ['Mỗi học sinh có tài khoản riêng: chỉ thấy mình và các môn của lớp. Tên đăng nhập để trống thì máy tự đặt từ họ tên; mật khẩu tạm hiện trên phiếu, em đổi khi đăng nhập lần đầu.',
    'Each student gets an account of their own: they see only themselves and the class subjects. Leave the username empty to make one from the full name; the temporary password is on the slip and changed at first sign-in.'],
  saFull: ['Họ tên', 'Full name'],
  saFullPh: ['Nguyễn Văn An', 'Full name'],
  saNick: ['Tên hiển thị', 'Display name'],
  saNickPh: ['Biệt danh (trống: tên cuối)', 'Nickname (empty: given name)'],
  saUser: ['Tên đăng nhập', 'Username'],
  saUserAuto: ['tự đặt: {u}', 'auto: {u}'],
  saRow: ['＋ Thêm dòng', '＋ Add a row'],
  saPaste: ['Dán danh sách', 'Paste a list'],
  saPasteLead: ['Mỗi dòng một em: Họ tên; biệt danh; tên đăng nhập (hai phần sau có thể bỏ). Dán từ Excel cũng được.', 'One student a line: Full name; nickname; username (the last two may be left out). Pasting from Excel works too.'],
  saPasteBtn: ['Đưa vào bảng', 'Put in the table'],
  saCreate: ['Tạo tài khoản', 'Create the accounts'],
  saCancel: ['Huỷ', 'Cancel'],
  saFailed: ['{n} dòng chưa tạo được, xem lỗi ở từng dòng.', '{n} rows were not made; see each row.'],
  saSlips: ['Phiếu đăng nhập', 'Sign-in slips'],
  saSlipsLead: ['Mật khẩu tạm chỉ hiện lần này. In hoặc chép phiếu rồi phát cho từng em. Quên thì cô đặt lại mật khẩu ở trang lớp.', 'Temporary passwords are shown only now. Print or copy the slips and hand them out. If one is lost, reset it on the class page.'],
  saPrint: ['In phiếu', 'Print'],
  saCopyAll: ['Chép tất cả', 'Copy all'],
  saDone: ['Xong', 'Done'],
  saSite: ['Trang', 'Site'],
  saTemp: ['Mật khẩu tạm', 'Temporary password'],
  saClass: ['Lớp', 'Class'],
  saManaged: ['tài khoản cô cấp', 'account you gave'],
  saSelf: ['tự đăng ký / gia đình', 'own / family account'],
  saFresh: ['chưa đổi mật khẩu', 'password not changed yet'],
  saReset: ['Đặt lại mật khẩu', 'Reset password'],
  saResetAsk: ['Đặt mật khẩu tạm mới cho {name}? Mật khẩu cũ thôi dùng, em phải đăng nhập lại.', 'Give {name} a new temporary password? The old one stops working.'],
  saOld: ['Chưa có tài khoản riêng (học trong tài khoản cô)', 'No account of their own yet (learns in your account)'],
  saGive: ['Cấp tài khoản', 'Give an account'],
  saGiveAll: ['Cấp tài khoản cho {n} em chưa có', 'Give accounts to the {n} without one'],
  saGiveAsk: ['Họ tên đầy đủ của {name}:', 'Full name of {name}:'],
  saGiveAllAsk: ['Cấp tài khoản riêng cho {n} em? Họ tên lấy theo tên hiện tại (sửa sau được). Sao và tiến độ đi theo các em.', 'Give {n} students their own accounts? Full names come from their current names. Their stars go with them.'],
  rmClassRow: ['{g} · {s} học sinh · {c} môn', '{g} · {s} students · {c} subjects'],
  rmTopicsC: ['{n} môn', '{n} subjects'],
  rgTabStudents: ['Học sinh ({n})', 'Students ({n})'],
  rgTabCourses: ['Môn học ({n})', 'Subjects ({n})'],
  rgTabSettings: ['Mã lớp & cài đặt', 'Code & settings'],
  rgTabGrades: ['📒 Sổ điểm', '📒 Grade books'],
  gbNone: ['Lớp chưa có sổ điểm. Tạo sổ cho từng học phần / môn: chọn khung điểm có sẵn rồi sửa trọng số cho đúng của trường.', 'No grade book yet. Make one per course: pick a frame, then set the weights.'],
  gbNewH: ['Tạo sổ điểm', 'New grade book'],
  gbNewName: ['Tên sổ (học phần / môn)', 'Name (course / subject)'],
  gbNewNamePh: ['Ví dụ: Tiếng Anh A1 – HK1', 'e.g. English A1 – Term 1'],
  gbFramePick: ['Khung điểm', 'Frame'],
  gbMyFrames: ['Khung mẫu của tôi', 'My frames'],
  gbReadyFrames: ['Khung chung', 'Shared frames'],
  gbCreate: ['Tạo sổ', 'Create'],
  gbCols: ['{n} cột điểm', '{n} columns'],
  rgSearch: ['Tìm theo tên, tên đăng nhập…', 'Search name, username…'],
  rgStat: ['{n} học sinh', '{n} students'],
  rgStatFresh: ['{n} chưa đổi mật khẩu', '{n} have not changed the password'],
  rgStatOld: ['{n} chưa có tài khoản', '{n} without an account'],
  rgPick: ['Chọn', 'Pick'],
  rgPickAll: ['Chọn tất cả', 'Pick all'],
  rgPicked: ['Đã chọn {n}', '{n} picked'],
  rgUnpick: ['Bỏ chọn', 'Clear'],
  rgBulkGive: ['Cấp tài khoản ({n})', 'Give accounts ({n})'],
  rgBulkReset: ['Đặt lại mật khẩu ({n})', 'Reset passwords ({n})'],
  rgBulkRemove: ['Xoá khỏi lớp ({n})', 'Remove from class ({n})'],
  rgAccount: ['Tài khoản', 'Account'],
  rgGiven: ['Cô cấp', 'Given'],
  rgFresh: ['chưa đổi MK', 'temp password'],
  rgSelf: ['Tự đăng ký / gia đình', 'Own / family'],
  rgNone: ['Chưa có tài khoản', 'No account yet'],
  rgNew: ['Mới', 'New'],
  rgNewPh: ['Họ tên học sinh mới…', 'New student\'s full name…'],
  rgEmpty: ['Lớp chưa có học sinh. Gõ họ tên vào dòng ＋ (mỗi dòng một em) hoặc dán danh sách, rồi bấm "Lưu thay đổi"; hoặc đưa mã lớp cho phụ huynh / sinh viên.',
    'No students yet. Type full names on the ＋ lines (one a line) or paste a list, then press "Save changes"; or give the class code to families / students.'],
  rgHint: ['Sửa trực tiếp trong bảng; dòng ＋ để thêm học sinh mới', 'Edit in the grid; ＋ lines add new students'],
  rgPending: ['{n} thay đổi chưa lưu', '{n} unsaved changes'],
  rgSave: ['Lưu thay đổi', 'Save changes'],
  rgNote: ['Tài khoản "Cô cấp": cô sửa tên, đặt lại mật khẩu, xoá được. "Tự đăng ký / gia đình": tài khoản của em hoặc của ba mẹ; cô chỉ xem kết quả và cho rời lớp. "Chưa có tài khoản": hồ sơ cũ còn trong tài khoản cô, bấm "Cấp tài khoản" để chuyển (sao giữ nguyên).',
    '"Given": you can rename, reset and delete it. "Own / family": the student\'s or the family\'s account; you see results and can remove it from the class. "No account yet": an old profile in your account; give it an account (stars stay).'],
  rgDelete: ['Xoá tài khoản', 'Delete the account'],
  rgLeave: ['Cho rời lớp', 'Remove from class'],
  rgMove: ['Chuyển lớp', 'Move to another class'],
  rgPlace: ['Xếp lớp', 'Put in a class'],
  hsTitle: ['Học sinh', 'Students'],
  hsSub: ['{n} học sinh · tất cả các lớp', '{n} students · all classes'],
  hsFilter: ['Xem', 'Show'],
  hsAll: ['Tất cả các lớp', 'All classes'],
  hsNone: ['Chưa xếp lớp', 'In no class'],
  hsPickToAdd: ['Chọn một lớp ở ô "Xem" để thêm học sinh mới vào lớp đó.', 'Pick a class under "Show" to add new students to it.'],
  hsAddOwn: ['Thêm hồ sơ học trên máy này', 'Add a profile played on this device'],
  rgBulkMove: ['Chuyển lớp ({n})', 'Move to another class ({n})'],
  rgMoveTitle: ['Chuyển {who} sang lớp khác', 'Move {who} to another class'],
  rgMoveN: ['{n} em', '{n} students'],
  rgMoveNote: ['Tài khoản, sao và kết quả của em vẫn giữ nguyên. Em đã có trong lớp kia thì chỉ rời lớp này.', 'Accounts, stars and results stay. A student already in the other class only leaves this one.'],
  rgMoveTo: ['Lớp mới', 'New class'],
  rgMoveGo: ['Chuyển', 'Move'],
  rgTabGiven: ['Bài giao ({n})', 'Given ({n})'],
  rgGivenKids: ['{n} em trong lớp', '{n} in this class'],
  rgGivenDue: ['hạn {d}', 'due {d}'],
  rgGivenNoBook: ['không ghi sổ', 'not in a grade book'],
  rgGivenNone: ['Chưa giao bài nào cho lớp này.', 'No tests given to this class yet.'],
  rgGiveNew: ['Giao đề mới', 'Give a test'],
  rgGiveNewSub: ['Chọn đề trong Kho → Bài thi, bấm Giao bài', 'Pick a test in Library → Tests, press Assign'],
  rgMoveNone: ['Cô chưa có lớp nào khác. Tạo lớp mới trước rồi chuyển.', 'You have no other class yet. Make a new class first.'],
  rgMoved: ['Đã chuyển {n} em sang {name}.', '{n} moved to {name}.'],
  rgResetAsk: ['Đặt mật khẩu tạm mới cho {n} em? Mật khẩu cũ thôi dùng.', 'New temporary passwords for {n} students? The old ones stop working.'],
  rgDeleteAsk1: ['Xoá hẳn tài khoản của {name}? Kết quả của em mất theo, không lấy lại được.', 'Delete {name}\'s account for good? Their results go too.'],
  rgLeaveAsk1: ['Cho {name} rời lớp? Tài khoản và kết quả của em vẫn còn.', 'Remove {name} from the class? Their account and results stay.'],
  rgRemoveAsk: ['Xoá hẳn {d} tài khoản do cô cấp (mất kết quả) và cho {o} em khác rời lớp?', 'Delete {d} accounts you gave (results go too) and remove {o} others from the class?'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const GRADES = [PRE, ...Array.from({ length: 12 }, (_, i) => i + 1), UNI];
const gradeSel = (id, cur) => `<select id="${id}">${GRADES.map(g => `<option value="${g}" ${g === cur ? 'selected' : ''}>${esc(tr(gradeName(g)))}</option>`).join('')}</select>`;
const since = ms => new Date(ms).toLocaleDateString('vi-VN');
const failTo = H => e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));

// the rows of the teacher's classes (start page, class page list)
export function roomRows(P) {
  return (acct.rooms || []).map(r => P.row({ href: `${R.rooms}/${r.id}`, ico: 'kids', tint: 'purple', title: esc(r.name),
    sub: t('rmClassRow', { g: esc(tr(gradeName(r.grade))), s: r.students, c: r.courses }) })).join('')
    + P.row({ href: `${R.rooms}/moi`, ico: 'plus', tint: 'green', title: t('rmNew') });
}

export function renderStudentsPage(H, P) { return roomPage(H, P, 0, true); }

export function renderRoomPages(H, P, arg) {
  if (arg === 'moi' || !arg) return newPage(H, P);
  const [rid, bid] = String(arg).split('.');
  if (rid === 'khung') return bid ? renderBook(H, P, 0, bid, true) : renderFrames(H, P);
  if (bid) return renderBook(H, P, +rid, bid);
  return roomPage(H, P, +arg);
}

// ───── edit and delete a class: the same boxes on the list of classes and inside a class ─────
// r: a class of rooms.list(); they resolve to true when something changed
export function editRoom(H, P, r) {
  return new Promise(done => {
    const w = H.modal(`<form class="pgate rm-box"><div class="pg-head"><span class="pg-ico">${P.icon('pen', 22)}</span><div><h2>${t('rmEdit')}</h2></div></div>
      <label class="rm-f"><b>${t('rmName')}</b><input id="re-name" maxlength="40" autocomplete="off" value="${esc(r.name)}"></label>
      <label class="rm-f"><b>${t('rmGrade')}</b>${gradeSel('re-grade', r.grade)}</label>
      <label class="rm-f"><b>${t('rmMax')}</b><small>${t('rmMaxSub')}</small><input id="re-max" type="number" min="0" max="200" inputmode="numeric" value="${r.maxStudents}"></label>
      <label class="rm-ck"><input id="re-signup" type="checkbox" ${r.signup ? 'checked' : ''}><span>${t('rmSignup')}</span></label>
      <p class="gate-err" aria-live="polite"></p>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('back')}</button><button class="pbtn primary">${t('rmSave')}</button></div></form>`, { cls: 'adult-modal', onClose: () => done(false) });
    const err = m => { $('.gate-err', w).textContent = m; };
    $('[data-m="no"]', w).onclick = () => H.closeModal();
    $('form', w).onsubmit = async e => {
      e.preventDefault();
      const name = $('#re-name', w).value.trim(), btn = $('.pbtn.primary', w);
      if (!name) { err(t('rmNoName')); $('#re-name', w).focus(); return; }
      btn.disabled = true;
      try {
        await rooms.save(r.id, { name, grade: +$('#re-grade', w).value, maxStudents: Math.max(0, +$('#re-max', w).value || 0), signup: $('#re-signup', w).checked });
        await refreshMe(); done(true); H.closeModal(); H.toast(t('rmSaved'));
      } catch (er) { btn.disabled = false; if (er.code === 'parent') { H.closeModal(); H.route(); return; } err(H.errText(er)); }
    };
  });
}
const sameName = (a, b) => { const n = x => String(x).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase(); return n(a) === n(b); };
export async function deleteRoom(H, P, r) {
  const kids = r.linked.length + r.own.length, given = r.linked.filter(l => l.managed).length;
  const go = async () => { await rooms.remove(r.id); await refreshMe(); H.toast(t('rmDeleted', { name: r.name })); };
  if (!kids && !r.books) {   // an empty class: one question is enough
    if (!(await ask(`${t('rmDeleteAsk', { name: r.name })}\n${t('rmDelBack')}`, { ok: t('rmDelete'), danger: true }))) return false;
    try { await go(); return true; } catch (er) { failTo(H)(er); return false; }
  }
  return new Promise(done => {
    const w = H.modal(`<form class="pgate rm-box"><div class="pg-head"><span class="pg-ico">${P.icon('warn', 22)}</span><div><h2>${t('rmDeleteAsk', { name: esc(r.name) })}</h2></div></div>
      <ul class="rm-what">${[kids && t('rmDelKids', { n: kids }), given && t('rmDelGiven', { n: given }), r.books && t('rmDelBooks', { n: r.books }), t('rmDelCourses'), t('rmDelBack')].filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>
      <label class="rm-f"><b>${t('rmDelType')}</b><input id="rd-name" maxlength="60" autocomplete="off" placeholder="${esc(r.name)}"></label>
      <p class="gate-err" aria-live="polite"></p>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('back')}</button><button class="pbtn danger">${t('rmDelete')}</button></div></form>`, { cls: 'adult-modal', onClose: () => done(false) });
    const err = m => { $('.gate-err', w).textContent = m; };
    $('[data-m="no"]', w).onclick = () => H.closeModal();
    $('form', w).onsubmit = async e => {
      e.preventDefault();
      const btn = $('.pbtn.danger', w);
      if (!sameName($('#rd-name', w).value, r.name)) { err(t('rmDelWrong')); $('#rd-name', w).focus(); return; }
      btn.disabled = true;
      try { await go(); done(true); H.closeModal(); }
      catch (er) { btn.disabled = false; if (er.code === 'parent') { H.closeModal(); H.route(); return; } err(H.errText(er)); }
    };
  });
}

const pickRows = (list, tpls) => `${list.length ? `<p class="pnote-s rm-note"><b>${t('rmMineH')}</b></p>` : ''}
  ${list.map(c => `<label class="pset"><span class="prow-t"><b>${esc(c.icon)} ${esc(c.name)}</b><small>${esc(tr(gradeName(c.grade)))} · ${t('rmTopics', { n: c.topics.length })}</small></span>
    <input type="checkbox" class="sw" data-pick="${esc(c.id)}" role="switch"></label>`).join('')}
  ${tpls.length ? `<p class="pnote-s rm-note"><b>${t('rmTplH')}</b></p>` : ''}
  ${tpls.map(x => `<label class="pset"><span class="prow-t"><b>${esc(x.icon)} ${esc(x.name)}</b><small>${esc(x.note)} · ${t('rmTopics', { n: x.topics })}</small></span>
    <input type="checkbox" class="sw" data-picktpl="${esc(x.id)}" role="switch"></label>`).join('')}`;

async function newPage(H, P) {
  H.app.innerHTML = `<div class="ppage">${P.head({ back: R.rooms, title: t('rmNew') })}<p class="pempty">…</p></div>`;
  let list = [], tpls = [];
  try { [list, tpls] = await Promise.all([courses.mine().then(r => r.courses.filter(c => !c.hidden)), courses.templates().then(r => r.templates).catch(() => [])]); }
  catch (e) { return failTo(H)(e); }
  if (location.hash !== `${R.rooms}/moi`) return;
  H.app.innerHTML = `<div class="ppage">
  ${P.head({ back: R.rooms, title: t('rmNew') })}
  <form class="rm-new">
  <section class="pgroup"><div class="plist pad">
    <label class="pset col"><b>${t('rmName')}</b><input id="rm-name" maxlength="40" placeholder="${t('rmNamePh')}" required></label>
    <label class="pset col"><b>${t('rmGrade')}</b>${gradeSel('rm-grade', 2)}</label></div></section>
  ${list.length || tpls.length ? P.group(t('rmPick'), `<p class="pnote-s rm-note">${t('rmPickSub')}</p>${pickRows(list, tpls)}`) : ''}
  <div class="pw-line sa-go"><span class="grow"></span><button class="pbtn primary">${t('rmCreate')}</button></div></form></div>`;
  $('.rm-new').onsubmit = async e => {
    e.preventDefault();
    const name = $('#rm-name').value.trim();
    if (!name) return;
    const btn = $('.rm-new button.primary'); btn.disabled = true;
    try {
      const ids = $$('[data-pick]').filter(x => x.checked).map(x => x.dataset.pick);
      for (const x of $$('[data-picktpl]').filter(x => x.checked)) ids.push((await courses.fromTemplate(x.dataset.picktpl)).course.id);
      if (ids.length > list.filter(c => ids.includes(c.id)).length) forgetCourses();
      const r = await rooms.add(name, +$('#rm-grade').value);
      if (ids.length) await rooms.save(r.room.id, { courses: ids });
      await refreshMe(); H.go(`${R.rooms}/${r.room.id}`);
    } catch (err) { btn.disabled = false; failTo(H)(err); }
  };
}

// ───── one class: tabs Students (a grid) / Subjects / Code & settings ─────
// The grid: one line a student; full name and display name are typed in place (accounts the teacher gave, old profiles);
// blank lines at the end make new accounts; ticked lines take the bulk actions (give account, reset password, remove).
// all = the Students page of the account (#/ba-me/hoc-sinh): the same grid for every class, with a class filter
async function roomPage(H, P, id, all = false) {
  const HASH = all ? R.students : `${R.rooms}/${id}`;
  H.app.innerHTML = `<div class="ppage rm-page">${P.head({ back: all ? R.home : R.rooms, title: '…' })}<p class="pempty">…</p></div>`;
  let room, mine, tpls = [], allRooms = [], loose = [];   // loose: accounts the teacher made that are in no class
  try { [allRooms, mine, tpls] = await Promise.all([rooms.list().then(r => { loose = r.loose || []; return r.rooms; }), all ? [] : courses.mine().then(r => r.courses),
    all ? [] : courses.templates().then(r => r.templates).catch(() => [])]); }
  catch (e) { return failTo(H)(e); }
  room = allRooms.find(x => x.id === id);
  if (!location.hash.startsWith(HASH)) return;   // the page was left while loading
  if (!room && !all) { H.go(R.rooms); return; }
  // all mode: which class the grid shows ('all', 'none' = profiles in no class, or a class id)
  let filt = 'all';
  try { filt = sessionStorage.getItem('hsFilt') || 'all'; } catch { /* ignore */ }
  if (all && !['all', 'none'].includes(filt) && !allRooms.some(r => String(r.id) === filt)) filt = 'all';
  const addRoom = () => all ? allRooms.find(r => String(r.id) === filt) : room;   // where new lines go (none: no adding)
  const roomOf = rid => allRooms.find(r => r.id === rid);

  let slipRoom = room, tab = 'hs', slips = null, query = '', pasteOpen = false, bookList = null;
  try { const back = sessionStorage.getItem('rmTab'); if (back) { tab = back; sessionStorage.removeItem('rmTab'); } } catch { /* ignore */ }
  // the grade books tab (THIET-KE-SO-DIEM.md): the list, and a small form to make one from a frame
  let myFrames = [];
  let sharedFrames = [];
  const loadBooks = () => Promise.all([books.list(id), frames.list().catch(() => ({ frames: [] })), shared.list('frame').catch(() => ({ list: [] }))])
    .then(([r, f, sh]) => { bookList = r.books; myFrames = f.frames; sharedFrames = sh.list; if (tab === 'diem') draw(); }, failTo(H));
  const gradesTab = () => {
    if (!bookList) { loadBooks(); return `<p class="pempty">…</p>`; }
    return `${bookList.length ? P.group('', bookList.map(b => P.row({ href: `${R.rooms}/${id}.${b.id}`, ico: 'chart', tint: 'blue', title: esc(b.name), sub: t('gbCols', { n: b.cols }) })).join(''))
      : `<p class="pnote-s">${t('gbNone')}</p>`}
    <form class="gb-new"><section class="pgroup"><h2>${t('gbNewH')}</h2><div class="plist pad">
      <label class="pset col"><b>${t('gbNewName')}</b><input id="gb-name" maxlength="60" placeholder="${t('gbNewNamePh')}" required></label>
      <label class="pset col"><b>${t('gbFramePick')}</b><select id="gb-frame">${myFrames.length ? `<optgroup label="${t('gbMyFrames')}">${myFrames.map(f => `<option value="f:${f.id}">🧩 ${esc(f.name)}</option>`).join('')}</optgroup><optgroup label="${t('gbReadyFrames')}">` : ''}${sharedFrames.map(f => `<option value="${esc(f.id)}">${esc(shName(f))}${f.author ? ` · ${esc(f.author)}` : ''}</option>`).join('')}${myFrames.length ? '</optgroup>' : ''}</select></label>
      <div class="pw-line"><span class="grow"></span><button class="pbtn primary">${t('gbCreate')}</button></div></div></section></form>
    ${P.group('', P.row({ href: R.frames, ico: 'sliders', tint: 'blue', title: t('gbTpls'), sub: t('gbTplsSub', { n: myFrames.length }) }))}`;
  };
  const sel = new Set();                 // ticked line keys
  const edits = new Map();               // key → { fullName?, name? } typed and not saved yet
  const blank = () => ({ fullName: '', name: '', username: '', error: '' });
  let news = [blank()];                  // new lines at the end of the grid
  const here = () => all ? location.hash === HASH : location.hash.startsWith(HASH);
  const reload = async () => { await refreshMe(); const r = await rooms.list(); allRooms = r.rooms; loose = r.loose || []; room = allRooms.find(x => x.id === id) || room; };

  // the lines: accounts in the class (given by the teacher or their own), then old profiles of the teacher's account
  // (a student in two classes is two lines in 'all')
  const lines = () => {
    const rs = !all ? [room] : filt === 'all' ? allRooms : filt === 'none' ? [] : allRooms.filter(r => String(r.id) === filt);
    const ids = new Set(rs.map(r => r.id)), live = new Set(allRooms.map(r => r.id));
    const own = acct.kids.filter(k => filt === 'none' || (all && filt === 'all') ? !live.has(k.room) || ids.has(k.room) : ids.has(k.room))
      .filter(k => all || k.room === id);
    return [
    ...rs.flatMap(r => r.linked.map(s => ({ key: `l${r.id}.${s.id}`, id: s.id, room: r.id, link: s.link, kind: s.managed ? 'managed' : 'self', name: s.name, fullName: s.fullName || '',
      username: s.username, fresh: !!s.fresh }))),
    ...(all && (filt === 'all' || filt === 'none') ? loose : []).map(s => ({ key: `l0.${s.id}`, id: s.id, room: null, kind: 'managed', loose: true, name: s.name, fullName: s.fullName || '', username: s.username, fresh: !!s.fresh })),
    ...own.map(k => ({ key: `o${k.id}`, id: k.id, room: live.has(k.room) ? k.room : null, kind: 'old', name: k.name, fullName: k.fullName || '', username: '', fresh: false })),
  ].sort((a, b) => (a.fullName || a.name).split(' ').pop().localeCompare((b.fullName || b.name).split(' ').pop(), 'vi') || (a.fullName || a.name).localeCompare(b.fullName || b.name, 'vi'));
  };
  // speaking level of each student (THIET-KE-BAI-NOI.md section 7): kid id -> view; the class's own level
  const spk = new Map();
  let spkRoom, spkSite = null;
  const loadSpeak = () => {
    const ids = [...new Set(lines().filter(l => !l.loose).map(l => l.id))];
    if (!ids.length && all) return;
    speakLevels.get(ids, all ? 0 : id).then(r => {
      spk.clear(); r.kids.forEach(v => spk.set(v.kid, v)); spkSite = r.site; if (!all) spkRoom = r.room;
      if (here() && (all || tab === 'hs' || tab === 'cai-dat')) draw();
    }).catch(() => {});
  };
  const slCell = l => { if (l.loose) return '<td class="rg-sl">—</td>'; const v = spk.get(l.id); return `<td class="rg-sl">${v ? `${pickerHtml(l.id, v.level ? { level: v.level, pct: v.pct } : null, v.inherit)}${v.hint ? ` <span class="sl-up" title="${esc(t(v.hint === 'up' ? 'slHintUp' : 'slHintDown', { name: l.name, l: '' }))}">${v.hint === 'up' ? '🎉' : '🤗'}</span>` : ''}` : '…'}</td>`; };
  const slHints = ls => [...new Map(ls.map(l => [l.id, l])).values()].map(l => hintHtml(spk.get(l.id), l.name)).join('');
  const editable = l => l.kind !== 'self';
  const val = (l, f) => edits.get(l.key)?.[f] ?? l[f];
  const pending = () => edits.size + news.filter(r => r.fullName.trim()).length;

  const badge = l => l.kind === 'managed' ? `<span class="rg-b ok">${t('rgGiven')}</span>${l.fresh ? ` <span class="rg-b warn">${t('rgFresh')}</span>` : ''}`
    : l.kind === 'self' ? `<span class="rg-b">${t('rgSelf')}</span>` : `<span class="rg-b warn">${t('rgNone')}</span>`;
  const lineHtml = (l, i) => {
    const search = plain(`${l.fullName} ${l.name} ${l.username}`);
    return `<tr data-key="${l.key}" data-s="${esc(search)}" class="${sel.has(l.key) ? 'on' : ''} ${edits.has(l.key) ? 'changed' : ''}">
      <td class="rg-c"><input type="checkbox" data-sel="${l.key}" ${sel.has(l.key) ? 'checked' : ''} aria-label="${t('rgPick')}"></td>
      <td class="rg-n">${i + 1}</td>
      <td>${editable(l) ? `<input data-e="fullName" maxlength="60" value="${esc(val(l, 'fullName'))}" placeholder="${t('saFullPh')}" aria-label="${t('saFull')}">` : esc(l.fullName || '—')}</td>
      <td>${editable(l) ? `<input data-e="name" maxlength="24" value="${esc(val(l, 'name'))}" aria-label="${t('saNick')}">` : esc(l.name)}</td>
      <td class="rg-u">${l.username ? `@${esc(l.username)}` : '—'}</td>
      ${all ? `<td class="rg-room">${l.room ? esc(roomOf(l.room)?.name || '') : `<span class="rg-b warn">${t('hsNone')}</span>`}</td>` : ''}
      ${slCell(l)}
      <td>${badge(l)}</td>
      <td class="rg-a">
        ${!l.room ? `<button class="pbtn primary sm" data-one="move">${t('rgPlace')}</button>` : l.kind === 'old' ? `<button class="pbtn primary sm" data-one="give" title="${t('saGive')}">${t('saGive')}</button>` : `<a class="pbtn sm" href="${R.kid}/${l.id}" title="${t('pTests')}">${P.icon('chart', 14)}</a>`}
        ${l.kind === 'old' ? `<a class="pbtn sm" href="#/be/${l.id}" title="${t('editKid')}">${P.icon('pen', 14)}</a>` : ''}
        ${l.kind === 'managed' ? `<button class="pbtn sm" data-one="reset" title="${t('saReset')}">${P.icon('key', 14)}</button>` : ''}
        ${l.room ? `<button class="pbtn sm" data-one="move" title="${t('rgMove')}" aria-label="${t('rgMove')}">${P.icon('next', 14)}</button>` : ''}
        ${l.room || l.loose ? `<button class="pbtn sm danger" data-one="remove" title="${t(l.kind === 'managed' ? 'rgDelete' : 'rgLeave')}">${P.icon('close', 14)}</button>` : ''}
      </td></tr>`;
  };
  const newHtml = (r, i) => `<tr class="rg-new" data-new="${i}">
      <td class="rg-c"></td><td class="rg-n">＋</td>
      <td><input data-nf="fullName" maxlength="60" value="${esc(r.fullName)}" placeholder="${t('rgNewPh')}" aria-label="${t('saFull')}"></td>
      <td><input data-nf="name" maxlength="24" value="${esc(r.name)}" placeholder="${t('saNickPh')}" aria-label="${t('saNick')}"></td>
      <td class="rg-u"><input data-nf="username" maxlength="32" inputmode="email" lang="en" autocorrect="off" autocapitalize="off" spellcheck="false" value="${esc(r.username)}" placeholder="${r.fullName ? esc(t('saUserAuto', { u: userFrom(r.fullName) })) : ''}" aria-label="${t('saUser')}"></td>
      ${all ? `<td class="rg-room">${esc(addRoom()?.name || '')}</td>` : ''}
      <td class="rg-sl"></td>
      <td>${r.error ? `<span class="rg-b bad">${esc(H.errText({ code: r.error }))}</span>` : r.fullName.trim() ? `<span class="rg-b">${t('rgNew')}</span>` : ''}</td>
      <td class="rg-a">${news.length > 1 || r.fullName ? `<button class="pbtn sm" data-delnew="${i}" aria-label="✕">${P.icon('close', 14)}</button>` : ''}</td></tr>`;

  const studentsTab = () => {
    const ls = lines();
    const fresh = ls.filter(l => l.fresh).length, old = ls.filter(l => l.kind === 'old' && l.room).length;
    const picked = ls.filter(l => sel.has(l.key));
    const n = k => picked.filter(l => l.kind === k && (k !== 'old' || l.room)).length;
    return `
    <div class="rg-bar">
      <input class="rg-q" type="search" placeholder="${t('rgSearch')}" value="${esc(query)}" aria-label="${t('rgSearch')}">
      <span class="rg-stat">${t('rgStat', { n: ls.length })}${fresh ? ` · ⚠ ${t('rgStatFresh', { n: fresh })}` : ''}${old ? ` · ⚠ ${t('rgStatOld', { n: old })}` : ''}</span>
      <span class="grow"></span>
      ${old ? `<button class="pbtn" data-act="giveall">${t('saGiveAll', { n: old })}</button>` : ''}
    </div>
    ${picked.length ? `<div class="rg-bulk"><b>${t('rgPicked', { n: picked.length })}</b>
      ${n('old') ? `<button class="pbtn primary sm" data-bulk="give">${t('rgBulkGive', { n: n('old') })}</button>` : ''}
      ${n('managed') ? `<button class="pbtn sm" data-bulk="reset">${t('rgBulkReset', { n: n('managed') })}</button>` : ''}
      <button class="pbtn sm" data-bulk="move">${t('rgBulkMove', { n: picked.length })}</button>
      <button class="pbtn sm danger" data-bulk="remove">${t('rgBulkRemove', { n: picked.length })}</button>
      <span class="grow"></span><button class="pbtn sm" data-act="unpick">${t('rgUnpick')}</button></div>` : ''}
    ${slHints(ls)}
    <div class="rg-wrap"><table class="rg">
      <thead><tr><th class="rg-c"><input type="checkbox" data-act="pickall" ${ls.length && picked.length === ls.length ? 'checked' : ''} aria-label="${t('rgPickAll')}"></th>
        <th class="rg-n">#</th><th>${t('saFull')}</th><th>${t('saNick')}</th><th>${t('saUser')}</th>${all ? `<th>${t('saClass')}</th>` : ''}<th>🎤 ${t('slCol')}</th><th>${t('rgAccount')}</th><th></th></tr></thead>
      <tbody>${ls.map(lineHtml).join('')}${addRoom() ? news.map(newHtml).join('') : ''}</tbody>
    </table></div>
    ${ls.length || all ? '' : `<p class="pnote-s">${t('rgEmpty')}</p>`}
    ${addRoom() ? '' : `<p class="pnote-s">${t('hsPickToAdd')}</p>`}
    <div class="rg-foot">
      ${addRoom() ? `<button class="pbtn" data-act="row">${t('saRow')}</button>
      <button class="pbtn" data-act="paste">${t('saPaste')}</button>` : ''}
      ${all ? `<a class="pbtn" href="#/be-moi">${t('hsAddOwn')}</a>` : ''}
      <span class="grow"></span>
      <span class="rg-hint">${pending() ? t('rgPending', { n: pending() }) : t('rgHint')}</span>
      <button class="pbtn primary" data-act="save" ${pending() ? '' : 'disabled'}>${t('rgSave')}</button>
    </div>
    ${pasteOpen ? `<div class="pset col rg-paste"><small class="muted">${t('saPasteLead')}</small>
      <textarea id="sa-paste" rows="6" placeholder="Nguyễn Văn An; Bé An&#10;Trần Thị Bình"></textarea>
      <div class="pw-line"><span class="grow"></span><button class="pbtn" data-act="pastego">${t('saPasteBtn')}</button></div></div>` : ''}
    <p class="pnote-s">${t('rgNote')}</p>`;
  };

  const coursesTab = () => `${P.group(t('rmCourses'), `<p class="pnote-s rm-note">${t('rmCoursesSub')}</p>
      ${mine.filter(c => !c.hidden).map(c => `<label class="pset"><span class="prow-t"><b>${esc(c.icon)} ${esc(c.name)}</b><small>${esc(tr(gradeName(c.grade)))} · ${t('rmTopics', { n: c.topics.length })}</small></span>
        <input type="checkbox" class="sw" data-course="${esc(c.id)}" ${room.courses.includes(c.id) ? 'checked' : ''} role="switch"></label>`).join('')
        || `<p class="pempty">${t('rmNoCourses')}</p>`}`)}
    ${tpls.length ? P.group(t('rmTplH'), tpls.map(x => `<div class="pset"><span class="prow-t"><b>${esc(x.icon)} ${esc(x.name)}</b><small>${esc(x.note)}</small></span>
        <button class="pbtn" data-usetpl="${esc(x.id)}">${t('rmUseTpl')}</button></div>`).join('')) : ''}
    ${P.group('', P.row({ href: R.courses, ico: 'pen', tint: 'blue', title: t('rmEditCourses') }))}`;

  // the tests given to this class's students (an assignment lists kids; it belongs here when one of them is in the class),
  // with the grade-book column each one writes into
  let givenList = null, givenCols = [];
  const classKids = () => new Set(lines().map(l => l.id));
  const mineGiven = a => !a.kids.length ? a.grade === room.grade : a.kids.some(k => classKids().has(k));
  const loadGiven = () => Promise.all([assign.list(), books.cols().catch(() => ({ cols: [] }))])
    .then(([a, c]) => { givenList = a.assigned; givenCols = c.cols; if (location.hash.startsWith(HASH)) draw(); }, failTo(H));
  if (!all) loadGiven();
  const givenTab = () => {
    if (!givenList) return `<p class="pempty">…</p>`;
    const list = givenList.filter(mineGiven), ck = classKids();
    const day = ms => new Date(ms).toLocaleDateString('vi-VN');
    return `${P.group('', list.length ? list.map(a => {
      const col = givenCols.find(c => c.exam === a.examId && c.room === room.id);
      return `<div class="prow"><span class="prow-ico tint-orange">${P.icon('test', 18)}</span><span class="prow-t"><b>${esc(a.title)}</b>
        <small>${t('rgGivenKids', { n: a.kids.length ? a.kids.filter(k => ck.has(k)).length : ck.size })}${a.due ? ` · ${t('rgGivenDue', { d: day(a.due) })}` : ''}
        · ${col ? `📒 ${esc(col.bookName)} › ${esc(col.name)}` : t('rgGivenNoBook')}</small></span></div>`;
    }).join('') : `<p class="pempty">${t('rgGivenNone')}</p>`)}
    ${P.group('', P.row({ href: R.exams, ico: 'test', tint: 'orange', title: t('rgGiveNew'), sub: t('rgGiveNewSub') }))}`;
  };
  const settingsTab = () => `${P.group(t('rmInfo'), `<form class="pset col rm-info"><label for="rm-name"><b>${t('rmName')}</b></label>
      <div class="pw-line"><input id="rm-name" maxlength="40" value="${esc(room.name)}"></div>
      <label for="rm-grade"><b>${t('rmGrade')}</b></label>${gradeSel('rm-grade', room.grade)}
      <div class="pw-line"><span class="grow"></span><button class="pbtn primary">${t('rmSave')}</button></div></form>`)}
    ${P.group(t('rmCode'), `<div class="pset col"><div class="pw-line"><code class="pcode rm-code">${esc(room.code)}</code><span class="grow"></span>
        <button class="pbtn" data-act="copy">${t('rmCopyCode')}</button><button class="pbtn" data-act="code">${t('rmNewCode')}</button></div>
        <small class="muted">${t('rmCodeSub')}</small></div>
      <label class="pset"><span class="prow-t"><b>${t('rmSignup')}</b><small>${t('rmSignupSub')}</small></span>
        <input type="checkbox" class="sw" id="rm-signup" ${room.signup ? 'checked' : ''} role="switch"></label>
      <label class="pset"><span class="prow-t"><b>${t('rmMax')}</b><small>${t('rmMaxSub')}</small></span>
        <input id="rm-max" type="number" min="0" max="200" value="${room.maxStudents}" class="rm-max"></label>`)}
    ${P.group(`🎤 ${t('slRoom')}`, `<div class="pset col"><small class="muted">${t('slRoomNote')}</small>
        ${spkRoom === undefined ? '<select disabled><option>…</option></select>' : pickerHtml('room', spkRoom, spkSite)}</div>`)}
    <section class="pgroup danger"><h2>${t('rmDelete')}</h2><div class="plist pad"><small>${t('rmDeleteNote')}</small>
      <button class="pbtn danger" data-act="delete">${t('rmDelete')}</button></div></section>`;

  const slipsView = () => `<div class="ppage rm-page">
    <div class="no-print">${P.head({ back: R.rooms, title: t('saSlips'), sub: `🏫 ${esc(slipRoom?.name || '')}` })}
    <p class="pnote-s">${t('saSlipsLead')}</p>
    <div class="pw-line sa-go"><button class="pbtn" data-act="copyall">${t('saCopyAll')}</button><button class="pbtn" data-act="print">${t('saPrint')}</button><span class="grow"></span><button class="pbtn primary" data-act="slipsdone">${t('saDone')}</button></div></div>
    <div class="slips">${slips.map(x => `<div class="slip"><b>${esc(x.fullName || x.name)}</b>${x.fullName && x.fullName !== x.name ? `<small>${esc(x.name)}</small>` : ''}
      <dl><dt>${t('saClass')}</dt><dd>${esc(slipRoom?.name || '')}</dd><dt>${t('saSite')}</dt><dd>sakejino.com</dd>
      <dt>${t('username')}</dt><dd><code>${esc(x.username)}</code></dd><dt>${t('saTemp')}</dt><dd><code>${esc(x.password)}</code></dd></dl></div>`).join('')}</div></div>`;
  const slipText = x => `${x.fullName || x.name}\n${t('saSite')}: sakejino.com\n${t('username')}: ${x.username}\n${t('saTemp')}: ${x.password}`;

  const draw = () => {
    if (!here()) return;
    if (slips) { H.app.innerHTML = slipsView(); window.scrollTo(0, 0); return; }
    const ls = lines();
    if (all) {
      H.app.innerHTML = `<div class="ppage rm-page">
      ${P.head({ back: R.home, title: t('hsTitle'), sub: filt === 'all' ? t('hsSub', { n: new Set(ls.map(l => l.id)).size }) : `${t('rgStat', { n: ls.length })} · ${esc(filt === 'none' ? t('hsNone') : addRoom()?.name || '')}` })}
      <div class="rg-bar hs-filter"><label for="hs-filt"><b>${t('hsFilter')}</b></label>
        <select id="hs-filt"><option value="all">${t('hsAll')}</option>${allRooms.map(r => `<option value="${r.id}" ${String(r.id) === filt ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
        <option value="none" ${filt === 'none' ? 'selected' : ''}>${t('hsNone')}</option></select></div>
      ${studentsTab()}</div>`;
      return filter();
    }
    H.app.innerHTML = `<div class="ppage rm-page">
    ${P.head({ back: R.rooms, title: `🏫 ${esc(room.name)}`, sub: `${esc(tr(gradeName(room.grade)))} · ${t('rmStudents', { n: ls.length })} · ${t('rmTopicsC', { n: room.courses.length })}`,
      right: `<button class="rm-codechip" data-act="copy" title="${t('rmCopyCode')}">${t('rmCode')}: <b>${esc(room.code)}</b></button>` })}
    <div class="rm-tabs" role="tablist">${[['hs', t('rgTabStudents', { n: ls.length })], ['mon', t('rgTabCourses', { n: room.courses.length })], ['giao', t('rgTabGiven', { n: givenList ? givenList.filter(a => mineGiven(a)).length : '…' })], ['diem', t('rgTabGrades')], ['cai-dat', t('rgTabSettings')]]
      .map(([k, label]) => `<button class="rm-tab ${tab === k ? 'on' : ''}" data-tab="${k}" role="tab" aria-selected="${tab === k}">${label}</button>`).join('')}</div>
    ${tab === 'hs' ? studentsTab() : tab === 'mon' ? coursesTab() : tab === 'giao' ? givenTab() : tab === 'diem' ? gradesTab() : settingsTab()}
    </div>`;
    if (tab === 'hs') filter();
  };
  const filter = () => {
    const q = plain(query.trim());
    $$('tr[data-s]').forEach(tr => { tr.hidden = !!q && !tr.dataset.s.includes(q); });
  };
  const refreshFoot = () => {
    const b = $('[data-act="save"]'), h = $('.rg-hint');
    if (b) b.disabled = !pending();
    if (h) h.textContent = pending() ? t('rgPending', { n: pending() }) : t('rgHint');
  };
  const save = async body => {
    try { room = (await rooms.save(id, body)).room; refreshMe().catch(() => {}); H.toast(t('rmSaved')); draw(); } catch (e) { failTo(H)(e); }
  };
  draw();
  loadSpeak();
  bindHints(H.app, v => { spk.set(v.kid, v); H.toast(t('slSaved')); draw(); });
  // a speaking level is saved at once (not with the names: it is not part of the line's edits)
  bindPickers(H.app, (key, v) => (key === 'room'
    ? speakLevels.setRoom(id, v.level, v.pct).then(() => { H.toast(t('slSaved')); loadSpeak(); }, failTo(H))
    : speakLevels.set(+key, v.level, v.pct).then(r => { spk.set(r.kid, r); H.toast(t('slSaved')); }, failTo(H))));

  H.app.oninput = e => {
    const el = e.target;
    if (el.classList.contains('rg-q')) { query = el.value; return filter(); }
    if (el.dataset.e) {
      const tr = el.closest('[data-key]'), key = tr.dataset.key, l = lines().find(x => x.key === key);
      const ed = { ...(edits.get(key) || {}), [el.dataset.e]: el.value };
      if ((ed.fullName ?? l.fullName) === l.fullName && (ed.name ?? l.name) === l.name) edits.delete(key); else edits.set(key, ed);
      tr.classList.toggle('changed', edits.has(key));
      return refreshFoot();
    }
    if (el.dataset.nf) {
      const tr = el.closest('[data-new]'), i = +tr.dataset.new;
      news[i][el.dataset.nf] = el.value; news[i].error = '';
      if (el.dataset.nf === 'fullName') {
        const u = $('[data-nf="username"]', tr); if (u) u.placeholder = el.value.trim() ? t('saUserAuto', { u: userFrom(el.value) }) : '';
        // typing in the last blank line opens a fresh one below it
        if (i === news.length - 1 && el.value.trim()) { news.push(blank()); $('tbody').insertAdjacentHTML('beforeend', newHtml(news[news.length - 1], news.length - 1)); }
      }
      return refreshFoot();
    }
  };
  H.app.onsubmit = e => {
    if (e.target.matches('.gb-new')) { e.preventDefault(); return $('.gb-new .primary')?.click(); }
    if (!e.target.matches('.rm-info')) return;
    e.preventDefault();
    const name = $('#rm-name').value.trim();
    if (name) save({ name, grade: +$('#rm-grade').value });
  };
  H.app.onchange = e => {
    const el = e.target;
    if (el.id === 'hs-filt') { filt = el.value; sel.clear(); try { sessionStorage.setItem('hsFilt', filt); } catch { /* ignore */ } draw(); return loadSpeak(); }
    if (el.dataset.sel) { if (el.checked) sel.add(el.dataset.sel); else sel.delete(el.dataset.sel); return draw(); }
    if (el.dataset.act === 'pickall') { const ls = lines(); if (el.checked) ls.forEach(l => sel.add(l.key)); else sel.clear(); return draw(); }
    if (el.id === 'rm-signup') save({ signup: el.checked });
    else if (el.id === 'rm-max') save({ maxStudents: Math.max(0, +el.value || 0) });
    else if (el.dataset.course) save({ courses: $$('[data-course]').filter(x => x.checked).map(x => x.dataset.course) });
  };

  // the actions on lines: one at a time (buttons on the line) or the ticked ones (bulk bar)
  const give = async list => {
    const made = [];
    slipRoom = roomOf(list[0]?.room) || room;
    for (const l of list) {
      try { made.push(await rooms.ownAccount(l.id, { fullName: (val(l, 'fullName') || val(l, 'name')).trim() })); edits.delete(l.key); sel.delete(l.key); }
      catch (er) { H.toast(`${l.name}: ${H.errText(er)}`); }
    }
    await reload();
    if (made.length) slips = made; draw();
  };
  const reset = async list => {
    if (!(await ask(list.length === 1 ? t('saResetAsk', { name: list[0].name }) : t('rgResetAsk', { n: list.length })))) return;
    const made = [];
    for (const l of list) { try { made.push(await rooms.resetPassword(l.room || 0, l.id)); sel.delete(l.key); } catch (er) { H.toast(`${l.name}: ${H.errText(er)}`); } }
    await reload();
    if (made.length) slips = made; draw();
  };
  const remove = async list => {
    const del = list.filter(l => l.kind === 'managed'), out = list.filter(l => l.kind !== 'managed');
    const ask = list.length === 1 ? t(del.length ? 'rgDeleteAsk1' : 'rgLeaveAsk1', { name: list[0].name }) : t('rgRemoveAsk', { d: del.length, o: out.length });
    if (!(await ask(ask))) return;
    for (const l of list) {
      try {
        if (l.kind === 'managed') await rooms.removeStudent(l.room || 0, l.id);
        else if (l.kind === 'self') await classes.leave(l.link);
        else await editKid(l.id, { room: null });
        sel.delete(l.key); edits.delete(l.key);
      } catch (er) { H.toast(`${l.name}: ${H.errText(er)}`); }
    }
    await reload(); draw();
  };
  // to another class of this teacher: one box to pick the class
  const move = list => {
    const others = allRooms.filter(r => list.some(l => l.room !== r.id));
    if (!others.length) return H.toast(t('rgMoveNone'));
    const who = list.length === 1 ? esc(list[0].name) : t('rgMoveN', { n: list.length });
    const w = H.modal(`<form class="pgate"><div class="pg-head"><span class="pg-ico">${P.icon('kids', 22)}</span><div><h2>${t('rgMoveTitle', { who })}</h2></div></div>
      <small class="pg-note">${t('rgMoveNote')}</small>
      <div class="pg-in"><select id="rg-to" aria-label="${t('rgMoveTo')}">${others.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></div>
      <p class="gate-err" aria-live="polite"></p>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('back')}</button><button class="pbtn primary">${t('rgMoveGo')}</button></div></form>`, { cls: 'adult-modal' });
    $('[data-m="no"]', w).onclick = () => H.closeModal();
    $('form', w).onsubmit = async e => {
      e.preventDefault();
      const to = +$('#rg-to', w).value, btn = $('.pbtn.primary', w);
      btn.disabled = true;
      try {
        let moved = 0;
        const free = list.filter(x => x.loose).map(x => x.id);
        if (free.length) moved += (await rooms.move(0, to, free)).moved;
        for (const l of list.filter(x => !x.room && !x.loose)) { await editKid(l.id, { room: to }); moved++; }
        const from = [...new Set(list.filter(x => x.room && x.room !== to).map(x => x.room))];
        for (const f of from) moved += (await rooms.move(f, to, list.filter(x => x.room === f).map(x => x.id))).moved;
        const r = { moved };
        list.forEach(l => { sel.delete(l.key); edits.delete(l.key); });
        H.closeModal();
        H.toast(t('rgMoved', { n: r.moved, name: others.find(x => x.id === to).name }));
        await reload(); draw();
      } catch (er) { btn.disabled = false; $('.gate-err', w).textContent = H.errText(er); }
    };
  };
  const saveGrid = async btn => {
    btn.disabled = true;
    const ls = lines();
    try {
      for (const [key, ed] of [...edits]) {
        const l = ls.find(x => x.key === key);
        if (!l) { edits.delete(key); continue; }
        const body = { ...(ed.fullName !== undefined ? { fullName: ed.fullName.trim() } : {}), ...(ed.name !== undefined ? { name: ed.name.trim() } : {}) };
        try {
          if (l.kind === 'managed') await rooms.editStudent(l.room || 0, l.id, body); else await editKid(l.id, body);
          edits.delete(key);
        } catch (er) { H.toast(`${l.name}: ${H.errText(er)}`); }
      }
      const add = news.filter(r => r.fullName.trim());
      let made = [];
      if (add.length) {
        slipRoom = addRoom();
        const res = (await rooms.addStudents(slipRoom.id, add.map(r => ({ fullName: r.fullName, name: r.name, username: r.username })))).students;
        made = res.filter(x => !x.error);
        news = add.map((r, i) => ({ ...r, error: res[i].error || '' })).filter(r => r.error);
        news.push(blank());
        if (news.length > 1) H.toast(t('saFailed', { n: news.length - 1 }));
      }
      await reload();
      if (made.length) slips = made; else H.toast(t('rmSaved'));
      draw();
    } catch (er) { btn.disabled = false; failTo(H)(er); }
  };

  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.tab) { tab = b.dataset.tab; return draw(); }
    if (b.closest('.gb-new') && b.classList.contains('primary')) {
      e.preventDefault();
      const name = $('#gb-name').value.trim(); if (!name) return $('#gb-name').focus();
      b.disabled = true;
      try { const r = await books.add(id, name, $('#gb-frame').value); H.go(`${R.rooms}/${id}.${r.book.id}`); }
      catch (er) { b.disabled = false; failTo(H)(er); }
      return;
    }
    if (b.dataset.one) {
      const l = lines().find(x => x.key === b.closest('[data-key]').dataset.key); if (!l) return;
      return ({ give, reset, remove, move })[b.dataset.one]([l]);
    }
    if (b.dataset.bulk) {
      const picked = lines().filter(l => sel.has(l.key));
      if (b.dataset.bulk === 'give') return give(picked.filter(l => l.kind === 'old' && l.room));
      if (b.dataset.bulk === 'reset') return reset(picked.filter(l => l.kind === 'managed'));
      if (b.dataset.bulk === 'move') return move(picked);
      return remove(picked);
    }
    if (b.dataset.delnew) { news.splice(+b.dataset.delnew, 1); if (!news.length) news.push(blank()); return draw(); }
    if (b.dataset.usetpl) {
      b.disabled = true;
      try {
        const c = (await courses.fromTemplate(b.dataset.usetpl)).course;
        forgetCourses(); mine.push(c);
        room = (await rooms.save(id, { courses: [...room.courses, c.id] })).room;
        refreshMe().catch(() => {}); H.toast(t('rmTplMade', { name: c.name })); return draw();
      } catch (er) { b.disabled = false; return failTo(H)(er); }
    }
    if (act === 'unpick') { sel.clear(); return draw(); }
    if (act === 'row') { news.push(blank()); draw(); return $$('[data-nf="fullName"]').pop()?.focus(); }
    if (act === 'paste') { pasteOpen = !pasteOpen; draw(); return $('#sa-paste')?.focus(); }
    if (act === 'pastego') {
      const got = $('#sa-paste').value.split(/\r?\n/).map(x => x.split(/[;\t]/).map(y => y.trim())).filter(p => p[0]);
      news = [...news.filter(r => r.fullName.trim()), ...got.map(p => ({ ...blank(), fullName: p[0], name: p[1] || '', username: p[2] || '' })), blank()];
      pasteOpen = false; return draw();
    }
    if (act === 'save') return saveGrid(b);
    if (act === 'giveall') {
      const old = lines().filter(l => l.kind === 'old' && l.room);
      if (!(await ask(t('saGiveAllAsk', { n: old.length })))) return;
      return give(old);
    }
    if (act === 'print') return window.print();
    if (act === 'copyall') { const txt = slips.map(slipText).join('\n\n'); try { await navigator.clipboard.writeText(txt); H.toast(t('rmCopied')); } catch { H.toast(txt); } return; }
    if (act === 'slipsdone') { slips = null; return draw(); }
    if (act === 'copy') { try { await navigator.clipboard.writeText(room.code); H.toast(t('rmCopied')); } catch { H.toast(room.code); } return; }
    if (act === 'code') { if (!(await ask(t('rmNewCodeAsk')))) return; try { room = (await rooms.newCode(id)).room; draw(); } catch (er) { failTo(H)(er); } return; }
    if (act === 'delete') {
      try { await reload(); } catch (er) { return failTo(H)(er); }   // the numbers in the question are of now
      if (await deleteRoom(H, P, room)) H.go(R.rooms);
    }
  };
}
