// A teacher's classes (THIET-KE-GIAO-VIEN.md), in the Teacher's Corner: #/ba-me/lop-hoc/moi (new class) and
// #/ba-me/lop-hoc/<id> (one class: name and grade, class code and sign-up, the courses it uses, its students).
// P: the corner's page parts from parents.js { head, row, group, icon }.
import { acct, rooms, courses, classes, refreshMe, editKid } from './account.js';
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
  rmDeleteNote: ['Học sinh nối vào sẽ rời lớp; hồ sơ học trên máy này còn lại (chưa xếp lớp). Môn học vẫn còn trong kho của cô.',
    'Linked students leave; profiles on this device stay (no class). Subjects stay in your store.'],
  rmDeleteAsk: ['Xoá lớp {name}?', 'Delete class {name}?'],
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

const pickRows = (list, tpls) => `${list.length ? `<p class="pnote-s rm-note"><b>${t('rmMineH')}</b></p>` : ''}
  ${list.map(c => `<label class="pset"><span class="prow-t"><b>${esc(c.icon)} ${esc(c.name)}</b><small>${esc(tr(gradeName(c.grade)))} · ${t('rmTopics', { n: c.topics.length })}</small></span>
    <input type="checkbox" class="sw" data-pick="${esc(c.id)}" role="switch"></label>`).join('')}
  ${tpls.length ? `<p class="pnote-s rm-note"><b>${t('rmTplH')}</b></p>` : ''}
  ${tpls.map(x => `<label class="pset"><span class="prow-t"><b>${esc(x.icon)} ${esc(x.name)}</b><small>${esc(x.note)} · ${t('rmTopics', { n: x.topics })}</small></span>
    <input type="checkbox" class="sw" data-picktpl="${esc(x.id)}" role="switch"></label>`).join('')}`;

async function newPage(H, P) {
  H.app.innerHTML = `<div class="ppage">${P.head({ back: '#/ai-choi', title: t('rmNew') })}<p class="pempty">…</p></div>`;
  let list = [], tpls = [];
  try { [list, tpls] = await Promise.all([courses.mine().then(r => r.courses.filter(c => !c.hidden)), courses.templates().then(r => r.templates).catch(() => [])]); }
  catch (e) { return failTo(H)(e); }
  if (location.hash !== '#/ba-me/lop-hoc/moi') return;
  H.app.innerHTML = `<div class="ppage">
  ${P.head({ back: '#/ai-choi', title: t('rmNew') })}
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
      await refreshMe(); H.go(`#/ba-me/lop-hoc/${r.room.id}`);
    } catch (err) { btn.disabled = false; failTo(H)(err); }
  };
}

