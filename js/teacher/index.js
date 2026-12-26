// The teacher's area (THIET-KE-3-KHU.md): its own address #/co and a navigation bar of five places.
//   #/co                     overview: what needs doing, the classes
//   #/co/lop[/<id>[.<book>]] the classes; one class with its tabs (students, courses, given tests, grade books, settings)
//   #/co/hoc-sinh[/<kid>]    every student, filtered by class; one linked student's tests
//   #/co/kho/mon|de|khung    the teacher's library: courses, tests, grade-book frames
//   #/co/tai-khoan           name, password, app, sign out
// The pages of a class, a course, a test and a grade book are the shared ones (rooms.js, course-edit.js, gradebook.js,
// admin-import.js); they draw into the main column of this area and take their links from adult/paths.js.
import { makeDemo } from './demo.js';
import { acct, assign, rooms as roomsApi, shared, saveProfile, changePassword, grownTitle, refreshMe } from '../account.js';
import { t, tr, addText } from '../i18n.js';
import { icon, head, row, group, ownTestsPage, renderParentPage, viewGroup, bindView } from '../parents.js';
import { deleteRoom, editRoom, renderRoomPages, renderStudentsPage } from '../rooms.js';
import { renderCoursePages } from '../course-edit.js';
import { renderFrames, renderBook } from '../gradebook.js';
import { gradeName } from '../school/index.js';
import { R } from '../adult/paths.js';
import { shell } from '../adult/shell.js';
import { renderBank, renderExams, renderTestFrames } from './tests.js';

