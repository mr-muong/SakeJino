// Family account on the server (sakejino.com/api) + the kid who plays now.
// Works offline: progress is saved on the device first and sent to the server when the network is back.
import { state, useKid, noKid, kidData, adopt, localKid, storeKid, forgetKids, setSaver, currentKid, legacyProgress, clearLegacy } from './store.js';

const ACCT = 'dkp.acct';   // cached { user, kids, kidId } so the game opens without network
export const acct = { user: null, kids: [], kidId: null, parentUntil: 0, online: false, syncedAt: 0, pending: false };

const read = () => { try { return JSON.parse(localStorage.getItem(ACCT)) || {}; } catch { return {}; } };
const keep = () => { try { localStorage.setItem(ACCT, JSON.stringify({ user: acct.user, kids: acct.kids, kidId: acct.kidId })); } catch { /* ignore */ } };

export class ApiError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }

async function api(method, path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  let r;
  try {
    r = await fetch(`/api${path}`, {
      method, credentials: 'same-origin', signal: ctrl.signal,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    acct.online = false;
    throw new ApiError(0, 'offline');
  } finally { clearTimeout(timer); }
  acct.online = true;
  let json = {};
  try { json = await r.json(); } catch { /* empty */ }
  if (!r.ok) throw new ApiError(r.status, json.error || 'server');
  return json;
}

function applyMe(me) {
  acct.user = me.user;
  acct.kids = me.kids;
  acct.parentUntil = me.parentUntil || 0;
  if (!acct.kids.some(k => k.id === acct.kidId)) acct.kidId = null;
  keep();
}

function signedOut() {
  Object.assign(acct, { user: null, kids: [], kidId: null, parentUntil: 0 });
  forgetKids(); keep(); noKid();
}

// Called once when the page opens.
// The kid's profile (set by the parents) decides the age (look) and the grade, over any copy of the progress.
const profiled = (data, kid) => ({ ...data, age: kid?.age || data?.age, grade: kid?.grade || data?.grade });

export async function init() {
  Object.assign(acct, read());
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
    else acct.kidId = null;
  }
}

export async function login(username, password) {
  await api('POST', '/login', { username, password });
  applyMe(await api('GET', '/me'));
}
export async function register(invite, username, password) {
  await api('POST', '/register', { invite, username, password });
  applyMe(await api('GET', '/me'));
}
export async function logout() {
  await flush();
  try { await api('POST', '/logout', {}); } catch { /* still forget locally */ }
  signedOut();
}
export async function refresh() { applyMe(await api('GET', '/me')); }

// ── Parent unlock (password checked by the server, valid 15 minutes) ──
export const isParent = () => acct.parentUntil > Date.now() + 5000;
export async function unlockParent(password) {
  const r = await api('POST', '/parent', { password });
  acct.parentUntil = r.parentUntil;
}
export function lockParent() {
  if (!acct.parentUntil) return;
  acct.parentUntil = 0;
  api('POST', '/parent/lock', {}).catch(() => { /* offline: server unlock ends by itself in 15 min */ });
}
// Shared test board of all families (names and test scores only)
export async function getBoard(grade) { return api('GET', `/board?grade=${encodeURIComponent(grade)}`); }

export async function changePassword(password) { await api('POST', '/password', { password }); }

// ── Kids ──
export async function addKid({ name, age, grade, hero, pin, lang }) {
  const first = acct.kids.length === 0;
  const old = first ? legacyProgress() : null;     // progress from before accounts: give it to the first kid
  const data = { ...(old || {}), lang, age, grade, hero, name, settingsAt: Date.now() };
  const kid = await api('POST', '/kids', { name, age, grade, hero, pin, data });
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
export async function enterKid(id, pin = '', { asParent = false } = {}) {
  const kid = acct.kids.find(k => k.id === id);
  const local = localKid(id);
  const keepParent = asParent && isParent() ? acct.parentUntil : 0;
  if (currentKid() != null && currentKid() !== id) await flush(); // the kid who played until now: send their progress first
  try {
    const r = await api('POST', `/kids/${id}/enter`, keepParent ? { pin, asParent: true } : { pin });
    let data = r.data;
    if (local?.dirty) data = (await api('PUT', `/kids/${id}/data`, { data: local.data })).data;
    storeKid(id, data, false);
    useKid(id, profiled(data, r.kid), r.kid.name); // the profile's age picks the look, its grade the school
    acct.syncedAt = Date.now(); acct.pending = false;
  } catch (e) {
    if (e.status !== 0 || !local) throw e;
    useKid(id, profiled(local.data, kid), kid?.name);   // offline: play from the copy on this device
    acct.pending = !!local.dirty;
  }
  acct.kidId = id; acct.parentUntil = keepParent; keep();
}

export function leaveKid() {
  flush();
  acct.kidId = null; keep();
  noKid();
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
function schedule() { acct.pending = true; clearTimeout(timer); timer = setTimeout(sync, 3000); }
export async function sync() {
  const id = currentKid();
  if (id == null || !acct.user) return;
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

setSaver(schedule);
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else sync(); });
  setInterval(() => sync(), 60000);
}