async function roomPage(H, P, id) {
  H.app.innerHTML = `<div class="ppage">${P.head({ back: '#/ai-choi', title: '…' })}<p class="pempty">…</p></div>`;
  let room, mine, tpls = [];
  try { [room, mine, tpls] = await Promise.all([rooms.list().then(r => r.rooms.find(x => x.id === id)), courses.mine().then(r => r.courses),
    courses.templates().then(r => r.templates).catch(() => [])]); }
  catch (e) { return failTo(H)(e); }
  if (!location.hash.startsWith(`#/ba-me/lop-hoc/${id}`)) return;   // the page was left while loading
  if (!room) { H.go('#/ai-choi'); return; }
  let view = 'main', rows = [], slips = [];
  const blank = () => ({ fullName: '', name: '', username: '', error: '' });
  const drawAdd = () => {
    H.app.innerHTML = `<div class="ppage rm-page">
    ${P.head({ back: '#/ai-choi', title: t('saAdd'), sub: `🏫 ${esc(room.name)}` })}
    <p class="pnote-s">${t('saAddLead')}</p>
    <section class="pgroup"><div class="plist pad sa-rows">
      <div class="sa-row sa-head"><b>${t('saFull')}</b><b>${t('saNick')}</b><b>${t('saUser')}</b><span></span></div>
      ${rows.map((r, i) => `<div class="sa-row" data-i="${i}">
        <input data-f="fullName" maxlength="60" value="${esc(r.fullName)}" placeholder="${t('saFullPh')}" aria-label="${t('saFull')}">
        <input data-f="name" maxlength="24" value="${esc(r.name)}" placeholder="${t('saNickPh')}" aria-label="${t('saNick')}">
        <input data-f="username" maxlength="32" autocapitalize="off" spellcheck="false" value="${esc(r.username)}" placeholder="${r.fullName ? esc(t('saUserAuto', { u: userFrom(r.fullName) })) : ''}" aria-label="${t('saUser')}">
        <button class="pbtn sq" data-delrow="${i}" aria-label="✕">✕</button>
        ${r.error ? `<small class="feedback bad sa-err">${esc(H.errText({ code: r.error }))}</small>` : ''}</div>`).join('')}
      <div class="pw-line"><button class="pbtn" data-act="row">${t('saRow')}</button></div>
    </div></section>
    ${P.group(t('saPaste'), `<div class="pset col"><small class="muted">${t('saPasteLead')}</small>
      <textarea id="sa-paste" rows="5" placeholder="Nguyễn Văn An; Bé An&#10;Trần Thị Bình"></textarea>
      <div class="pw-line"><span class="grow"></span><button class="pbtn" data-act="paste">${t('saPasteBtn')}</button></div></div>`)}
    <div class="pw-line sa-go"><button class="pbtn" data-act="back">${t('saCancel')}</button><span class="grow"></span><button class="pbtn primary" data-act="create">${t('saCreate')}</button></div>
    </div>`;
  };
  const slipText = x => `${x.fullName || x.name}\n${t('saSite')}: sakejino.com\n${t('username')}: ${x.username}\n${t('saTemp')}: ${x.password}`;
  const drawSlips = () => {
    H.app.innerHTML = `<div class="ppage rm-page">
    <div class="no-print">${P.head({ back: '#/ai-choi', title: t('saSlips'), sub: `🏫 ${esc(room.name)}` })}
    <p class="pnote-s">${t('saSlipsLead')}</p>
    <div class="pw-line sa-go"><button class="pbtn" data-act="copyall">${t('saCopyAll')}</button><button class="pbtn" data-act="print">${t('saPrint')}</button><span class="grow"></span><button class="pbtn primary" data-act="back">${t('saDone')}</button></div></div>
    <div class="slips">${slips.map(x => `<div class="slip"><b>${esc(x.fullName || x.name)}</b>${x.fullName && x.fullName !== x.name ? `<small>${esc(x.name)}</small>` : ''}
      <dl><dt>${t('saClass')}</dt><dd>${esc(room.name)}</dd><dt>${t('saSite')}</dt><dd>sakejino.com</dd>
      <dt>${t('username')}</dt><dd><code>${esc(x.username)}</code></dd><dt>${t('saTemp')}</dt><dd><code>${esc(x.password)}</code></dd></dl></div>`).join('')}</div>
    </div>`;
  };
  const show = (v, list) => {
    view = v; if (list) slips = list;
    if (v === 'add' && !rows.length) rows = [blank(), blank(), blank()];
    (v === 'add' ? drawAdd : v === 'slips' ? drawSlips : draw)();
    window.scrollTo(0, 0);
  };
  const reload = async () => { await refreshMe(); room = (await rooms.list()).rooms.find(x => x.id === id) || room; };
  const draw = () => {
    if (!location.hash.startsWith(`#/ba-me/lop-hoc/${id}`)) return;
    if (view !== 'main') return show(view);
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
      ${mine.filter(c => !c.hidden).map(c => `<label class="pset"><span class="prow-t"><b>${esc(c.icon)} ${esc(c.name)}</b><small>${esc(tr(gradeName(c.grade)))} · ${t('rmTopics', { n: c.topics.length })}</small></span>
        <input type="checkbox" class="sw" data-course="${esc(c.id)}" ${room.courses.includes(c.id) ? 'checked' : ''} role="switch"></label>`).join('')
        || `<p class="pempty">${t('rmNoCourses')}</p>`}
      ${tpls.map(x => `<div class="pset"><span class="prow-t"><b>${esc(x.icon)} ${esc(x.name)}</b><small>${t('rmTplH')} · ${esc(x.note)}</small></span>
        <button class="pbtn" data-usetpl="${esc(x.id)}">${t('rmUseTpl')}</button></div>`).join('')}
      ${P.row({ href: '#/ba-me/chuong-trinh', ico: 'pen', tint: 'blue', title: t('rmEditCourses') })}`)}
    ${P.group(t('rmStudents', { n }), `<button class="prow" data-act="add"><span class="prow-ico tint-green">${P.icon('plus', 18)}</span><span class="prow-t"><b>${t('saAdd')}</b></span><span class="prow-go">${P.icon('next', 16)}</span></button>`
      + (n ? '' : `<p class="pempty">${t('rmNoStudents')}</p>`)
      + room.linked.map(s => `<div class="prow"><a class="prow-t" href="#/ba-me/lop/${s.id}"><b>${esc(s.name)}${s.fullName && s.fullName !== s.name ? ` <span class="muted">· ${esc(s.fullName)}</span>` : ''}</b>
          <small>@${esc(s.username)} · ${s.managed ? t('saManaged') : t('saSelf')}${s.managed && s.fresh ? ` · ⚠ ${t('saFresh')}` : ''}</small></a>
          <a class="pbtn" href="#/ba-me/lop/${s.id}">${t('pTests')}</a>
          ${s.managed ? `<button class="pbtn" data-reset="${s.id}">${t('saReset')}</button>` : ''}
          <button class="pbtn" data-unlink="${s.link}" aria-label="✕">${P.icon('close', 14)}</button></div>`).join('')
      + own.map(k => `<div class="prow"><a class="prow-t" href="#/be/${k.id}"><b>${esc(k.name)}</b><small>⚠ ${t('saOld')}</small></a>
          <button class="pbtn primary" data-give="${k.id}">${t('saGive')}</button></div>`).join('')
      + (own.length > 1 ? `<div class="pset"><span class="grow"></span><button class="pbtn" data-act="giveall">${t('saGiveAll', { n: own.length })}</button></div>` : '')
      + (others.length ? `<div class="pset col"><b>${t('rmMove')}</b><small class="muted">${t('rmMoveSub')}</small>
          <div class="pw-line"><select id="rm-move"><option value="">${t('rmMovePick')}</option>${others.map(k => `<option value="${k.id}">${esc(k.name)} · ${roomOf(k.room) ? t('rmFrom', { cls: esc(roomOf(k.room).name) }) : t('rmFromNone')}</option>`).join('')}</select>
          <button class="pbtn primary" data-act="move">${t('rmMoveBtn')}</button></div></div>` : '')
      )}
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
  H.app.oninput = e => {
    const el = e.target, row = el.closest('[data-i]');
    if (view !== 'add' || !row || !el.dataset.f) return;
    const r = rows[+row.dataset.i];
    r[el.dataset.f] = el.value;
    if (el.dataset.f === 'fullName') { const u = $('[data-f="username"]', row); if (u) u.placeholder = el.value.trim() ? t('saUserAuto', { u: userFrom(el.value) }) : ''; }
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
    if (act === 'add') return show('add');
    if (b.dataset.usetpl) {
      b.disabled = true;
      try {
        const c = (await courses.fromTemplate(b.dataset.usetpl)).course;
        forgetCourses(); mine.push(c);
        room = (await rooms.save(id, { courses: [...room.courses, c.id] })).room;
        refreshMe().catch(() => {}); H.toast(t('rmTplMade', { name: c.name })); return draw();
      } catch (er) { b.disabled = false; return failTo(H)(er); }
    }
    if (act === 'back') { rows = []; slips = []; return show('main'); }
    if (act === 'row') { rows.push(blank()); return drawAdd(); }
    if (b.dataset.delrow) { rows.splice(+b.dataset.delrow, 1); if (!rows.length) rows.push(blank()); return drawAdd(); }
    if (act === 'paste') {
      const lines = $('#sa-paste').value.split(/\r?\n/).map(l => l.split(/[;\t]/).map(x => x.trim())).filter(p => p[0]);
      rows = [...rows.filter(r => r.fullName.trim()), ...lines.map(p => ({ ...blank(), fullName: p[0], name: p[1] || '', username: p[2] || '' }))];
      if (!rows.length) rows.push(blank());
      return drawAdd();
    }
    if (act === 'create') {
      const list = rows.filter(r => r.fullName.trim());
      if (!list.length) return;
      b.disabled = true;
      try {
        const res = (await rooms.addStudents(id, list.map(r => ({ fullName: r.fullName, name: r.name, username: r.username })))).students;
        const made = res.filter(x => !x.error);
        rows = list.map((r, i) => ({ ...r, error: res[i].error || '' })).filter(r => r.error);
        await reload();
        if (rows.length) { H.toast(t('saFailed', { n: rows.length })); slips = [...slips, ...made]; return drawAdd(); }
        return show('slips', [...slips, ...made]);
      } catch (er) { b.disabled = false; return failTo(H)(er); }
    }
    if (act === 'print') return window.print();
    if (act === 'copyall') { const txt = slips.map(slipText).join('\n\n'); try { await navigator.clipboard.writeText(txt); H.toast(t('rmCopied')); } catch { H.toast(txt); } return; }
    if (b.dataset.reset) {
      const st = room.linked.find(x => x.id === +b.dataset.reset);
      if (!st || !confirm(t('saResetAsk', { name: st.name }))) return;
      try { const x = await rooms.resetPassword(id, st.id); await reload(); return show('slips', [x]); } catch (er) { return failTo(H)(er); }
    }
    if (b.dataset.give) {
      const k = acct.kids.find(x => x.id === +b.dataset.give);
      const full = k && prompt(t('saGiveAsk', { name: k.name }), k.fullName || k.name);
      if (!full || !full.trim()) return;
      try { const x = await rooms.ownAccount(k.id, { fullName: full.trim() }); await reload(); return show('slips', [x]); } catch (er) { return failTo(H)(er); }
    }
    if (act === 'giveall') {
      const list = acct.kids.filter(k => k.room === id);
      if (!confirm(t('saGiveAllAsk', { n: list.length }))) return;
      const made = [];
      for (const k of list) { try { made.push(await rooms.ownAccount(k.id, { fullName: k.fullName || k.name })); } catch (er) { H.toast(`${k.name}: ${H.errText(er)}`); } }
      await reload();
      return made.length ? show('slips', made) : draw();
    }
    if (act === 'copy') { try { await navigator.clipboard.writeText(room.code); H.toast(t('rmCopied')); } catch { H.toast(room.code); } }
    else if (act === 'code') { if (!confirm(t('rmNewCodeAsk'))) return; try { room = (await rooms.newCode(id)).room; draw(); } catch (er) { failTo(H)(er); } }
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