addText({
  coNavHome: ['Tổng quan', 'Overview'],
  coNavRooms: ['Lớp học', 'Classes'],
  coNavStudents: ['Học sinh', 'Students'],
  coNavLib: ['Kho của tôi', 'My library'],
  coNavAcct: ['Tài khoản', 'Account'],
  coHello: ['Chào {who}', 'Hello {who}'],
  coSum: ['{r} lớp · {s} học sinh', '{r} classes · {s} students'],
  coTodo: ['Việc cần làm', 'To do'],
  coTodoNone: ['Không có việc nào đang chờ.', 'Nothing waiting.'],
  coDue: ['"{t}" hết hạn {d}', '"{t}" is due {d}'],
  coLate: ['"{t}" đã quá hạn {d}', '"{t}" was due {d}'],
  coLoose: ['{n} học sinh chưa có lớp', '{n} students in no class'],
  coProp: ['Đề xuất "{n}": {s}', 'Proposal "{n}": {s}'],
  coSee: ['Xem', 'View'],
  coMyRooms: ['Lớp của tôi', 'My classes'],
  coNoRoom: ['Cô chưa có lớp nào. Tạo lớp đầu tiên để có mã lớp cho học sinh.', 'No class yet. Make the first one to get a class code.'],
  coNewRoom: ['Lớp mới', 'New class'],
  coRoomCard: ['{g} · {s} học sinh · {c} môn', '{g} · {s} students · {c} courses'],
  coCode: ['Mã {c}', 'Code {c}'],
  coRoomsSub: ['Mỗi lớp có mã riêng; bấm vào lớp để quản lý học sinh, môn, bài giao, sổ điểm', 'Each class has its own code; open one to manage it'],
  coColName: ['Lớp', 'Class'], coColGrade: ['Khối', 'Grade'], coColCode: ['Mã lớp', 'Code'], coColKids: ['Học sinh', 'Students'], coColCourses: ['Môn', 'Courses'],
  coEdit: ['Sửa', 'Edit'], coDel: ['Xoá', 'Delete'],
  coGone: ['Lớp đã xoá ({n})', 'Deleted classes ({n})'],
  coGoneSub: ['{g} · {s} học sinh · {b} sổ điểm · xoá ngày {d}', '{g} · {s} students · {b} grade books · deleted {d}'],
  coBack: ['Khôi phục', 'Restore'],
  coBackDone: ['Đã khôi phục lớp, {n} học sinh trở lại.', 'Class restored, {n} students are back.'],
  coBackSome: ['Đã khôi phục lớp, {n} học sinh trở lại; {l} em chưa vào lại được vì đã đủ số học sinh hoặc số lớp.', 'Class restored, {n} students are back; {l} could not return (no places left).'],
  coLibCourses: ['Môn học', 'Courses'],
  coLibTests: ['Bài thi', 'Tests'],
  coLibCourseFrames: ['Khung giáo trình', 'Course frames'],
  coLibBank: ['Kho đề', 'Test bank'],
  coLibTestFrames: ['Khung đề', 'Test frames'],
  coLibFrames: ['Khung sổ điểm', 'Grade-book frames'],
  coAcct: ['Tài khoản', 'Account'],
  coMe: ['Thông tin của cô', 'About you'],
  coName: ['Tên hiển thị', 'Display name'],
  coGender: ['Xưng hô', 'Title'],
  coF: ['Cô', 'Ms'], coM: ['Thầy', 'Mr'], coNone: ['Không ghi', 'None'],
  coSaved: ['Đã lưu.', 'Saved.'],
  coUser: ['Tên đăng nhập', 'Username'],
  coPw: ['Đổi mật khẩu', 'Change password'],
  coPwHint: ['Ít nhất 8 ký tự', 'At least 8 characters'],
  coSave: ['Lưu', 'Save'],
  coApp: ['Ứng dụng', 'App'],
  coLogout: ['Đăng xuất', 'Sign out'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const NAV = [['', 'home', 'coNavHome'], ['lop', 'school', 'coNavRooms'], ['hoc-sinh', 'kids', 'coNavStudents'], ['kho', 'book', 'coNavLib'], ['tai-khoan', 'user', 'coNavAcct']];
const ROOTS = new Set(['#/', '#/ai-choi', R.home, '#/co/kho/mon', '#/co/kho/thi', '#/co/kho/de', ...NAV.map(([k]) => `#/co${k ? `/${k}` : ''}`)]);
// page header inside the area: no back arrow on a top page (the navigation bar is the way back)
const coHead = o => head(ROOTS.has(o.back) ? { ...o, back: '' } : o);
const P = { head: coHead, row, group, icon };

// H: the corner helpers from app.js; parts: the hash after #/co
export function renderTeacher(H, parts) {
  const [sec = '', a, b] = parts;
  // view as a student: the kid's own look, full screen
  if (sec === 'kho' && a === 'mon' && String(b || '').startsWith('~hs')) return renderCoursePages(H, P, b);
  const h = shell(H, '#/co', NAV.map(([k, ic, l]) => [k, ic, t(l)]), sec, t('coNavHome'));
  switch (sec) {
    case '': return overview(h);
    case 'lop': return a ? renderRoomPages(h, P, a) : roomsPage(h);
    case 'hoc-sinh': return a ? renderParentPage(h, 'lop', a) : renderStudentsPage(h, P);
    case 'kho': return library(h, a || 'mon', b);
    case 'tai-khoan': return accountPage(h);
    default: H.go('#/co');
  }
}

// ── overview ──
async function overview(H) {
  const rooms = acct.rooms || [];
  const kids = rooms.reduce((n, r) => n + (r.students || 0), 0);
  H.app.innerHTML = `<div class="ppage co-page">
    ${coHead({ back: '', title: t('coHello', { who: esc(grownTitle()) }), sub: t('coSum', { r: rooms.length, s: kids }),
      right: `<a class="pbtn primary" href="${R.rooms}/moi">${icon('plus', 16)} ${t('coNewRoom')}</a>` })}
    <section class="pgroup"><h2>${t('coTodo')}</h2><div class="plist co-todo"><p class="pempty">…</p></div></section>
    <section class="pgroup"><h2>${t('coMyRooms')}</h2>${roomCards(rooms)}</section>
    ${!rooms.length ? `<section class="pgroup"><h2>${t('dmTitle')}</h2><div class="plist pad"><small class="muted">${t('dmSub')}</small>
      <div class="pw-line"><span class="grow"></span><button class="pbtn primary" data-act="demo">📦 ${t('dmMake')}</button></div></div></section>` : ''}</div>`;
  const dmb = $('[data-act="demo"]');
  if (dmb) dmb.onclick = () => makeDemo(H, 0, acct.user.username, () => refreshMe().then(() => H.route()));
  // what needs doing: tests due soon or late, students in no class, answered proposals
  const items = [];
  const day = ms => new Date(ms).toLocaleDateString('vi-VN');
  try {
    const [a, p] = await Promise.all([assign.list().catch(() => ({ assigned: [] })), shared.mine().catch(() => ({ list: [] }))]);
    const now = Date.now();
    for (const x of a.assigned) if (x.due && x.due - now < 3 * 864e5 && now - x.due < 7 * 864e5)
      items.push([t(x.due < now ? 'coLate' : 'coDue', { t: esc(x.title), d: day(x.due) }), R.exams, x.due < now ? 'red' : 'orange']);
    for (const x of p.list) if (x.status !== 'ask' && now - x.updated < 14 * 864e5)
      items.push([t('coProp', { n: esc(x.name), s: t(`shSt_${x.status}`) }), x.kind === 'frame' ? R.frames : R.courses, x.status === 'no' ? 'grey' : 'green']);
  } catch { /* offline: no list */ }
  const loose = (acct.kids || []).filter(k => !rooms.some(r => r.id === k.room)).length + (acct.loose || 0);
  if (loose && (rooms.length || acct.loose)) items.push([t('coLoose', { n: loose }), R.students, 'orange']);
  const box = $('.co-todo');
  if (box) box.innerHTML = items.length ? items.map(([text, href, tint]) => `<a class="prow" href="${href}"><span class="prow-ico tint-${tint}">${icon('warn', 18)}</span>
    <span class="prow-t"><b>${text}</b></span><span class="pbadge">${t('coSee')}</span></a>`).join('') : `<p class="pempty">${t('coTodoNone')}</p>`;
}
const roomCards = rooms => (rooms.length ? `<div class="co-cards">${rooms.map(r => `<a class="co-card" href="${R.rooms}/${r.id}">
    <b>${esc(r.name)}</b><small>${t('coRoomCard', { g: esc(tr(gradeName(r.grade))), s: r.students || 0, c: r.courses || 0 })}</small>
    <code>${t('coCode', { c: esc(r.code || '') })}</code></a>`).join('')}</div>` : `<p class="pnote-s">${t('coNoRoom')}</p>`);

// ── the classes: open, edit, delete; deleted ones can come back ──
let goneOpen = false;
function roomsPage(H) {
  let full = null;   // rooms.list(): what the boxes need (students, grade books) and the deleted classes
  const draw = () => {
    const list = acct.rooms || [], gone = full?.gone || [];
    H.app.innerHTML = `<div class="ppage co-page">
    ${coHead({ back: '', title: t('coNavRooms'), sub: t('coRoomsSub'), right: `<a class="pbtn primary" href="${R.rooms}/moi">${icon('plus', 16)} ${t('coNewRoom')}</a>` })}
    ${list.length ? `<section class="pgroup"><div class="plist"><table class="co-table co-rooms"><thead><tr><th>${t('coColName')}</th><th>${t('coColGrade')}</th><th>${t('coColCode')}</th><th>${t('coColKids')}</th><th>${t('coColCourses')}</th><th></th></tr></thead>
      <tbody>${list.map(r => `<tr data-href="${R.rooms}/${r.id}"><td><a href="${R.rooms}/${r.id}"><b>${esc(r.name)}</b></a></td><td>${esc(tr(gradeName(r.grade)))}</td>
        <td><code>${esc(r.code || '')}</code></td><td data-l="${t('coColKids')}">${r.students || 0}</td><td data-l="${t('coColCourses')}">${r.courses || 0}</td>
        <td class="co-act"><button class="pbtn sm" data-edit="${r.id}" aria-label="${t('coEdit')}: ${esc(r.name)}">${icon('pen', 14)} ${t('coEdit')}</button>
          <button class="pbtn sm danger" data-del="${r.id}" aria-label="${t('coDel')}: ${esc(r.name)}">${icon('close', 14)} ${t('coDel')}</button></td></tr>`).join('')}</tbody></table></div></section>`
      : `<p class="pnote-s">${t('coNoRoom')}</p>`}
    ${gone.length ? `<details class="pgroup co-gone" ${goneOpen ? 'open' : ''}><summary>${t('coGone', { n: gone.length })}</summary><div class="plist">${gone.map(r => `<div class="pset"><span class="prow-t"><b>${esc(r.name)}</b>
        <small>${t('coGoneSub', { g: esc(tr(gradeName(r.grade))), s: r.students, b: r.books, d: new Date(r.at).toLocaleDateString('vi-VN') })}</small></span>
        <button class="pbtn sm" data-back="${r.id}" aria-label="${t('coBack')}: ${esc(r.name)}">${t('coBack')}</button></div>`).join('')}</div></details>` : ''}</div>`;
    const d = $('.co-gone', H.app); if (d) d.ontoggle = () => { goneOpen = d.open; };
  };
  const fail = e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));
  const here = () => location.hash === R.rooms;
  const load = async () => { full = await roomsApi.list(); if (here()) draw(); };
  draw();
  load().catch(fail);
  H.app.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) { const row2 = !e.target.closest('a') && e.target.closest('tr[data-href]'); if (row2) H.go(row2.dataset.href); return; }
    const { edit, del, back } = b.dataset;
    if (!edit && !del && !back) return;
    b.disabled = true;
    try {
      if (back) {
        const r = await roomsApi.restore(+back); full = r; await refreshMe();
        H.toast(t(r.left ? 'coBackSome' : 'coBackDone', { n: r.back, l: r.left }));
        if (here()) draw();
        return;
      }
      await load();   // the numbers in the question are of now
      const r = full.rooms.find(x => x.id === +(edit || del));
      if (r && await (edit ? editRoom : deleteRoom)(H, P, r)) await load();
    } catch (er) { fail(er); }
    b.disabled = false;
  };
}

