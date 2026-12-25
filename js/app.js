// Đảo Khám Phá — điều hướng và giao diện.
import { DIRS, PADS, EVENTS, TURNS, VARS, PENS, parseGrid, simulate, countBlocks, starsFor, parBlocks, referenceSolution, describe, key, fixStars, fixCount, editDistance, endPoint } from './engine.js';
import { materialize, nextSeed } from './gen.js';
import { MINI_KINDS, renderGame, GAME_ICONS, GAME_TEXT } from './games/index.js';
import { UNITS } from './words.js';
import { ZONES, LEVELS, ISLANDS, levelById, levelsOfZone, zoneById } from './levels.js';
import { state, save, recordWin, skipLevel, bump, totalStars, setStarFilter, addPlay, minutesLeft, addBonus, playToday, resetProgress, logResult } from './store.js';
import { pickerHtml, readPicker, bindPickers, byLine, hintHtml, bindHints } from './speak-ui.js';
import { guideWaits } from './guide.js';
import { acct, init, login, register, registerClass, logout, isParent, unlockParent, changePassword, addKid, editKid, deleteKid, enterKid, leaveKid, resetKidOnServer, refresh, lockParent, isAdmin, isClass, grownTitle, changeKidPassword, setPlace, viewing, endView, speakLevels, parentPicked, classes } from './account.js';
import { renderAdmin, ADMIN_TEXT } from './admin.js';
import { renderTeacher } from './teacher/index.js';
import { R, setPaths, teacherHash, roomHash } from './adult/paths.js';
import { t, tr, fill, AGES, THEMES, addText, ageLook } from './i18n.js';
import { CHARACTERS, characterById } from './characters.js';
import { levelTexts, eqSay } from './speech-texts.js';
import { sfx, speak, speakEn, speakVi, stopSpeaking, leavePage, later, warmSpeech, hasVoice, onMissingVoice, onVoiceNotice } from './sound.js';
import * as art from './art.js';
import { renderArt, isArtLevel } from './talent/art.js';
import { renderCube, isCubeLevel } from './talent/cube-play.js';
import { renderTalent, renderGrades, renderSchool, renderSubject, renderLesson, renderReview, renderTeachPage, schoolProgressHtml, curTerm, schoolStars } from './school/screens.js';
import { renderCastle, renderExam, renderBoard, examsOf, examRunning } from './school/exam.js';
import { renderCourse, renderCourseLesson, forgetCourses } from './school/course.js';
import { gradeById, gradeName, UNI, PRE } from './school/index.js';
import { PARENT_TEXT, renderParentPage, icon, teacherStartHtml, adultMode, kidTabHtml, bindKidTab, kidLinksBox, isFamily, head as pHead, group as pGroup } from './parents.js';
import { renderKidHome, renderRewards, tabbar, tabOf } from './home.js';
import { cardNotes } from './collection.js';
import { ask } from './dialog.js';

addText(GAME_TEXT);
addText(PARENT_TEXT);
addText(ADMIN_TEXT);
addText({
  lockTitle: ['Cách vào hồ sơ', 'How to open the profile'],
  lockNote: ['Bé nhỏ: không mã hoặc mã hình. Bé lớn: mật khẩu riêng, anh chị em không vào được; Ba Mẹ chỉ đặt lại, không xem được.',
    'Little ones: no code or a picture code. Bigger kids: their own password that siblings can\'t open; parents can reset it but never see it.'],
  lockNone: ['Không mã', 'No code'],
  lockPic: ['Mã hình', 'Picture code'],
  lockText: ['Mật khẩu chữ', 'Password'],
  kidPwNew: ['Mật khẩu của bé (ít nhất 6 ký tự)', 'Kid\'s password (6+ characters)'],
  kidPwKeep: ['Để trống nếu giữ mật khẩu cũ', 'Leave empty to keep the old one'],
  kidPwSet: ['Đã đặt mật khẩu', 'Password set'],
  kidPwEnter: ['Mật khẩu của {name}', '{name}\'s password'],
  kidPwOk: ['Vào', 'Open'],
  gatePwAdmin: ['Nhập mật khẩu quản trị.', 'Type the admin password.'],
  kidsLimit: ['Gia đình có tối đa {n} bé.', 'The family can have up to {n} kids.'],
  kidPwLabel: ['Gõ mật khẩu của bạn', 'Type your password'],
  kidPwChange: ['Đổi mật khẩu', 'Change password'],
  kidPwOld: ['Mật khẩu đang dùng', 'Current password'],
  kidPwNew2: ['Mật khẩu mới (ít nhất 6 ký tự)', 'New password (6+ characters)'],
  kidPwDone: ['Đã đổi mật khẩu.', 'Password changed.'],
  kidPwOffline: ['Bé dùng mật khẩu cần có mạng để vào.', 'A kid with a password needs the internet to open.'],
  kidPwForgot: ['Quên mật khẩu? Nhờ Ba Mẹ đặt lại trong Góc Ba Mẹ.', 'Forgot it? Ask a parent to reset it in the Parents\' Corner.'],

  edgeTitle: ['Đọc to hay hơn với Microsoft Edge', 'Better reading aloud in Microsoft Edge'],
  edgeBody: ['Trình duyệt này chưa có giọng đọc {lang} nên trang đang mượn giọng của máy chủ (chậm hơn một chút, cần có mạng). Microsoft Edge có sẵn giọng đọc {lang} rõ và nhanh. Mở trang này bằng Microsoft Edge nhé?',
    'This browser has no {lang} voice, so the page borrows the server\'s voice (a little slower, needs the internet). Microsoft Edge has a clear {lang} voice built in. Open this page in Microsoft Edge?'],
  edgeYes: ['Mở bằng Edge', 'Open in Edge'],
  edgeNo: ['Để sau', 'Not now'],
  langVi: ['tiếng Việt', 'Vietnamese'],
  langEn: ['tiếng Anh', 'English'],
  voiceOffline: ['📴 Mất mạng: tạm đọc bằng giọng của máy. Có mạng lại sẽ tự dùng giọng hay (HoaiMy / Jenny).', '📴 No internet: reading with this device\'s voice for now. The natural voice comes back with the internet.'],
  voiceBack: ['📶 Đã có mạng lại: dùng giọng hay (HoaiMy / Jenny).', '📶 Back online: the natural voice is back.'],
  voiceNone: ['📴 Mất mạng và máy này chưa có giọng đọc, nên bài chưa đọc to được.', '📴 No internet and no voice on this device, so nothing can be read aloud for now.'],
});

// The natural voice needs the internet: say when the device's own voice takes over and when the natural one is back
{ let saidNone = false;
  onVoiceNotice(kind => {
    if (kind === 'none') { if (saidNone) return; saidNone = true; }
    if (kind === 'back') saidNone = false;
    toast(t(kind === 'offline' ? 'voiceOffline' : kind === 'back' ? 'voiceBack' : 'voiceNone'));
  }); }

// A Windows browser without a voice for the language (often Chrome without Vietnamese): suggest Microsoft Edge once
// per device; "yes" opens the same page in Edge (microsoft-edge: link, built into Windows 10 / 11).
const WINDOWS_NOT_EDGE = /Windows/.test(navigator.userAgent) && !/Edg\//.test(navigator.userAgent);
if (WINDOWS_NOT_EDGE && !localStorage.getItem('dkp-edge-asked')) {
  onMissingVoice(lang => setTimeout(() => {
    localStorage.setItem('dkp-edge-asked', '1');
    const v = { lang: t(lang === 'vi' ? 'langVi' : 'langEn') };
    const w = modal(`<h2>🔊 ${t('edgeTitle')}</h2><p>${t('edgeBody', v)}</p>
      <div class="row"><button class="btn" data-m="no">${t('edgeNo')}</button><button class="btn primary" data-m="yes" autofocus>${t('edgeYes')}</button></div>`);
    w.querySelector('[data-m="no"]').onclick = () => closeModal();
    w.querySelector('[data-m="yes"]').onclick = () => { closeModal(); location.href = `microsoft-edge:${location.href}`; };
  }, 400));
}

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Stars of door 1 lessons ('h…') and of levels that still exist count; levels moved out in đợt 3 no longer do
const SCHOOL_IDS = new Set(schoolStars());
setStarFilter(id => SCHOOL_IDS.has(id) || !!levelById(id) || isArtLevel(id) || isCubeLevel(id));

// ───────────────────────── Giao diện theo tuổi & ngôn ngữ ─────────────────────────
// Parent-only pages (corner, kid profile) always use the adult look, whatever the kid's theme.
const adultPage = () => /^#\/(ba-me|co|be|be-moi|quan-tri)(\/|$)/.test(location.hash);
// Night colours over any kid look: the kid's setting, or the device's when it is 'auto'; grown-up pages have their own (adultMode)
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => state.mode === 'dark' || (state.mode === 'auto' && darkQuery.matches);
const adultDark = () => { const m = adultMode(); return m === 'dark' || (m === 'auto' && darkQuery.matches); };
darkQuery.addEventListener?.('change', () => applyLook());
function applyLook() {
  const theme = adultPage() ? 'cay' : state.theme === 'auto' ? ageLook(state.age) : state.theme;
  if (adultPage() ? adultDark() : state.setup && isDark()) document.documentElement.dataset.mode = 'dark'; else delete document.documentElement.dataset.mode;
  if (adultPage()) document.documentElement.dataset.adult = ''; else delete document.documentElement.dataset.adult;
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = state.lang;
  document.title = `${t('appName')} · sakejino.com`;
}

// ───────────────────────── Khóa / mở ─────────────────────────
const zoneDone = z => levelsOfZone(z).every(l => state.stars[l.id]);
// A skipped coding level lets the kid go on (next level, next zone) but earns no stars
const passed = id => !!(state.stars[id] || state.skipped?.[id]);
const zonePassed = z => levelsOfZone(z).every(l => passed(l.id));
function zoneOpen(z) {
  const zone = zoneById(z);
  if (!zone?.ready) return false;
  // a zone the kid already played in stays open when new levels are added to the zone before it
  return state.unlockAll || z === 1 || zonePassed(z - 1) || levelsOfZone(z).some(l => state.stars[l.id]);
}
function levelOpen(lv) {
  if (!zoneOpen(lv.zone)) return false;
  const list = levelsOfZone(lv.zone);
  const i = list.indexOf(lv);
  return state.unlockAll || i === 0 || passed(list[i - 1].id) || passed(lv.id);
}
// Islands: zones without `isle` are on Little Bud Isle (choi); Big Bud Isle (choi2) opens with its first zone
const isleOf = zone => zone?.isle || 'choi';
const isleZones = isle => ZONES.filter(z => isleOf(z) === isle);
const isleOpen = isle => isleZones(isle).some(z => zoneOpen(z.id));
// the map shows Big Bud Isle once the kid has got there for real (finished Little Bud Isle or played on Big Bud Isle)
const homeIsle = () => (isleOpen('choi2') && (zonePassed(6) || isleZones('choi2').some(z => zoneStars(z.id) > 0)) ? 'choi2' : 'choi');
const zoneStars = z => levelsOfZone(z).reduce((a, l) => a + (state.stars[l.id] || 0), 0);
const starRow = n => `<span class="stars" aria-label="${n}/3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

// ───────────────────────── Thành phần chung ─────────────────────────
function topbar({ back = null, title = '', extra = '' } = {}) {
  // Kid's own pages (home, map): only the kid-name button (opens the quick menu), extras and the stars
  if (!back && state.setup) return `<header class="topbar kidbar">
    <button class="kid-btn" data-act="kidmenu" aria-label="${t('kmOpen', { name: esc(state.name) })}" aria-haspopup="dialog"><span class="kb-av">${art.hero('mini')}</span>
      <span class="kb-txt"><b>${esc(state.name)}</b><small>${tr(gradeName(+(state.grade ?? 2)))}${acct.user?.student ? '' : ` · ${t('hmSwitch')}`} <span class="kb-caret">▾</span></small></span></button>
    <span class="top-title"></span>
    <div class="top-right">${extra}<span class="pill star-pill" title="${t('stars')}">★ ${totalStars()}</span></div>
  </header>`;
  return `<header class="topbar">
    ${back ? `<a class="btn icon back-btn" href="${back}" aria-label="${t('back')}">‹</a>` : `<a class="brand" href="#/ai-choi" title="${t('switchKid')}">${art.hero('mini')}<span>${t('appName')}</span></a>`}
    <h1 class="top-title">${title}</h1>
    <div class="top-right">
      ${extra}
      ${back ? '' : `<button class="btn icon reload-btn" data-act="reload" aria-label="${t('reload')}" title="${t('reload')}">⟳</button>`}
      ${state.setup ? `<span class="pill star-pill" title="${t('stars')}">★ ${totalStars()}</span>` : ''}
      ${back && state.setup ? '' : `<button class="btn lang" data-act="lang" aria-label="${t('language')}">${state.lang === 'vi' ? 'VI' : 'EN'}</button>`}
    </div>
  </header>`;
}

let toastTimer;
cardNotes(msg => toast(msg));   // a card got while playing: a short note (js/collection.js)
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.classList.add('show');
  // once it has slid away the text goes too (a screen reader would still find it below the page)
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.classList.remove('show'); toastTimer = setTimeout(() => { el.textContent = ''; }, 400); }, Math.max(2600, msg.length * 70));
}

function modal(html, { onClose, cls = '' } = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  document.body.append(wrap);
  wrap._onClose = onClose;
  wrap.addEventListener('click', e => { if (e.target === wrap && !cls.includes('locked')) closeModal(); });
  requestAnimationFrame(() => { if (!wrap.contains(document.activeElement)) (wrap.querySelector('[autofocus]') || wrap.querySelector('.modal')).focus?.(); });
  requestAnimationFrame(() => wrap.classList.add('show'));
  return wrap;
}
// Esc closes a dialog the kid may close by tapping outside (not the locked ones: gate over a page, time-up)
document.addEventListener('keydown', e => {
  const w = $('.modal-wrap');
  if (e.key === 'Escape' && w && !w.querySelector('.modal.locked')) closeModal();
});
function closeModal() {
  const w = $('.modal-wrap'); if (!w) return;
  const cb = w._onClose; w.remove(); cb && cb();
}

// Error text for an API failure
const errText = e => t(`err.${e?.code}`) === `err.${e?.code}` ? t('err.server') : t(`err.${e?.code}`);

// Parent check: the family password, verified by the server (valid 15 minutes).
function parentGate(onOk, onCancel) {
  // the admin's 'view as a kid': the grown-up parts of the kid's account stay closed (their password is theirs)
  if (viewing) { toast(t('viewNoGrown')); onCancel?.(); return; }
  const w = modal(`<form class="pgate">
    <div class="pg-head"><span class="pg-ico">${icon('lock', 22)}</span><div><h2>${isAdmin() ? t('aTitle') : t('gateTitle')}</h2><small>${t('gateAcct', { u: esc(acct.user?.username || '') })}</small></div></div>
    <label for="gate-in">${isAdmin() ? t('gatePwAdmin') : t('gatePw')}</label>
    <div class="pg-in"><input id="gate-in" type="password" autocomplete="current-password">
      <button type="button" class="pg-eye" aria-label="${t('gateShow')}" aria-pressed="false">${icon('eye')}</button></div>
    <p class="gate-err" aria-live="polite"></p>
    <div class="pg-btns"><button type="button" class="pbtn" id="gate-cancel">${t('back')}</button><button class="pbtn primary">${t('gateOk')}</button></div>
    <small class="pg-note">${t('gateAutoLock')}</small></form>`, { cls: `adult-modal ${onCancel ? 'locked' : ''}` });
  $('#gate-cancel', w).onclick = () => { closeModal(); onCancel?.(); };
  const inp = $('#gate-in', w); setTimeout(() => inp.focus(), 50);
  const eye = $('.pg-eye', w);
  eye.onclick = () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    eye.innerHTML = icon(show ? 'eyeOff' : 'eye'); eye.setAttribute('aria-pressed', show); eye.setAttribute('aria-label', t(show ? 'gateHide' : 'gateShow'));
    inp.focus();
  };
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    try { await unlockParent(inp.value); closeModal(); onOk(); }
    catch (err) { $('.gate-err', w).textContent = err.code === 'bad_password' ? t('gateWrong') : errText(err); inp.value = ''; sfx.oops(); }
  };
}

// Show a page only to a parent; others see the password box first.
function requireParent(show) {
  if (isParent()) return show();
  // the admin page: an empty grown-up page under the password box; cancel goes back to the family side
  if (location.hash.startsWith('#/quan-tri')) { app.innerHTML = '<div class="ppage"></div>'; parentGate(() => route(), () => go(state.setup ? '#/ba-me' : '#/ai-choi')); return; }
  if (state.setup) renderKidHome(schoolH()); else renderWho();
  parentGate(() => route(), () => { location.hash = state.setup ? kidHash : '#/ai-choi'; });
}

// ───────────────────────── Điều hướng ─────────────────────────
let cleanup = null;

// The last kid page, so "back" on the parent gate returns there instead of home
let kidHash = '#/';
function route() {
  if (!adultPage()) kidHash = location.hash || '#/';
  render();
  if ($('#update-bar')) fillUpdateBar($('#update-bar')); // language may have changed
  // what this device shows, for the admin's 'who is online' (the page's title, or its address)
  if (acct.user && !isAdmin()) setPlace(/^#\/(ba-me|co)/.test(location.hash) ? t('parents') : ($('#app h1')?.textContent || location.hash || '#/').trim());
  // Hết giờ chơi thì khóa lại, trừ khi đang ở Góc Ba Mẹ
  if (state.setup && minutesLeft() <= 0 && !/^#\/(ba-me|co)/.test(location.hash) && !examRunning()) timeUp();
}

// Bottom tab bar (home, door 1 and door 2 menus, rewards): outside #app so late renders (castle) keep it
function showTabs() {
  const [page = '', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const tab = acct.user && state.setup && !adultPage() ? tabOf(page, arg) : '';
  let bar = $('#tabbar');
  if (!tab) { if (bar) bar.remove(); delete document.documentElement.dataset.tabs; return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'tabbar'; app.after(bar); }
  bar.innerHTML = tabbar(tab);
  document.documentElement.dataset.tabs = '';
}
function render() {
  renderPage();
  showTabs();
}
function renderPage() {
  if (cleanup) { cleanup(); cleanup = null; }
  // pages that listen on #app itself (course editor, class page): their handlers end with the page
  app.onclick = app.oninput = app.onchange = app.onsubmit = null;
  leavePage(); closeModal();
  applyLook();
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/');
  const [page, arg] = parts;
  // Zones 3–6 get the grown-up scene look (cave, market, workshop, peak)
  const zn = page === 'vung' ? +arg : page === 'man' ? levelById(arg)?.zone : page === 'tu-lam' ? 6 : 0;
  const scene = zn >= 3 ? zoneById(zn)?.theme : null;
  if (scene) document.documentElement.dataset.scene = scene; else delete document.documentElement.dataset.scene;
  // Home (two doors) and door 1 (school) keep the kid look with their own background
  const place = ['hoc', 'bai', 'on-tap', 'giang', 'thi', 'lop-co', 'lop-bai'].includes(page) ? 'school' : ['', 'nang-khieu', 'thuong'].includes(page) ? 'doors' : '';
  if (place) document.documentElement.dataset.place = place; else delete document.documentElement.dataset.place;
  if (!acct.user) return renderAuth();
  // an account the teacher made: the temporary password is changed before anything else
  if (acct.user.mustChange && !viewing) return renderFirstPassword();   // the admin's 'view as a kid' looks past it
  // the teacher's own area #/co (THIET-KE-3-KHU.md); her old corner links move there
  setPaths(isClass());
  // the admin account has no kids (THIET-KE-QUAN-TRI.md): it stays in #/quan-tri, apart from looking through a library test;
  // the kids' side is seen only through 'view as a kid'
  if (isAdmin() && !viewing) {
    if (state.setup || acct.kidId) leaveKid();   // a test kid picked on this device before the admin had none
    if (page === 'thi' && arg && parts[2] === 'xem') return renderExam(schoolH(), arg, true);
    if (page !== 'quan-tri') { location.replace('#/quan-tri'); return; }
    return renderAdmin(adminH(), arg, parts[2]);
  }
  // a teacher looks through a library test with its answers (the View button of the tests list)
  if (isClass() && !viewing && !state.setup && page === 'thi' && arg && parts[2] === 'xem') return renderExam(schoolH(), arg, true);
  if (isClass() && !viewing) {
    if (page === 'co') return renderTeacher(parentH(), parts.slice(1));
    if (page === 'ba-me') { location.replace(teacherHash(location.hash) || '#/co'); return; }
    if (!state.setup && (!page || page === 'ai-choi')) { location.replace('#/co'); return; }
  }
  if (page === 'co') { location.replace('#/'); return; }
  // the admin (Dev) account is a family too (its own test kids); its admin page is #/quan-tri
  if (page === 'quan-tri') return isAdmin() ? requireParent(() => renderAdmin(adminH(), arg, parts[2])) : go('#/');
  if (page === 'ai-choi') { if (state.setup && !viewing) leaveKid(); return renderWho(); }
  if (isAdmin() && !viewing && !state.setup && !page) { location.replace('#/quan-tri'); return; }
  if (page === 'be-moi') return requireParent(() => renderKidForm(null));
  if (page === 'be' && arg && isFamily()) { location.replace(`#/ba-me/be/${arg}`); return; }
  if (page === 'be' && arg) return requireParent(() => renderKidForm(+arg));
  // a family's corner (THIET-KE-GOC-BA-ME.md): the pages about one child load the child the parent looks at
  if (page === 'ba-me' && isFamily()) return requireParent(() => familyCorner(arg, parts));
  // no kid on this device yet: the corner still opens (family page: kids, their profiles and passwords, account)
  if (!state.setup && page === 'ba-me') return requireParent(() => renderParentPage(parentH(), ['de', 'lop', 'chuong-trinh', 'lop-hoc', 'diem', 'hoc-sinh'].includes(arg) ? arg : 'gia-dinh', parts[2]));
  if (!state.setup) return renderWho();
  if (page !== 'ba-me') {
    lockParent(); // back in the game: the parent corner locks again
    if (!state.setup) return renderWho(); // the parent only looked at a kid with a password: who plays now?
  }
  if (page === 'vung' && zoneById(+arg)) return renderZone(+arg);
  if (page === 'man' && levelById(arg)) return renderLevel(levelById(arg));
  // a study level that moved to door 1 (đợt 3): its old link opens the zone
  if (page === 'man' && /^\d+-\d+$/.test(arg) && zoneById(+arg.split('-')[0])) { location.replace(`#/vung/${arg.split('-')[0]}`); return; }
  if (page === 'tu-lam' && customDef(arg)) return renderLevel(customDef(arg));
  if (page === 'ba-me') return requireParent(() => renderParentPage(parentH(), arg, parts[2]));
  if (page === 'dao' && arg === 'la') { location.replace('#/dao/choi2'); return; } // old link: Leaf Isle became Big Bud Isle
  if (page === 'dao' && ISLANDS.some(i => i.id === arg && i.ready) && isleOpen(arg)) return renderMap(arg);
  // Door 2: talents (coding = the island map); door 1: school
  if (page === 'nang-khieu') return renderTalent(schoolH());
  if (page === 've') return renderArt(schoolH(), arg);
  if (page === 'khoi') return renderCube(schoolH(), arg);
  if (page === 'lap-trinh') return renderMap();
  if (page === 'hoc' && parts[2]) return renderSubject(schoolH(), +arg, parts[2]);
  if (page === 'hoc' && arg) return renderSchool(schoolH(), +arg);
  if (page === 'hoc') return renderGrades(schoolH());
  if (page === 'bai' && arg) return renderLesson(schoolH(), arg);
  if (page === 'on-tap' && arg) return renderReview(schoolH(), arg);
  if (page === 'giang' && arg) return renderTeachPage(schoolH(), arg);
  // a teacher's own course (THIET-KE-CHUONG-TRINH.md): #/lop-co/<course>, #/lop-bai/<course>/<lesson>
  if (page === 'lop-co' && arg) return renderCourse(schoolH(), arg);
  if (page === 'lop-bai' && arg && parts[2]) return renderCourseLesson(schoolH(), arg, parts[2]);
  // Tests: #/thi (castle, this term), #/thi/k2 (castle, term 2), #/thi/<test id>
  if (page === 'thi') {
    const g = gradeById(+(state.grade ?? 2));
    if (!g || g.soon) { location.replace('#/hoc'); return; }
    if (!arg || /^k[12]$/.test(arg)) return renderCastle(schoolH(), g.id, arg ? +arg[1] : curTerm());
    if (arg === 'bang') return renderBoard(schoolH(), g.id, parts[2]);
    return renderExam(schoolH(), arg, parts[2] === 'xem');
  }
  if (page === 'thuong') return renderRewards(schoolH(), arg, parts[2]);
  renderKidHome(schoolH());
}

