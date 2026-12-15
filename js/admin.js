// Admin (Dev) page: the only page of the admin account (made on the server: server/quan-tri.mjs).
// Who is online, families (kid limit, lock, new password), invite codes, defaults, server state, test library.
// Drawn in the adult look of the Parents' Corner (same classes: .ppage .pgroup .plist .prow .pset .pbtn).
import { makeDemo } from './teacher/demo.js';
import { acct, admin, adminLib, startView } from './account.js';
import { IMPORT_TEXT, libraryHtml, bindLibrary, renderImport, asksHtml } from './admin-import.js';
import { t, tr } from './i18n.js';
import { gradeName } from './school/index.js';
import { state } from './store.js';
import { icon } from './parents.js';
import { renderSharedAdmin } from './shared-tpl.js';
import { shell } from './adult/shell.js';

export const ADMIN_TEXT = {
  ...IMPORT_TEXT,
  aTitle: ['Quản trị', 'Admin'],
  aNavHome: ['Tổng quan', 'Overview'],
  aNavAccts: ['Tài khoản', 'Accounts'],
  aNavContent: ['Nội dung', 'Content'],
  aNavSettings: ['Cài đặt', 'Settings'],
  aWaiting: ['Đang chờ duyệt', 'Waiting for you'],
  aWaitNone: ['Không có gì chờ duyệt.', 'Nothing waiting.'],
  aWaitTests: ['{n} đề xin chia sẻ', '{n} tests asking to be shared'],
  aWaitTpls: ['{n} khung mẫu đề xuất', '{n} templates proposed'],
  aStatFam: ['Gia đình', 'Families'],
  aStatCls: ['Giáo viên', 'Teachers'],
  aStatKids: ['Hồ sơ bé / học sinh', 'Kid / student profiles'],
  aStatOnline: ['Đang online', 'Online now'],
  aStatLib: ['Đề trong thư viện', 'Library tests'],
  aServerOk: ['Máy chủ', 'Server'],
  aViewAs: ['Xem như bé', 'View as kid'],
  aViewTitle: ['Xem như {name}', 'View as {name}'],
  aViewNote: ['Nhập lại mật khẩu quản trị. Bạn thấy đúng như bé thấy (menu, môn học, đề được giao); không gì được lưu vào hồ sơ của bé.',
    'Type the admin password again. You see exactly what the kid sees (menus, subjects, given tests); nothing is saved to the kid.'],
  aViewGo: ['Xem', 'View'],
  aViewPw: ['Mật khẩu quản trị (không phải của bé)', 'Admin password (not the kid\'s)'],
  aViewWrong: ['Chưa đúng mật khẩu quản trị. Đây là mật khẩu bạn đăng nhập tài khoản quản trị, không phải mật khẩu của bé.',
    'Wrong admin password. It is the password of your admin account, not the kid\'s.'],
  aMyKids: ['Bé thử của tôi', 'My test kids'],
  aOwnAccts: ['Sinh viên có tài khoản riêng ({n})', 'Students with their own account ({n})'],
  aOwnN: ['{n} tài khoản sinh viên', '{n} student accounts'],
  aMyKidsSub: ['Chơi thật, có lưu: để thử làm bài, xem điểm', 'Real play, saved: to try tests and marks'],
  aTestKid: ['Tạo bé thử', 'Add a test kid'],
  aSub: ['Tài khoản {u}', 'Account {u}'],
  aOnline: ['Đang online', 'Online now'],
  aOnlineNone: ['Chưa có ai trong 2 phút qua.', 'Nobody in the last 2 minutes.'],
  aParentView: ['Ba Mẹ', 'Parent'],
  aParent: ['Ba Mẹ (chưa chọn bé)', 'Parent (no kid yet)'],
  aTeacher: ['Giáo viên (chưa chọn học sinh)', 'Teacher (no student yet)'],
  aAgo: ['{n} giây trước', '{n} s ago'],
  aFamilies: ['Gia đình và lớp học', 'Families and classes'],
  aKidsOf: ['{n}/{max} bé', '{n}/{max} kids'],
  aLastSeen: ['vào lần cuối {d}', 'last seen {d}'],
  aNever: ['chưa vào', 'never'],
  aLocked: ['Đã khóa', 'Locked'],
  aAdminRow: ['quản trị', 'admin'],
  aMax: ['Số bé tối đa', 'Most kids'],
  aMaxDefault: ['Mặc định ({n})', 'Default ({n})'],
  aLock: ['Khóa tài khoản', 'Lock account'],
  aUnlock: ['Mở khóa', 'Unlock'],
  aLockConfirm: ['Khóa "{u}"? Mọi máy của gia đình này bị đăng xuất và không đăng nhập lại được cho tới khi mở khóa.',
    'Lock "{u}"? Every device of this family is signed out and cannot sign in until unlocked.'],
  aResetPw: ['Đặt lại mật khẩu', 'Reset password'],
  aResetConfirm: ['Tạo mật khẩu tạm cho "{u}"? Mật khẩu cũ hết dùng được, mọi máy phải đăng nhập lại.',
    'Make a temporary password for "{u}"? The old one stops working and every device signs in again.'],
  aTempPw: ['Mật khẩu tạm của {u}', 'Temporary password for {u}'],
  aTempPwNote: ['Chỉ hiện lần này. Gửi cho Ba Mẹ qua tin nhắn riêng và nhắc đổi lại trong Góc Ba Mẹ → Gia đình.',
    'Shown only now. Send it to the parent privately and ask them to change it in Parents\' Corner → Family.'],
  aCopy: ['Chép', 'Copy'],
  aCopied: ['Đã chép.', 'Copied.'],
  aInvites: ['Mã mời', 'Invite codes'],
  aNewInvite: ['Tạo mã mời mới', 'New invite code'],
  aUses: ['Số lần dùng', 'Uses'],
  aDays: ['Hết hạn sau (ngày, 0 = không hạn)', 'Expires after (days, 0 = never)'],
  aNote: ['Ghi chú (ví dụ: nhà bé Na)', 'Note (e.g. Na\'s family)'],
  aMake: ['Tạo mã', 'Make code'],
  aRevoke: ['Thu hồi', 'Revoke'],
  aRevokeConfirm: ['Thu hồi mã {c}? Mã không dùng được nữa (gia đình đã đăng ký vẫn giữ nguyên).', 'Revoke {c}? It stops working (families already signed up keep their account).'],
  aInvOpen: ['còn dùng được', 'open'], aInvUsed: ['đã dùng hết', 'used up'], aInvExpired: ['hết hạn', 'expired'], aInvRevoked: ['đã thu hồi', 'revoked'],
  aUsed: ['đã dùng {u}/{m}', 'used {u}/{m}'],
  aUntil: ['hạn {d}', 'until {d}'],
  aNoInvites: ['Chưa có mã mời nào.', 'No invite codes yet.'],
  aLegacy: ['Mã mời chung cũ (trong config.json)', 'Old shared invite code (config.json)'],
  aLegacySub: ['Tắt đi để chỉ còn đăng ký bằng mã mời tạo ở đây.', 'Turn it off so only codes made here can sign up.'],
  aSettings: ['Mặc định', 'Defaults'],
  aDefMax: ['Số bé tối đa của mỗi gia đình', 'Most kids per family'],
  aDefMaxSub: ['Áp dụng cho gia đình chưa đặt riêng', 'For families without their own limit'],
  aServer: ['Máy chủ', 'Server'],
  aVoice: ['Giọng đọc của máy chủ', 'Server voice'],
  aVoiceOn: ['đang chạy', 'running'], aVoiceOff: ['chưa cài', 'not installed'],
  aDb: ['Dữ liệu', 'Data'],
  aPhotos: ['Ảnh bài làm', 'Answer photos'],
  aPhotoMB: ['Chỗ lưu ảnh bài làm mỗi tài khoản', 'Answer photo room per account'],
  aPhotoSub: ['Ảnh tự xóa sau 60 ngày; mỗi đề giữ ảnh của 3 lần làm gần nhất.', 'Photos go after 60 days; each test keeps the last 3 attempts.'],
  aBackups: ['Sao lưu', 'Backups'],
  aTemplates: ['Khung mẫu máy chủ đọc được', 'Ready-made courses found'],
  aBackupsVal: ['{n} bản, mới nhất {d}', '{n} copies, newest {d}'],
  aDisk: ['Ổ đĩa còn trống', 'Disk free'],
  aSaved: ['Đã lưu.', 'Saved.'],
  aRefresh: ['Tải lại', 'Refresh'],
  // đợt 2: classes and pages per day
  aClassRow: ['lớp học', 'class'],
  aMaxClass: ['Số học sinh tối đa', 'Most students'],
  aStudentsOf: ['{n}/{max} học sinh', '{n}/{max} students'],
  aKind: ['Mã cho', 'Code for'], aKindFamily: ['Gia đình', 'A family'], aKindClass: ['Giáo viên (lớp học)', 'A teacher (class)'],
  aInvClass: ['giáo viên', 'teacher'],
  aScan: ['Trang đọc đề mỗi ngày', 'Pages read per day'],
  aDefClass: ['Số học sinh tối đa của mỗi lớp', 'Most students per class'],
  aScanFamily: ['Trang đọc đề mỗi ngày của gia đình', 'Pages per day for a family'],
  aScanClass: ['Trang đọc đề mỗi ngày của lớp', 'Pages per day for a class'],
  aScanSub: ['Máy chủ đọc mỗi trang mất 20–30 giây. 0 = không cho đọc (vẫn soạn tay được).', 'Each page takes the server 20–30 s. 0 = no reading (typing in still works).'],
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const day = ms => (ms ? new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const when = ms => (ms ? new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : t('aNever'));
const size = b => (b == null ? '—' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${(b / 1e6).toFixed(1)} MB`);
const LOCK = { text: '🔑', pic: '🔒', none: '' };

let data = null, lib = [], timer = null;

// H: helpers from app.js { app, toast, route, go, errText, requireLogout, modal, closeModal }
// sub: '' main page, 'nhap' import a test, 'de' + id edit a library test
// The admin area (THIET-KE-3-KHU.md): #/quan-tri overview, /tai-khoan families and invites,
// /noi-dung shared templates, share asks and the test library (/khung, /nhap, /de/<id> open from there), /cai-dat settings and server
const SECTIONS = ['', 'tai-khoan', 'noi-dung', 'cai-dat'];
const NAV_OF = { khung: 'noi-dung', nhap: 'noi-dung', de: 'noi-dung' };
export function renderAdmin(H0, sub = '', id) {
  clearInterval(timer);
  sub = sub || '';
  const cur = NAV_OF[sub] ?? (SECTIONS.includes(sub) ? sub : '');
  const waiting = data ? (data.shareAsks?.length || 0) + (data.sharedAsks || 0) : 0;
  const H = shell(H0, '#/quan-tri', [['', 'home', t('aNavHome'), waiting || ''], ['tai-khoan', 'kids', t('aNavAccts')],
    ['noi-dung', 'book', t('aNavContent')], ['cai-dat', 'sliders', t('aNavSettings')]], cur, t('aTitle'));
  if (sub === 'nhap' || (sub === 'de' && id)) return renderImport(H, sub === 'de' ? id : null);
  if (sub === 'khung') return renderSharedAdmin(H);
  if (!SECTIONS.includes(sub)) { H.go('#/quan-tri'); return; }
  const HASH = `#/quan-tri${sub ? `/${sub}` : ''}`;
  const draw = () => {
    H.app.innerHTML = page(sub);
    bind(H, load);
    if (sub === 'noi-dung') bindLibrary(H, load, lib);
  };
  const load = async () => {
    try {
      const had = data ? (data.shareAsks?.length || 0) + (data.sharedAsks || 0) : -1;
      [data, lib] = await Promise.all([admin.overview(), adminLib.list().then(r => r.tests).catch(() => lib)]);
      if (location.hash.replace(/\/$/, '') !== HASH) return;
      // the number of things waiting sits on the navigation: redraw the frame when it changes
      if (had !== (data.shareAsks?.length || 0) + (data.sharedAsks || 0)) return renderAdmin(H0, sub, id);
      draw();
    }
    catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); }
  };
  if (data) draw(); else H.app.innerHTML = `<div class="ppage admin-main">${head(sub)}</div>`;
  load();
  // 'who is online' stays fresh while the overview is open
  const here = () => !!document.querySelector('.admin-main') && location.hash.replace(/\/$/, '') === HASH;
  if (!sub) timer = setInterval(() => { if (!here()) clearInterval(timer); else if (!document.hidden) load(); }, 20000);
}

