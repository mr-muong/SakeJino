// Put a paper test into the test library. The admin: #/quan-tri/nhap, #/quan-tri/de/<id> (shown to every kid);
// a family or a class (đợt 2): #/ba-me/de/nhap, #/ba-me/de/<id> (shown to its own kids; it may ask to share it).
// 1. upload a photo / PDF / Word file -> the server sends it to doc-scan, the page shows the progress (or: start empty);
// 2. the draft (js/school/scan-import.js): lines the reader was unsure of are yellow; the admin fixes the text, marks the
//    right answers, removes names of children / schools, picks the pictures;
// 3. publish: every kid of that grade sees it in the test castle (term and subject chosen here).
import { examFromScan, columnSums } from './school/scan-import.js';
import { adminLib, assign, acct, refresh, isAdmin, isClass, classes, linked, books } from './account.js';
import { t } from './i18n.js';
import { R } from './adult/paths.js';
import { icon } from './parents.js';
import { noteModal } from './shared-tpl.js';
import { ask } from './dialog.js';

export const IMPORT_TEXT = {
  iLib: ['Thư viện đề', 'Test library'],
  iLibSub: ['Đề nhập từ giấy, hiện cho mọi bé của lớp đó trong Lâu đài thi.', 'Tests imported from paper, shown to every kid of that grade in the test castle.'],
  iNone: ['Chưa có đề nào.', 'No tests yet.'],
  iNew: ['Nhập đề mới', 'Import a test'],
  iMixed: ['trộn từ {n} đề, mỗi lần làm một đề khác', 'mixed from {n} tests, new mix each time'],
  iRoom: ['Lớp', 'Class'],
  iRoomAll: ['Tất cả học sinh', 'Every student'],
  iNoRoom: ['Chưa có lớp', 'In no class'],
  iAllClass: ['Chọn cả lớp', 'Whole class'],
  iRoomEmpty: ['Lớp này chưa có học sinh.', 'No students in this class yet.'],
  iEdit: ['Sửa', 'Edit'],
  iView: ['Xem', 'View'],
  iToFrame: ['Đưa vào khung đề', 'Save as a frame'],
  iToExam: ['Tạo bài thi', 'Make an exam'],
  iBank: ['Kho đề', 'Test bank'],
  iExams: ['Bài thi', 'Exams'],
  iNoExams: ['Chưa có bài thi nào. Tạo bài thi ở trên, từ một đề hoặc trộn nhiều đề.', 'No exams yet. Make one above, from one test or a mix.'],
  iFromOne: ['từ 1 đề', 'from one test'],
  iShuffled: ['đảo đáp án', 'shuffled choices'],
  iHide: ['Ẩn', 'Hide'], iShow: ['Hiện lại', 'Show'], iHidden: ['đang ẩn', 'hidden'],
  iQs: ['{n} câu', '{n} questions'],
  iTitleNew: ['Nhập đề vào thư viện', 'Import a test'],
  iTitleEdit: ['Sửa đề', 'Edit test'],
  iWhere: ['Đề cho', 'Test for'],
  iGrade: ['Lớp', 'Grade'], iSubject: ['Môn', 'Subject'], iTerm: ['Học kì', 'Term'],
  iLevel: ['Mức (ví dụ: Cơ bản, Nâng cao)', 'Level (e.g. Basic, Advanced)'],
  iFile: ['Ảnh chụp, PDF hoặc Word của đề', 'Photo, PDF or Word file of the test'],
  iRead: ['Đọc đề', 'Read the test'],
  iBlank: ['Soạn tay (không đọc file)', 'Type it in (no file)'],
  iScanOff: ['Máy đọc đề (doc-scan) chưa chạy trên máy chủ: vẫn soạn tay được.', 'The test reader (doc-scan) is not running on the server: you can still type the test in.'],
  iQueued: ['Đang chờ đọc, vị trí {n}…', 'Waiting, place {n}…'],
  iReading: ['Đang đọc… trang {a}/{b}', 'Reading… page {a}/{b}'],
  iReadingAny: ['Đang đọc…', 'Reading…'],
  iFailed: ['Không đọc được file ({e}). Thử ảnh rõ hơn hoặc soạn tay.', 'Could not read the file ({e}). Try a clearer photo or type it in.'],
  iCheck: ['Soát lại trước khi phát hành: sửa chữ đọc sai, chọn đáp án đúng, xóa tên bé / tên trường nếu có. Dòng vàng là chỗ máy đọc chưa chắc.',
    'Check before publishing: fix misread text, mark the right answers, remove children\'s or school names. Yellow = the reader was unsure.'],
  iTestTitle: ['Tên đề', 'Test name'],
  iPassageT: ['Tên bài đọc (nếu có)', 'Reading title (if any)'],
  iPassage: ['Bài đọc (nếu có)', 'Reading passage (if any)'],
  iQ: ['Câu', 'Q'],
  iPoints: ['Điểm', 'Points'],
  iPrompt: ['Đề bài', 'Question'],
  iOpt: ['Đáp án {k}', 'Option {k}'],
  iRight: ['Đúng', 'Right'],
  iAddOpt: ['Thêm đáp án', 'Add option'],
  iLabel: ['Chữ trước ô (ví dụ: 27 + 4 =)', 'Text before the box (e.g. 27 + 4 =)'],
  iAns: ['Đáp số', 'Answer'],
  iAddField: ['Thêm ô', 'Add box'],
  iColumn: ['Đặt tính cột dọc (bé điền từng chữ số như trên giấy)', 'Column sums (the child fills in each digit, as on paper)'],
  iMatch: ['Câu nối (bé kéo ô trái sang ô phải)', 'Matching (the child drags a left card to a right card)'],
  iMatchHint: ['Mỗi dòng: ô bên trái và ô bên phải nối với nó. Các ô phải giống nhau chỉ hiện một lần.', 'One row per pair: the left card and the right card it joins. Equal right cards show once.'],
  iColumnHint: ['Mỗi ô một phép tính, ví dụ 42 + 36 (đáp số tự tính nếu để trống).', 'One sum per box, e.g. 42 + 36 (the answer is worked out if left empty).'],
  iNeedSum: ['ô đặt tính cần một phép cộng / trừ, ví dụ 42 + 36', 'a column box needs a sum, e.g. 42 + 36'],
  iKey: ['Đáp án để chấm tay', 'Answer key for marking'],
  iPic: ['Hình', 'Picture'], iNoPic: ['Không hình', 'No picture'],
  iDel: ['Xóa câu', 'Delete question'],
  iAddQ: ['Thêm câu', 'Add question'],
  iPublish: ['Phát hành', 'Publish'],
  iSaveEdit: ['Lưu thay đổi', 'Save changes'],
  iDone: ['Đã đưa đề vào thư viện.', 'The test is in the library.'],
  iNeed: ['Câu {n}: {what}', 'Q{n}: {what}'],
  iNeedRight: ['chưa chọn đáp án đúng', 'no right answer chosen'],
  iNeedOpts: ['cần ít nhất 2 đáp án', 'needs at least 2 options'],
  iNeedField: ['ô nào cũng cần đáp số', 'every box needs an answer'],
  iNeedPrompt: ['chưa có đề bài', 'no question text'],
  iNeedTitle: ['Hãy đặt tên đề.', 'Give the test a name.'],
  iLeave: ['Bỏ bản nháp này?', 'Drop this draft?'],
  // đợt 2: own tests, sharing, assigning
  iOwnSub: ['Đề nhập từ giấy, chỉ các bé trong tài khoản này thấy. Muốn mọi gia đình cùng dùng: bấm Chia sẻ, người quản trị sẽ duyệt.',
    'Tests imported from paper, seen only by the children of this account. To let every family use one: press Share, the site admin approves it.'],
  iBy: ['của {u}', 'by {u}'],
  iShOff: ['quản trị đã bỏ chia sẻ', 'unshared by the admin'],
  iShAsked: ['chờ duyệt chia sẻ', 'waiting for approval'], iShOk: ['đã chia sẻ', 'shared'], iShNo: ['không được duyệt', 'not approved'],
  iShare: ['Chia sẻ', 'Share'], iUnshare: ['Rút chia sẻ', 'Stop sharing'],
  iApprove: ['Duyệt', 'Approve'], iDecline: ['Từ chối', 'Decline'],
  iShareTitle: ['Đề nghị chia sẻ đề', 'Ask to share this test'],
  iShareNote: ['Đề được duyệt sẽ hiện cho mọi gia đình. Chỉ chia sẻ đề bạn tự soạn hoặc được phép chia sẻ. Đề của thầy cô, nhà xuất bản hay sách giáo khoa chỉ dùng trong nhà / trong lớp.',
    'An approved test shows to every family. Share only tests you wrote or may share. Tests from teachers, publishers or textbooks stay in your family / class.'],
  iRights: ['Tôi có quyền chia sẻ đề này', 'I have the right to share this test'],
  iSend: ['Gửi đề nghị', 'Send'],
  iCancel: ['Thôi', 'Cancel'],
  iAsks: ['Đề chờ duyệt chia sẻ', 'Tests waiting to be shared'],
  iAssign: ['Giao bài', 'Assign'],
  iAssignTitle: ['Giao "{t}"', 'Assign "{t}"'],
  iAssignTo: ['Cho bé nào', 'For which children'],
  iBook: ['Ghi điểm vào sổ', 'Write the marks into'],
  iBookNone: ['Không ghi vào sổ (ôn tập, rèn luyện)', 'Not into a grade book (review, practice)'],
  iBookNote: ['Chọn cột điểm: điểm của em tự vào sổ mỗi khi cô mở sổ (lần làm cao nhất, chỉ ô còn trống).', 'Pick a column: each student\'s mark goes into the book when you open it (best try, empty cells only).'],
  iBookTaken: ['đang nối đề khác', 'linked to another test'],
  iBookLinked: ['Đã giao bài và nối với sổ điểm.', 'Assigned and linked to the grade book.'],
  iDue: ['Hạn làm', 'Due'], iNoDue: ['Không hạn', 'No due date'], iDays: ['{n} ngày', '{n} days'],
  iAssigned: ['Bài đã giao', 'Assigned tests'],
  iAssignedNone: ['Chưa giao bài nào.', 'Nothing assigned yet.'],
  iAssignedOk: ['Đã giao bài.', 'Assigned.'],
  iAllKids: ['mọi bé lớp {g}', 'every grade {g} child'],
  iUntil: ['hạn {d}', 'due {d}'],
  iTakeBack: ['Thu lại', 'Take back'],
  iNeedKid: ['Hãy chọn ít nhất một bé.', 'Pick at least one child.'],
  iNoKids: ['Chưa có bé nào: hãy thêm bé trước.', 'No children yet: add a child first.'],
  iTakeShare: ['Bỏ chia sẻ', 'Unshare'],
  iNeedFile: ['Hãy chọn file đề trước (hoặc bấm Soạn tay).', 'Choose the test file first (or type it in).'],
  iPagesLeft: ['Hôm nay còn đọc được {n}/{m} trang.', '{n} of {m} pages left today.'],
  iNoPages: ['Hôm nay đã hết trang đọc: vẫn soạn tay được.', 'No pages left today: you can still type the test in.'],
  iOwnRule: ['Đề tự nhập chỉ các bé trong tài khoản này thấy.', 'Imported tests are seen only by this account\'s children.'],
};
const TYPES = { choice: ['Chọn đáp án', 'Pick one'], fields: ['Điền vào ô', 'Fill in'], manual: ['Tự luận (chấm tay)', 'Written (marked by hand)'] };
const SUBJ = { toan: ['Toán', 'Maths'], tv: ['Tiếng Việt', 'Vietnamese'], ta: ['Tiếng Anh', 'English'] };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tt = pair => (document.documentElement.lang === 'en' ? pair[1] : pair[0]);