// Reload the page with the newest files (after an update on the server), without closing the browser.
async function reloadApp() {
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* offline: plain reload */ }
  location.reload();
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-act="reload"]')) { reloadApp(); return; }
  if (e.target.closest('[data-act="kidmenu"]')) { sfx.tap(); kidMenu(); return; }
  if (e.target.closest('[data-act="hero"]')) { heroPicker(); return; }
  const b = e.target.closest('[data-act="lang"]');
  if (!b) return;
  state.lang = state.lang === 'vi' ? 'en' : 'vi'; save(); sfx.tap();
  route();
});

const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
const langChips = () => `<div class="chips" data-group="lang">
  <button class="chip ${state.lang === 'vi' ? 'on' : ''}" data-val="vi">🇻🇳 Tiếng Việt</button>
  <button class="chip ${state.lang === 'en' ? 'on' : ''}" data-val="en">🇬🇧 English</button></div>`;

// ───────────────────────── Sign in / create a family account ─────────────────────────
let authMode = 'login';
function renderFirstPassword() {
  app.innerHTML = `<main class="setup"><div class="setup-card auth">
    <div class="setup-bip">${art.hero('wave')}</div>
    <h1>${t('fpTitle')}</h1>
    <p class="muted">${t('fpLead', { u: esc(acct.user.username) })}</p>
    <form id="fp-form">
      <label class="field"><span>${t('fpTemp')}</span><input id="fp-old" type="password" autocomplete="current-password" required></label>
      <label class="field"><span>${t('fpNew')}</span><input id="fp-new" type="password" autocomplete="new-password" required></label>
      <label class="field"><span>${t('password2')}</span><input id="fp-new2" type="password" autocomplete="new-password" required></label>
      <button class="btn primary big">${t('fpSave')} →</button>
      <p class="auth-err feedback bad" aria-live="polite"></p>
    </form>
    <p class="muted small"><button class="linkish" data-act="logout">${t('logout')}</button></p>
  </div></main>`;
  const err = $('.auth-err');
  $('[data-act="logout"]').onclick = () => logout().then(() => go('#/'));
  $('#fp-form').onsubmit = async e => {
    e.preventDefault();
    const old = $('#fp-old').value, pw = $('#fp-new').value;
    err.textContent = '';
    try {
      if (pw.length < 8) throw { code: 'bad_password' };
      if (pw !== $('#fp-new2').value) throw { code: 'pw_mismatch' };
      if (pw === old) throw { code: 'fp_same' };
      await unlockParent(old);
      await changePassword(pw);
      lockParent();
      await refresh();
      const only = acct.kids.length === 1 ? acct.kids[0] : null;
      if (only && only.lock === 'none' && !only.hasPin) await enterKid(only.id, '').catch(() => {});
      sfx.win(); toast(t('passwordChanged')); go('#/'); route();
    } catch (er) { err.textContent = er.code === 'bad_password' && er.status === 401 ? t('fpWrongTemp') : errText(er); sfx.oops(); }
  };
}

function renderAuth() {
  const reg = authMode === 'register', byCode = authMode === 'code';
  app.innerHTML = `<main class="setup">
    <div class="setup-card auth">
      <div class="setup-bip">${art.hero('wave')}</div>
      <h1>${t('appName')}</h1>
      ${reg || byCode ? '' : `<p class="muted">${t('authLead')}</p>`}
      ${reg || byCode ? `<h2 class="auth-h">${t(reg ? 'register' : 'regByCode')}</h2>` : ''}
      <form id="auth-form" autocomplete="on">
        ${reg ? `<label class="field"><span>${t('invite')}</span><input id="invite" autocomplete="off" inputmode="email" lang="en" autocorrect="off" autocapitalize="off" spellcheck="false" required></label>` : ''}
        ${byCode ? `<label class="field"><span>${t('regCode')}</span><input id="ccode" autocomplete="off" inputmode="email" lang="en" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="abcd-1234" required></label>
        <label class="field"><span>${t('regName')}</span><input id="cname" maxlength="24" autocomplete="name" required></label>` : ''}
        <label class="field"><span>${t('username')}</span><input id="user" autocomplete="username" inputmode="email" lang="en" autocorrect="off" autocapitalize="off" spellcheck="false" required></label>
        <label class="field"><span>${t('password')}</span><span class="auth-pw"><input id="pass" type="password" autocomplete="${reg || byCode ? 'new-password' : 'current-password'}" required>
          <button type="button" class="auth-eye" aria-label="${t('gateShow')}" aria-pressed="false">${icon('eye')}</button></span></label>
        ${reg || byCode ? `<label class="field"><span>${t('password2')}</span><input id="pass2" type="password" autocomplete="new-password" required></label>` : ''}
        <button class="btn primary big">${byCode ? t('regMake') : reg ? t('register') : t('login')} →</button>
        <p class="auth-err feedback bad" aria-live="polite"></p>
      </form>
      <p class="muted small">${byCode ? t('regCodeNote') : reg ? t('inviteNote') : t('loginNote')}</p>
      ${reg || byCode ? `<button type="button" class="auth-back" data-mode="login">← ${t('haveAccount')}</button>`
        : `<p class="auth-or"><span>${t('noAccount')}</span></p>
      <div class="auth-alt"><button type="button" class="btn" data-mode="register">${t('register')}</button><button type="button" class="btn" data-mode="code">${t('regByCode')}</button></div>`}
      <p class="auth-lang">${[['vi', 'VI'], ['en', 'EN']].map(([v, l]) => `<button type="button" class="${state.lang === v ? 'on' : ''}" data-lang="${v}" aria-pressed="${state.lang === v}">${l}</button>`).join('<span aria-hidden="true">·</span>')}</p>
    </div>
  </main>`;
  $$('.auth-lang [data-lang]').forEach(b => b.onclick = () => { state.lang = b.dataset.lang; save(); sfx.tap(); route(); });
  $$('.auth [data-mode]').forEach(b => b.onclick = () => { authMode = b.dataset.mode; sfx.tap(); route(); window.scrollTo(0, 0); });
  const eye = $('.auth-eye');
  eye.onclick = () => {
    const inp = $('#pass'), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; eye.innerHTML = icon(show ? 'eyeOff' : 'eye'); eye.setAttribute('aria-pressed', show);
  };
  const err = $('.auth-err');
  $('#auth-form').onsubmit = async e => {
    e.preventDefault();
    const user = $('#user').value.trim(), pass = $('#pass').value;
    err.textContent = '';
    try {
      if (reg || byCode) {
        if (pass.length < 8) throw { code: 'bad_password' };
        if (pass !== $('#pass2').value) throw { code: 'pw_mismatch' };
        if (byCode) await registerClass($('#ccode').value.trim(), $('#cname').value.trim(), user, pass);
        else await register($('#invite').value.trim(), user, pass);
      } else {
        await login(user, pass);
        // a teacher just typed the class password: the Teacher's Corner opens without asking it again
        if (isClass()) { await unlockParent(pass).catch(() => {}); teacherFresh = true; }
      }
      // an account with one open profile (a student's own account): straight in, no 'who is playing?'
      const only = acct.kids.length === 1 && !!acct.user?.student ? acct.kids[0] : null;
      if (only && only.lock === 'none' && !only.hasPin) { await enterKid(only.id, '').catch(() => {}); sfx.win(); go('#/'); return; }
      // a family opens on the Parents' Corner (THIET-KE-GOC-BA-ME.md): the parent sets things up, then lets a child play
      sfx.win(); go(isAdmin() ? '#/quan-tri' : isFamily() ? '#/ba-me' : '#/ai-choi');
    } catch (ex) { err.textContent = errText(ex); sfx.oops(); }
  };
}

// ───────────────────────── Who is playing? ─────────────────────────
const PIN_EMOJI = ['🍎', '🐶', '⭐', '🚗', '🌈', '🐟', '🎈', '🌙', '🍦'];

// Picture PIN pad: tap 3 pictures. Calls done(pin) with digits like '052'.
function pinPad(title, done) {
  let pin = '';
  const w = modal(`<h2>${title}</h2>
    <div class="pin-slots">${[0, 1, 2].map(() => '<i></i>').join('')}</div>
    <div class="pin-pad">${PIN_EMOJI.map((e, i) => `<button class="pin-key" data-i="${i}" aria-label="${i + 1}">${e}</button>`).join('')}</div>
    <div class="row"><button class="btn ghost" data-m="close">${t('cancel')}</button></div>`, { cls: 'pin-modal' });
  const slots = $$('.pin-slots i', w);
  const reset = () => { pin = ''; slots.forEach(s => (s.textContent = '')); };
  $$('.pin-key', w).forEach(b => b.onclick = async () => {
    if (pin.length >= 3) return;
    sfx.tap();
    slots[pin.length].textContent = PIN_EMOJI[+b.dataset.i];
    pin += b.dataset.i;
    if (pin.length === 3) {
      const ok = await done(pin);
      if (ok === false) { w.querySelector('.pin-slots').classList.add('shake'); sfx.oops(); setTimeout(() => { w.querySelector('.pin-slots')?.classList.remove('shake'); reset(); }, 500); }
    }
  });
  $('[data-m="close"]', w).onclick = closeModal;
}

// Text password box for a kid with lock 'text' (bigger kids). done(password) returns false when it is wrong.
function kidPwBox(title, done, { change = false } = {}) {
  const w = modal(`<form class="pgate kidpw">
    <div class="pg-head"><span class="pg-ico">${icon('key', 22)}</span><div><h2>${title}</h2></div></div>
    ${change ? `<label for="kpw-old">${t('kidPwOld')}</label><div class="pg-in"><input id="kpw-old" type="password" autocomplete="current-password"></div>` : ''}
    <label for="kpw-in">${change ? t('kidPwNew2') : t('kidPwLabel')}</label>
    <div class="pg-in"><input id="kpw-in" type="password" autocomplete="${change ? 'new-password' : 'current-password'}">
      <button type="button" class="pg-eye" aria-label="${t('gateShow')}" aria-pressed="false">${icon('eye')}</button></div>
    <p class="gate-err" aria-live="polite"></p>
    ${change ? '' : `<small class="pg-note">${t('kidPwForgot')}</small>`}
    <div class="pg-btns"><button type="button" class="pbtn" data-m="close">${t('cancel')}</button><button class="pbtn primary">${change ? t('save') : t('kidPwOk')}</button></div></form>`, { cls: 'adult-modal' });
  const inp = $('#kpw-in', w), old = $('#kpw-old', w);
  setTimeout(() => (old || inp).focus(), 50);
  $('[data-m="close"]', w).onclick = closeModal;
  const eye = $('.pg-eye', w);
  eye.onclick = () => {
    const show = inp.type === 'password';
    for (const el of [inp, old]) if (el) el.type = show ? 'text' : 'password';
    eye.innerHTML = icon(show ? 'eyeOff' : 'eye'); eye.setAttribute('aria-pressed', show); inp.focus();
  };
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    const err = $('.gate-err', w);
    if (change && inp.value.length < 6) { err.textContent = t('err.bad_kidpw_len'); sfx.oops(); return; }
    try {
      const r = await done(inp.value, old?.value);
      // wrong: only the box that was wrong is emptied (the new password typed stays)
      if (r === false) { err.textContent = t('err.bad_kidpw'); if (old) old.value = ''; else inp.value = ''; sfx.oops(); (old || inp).focus(); }
    } catch (ex) { err.textContent = errText(ex); sfx.oops(); }
  };
}