// ── the library: subjects, tests (with mixed tests), course frames, grade-book frames (one tab bar above the shared pages) ──
// old addresses: kho/de → kho/thi, kho/khung → kho/khung-so
const LIB_OLD = { khung: 'khung-so' };
function library(H, tab, arg) {
  const [cur0, fid] = tab.split('.');
  if (LIB_OLD[cur0]) { location.replace(`#/co/kho/${LIB_OLD[cur0]}${fid ? `.${fid}` : ''}${arg ? `/${arg}` : ''}`); return; }
  const cur = cur0;
  const tabs = [['mon', 'coLibCourses'], ['de', 'coLibBank'], ['thi', 'coLibTests'], ['khung-de', 'coLibTestFrames'], ['khung-mon', 'coLibCourseFrames'], ['khung-so', 'coLibFrames']];
  H.app.innerHTML = `<div class="ptabs co-tabs" role="tablist">${tabs.map(([k, l]) => `<a role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" href="#/co/kho/${k}">${t(l)}</a>`).join('')}</div><div id="co-lib"></div>`;
  const h = { ...H, app: $('#co-lib') };
  if (cur === 'mon') return renderCoursePages(h, P, arg || '');
  if (cur === 'khung-mon') return renderCoursePages(h, P, '~khung');
  if (cur === 'de') return arg ? ownTestsPage(h, arg) : renderBank(h);   // a test: import or edit it
  if (cur === 'thi') return renderExams(h);
  if (cur === 'khung-de') return renderTestFrames(h);
  if (cur === 'khung-so') return fid ? renderBook(h, P, 0, fid, true) : renderFrames(h, P);
  H.go('#/co/kho/mon');
}

