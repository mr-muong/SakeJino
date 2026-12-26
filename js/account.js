// Family account on the server (sakejino.com/api) + the kid who plays now.
// Works offline: progress is saved on the device first and sent to the server when the network is back.
import { setClassCheck, setStudentCheck } from './i18n.js';
import { state, useKid, noKid, kidData, adopt, localKid, storeKid, forgetKids, setSaver, currentKid, legacyProgress, clearLegacy, setDry } from './store.js';

const ACCT = 'dkp.acct';   // cached { user, kids, kidId } so the game opens without network
// view: the parent looks at a kid with a text password from the Parents' Corner (ends when the corner locks)
// playing: the kid picked on 'who is playing?'; kidId may be another kid the parent only looks at in the corner
// (THIET-KE-GOC-BA-ME.md section 2)
export const acct = { user: null, kids: [], kidId: null, playing: null, parentUntil: 0, online: false, syncedAt: 0, pending: false, view: false };
// the parent picked this kid in the corner (to look at it, not to play)
export const parentPicked = () => acct.kidId != null && (acct.view || acct.kidId !== acct.playing);

// 'View as a kid' (admin page): the admin looks at any kid exactly as the kid sees it, read-only.
// { token, kid, name, family } in sessionStorage (this tab only); every request carries the view token.
const VIEW = 'dkp.view';
export const viewing = (() => { try { return JSON.parse(sessionStorage.getItem(VIEW)) || null; } catch { return null; } })();

const read = () => { try { return JSON.parse(localStorage.getItem(ACCT)) || {}; } catch { return {}; } };
// a parent's look at a password kid is never kept: after a reload the device is back at 'who is playing?'
const keep = () => { if (viewing) return; try { localStorage.setItem(ACCT, JSON.stringify({ user: acct.user, kids: acct.kids, rooms: acct.rooms, kidId: parentPicked() ? null : acct.kidId })); } catch { /* ignore */ } };
export const isAdmin = () => acct.user?.role === 'admin';
// a teacher's class account (same pages as a family: its 'kids' are the students)
export const isClass = () => acct.user?.role === 'class';
setClassCheck(isClass);
setStudentCheck(() => !!acct.user?.student);

export class ApiError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }

async function api(method, path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  let r;
  try {
    r = await fetch(`/api${path}`, {
      method, credentials: 'same-origin', signal: ctrl.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(viewing ? { 'X-Dkp-View': viewing.token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    acct.online = false;
    throw new ApiError(0, 'offline');
  } finally { clearTimeout(timer); }
  acct.online = true;
  let json = {};
  try { json = await r.json(); } catch { /* empty */ }
  if (!r.ok) {
    if (json.error === 'parent') acct.parentUntil = 0;   // the server's 15 minutes are over: ask the password again
    throw new ApiError(r.status, json.error || 'server');
  }
  return json;
}

function applyMe(me) {
  acct.user = me.user;
  acct.kids = me.kids;
  acct.rooms = me.rooms || [];   // a teacher's classes (short list: name, grade, students, courses)
  acct.loose = me.loose || 0;    // accounts the teacher made that are in no class
  acct.parentUntil = me.parentUntil || 0;
  if (!acct.kids.some(k => k.id === acct.kidId)) acct.kidId = null;
  keep();
}

function signedOut() {
  Object.assign(acct, { user: null, kids: [], kidId: null, playing: null, parentUntil: 0 });
  forgetKids(); keep(); noKid();
}

// Called once when the page opens.
// The kid's profile (set by the parents) decides the age (look) and the grade, over any copy of the progress.
const profiled = (data, kid) => ({ ...data, age: kid?.age || data?.age, grade: kid?.grade || data?.grade });

export async function init() {
  Object.assign(acct, read());
  acct.playing = acct.kidId;
  if (viewing) return initView();
  try {
    applyMe(await api('GET', '/me'));
  } catch (e) {
    if (e.status === 401) { signedOut(); return; }
    // offline: keep playing with the cached account and the kid's local copy
  }
  if (acct.kidId != null) {
    const local = localKid(acct.kidId);
    const kid = acct.kids.find(k => k.id === acct.kidId);
    if (local && kid) { useKid(kid.id, profiled(local.data, kid), kid.name); sync(); }
    else acct.kidId = acct.playing = null;
  }
}

// The view: the kid's family as the server shows it to this tab, and that kid, with nothing saved anywhere
async function initView() {
  setDry(true);
  try {
    acct.user = null;
    applyMe(await api('GET', '/me'));
    const r = await api('POST', `/kids/${viewing.kid}/enter`, {});
    useKid(viewing.kid, profiled(r.data, r.kid), r.kid.name);
    acct.kidId = acct.playing = viewing.kid;
  } catch (e) {
    if (e.status === 0) return;   // offline: the page says so
    sessionStorage.removeItem(VIEW);   // the view is over (admin signed out, 2 hours passed): back to the admin page
    location.replace('#/quan-tri'); location.reload();
  }
}
export async function startView(kid) {
  const r = await api('POST', '/admin/view', { kid });
  sessionStorage.setItem(VIEW, JSON.stringify({ token: r.token, kid: r.kid, name: r.name, family: r.family }));
  location.replace('#/'); location.reload();
}
export async function endView() {
  try { await api('POST', '/admin/view/end', {}); } catch { /* the server ends it with the admin session anyway */ }
  sessionStorage.removeItem(VIEW);
  location.replace('#/quan-tri'); location.reload();
}

export async function login(username, password) {
  await api('POST', '/login', { username, password });
  applyMe(await api('GET', '/me'));
}
export async function register(invite, username, password) {
  await api('POST', '/register', { invite, username, password });
  applyMe(await api('GET', '/me'));
}
// a student signs up with a class code (no invite): an account of their own, one profile, in that class
export async function registerClass(code, name, username, password) {
  await api('POST', '/register-class', { code, name, username, password });
  applyMe(await api('GET', '/me'));
}
export async function logout() {
  await flush();
  try { await api('POST', '/logout', {}); } catch { /* still forget locally */ }
  signedOut();
}
export async function refresh() { applyMe(await api('GET', '/me')); }

// ── Parent unlock (password checked by the server, valid 15 minutes) ──
// a teacher's account is the teacher's own (students have their own accounts): no second password inside it
// a student's own account too: the student is its only user
// the admin account too (only for testing, no kid plays in it; its sign-in is short). In a view: what the kid's account allows.
export const isParent = () => (viewing ? acct.user?.role === 'class' || !!acct.user?.student
  : acct.user?.role === 'class' || acct.user?.role === 'admin' || !!acct.user?.student || acct.parentUntil > Date.now() + 5000);
export async function unlockParent(password) {
  const r = await api('POST', '/parent', { password });
  acct.parentUntil = r.parentUntil;
}
export function lockParent() {
  if (!acct.parentUntil && !parentPicked()) return;
  acct.parentUntil = 0;
  // the parent looked at a kid (a kid with a text password, or not the one playing): close it on this device (progress sent first)
  const sent = parentPicked() ? leaveKid() : null;
  acct.view = false;
  Promise.resolve(sent).then(() => api('POST', '/parent/lock', {})).catch(() => { /* offline: server unlock ends by itself in 15 min */ });
}
// Shared test board of all families (names and test scores only)
export async function getBoard(grade) { return api('GET', `/board?grade=${encodeURIComponent(grade)}`); }

export async function changePassword(password) { await api('POST', '/password', { password }); }
// the grown-up's own name and gender (greeting)
export async function saveProfile(name, gender) {
  const r = await api('PUT', '/profile', { name, gender });
  Object.assign(acct.user, { name: r.name, gender: r.gender }); keep();
}
// the user guide has opened by itself: once per account
export function seenGuide() {
  delete acct.user.guideNew; keep();
  api('POST', '/guide-seen', {}).catch(() => { /* offline: it may open once more */ });
}
// 'cô Lan', 'thầy Nam', 'mẹ Hoa', 'ba Minh'; no name: 'thầy cô' / 'ba mẹ'
export function grownTitle(lang = 'vi') {
  const u = acct.user || {}, cls = u.role === 'class';
  if (lang === 'en') return u.name || (cls ? 'teacher' : 'there');
  const who = cls ? { f: 'cô', m: 'thầy' }[u.gender] || 'thầy cô' : { f: 'mẹ', m: 'ba' }[u.gender] || 'ba mẹ';
  return u.name ? `${who} ${u.name}` : who;
}

// ── Kids ──
export async function addKid({ name, age, grade, hero, pin, password, lang, room }) {
  const first = acct.kids.length === 0;
  const old = first ? legacyProgress() : null;     // progress from before accounts: give it to the first kid
  const data = { ...(old || {}), lang, age, grade, hero, name, settingsAt: Date.now() };
  const kid = await api('POST', '/kids', { name, age, grade, hero, pin, password, data, room });
  if (old) clearLegacy();
  await refresh();
  return kid;
}
export async function editKid(id, fields) {
  await api('PATCH', `/kids/${id}`, fields);
  await refresh();
  // keep the playing kid's look in step with the profile
  if (id === currentKid()) {
    if (fields.hero) state.hero = fields.hero;
    if (fields.age) state.age = fields.age;
    if (fields.grade) state.grade = fields.grade;
    if (fields.name) state.name = fields.name;
  }
}
export async function deleteKid(id) {
  await api('DELETE', `/kids/${id}`);
  localStorage.removeItem(`dkp.kid.${id}`);
  if (id === currentKid()) leaveKid();
  await refresh();
}

// Start playing as a kid. Online: the server checks the picture PIN and returns the newest progress.
// asParent: the unlocked parent switches kids in the Parents' Corner: no PIN, and the corner stays open.
// password: the kid's own text password (kids with lock 'text'), checked by the server, never kept on the device.
export async function enterKid(id, pin = '', { asParent = false, password } = {}) {
  const kid = acct.kids.find(k => k.id === id);
  const local = localKid(id);
  const keepParent = asParent && isParent() ? acct.parentUntil : 0;
  if (currentKid() != null && currentKid() !== id) await flush(); // the kid who played until now: send their progress first
  try {
    const r = await api('POST', `/kids/${id}/enter`, keepParent ? { pin, asParent: true } : password !== undefined ? { password } : { pin });
    acct.view = !!r.view;
    let data = r.data;
    if (local?.dirty) data = (await api('PUT', `/kids/${id}/data`, { data: local.data })).data;
    storeKid(id, data, false);
    useKid(id, profiled(data, r.kid), r.kid.name); // the profile's age picks the look, its grade the school
    acct.syncedAt = Date.now(); acct.pending = false;
  } catch (e) {
    // offline: play from the copy on this device (not for a kid with a text password: that needs the server)
    if (e.status !== 0 || !local || kid?.lock === 'text') throw e;
    acct.view = false;
    useKid(id, profiled(local.data, kid), kid?.name);   // offline: play from the copy on this device
    acct.pending = !!local.dirty;
  }
  acct.kidId = id; acct.parentUntil = keepParent;
  if (!keepParent) acct.playing = id;
  keep();
  try { localStorage.setItem('dkp.pview', String(id)); } catch { /* private mode */ }
}

export function leaveKid() {
  const sent = flush();
  acct.kidId = acct.playing = null; acct.view = false; keep();
  noKid();
  return sent;
}
// The kid changes their own text password (the old one is asked again)
export async function changeKidPassword(old, password) {
  await api('POST', `/kids/${currentKid()}/password`, { old, password });
}

// ── Admin (Dev) page ──
export const admin = {
  overview: () => api('GET', '/admin'),
  settings: body => api('POST', '/admin/settings', body),
  family: (id, body) => api('PATCH', `/admin/families/${id}`, body),
  removeFamily: (id, confirm) => api('DELETE', `/admin/families/${id}`, { confirm }),
  resetPassword: id => api('POST', `/admin/families/${id}/password`, {}),
  invite: body => api('POST', '/admin/invites', body),
  revoke: id => api('DELETE', `/admin/invites/${id}`),
  demo: id => api('POST', `/admin/families/${id}/demo`, {}),   // sample content for a teacher account
  system: () => api('GET', '/admin/system'),
  disk: fresh => api('GET', `/admin/system/disk${fresh ? '?fresh=1' : ''}`),   // the size of each folder of the site                     // voice, paper-test reader, backups, logs
  voice: action => api('POST', '/admin/system/voice', { action }),
  backup: () => api('POST', '/admin/system/backup', {}),
};
export const demo = () => api('POST', '/demo', {});
// Competition seasons (server/seasons.mjs): the season a family sees, and the admin's pages
export const seasonApi = {
  get: () => api('GET', '/season'),
  list: () => api('GET', '/admin/seasons'),
  save: body => api('POST', '/admin/seasons', body),
  remove: id => api('DELETE', `/admin/seasons/${id}`),
  board: id => api('GET', `/admin/seasons/${id}/board`),
  exclude: (id, kid, exam, on) => api('POST', `/admin/seasons/${id}/exclude`, { kid, exam, on }),
  publish: id => api('POST', `/admin/seasons/${id}/publish`, {}),
  // a prize picture (a JPEG made small on the page)
  async image(id, place, blob) {
    const r = await fetch(`/api/admin/seasons/${id}/img/${place}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new ApiError(r.status, j.error || 'server');
    return j;
  },
};

// Tests imported from paper and the paper-test reader (doc-scan, through our server). The admin sees every test;
// a family or a class its own (server/library.mjs). Needs the parent password of the last 15 minutes.
export const adminLib = {
  list: own => api('GET', own ? '/lib/mine?own=1' : '/lib/mine'),
  add: test => api('POST', '/lib/mine', { test }),
  save: (id, test) => api('PUT', `/lib/mine/${encodeURIComponent(id)}`, { test }),
  // test frames (khung đề): parts to make tests from
  frames: {
    list: () => api('GET', '/lib/frames'),
    add: frame => api('POST', '/lib/frames', { frame }),
    save: (id, frame) => api('PUT', `/lib/frames/${id}`, { frame }),
    remove: id => api('DELETE', `/lib/frames/${id}`),
  },
  hide: (id, hidden) => api('PATCH', `/lib/mine/${encodeURIComponent(id)}`, { hidden }),
  // 'ask' (rights: true), 'withdraw'; the admin: 'ok' / 'no'
  share: (id, share, rights, note) => api('PATCH', `/lib/mine/${encodeURIComponent(id)}`, { share, rights, note }),
  scanOk: () => api('GET', '/lib/scan'),
  job: id => api('GET', `/lib/scan/${id}`),
  // the file goes as it is (not JSON); the server sends it on to doc-scan
  async scan(file) {
    let r;
    try {
      r = await fetch(`/api/lib/scan?name=${encodeURIComponent(file.name)}`, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/octet-stream' }, body: file });
    } catch { throw new ApiError(0, 'offline'); }
    let json = {}; try { json = await r.json(); } catch { /* empty */ }
    if (!r.ok) throw new ApiError(r.status, json.error || 'server');
    return json;
  },
};

// Đợt 3: a family's kid joins a teacher's class with the class code; the teacher sees and marks that kid's tests
export const classes = {
  mine: () => api('GET', '/class'),                     // the teacher: { code, students }
  newCode: () => api('POST', '/class/code', {}),
  links: () => api('GET', '/links'),                    // a family: { links: [{ id, kid, cls, since }] }
  join: (kid, code) => api('POST', '/links', { kid, code }),
  leave: id => api('DELETE', `/links/${id}`),
  student: id => api('GET', `/links/kid/${id}`),        // the teacher: a linked kid's test results
  mark: (id, body) => api('POST', `/links/kid/${id}/mark`, body),
};
// the teacher's linked students, kept from the last look (names in the assign box and in 'given tests')
// Teachers' own courses (server/courses.mjs, THIET-KE-CHUONG-TRINH.md)
// A teacher's classes (THIET-KE-GIAO-VIEN.md): each has its code, students and the courses it uses
// Speaking level of each child (server/speak-level.mjs): parents, the class's teacher; a class's own level
export const speakLevels = {
  get: (kids, room) => api('GET', `/speak?kids=${kids.join(',')}${room ? `&room=${room}` : ''}`),
  set: (kid, level, pct) => api('POST', '/speak', { kid, level, pct }),
  dismiss: kid => api('POST', '/speak', { kid, dismiss: true }),
  setRoom: (room, level, pct) => api('POST', '/speak', { room, level, pct }),
};
// a child's English recordings, for the grown-up who listens again (THIET-KE-BAI-NOI.md section 3)
export const recordings = {
  list: kid => api('GET', `/audio?kid=${kid}`),
  mark: (id, mark) => api('POST', `/audio/${id}/mark`, { mark }),
  drop: id => api('DELETE', `/audio/${id}`),
};
export const rooms = {
  list: () => api('GET', '/rooms'),
  add: (name, grade) => api('POST', '/rooms', { name, grade }),
  save: (id, body) => api('PUT', `/rooms/${id}`, body),
  newCode: id => api('POST', `/rooms/${id}/code`, {}),
  remove: id => api('DELETE', `/rooms/${id}`),
  restore: id => api('POST', `/rooms/${id}/restore`, {}),   // a deleted class comes back
  // class 0 below: accounts the teacher made that are in no class
  // accounts the teacher gives students (THIET-KE-TO-CHUC.md): each answer carries a temporary password, shown once
  addStudents: (id, students) => api('POST', `/rooms/${id}/students`, { students }),
  resetPassword: (id, kid) => api('POST', `/rooms/${id}/students/${kid}/password`, {}),
  editStudent: (id, kid, body) => api('PATCH', `/rooms/${id}/students/${kid}`, body),
  removeStudent: (id, kid) => api('DELETE', `/rooms/${id}/students/${kid}`),
  move: (id, to, kids) => api('POST', `/rooms/${id}/move`, { to, kids }),
  ownAccount: (kid, body) => api('POST', `/kids/${kid}/account`, body),
};
// grade books of a class (server/grades.mjs, THIET-KE-SO-DIEM.md)
export const books = {
  list: room => api('GET', `/rooms/${room}/books`),
  add: (room, name, frame) => api('POST', `/rooms/${room}/books`, { name, frame }),
  get: id => api('GET', `/books/${id}`),
  save: (id, book) => api('PUT', `/books/${id}`, { book }),
  remove: id => api('DELETE', `/books/${id}`),
  scores: (id, changes) => api('PUT', `/books/${id}/scores`, { changes }),
  exams: id => api('GET', `/books/${id}/exams`),
  mine: () => api('GET', '/my-grades'),
  cols: () => api('GET', '/books'),
  link: (id, col, exam) => api('POST', `/books/${id}/link`, { col, exam }),
};
// a teacher's own grade frames (structure only), for new grade books
export const frames = {
  list: () => api('GET', '/frames'),
  add: (name, book, from) => api('POST', '/frames', { name, book, from }),
  get: id => api('GET', `/frames/${id}`),
  save: (id, book) => api('PUT', `/frames/${id}`, { book }),
  remove: id => api('DELETE', `/frames/${id}`),
};
// shared templates (khung chung): server/shared.mjs
export const shared = {
  list: kind => api('GET', `/shared?kind=${kind}`),
  mine: () => api('GET', '/shared/mine'),
  propose: b => api('POST', '/shared/propose', b),
  admin: () => api('GET', '/shared/admin'),
  act: (kind, id, action, extra = {}) => api('POST', `/shared/admin/${kind}/${encodeURIComponent(id)}`, { action, ...extra }),
  one: (kind, id, own) => api('GET', `/shared/admin/${kind}/${encodeURIComponent(id)}${own ? '?src=own' : ''}`),
};
export async function refreshMe() { applyMe(await api('GET', '/me')); }

export const courses = {
  visible: () => api('GET', '/courses'),                // what this account's kids play
  mine: () => api('GET', '/courses/mine'),              // the teacher's own (needs the parent password)
  add: course => api('POST', '/courses/mine', { course }),
  templates: () => api('GET', '/courses/templates'),
  fromTemplate: (template, name) => api('POST', '/courses/mine', { template, name }),
  copy: (id, name) => api('POST', '/courses/mine', { copy: id, name }),
  remove: id => api('DELETE', `/courses/mine/${id}`),
  save: (id, course) => api('PUT', `/courses/mine/${id}`, { course }),
  hide: (id, hidden) => api('PATCH', `/courses/mine/${id}`, { hidden }),
};
export const linked = { list: [] };

// Tests given to some kids (or every kid of a grade) by a parent or a teacher
export const assign = {
  list: () => api('GET', '/assign'),
  add: body => api('POST', '/assign', body),
  drop: id => api('DELETE', `/assign/${id}`),
};

// ── 'Who is online' for the admin: what this device shows, every minute while the page is open ──
let place = '', pinged = 0;
export function setPlace(text) {
  place = String(text || '').slice(0, 60);
  if (Date.now() - pinged > 20000) ping();
}
function ping() {
  if (!acct.user || document.hidden || viewing) return;
  pinged = Date.now();
  api('POST', '/ping', { place }).catch(() => { /* offline */ });
}

// Parent "erase progress": replaces the server copy instead of merging.
export async function resetKidOnServer() {
  const id = currentKid();
  if (id == null) return;
  const r = await api('PUT', `/kids/${id}/data`, { data: kidData(), replace: true });
  storeKid(id, r.data, false);
}

// ── Sync: a few seconds after each save, and when the network comes back ──
let timer = null, busy = false, again = false;
function schedule() { if (viewing) return; acct.pending = true; clearTimeout(timer); timer = setTimeout(sync, 3000); }
export async function sync() {
  const id = currentKid();
  if (id == null || !acct.user || viewing) return;
  const local = localKid(id);
  if (busy) { again = true; return; }
  busy = true;
  const dirty = !!local?.dirty;
  const sent = JSON.stringify(local?.data);
  try {
    // Nothing new here: still fetch, so stars and settings from another device arrive.
    const r = dirty ? await api('PUT', `/kids/${id}/data`, { data: local.data }) : await api('GET', `/kids/${id}/data`);
    if (currentKid() === id) {
      const changedMeanwhile = JSON.stringify(localKid(id)?.data) !== sent;
      if (changedMeanwhile) { again = true; return; } // the kid played meanwhile: send that first
      const changed = adopt(r.data);
      storeKid(id, kidData(), false);
      acct.pending = false;
      if (changed) window.dispatchEvent(new Event('dkp:synced'));
    }
    acct.syncedAt = Date.now();
  } catch (e) {
    if (e.status === 401) signedOut();
  } finally {
    busy = false;
    if (again) { again = false; schedule(); }
  }
}
function flush() { clearTimeout(timer); return sync(); }
// send now (a grown-up's marks: the Parents' Corner may lock before the usual few seconds are up)
export const syncNow = () => flush().catch(() => null);

setSaver(schedule);
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else sync(); });
  setInterval(() => sync(), 60000);
  setInterval(ping, 60000);
}