let teacherFresh = false; // a teacher has just signed in: the first 'who is learning?' page keeps the corner open
function renderWho() {
  if (teacherFresh) teacherFresh = false;
  else lockParent(); // back at 'who is playing?': the corner locks (a kid may be the next to tap it)
  const kids = acct.kids;
  const ageLabel = id => AGES.find(a => a.id === id)?.label || '';
  // a teacher's class account opens on the teacher's own work (corner look); students below tap their name
  if (isClass()) { app.innerHTML = teacherStartHtml(kids, acct.online); document.documentElement.dataset.adult = ''; }
  else app.innerHTML = `<main class="setup">
    <div class="setup-card who">
      ${acct.user.name ? `<p class="who-hello">${t('tWelcome', { who: esc(grownTitle(state.lang)) })}</p>` : ''}
      <h1>${kids.length ? t('whoPlays') : t('welcomeFamily')}</h1>
      ${kids.length ? `<div class="hero-cards">${kids.map(k => `<button class="hero-card" data-kid="${k.id}">
          ${art.hero('idle', characterById(k.hero))}<b>${esc(k.name)}</b><small>${k.lock === 'text' ? '🔑 ' : k.hasPin ? '🔒 ' : ''}${ageLabel(k.age)} ${t('years')} · ${tr(gradeName(k.grade ?? 2)).toLowerCase()}</small></button>`).join('')}</div>`
        : `<p class="muted">${t('noKids')}</p>`}
      ${acct.user?.student && kids.length ? '' : `<a class="btn ${kids.length ? 'ghost' : 'primary big'}" href="#/be-moi">＋ ${t('addKid')}</a>`}
      ${acct.online ? '' : `<p class="muted small">📴 ${t('offlineMode')}</p>`}
      <p class="muted small who-foot">${t('signedInAs', { u: esc(acct.user.username) })} · <a class="linkish" href="#/ba-me">${t('parents')}</a>${isAdmin() ? ` · <a class="linkish" href="#/quan-tri">${t('aTitle')}</a>` : ''} · <button class="linkish" data-act="logout">${t('logout')}</button></p>
    </div>
  </main>`;
  const enter = async (id, pin) => {
    try { await enterKid(id, pin); closeModal(); sfx.win(); go('#/'); return true; }
    catch (e) { if (e.code === 'bad_pin') return false; closeModal(); toast(errText(e)); return true; }
  };
  $$('[data-kid]').forEach(b => b.onclick = () => {
    const k = kids.find(x => x.id === +b.dataset.kid);
    sfx.tap();
    if (k.lock === 'text') {
      if (!acct.online) { toast(t('kidPwOffline')); return; }
      return kidPwBox(t('kidPwEnter', { name: esc(k.name) }), async password => {
        try { await enterKid(k.id, '', { password }); } catch (e) { if (e.code === 'bad_kidpw') return false; throw e; }
        closeModal(); sfx.win(); go('#/'); return true;
      });
    }
    if (k.hasPin && acct.online) pinPad(`${esc(k.name)} · ${t('pinEnter')}`, pin => enter(k.id, pin));
    else enter(k.id, '');
  });
  // a teacher adds a student straight into one class
  $$('[data-newroom]').forEach(b => b.onclick = () => { acct.newRoom = +b.dataset.newroom; sfx.tap(); go('#/be-moi'); });
  $('[data-act="logout"]').onclick = () => requireLogout();
}

function requireLogout() {
  if (viewing) { endView(); return; }   // 'view as a kid': back to the admin page
  const out = async () => { await logout(); sfx.tap(); go('#/'); };
  if (isParent()) { ask(t('logoutConfirm')).then(ok => { if (ok) out(); }); }
  else parentGate(() => { ask(t('logoutConfirm')).then(ok => { if (ok) out(); }); }, () => route());
}

// ───────────────────────── Kid profile (add / edit), parents only ─────────────────────────
function renderKidForm(id) {
  const kid = id ? acct.kids.find(k => k.id === id) : null;
  if (id && !kid) { go('#/ba-me'); return; }
  // a new kid when the family already has its most kids (set by the site admin): say so instead of a form
  if (!kid && acct.user?.maxKids && acct.kids.length >= acct.user.maxKids) {
    const back = isFamily() ? '#/ba-me' : state.setup ? '#/ba-me/gia-dinh' : '#/ai-choi';
    app.innerHTML = `${topbar({ back, title: t('addKid') })}<main class="setup"><div class="setup-card kid-form">
      <p class="feedback bad">${t('err.too_many')}</p><p class="muted">${t('kidsLimit', { n: acct.user.maxKids })}</p>
      <div class="row"><a class="btn primary" href="${back}">${t('back')}</a></div></div></main>`;
    return;
  }
  // a teacher's student is in one of the teacher's classes (a new one: the class whose page sent here)
  const rooms = isClass() ? acct.rooms || [] : [];
  const fromRoom = !kid && rooms.find(r => r.id === acct.newRoom);
  acct.newRoom = null;
  const f = { name: kid?.name || '', age: kid?.age || 'choi', grade: kid?.grade ?? fromRoom?.grade ?? 2, gradeText: null, hero: kid?.hero || 'bip', lang: state.lang, pin: null,
    lock: kid?.lock || (kid?.hasPin ? 'pic' : 'none'), password: '', room: kid ? kid.room ?? '' : fromRoom?.id ?? rooms[0]?.id ?? '' };
  // speaking level (server/speak-level.mjs): loaded after the page shows, saved with the profile
  let sv = null, svErr = '';
  let keepName = () => {};   // (set by draw: keeps what was typed before drawing again)
  const ownLv = v => (v?.level ? { level: v.level, pct: v.pct } : null);
  const speakOn = !!(kid && acct.user && !acct.user.student);
  const back = fromRoom ? roomHash(fromRoom.id) : isClass() ? R.students : isFamily() ? '#/ba-me' : kid ? (kid.id === acct.kidId ? '#/ba-me' : '#/ba-me/gia-dinh') : (state.setup ? '#/ba-me/gia-dinh' : '#/ai-choi');
  const draw = () => {
    const hasPin = f.pin === null ? kid?.lock === 'pic' || (!!kid?.hasPin && !kid?.lock) : !!f.pin;
    app.innerHTML = `${topbar({ back, title: kid ? t('editKid') : t('addKid') })}
    <main class="setup"><div class="setup-card kid-form">
      <label class="field"><span>${t('kidName')}</span><input id="kname" maxlength="24" value="${esc(f.name)}" required></label>
      ${rooms.length ? `<label class="field"><span>${t('kidRoom')}</span><select id="kroom">${rooms.map(r => `<option value="${r.id}" ${+f.room === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
        <option value="" ${f.room === '' || f.room == null ? 'selected' : ''}>${t('kidNoRoom')}</option></select></label>` : ''}
      <h2>${t('chooseAge')}</h2>
      <label class="field"><select id="kage" aria-label="${esc(t('chooseAge'))}">${AGES.map(a => `<option value="${a.id}" ${f.age === a.id ? 'selected' : ''}>${a.label} ${t('years')}</option>`).join('')}</select></label>
      <label class="field grade-field"><span>${t('kidGrade')}</span>
        <select id="kgrade">${Array.from({ length: UNI - PRE + 1 }, (_, i) => PRE + i).map(g => `<option value="${g}" ${f.grade === g ? 'selected' : ''}>${esc(tr(gradeName(g)))}</option>`).join('')}</select>
        <small class="muted">${t('kidGradeNote')}</small></label>
      ${speakOn ? `<div class="field sl-field"><span>🎤 ${t('slTitle')}</span>
        ${sv ? pickerHtml('kid', f.speak !== undefined ? f.speak : ownLv(sv), sv.inherit) : svErr ? `<small class="feedback bad">${esc(svErr)}</small>` : '<select disabled><option>…</option></select>'}
        <small class="muted">${t('slNote')}${sv && byLine(sv) ? ` ${byLine(sv)}.` : ''}</small></div>
        <div class="sl-box">${sv ? hintHtml(sv, f.name) : ''}</div>` : ''}
      <h2>${t('chooseHero')}</h2>
      ${heroCards(f.hero)}
      ${kid ? '' : `<h2>${t('chooseLang')}</h2>${langChips()}`}
      <h2>${t('lockTitle')}</h2>
      <p class="muted small">${t('lockNote')}</p>
      <div class="chips" data-group="lock">${['none', 'pic', 'text'].map(l => `<button class="chip ${f.lock === l ? 'on' : ''}" data-val="${l}">${l === 'text' ? '🔑 ' : l === 'pic' ? '🍎 ' : ''}${t(l === 'none' ? 'lockNone' : l === 'pic' ? 'lockPic' : 'lockText')}</button>`).join('')}</div>
      ${f.lock === 'pic' ? `<div class="row">
        <span class="pill">${hasPin ? (f.pin ? [...f.pin].map(i => PIN_EMOJI[+i]).join(' ') : '🔒 ' + t('pinOn')) : t('pinOff')}</span>
        <button class="btn small" data-act="setpin">${t('pinSet')}</button></div>` : ''}
      ${f.lock === 'text' ? `<label class="field"><span>${t('kidPwNew')}</span>
        <input id="kpw" type="password" autocomplete="new-password" maxlength="64" value="${esc(f.password)}" placeholder="${kid?.lock === 'text' ? esc(t('kidPwKeep')) : ''}">
        ${kid?.lock === 'text' ? `<small class="muted">🔑 ${t('kidPwSet')} · ${t('kidPwKeep')}</small>` : ''}</label>` : ''}
      <p class="feedback bad kid-err" aria-live="polite"></p>
      <div class="row"><a class="btn ghost" href="${back}">${t('cancel')}</a><button class="btn primary big" data-act="savekid">${t('save')}</button></div>
      ${kid ? `<section class="pgroup danger"><h2>${t('pCareful')}</h2><div class="plist pad">
        <small>${t('pDeleteKidNote', { name: esc(kid.name) })}</small>
        <button class="pbtn danger" data-act="delkid">${t('pDeleteKidBtn', { name: esc(kid.name) })}</button></div></section>` : ''}
    </div></main>`;
    keepName = () => { f.name = $('#kname').value; f.age = $('#kage').value; f.grade = +$('#kgrade').value; if ($('#kpw')) f.password = $('#kpw').value; if ($('#kroom')) f.room = $('#kroom').value; const pk = $('.kid-form .sl-pick'); if (pk && sv) { const v = readPicker(pk); f.speak = v.level ? v : null; } };
    $$('[data-group="lock"] button').forEach(b => b.onclick = () => {
      keepName(); f.lock = b.dataset.val; sfx.tap();
      if (f.lock === 'pic' && !hasPin) { draw(); pinPad(t('pinChoose'), pin => { f.pin = pin; closeModal(); draw(); return true; }); return; }
      draw();
    });
    $$('[data-group="lang"] button').forEach(b => b.onclick = () => { keepName(); f.lang = b.dataset.val; state.lang = f.lang; save(); sfx.tap(); draw(); });
    bindHeroCards(app, h => { keepName(); f.hero = h; draw(); });
    const sp = $('[data-act="setpin"]');
    if (sp) sp.onclick = () => { keepName(); pinPad(t('pinChoose'), pin => { f.pin = pin; closeModal(); draw(); return true; }); };
    const dk = $('[data-act="delkid"]');
    if (dk) dk.onclick = async () => {
      if (!(await ask(t('deleteConfirm', { name: kid.name })))) return;
      try { await deleteKid(kid.id); sfx.trash(); go(state.setup ? '#/ba-me/gia-dinh' : '#/ai-choi'); } catch (e) { toast(errText(e)); }
    };
    $('[data-act="savekid"]').onclick = async () => {
      keepName();
      const name = f.name.trim();
      if (!name) { $('.kid-err').textContent = t('err.bad_name'); sfx.oops(); return; }
      // the way in: none, picture code or text password (a kept text password is not sent again)
      const keepText = f.lock === 'text' && kid?.lock === 'text' && !f.password;
      if (f.lock === 'text' && !keepText && f.password.length < 6) { $('.kid-err').textContent = t('err.bad_kidpw_len'); sfx.oops(); $('#kpw')?.focus(); return; }
      if (f.lock === 'pic' && !hasPin) { $('.kid-err').textContent = t('pinChoose'); sfx.oops(); return; }
      const lock = f.lock === 'none' ? (kid && !kid.hasPin ? {} : { pin: '' })
        : f.lock === 'pic' ? (f.pin === null ? {} : { pin: f.pin })
        : keepText ? {} : { password: f.password };
      try {
        if (kid) {
          await editKid(kid.id, { name, age: f.age, grade: f.grade, hero: f.hero, ...lock, ...(rooms.length ? { room: f.room ? +f.room : null } : {}) });
          if (sv && f.speak !== undefined && JSON.stringify(f.speak) !== JSON.stringify(ownLv(sv))) await speakLevels.set(kid.id, f.speak?.level ?? null, f.speak?.pct);
          sfx.collect(); go(back);
        } else {
          // (back to the list it came from: a parent / teacher often adds several in a row; the child then picks a name)
          const made = await addKid({ name, age: f.age, grade: f.grade, hero: f.hero, ...lock, lang: f.lang, room: f.room ? +f.room : null });
          // a family: the new child's settings next (THIET-KE-GOC-BA-ME.md)
          sfx.win(); toast(t('kidAdded', { name })); go(isFamily() && made?.id ? `#/ba-me/be/${made.id}` : back);
        }
      } catch (e) { $('.kid-err').textContent = errText(e); sfx.oops(); }
    };
  };
  draw();
  if (speakOn) {
    bindPickers(app, null);   // saved with the profile
    bindHints(app, v => { keepName(); sv = v; f.speak = ownLv(v); draw(); toast(t('slSaved')); });
    // (no answer for this kid, or an error: say so instead of waiting forever)
    speakLevels.get([kid.id]).then(r => { if (!$('.kid-form')) return; keepName(); if (r.kids[0]) sv = r.kids[0]; else svErr = t('slNoKid'); draw(); })
      .catch(e => { if ($('.kid-form')) { keepName(); svErr = errText(e); draw(); } });
  }
}

// ───────────────────────── Bản đồ đảo ─────────────────────────
function renderMap(isle = homeIsle()) {
  if (isle === 'choi2') document.documentElement.dataset.scene = 'jungle'; // Big Bud Isle map: jungle look
  const zones = isleZones(isle);
  const stars = totalStars();
  const stage = art.homeStage(stars);
  const nextAt = art.HOME_STEPS[stage + 1];
  const stageNames = art.current().homeStages;
  app.innerHTML = `${topbar({ back: '#/nang-khieu', title: `💻 ${t('tCoding')}` })}
  <main class="map-page">
    ${state.name ? `<h2 class="map-hello">${t('helloName', { name: esc(state.name) })}</h2>` : ''}
    <section class="island isle-${isle}">
      ${art.islandMap(isle)}
      ${zones.map((z, i) => {
        const p = art.ZONE_POS[i];
        const open = zoneOpen(z.id);
        const st = z.ready ? zoneStars(z.id) : 0;
        const max = z.ready ? levelsOfZone(z.id).length * 3 : 0;
        const status = !z.ready ? t('comingSoon') : !open ? t('locked') : `★ ${st}/${max}`;
        return `<a class="zone-pin ${open ? 'open' : 'locked'} ${z.ready ? '' : 'soon'}" style="left:${p.x}%;top:${p.y}%"
          href="${open ? `#/vung/${z.id}` : '#/'}" data-zone="${z.id}" aria-label="${esc(tr(z.name))}">
          <span class="pin-dot">${open ? z.id : '🔒'}</span>
          <span class="pin-label"><b>${tr(z.name)}</b><small>${tr(z.skill)} · ${status}</small></span>
        </a>`;
      }).join('')}
      <button class="map-bip" data-act="hero" aria-label="${t('changeHero')}">${art.hero('idle')}</button>
    </section>
    <aside class="side">
      <section class="card home-card">
        <h2>${t('beepHome')}</h2>
        ${art.home(stage)}
        <p><b>${tr(stageNames[stage])}</b></p>
        <div class="bar"><i style="width:${Math.min(100, stars / 60 * 100)}%"></i></div>
        <p class="muted small">${nextAt ? t('nextHome', { n: nextAt - stars }) : t('homeDone')}</p>
      </section>
      <section class="card">
        <h2>${t('archipelago')}</h2>
        <ul class="isles">
          ${ISLANDS.map(i => {
            const can = i.ready && isleZones(i.id).length > 0, open = can && isleOpen(i.id);
            const note = !can ? ' · ' + t('comingSoon') : !open ? ' · 🔒 ' + t('isleLocked') : '';
            const inner = `<span>${i.icon}</span><b>${tr(i.name)}</b><small>${i.age} ${t('years')}${note}</small>`;
            return open ? `<li class="here ${i.id === isle ? 'on' : ''}"><a href="#/dao/${i.id}">${inner}</a></li>`
              : `<li class="${can ? 'locked-isle' : ''}">${inner}</li>`;
          }).join('')}
        </ul>
      </section>
    </aside>
  </main>`;
  $$('.zone-pin.locked').forEach(a => a.onclick = e => { e.preventDefault(); sfx.oops(); toast(zoneById(+a.dataset.zone).ready ? t('lockedHint') : t('comingSoon')); });
}

// Top bar buttons of the home page and the island map: hero, switch kid, parents
// The old topbar buttons (buddy, switch, parents, language, reload) live in the kid's quick menu now (kidMenu)
const homeExtras = () => '';