// ── account ──
function accountPage(H) {
  const u = acct.user;
  H.app.innerHTML = `<div class="ppage co-page">
    ${coHead({ back: '', title: t('coAcct'), sub: esc(u.username) })}
    ${group(t('coMe'), `<form class="pset col co-me"><label for="co-name"><b>${t('coName')}</b></label>
      <div class="pw-line"><input id="co-name" maxlength="40" autocomplete="name" value="${esc(u.name || '')}"></div>
      <b>${t('coGender')}</b><div class="me-g" role="radiogroup">${[['f', 'coF'], ['m', 'coM'], ['', 'coNone']].map(([v, k]) =>
        `<label class="me-gi"><input type="radio" name="co-g" value="${v}" ${(u.gender || '') === v ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>
      <div class="pw-line"><span class="grow"></span><button class="pbtn primary">${t('coSave')}</button></div></form>`)}
    ${group(t('coUser'), `<div class="pset"><b class="grow">${t('coUser')}</b><span class="muted">${esc(u.username)}</span></div>
      <form class="pset col co-pw"><label for="co-newpw"><b>${t('coPw')}</b></label>
      <div class="pw-line"><input id="co-newpw" type="password" autocomplete="new-password" placeholder="${t('coPwHint')}"><button class="pbtn primary">${t('coSave')}</button></div></form>
      <button class="prow plain" data-act="logout">${icon('out', 18)}<b>${t('coLogout')}</b></button>`)}
    ${viewGroup()}
    ${group(t('coApp'), `<div class="pset"><b class="grow">${t('pOffline')}</b><span class="muted small">${navigator.serviceWorker?.controller ? t('offlineReady') : t('offlinePrep')}</span></div>
      ${H.install?.() ? `<button class="prow plain accent" id="co-install"><b>📲 ${t('install')}</b></button>` : ''}`)}</div>`;
  bindView(H);
  $('.co-me').onsubmit = async e => {
    e.preventDefault();
    try { await saveProfile($('#co-name').value.trim(), $('.co-me [name="co-g"]:checked')?.value || ''); H.toast(t('coSaved')); } catch (er) { H.toast(H.errText(er)); }
  };
  $('.co-pw').onsubmit = async e => {
    e.preventDefault();
    const pw = $('#co-newpw').value;
    try { if (pw.length < 8) throw { code: 'bad_password' }; await changePassword(pw); $('#co-newpw').value = ''; H.toast(t('passwordChanged')); } catch (er) { H.toast(H.errText(er)); }
  };
  $('[data-act="logout"]').onclick = () => H.requireLogout();
  const ins = $('#co-install'); if (ins) ins.onclick = () => H.install(true);
}