const TITLE = { '': 'aTitle', 'tai-khoan': 'aNavAccts', 'noi-dung': 'aNavContent', 'cai-dat': 'aNavSettings' };
function head(sub = '') {
  return `<header class="pbar"><div class="pbar-t"><h1>${t(TITLE[sub] || 'aTitle')}</h1><small>${t('aSub', { u: esc(acct.user?.username) })}</small></div>
    <button class="pbtn sq" data-a="refresh" aria-label="${t('aRefresh')}">${icon('reload')}</button>
    <button class="pbtn sq" data-a="logout" aria-label="${t('logout')}">${icon('out')}</button></header>`;
}

function page(sub = '') {
  const d = data;
  const ago = ms => t('aAgo', { n: Math.max(0, Math.round((d.now - ms) / 1000)) });
  const online = d.online.length ? d.online.map(o => `<div class="prow"><span class="prow-ico tint-green">${icon(o.kid ? 'user' : 'kids', 18)}</span>
      <span class="prow-t"><b>${o.kid ? esc(o.kid) : o.parentView ? t('aParentView') : o.role === 'class' ? t('aTeacher') : t('aParent')} · <span class="muted">${esc(o.family)}</span></b>
      <small>${esc(o.place || '—')}</small></span><small class="muted">${ago(o.seen)}</small></div>`).join('')
    : `<p class="pempty">${t('aOnlineNone')}</p>`;

  const fams = d.families.map(f => {
    const isAdm = f.role === 'admin', isCls = f.role === 'class';
    const kids = f.kids.map(k => `${LOCK[k.lock] ? LOCK[k.lock] + ' ' : ''}${esc(k.name)} (${k.grade})`).join(', ');
    return `<details class="prow-d afam" data-fam="${f.id}"><summary>
      <span class="prow-ico tint-${f.locked ? 'red' : f.devices ? 'green' : 'grey'}">${icon(isAdm ? 'key' : 'kids', 18)}</span>
      <span class="prow-t"><b>${esc(f.username)}${f.locked ? ` · <span class="a-bad">${t('aLocked')}</span>` : ''}</b>
        <small>${isAdm ? t('aAdminRow') : isCls ? `${t('aClassRow')} · ${t('aStudentsOf', { n: f.kids.length, max: f.maxKids })}${f.students?.length ? ` · ${t('aOwnN', { n: f.students.length })}` : ''}` : t('aKidsOf', { n: f.kids.length, max: f.maxKids })} · ${f.seen ? t('aLastSeen', { d: when(f.seen) }) : t('aNever')}</small></span>
      <span class="prow-go">${icon('down', 16)}</span></summary>
      ${isAdm ? `<div class="plist pad afam-body">${kidRows(f)}</div>` : `<div class="plist pad afam-body">
        ${kidRows(f)}
        ${f.students?.length ? `<b class="a-sub">${t('aOwnAccts', { n: f.students.length })}</b>${f.students.map(st => st.kids.map(k => kidRow(k, st.username)).join('')).join('')}` : ''}
        <label class="pset"><span class="prow-t"><b>${t(isCls ? 'aMaxClass' : 'aMax')}</b></span>
          <select data-a="max">${[['', t('aMaxDefault', { n: isCls ? d.settings.defaultMaxClass : d.settings.defaultMaxKids })], ...[1, 2, 3, 4, 5, 6, 8, 10, 12, 20, 30, 40, 50, 60].map(n => [n, n])]
            .map(([v, l]) => `<option value="${v}" ${String(f.ownMax ?? '') === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="pset"><span class="prow-t"><b>${t('aScan')}</b></span>
          <select data-a="scan">${[['', t('aMaxDefault', { n: isCls ? d.settings.scanClass : d.settings.scanFamily })], ...[0, 5, 10, 20, 30, 60, 100, 200].map(n => [n, n])]
            .map(([v, l]) => `<option value="${v}" ${String(f.ownScan ?? '') === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="a-btns"><button class="pbtn" data-a="lock">${icon('lock', 16)} ${f.locked ? t('aUnlock') : t('aLock')}</button>
          <button class="pbtn" data-a="resetpw">${icon('key', 16)} ${t('aResetPw')}</button>
          ${isCls ? `<button class="pbtn" data-a="demo">📦 ${t('dmMake')}</button>` : ''}</div></div>`}
    </details>`;
  }).join('');

  const st = { open: 'aInvOpen', used: 'aInvUsed', expired: 'aInvExpired', revoked: 'aInvRevoked' };
  const invites = d.invites.length ? d.invites.map(i => `<div class="prow ainv ${i.state}">
      <span class="prow-t"><b><code>${esc(i.code)}</code>${i.note ? ` · ${esc(i.note)}` : ''}</b>
        <small>${i.kind === 'class' ? `${t('aInvClass')} · ` : ''}${t(st[i.state])} · ${t('aUsed', { u: i.used, m: i.maxUses })}${i.expires ? ` · ${t('aUntil', { d: day(i.expires) })}` : ''}</small></span>
      ${i.state === 'open' ? `<button class="pbtn" data-a="copy" data-code="${esc(i.code)}">${t('aCopy')}</button>
        <button class="pbtn" data-a="revoke" data-inv="${i.id}" data-code="${esc(i.code)}">${t('aRevoke')}</button>` : ''}</div>`).join('')
    : `<p class="pempty">${t('aNoInvites')}</p>`;

  const s = d.server || {};
  const stat = (n, label, href = '') => `<${href ? `a href="${href}"` : 'div'} class="co-card a-stat"><b>${n}</b><small>${label}</small></${href ? 'a' : 'div'}>`;
  const famsN = d.families.filter(f => f.role === 'family'), teachers = d.families.filter(f => f.role === 'class');
  const kidsN = d.families.reduce((n, f) => n + f.kids.length + (f.students || []).reduce((m, x) => m + x.kids.length, 0), 0);
  const asks = d.shareAsks?.length || 0, tpls = d.sharedAsks || 0;
  const wait = (n, text, href) => `<a class="prow" href="${href}"><span class="prow-ico tint-orange">${icon('warn', 18)}</span><span class="prow-t"><b>${text}</b></span><span class="prow-go">${icon('next', 16)}</span></a>`;
  if (sub === 'tai-khoan') return `<div class="ppage admin-page admin-main">${head(sub)}
  <section class="pgroup"><h2 class="split">${t('aFamilies')}<span>${d.families.filter(f => f.role !== 'admin').length}</span></h2><div class="plist">${fams}</div></section>
  <section class="pgroup"><h2>${t('aInvites')}</h2>
    <form class="plist pad ainv-form"><b>${t('aNewInvite')}</b>
      <label><small>${t('aKind')}</small><select id="inv-kind"><option value="family">${t('aKindFamily')}</option><option value="class">${t('aKindClass')}</option></select></label>
      <div class="a-grid"><label><small>${t('aUses')}</small><input id="inv-uses" type="number" min="1" max="100" value="1"></label>
        <label><small>${t('aDays')}</small><input id="inv-days" type="number" min="0" max="365" value="14"></label></div>
      <label><small>${t('aNote')}</small><input id="inv-note" maxlength="60"></label>
      <button class="pbtn primary">${icon('plus', 16)} ${t('aMake')}</button></form>
    <div class="plist">${invites}
      ${d.settings.legacyInvite === null ? '' : `<label class="pset"><span class="prow-t"><b>${t('aLegacy')}</b><small>${t('aLegacySub')}</small></span>
        <input type="checkbox" class="sw" data-a="legacy" role="switch" ${d.settings.legacyInvite ? 'checked' : ''}></label>`}</div></section>
  </div>`;
  if (sub === 'noi-dung') return `<div class="ppage admin-page admin-main">${head(sub)}
  <section class="pgroup"><div class="plist"><a class="prow" href="#/quan-tri/khung"><span class="prow-ico tint-${d.sharedAsks ? 'orange' : 'blue'}">${icon('sliders', 18)}</span>
    <span class="prow-t"><b>${t('shAdmin')}</b><small>${d.sharedAsks ? t('shAdminRow', { n: d.sharedAsks }) : t('shAdminSub')}</small></span><span class="prow-go">${icon('next', 16)}</span></a></div></section>
  ${asksHtml(d.shareAsks)}
  ${libraryHtml(lib)}
  </div>`;
  if (sub === 'cai-dat') return `<div class="ppage admin-page admin-main">${head(sub)}
  <section class="pgroup"><h2>${t('aSettings')}</h2><div class="plist">
    <label class="pset"><span class="prow-t"><b>${t('aDefMax')}</b><small>${t('aDefMaxSub')}</small></span>
      <select data-a="defmax">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => `<option ${n === d.settings.defaultMaxKids ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aDefClass')}</b></span>
      <select data-a="defclass">${[20, 25, 30, 35, 40, 45, 50, 60].map(n => `<option ${n === d.settings.defaultMaxClass ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aScanFamily')}</b><small>${t('aScanSub')}</small></span>
      <select data-a="scanfam">${[0, 5, 10, 20, 30, 60].map(n => `<option ${n === d.settings.scanFamily ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aScanClass')}</b></span>
      <select data-a="scancls">${[0, 20, 30, 60, 100, 200].map(n => `<option ${n === d.settings.scanClass ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aPhotoMB')}</b><small>${t('aPhotoSub')}</small></span>
      <select data-a="photomb">${[...new Set([50, 100, 200, 300, 500, 1000, d.settings.photoMB])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === d.settings.photoMB ? 'selected' : ''}>${n} MB</option>`).join('')}</select></label></div></section>
  <section class="pgroup"><h2>${t('aServer')}</h2><div class="plist">
    <div class="pset"><b class="grow">${t('aVoice')}</b><span class="${s.tts ? 'a-good' : 'a-bad'}">${s.tts ? t('aVoiceOn') : t('aVoiceOff')}</span></div>
    <div class="pset"><b class="grow">${t('aDb')}</b><span class="muted">${size(s.dbBytes)}</span></div>
    <div class="pset"><b class="grow">${t('aPhotos')}</b><span class="muted">${s.photos != null ? `${s.photos} · ${size(s.photoBytes)}` : '—'}</span></div>
    <div class="pset"><b class="grow">${t('aTemplates')}</b><span class="muted">${s.templates ?? '—'}</span></div>
    <div class="pset"><b class="grow">${t('aBackups')}</b><span class="muted">${s.backups != null ? t('aBackupsVal', { n: s.backups, d: s.lastBackup }) : '—'}</span></div>
    <div class="pset"><b class="grow">${t('aDisk')}</b><span class="muted">${s.diskFree != null ? `${size(s.diskFree)} / ${size(s.diskSize)}` : '—'}</span></div>
  </div></section>
  <section class="pgroup"><h2>${t('aMyKids')}</h2><div class="plist">
    <a class="prow" href="#/ai-choi"><span class="prow-ico tint-blue">${icon('kids', 18)}</span><span class="prow-t"><b>${t('aMyKids')} (${acct.kids.length})</b><small>${t('aMyKidsSub')}</small></span><span class="prow-go">${icon('next', 16)}</span></a>
    <a class="prow" href="#/be-moi"><span class="prow-ico tint-green">${icon('plus', 18)}</span><span class="prow-t"><b>${t('aTestKid')}</b></span><span class="prow-go">${icon('next', 16)}</span></a></div></section>
  </div>`;
  return `<div class="ppage admin-page admin-main">${head()}
  <div class="co-cards a-stats">${stat(famsN.length, t('aStatFam'), '#/quan-tri/tai-khoan')}${stat(teachers.length, t('aStatCls'), '#/quan-tri/tai-khoan')}${stat(kidsN, t('aStatKids'))}
    ${stat(d.online.length, t('aStatOnline'))}${stat(lib.length, t('aStatLib'), '#/quan-tri/noi-dung')}</div>
  <section class="pgroup"><h2 class="split">${t('aWaiting')}<span>${asks + tpls}</span></h2><div class="plist">
    ${asks + tpls ? `${asks ? wait(asks, t('aWaitTests', { n: asks }), '#/quan-tri/noi-dung') : ''}${tpls ? wait(tpls, t('aWaitTpls', { n: tpls }), '#/quan-tri/khung') : ''}` : `<p class="pempty">${t('aWaitNone')}</p>`}</div></section>
  <section class="pgroup"><h2 class="split">${t('aOnline')}<span>${d.online.length}</span></h2><div class="plist">${online}</div></section>
  </div>`;
}

// the kids of a family, each with 'view as kid'
function kidRows(f) { return f.kids.map(k => kidRow(k)).join(''); }
function kidRow(k, user) {
  return `<div class="pset akid"><span class="prow-t"><b>${LOCK[k.lock] ? LOCK[k.lock] + ' ' : ''}${esc(k.name)}</b><small>${tr(gradeName(+k.grade))}${user ? ` · ${esc(user)}` : ''}</small></span>
    <button class="pbtn" data-a="view" data-kid="${k.id}" data-name="${esc(k.name)}">${icon('eye', 16)} ${t('aViewAs')}</button></div>`;
}
function viewAsk(H, id, name) {
  const w = H.modal(`<form class="pgate"><div class="pg-head"><span class="pg-ico">${icon('eye', 22)}</span><div><h2>${t('aViewTitle', { name: esc(name) })}</h2></div></div>
    <small class="pg-note">${t('aViewNote')}</small>
    <div class="pg-in"><input id="view-pw" type="password" autocomplete="current-password" placeholder="${t('aViewPw')}" aria-label="${t('aViewPw')}"></div><p class="gate-err" aria-live="polite"></p>
    <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('back')}</button><button class="pbtn primary">${t('aViewGo')}</button></div></form>`, { cls: 'adult-modal' });
  const inp = $('#view-pw', w); setTimeout(() => inp.focus(), 50);
  $('[data-m="no"]', w).onclick = () => H.closeModal();
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    try { await startView(id, inp.value); }
    catch (err) { $('.gate-err', w).textContent = err.code === 'bad_password' ? t('aViewWrong') : H.errText(err); inp.value = ''; }
  };
}

function bind(H, load) {
  $$('[data-a="view"]').forEach(b => b.onclick = e => { e.preventDefault(); viewAsk(H, +b.dataset.kid, b.dataset.name); });
  const fail = e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));   // 15 minutes over: the password box
  const act = async (fn, msg) => { try { const r = await fn(); if (r && r.families) data = r; if (msg) H.toast(msg); await load(); } catch (e) { fail(e); } };
  $('[data-a="refresh"]').onclick = () => load();
  $('[data-a="logout"]').onclick = () => H.requireLogout();
  // keep open the family the admin was looking at
  $$('details.afam').forEach(el => {
    if (open.has(el.dataset.fam)) el.open = true;
    el.addEventListener('toggle', () => (el.open ? open.add(el.dataset.fam) : open.delete(el.dataset.fam)));
    const f = data.families.find(x => x.id === +el.dataset.fam);
    const sel = $('[data-a="max"]', el);
    if (sel) sel.onchange = () => act(() => admin.family(f.id, { maxKids: sel.value ? +sel.value : null }), t('aSaved'));
    const sc = $('[data-a="scan"]', el);
    if (sc) sc.onchange = () => act(() => admin.family(f.id, { scanQuota: sc.value === '' ? null : +sc.value }), t('aSaved'));
    const lk = $('[data-a="lock"]', el);
    if (lk) lk.onclick = () => { if (f.locked || confirm(t('aLockConfirm', { u: f.username }))) act(() => admin.family(f.id, { locked: !f.locked })); };
    const dm = $('[data-a="demo"]', el);
    if (dm) dm.onclick = () => makeDemo(H, f.id, f.username, () => load());
    const rp = $('[data-a="resetpw"]', el);
    if (rp) rp.onclick = async () => {
      if (!confirm(t('aResetConfirm', { u: f.username }))) return;
      try { const r = await admin.resetPassword(f.id); showTemp(H, f.username, r.password); } catch (e) { fail(e); }
    };
  });
  const inv = $('.ainv-form');
  if (inv) inv.onsubmit = e => {
    e.preventDefault();
    act(() => admin.invite({ kind: $('#inv-kind').value, maxUses: +$('#inv-uses').value || 1, days: +$('#inv-days').value || 0, note: $('#inv-note').value.trim() }));
  };
  $$('[data-a="copy"]').forEach(b => b.onclick = () => copy(H, b.dataset.code));
  $$('[data-a="revoke"]').forEach(b => b.onclick = () => { if (confirm(t('aRevokeConfirm', { c: b.dataset.code }))) act(() => admin.revoke(+b.dataset.inv)); });
  const on = (k, fn) => { const el = $(`[data-a="${k}"]`); if (el) el.onchange = fn; };
  const lg = $('[data-a="legacy"]'); if (lg) lg.onchange = () => act(() => admin.settings({ legacyInvite: lg.checked }), t('aSaved'));
  on('defmax', e => act(() => admin.settings({ defaultMaxKids: +e.target.value }), t('aSaved')));
  on('defclass', e => act(() => admin.settings({ defaultMaxClass: +e.target.value }), t('aSaved')));
  on('scanfam', e => act(() => admin.settings({ scanFamily: +e.target.value }), t('aSaved')));
  on('scancls', e => act(() => admin.settings({ scanClass: +e.target.value }), t('aSaved')));
  on('photomb', e => act(() => admin.settings({ photoMB: +e.target.value }), t('aSaved')));
}
const open = new Set();

function copy(H, text) {
  navigator.clipboard?.writeText(text).then(() => H.toast(t('aCopied')), () => H.toast(text));
}
function showTemp(H, user, pw) {
  const w = H.modal(`<div class="pgate"><div class="pg-head"><span class="pg-ico">${icon('key', 22)}</span><div><h2>${t('aTempPw', { u: esc(user) })}</h2></div></div>
    <p class="a-temp"><code>${esc(pw)}</code></p><small class="pg-note">${t('aTempPwNote')}</small>
    <div class="pg-btns"><button class="pbtn" data-m="copy">${t('aCopy')}</button><button class="pbtn primary" data-m="close">OK</button></div></div>`, { cls: 'adult-modal' });
  $('[data-m="copy"]', w).onclick = () => copy(H, pw);
  $('[data-m="close"]', w).onclick = () => H.closeModal();
}