// Kid's quick menu: a bottom sheet opened from the kid-name button in the top bar
function kidMenu() {
  const g = gradeById(+(state.grade ?? 2));
  // the shared board only when the kid's grade has tests
  const board = g && !g.soon && g.subjects.some(s => [1, 2].some(tm => examsOf(g.id, s.id, tm).length));
  const w = modal(`<span class="km-grip" aria-hidden="true"></span>
    <div class="km-head"><span class="km-av">${art.hero('idle')}</span><div><b>${esc(state.name)}</b><small>${tr(gradeName(state.grade ?? 2))} · ★ ${totalStars()} ${t('stars')}</small></div>
      <button class="km-x" data-km="close" aria-label="${t('close')}">${icon('close', 18)}</button></div>
    <div class="km-grid">
      ${acct.user?.student ? '' : `<a class="km-tile t1" href="#/ai-choi">${icon('kids', 28)}<b>${t('switchKid')}</b></a>`}
      ${board ? `<a class="km-tile t2" href="#/thi/bang">${icon('trophy', 28)}<b>${t('kmBoard')}</b></a>` : ''}
    </div>
    <div class="km-lang"><b>${t('language')}</b><div class="km-seg" role="radiogroup" aria-label="${t('language')}">
      <button role="radio" aria-checked="${state.lang === 'vi'}" class="${state.lang === 'vi' ? 'on' : ''}" data-lang="vi">Tiếng Việt</button>
      <button role="radio" aria-checked="${state.lang === 'en'}" class="${state.lang === 'en' ? 'on' : ''}" data-lang="en">English</button></div></div>
    <div class="km-lang"><b>${t('modeLabel')}</b><div class="km-seg" role="radiogroup" aria-label="${t('modeLabel')}">
      <button role="radio" aria-checked="${!isDark()}" class="${!isDark() ? 'on' : ''}" data-km-mode="light">☀️ ${t('modeLight')}</button>
      <button role="radio" aria-checked="${isDark()}" class="${isDark() ? 'on' : ''}" data-km-mode="dark">🌙 ${t('modeDark')}</button></div></div>
    <div class="km-list">
      <button class="km-row" data-km="hero"><span class="km-hero">${art.hero('mini')}</span><b>${t('changeHero')}</b></button>
      <button class="km-row" data-act="reload">${icon('reload', 22)}<b>${t('reload')}</b></button>
      ${acct.kids.find(k => k.id === acct.kidId)?.lock === 'text' && !acct.view ? `<button class="km-row" data-km="pw">${icon('key', 22)}<b>${t('kidPwChange')}</b></button>` : ''}
      <a class="km-row" href="#/ba-me">${icon('lock', 22)}<b>${t('parents')}</b>${isParent() ? '' : `<small>${t('kmNeedPw')}</small>`}</a>
      <button class="km-row" data-km="out">${icon('out', 22)}<b>${t('logout')}</b>${isParent() ? '' : `<small>${t('kmNeedPw')}</small>`}</button>
    </div>`, { cls: 'sheet' });
  w.classList.add('sheet-wrap');
  $('[data-km="close"]', w).onclick = closeModal;
  $('[data-km="hero"]', w).onclick = () => { closeModal(); heroPicker(); };
  $('[data-km="out"]', w).onclick = () => { closeModal(); requireLogout(); };   // the parents' password first
  const kpw = $('[data-km="pw"]', w);
  if (kpw) kpw.onclick = () => kidPwBox(t('kidPwChange'), async (password, old) => {
    try { await changeKidPassword(old, password); } catch (e) { if (e.code === 'bad_kidpw') return false; throw e; }
    closeModal(); toast(t('kidPwDone')); return true;
  }, { change: true });
  $$('[data-lang]', w).forEach(b => b.onclick = () => { if (state.lang !== b.dataset.lang) { state.lang = b.dataset.lang; save(); } sfx.tap(); route(); kidMenu(); });
  $$('[data-km-mode]', w).forEach(b => b.onclick = () => { if (state.mode !== b.dataset.kmMode) { state.mode = b.dataset.kmMode; save(); } sfx.tap(); route(); kidMenu(); });
  $$('a', w).forEach(a => a.addEventListener('click', () => closeModal()));
}

// Parents' Corner: a parent picks another kid on the chips at the top. The server lets the unlocked parent in
// without the picture PIN and keeps the corner open; an older server asks the PIN (then the password again).
async function switchKidAsParent(id) {
  const k = acct.kids.find(x => x.id === id);
  if (!k) return;
  try { await enterKid(id, '', { asParent: true }); sfx.tap(); route(); }
  catch (e) {
    if (e.code === 'bad_kidpw') {
      return kidPwBox(t('kidPwEnter', { name: esc(k.name) }), async password => {
        try { await enterKid(id, '', { password }); } catch (e2) { if (e2.code === 'bad_kidpw') return false; throw e2; }
        closeModal(); route(); return true;
      });
    }
    if (e.code !== 'bad_pin') { toast(errText(e)); return; }
    pinPad(`${esc(k.name)} · ${t('pinEnter')}`, async pin => {
      try { await enterKid(id, pin); closeModal(); route(); return true; }
      catch (e2) { if (e2.code === 'bad_pin') return false; closeModal(); toast(errText(e2)); return true; }
    });
  }
}
const adminH = () => ({ app, toast, route, go, errText, requireLogout, modal, closeModal, schoolH });

// ───────────────────────── A family's corner (THIET-KE-GOC-BA-ME.md) ─────────────────────────
// The pages about one child show the child loaded on this device: the one playing, else the one the parent looked at
// last (else the first). Old addresses move to the new pages.
const lastLooked = () => { let id = null; try { id = +localStorage.getItem('dkp.pview'); } catch { /* private mode */ } return acct.kids.some(k => k.id === id) ? id : acct.kids[0]?.id; };
let cornerTried = null;   // a child that could not be opened (offline): the corner shows the names instead of trying again
function familyCorner(arg, parts) {
  // the user guide opens by itself once per account (js/guide.js)
  if (!arg && guideWaits()) { location.replace('#/ba-me/huong-dan'); return; }
  const cur = acct.kidId ?? lastLooked();
  if (arg === 'cai-dat') { location.replace(cur != null ? `#/ba-me/be/${cur}/hoc` : '#/ba-me'); return; }
  if (arg === 'gia-dinh') { location.replace(parts[2] === 'lop' && cur != null ? `#/ba-me/be/${cur}` : '#/ba-me/tai-khoan'); return; }
  const want = arg === 'be' ? +parts[2] : cur;
  if (arg === 'be' && !acct.kids.some(k => k.id === want)) { location.replace('#/ba-me'); return; }
  if (['', undefined, 'tien-do', 'thi', 'on-them', 'noi', 'be'].includes(arg) && want != null && acct.kidId !== want && cornerTried !== want) {
    cornerTried = want;
    app.innerHTML = '<div class="ppage"><p class="pempty">…</p></div>';
    switchKidAsParent(want).finally(() => { if (acct.kidId === want) cornerTried = null; else route(); });
    return;
  }
  if (arg === 'be' && state.setup) return renderKidSettings(want, parts[3] || '');
  if (arg === 'be') { location.replace('#/ba-me'); return; }
  return renderParentPage(parentH(), arg, parts[2]);
}