let draft = null;   // { id?, job?, pics: [], grade, subject, term, title, level, passageTitle, passage, questions: [...] }
let poll = null;
// where the list and the import page are: the admin page, or the parents' / teacher's corner
const ADMIN_AT = { list: '#/quan-tri/thu-vien', add: '#/quan-tri/nhap', edit: id => `#/quan-tri/de/${id}`, admin: true };
export const OWN_AT = { get list() { return R.tests; }, get add() { return `${R.tests}/nhap`; }, edit: id => `${R.tests}/${id}`, admin: false };
let at = ADMIN_AT;
let lastRoom = null;   // the class picked last in the assign box
const dayOf = ms => new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

// ── the list of tests: on the admin page (every test, approvals) or in the corner (own tests, share, assign) ──
const SHARE = { asked: 'iShAsked', ok: 'iShOk', no: 'iShNo', off: 'iShOff' };
function testRow(x, where) {
  const me = acct.user?.username;
  const mine = !where.admin || x.owner === me;
  const share = x.share && x.share !== 'all' && SHARE[x.share] ? ` · <span class="a-sh ${x.share}">${t(SHARE[x.share])}</span>` : '';
  const by = where.admin && x.owner && x.owner !== me ? ` · ${t('iBy', { u: esc(x.owner) })}` : '';
  if (where.mode === 'exam') return examRow(x);
  const bank = where.mode === 'bank';
  const btns = [
    `<a class="pbtn" href="#/thi/${esc(x.id)}/xem">${t('iView')}</a>`,
    x.mix ? '' : `<a class="pbtn" href="${where.edit(esc(x.id))}">${t('iEdit')}</a>`,
    `<button class="pbtn" data-lib-hide="${esc(x.id)}" data-hidden="${x.hidden ? 1 : 0}">${x.hidden ? t('iShow') : t('iHide')}</button>`,
    bank ? `<button class="pbtn" data-to-frame="${esc(x.id)}">📐 ${t('iToFrame')}</button>` : '',
    bank && !x.hidden ? `<button class="pbtn primary" data-to-exam="${esc(x.id)}">🎯 ${t('iToExam')}</button>` : '',
    !where.admin && !bank && !x.hidden && (x.owner === me || x.share === 'all' || x.share === 'ok') ? `<button class="pbtn" data-lib-assign="${esc(x.id)}">${t('iAssign')}</button>` : '',
    mine && x.share !== 'all' && (!x.share || x.share === 'no' || x.share === 'off') ? `<button class="pbtn" data-lib-share="${esc(x.id)}">${t('iShare')}</button>` : '',
    mine && x.share !== 'all' && (x.share === 'asked' || x.share === 'ok') ? `<button class="pbtn" data-lib-unshare="${esc(x.id)}">${t('iUnshare')}</button>` : '',
    !mine && where.admin && x.share === 'ok' ? `<button class="pbtn" data-lib-no="${esc(x.id)}">${t('iTakeShare')}</button>` : '',
  ].join('');
  return `<div class="prow alib ${x.hidden ? 'off' : ''}">
    <span class="prow-t"><b>${esc(x.title)}${x.level ? ` · ${esc(x.level)}` : ''}</b>
      <small>${t('iGrade')} ${x.grade} · ${tt(SUBJ[x.subject])} · ${t('iTerm')} ${x.term} · ${t('iQs', { n: x.questions.length ?? x.questions })}${bank && where.frameName?.(x) ? ` · 📐 ${esc(where.frameName(x))}` : ''}${x.mix ? ` · 🔀 ${t('iMixed', { n: (x.mix.from || []).length || 1 })}` : ''}${x.hidden ? ` · ${t('iHidden')}` : ''}${by}${share}${x.shareNote && ['no', 'off'].includes(x.share) ? ` · “${esc(x.shareNote)}”` : ''}</small></span>
    <span class="a-btns">${btns}</span></div>`;
}
// an exam (bài thi): made from one test or a mix; it is what the teacher gives
function examRow(x) {
  const n = (x.mix?.from || []).length;
  return `<div class="prow alib ${x.hidden ? 'off' : ''}">
    <span class="prow-t"><b>${x.mix && n > 1 ? '🔀 ' : '🎯 '}${esc(x.title)}</b>
      <small>${t('iGrade')} ${x.grade} · ${tt(SUBJ[x.subject])} · ${t('iTerm')} ${x.term} · ${t('iQs', { n: x.questions.length })} · ${n > 1 ? t('iMixed', { n }) : t('iFromOne')}${x.mix?.options ? ` · ${t('iShuffled')}` : ''}${x.hidden ? ` · ${t('iHidden')}` : ''}</small></span>
    <span class="a-btns"><a class="pbtn" href="#/thi/${esc(x.id)}/xem">${t('iView')}</a>
      <button class="pbtn" data-lib-hide="${esc(x.id)}" data-hidden="${x.hidden ? 1 : 0}">${x.hidden ? t('iShow') : t('iHide')}</button>
      ${x.hidden ? '' : `<button class="pbtn primary" data-lib-assign="${esc(x.id)}">${t('iAssign')}</button>`}</span></div>`;
}
export function libraryHtml(tests, where = ADMIN_AT, usage = null) {
  if (where.mode === 'exam') return `<section class="pgroup"><h2 class="split">${t('iExams')}<span>${tests.length}</span></h2>
    <div class="plist">${tests.map(examRow).join('') || `<p class="pempty">${t('iNoExams')}</p>`}</div></section>`;
  return `<section class="pgroup"><h2 class="split">${where.mode === 'bank' ? t('iBank') : t('iLib')}<span>${tests.length}</span></h2>
    <div class="plist">${tests.map(x => testRow(x, where)).join('') || `<p class="pempty">${t('iNone')}</p>`}
      <a class="prow plain accent" href="${where.add}">${icon('plus', 18)}<b>${t('iNew')}</b></a></div>
    <p class="pnote-s">${where.admin || isAdmin() ? t('iLibSub') : t('iOwnSub')}${usage && usage.quota != null ? ` ${t('iPagesLeft', { n: Math.max(0, usage.quota - usage.used), m: usage.quota })}` : ''}</p></section>`;
}
// the admin page: tests other accounts ask to share
export function asksHtml(asks) {
  if (!asks?.length) return '';
  return `<section class="pgroup"><h2 class="split">${t('iAsks')}<span>${asks.length}</span></h2><div class="plist">${asks.map(x => `<div class="prow alib">
    <span class="prow-t"><b>${esc(x.title)}${x.level ? ` · ${esc(x.level)}` : ''}</b>
      <small>${t('iBy', { u: esc(x.owner) })} · ${t('iGrade')} ${x.grade} · ${tt(SUBJ[x.subject])} · ${t('iTerm')} ${x.term} · ${t('iQs', { n: x.questions })}</small></span>
    <span class="a-btns"><a class="pbtn" href="#/thi/${esc(x.id)}/xem">${t('iView')}</a><a class="pbtn" href="${ADMIN_AT.edit(esc(x.id))}">${t('iEdit')}</a>
      <button class="pbtn primary" data-lib-ok="${esc(x.id)}">${t('iApprove')}</button>
      <button class="pbtn" data-lib-no="${esc(x.id)}">${t('iDecline')}</button></span></div>`).join('')}</div></section>`;
}
// the tests given to the kids of this account
export function assignedHtml(list) {
  const kidName = id => [...acct.kids, ...linked.list].find(k => k.id === id)?.name || '?';
  return `<section class="pgroup"><h2 class="split">${t('iAssigned')}<span>${list.length}</span></h2><div class="plist">${list.map(a => `<div class="prow">
    <span class="prow-ico tint-orange">${icon('test', 18)}</span>
    <span class="prow-t"><b>${esc(a.title)}</b><small>${a.kids.length ? a.kids.map(id => esc(kidName(id))).join(', ') : t('iAllKids', { g: a.grade })}${a.due ? ` · ${t('iUntil', { d: dayOf(a.due) })}` : ''}</small></span>
    <button class="pbtn" data-assign-drop="${a.id}">${t('iTakeBack')}</button></div>`).join('') || `<p class="pempty">${t('iAssignedNone')}</p>`}</div></section>`;
}
// H: { toast, route, errText, modal, closeModal }; tests: the list drawn; reload: draw again after a change
export function bindLibrary(H, reload, tests = []) {
  const run = async fn => { try { await fn(); reload(); } catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); } };
  $$('[data-lib-hide]').forEach(b => b.onclick = () => run(() => adminLib.hide(b.dataset.libHide, b.dataset.hidden !== '1')));
  $$('[data-lib-unshare]').forEach(b => b.onclick = () => run(() => adminLib.share(b.dataset.libUnshare, 'withdraw')));
  $$('[data-lib-ok]').forEach(b => b.onclick = () => run(() => adminLib.share(b.dataset.libOk, 'ok')));
  $$('[data-lib-no]').forEach(b => b.onclick = async () => {
    const note = await noteModal(H, { title: b.textContent.trim(), label: t('shWhyNo'), ok: b.textContent.trim(), need: true });
    if (note !== null) run(() => adminLib.share(b.dataset.libNo, 'no', undefined, note));
  });
  $$('[data-assign-drop]').forEach(b => b.onclick = () => run(() => assign.drop(+b.dataset.assignDrop)));
  $$('[data-lib-share]').forEach(b => b.onclick = () => {
    const w = H.modal(`<form class="pgate"><div class="pg-head"><span class="pg-ico">${icon('kids', 22)}</span><div><h2>${t('iShareTitle')}</h2></div></div>
      <small class="pg-note">${t('iShareNote')}</small>
      <label class="pset"><input type="checkbox" data-m="rights" aria-label="${t('iRights')}"> <b>${t('iRights')}</b></label>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('iCancel')}</button><button class="pbtn primary" data-m="ok" disabled>${t('iSend')}</button></div></form>`, { cls: 'adult-modal' });
    const tick = $('[data-m="rights"]', w);
    tick.onchange = () => { $('[data-m="ok"]', w).disabled = !tick.checked; };
    $('[data-m="no"]', w).onclick = () => H.closeModal();
    $('form', w).onsubmit = e => { e.preventDefault(); H.closeModal(); run(() => adminLib.share(b.dataset.libShare, 'ask', true)); };
  });
  $$('[data-lib-assign]').forEach(b => b.onclick = async () => {
    const x = tests.find(z => z.id === b.dataset.libAssign);
    if (!x) return;
    try { await refresh(); } catch { /* offline: the kids known here */ }   // kids added on another device
    // a class also gives tests to the students linked from their families (🏠)
    if (isClass()) { try { linked.list = (await classes.mine()).students.map(s => ({ ...s, home: true })); } catch { /* the last list */ } }
    const kids = [...acct.kids, ...(isClass() ? linked.list : [])];
    if (!kids.length) { H.toast(t('iNoKids')); return; }
    // a class: the column of a grade book the marks go into (none for review / practice tests)
    let cols = [];
    if (isClass()) { try { cols = (await books.cols()).cols; } catch { /* no books box */ } }
    const byBook = [...new Map(cols.map(c => [c.book, c])).values()];
    const bookBox = cols.length ? `<label class="aa-book"><small>${t('iBook')}</small><select data-m="book"><option value="">${t('iBookNone')}</option>
      ${byBook.map(b => `<optgroup data-room="${b.room}" label="${esc(`🏫 ${b.roomName} · 📒 ${b.bookName}`)}">${cols.filter(c => c.book === b.book).map(c =>
        `<option value="${c.book}|${esc(c.col)}" ${c.locked ? 'disabled' : ''} ${c.exam === x.id ? 'selected' : ''}>${esc(c.name)}${c.exam && c.exam !== x.id ? ` · ${t('iBookTaken')}` : ''}</option>`).join('')}</optgroup>`).join('')}
      </select><small class="muted">${t('iBookNote')}</small></label>` : '';
    // a class account picks a class first: the whole class is ticked, and the list shows only its students
    const rooms = isClass() ? acct.rooms || [] : [];
    const roomName = id => rooms.find(r => r.id === id)?.name || t('iNoRoom');
    const startRoom = rooms.find(r => r.id === lastRoom) || rooms.find(r => r.grade === x.grade) || rooms[0];
    const roomBox = rooms.length ? `<label class="aa-room"><small>${t('iRoom')}</small><select data-m="room">
      ${rooms.map(r => `<option value="${r.id}" ${r === startRoom ? 'selected' : ''}>🏫 ${esc(r.name)}</option>`).join('')}
      <option value="all">${t('iRoomAll')}</option><option value="none">${t('iNoRoom')}</option></select></label>` : '';
    const w = H.modal(`<form class="pgate aassign"><div class="pg-head"><span class="pg-ico">${icon('test', 22)}</span><div><h2>${t('iAssignTitle', { t: esc(x.title) })}</h2>
        <small>${t('iGrade')} ${x.grade} · ${tt(SUBJ[x.subject])}</small></div></div>
      ${roomBox}
      <div class="aa-to"><b>${t('iAssignTo')}</b>${rooms.length ? `<label class="aa-all"><input type="checkbox" data-m="all"> ${t('iAllClass')}</label>` : ''}</div>
      <div class="plist aa-kids">${kids.map(k => `<label class="pset" data-room="${k.room ?? ''}"><input type="checkbox" data-kid="${k.id}" aria-label="${esc(k.name)}" ${!rooms.length && +k.grade === x.grade ? 'checked' : ''}>
        <span class="prow-t"><b>${k.home ? '🏠 ' : ''}${esc(k.name)}</b><small>${rooms.length ? esc(roomName(k.room)) : `${t('iGrade')} ${k.grade ?? '?'}`}</small></span></label>`).join('')}
        <p class="pempty" data-m="empty" hidden>${t('iRoomEmpty')}</p></div>
      ${bookBox}
      <label><small>${t('iDue')}</small><select data-m="due">${[[0, t('iNoDue')], ...[3, 7, 14, 30].map(n => [n, t('iDays', { n })])].map(([v, l]) => `<option value="${v}" ${v === 7 ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="feedback bad" data-m="err"></p>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('iCancel')}</button><button class="pbtn primary">${t('iAssign')}</button></div></form>`, { cls: 'adult-modal' });
    $('[data-m="no"]', w).onclick = () => H.closeModal();
    const rsel = $('[data-m="room"]', w), all = $('[data-m="all"]', w);
    // the rows of the class picked ('all': every row, 'none': students in no class)
    const shown = () => $$('.aa-kids [data-room]', w).filter(r => !r.hidden);
    const syncAll = () => { if (all) { const c = shown().map(r => r.querySelector('input')); all.checked = !!c.length && c.every(i => i.checked); } };
    const showRoom = (tickAll = true) => {
      const v = rsel.value;
      $$('.aa-kids [data-room]', w).forEach(r => {
        const on = v === 'all' || (v === 'none' ? !rooms.some(x => String(x.id) === r.dataset.room) : r.dataset.room === v);
        r.hidden = !on;
        if (v !== 'all') r.querySelector('input').checked = on && tickAll;   // giving to one class: only its students
      });
      $('[data-m="empty"]', w).hidden = shown().length > 0;
      // the grade books of the class picked (every class: all of them)
      const bsel = $('[data-m="book"]', w);
      if (bsel) {
        $$('optgroup', bsel).forEach(g => { g.hidden = g.disabled = !(v === 'all' || g.dataset.room === v); });
        if (bsel.selectedOptions[0]?.parentElement?.disabled) bsel.value = '';
      }
      syncAll();
    };
    if (rsel) { rsel.onchange = () => { if (rsel.value !== 'all' && rsel.value !== 'none') lastRoom = +rsel.value; showRoom(rsel.value !== 'none'); }; showRoom(); }
    if (all) {
      all.onchange = () => shown().forEach(r => { r.querySelector('input').checked = all.checked; });
      $$('[data-kid]', w).forEach(c => c.addEventListener('change', syncAll));
    }
    $('form', w).onsubmit = async e => {
      e.preventDefault();
      const ids = $$('[data-kid]', w).filter(c => c.checked).map(c => +c.dataset.kid);
      if (!ids.length) { $('[data-m="err"]', w).textContent = t('iNeedKid'); return; }
      try {
        await assign.add({ examId: x.id, title: x.title, grade: x.grade, subject: x.subject, term: x.term, days: +$('[data-m="due"]', w).value, kids: ids });
        const pick = $('[data-m="book"]', w)?.value;
        if (pick) { const [bk, col] = pick.split('|'); await books.link(bk, col, x.id); }
        H.closeModal(); H.toast(t(pick ? 'iBookLinked' : 'iAssignedOk')); reload();
      } catch (er) { if (er.code === 'parent') { H.closeModal(); H.route(); } else $('[data-m="err"]', w).textContent = H.errText(er); }
    };
  });
}

// ── the import / edit page ──
export async function renderImport(H, id, where = ADMIN_AT) {
  clearTimeout(poll);
  if (where !== at) draft = null;   // a draft belongs to one page
  at = where;
  if (id) {
    if (!draft || draft.id !== id) {
      try { const x = (await adminLib.list()).tests.find(z => z.id === id); if (!x) { H.go(at.list); return; } draft = fromTest(x); }
      catch (e) { H.toast(H.errText(e)); return; }
    }
    return drawEditor(H);
  }
  if (draft && !draft.id && draft.questions) return drawEditor(H);
  drawUpload(H);
}

// open the editor on a draft made elsewhere: a test frame's empty questions, or a blank test (the teacher's Tests bank)
export function startDraft(d) { at = OWN_AT; draft = { pics: [], level: '', title: '', passage: '', passageTitle: '', ...d }; }
export { blankQ };

function head(title) {
  return `<header class="pbar"><a class="pbtn sq" href="${at.list}" data-a="back" aria-label="${t('back')}">${icon('back')}</a>
    <div class="pbar-t"><h1>${title}</h1></div></header>`;
}
const sel = (name, opts, cur) => `<select data-f="${name}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
const whereHtml = d => `<div class="a-grid3">
  <label><small>${t('iGrade')}</small>${sel('grade', [1, 2, 3, 4, 5].map(g => [g, g]), d.grade)}</label>
  <label><small>${t('iSubject')}</small>${sel('subject', Object.entries(SUBJ).map(([k, v]) => [k, tt(v)]), d.subject)}</label>
  <label><small>${t('iTerm')}</small>${sel('term', [[1, 1], [2, 2]], d.term)}</label></div>`;

function drawUpload(H) {
  const d = draft = draft && !draft.questions ? draft : { grade: 2, subject: 'toan', term: 1, level: '', pics: [] };
  H.app.innerHTML = `<div class="ppage admin-page">${head(t('iTitleNew'))}
    <section class="pgroup"><form class="plist pad ainv-form aimp-up">
      <b>${t('iWhere')}</b>${whereHtml(d)}
      <label><small>${t('iLevel')}</small><input data-f="level" maxlength="40" value="${esc(d.level)}"></label>
      <label><small>${t('iFile')}</small><input id="imp-file" type="file" accept="image/*,.pdf,.docx,.heic"></label>
      ${at.admin ? '' : `<p class="pnote-s">${t('iOwnRule')}</p>`}
      <p class="aimp-msg" aria-live="polite"></p>
      <div class="a-btns"><button class="pbtn primary" data-a="read">${icon('test', 16)} ${t('iRead')}</button>
        <button type="button" class="pbtn" data-a="blank">${icon('pen', 16)} ${t('iBlank')}</button></div>
    </form></section></div>`;
  bindWhere(d);
  const msg = $('.aimp-msg');
  adminLib.scanOk().then(r => {
    if (!r.ok) msg.textContent = t('iScanOff');
    else if (r.quota != null) msg.textContent = r.used >= r.quota ? t('iNoPages') : t('iPagesLeft', { n: r.quota - r.used, m: r.quota });
  }).catch(() => {});
  $('[data-a="blank"]').onclick = () => {
    Object.assign(d, { title: '', questions: [blankQ(1)] });
    drawEditor(H);
  };
  $('.aimp-up').onsubmit = async e => {
    e.preventDefault();
    const f = $('#imp-file').files[0];
    if (!f) { msg.textContent = t('iNeedFile'); $('#imp-file').focus(); return; }
    $('[data-a="read"]').disabled = true;
    try {
      let j = await adminLib.scan(f);
      d.file = f.name;
      const step = async () => {
        if (!$('.aimp-up')) return;   // left the page
        if (j.status === 'failed') { msg.textContent = t('iFailed', { e: j.error || '?' }); $('[data-a="read"]').disabled = false; return; }
        if (j.result) {
          const x = examFromScan(j.result);
          Object.assign(d, { job: j.id, title: x.title === j.result.source?.file ? f.name.replace(/\.\w+$/, '') : x.title,
            questions: x.questions.length ? x.questions.map(q => fromScanQ(q, j.id)) : [blankQ(1)] });
          d.pics = [...new Set(d.questions.flatMap(q => q.pics))];
          drawEditor(H); return;
        }
        msg.textContent = j.status === 'queued' ? t('iQueued', { n: j.position || 1 })
          : j.pagesTotal ? t('iReading', { a: j.pagesDone || 0, b: j.pagesTotal }) : t('iReadingAny');
        poll = setTimeout(async () => { try { j = await adminLib.job(j.id); step(); } catch (er) { if (er.code === 'parent') { H.route(); return; } msg.textContent = H.errText(er); $('[data-a="read"]').disabled = false; } }, 3000);
      };
      step();
    } catch (er) { if (er.code === 'parent') { H.route(); return; } msg.textContent = H.errText(er); $('[data-a="read"]').disabled = false; }
  };
}
function bindWhere(d) {
  $$('[data-f]').forEach(el => el.addEventListener('input', () => {
    const k = el.dataset.f;
    d[k] = ['grade', 'term'].includes(k) ? +el.value : el.value;
  }));
}

const blankQ = number => ({ number, type: 'choice', prompt: '', options: ['', '', '', ''], correct: null, fields: [], column: false, match: false, answer: '', points: 1, img: '', pics: [], doubt: [] });
// a draft question from the scan: the picture crops become 'scan:<job>/<file>'
function fromScanQ(q, job) {
  const pics = (q.pics || []).map(p => `scan:${job}/${String(p).replace(/^pictures\//, '')}`);
  return { number: q.number, type: q.type, prompt: q.prompt || '', options: q.options ? [...q.options] : ['', '', '', ''], correct: null,
    fields: q.fields ? q.fields.map(f => ({ ...f })) : q.type === 'fields' ? Array.from({ length: Math.max(1, Math.min(12, q.blanks || 1)) }, () => ({ label: '', answer: '' })) : [],
    column: !!q.column, match: !!q.match,
    answer: '', points: q.points || 1, img: pics[0] || '', pics, doubt: q.doubt || [] };
}
function fromTest(x) {
  return { id: x.id, frame: x.frame || '', grade: x.grade, subject: x.subject, term: x.term, title: x.title, level: x.level || '', passageTitle: x.passageTitle || '', passage: x.passage || '',
    pics: [], questions: x.questions.map(q => ({ ...blankQ(q.number), ...q, options: q.options || ['', '', '', ''], correct: q.correct ?? null,
      fields: q.fields || [], answer: q.type === 'choice' ? '' : q.answer || '', img: q.img || '', pics: q.img ? [q.img] : [], doubt: [] })) };
}
const picUrl = p => (p.startsWith('scan:') ? `/api/lib/scan/${p.slice(5).replace('/', '/pic/')}` : encodeURI(p));

function qHtml(q, k) {
  const types = Object.entries(TYPES).map(([v, l]) => [v, tt(l)]);
  const opts = q.type !== 'choice' ? '' : `<div class="aq-opts">${q.options.map((o, i) => `<div class="aq-opt">
      <label class="aq-right"><input type="radio" name="right-${k}" data-q="${k}" data-right="${i}" ${q.correct === i ? 'checked' : ''}> ${String.fromCharCode(65 + i)}</label>
      <input data-q="${k}" data-opt="${i}" value="${esc(o)}" maxlength="300" aria-label="${t('iOpt', { k: String.fromCharCode(65 + i) })}">
      <button type="button" class="pbtn sq" data-q="${k}" data-delopt="${i}" aria-label="−">${icon('close', 14)}</button></div>`).join('')}
      ${q.options.length < 6 ? `<button type="button" class="pbtn" data-q="${k}" data-a="addopt">${icon('plus', 14)} ${t('iAddOpt')}</button>` : ''}</div>`;
  const fields = q.type !== 'fields' ? '' : `<label class="aq-col"><input type="checkbox" data-q="${k}" data-col ${q.column ? 'checked' : ''}> ${t('iColumn')}</label>
      ${q.column ? `<small>${t('iColumnHint')}</small>` : ''}
      <label class="aq-col"><input type="checkbox" data-q="${k}" data-match ${q.match ? 'checked' : ''}> ${t('iMatch')}</label>
      ${q.match ? `<small>${t('iMatchHint')}</small>` : ''}
      <div class="aq-opts">${q.fields.map((f, i) => `<div class="aq-opt">
      <input data-q="${k}" data-flabel="${i}" value="${esc(f.label)}" maxlength="200" placeholder="${t('iLabel')}">
      <input class="aq-short" data-q="${k}" data-fans="${i}" value="${esc(f.answer)}" maxlength="100" placeholder="${t('iAns')}">
      <button type="button" class="pbtn sq" data-q="${k}" data-delfield="${i}" aria-label="−">${icon('close', 14)}</button></div>`).join('')}
      ${q.fields.length < 12 ? `<button type="button" class="pbtn" data-q="${k}" data-a="addfield">${icon('plus', 14)} ${t('iAddField')}</button>` : ''}</div>`;
  const key = q.type === 'choice' ? '' : `<label><small>${t('iKey')}</small><textarea data-q="${k}" data-k="answer" rows="2" maxlength="1000">${esc(q.answer)}</textarea></label>`;
  const pics = q.pics.length ? `<div class="aq-pics"><small>${t('iPic')}</small>
      <label class="aq-pic"><input type="radio" name="pic-${k}" data-q="${k}" data-pic="" ${!q.img ? 'checked' : ''}> ${t('iNoPic')}</label>
      ${q.pics.map(p => `<label class="aq-pic"><input type="radio" name="pic-${k}" data-q="${k}" data-pic="${esc(p)}" ${q.img === p ? 'checked' : ''}><img src="${picUrl(p)}" alt=""></label>`).join('')}</div>` : '';
  return `<div class="plist pad aq ${q.doubt.length ? 'doubt' : ''}" data-qi="${k}">
    <div class="aq-head"><b>${t('iQ')}</b><input class="aq-num" type="number" min="1" max="99" data-q="${k}" data-k="number" value="${q.number}">
      ${`<select data-q="${k}" data-k="type">${types.map(([v, l]) => `<option value="${v}" ${q.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`}
      <label class="aq-pts"><small>${t('iPoints')}</small><input type="number" min="0.25" max="10" step="0.25" data-q="${k}" data-k="points" value="${q.points}"></label>
      <button type="button" class="pbtn sq" data-q="${k}" data-a="delq" aria-label="${t('iDel')}">${icon('close', 16)}</button></div>
    ${q.doubt.length ? `<p class="aq-doubt">⚠ ${q.doubt.map(esc).join(' · ')}</p>` : ''}
    <label><small>${t('iPrompt')}</small><textarea data-q="${k}" data-k="prompt" rows="${Math.min(8, 2 + Math.floor(q.prompt.length / 70))}" maxlength="2000">${esc(q.prompt)}</textarea></label>
    ${opts}${fields}${key}${pics}</div>`;
}

function drawEditor(H) {
  const d = draft;
  H.app.innerHTML = `<div class="ppage admin-page aimp">${head(d.id ? t('iTitleEdit') : t('iTitleNew'))}
    <section class="pgroup"><p class="aq-doubt">${t('iCheck')}</p>
      <div class="plist pad ainv-form">
        <label><small>${t('iTestTitle')}</small><input data-f="title" maxlength="80" value="${esc(d.title)}"></label>
        ${whereHtml(d)}
        <label><small>${t('iLevel')}</small><input data-f="level" maxlength="40" value="${esc(d.level)}"></label>
        <label><small>${t('iPassageT')}</small><input data-f="passageTitle" maxlength="80" value="${esc(d.passageTitle || '')}"></label>
        <label><small>${t('iPassage')}</small><textarea data-f="passage" rows="3" maxlength="6000">${esc(d.passage || '')}</textarea></label>
      </div></section>
    <section class="pgroup aqs">${d.questions.map(qHtml).join('')}
      <button type="button" class="pbtn" data-a="addq">${icon('plus', 16)} ${t('iAddQ')}</button></section>
    <section class="pgroup"><p class="feedback bad aimp-err" aria-live="polite"></p>
      <button class="pbtn primary" data-a="publish">${d.id ? t('iSaveEdit') : t('iPublish')}</button></section></div>`;
  bindWhere(d);
  const redraw = () => { const y = scrollY; drawEditor(H); scrollTo(0, y); };
  const Q = el => d.questions[+el.dataset.q];
  // typing changes the draft without drawing again (the cursor stays)
  $$('[data-q][data-k]').forEach(el => el.addEventListener('input', () => {
    const q = Q(el), k = el.dataset.k;
    if (k === 'type') return;
    q[k] = ['number', 'points'].includes(k) ? Number(el.value) : el.value;
  }));
  $$('[data-q][data-k="type"]').forEach(el => el.onchange = () => {
    const q = Q(el); q.type = el.value;
    if (q.type === 'fields' && !q.fields.length) q.fields = [{ label: '', answer: '' }];
    redraw();
  });
  $$('[data-opt]').forEach(el => el.addEventListener('input', () => { Q(el).options[+el.dataset.opt] = el.value; }));
  $$('[data-right]').forEach(el => el.onchange = () => { Q(el).correct = +el.dataset.right; });
  $$('[data-flabel]').forEach(el => el.addEventListener('input', () => { Q(el).fields[+el.dataset.flabel].label = el.value; }));
  $$('[data-fans]').forEach(el => el.addEventListener('input', () => { Q(el).fields[+el.dataset.fans].answer = el.value; }));
  $$('[data-pic]').forEach(el => el.onchange = () => { Q(el).img = el.dataset.pic; });
  $$('[data-col]').forEach(el => el.onchange = () => { Q(el).column = el.checked; if (el.checked) Q(el).match = false; redraw(); });
  $$('[data-match]').forEach(el => el.onchange = () => { Q(el).match = el.checked; if (el.checked) Q(el).column = false; redraw(); });
  $$('[data-delopt]').forEach(el => el.onclick = () => {
    const q = Q(el), i = +el.dataset.delopt; q.options.splice(i, 1);
    if (q.correct === i) q.correct = null; else if (q.correct > i) q.correct--;
    redraw();
  });
  $$('[data-delfield]').forEach(el => el.onclick = () => { Q(el).fields.splice(+el.dataset.delfield, 1); redraw(); });
  $$('[data-a="addopt"]').forEach(el => el.onclick = () => { Q(el).options.push(''); redraw(); });
  $$('[data-a="addfield"]').forEach(el => el.onclick = () => { Q(el).fields.push({ label: '', answer: '' }); redraw(); });
  $$('[data-a="delq"]').forEach(el => el.onclick = () => { d.questions.splice(+el.dataset.q, 1); redraw(); });
  $('[data-a="addq"]').onclick = () => { d.questions.push(blankQ((d.questions.at(-1)?.number || 0) + 1)); redraw(); };
  $('[data-a="back"]').onclick = e => {   // the site's own question: the link waits for the answer
    e.preventDefault(); const href = e.currentTarget.getAttribute('href');
    ask(t('iLeave')).then(ok => { if (ok) { draft = null; location.hash = href; } });
  };
  $('[data-a="publish"]').onclick = async () => {
    const err = $('.aimp-err');
    const problem = check(d);
    if (problem) { err.textContent = problem; return; }
    try {
      const test = toTest(d);
      if (d.id) await adminLib.save(d.id, test); else await adminLib.add(test);
      draft = null; H.toast(t('iDone')); H.go(at.list);
    } catch (e) { if (e.code === 'parent') H.route(); else err.textContent = H.errText(e); }   // the draft stays after the password
  };
}

function check(d) {
  if (!String(d.title || '').trim()) return t('iNeedTitle');
  for (const q of d.questions) {
    const need = what => t('iNeed', { n: q.number, what: t(what) });
    if (!q.prompt.trim()) return need('iNeedPrompt');
    if (q.type === 'choice') {
      const filled = q.options.filter(o => o.trim());
      if (filled.length < 2) return need('iNeedOpts');
      if (q.correct == null || !q.options[q.correct]?.trim()) return need('iNeedRight');
    }
    if (q.type === 'fields' && q.column) {
      // each box is a sum; an empty answer is worked out from it
      for (const f of q.fields) {
        const s = columnSums(f.label)[0];
        if (!s || columnSums(f.label).length > 1) return need('iNeedSum');
        f.label = s.label;
        if (!f.answer.trim()) f.answer = s.answer;
      }
    }
    if (q.type === 'fields' && (!q.fields.length || q.fields.some(f => !f.answer.trim()))) return need('iNeedField');
  }
  return '';
}
function toTest(d) {
  return {
    grade: d.grade, subject: d.subject, term: d.term, title: d.title.trim(), level: (d.level || '').trim(), ...(d.frame ? { frame: d.frame } : {}),
    ...(d.passage?.trim() ? { passage: d.passage.trim(), passageTitle: (d.passageTitle || '').trim() } : {}),
    questions: d.questions.map(q => {
      const out = { number: q.number, type: q.type, prompt: q.prompt.trim(), points: q.points || 1 };
      if (q.img) out.img = q.img;
      if (q.type === 'choice') {
        // empty options are dropped; the right answer moves with them
        const keep = q.options.map((o, i) => [o.trim(), i]).filter(([o]) => o);
        out.options = keep.map(([o]) => o); out.correct = keep.findIndex(([, i]) => i === q.correct);
      }
      if (q.type === 'fields') out.fields = q.fields.map(f => ({ label: f.label.trim(), answer: f.answer.trim() }));
      if (q.type === 'fields' && q.column) out.column = true;
      else if (q.type === 'fields' && q.match) out.match = true;
      if (q.type !== 'choice' && q.answer.trim()) out.answer = q.answer.trim();
      return out;
    }),
  };
}
