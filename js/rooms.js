// A teacher's classes (THIET-KE-GIAO-VIEN.md), in the Teacher's Corner: #/ba-me/lop-hoc/moi (new class) and
// #/ba-me/lop-hoc/<id> (one class: name and grade, class code and sign-up, the courses it uses, its students).
// P: the corner's page parts from parents.js { head, row, group, icon }.
import { acct, rooms, courses, classes, refreshMe, editKid } from './account.js';
import { t, tr, addText } from './i18n.js';
import { gradeName, PRE, UNI } from './school/index.js';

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
  rmMove: ['Đưa học sinh vào lớp này', 'Move a student here'],
  rmMoveSub: ['Học sinh học trên máy này đang ở lớp khác hoặc chưa xếp lớp', 'Students on this device in another class or in none'],
  rmMovePick: ['Chọn học sinh…', 'Pick a student…'],
  rmMoveBtn: ['Đưa vào', 'Move'],
  rmMoved: ['Đã đưa {name} vào lớp.', '{name} moved here.'],
  rmFrom: ['đang ở {cls}', 'in {cls}'],
  rmFromNone: ['chưa xếp lớp', 'no class'],
  rmUnlinkAsk: ['Cho học sinh này rời lớp? Kết quả của em vẫn còn trong tài khoản của em.', 'Let this student leave the class? Their results stay in their own account.'],
  rmDelete: ['Xoá lớp', 'Delete the class'],
  rmDeleteNote: ['Học sinh nối vào sẽ rời lớp; hồ sơ học trên máy này còn lại (chưa xếp lớp). Môn học vẫn còn trong kho của cô.',
    'Linked students leave; profiles on this device stay (no class). Subjects stay in your store.'],
  rmDeleteAsk: ['Xoá lớp {name}?', 'Delete class {name}?'],
  rmClasses: ['Lớp của tôi', 'My classes'],
  rmClassRow: ['{g} · {s} học sinh · {c} môn', '{g} · {s} students · {c} subjects'],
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
  return (acct.rooms || []).map(r => P.row({ href: `#/ba-me/lop-hoc/${r.id}`, ico: 'kids', tint: 'purple', title: esc(r.name),
    sub: t('rmClassRow', { g: esc(tr(gradeName(r.grade))), s: r.students, c: r.courses }) })).join('')
    + P.row({ href: '#/ba-me/lop-hoc/moi', ico: 'plus', tint: 'green', title: t('rmNew') });
}

export function renderRoomPages(H, P, arg) {
  if (arg === 'moi' || !arg) return newPage(H, P);
  return roomPage(H, P, +arg);
}

function newPage(H, P) {
  H.app.innerHTML = `<div class="ppage">
  ${P.head({ back: '#/ai-choi', title: t('rmNew') })}
  <section class="pgroup"><form class="plist pad rm-new">
    <label class="pset col"><b>${t('rmName')}</b><input id="rm-name" maxlength="40" placeholder="${t('rmNamePh')}" required></label>
    <label class="pset col"><b>${t('rmGrade')}</b>${gradeSel('rm-grade', 2)}</label>
    <button class="pbtn primary">${t('rmCreate')}</button></form></section></div>`;
  $('.rm-new').onsubmit = async e => {
    e.preventDefault();
    const name = $('#rm-name').value.trim();
    if (!name) return;
    try { const r = await rooms.add(name, +$('#rm-grade').value); await refreshMe(); H.go(`#/ba-me/lop-hoc/${r.room.id}`); } catch (err) { failTo(H)(err); }
  };
}