// #/ba-me/be/<id>[/hoc|am-thanh|giao-dien]: the child's profile and settings in tabs, each saved at once
const KID_TABS = [['', 'kTabProfile'], ['hoc', 'kTabLearn'], ['am-thanh', 'kTabSound'], ['giao-dien', 'kTabLook']];
function renderKidSettings(id, tab, lockNow = null) {
  const kid = acct.kids.find(k => k.id === id);
  if (!kid) { go('#/ba-me'); return; }
  if (!KID_TABS.some(([k]) => k === tab)) tab = '';
  const base = `#/ba-me/be/${id}`;
  let lock = lockNow || kid.lock || (kid.hasPin ? 'pic' : 'none');
  const chips = acct.kids.length > 1 ? `<div class="kid-chips" role="tablist">${acct.kids.map(k => `<a class="kid-chip ${k.id === id ? 'on' : ''}" role="tab" aria-selected="${k.id === id}" href="#/ba-me/be/${k.id}${tab ? `/${tab}` : ''}">
    <span class="kc-av">${art.hero('mini', characterById(k.hero))}</span>${esc(k.name)}</a>`).join('')}</div>` : '';
  const profile = () => `${pGroup(t('kGProfile'), `<label class="pset col"><b>${t('kidName')}</b><input id="kname" maxlength="24" value="${esc(kid.name)}"></label>
      <label class="pset col"><b>${t('chooseAge')}</b><select id="kage">${AGES.map(a => `<option value="${a.id}" ${kid.age === a.id ? 'selected' : ''}>${a.label} ${t('years')}</option>`).join('')}</select></label>
      <label class="pset col"><b>${t('kidGrade')}</b><select id="kgrade">${Array.from({ length: UNI - PRE + 1 }, (_, i) => PRE + i).map(g => `<option value="${g}" ${(kid.grade ?? 2) === g ? 'selected' : ''}>${esc(tr(gradeName(g)))}</option>`).join('')}</select>
        <small class="pnote-s">${t('kidGradeNote')}</small></label>`)}
    <section class="pgroup"><h2>${t('chooseHero')}</h2><div class="plist pad kset-heroes">${heroCards(kid.hero)}</div></section>
    <section class="pgroup"><h2>${t('lockTitle')}</h2><div class="plist pad">
      <small class="pnote-s">${t('lockNote')}</small>
      <div class="chips" data-group="lock">${['none', 'pic', 'text'].map(l => `<button class="chip ${lock === l ? 'on' : ''}" data-val="${l}">${l === 'text' ? '🔑 ' : l === 'pic' ? '🍎 ' : ''}${t(l === 'none' ? 'lockNone' : l === 'pic' ? 'lockPic' : 'lockText')}</button>`).join('')}</div>
      ${lock === 'pic' ? `<div class="pw-line"><span class="pill">${kid.hasPin ? '🔒 ' + t('pinOn') : t('pinOff')}</span><button class="pbtn" data-act="setpin">${t('pinSet')}</button></div>` : ''}
      ${lock === 'text' ? `<form class="pw-line kset-pw"><input id="kpw" type="password" autocomplete="new-password" maxlength="64" aria-label="${esc(t('kidPwNew'))}"
        placeholder="${kid.lock === 'text' ? esc(t('kidPwKeep')) : esc(t('kidPwNew'))}"><button class="pbtn primary">${t('kSavePw')}</button></form>
        ${kid.lock === 'text' ? `<small class="pnote-s">🔑 ${t('kidPwSet')}</small>` : ''}` : ''}</div></section>
    <section class="pgroup" id="p-lop"><h2>${t('kClassHead')}</h2><div class="plist pad plinks"><p class="pempty">…</p></div></section>
    <section class="pgroup danger"><h2>${t('pCareful')}</h2><div class="plist pad">
      <small>${t('pResetNote', { name: esc(kid.name) })}</small>
      <button class="pbtn danger" data-act="reset">${t('pResetBtn', { name: esc(kid.name) })}</button>
      <small>${t('pDeleteKidNote', { name: esc(kid.name) })}</small>
      <button class="pbtn danger" data-act="delkid">${t('pDeleteKidBtn', { name: esc(kid.name) })}</button></div></section>`;
  app.innerHTML = `<div class="ppage kset">${pHead({ back: '#/ba-me', title: t('kSetTitle', { name: esc(kid.name) }) })}
    ${chips}
    <div class="ptabs" role="tablist">${KID_TABS.map(([k, l]) => `<a role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" href="${base}${k ? `/${k}` : ''}">${t(l)}</a>`).join('')}</div>
    ${tab ? kidTabHtml(tab) : profile()}</div>`;
  if (tab) return bindKidTab(parentH(), id);
  // the profile: each change goes to the server at once
  const put = async (fields, redraw = false) => {
    try { await editKid(id, fields); toast(t('kSaved')); if (redraw) route(); } catch (e) { toast(errText(e)); route(); }
  };
  $('#kname').onchange = e => { const name = e.target.value.trim(); if (!name) { e.target.value = kid.name; toast(t('err.bad_name')); return; } if (name !== kid.name) put({ name }, true); };
  $('#kage').onchange = e => put({ age: e.target.value });
  $('#kgrade').onchange = e => put({ grade: +e.target.value });
  bindHeroCards($('.kset-heroes'), h => { sfx.tap(); put({ hero: h }, true); });
  const pickPin = () => pinPad(t('pinChoose'), pin => { closeModal(); put({ pin }, true); return true; });
  $$('[data-group="lock"] button').forEach(b => b.onclick = () => {
    const l = b.dataset.val; sfx.tap();
    if (l === lock) return;
    if (l === 'none') return put({ pin: '' }, true);
    if (l === 'pic') return pickPin();
    lock = 'text'; $$('[data-group="lock"] button').forEach(x => x.classList.toggle('on', x === b));
    renderKidSettings(id, tab, lock);
  });
  const sp = $('[data-act="setpin"]'); if (sp) sp.onclick = pickPin;
  const pw = $('.kset-pw');
  if (pw) pw.onsubmit = e => {
    e.preventDefault();
    const password = $('#kpw').value;
    if (password.length < 6) { toast(t('err.bad_kidpw_len')); $('#kpw').focus(); return; }
    put({ password }, true);
  };
  $('[data-act="reset"]').onclick = async () => {
    if (!(await ask(t('resetConfirm', { name: kid.name })))) return;
    resetProgress();
    try { await resetKidOnServer(); toast(t('kSaved')); } catch (e) { toast(errText(e)); }
    route();
  };
  $('[data-act="delkid"]').onclick = async () => {
    if (!(await ask(t('deleteConfirm', { name: kid.name })))) return;
    try { await deleteKid(kid.id); sfx.trash(); go('#/ba-me'); } catch (e) { toast(errText(e)); }
  };
  kidLinksBox(parentH(), id);
}
const parentH = () => ({
  app, toast, route, go, requireLogout, starRow, zoneStars, mistakesHtml, errText, modal, closeModal,
  schoolH, switchKid: switchKidAsParent, kidHash: () => kidHash,
  // lessons of the kid's own grade (the card says that grade)
  lessonsDone: () => (gradeById(+(state.grade ?? 2))?.subjects || []).reduce((a, s) => a + s.topics.reduce((b, tp) => b + (tp.lessons || []).filter(l => state.stars[l.id]).length, 0), 0),
  install: (run = false) => { if (run && installEvt) { installEvt.prompt(); installEvt = null; route(); } return !!installEvt; },
});

// Helpers handed to the door 1 / home screens (js/school/screens.js)
// a grown-up step inside a kid page (answer keys, marking): the parent password first (none without an account)
const askParent = (fn, onCancel = () => {}) => (!acct.user || isParent() ? fn() : parentGate(fn, onCancel));
const schoolH = () => ({
  app, topbar, toast, modal, closeModal, starRow, route, homeExtras, seedFor, newPuzzle, askParent,
  parentOk: () => !acct.user || isParent(),
  curTerm, zoneOpen, passed, heroCards: () => heroCards(),
  bindHeroes: root => bindHeroCards(root, h => { state.hero = h; save(); route(); speak(tr(characterById(state.hero).name) + '!'); }),
  bindHomeExtras: () => {},
  resetSeed: id => { genSeeds[id] = 0; },
  setCleanup: fn => { cleanup = fn; },
  gameHelpers,
});

// ───────────────────────── Character picker ─────────────────────────
function heroCards(selected = state.hero) {
  const stars = totalStars();
  return `<div class="hero-cards">${CHARACTERS.map(c => {
    const locked = stars < (c.unlockStars || 0) && !state.unlockAll;
    return `<button class="hero-card ${selected === c.id ? 'on' : ''} ${locked ? 'locked' : ''}" data-hero="${c.id}" aria-pressed="${selected === c.id}" ${locked ? 'aria-disabled="true"' : ''}>
      ${art.hero('idle', c)}
      <b>${tr(c.name)}</b>
      <small>${locked ? '🔒 ' + t('needStars', { n: c.unlockStars }) : fill(tr(c.about), c)}</small>
    </button>`;
  }).join('')}</div>`;
}

function bindHeroCards(root, onPick) {
  $$('.hero-card[data-hero]', root).forEach(b => b.onclick = () => {
    if (b.classList.contains('locked')) { sfx.oops(); return; }
    sfx.collect();
    onPick(b.dataset.hero);
  });
}

function heroPicker() {
  sfx.tap();
  const w = modal(`<h2>${t('chooseHero')}</h2>${heroCards()}<p class="muted small">${t('heroNote')}</p>
    <div class="row"><button class="btn primary" data-m="close">${t('close')}</button></div>`, { cls: 'hero-modal' });
  bindHeroCards(w, h => { state.hero = h; save(); closeModal(); route(); speak(tr(characterById(state.hero).name) + '!'); });
  $('[data-m="close"]', w).onclick = closeModal;
}

// ───────────────────────── Danh sách màn của một vùng ─────────────────────────
function renderZone(z) {
  const zone = zoneById(z);
  if (!zoneOpen(z)) { location.hash = '#/lap-trinh'; return; }
  const list = levelsOfZone(z);
  app.innerHTML = `${topbar({ back: `#/dao/${isleOf(zone)}`, title: `${t('zone')} ${z}<span class="t-name"> · ${tr(zone.name)}</span>` })}
  <main class="zone-page theme-${zone.theme}">
    <section class="zone-intro card">
      <div class="intro-bip">${art.hero('idle')}</div>
      <div><p class="skill-tag">${tr(zone.skill)}</p><p>${tr(zone.intro)}</p></div>
      <button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>
    </section>
    ${zone.tree ? growTree(list) : ''}${zone.bridge ? growBridge(list) : ''}
    <section class="level-grid">
      ${list.map((l, i) => {
        const open = levelOpen(l);
        const skipped = !state.stars[l.id] && state.skipped?.[l.id];
        return `<a class="level-card ${open ? '' : 'locked'} ${state.stars[l.id] ? 'done' : ''} ${skipped ? 'skipped' : ''}" href="${open ? `#/man/${l.id}` : `#/vung/${z}`}">
          <span class="lv-num">${open ? i + 1 : '🔒'}</span>
          <span class="lv-title">${levelIcon(l) ? `<span class="kind" aria-hidden="true">${levelIcon(l)}</span>` : ''}${tr(l.title)}</span>
          ${skipped ? `<span class="skip-tag">⏩ ${t('skipped')}</span>` : starRow(state.stars[l.id] || 0)}
        </a>`;
      }).join('')}
    </section>
    ${z === 6 ? `<section class="my-levels card">
      <h2>🛠️ ${t('myLevels')}</h2>
      ${myLevels().length ? `<div class="my-list">${myLevels().map((c, i) => `<div class="my-item">
        <a class="my-thumb" href="#/tu-lam/${c.id}" style="--w:${c.grid[0].length}">${c.grid.join('').split('').map(ch => `<i class="m-${ch === '#' ? 'rock' : ch === '~' ? 'water' : ch === '.' ? 'e' : ch}"></i>`).join('')}</a>
        <div class="my-meta"><b>${t('myLevelN', { n: i + 1 })}</b>${c.from ? `<small>🏔️ ${t('forParents')}</small>` : ''}
          <div class="row"><a class="btn small primary" href="#/tu-lam/${c.id}">▶ ${t('play')}</a><button class="btn small ghost" data-del="${c.id}" aria-label="${t('deleteLevel')}">🗑</button></div></div>
      </div>`).join('')}</div>` : `<p class="muted">${t('noMyLevels')}</p>`}
    </section>` : ''}
  </main>`;
  $$('[data-del]').forEach(b => b.onclick = async () => { if ((await ask(t('deleteLevelQ')))) { deleteCustom(+b.dataset.del); route(); } });
  $('[data-act="say"]').onclick = () => { if (!speak(tr(zone.intro), { force: true })) toast(t('noVoice')); };
  $$('.level-card.locked').forEach(a => a.onclick = e => { e.preventDefault(); sfx.oops(); });
}

// Variable Valley: a tree that grows with each level won (the zone's own number box 🌱).
function growTree(list) {
  const n = list.filter(l => state.stars[l.id]).length, all = list.length;
  const k = n / all;
  const trunk = 18 + 62 * k, crown = n ? 14 + 40 * k : 0;
  const top = 150 - trunk;
  const leaves = n ? [[0, 0, 1], [-0.7, 0.35, 0.75], [0.7, 0.35, 0.75], [-0.4, -0.45, 0.7], [0.4, -0.45, 0.7]].slice(0, 1 + Math.min(4, Math.floor(n / 3)))
    .map(([dx, dy, r]) => `<circle cx="${100 + dx * crown}" cy="${top + dy * crown}" r="${crown * r}" fill="#3f9b4a"/>`).join('') : '';
  const fruits = n >= all ? [[-0.5, 0.1], [0.45, 0.2], [0, -0.4], [-0.15, 0.45], [0.6, -0.3], [-0.65, -0.25]]
    .map(([dx, dy]) => `<circle class="fruit" cx="${100 + dx * crown}" cy="${top + dy * crown}" r="6" fill="#e8483b"/>`).join('') : '';
  const sprout = n ? '' : `<path d="M100 150 q-2 -14 -14 -20 M100 150 q2 -16 14 -22" stroke="#4caf50" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<section class="tree-card card">
    <svg viewBox="0 0 200 165" class="grow-tree" aria-hidden="true">
      <ellipse cx="100" cy="152" rx="60" ry="9" fill="#8d6e4a" opacity=".35"/>
      ${n ? `<rect x="${100 - 4 - 6 * k}" y="${top}" width="${8 + 12 * k}" height="${trunk}" rx="4" fill="#8a5a33"/>` : ''}
      ${leaves}${fruits}${sprout}
    </svg>
    <div><p class="tree-box">🌱 = <b>${n}</b> / ${all}</p><p class="muted small">${t(n >= all ? 'treeDone' : 'treeGrow')}</p></div>
  </section>`;
}

// Coordinate Bridge: every level won (or skipped) lays one more plank across the river.
function growBridge(list) {
  const n = list.filter(l => state.stars[l.id]).length, all = list.length;
  const span = 160, x0 = 20, w = span / all;
  const planks = Array.from({ length: n }, (_, i) => `<rect x="${x0 + i * w + 0.6}" y="58" width="${w - 1.2}" height="14" rx="2" fill="${i % 2 ? '#a16207' : '#b45309'}"/>`).join('');
  return `<section class="tree-card card">
    <svg viewBox="0 0 200 110" class="grow-tree grow-bridge" aria-hidden="true">
      <rect x="0" y="70" width="200" height="40" fill="#60a5fa"/>
      <path d="M0 84 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#bfdbfe" stroke-width="2" fill="none"/>
      <rect x="0" y="54" width="${x0}" height="56" fill="#65a30d"/><rect x="${x0 + span}" y="54" width="${200 - x0 - span}" height="56" fill="#65a30d"/>
      <line x1="${x0}" y1="56" x2="${x0 + span}" y2="56" stroke="#78350f" stroke-width="1.5" stroke-dasharray="3 3" opacity=".5"/>
      ${planks}
      ${n >= all ? '<text x="100" y="40" text-anchor="middle" font-size="26">🎉</text>' : ''}
    </svg>
    <div><p class="tree-box">🌉 = <b>${n}</b> / ${all}</p><p class="muted small">${t(n >= all ? 'bridgeDone' : 'bridgeGrow')}</p></div>
  </section>`;
}

// ───────────────────────── Màn chơi ─────────────────────────
const SPEED = { slow: 700, normal: 430, fast: 220 };
const levelIcon = l => (l.pen ? '✏️' : l.paint ? '🎨' : l.blocks?.includes('jump') ? '🦘' : l.turtle && l.zone === 9 ? '🎒' : l.events ? '⚡' : l.turtle && l.blocks?.includes('until') ? '🧭' : l.turtle ? '↻' : l.gen?.bug || l.bugged ? '🐞' : l.kind === 'predict' ? '🔮' : KIND_ICON[l.gen?.kind] || (l.ifs ? '🚦' : l.fnLevel ? '⭐' : ''));
// Coding-level kinds (gen.js); the mini-games bring their own icon (js/games/*.js).
const KIND_ICON = { spell: '🔤', hundred: '🔢', predict: '🔮', findbug: '🐞', shop: '💰', pick: '🧺', times: '✖️', ...GAME_ICONS };

// ── Levels the kid designed (zone 6 builder). state.custom = [{ id, grid, from, stars, at, deleted? }] ──
const myLevels = () => (state.custom || []).filter(c => !c.deleted);
function customDef(id) {
  const c = myLevels().find(x => String(x.id) === String(id));
  if (!c) return null;
  const n = myLevels().indexOf(c) + 1;
  return { id: `c-${c.id}`, cid: c.id, zone: 6, custom: true, from: c.from, title: [`Màn tự làm số ${n}`, `My level ${n}`],
    loops: true, blocks: ['up', 'right', 'down', 'left', 'loop'], grid: c.grid,
    say: ['Màn này do bé tự thiết kế! Viết chương trình để nhặt hết các món nhé.', 'You designed this level! Write a program to collect everything.'],
    hints: [['Dùng khối Lặp khi có đoạn đường thẳng dài.', 'Use Repeat for long straight runs.'], ['Đi tới món gần nhất trước.', 'Go to the nearest item first.']] };
}
function saveCustom({ grid, from, stars }) {
  const id = Date.now();
  state.custom = [...(state.custom || []), { id, grid, from, stars, at: id }].slice(-30);
  save();
  return id;
}
function deleteCustom(id) {
  state.custom = (state.custom || []).map(c => (c.id === id ? { id, deleted: true, at: Date.now() } : c));
  save();
}

// Generated levels keep their puzzle until it is solved or the child asks for a new one.
const genSeeds = {}, lastSeeds = {};
function seedFor(id, fresh = false) {
  if (fresh || !genSeeds[id]) genSeeds[id] = lastSeeds[id] = nextSeed(lastSeeds[id]);
  return genSeeds[id];
}
function newPuzzle(id) { seedFor(id, true); sfx.tap(); route(); }

// Block face: arrow, or number step with a small arrow under it on the hundred board.
const label = (lv, d) => (d === 'fwdn' ? `<span class="ti">⬆🎒</span><span class="tw">${tr(VARS.fwdn.name)}</span>` : TURNS[d] || PENS[d] ? `<span class="ti">${(TURNS[d] || PENS[d]).icon}</span><span class="tw">${tr((TURNS[d] || PENS[d]).name)}</span>`
  : lv.labels ? `${lv.labels[d]}<small class="arr">${DIRS[d].icon}</small>` : DIRS[d].icon);
const blockName = d => (d === 'jump' ? t('jumpTo') : VARS[d] ? tr(VARS[d].name) : TURNS[d] ? tr(TURNS[d].name) : PENS[d] ? tr(PENS[d].name) : DIRS[d].name);
// Number box blocks: "🎒 = 3", "🎒 + 1". The number is a button that opens a picker (in the editor).
const varFace = (b, btn = '') => `<span class="bag-ico">🎒</span><b class="var-op">${b.t === 'set' ? '=' : '+'}</b>${btn || `<span class="count-btn">${b.v}</span>`}`;
// Jump block (zone 10): "🦘 C4". The square name is a button that opens a picker (in the editor).
const COLS = 'ABCDEFGH';
const sqName = (lv, x, y) => (x == null ? '?' : `${COLS[x]}${lv.grid.length - y}`);
const jumpFace = (lv, b, btn = '') => `<span class="jump-ico">🦘</span>${btn || `<span class="count-btn">${sqName(lv, b.x, b.y)}</span>`}`;
const usesBag = (lv, map, palette) => palette.some(b => VARS[b]) || map.doors.length > 0 || map.bagpicks.length > 0;
// "If" face: pad colour, or a sensor with its words (Big Bud Isle)
// Event rule (zone 12): "Khi 🧱 chạm tường"
const onFace = c => `<span class="pad-chip">${EVENTS[c].icon}</span><small class="sense">${tr(EVENTS[c].name)}</small>`;
const ifFace = c => (PADS[c].sensor ? `<span class="pad-chip">${PADS[c].icon}</span><small class="sense">${tr(PADS[c].name)}</small>` : `<span class="pad-chip">${PADS[c].icon}</span>`);
// Hundred board palette reads as tens first, then ones.
const paletteOrder = (lv, blocks) => (lv.labels ? ['down', 'up', 'right', 'left', ...blocks.filter(b => !DIRS[b])] : blocks);
const numAt = (lv, x, y) => lv.first + y * 10 + x;

// Board picture shared by every kind of level.
function boardHtml(lv, zone, map) {
  const numbers = lv.first != null;
  const isLetter = c => c >= 'a' && c <= 'z';
  const isDigit = c => c >= '1' && c <= '9';
  const cls = c => (c === '.' || c === 'S' || isLetter(c) || isDigit(c) ? 'g' : c === 'B' ? 'b' : c === 'R' || c === 'U' ? `g c-pad c-${c}` : c);
  const inner = (c, x, y) => (numbers ? `<span class="num">${numAt(lv, x, y)}</span>` : c === 'B' || isLetter(c) || isDigit(c) || c === 'R' || c === 'U' ? '' : art.tileArt(c, zone.theme));
  const tokenHtml = (p, extra = '') => {
    const tk = lv.tokens[p.d];
    const face = tk.coin ? `<span class="coin-face"><b>${tk.coin}</b><small>${t('thousandShort')}</small></span>`
      : tk.door ? `<span class="door-face"><span class="emo">🚪</span><b>${tk.door}</b></span>`
        : tk.bag ? `<span class="emo">${tk.emoji}</span><small class="bag-plus">+${tk.bag}</small>` : `<span class="emo">${tk.emoji}</span>`;
    return `<div class="pickup token ${tk.coin ? 'coin' : tk.door ? 'door' : 'thing'} ${extra}" data-k="${key(p.x, p.y)}" style="--x:${p.x};--y:${p.y}">${face}</div>`;
  };
  // Coordinate Bridge: column letters along the top row, row numbers (1 at the bottom) down the left column
  const axes = lv.coords ? [...Array.from({ length: map.w }, (_, x) => `<span class="axl col" style="--x:${x};--y:0">${COLS[x]}</span>`),
    ...Array.from({ length: map.h }, (_, y) => `<span class="axl row" style="--x:0;--y:${y}">${map.h - y}</span>`)].join('') : '';
  return `<div class="board hero-${art.current().id} ${lv.coords ? 'coords' : ''} ${lv.paint ? 'paint' : ''} ${lv.pen ? 'pen' : ''} ${numbers ? 'numbers' : ''} ${lv.kind === 'predict' ? 'pickable' : ''}"
      style="--w:${map.w};--h:${map.h};--g1:${art.ground(zone.theme)[0]};--g2:${art.ground(zone.theme)[1]}">
    ${lv.grid.map((row, y) => [...row].map((c, x) => `<div class="cell c-${cls(c)}" data-k="${key(x, y)}">${inner(c, x, y)}</div>`).join('')).join('')}
    ${map.batteries.map(b => `<div class="pickup" data-k="${key(b.x, b.y)}" style="--x:${b.x};--y:${b.y}">${art.item()}${numbers ? `<span class="num">${numAt(lv, b.x, b.y)}</span>` : ''}</div>`).join('')}
    ${map.letters.map(l => `<div class="pickup letter" data-k="${key(l.x, l.y)}" style="--x:${l.x};--y:${l.y}"><span>${l.ch.toUpperCase()}</span></div>`).join('')}
    ${[...map.coins, ...map.picks, ...map.bads, ...map.doors, ...map.bagpicks].map(p => tokenHtml(p)).join('')}
    ${axes}
    <div class="robot ${lv.turtle && (lv.face || 'right') === 'left' ? 'face-left' : ''}" style="--x:${map.start.x};--y:${map.start.y}" ${lv.turtle ? `data-face="${lv.face || 'right'}"` : ''}>${art.hero()}${lv.turtle ? '<span class="face-arrow" aria-hidden="true">➜</span>' : ''}${numbers ? `<span class="bubble-num">${numAt(lv, map.start.x, map.start.y)}</span>` : ''}</div>
  </div>`;
}

// Read-only program (predict and find-the-bug levels). `tap` makes every block a button.
function progView(lv, prog, prefix = '', tap = false) {
  const tag = tap ? 'button' : 'span';
  return prog.map((b, i) => {
    const path = `${prefix}${i}`;
    if (b.t === 'loop') {
      return `<div class="loop" data-path="${path}"><div class="loop-head"><span>🔁 ${t('repeat')}</span><${tag} class="count-btn" ${tap ? `data-pick="${path}"` : ''}>${b.n}</${tag}><span>${t('times')}</span><span class="round"></span></div>
        <div class="loop-body">${progView(lv, b.body, `${path}.`, tap)}</div></div>`;
    }
    if (b.t === 'until') {
      return `<div class="loop until" data-path="${path}"><div class="loop-head"><span>🔁 ${t('untilGoal')}</span><span class="round"></span></div>
        <div class="loop-body">${progView(lv, b.body, `${path}.`, tap)}</div></div>`;
    }
    if (b.t === 'if') {
      return `<div class="ifb pad-${b.c}" data-path="${path}"><div class="if-head"><span>${t('ifWord')}</span>${ifFace(b.c)}<span>${t('thenWord')}</span></div>
        <div class="if-body">${progView(lv, b.body, `${path}.`, tap)}</div></div>`;
    }
    if (b.t === 'on') {
      return `<div class="ifb on-blk ev-${b.c}" data-path="${path}"><div class="if-head on-head"><span>⚡ ${t('whenWord')}</span>${onFace(b.c)}<span>${t('doWord')}</span></div>
        <div class="if-body">${progView(lv, b.body, `${path}.`, tap)}</div></div>`;
    }
    if (b.t === 'call') return `<${tag} class="blk call" data-path="${path}" ${tap ? `data-pick="${path}"` : ''}>⭐</${tag}>`;
    if (b.t === 'set' || b.t === 'add') return `<${tag} class="blk var-blk" data-path="${path}" ${tap ? `data-pick="${path}"` : ''}>${varFace(b)}</${tag}>`;
    if (b.t === 'jump') return `<${tag} class="blk jump-blk" data-path="${path}" ${tap ? `data-pick="${path}"` : ''}>${jumpFace(lv, b)}</${tag}>`;
    return `<${tag} class="blk dir-${b.t}" data-path="${path}" ${tap ? `data-pick="${path}"` : ''}>${label(lv, b.t)}</${tag}>`;
  }).join('');
}

// Win dialog shared by every kind of level.
function winDialog(def, stars, blocks, html, sayText, onAgain) {
  if (def.custom) { // a level the kid made: solving a challenge level earns the zone level it came from
    const c = myLevels().find(x => x.id === def.cid);
    if (c?.from && levelById(c.from)) recordWin(c.from, Math.min(stars, c.stars || 3), 0);
    sfx.win(); speak([t('winTitle'), ...[].concat(sayText)]);
    setTimeout(() => {
      modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('winTitle')}</h2>
        <div class="big-stars">${starRow(stars)}</div>${html}
        ${c?.from ? `<p class="zone-done">🏔️ ${t('challengeReady')}</p>` : ''}
        <div class="row"><button class="btn" data-m="again">↺ ${t('again')}</button><a class="btn primary" href="#/vung/6">${t('toZone')}</a></div></div>`, { cls: 'win-modal' });
      $('[data-m="again"]').onclick = () => { closeModal(); onAgain(); };
    }, 500);
    return;
  }
  const list = levelsOfZone(def.zone);
  const firstZoneClear = !zoneDone(def.zone);
  recordWin(def.id, stars, blocks);
  if (def.gen) genSeeds[def.id] = 0; // next visit gets a new puzzle
  const zoneJustDone = firstZoneClear && zoneDone(def.zone);
  sfx.win();
  const i = list.indexOf(def);
  const next = nextOf(def);
  speak([t('winTitle'), ...[].concat(sayText)]);
  setTimeout(() => {
    modal(`<div class="win">
      <div class="win-bip">${art.hero('happy')}</div>
      <h2>${t('winTitle')}</h2>
      <div class="big-stars">${starRow(stars)}</div>
      ${html}
      ${zoneJustDone ? `<p class="zone-done">🎉 ${t('zoneDone')}</p>` : ''}
      <div class="row">
        ${def.gen ? `<button class="btn" data-m="new">🔄 ${t('newPuzzle')}</button>` : stars < 3 ? `<button class="btn" data-m="again">↺ ${t('again')}</button>` : ''}
        ${next && levelOpen(next) ? `<a class="btn primary" href="#/man/${next.id}">${t('next')} →</a>` : `<a class="btn primary" href="#/lap-trinh">${t('toMap')}</a>`}
      </div>
    </div>`, { cls: 'win-modal' });
    const again = $('[data-m="again"]'); if (again) again.onclick = () => { closeModal(); onAgain(); };
    const nw = $('[data-m="new"]'); if (nw) nw.onclick = () => newPuzzle(def.id);
  }, 500);
}

function nextOf(def) {
  const list = levelsOfZone(def.zone);
  return list[list.indexOf(def) + 1] || (zonePassed(def.zone) ? levelsOfZone(def.zone + 1)[0] : null);
}

// "Skip this level" on coding levels: for kids who would rather not code right now. The level stays open with no stars.
const skipBtn = def => (def.custom ? '' : `<button class="btn icon skip-btn" data-act="skip" aria-label="${t('skip')}" title="${t('skip')}">⏩</button>`);
function bindSkip(def) {
  const b = $('[data-act="skip"]');
  if (!b) return;
  b.onclick = () => {
    modal(`<div class="skip-ask"><h2>⏩ ${t('skipQ')}</h2><p>${t('skipNote')}</p>
      <div class="row"><button class="btn" data-m="stay">${t('skipStay')}</button><button class="btn primary" data-m="go">⏩ ${t('skip')}</button></div></div>`);
    $('[data-m="stay"]').onclick = () => closeModal();
    $('[data-m="go"]').onclick = () => {
      if (!state.stars[def.id]) skipLevel(def.id);
      closeModal();
      const next = nextOf(def);
      go(next && levelOpen(next) ? `#/man/${next.id}` : `#/vung/${def.zone}`);
    };
  };
}

// Biggest Repeat count in a level's model solution (some long levels need more than 9).
function maxLoop(blocks) {
  let m = 0;
  for (const b of blocks || []) if (b && typeof b === 'object') m = Math.max(m, b.t === 'loop' ? b.n : 0, maxLoop(b.body), maxLoop(b.then));
  return m;
}

// Loop count picker (2-9, or 2-15 when the level needs a long Repeat), so a count can go down as well as up.
function countPicker(current, onPick, top = 9) {
  const nums = Array.from({ length: top - 1 }, (_, i) => i + 2);
  const w = modal(`<h2>🔁 ${t('chooseCount')}</h2>
    <div class="count-pick">${nums.map(n => `<button class="btn ${n === current ? 'primary' : ''}" data-n="${n}">${n}</button>`).join('')}</div>`, { cls: 'count-modal' });
  $$('[data-n]', w).forEach(b => b.onclick = () => { closeModal(); onPick(+b.dataset.n); });
}

// Number picker for the box blocks: "🎒 =" takes 0-9, "🎒 +" takes 1-5.
function valPicker(b, onPick) {
  const nums = b.t === 'set' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5];
  const w = modal(`<h2>🎒 ${t(b.t === 'set' ? 'chooseSet' : 'chooseAdd')}</h2>
    <div class="count-pick">${nums.map(n => `<button class="btn ${n === b.v ? 'primary' : ''}" data-n="${n}">${b.t === 'add' ? '+' : ''}${n}</button>`).join('')}</div>`, { cls: 'count-modal' });
  $$('[data-n]', w).forEach(x => x.onclick = () => { closeModal(); onPick(+x.dataset.n); });
}

// Square picker for the jump block: a small copy of the lettered board.
function sqPicker(lv, b, onPick) {
  const h = lv.grid.length, w = Math.max(...lv.grid.map(r => r.length));
  let cells = '<span></span>' + Array.from({ length: w }, (_, x) => `<span class="sq-ax">${COLS[x]}</span>`).join('');
  for (let y = 0; y < h; y++) {
    cells += `<span class="sq-ax">${h - y}</span>`;
    for (let x = 0; x < w; x++) {
      const c = lv.grid[y][x] || '.';
      const blocked = c === '#' || c === '~' || c === 'T';
      cells += `<button class="btn sq-btn ${b.x === x && b.y === y ? 'primary' : ''} ${blocked ? 'blocked' : ''}" data-x="${x}" data-y="${y}">${COLS[x]}${h - y}</button>`;
    }
  }
  const wv = modal(`<h2>🦘 ${t('chooseSq')}</h2><div class="sq-pick" style="--w:${w}">${cells}</div>`, { cls: 'count-modal sq-modal' });
  $$('[data-x]', wv).forEach(x => x.onclick = () => { closeModal(); onPick(+x.dataset.x, +x.dataset.y); });
}

// Which blocks may go inside which: root takes all; Repeat takes arrows, If and ⭐; If takes arrows and ⭐.
// The ⭐ block's own body never contains ⭐.
// "Repeat until the goal" (Big Bud Isle) only sits in the main program and holds anything but itself.
function canHold(parentKind, childKind, inFn) {
  if (inFn && childKind === 'call') return false;
  if (childKind === 'until') return parentKind === 'root';
  if (childKind === 'on') return parentKind === 'root' && !inFn; // event rules sit beside the main program
  if (parentKind === 'on') return childKind !== 'if';
  if (parentKind === 'root') return true;
  if (parentKind === 'until') return true;
  if (parentKind === 'loop') return true; // a Repeat inside a Repeat is fine, at most 2 deep (loopsFit)
  if (parentKind === 'if') return childKind !== 'loop' && childKind !== 'if';
  return false;
}
// Repeats may nest 2 deep (zone 7 'Lặp trong lặp', zone 11 drawings), not deeper
const LOOP_DEPTH = 2;
const loopNest = b => (b?.body ? (b.t === 'loop' ? 1 : 0) + Math.max(0, ...b.body.map(loopNest)) : 0);
const kindOf = cmd => (cmd === 'loop' || cmd === 'until' ? cmd : cmd.startsWith('if') ? 'if' : cmd.startsWith('on') ? 'on' : cmd === 'call' ? 'call' : 'dir');
const kindOfNode = b => (b.t === 'loop' || b.t === 'until' || b.t === 'if' || b.t === 'on' || b.t === 'call' ? b.t : 'dir');
const newBlock = cmd => (cmd === 'jump' ? { t: 'jump', x: null, y: null } : cmd === 'set' || cmd === 'add' ? { t: cmd, v: 1 } : cmd === 'loop' ? { t: 'loop', n: 2, body: [] } : cmd === 'until' ? { t: 'until', body: [] } : cmd.startsWith('if') ? { t: 'if', c: cmd.slice(2), body: [] } : cmd.startsWith('on') ? { t: 'on', c: cmd.slice(2), body: [] } : { t: cmd });

// Shared helpers handed to the mini-game screens (js/games/*.js)
const gameHelpers = () => ({
  app, topbar, t, tr, sfx, speak, speakEn, speakVi, later, hasVoice, toast, modal, closeModal, logResult, bump, newPuzzle, zoneById, levelsOfZone,
  shuffle: arr => { const b = [...arr]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
  speedMs: () => SPEED[state.speed] + 150,
  win: (def, stars, n, html, sayText) => winDialog(def, stars, n, html, sayText, () => {}),
  itemArt: () => art.item(), saveCustom,
});

function renderLevel(def) {
  if (!def.custom && !levelOpen(def)) { location.hash = `#/vung/${def.zone}`; return; }
  const lv = materialize(def, seedFor(def.id), { unit: state.enUnit });
  warmSpeech(levelTexts(lv, { ui: state.lang, fill }));   // the server makes this level's voice while the kid starts
  if (lv.kind === 'predict') return renderPredict(def, lv);
  if (lv.kind === 'findbug') return renderFindBug(def, lv);
  if (MINI_KINDS.has(lv.kind)) { cleanup = renderGame(def, lv, gameHelpers()); return; }
  const zone = zoneById(lv.zone);
  const map = parseGrid(lv.grid, lv.tokens);
  const list = levelsOfZone(lv.zone);
  const num = list.indexOf(def) + 1;
  const max = lv.maxBlocks || 30;
  const palette = lv.blocks || zone.blocks;
  const hasFn = palette.includes('call');
  const fixing = !!lv.bugged;
  const g = { program: fixing ? structuredClone(lv.bugged) : [], fn: lv.buggedFn ? structuredClone(lv.buggedFn) : [], pane: 'main', target: null, running: false, timer: null, steps: null, stepIdx: 0, hint: 0 };
  const top = (() => {
    if (lv.word) return `<div class="wordbar card"><span class="w-emoji">${lv.wordInfo.emoji}</span><span class="slots">${[...lv.word].map(c => `<i>${c.toUpperCase()}</i>`).join('')}</span>
        <button class="btn icon" data-act="sayword" aria-label="${t('listen')}">🔊</button></div>`;
    if (lv.pickWord) return `<div class="wordbar card pickbar"><span class="pick-word">${lv.pickWord.toUpperCase()}</span><span class="pick-count"></span>
        <button class="btn icon" data-act="sayword" aria-label="${t('listen')}">🔊</button></div>`;
    if (usesBag(lv, map, palette)) return `<div class="wordbar card bagbar"><span class="bag-ico big">🎒</span><span class="bag-label">${t('bagIs')}</span><b class="bag-val">${lv.bag || 0}</b></div>`;
    if (lv.price) return `<div class="wordbar card moneybar"><span class="w-emoji">${lv.buy.emoji}</span><span class="money-text"></span><span class="money-meter"><i></i></span></div>`;
    return '';
  })();

  app.innerHTML = `${topbar({ back: `#/vung/${lv.zone}`, title: `${def.custom ? '🛠️' : `${lv.zone}-${num}`}<span class="t-name"> · ${tr(lv.title)}</span>`,
    extra: `${def.gen ? `<button class="btn icon" data-act="new" aria-label="${t('newPuzzle')}" title="${t('newPuzzle')}">🔄</button>` : ''}<button class="btn icon" data-act="hint" aria-label="${t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>${skipBtn(def)}` })}
  <main class="level-page theme-${zone.theme}">
    <section class="stage">
      <p class="say card">${lv.sayFix ? `🐞 ${tr(lv.sayFix)} ` : ''}${tr(lv.say)}</p>
      ${top}
      <div class="board-wrap">
        ${boardHtml(lv, zone, map)}
      </div>
      <p class="feedback" aria-live="polite"></p>
    </section>
    <section class="editor ${hasFn ? 'has-fn' : ''}">
      <div class="pane pane-main" data-pane="main">
        <div class="prog-head"><h2>${hasFn ? t('mainProgram') : fixing ? `🐞 ${t('program')}` : t('program')}</h2><span class="pill count"></span></div>
        <div class="program" data-cont="" tabindex="-1"></div>
      </div>
      ${hasFn ? `<div class="pane pane-fn" data-pane="fn">
        <div class="prog-head"><h2>${t('myBlock')}</h2></div>
        <div class="program fn-prog" data-cont="f" tabindex="-1"></div>
      </div>` : ''}
      <div class="dock">
      <div class="palette">
        ${paletteOrder(lv, palette).map(b => b === 'loop'
          ? `<button class="blk pal loop-pal" data-cmd="loop">🔁 ${t('repeat')}</button>`
          : b === 'until' ? `<button class="blk pal loop-pal until-pal" data-cmd="until">🔁 ${t('untilGoal')}</button>`
          : b === 'set' || b === 'add' ? `<button class="blk pal var-blk" data-cmd="${b}" aria-label="${blockName(b)}">${varFace({ t: b, v: '?' })}</button>`
          : b === 'jump' ? `<button class="blk pal jump-blk" data-cmd="jump" aria-label="${blockName(b)}"><span class="ti">🦘</span><small class="tw">${t('jumpTo')}</small></button>`
          : b.startsWith('if') ? `<button class="blk pal if-pal pad-${b.slice(2)}" data-cmd="${b}">${t('ifWord')} ${ifFace(b.slice(2))}</button>`
          : b.startsWith('on') ? `<button class="blk pal if-pal on-pal ev-${b.slice(2)}" data-cmd="${b}">⚡ ${t('whenWord')} ${onFace(b.slice(2))}</button>`
            : b === 'call' ? `<button class="blk pal call" data-cmd="call" aria-label="${t('myBlock')}">⭐</button>`
              : `<button class="blk pal dir-${b}" data-cmd="${b}" aria-label="${blockName(b)}">${label(lv, b)}</button>`).join('')}
      </div>
      <div class="controls">
        <button class="btn primary big" data-act="run">▶ ${t('run')}</button>
        <button class="btn" data-act="step">⏭ ${t('step')}</button>
        <button class="btn" data-act="speed">${speedLabel()}</button>
        <button class="btn ghost" data-act="clear">${fixing ? t('resetStart') : `🗑 ${t('clear')}`}</button>
      </div>
      </div>
      <p class="muted small">${hasFn ? t('fnHelp') : t('tapToRemove')}</p>
    </section>
  </main>`;

  const board = $('.board'), robot = $('.robot'), progEl = $('.program[data-cont=""]'), fnEl = $('.fn-prog'), fb = $('.feedback');
  const editor = $('.editor');
  const runBtn = $('[data-act="run"]');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open'); // phones: tap to read the whole sentence

  function speedLabel() { return { slow: '🐢', normal: '🚶', fast: '🐇' }[state.speed] + ' ' + t('speed' + state.speed[0].toUpperCase() + state.speed.slice(1)); }
  const total = () => countBlocks(g.program) + countBlocks(g.fn);

  // ── Program tree helpers. Paths: "2", "2.0" in the main program; "f.1", "f.1.0" in the ⭐ block ──
  function nodeAt(path) {
    const parts = String(path).split('.');
    let arr = g.program;
    if (parts[0] === 'f') { arr = g.fn; parts.shift(); }
    let node = null;
    for (const p of parts) { node = arr[+p]; arr = node.body; }
    return node;
  }
  const rootOf = pane => (pane === 'fn' ? g.fn : g.program);
  const contArr = contPath => (contPath === '' ? g.program : contPath === 'f' ? g.fn : nodeAt(contPath).body);
  const contKind = contPath => (contPath === '' || contPath === 'f' ? 'root' : nodeAt(contPath).t);
  const inFnPath = p => String(p) === 'f' || String(p).startsWith('f.');
  // how many Repeats a container path is inside (itself included), and whether a block with `nest` Repeats still fits
  const loopsAbove = contPath => {
    const parts = String(contPath).replace(/^f\.?/, '').split('.').filter(x => x !== '');
    let n = 0;
    for (let k = 1; k <= parts.length; k++) if (nodeAt((inFnPath(contPath) ? 'f.' : '') + parts.slice(0, k).join('.')).t === 'loop') n++;
    return n;
  };
  const loopsFit = (contPath, nest) => !nest || loopsAbove(contPath) + nest <= LOOP_DEPTH;
  // Where a node lives: { arr, i, parent (node or null), pane }
  function locate(node) {
    for (const pane of ['main', 'fn']) {
      const stack = [[rootOf(pane), null]];
      while (stack.length) {
        const [arr, parent] = stack.pop();
        const i = arr.indexOf(node);
        if (i >= 0) return { arr, i, parent, pane };
        for (const b of arr) if (b.body) stack.push([b.body, b]);
      }
    }
    return null;
  }
  const contains = (outer, inner) => outer === inner || (outer.body || []).some(b => contains(b, inner));

  // ── Drawing ──
  function blockHtml(b, path) {
    if (b.t === 'loop' || b.t === 'if' || b.t === 'until' || b.t === 'on') {
      const isT = g.target === b;
      const head = b.t === 'until'
        ? `<div class="loop-head" data-tgt="${path}">
            <span>🔁 ${t('untilGoal')}</span><span class="round"></span>
            <button class="x" data-del="${path}" aria-label="${t('clear')}">✕</button>
          </div>`
        : b.t === 'loop'
        ? `<div class="loop-head" data-tgt="${path}">
            <span>🔁 ${t('repeat')}</span>
            <button class="count-btn" data-count="${path}" aria-label="${t('times')}">${b.n}</button>
            <span>${t('times')}</span><span class="round"></span>
            <button class="x" data-del="${path}" aria-label="${t('clear')}">✕</button>
          </div>`
        : b.t === 'on'
        ? `<div class="if-head on-head" data-tgt="${path}">
            <span>⚡ ${t('whenWord')}</span>${onFace(b.c)}<span>${t('doWord')}</span>
            <button class="x" data-del="${path}" aria-label="${t('clear')}">✕</button>
          </div>`
        : `<div class="if-head" data-tgt="${path}">
            <span>${t('ifWord')}</span>${ifFace(b.c)}<span>${t('thenWord')}</span>
            <button class="x" data-del="${path}" aria-label="${t('clear')}">✕</button>
          </div>`;
      const isLoop = b.t !== 'if' && b.t !== 'on';
      return `<div class="${isLoop ? `loop ${b.t === 'until' ? 'until' : ''}` : b.t === 'on' ? `ifb on-blk ev-${b.c}` : `ifb pad-${b.c}`} ${isT ? 'target' : ''}" data-path="${path}">
        ${head}
        <div class="${isLoop ? 'loop-body' : 'if-body'}" data-cont="${path}">
          ${b.body.map((c, j) => blockHtml(c, `${path}.${j}`)).join('')}
          ${isT ? '<span class="caret"></span>' : ''}
          ${b.body.length ? '' : `<span class="loop-empty">${t('loopEmpty')}</span>`}
        </div>
      </div>`;
    }
    if (b.t === 'call') return `<button class="blk call" data-path="${path}" aria-label="${t('myBlock')}">⭐</button>`;
    if (b.t === 'jump') return `<div class="blk jump-blk" data-path="${path}" role="button" aria-label="${blockName(b.t)} ${sqName(lv, b.x, b.y)}">${jumpFace(lv, b, `<button class="count-btn" data-sq="${path}" aria-label="${t('chooseSq')}">${sqName(lv, b.x, b.y)}</button>`)}</div>`;
    if (b.t === 'set' || b.t === 'add') return `<div class="blk var-blk" data-path="${path}" role="button" aria-label="${blockName(b.t)} ${b.v}">${varFace(b, `<button class="count-btn" data-val="${path}" aria-label="${t('chooseNum')}">${b.v}</button>`)}</div>`;
    return `<button class="blk dir-${b.t}" data-path="${path}" aria-label="${blockName(b.t)}">${label(lv, b.t)}</button>`;
  }
  function drawPane(el, arr, prefix, pane) {
    if (!el) return;
    const active = g.pane === pane;
    el.innerHTML = arr.length
      ? arr.map((b, i) => blockHtml(b, prefix + i)).join('') + (active && !g.target ? '<span class="caret"></span>' : '')
      : `<span class="empty">${pane === 'fn' ? t('fnEmpty') : t('emptyProgram')}</span>${active && !g.target ? '<span class="caret"></span>' : ''}`;
    if (active && g.target) el.insertAdjacentHTML('beforeend', `<button class="btn small done-loop" data-act="doneloop">✓ ${g.target.t === 'if' ? t('doneIf') : g.target.t === 'on' ? t('doneOn') : t('doneLoop')}</button>`);
    el.closest('.pane').classList.toggle('active', active);
  }
  function drawProgram() {
    drawPane(progEl, g.program, '', 'main');
    drawPane(fnEl, g.fn, 'f.', 'fn');
    const n = total();
    const c = $('.count'); c.textContent = `${t('blocks')}: ${n}${lv.maxBlocks ? ' / ' + max : ''}`;
    c.classList.toggle('warn', n >= max);
    const callBtn = $('.palette [data-cmd="call"]'); if (callBtn) callBtn.disabled = g.pane === 'fn';
  }

  // ── Board reset ──
  function placeRobot(x, y) {
    robot.style.setProperty('--x', x); robot.style.setProperty('--y', y);
    const bn = $('.bubble-num', robot); if (bn) bn.textContent = numAt(lv, x, y);
  }
  function faceRobot(f) { robot.dataset.face = f; robot.classList.toggle('face-left', f === 'left'); }
  function showMoney(m) {
    if (!lv.price) return;
    $('.money-text').textContent = t('moneyBar', { m, p: lv.price });
    $('.money-meter i').style.width = `${Math.min(100, (m / lv.price) * 100)}%`;
    $('.moneybar').classList.toggle('over', m > lv.price);
  }
  function showBag(v, pulse = false) {
    const el = $('.bag-val'); if (!el) return;
    el.textContent = v;
    if (pulse) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  }
  function showPicked(n) {
    const pc = $('.pick-count'); if (pc) pc.textContent = `${n} / ${map.picks.length}`;
  }
  function resetBoard() {
    stopRun();
    g.steps = null; g.stepIdx = 0;
    placeRobot(map.start.x, map.start.y);
    robot.className = 'robot';
    if (lv.turtle) faceRobot(lv.face || 'right');
    $$('.pickup', board).forEach(p => p.classList.remove('got', 'bad'));
    if (lv.paint) { $$('.cell.painted', board).forEach(c => c.classList.remove('painted')); $(`.cell[data-k="${key(map.start.x, map.start.y)}"]`, board).classList.add('painted'); }
    $$('.slots i', app).forEach(i => i.classList.remove('on'));
    $$('.running,.bad,.active,.checked-yes,.checked-no', app).forEach(e => e.classList.remove('running', 'bad', 'active', 'checked-yes', 'checked-no'));
    $$('.round', editor).forEach(r => r.textContent = '');
    fb.textContent = ''; fb.className = 'feedback';
    showMoney(0); showPicked(0); showBag(lv.bag || 0);
  }
  function edited() { resetBoard(); drawProgram(); }

  // ── Editing ──
  const targetPath = () => {
    if (!g.target) return g.pane === 'fn' ? 'f' : '';
    const where = locate(g.target);
    if (!where) { g.target = null; return g.pane === 'fn' ? 'f' : ''; }
    const pathOf = node => { const w = locate(node); return w.parent ? `${pathOf(w.parent)}.${w.i}` : `${w.pane === 'fn' ? 'f.' : ''}${w.i}`; };
    return pathOf(g.target);
  };
  function add(cmd) {
    if (g.running) return;
    if (total() >= max) { sfx.oops(); toast(t('full', { n: max })); return; }
    const tp = targetPath();
    if (!canHold(contKind(tp), kindOf(cmd), inFnPath(tp))) { sfx.oops(); toast(t(cmd === 'call' ? 'noStarHere' : 'cantHere')); return; }
    if (!loopsFit(tp, cmd === 'loop' ? 1 : 0)) { sfx.oops(); toast(t('loopsDeep')); return; }
    sfx.tap();
    const node = newBlock(cmd);
    contArr(tp).push(node);
    if (node.body) g.target = node;
    edited();
    if (cmd === 'jump') sqPicker(lv, node, (x, y) => { node.x = x; node.y = y; sfx.tap(); edited(); });
  }
  function takeAt(path) {
    const parts = String(path).split('.');
    const i = +parts.pop();
    const parent = parts.join('.');
    const arr = contArr(parent === '' ? '' : parent);
    const [gone] = arr.splice(i, 1);
    if (g.target && contains(gone, g.target)) {
      const w = parent === '' || parent === 'f' ? null : nodeAt(parent);
      g.target = w;
    }
    return gone;
  }
  function removeAt(path) { takeAt(path); sfx.trash(); edited(); }
  function choosePane(pane) {
    if (g.pane === pane) return;
    g.pane = pane; g.target = null; sfx.tap(); drawProgram();
  }

  // ── Drag and drop with a finger (also mouse / pen) ──
  let drag = null, noClickUntil = 0;
  const DRAG_PX = 8;
  const clearMark = () => $$('.drop-mark', app).forEach(m => m.remove());
  function onDown(e) {
    if (g.running || e.button > 0 || e.target.closest('[data-count],[data-val],[data-sq],[data-del],[data-act]')) return;
    const pal = e.target.closest('.palette [data-cmd]');
    const blk = !pal && e.target.closest('.program .blk[data-path]');
    const head = !pal && !blk && e.target.closest('.program .loop-head, .program .if-head');
    let src = null, el = null;
    if (pal && !pal.disabled) { src = { kind: 'new', cmd: pal.dataset.cmd }; el = pal; }
    else if (blk) { src = { kind: 'move', path: blk.dataset.path }; el = blk; }
    else if (head) { el = head.parentElement; src = { kind: 'move', path: el.dataset.path }; }
    if (src) drag = { src, el, x0: e.clientX, y0: e.clientY, active: false };
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < DRAG_PX) return;
      if (drag.src.kind === 'new' && total() >= max) { sfx.oops(); toast(t('full', { n: max })); drag = null; return; }
      drag.active = true;
      const ghost = drag.el.cloneNode(true);
      ghost.classList.add('drag-ghost'); ghost.removeAttribute('data-path');
      document.body.append(ghost); drag.ghost = ghost;
      if (drag.src.kind === 'move') drag.el.classList.add('dragging');
      app.classList.add('is-dragging');
      sfx.pick();
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%)`;
    findDrop(e.clientX, e.clientY);
  }
  function findDrop(x, y) {
    const kind = drag.src.kind === 'new' ? kindOf(drag.src.cmd) : kindOfNode(nodeAt(drag.src.path));
    const nest = drag.src.kind === 'new' ? (drag.src.cmd === 'loop' ? 1 : 0) : loopNest(nodeAt(drag.src.path));
    const under = document.elementFromPoint(x, y);
    clearMark(); drag.drop = null;
    let cont = under?.closest('[data-cont]');
    // not inside the block being moved, and only where that kind of block may go
    while (cont && ((drag.src.kind === 'move' && drag.el.contains(cont)) || !canHold(contKind(cont.dataset.cont), kind, inFnPath(cont.dataset.cont)) || !loopsFit(cont.dataset.cont, nest))) {
      cont = cont.parentElement?.closest('[data-cont]');
    }
    drag.ghost.classList.toggle('trash', !cont && drag.src.kind === 'move');
    if (!cont) return;
    const kids = [...cont.children].filter(c => c.matches('.blk[data-path], .loop, .ifb') && c !== drag.el);
    let idx = kids.length;
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { idx = i; break; }
    }
    const mark = document.createElement('span'); mark.className = 'drop-mark';
    cont.insertBefore(mark, kids[idx] || cont.querySelector(':scope > .caret, :scope > .loop-empty, :scope > .empty, :scope > .done-loop'));
    drag.drop = { contPath: cont.dataset.cont, idx };
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.active) return; // just a tap: the click handler does it
    noClickUntil = performance.now() + 400;
    d.ghost.remove(); clearMark(); app.classList.remove('is-dragging'); d.el.classList.remove('dragging');
    if (e.type === 'pointercancel') return;
    if (d.drop) {
      // take the target array before removing the source, so paths do not shift under us
      const arr = contArr(d.drop.contPath);
      const node = d.src.kind === 'new' ? newBlock(d.src.cmd) : takeAt(d.src.path);
      arr.splice(d.drop.idx, 0, node);
      if (d.src.kind === 'new' && node.body) g.target = node;
      g.pane = inFnPath(d.drop.contPath) ? 'fn' : 'main';
      sfx.drop(); edited();
    } else if (d.src.kind === 'move') {
      removeAt(d.src.path);
    }
  }
  app.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  $('.palette').onclick = e => {
    if (performance.now() < noClickUntil) return;
    const b = e.target.closest('[data-cmd]'); if (b && !b.disabled) add(b.dataset.cmd);
  };
  editor.addEventListener('click', e => {
    if (g.running || performance.now() < noClickUntil) return;
    if (!e.target.closest('.program')) {
      const pn = e.target.closest('.pane'); if (pn && hasFn) choosePane(pn.dataset.pane);
      return;
    }
    const del = e.target.closest('[data-del]'); if (del) return removeAt(del.dataset.del);
    const cnt = e.target.closest('[data-count]');
    if (cnt) { const n = nodeAt(cnt.dataset.count); return countPicker(n.n, v => { n.n = v; sfx.tap(); edited(); }, Math.max(maxLoop(lv.solution), maxLoop(lv.solutionFn), n.n) > 9 ? 15 : 9); }
    const sq = e.target.closest('[data-sq]');
    if (sq) { const n = nodeAt(sq.dataset.sq); return sqPicker(lv, n, (x, y) => { n.x = x; n.y = y; sfx.tap(); edited(); }); }
    const vb = e.target.closest('[data-val]');
    if (vb) { const n = nodeAt(vb.dataset.val); return valPicker(n, v => { n.v = v; sfx.tap(); edited(); }); }
    if (e.target.closest('[data-act="doneloop"]')) {
      const w = locate(g.target); g.target = w?.parent || null; sfx.tap(); return drawProgram();
    }
    const blk = e.target.closest('.blk[data-path]'); if (blk) return removeAt(blk.dataset.path);
    const tg = e.target.closest('[data-tgt]') || e.target.closest('[data-cont]:not(.program)');
    const pane = e.target.closest('.pane')?.dataset.pane || 'main';
    if (tg) { g.pane = pane; g.target = nodeAt(tg.dataset.tgt ?? tg.dataset.cont); sfx.tap(); return drawProgram(); }
    if (g.pane !== pane || g.target) { g.pane = pane; g.target = null; sfx.tap(); drawProgram(); }
  });

  // ── Running ──
  function stopRun() {
    clearTimeout(g.timer); g.timer = null; g.running = false;
    runBtn.innerHTML = `▶ ${t('run')}`; app.classList.remove('is-running');
  }
  function prepare() {
    resetBoard();
    const sim = simulate(lv, g.program, { fn: g.fn });
    g.steps = sim; g.stepIdx = 0;
    bump(lv.id, 'runs');
    return sim;
  }
  function showStep(s) {
    $$('.running', editor).forEach(e => e.classList.remove('running'));
    $$('.loop.active, .ifb.active, .blk.call.active', editor).forEach(e => e.classList.remove('active'));
    const el = $(`[data-path="${s.path}"]`, editor); el && el.classList.add('running');
    if (s.loopPath) {
      const lp = $(`.loop[data-path="${s.loopPath}"]`, editor);
      if (lp) { lp.classList.add('active'); $('.round', lp).textContent = s.loopN ? `${s.round}/${s.loopN}` : `${s.round}`; }
    }
    if (s.ifPath) $(`.ifb[data-path="${s.ifPath}"]`, editor)?.classList.add('active');
    if (s.callPath) $(`.blk.call[data-path="${s.callPath}"]`, editor)?.classList.add('active');
    if (s.event === 'crash') {
      robot.style.setProperty('--dx', s.dx); robot.style.setProperty('--dy', s.dy);
      robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('bump');
      el && el.classList.add('bad');
      if (s.crash === 'wrong' || s.crash === 'over' || s.crash === 'door') $(`.pickup[data-k="${key(s.toward.x, s.toward.y)}"]`, board)?.classList.add('bad');
      sfx.crash();
      return;
    }
    if (lv.turtle) faceRobot(s.face);
    else if (s.cmd === 'left') robot.classList.add('face-left');
    else if (s.cmd === 'right') robot.classList.remove('face-left');
    if (s.event === 'pen') { robot.classList.toggle('pen-up', !s.pen); sfx.tap(); return; }
    if (s.event === 'turn') { robot.classList.remove('spin'); void robot.offsetWidth; robot.classList.add('spin'); sfx.tap(); return; }
    if (s.event === 'bag') { showBag(s.bag, true); sfx.tap(); return; }
    placeRobot(s.x, s.y);
    robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('hop');
    if (lv.paint && s.pen !== false) $(`.cell[data-k="${key(s.x, s.y)}"]`, board)?.classList.add('painted');
    if (s.event === 'collect' || s.event === 'letter' || s.event === 'coin' || s.event === 'bagpick') { $(`.pickup[data-k="${key(s.x, s.y)}"]`, board).classList.add('got'); sfx.collect(); }
    if (s.event === 'bagpick') showBag(s.bag, true);
    else sfx.move();
    if (s.event === 'letter') $$('.slots i', app)[s.spelled - 1]?.classList.add('on');
    showMoney(s.money);
    if (lv.pickWord) showPicked(map.picks.length - s.remaining);
  }
  function finish() {
    stopRun();
    const sim = g.steps;
    if (sim.result === 'win') return win(sim);
    robot.classList.add('sad');
    const W = (lv.pickWord || '').toUpperCase();
    if (sim.result === 'crash') {
      fb.className = 'feedback bad';
      const last = sim.steps[sim.steps.length - 1];
      if (sim.crash === 'letter') logResult('w', lv.word, false);
      if (sim.crash === 'wrong') logResult('w', lv.pickWord, false);
      if (lv.expr && lv.price) logResult('m', lv.expr, false);
      if (lv.equation && !lv.price) logResult('m', lv.equation, false);
      const over = lv.price ? last.money + lv.tokens[lv.grid[last.toward.y][last.toward.x]].coin : 0;
      const line = sim.crash === 'letter' ? t('wrongLetter', { L: (last.need || '').toUpperCase() })
        : sim.crash === 'wrong' ? t('wrongThing', { W })
          : sim.crash === 'over' ? t('overMoney', { m: over, p: lv.price })
            : sim.crash === 'door' ? t('doorShut', { n: last.need, b: last.bag })
            : sim.crash === 'smudge' ? t('smudge')
            : tr(art.current().crash[sim.crash]);
      fb.innerHTML = `${line} ${t('fixIt')}`;
      speak(line);
    } else if (sim.result === 'loop') { // event rules sent the hero round and round
      fb.className = 'feedback warn';
      fb.innerHTML = fill(t('goingRound'));
      speak(fill(t('goingRound')));
      sfx.oops();
    } else {
      fb.className = 'feedback warn';
      const left = lv.word ? t('incompleteWord', { n: sim.remaining })
        : lv.price ? t('notEnough', { m: sim.money, p: lv.price })
          : lv.pickWord ? t('incompletePick', { n: sim.remaining, W })
            : lv.goal ? t('incompleteNum', { n: lv.goal }) : t('incomplete', { n: sim.remaining });
      if (lv.equation && !lv.price) logResult('m', lv.equation, false);
      fb.innerHTML = `${left} ${t('addMore')}`;
      sfx.oops();
    }
  }
  function run() {
    if (g.running) { resetBoard(); return; }
    if (!g.program.length) { sfx.oops(); toast(t('emptyProgram')); return; }
    const sim = prepare();
    g.running = true; app.classList.add('is-running');
    runBtn.innerHTML = `⏹ ${t('stop')}`;
    const tick = () => {
      if (g.stepIdx >= sim.steps.length) return finish();
      showStep(sim.steps[g.stepIdx++]);
      g.timer = setTimeout(tick, SPEED[state.speed]);
    };
    tick();
  }
  function step() {
    if (g.running) return;
    if (!g.program.length) { sfx.oops(); toast(t('emptyProgram')); return; }
    if (!g.steps || g.stepIdx >= g.steps.steps.length) prepare();
    const s = g.steps.steps[g.stepIdx++];
    if (s) showStep(s);
    if (g.stepIdx >= g.steps.steps.length) setTimeout(finish, 350);
  }

  function win(sim) {
    robot.classList.add('happy');
    let stars, rate, top = '', msg;
    if (fixing) {
      stars = fixStars(lv, g.program, g.fn);
      const used = fixCount(lv, g.program, g.fn);
      rate = stars === 3 ? t('fixBest') : t('fixMore', { n: lv.fixes });
      msg = `${t('fixedMsg', { n: used })} ${rate}`;
    } else {
      stars = starsFor(lv, sim.blocks);
      rate = stars === 3 ? t('win3') : t('winMore', { n: parBlocks(lv) });
      msg = `${t(lv.paint ? 'paintDone' : 'winMsg', { n: sim.blocks })} ${rate}`;
    }
    if (lv.word) {
      logResult('w', lv.word, true);
      const w = lv.wordInfo;
      top = `<p class="equation">${w.emoji} ${w.en.toUpperCase()}</p><p class="muted">${w.en} = ${w.vi}</p>`;
      if (!fixing) msg = `${t('spelled', { n: sim.blocks })} ${rate}`;
      later(() => speakEn(w.en, { force: true }), 1600);
    } else if (lv.pickWord) {
      logResult('w', lv.pickWord, true);
      const w = lv.wordInfo;
      top = `<p class="equation">${w.emoji} ${w.en.toUpperCase()}</p><p class="muted">${w.en} = ${w.vi}</p>`;
      if (!fixing) msg = `${t('pickedAll', { W: w.en.toUpperCase() })} ${rate}`;
      later(() => speakEn(w.en, { force: true }), 1600);
    } else if (lv.price) {
      const paid = sim.steps.filter(s => s.event === 'coin').map(s => lv.tokens[lv.grid[s.y][s.x]].coin);
      top = `<p class="equation">${lv.buy.emoji} ${paid.join(' + ')} = ${lv.price}</p>`;
      logResult('m', `${lv.price} = ${paid.join(' + ')}`, true);
      if (!fixing) msg = `${t('paidMsg', { p: lv.price, thing: tr([lv.buy.vi, lv.buy.en]) })} ${rate}`;
    } else if (lv.equation) {
      logResult('m', lv.equation, true);
      top = `<p class="equation">${lv.equation}</p>${lv.kind === 'times' ? `<p class="muted">${lv.expr}</p>` : ''}`;
      if (!fixing) msg = `${t('reachedNum', { n: lv.goal, b: sim.blocks })} ${rate}`;
    }
    winDialog(def, stars, sim.blocks, `${top}<p>${msg}</p>`, 
      // read in pieces that come back in other levels (their voice is made ahead): the sum or the praise, then the stars' line
      [lv.equation && !fixing ? eqSay(lv.equation) : msg.slice(0, msg.length - rate.length).trim(), rate], () => {
      g.program = fixing ? structuredClone(lv.bugged) : []; g.fn = lv.buggedFn ? structuredClone(lv.buggedFn) : []; g.target = null; edited();
    });
  }

  function hint() {
    stopSpeaking();
    g.hint = Math.min(g.hint + 1, 3);
    bump(lv.id, 'hints');
    const body = g.hint <= 2
      ? `<p class="hint-text">${tr(lv.hints[g.hint - 1])}</p>`
      : (() => {
        const ref = referenceSolution(lv);
        const words = { if: t('ifWord'), until: t('untilGoal') };
        const part = lv.loops || fixing ? ref.slice(0, Math.max(1, Math.ceil(ref.length / 2))) : ref.slice(0, Math.ceil(ref.length / 2));
        const fnTxt = lv.solutionFn ? `<p class="solution">⭐ = ${describe(lv.solutionFn, t('repeat'), lv.labels, words)}</p>` : '';
        return `<p>${t('showSolution')}:</p>${fnTxt}<p class="solution">${describe(part, t('repeat'), lv.labels, words)} …</p>`;
      })();
    modal(`<h2>💡 ${t('hintTitle', { n: g.hint, m: 3 })}</h2>${body}
      <div class="row">${g.hint < 3 ? `<button class="btn" data-m="more">${t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${t('close')}</button></div>`);
    if (g.hint <= 2) speak(tr(lv.hints[g.hint - 1]));
    $('[data-m="close"]').onclick = closeModal;
    const more = $('[data-m="more"]'); if (more) more.onclick = () => { closeModal(); hint(); };
  }

  $('.controls').onclick = e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'run') run();
    if (a === 'step') step();
    if (a === 'clear') {
      if (g.running) return;
      g.program = fixing ? structuredClone(lv.bugged) : []; g.target = null;
      g.fn = lv.buggedFn ? structuredClone(lv.buggedFn) : fixing ? g.fn : [];
      sfx.tap(); edited();
    }
    if (a === 'speed') {
      state.speed = { slow: 'normal', normal: 'fast', fast: 'slow' }[state.speed]; save(); sfx.tap();
      e.target.closest('button').textContent = speedLabel();
    }
  };
  $('[data-act="hint"]').onclick = hint;
  bindSkip(def);
  $('[data-act="say"]').onclick = () => { if (!speak(`${lv.sayFix ? tr(lv.sayFix) + ' ' : ''}${tr(lv.say)}`, { force: true })) toast(t('noVoice')); };
  const nw = $('[data-act="new"]'); if (nw) nw.onclick = () => newPuzzle(def.id);
  const sw = $('[data-act="sayword"]'); if (sw) sw.onclick = () => { if (!speakEn(lv.word || lv.pickWord, { force: true })) toast(t('noVoice')); };

  // Keyboard: arrows add a block, Enter runs, Backspace removes the last block
  const onKey = e => {
    if ($('.modal-wrap') || /input|textarea/i.test(e.target.tagName)) return;
    const m = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' }[e.key];
    if (m) { e.preventDefault(); add(m); }
    else if (e.key === 'Enter') { e.preventDefault(); run(); }
    else if (e.key === 'Backspace') {
      e.preventDefault();
      const tp = targetPath();
      const arr = contArr(tp);
      if (arr.length) removeAt(`${tp === '' ? '' : tp + '.'}${arr.length - 1}`);
      else if (g.target) { const w = locate(g.target); g.target = w?.parent || null; drawProgram(); }
    }
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => {
    stopRun(); document.removeEventListener('keydown', onKey);
    app.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    $$('.drag-ghost').forEach(x => x.remove()); app.classList.remove('is-dragging');
  };

  drawProgram(); showMoney(0); showPicked(0);
  const intro = `${lv.sayFix ? tr(lv.sayFix) + ' ' : ''}${tr(lv.say)}`;
  later(() => (lv.word ? (speak(intro) || speakEn(lv.word)) : speak(intro)), 400);
}

// ───────────────────────── Predict levels: read the program, tap where the hero stops ─────────────────────────
const predictMiss = {};

function renderPredict(def, lv) {
  const zone = zoneById(def.zone);
  const map = parseGrid(lv.grid);
  const list = levelsOfZone(def.zone);
  const num = list.indexOf(def) + 1;
  const end = lv.end || endPoint(lv, lv.program, lv.fn);
  let busy = false, timer = null, hintN = 0;

  app.innerHTML = `${topbar({ back: `#/vung/${def.zone}`, title: `${def.zone}-${num}<span class="t-name"> · ${tr(def.title)}</span>`,
    extra: `${def.gen ? `<button class="btn icon" data-act="new" aria-label="${t('newPuzzle')}" title="${t('newPuzzle')}">🔄</button>` : ''}<button class="btn icon" data-act="hint" aria-label="${t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>${skipBtn(def)}` })}
  <main class="level-page theme-${zone.theme}">
    <section class="stage">
      <p class="say card">${tr(lv.say)}</p>
      <div class="board-wrap">${boardHtml(lv, zone, map)}</div>
      <p class="feedback" aria-live="polite"></p>
    </section>
    <section class="editor">
      <div class="prog-head"><h2>🔮 ${t('program')}</h2><span class="pill">${t('blocks')}: ${countBlocks(lv.program) + countBlocks(lv.fn || [])}</span></div>
      <div class="program read-only">${progView(lv, lv.program)}</div>
      ${lv.fn ? `<div class="prog-head"><h2>⭐ =</h2></div><div class="program read-only fn-prog">${progView(lv, lv.fn, 'f.')}</div>` : ''}
      <p class="muted small">${t('predictTap')}</p>
    </section>
  </main>`;

  const board = $('.board'), robot = $('.robot'), fb = $('.feedback'), editor = $('.editor');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open');
  const place = (x, y) => {
    robot.style.setProperty('--x', x); robot.style.setProperty('--y', y);
    const bn = $('.bubble-num', robot); if (bn) bn.textContent = numAt(lv, x, y);
  };

  board.onclick = e => {
    const cell = e.target.closest('.cell');
    if (!cell || busy) return;
    busy = true; sfx.tap();
    $$('.picked,.truth', board).forEach(c => c.classList.remove('picked', 'truth'));
    cell.classList.add('picked');
    const [px, py] = cell.dataset.k.split(',').map(Number);
    place(map.start.x, map.start.y);
    const steps = simulate(lv, lv.program, { fn: lv.fn }).steps;
    let i = 0;
    const tick = () => {
      $$('.running', editor).forEach(el => el.classList.remove('running'));
      $$('.loop.active, .ifb.active, .blk.call.active', editor).forEach(el => el.classList.remove('active'));
      if (i >= steps.length) return done(px, py);
      const s = steps[i++];
      $(`[data-path="${s.path}"]`, editor)?.classList.add('running');
      if (s.loopPath) { const lp = $(`.loop[data-path="${s.loopPath}"]`, editor); if (lp) { lp.classList.add('active'); $('.round', lp).textContent = `${s.round}`; } }
      if (s.ifPath) $(`.ifb[data-path="${s.ifPath}"]`, editor)?.classList.add('active');
      if (s.callPath) $(`.blk.call[data-path="${s.callPath}"]`, editor)?.classList.add('active');
      if (s.cmd === 'left') robot.classList.add('face-left');
      if (s.cmd === 'right') robot.classList.remove('face-left');
      place(s.x, s.y);
      robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('hop');
      sfx.move();
      timer = setTimeout(tick, SPEED[state.speed]);
    };
    tick();
  };

  function done(px, py) {
    const { x, y } = end;
    busy = false;
    $$('.round', editor).forEach(r => (r.textContent = ''));
    if (px === x && py === y) {
      busy = true;
      const miss = predictMiss[def.id] || 0;
      predictMiss[def.id] = 0;
      if (lv.expr) logResult('m', lv.expr, true);
      const stars = Math.max(1, 3 - miss);
      robot.classList.add('happy');
      const where = lv.board === 'hundred' ? t('predictNum', { n: lv.answer }) : '';
      const eq = lv.board === 'hundred' ? `<p class="equation">${lv.expr || `${lv.start} → ${lv.answer}`}</p>` : '';
      winDialog(def, stars, countBlocks(lv.program), `${eq}<p>${t('predictRight')} ${where}</p>`, [t('predictRight'), where], () => {});
      return;
    }
    predictMiss[def.id] = (predictMiss[def.id] || 0) + 1;
    if (lv.expr) logResult('m', lv.expr, false);
    $(`.cell[data-k="${key(x, y)}"]`, board).classList.add('truth');
    robot.classList.add('sad');
    fb.className = 'feedback bad';
    fb.innerHTML = `${t('predictWrong')}${def.gen ? ` <button class="btn small" data-act="new2">🔄 ${t('newPuzzle')}</button>` : ''}`;
    speak(t('predictWrong')); sfx.oops();
    const n2 = $('[data-act="new2"]', fb); if (n2) n2.onclick = () => newPuzzle(def.id);
    if (!def.gen) busy = true; // fixed level: the answer is shown now, try again later from the zone page
  }

  const nw = $('[data-act="new"]'); if (nw) nw.onclick = () => newPuzzle(def.id);
  bindSkip(def);
  $('[data-act="say"]').onclick = () => { if (!speak(tr(lv.say), { force: true })) toast(t('noVoice')); };
  $('[data-act="hint"]').onclick = () => {
    hintN = Math.min(hintN + 1, 2); bump(def.id, 'hints');
    modal(`<h2>💡 ${t('hintTitle', { n: hintN, m: 2 })}</h2><p class="hint-text">${tr(lv.hints[hintN - 1])}</p>
      <div class="row">${hintN < 2 ? `<button class="btn" data-m="more">${t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${t('close')}</button></div>`);
    speak(tr(lv.hints[hintN - 1]));
    $('[data-m="close"]').onclick = closeModal;
    const more = $('[data-m="more"]'); if (more) more.onclick = () => { closeModal(); $('[data-act="hint"]').click(); };
  };
  cleanup = () => clearTimeout(timer);
  later(() => speak(tr(lv.say)), 400);
}

// ───────────────────────── Find the bug: watch the program, tap the wrong block ─────────────────────────
const findMiss = {};

function renderFindBug(def, lv) {
  const zone = zoneById(def.zone);
  const map = parseGrid(lv.grid, lv.tokens);
  const list = levelsOfZone(def.zone);
  const num = list.indexOf(def) + 1;
  let timer = null, hintN = 0, done = false;

  app.innerHTML = `${topbar({ back: `#/vung/${def.zone}`, title: `${def.zone}-${num}<span class="t-name"> · ${tr(def.title)}</span>`,
    extra: `<button class="btn icon" data-act="new" aria-label="${t('newPuzzle')}" title="${t('newPuzzle')}">🔄</button><button class="btn icon" data-act="hint" aria-label="${t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>${skipBtn(def)}` })}
  <main class="level-page theme-${zone.theme}">
    <section class="stage">
      <p class="say card">${tr(lv.say)}</p>
      <div class="board-wrap">${boardHtml(lv, zone, map)}</div>
      <p class="feedback" aria-live="polite"></p>
    </section>
    <section class="editor">
      <div class="prog-head"><h2>🐞 ${t('program')}</h2><span class="pill">${t('blocks')}: ${countBlocks(lv.program)}</span></div>
      <div class="program read-only findbug">${progView(lv, lv.program, '', true)}</div>
      <div class="controls"><button class="btn primary big" data-act="try">${t('tryIt')}</button></div>
      <p class="muted small">${t('findTap')}</p>
    </section>
  </main>`;

  const board = $('.board'), robot = $('.robot'), fb = $('.feedback'), progEl = $('.program');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open');
  const place = (x, y) => {
    robot.style.setProperty('--x', x); robot.style.setProperty('--y', y);
    const bn = $('.bubble-num', robot); if (bn) bn.textContent = numAt(lv, x, y);
  };
  function reset() {
    clearTimeout(timer);
    place(map.start.x, map.start.y); robot.className = 'robot';
    $$('.pickup', board).forEach(p => p.classList.remove('got'));
    $$('.running,.active', progEl).forEach(e => e.classList.remove('running', 'active'));
  }
  function tryRun() {
    reset();
    const sim = simulate(lv, lv.program);
    let i = 0;
    const tick = () => {
      $$('.running', progEl).forEach(el => el.classList.remove('running'));
      if (i >= sim.steps.length) { robot.classList.add('sad'); return; }
      const s = sim.steps[i++];
      $(`[data-path="${s.path}"]`, progEl)?.classList.add('running');
      if (s.event === 'crash') { robot.classList.add('bump'); sfx.crash(); return; }
      if (s.cmd === 'left') robot.classList.add('face-left');
      if (s.cmd === 'right') robot.classList.remove('face-left');
      place(s.x, s.y);
      robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('hop');
      if (s.event === 'collect') { $(`.pickup[data-k="${key(s.x, s.y)}"]`, board)?.classList.add('got'); sfx.collect(); } else sfx.move();
      timer = setTimeout(tick, SPEED[state.speed]);
    };
    tick();
  }
  progEl.onclick = e => {
    const b = e.target.closest('[data-pick]');
    if (!b || done) return;
    sfx.tap();
    if (b.dataset.pick === lv.bugPath) {
      done = true;
      const miss = findMiss[def.id] || 0; findMiss[def.id] = 0;
      b.classList.add('found');
      if (lv.expr) logResult('m', lv.expr, true);
      const fixed = lv.bugPath.split('.').reduce((acc, i, d) => (d === 0 ? lv.fixed[+i] : acc.body[+i]), null);
      const shown = fixed.t === 'loop' ? `🔁 ${t('repeat')} ${fixed.n} ${t('times')}` : label(lv, fixed.t);
      winDialog(def, Math.max(1, 3 - miss), countBlocks(lv.program),
        `<p>${t('findRight')} <span class="blk inline dir-${fixed.t}">${shown}</span></p>`, t('findRight'), () => {});
      return;
    }
    findMiss[def.id] = (findMiss[def.id] || 0) + 1;
    if (lv.expr) logResult('m', lv.expr, false);
    b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 600);
    fb.className = 'feedback warn'; fb.textContent = t('findWrong');
    sfx.oops(); speak(t('findWrong'));
  };
  $('[data-act="try"]').onclick = tryRun;
  $('[data-act="new"]').onclick = () => newPuzzle(def.id);
  bindSkip(def);
  $('[data-act="say"]').onclick = () => { if (!speak(tr(lv.say), { force: true })) toast(t('noVoice')); };
  $('[data-act="hint"]').onclick = () => {
    hintN = Math.min(hintN + 1, 2); bump(def.id, 'hints');
    modal(`<h2>💡 ${t('hintTitle', { n: hintN, m: 2 })}</h2><p class="hint-text">${tr(lv.hints[hintN - 1])}</p>
      <div class="row">${hintN < 2 ? `<button class="btn" data-m="more">${t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${t('close')}</button></div>`);
    speak(tr(lv.hints[hintN - 1]));
    $('[data-m="close"]').onclick = closeModal;
    const more = $('[data-m="more"]'); if (more) more.onclick = () => { closeModal(); $('[data-act="hint"]').click(); };
  };
  cleanup = () => clearTimeout(timer);
  later(() => speak(tr(lv.say)), 400);
}

// ───────────────────────── Góc Ba Mẹ ─────────────────────────
// The corner itself is drawn by js/parents.js (renderParentPage); this is its 'needs more practice' list.
function mistakesHtml() {
  const top = (book, fmt) => Object.entries(book || {}).filter(([, v]) => v[1] > 0).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8)
    .map(([k, v]) => `<li><b>${fmt(k)}</b> <span class="muted small">✗ ${v[1]} · ✓ ${v[0]}</span></li>`).join('');
  const words = top(state.log.w, k => esc(k)), sums = top(state.log.m, k => esc(k)), vi = top(state.log.v, k => esc(k));
  if (!words && !sums && !vi) return `<p class="muted">${t('mistakesNone')}</p>`;
  return `${vi ? `<h3>✍️ ${t('mVi')}</h3><ul class="miss">${vi}</ul>` : ''}${words ? `<h3>🔤 ${t('mWords')}</h3><ul class="miss">${words}</ul>` : ''}${sums ? `<h3>🔢 ${t('mSums')}</h3><ul class="miss">${sums}</ul>` : ''}`;
}

// ───────────────────────── Giờ chơi mỗi ngày ─────────────────────────
const TICK = 10000;
setInterval(() => {
  if (document.hidden || !state.setup || /^#\/(ba-me|co)/.test(location.hash)) return;
  addPlay(TICK);
  if (minutesLeft() <= 0 && !$('.time-up') && !examRunning()) timeUp();   // a test is not cut off; the lock comes after it
}, TICK);

function timeUp() {
  if (cleanup) { cleanup(); cleanup = null; }
  stopSpeaking();
  modal(`<div class="time-up">${art.hero('sleepy')}<h2>${t('timeUp')}</h2><p>${t('timeUpMsg')}</p>
    <div class="time-up-main">
      <button class="btn primary" id="tu-switch">👥 ${t('switchKid')}</button>
      <button class="btn" id="tu-parent">👨‍👩‍👧 ${t('parents')}</button>
    </div>
    <button class="linkish more15" id="more15">🔒 ${t('parentMore')}</button></div>`, { cls: 'locked' });
  speak(t('timeUpMsg'));
  $('#more15').onclick = () => askParent(() => { addBonus(15); route(); }, timeUp);
  // Parents can still look at what the kid played (or sign out there); the corner asks for the password.
  $('#tu-parent').onclick = () => { closeModal(); location.hash = '#/ba-me'; };
  $('#tu-switch').onclick = () => { closeModal(); location.hash = '#/ai-choi'; };
}

// ───────────────────────── Ngoại tuyến & cài ứng dụng ─────────────────────────
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    // A new version was put on the server: offer a reload button instead of closing and reopening the browser.
    const hadController = !!navigator.serviceWorker.controller;
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'activated' && hadController) showUpdateBar(); });
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => { /* vẫn chơi được khi có mạng */ });
}
function showUpdateBar() {
  if ($('#update-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'update-bar'; bar.setAttribute('role', 'status');
  fillUpdateBar(bar);
  document.body.append(bar);
}
function fillUpdateBar(bar) {
  bar.innerHTML = `<span>✨ ${t('updateReady')}</span><button class="btn primary" data-act="reload">⟳ ${t('reload')}</button><button class="btn icon" data-x aria-label="${t('close')}">✕</button>`;
  bar.querySelector('[data-x]').onclick = () => bar.remove();
}

window.addEventListener('hashchange', route);
// New stars or settings from another device: redraw the map or a zone page (never a level being played).
window.addEventListener('dkp:synced', () => {
  const page = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (state.setup && (page === '' || page === 'vung') && !document.querySelector('.modal')) route();
});
init().finally(() => {
  // 'view as a kid': a bar over every page says whose eyes these are, and the way back
  if (viewing) {
    const bar = document.createElement('div');
    bar.className = 'view-bar';
    bar.innerHTML = `<span>👁 ${t('viewBar', { name: esc(viewing.name), u: esc(viewing.family) })}</span><button type="button">${t('viewEnd')}</button>`;
    bar.querySelector('button').onclick = () => endView();
    document.body.prepend(bar);
    document.documentElement.classList.add('viewing');
  }
  route();
});