async function roomPage(H, P, id) {
  H.app.innerHTML = `<div class="ppage">${P.head({ back: '#/ai-choi', title: '…' })}<p class="pempty">…</p></div>`;
  let room, mine;
  try { [room, mine] = await Promise.all([rooms.list().then(r => r.rooms.find(x => x.id === id)), courses.mine().then(r => r.courses)]); }
  catch (e) { return failTo(H)(e); }
  if (!location.hash.startsWith(`#/ba-me/lop-hoc/${id}`)) return;   // the page was left while loading
  if (!room) { H.go('#/ai-choi'); return; }
  const shown = mine.filter(c => !c.hidden);
  const draw = () => {
    if (!location.hash.startsWith(`#/ba-me/lop-hoc/${id}`)) return;
    const own = acct.kids.filter(k => k.room === id);
    const others = acct.kids.filter(k => k.room !== id);
    const roomOf = rid => (acct.rooms || []).find(r => r.id === rid);
    const n = own.length + room.linked.length;
    H.app.innerHTML = `<div class="ppage rm-page">
    ${P.head({ back: '#/ai-choi', title: `🏫 ${esc(room.name)}`, sub: `${esc(tr(gradeName(room.grade)))} · ${t('rmStudents', { n })}` })}
    ${P.group(t('rmInfo'), `<form class="pset col rm-info"><label for="rm-name"><b>${t('rmName')}</b></label>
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
    ${P.group(t('rmCourses'), `<p class="pnote-s rm-note">${t('rmCoursesSub')}</p>
      ${shown.map(c => `<label class="pset"><span class="prow-t"><b>${esc(c.icon)} ${esc(c.name)}</b><small>${esc(tr(gradeName(c.grade)))} · ${t('rmTopics', { n: c.topics.length })}</small></span>
        <input type="checkbox" class="sw" data-course="${esc(c.id)}" ${room.courses.includes(c.id) ? 'checked' : ''} role="switch"></label>`).join('')
        || `<p class="pempty">${t('rmNoCourses')}</p>`}
      ${P.row({ href: '#/ba-me/chuong-trinh', ico: 'pen', tint: 'blue', title: t('rmEditCourses') })}`)}
    ${P.group(t('rmStudents', { n }), (n ? '' : `<p class="pempty">${t('rmNoStudents')}</p>`)
      + own.map(k => P.row({ href: `#/be/${k.id}`, ico: 'user', tint: 'green', title: esc(k.name), sub: t('rmOwn') })).join('')
      + room.linked.map(s => `<div class="prow"><a class="prow-t" href="#/ba-me/lop/${s.id}"><b>🏠 ${esc(s.name)}</b>
          <small>${esc(tr(gradeName(s.grade)))} · ${t('rmLinked', { d: since(s.since) })}</small></a>
          <a class="pbtn" href="#/ba-me/lop/${s.id}">${t('pTests')}</a><button class="pbtn" data-unlink="${s.link}" aria-label="✕">${P.icon('close', 14)}</button></div>`).join('')
      + (others.length ? `<div class="pset col"><b>${t('rmMove')}</b><small class="muted">${t('rmMoveSub')}</small>
          <div class="pw-line"><select id="rm-move"><option value="">${t('rmMovePick')}</option>${others.map(k => `<option value="${k.id}">${esc(k.name)} · ${roomOf(k.room) ? t('rmFrom', { cls: esc(roomOf(k.room).name) }) : t('rmFromNone')}</option>`).join('')}</select>
          <button class="pbtn primary" data-act="move">${t('rmMoveBtn')}</button></div></div>` : '')
      + `<button class="prow" data-act="addown"><span class="prow-ico tint-green">${P.icon('plus', 18)}</span><span class="prow-t"><b>${t('rmAddOwn')}</b></span><span class="prow-go">${P.icon('next', 16)}</span></button>`)}
    <section class="pgroup danger"><h2>${t('rmDelete')}</h2><div class="plist pad"><small>${t('rmDeleteNote')}</small>
      <button class="pbtn danger" data-act="delete">${t('rmDelete')}</button></div></section>
    </div>`;
  };
  const save = async body => {
    try { room = (await rooms.save(id, body)).room; refreshMe().catch(() => {}); H.toast(t('rmSaved')); draw(); } catch (e) { failTo(H)(e); }
  };
  draw();
  H.app.onsubmit = e => {
    if (!e.target.matches('.rm-info')) return;
    e.preventDefault();
    const name = $('#rm-name').value.trim();
    if (name) save({ name, grade: +$('#rm-grade').value });
  };
  H.app.onchange = e => {
    const el = e.target;
    if (el.id === 'rm-signup') save({ signup: el.checked });
    else if (el.id === 'rm-max') save({ maxStudents: Math.max(0, +el.value || 0) });
    else if (el.dataset.course) save({ courses: $$('[data-course]').filter(x => x.checked).map(x => x.dataset.course) });
  };
  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'copy') { try { await navigator.clipboard.writeText(room.code); H.toast(t('rmCopied')); } catch { H.toast(room.code); } }
    else if (act === 'code') { if (!confirm(t('rmNewCodeAsk'))) return; try { room = (await rooms.newCode(id)).room; draw(); } catch (er) { failTo(H)(er); } }
    else if (act === 'addown') { acct.newRoom = id; H.go('#/be-moi'); }
    else if (act === 'move') {
      const kid = acct.kids.find(k => k.id === +$('#rm-move').value);
      if (!kid) return;
      try { await editKid(kid.id, { room: id }); await refreshMe(); room = (await rooms.list()).rooms.find(x => x.id === id) || room; H.toast(t('rmMoved', { name: kid.name })); draw(); } catch (er) { failTo(H)(er); }
    }
    else if (act === 'delete') {
      if (!confirm(t('rmDeleteAsk', { name: room.name }))) return;
      try { await rooms.remove(id); await refreshMe(); H.go('#/ai-choi'); } catch (er) { failTo(H)(er); }
    } else if (b.dataset.unlink) {
      if (!confirm(t('rmUnlinkAsk'))) return;
      try { await classes.leave(+b.dataset.unlink); room = (await rooms.list()).rooms.find(x => x.id === id); refreshMe().catch(() => {}); draw(); } catch (er) { failTo(H)(er); }
    }
  };
}
