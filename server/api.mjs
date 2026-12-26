// JSON API under /api/ : family accounts (invite code), kid profiles, progress sync.
// Security: scrypt password hashes, random session tokens (only their SHA-256 is stored),
// HttpOnly SameSite cookies, Origin check on writes, a short pause after each wrong password or PIN.
// Parent-only actions need a fresh password check ("parent unlock", 15 minutes).
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { statSync, readdirSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { newId } from './db.mjs';
import { mergeProgress } from './merge.mjs';
import { createLibrary } from './library.mjs';
import { createPhotos, PHOTO_MB } from './photos.mjs';
import { createAudio } from './audio.mjs';
import { createSpeakLevels, cleanPct } from './speak-level.mjs';
import { createClasses } from './classes.mjs';
import { createCourses, courseTemplates } from './courses.mjs';
import { createGrades, builtinFrames } from './grades.mjs';
import { createShared } from './shared.mjs';
import { createSeasons } from './seasons.mjs';
import { makeDemo } from './demo.mjs';
import { createSystem } from './system.mjs';

const DAY = 86400000;
const SESSION_MS = 180 * DAY;
const PARENT_MS = 15 * 60000;
// the admin (Dev) account: no second password inside, so its sign-in is short (12 h, or 1 h without use)
const ADMIN_SESSION_MS = 12 * 3600000;
const ADMIN_IDLE_MS = 3600000;
const VIEW_MS = 2 * 3600000;   // one 'view as a kid' at most
const MAX_BODY = 256 * 1024;
const HEROES = new Set(['bip', 'rex', 'shark']);
const AGES = new Set(['mam', 'choi', 'la', 'cay', 'teen', 't15', 't17', 't19', 't21']);

const sha = s => createHash('sha256').update(s).digest('hex');

export function hashPassword(pw) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('hex')}$${scryptSync(pw, salt, 64).toString('hex')}`;
}
function checkPassword(pw, stored) {
  const [, salt, hash] = String(stored).split('$');
  if (!salt || !hash) return false;
  const got = scryptSync(pw, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(got, Buffer.from(hash, 'hex'));
}
function sameText(a, b) {
  const x = Buffer.from(sha(String(a))), y = Buffer.from(sha(String(b)));
  return timingSafeEqual(x, y);
}
const pinHash = (kidId, pin) => (pin ? sha(`dkp-pin:${kidId}:${pin}`) : '');

// A wrong password, invite or picture code answers after a short pause: no lock-out, but guessing by script is slow.
const WRONG_PAUSE_MS = 800;
const pause = () => new Promise(r => setTimeout(r, WRONG_PAUSE_MS));

class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new HttpError(status, code); };

const ONLINE_MS = 2 * 60000;   // seen in the last 2 minutes = online
const DEFAULT_MAX_KIDS = 4;
const DEFAULT_MAX_CLASS = 40;                     // students in a teacher's class
const SCAN_FAMILY = 10, SCAN_CLASS = 60;          // pages read from paper per day (the admin: no limit)
const KID_PW_TRIES = 5, KID_PW_WAIT_MS = 60000;   // a kid's text password: 5 wrong tries, then wait a minute

export function createApi({ db, config, dataDir = null, status = () => ({}), now = () => Date.now(), tts = null, asr = null }) {

  const q = {
    familyByName: db.prepare('SELECT * FROM families WHERE username = ?'),
    addFamily: db.prepare(`INSERT INTO families (id, username, pass, created) VALUES (${newId('families')}, ?, ?, ?)`),
    setPass: db.prepare('UPDATE families SET pass = ?, must_change = 0 WHERE id = ?'),
    // accounts a teacher makes for students (THIET-KE-TO-CHUC.md)
    addManaged: db.prepare(`INSERT INTO families (id, username, pass, created, role, created_by, must_change, student) VALUES (${newId('families')}, ?, ?, ?, 'family', ?, 1, 1)`),
    tempPass: db.prepare('UPDATE families SET pass = ?, must_change = 1 WHERE id = ?'),
    familyById: db.prepare('SELECT * FROM families WHERE id = ?'),
    dropAllSessions: db.prepare('DELETE FROM sessions WHERE family_id = ?'),
    setFullName: db.prepare('UPDATE kids SET full_name = ? WHERE id = ?'),
    moveKid: db.prepare('UPDATE kids SET family_id = ?, room_id = NULL WHERE id = ?'),
    movePhotos: db.prepare('UPDATE photos SET family_id = ? WHERE kid_id = ?'),
    moveAudio: db.prepare('UPDATE audio SET family_id = ? WHERE kid_id = ?'),
    renameKid: db.prepare('UPDATE kids SET name = ?, updated = ? WHERE id = ?'),
    dropFamily: db.prepare('DELETE FROM families WHERE id = ?'),
    dropAssigns: db.prepare('DELETE FROM assignments WHERE family_id = ?'),
    seenGuide: db.prepare('UPDATE families SET guide_seen = 1 WHERE id = ?'),
    setProfile: db.prepare('UPDATE families SET display_name = ?, gender = ? WHERE id = ?'),
    addSession: db.prepare('INSERT INTO sessions (token, family_id, created, expires, parent_until) VALUES (?, ?, ?, ?, ?)'),
    session: db.prepare('SELECT s.*, f.username, f.role, f.max_kids, f.scan_quota, f.display_name, f.gender, f.must_change, f.student, f.guide_seen FROM sessions s JOIN families f ON f.id = s.family_id WHERE s.token = ? AND s.expires > ?'),
    seen: db.prepare('UPDATE sessions SET seen = ? WHERE token = ?'),
    famSeen: db.prepare('UPDATE families SET seen = ? WHERE id = ?'),
    place: db.prepare('UPDATE sessions SET seen = ?, place = ? WHERE token = ?'),
    enterKid: db.prepare('UPDATE sessions SET kid_id = ?, kid_view = ?, seen = ? WHERE token = ?'),
    leaveView: db.prepare('UPDATE sessions SET kid_id = NULL, kid_view = 0 WHERE token = ? AND kid_view = 1'),
    familyById: db.prepare('SELECT * FROM families WHERE id = ?'),
    studentLinks: db.prepare('SELECT DISTINCT family_id, class_id FROM class_links WHERE removed = 0'),
    families: db.prepare(`SELECT f.id, f.username, f.role, f.max_kids, f.scan_quota, f.locked, f.created, f.seen, f.invite_id, f.student, f.created_by,
      (SELECT COUNT(*) FROM kids k WHERE k.family_id = f.id) AS kids FROM families f ORDER BY f.id`),
    famKids: db.prepare('SELECT id, family_id, name, grade, pin, updated FROM kids ORDER BY id'),
    // the admin's account lists: each teacher's classes, and the class a student's own account is in
    adminRooms: db.prepare('SELECT id, teacher_id, name, grade FROM classrooms WHERE removed = 0 ORDER BY teacher_id, grade, name'),
    adminStudentRooms: db.prepare(`SELECT l.family_id, r.id, r.name, r.grade FROM class_links l JOIN classrooms r ON r.id = l.room_id
      WHERE l.removed = 0 AND r.removed = 0 ORDER BY l.id`),
    online: db.prepare(`SELECT s.family_id, s.kid_id, s.kid_view, s.seen, s.place, f.username, f.role, k.name AS kid
      FROM sessions s JOIN families f ON f.id = s.family_id LEFT JOIN kids k ON k.id = s.kid_id AND k.family_id = s.family_id
      WHERE s.seen > ? AND f.role <> 'admin' AND s.view_by IS NULL ORDER BY s.seen DESC`),
    setMax: db.prepare('UPDATE families SET max_kids = ? WHERE id = ?'),
    setLocked: db.prepare('UPDATE families SET locked = ? WHERE id = ?'),
    dropFamilySessions: db.prepare('DELETE FROM sessions WHERE family_id = ?'),
    addFamilyInv: db.prepare(`INSERT INTO families (id, username, pass, created, invite_id, role) VALUES (${newId('families')}, ?, ?, ?, ?, ?)`),
    setStudent: db.prepare('UPDATE families SET student = 1 WHERE id = ?'),
    setScan: db.prepare('UPDATE families SET scan_quota = ? WHERE id = ?'),
    assigns: db.prepare('SELECT * FROM assignments WHERE family_id = ? AND removed = 0 ORDER BY created DESC'),
    addAssign: db.prepare('INSERT INTO assignments (family_id, exam_id, title, grade, subject, term, due, kids, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    dropAssign: db.prepare('UPDATE assignments SET removed = 1 WHERE id = ? AND family_id = ?'),
    invites: db.prepare('SELECT * FROM invites ORDER BY id DESC'),
    inviteByCode: db.prepare('SELECT * FROM invites WHERE code = ?'),
    addInvite: db.prepare('INSERT INTO invites (code, kind, max_uses, expires, note, created) VALUES (?, ?, ?, ?, ?, ?)'),
    useInvite: db.prepare('UPDATE invites SET used = used + 1 WHERE id = ? AND used < max_uses'),
    revokeInvite: db.prepare('UPDATE invites SET revoked = 1 WHERE id = ?'),
    getSetting: db.prepare('SELECT value FROM settings WHERE key = ?'),
    setSetting: db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
    unlock: db.prepare('UPDATE sessions SET parent_until = ? WHERE token = ?'),
    dropSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
    addView: db.prepare('INSERT INTO sessions (token, family_id, created, expires, parent_until, kid_id, view_by, view_of, seen) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)'),
    dropViews: db.prepare('DELETE FROM sessions WHERE view_of = ?'),
    kidAny: db.prepare('SELECT k.id, k.name, k.family_id, f.username FROM kids k JOIN families f ON f.id = k.family_id WHERE k.id = ?'),
    dropOtherSessions: db.prepare('DELETE FROM sessions WHERE family_id = ? AND token <> ?'),
    cleanSessions: db.prepare('DELETE FROM sessions WHERE expires < ?'),
    kids: db.prepare('SELECT id, name, full_name, hero, age, grade, pin, updated, room_id FROM kids WHERE family_id = ? ORDER BY id'),
    kid: db.prepare('SELECT * FROM kids WHERE id = ? AND family_id = ?'),
    countKids: db.prepare('SELECT COUNT(*) AS n FROM kids WHERE family_id = ?'),
    addKid: db.prepare(`INSERT INTO kids (id, family_id, name, hero, age, grade, data, updated, created) VALUES (${newId('kids')}, ?, ?, ?, ?, ?, ?, ?, ?)`),
    setPin: db.prepare('UPDATE kids SET pin = ? WHERE id = ?'),
    editKid: db.prepare('UPDATE kids SET name = ?, hero = ?, age = ?, grade = ?, updated = ? WHERE id = ?'),
    saveKid: db.prepare('UPDATE kids SET data = ?, hero = ?, age = ?, updated = ? WHERE id = ?'),
    dropKid: db.prepare('DELETE FROM kids WHERE id = ? AND family_id = ?'),
    allKids: db.prepare('SELECT k.id, k.family_id, k.name, k.grade, k.data, f.role FROM kids k JOIN families f ON f.id = k.family_id'),
  };

  // ── helpers ──
  const secure = req => req.headers['x-forwarded-proto'] === 'https' || !!req.socket.encrypted;
  function cookies(req) {
    const out = {};
    for (const part of String(req.headers.cookie || '').split(';')) {
      const i = part.indexOf('=');
      if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
  }
  function setCookie(res, req, value, maxAgeMs) {
    res.setHeader('Set-Cookie', `dkp_s=${value}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(maxAgeMs / 1000)}${secure(req) ? '; Secure' : ''}`);
  }
  async function body(req, max = MAX_BODY) {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) fail(415, 'json_only');
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > max) fail(413, 'too_big'); chunks.push(c); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { fail(400, 'bad_json'); }
  }
  function startSession(res, req, familyId) {
    const token = randomBytes(32).toString('base64url');
    const t = now();
    const ms = q.familyById.get(familyId)?.role === 'admin' ? ADMIN_SESSION_MS : SESSION_MS;
    q.addSession.run(sha(token), familyId, t, t + ms, t + PARENT_MS);
    q.seen.run(t, sha(token));
    setCookie(res, req, token, ms);
  }
  // the signed-in session (cookie); with the X-Dkp-View header: the admin's read-only look at a kid (see 'view' below)
  function own(req) {
    const token = cookies(req).dkp_s;
    if (!token) fail(401, 'login');
    const s = q.session.get(sha(token), now());
    if (!s || s.view_by) fail(401, 'login');
    const t = now();
    // the admin account opens everything without a second password: a short sign-in, closed after an hour without use
    if (s.role === 'admin' && t - Math.max(s.seen, s.created) > ADMIN_IDLE_MS) { q.dropViews.run(sha(token)); q.dropSession.run(sha(token)); fail(401, 'login'); }
    if (t - s.seen > 30000) { q.seen.run(t, sha(token)); if (s.role !== 'admin') q.famSeen.run(t, s.family_id); }  // for 'who is online'
    return { ...s, tokenHash: sha(token) };
  }
  function auth(req) {
    const s = own(req);
    const vt = req.headers['x-dkp-view'];
    if (!vt) return s;
    const v = q.session.get(sha(String(vt)), now());
    if (!v || s.role !== 'admin' || v.view_of !== s.tokenHash) fail(401, 'view_over');
    return { ...v, tokenHash: sha(String(vt)), viewOnly: true };
  }
  // A kid's way in: '' none, 'pic' picture PIN (3 pictures), 'text' own password (bigger kids, kept from brothers and sisters)
  const lockOf = k => (!k.pin ? 'none' : String(k.pin).startsWith('scrypt$') ? 'text' : 'pic');
  const admin = s => { if (s.role !== 'admin') fail(403, 'admin'); parent(s); };
  const setting = (key, fallback) => { const r = q.getSetting.get(key); return r ? r.value : fallback; };
  // the admin (Dev) account has no kids (THIET-KE-QUAN-TRI.md): it tries the kids' side with 'view as a kid'
  const maxKids = f => (f.role === 'admin' ? 0 : Number(f.max_kids)
    || (f.role === 'class' ? Number(setting('defaultMaxClass', DEFAULT_MAX_CLASS)) || DEFAULT_MAX_CLASS
      : Number(setting('defaultMaxKids', DEFAULT_MAX_KIDS)) || DEFAULT_MAX_KIDS));
  // pages a day from paper tests: null = no limit (the admin), 0 = none
  const scanQuota = f => (f.role === 'admin' ? null : f.scan_quota ?? Number(setting(f.role === 'class' ? 'scanClass' : 'scanFamily', f.role === 'class' ? SCAN_CLASS : SCAN_FAMILY)));
  // wrong kid passwords: in memory, per kid
  const kidTries = new Map();
  function kidWait(id) { const r = kidTries.get(id); if (r && r.n >= KID_PW_TRIES && now() < r.until) fail(429, 'wait'); }
  function kidWrong(id) {
    const r = kidTries.get(id) && now() < kidTries.get(id).until ? kidTries.get(id) : { n: 0, until: 0 };
    r.n++; r.until = now() + KID_PW_WAIT_MS; kidTries.set(id, r);
  }
  // the grown-up's password again for the parents' corner; a teacher's account is the teacher's own (THIET-KE-TO-CHUC.md)
  const parent = s => { if (s.viewOnly ? s.role !== 'class' && !s.student : s.role !== 'class' && s.role !== 'admin' && !s.student && s.parent_until < now()) fail(403, 'parent'); };
  function kidOf(s, id) {
    const k = q.kid.get(+id, s.family_id);
    if (!k) fail(404, 'no_kid');
    return k;
  }
  const kidView = k => ({ id: k.id, name: k.name, fullName: k.full_name || '', hero: k.hero, age: k.age, grade: k.grade, hasPin: !!k.pin, lock: lockOf(k), updated: k.updated, room: k.room_id ?? null });
  const me = s => ({ user: { username: s.username, role: s.role, maxKids: maxKids(s), scanQuota: scanQuota(s), name: s.display_name || '', gender: s.gender || '', mustChange: !!s.must_change, student: !!s.student,
    ...(s.role === 'family' && !s.student && !s.viewOnly && !s.guide_seen ? { guideNew: true } : {}), ...(s.viewOnly ? { view: true } : {}) },
    parentUntil: s.parent_until, kids: q.kids.all(s.family_id).map(kidView), ...(s.role === 'class' ? { rooms: classes.roomList(s.family_id), loose: classes.looseCount(s.family_id) } : {}) });

  // ── validation ──
  const username = v => { const u = String(v || '').trim().toLowerCase(); if (!/^[a-z0-9._-]{3,32}$/.test(u)) fail(400, 'bad_username'); return u; };
  const password = v => { const p = String(v || ''); if (p.length < 8 || p.length > 200) fail(400, 'bad_password'); return p; };
  const kidName = v => { const n = String(v || '').trim().slice(0, 24); if (!n) fail(400, 'bad_name'); return n; };
  const fullName = v => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  // 'Nguyễn Văn An' → 'annv' (given name + first letters of the others), then annv2, annv3... if taken
  const plain = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  function autoUsername(full) {
    const w = plain(full).split(/[^a-z0-9]+/).filter(Boolean);
    let base = w.length ? (w[w.length - 1] + w.slice(0, -1).map(x => x[0]).join('')).slice(0, 24) : 'hs';
    if (base.length < 3) base = (base + 'hs').slice(0, 3);
    for (let i = 1; i < 1000; i++) { const u = i === 1 ? base : `${base}${i}`; if (!q.familyByName.get(u)) return u; }
    return `${base}${randomBytes(3).toString('hex')}`;
  }
  // easy to read and type: two syllables + four digits ('bami4827')
  function tempPassword() {
    const c = 'bcdghklmnprstvx', v = 'aeiou', r = randomBytes(8);
    return c[r[0] % 15] + v[r[1] % 5] + c[r[2] % 15] + v[r[3] % 5] + String(r.readUInt32BE(4) % 10000).padStart(4, '0');
  }
  const ageFor = g => (g >= 13 ? 't19' : g >= 11 ? 't17' : g >= 9 ? 't15' : g >= 7 ? 'teen' : g >= 5 ? 'cay' : g >= 3 ? 'la' : g >= 1 ? 'choi' : 'mam');
  const pinText = v => { const p = String(v ?? ''); if (p && !/^[0-8]{3}$/.test(p)) fail(400, 'bad_pin'); return p; };
  const kidPassword = v => { const p = String(v ?? ''); if (p.length < 6 || p.length > 64) fail(400, 'bad_kidpw_len'); return p; };
  // the stored lock from a request: { password } = text password, { pin } = picture PIN ('' = none)
  const lockFrom = (id, b) => (b.password !== undefined && b.password !== null ? hashPassword(kidPassword(b.password)) : pinHash(id, pinText(b.pin)));
  const hero = v => (HEROES.has(v) ? v : 'bip');
  const age = v => (AGES.has(v) ? v : 'choi');
  const grade = v => (Number.isInteger(+v) && +v >= 0 && +v <= 13 ? +v : 2); // 0 preschool, 1-12, 13 = university student
  // what the profile decides, put into the progress the device gets (the profile wins over any copy)
  const fromProfile = (d, k) => ({ ...d, age: k.age, grade: k.grade });
  function progress(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(400, 'bad_data');
    if (JSON.stringify(v).length > 200000) fail(413, 'too_big');
    return v;
  }

  // ── shared test board: every kid's test scores, for all families (a parent can keep a kid off it: data.boardOff) ──
  // Only names and scores leave the server: no family name, no other progress. Rebuilt at most every 30 seconds.
  let board = null;
  // grade of a test from its id: generated 'h2-…', class tests '2c6-…'
  const examGrade = (id, fallback) => Number((/^h?(\d)/.exec(id) || [])[1]) || fallback || 2;
  function buildBoard() {
    const kids = [], exams = {}, test = new Set();   // test: kids of the admin (Dev) account, shown only to that account
    for (const k of q.allKids.all()) {
      if (k.role === 'admin') test.add(k.id);
      let d; try { d = JSON.parse(k.data); } catch { continue; }
      if (!d || d.boardOff === true || !d.exams || typeof d.exams !== 'object') continue;
      // one row per kid and per grade of the tests: a kid moved up a grade keeps the old results on the old grade's board
      const rows = new Map();
      const rowOf = g => rows.get(g) || rows.set(g, { id: k.id, family: k.family_id, name: String(k.name).slice(0, 24), grade: g, g: 0, s: 0, b: 0, total: 0, tests: 0 }).get(g);
      for (const [id, r] of Object.entries(d.exams).slice(0, 300)) {
        if (!/^[\w-]{1,40}$/.test(id) || !r || typeof r !== 'object' || !Number.isFinite(r.best) || !r.name) continue;
        const eg = examGrade(id, k.grade), row = rowOf(eg);
        const best = Math.max(0, Math.min(10, r.best)), sec = Number.isFinite(r.bestSec) ? r.bestSec : Number.isFinite(r.sec) ? r.sec : 0;
        row.tests++; row.total += best;
        if (best >= 9) row.g++; else if (best >= 7) row.s++; else if (best >= 5) row.b++;
        const ex = exams[id] || (exams[id] = { grade: eg, name: String(r.name).slice(0, 60), subject: String(r.subject || '').slice(0, 8), term: Number(r.term) || 0, rows: [] });
        ex.rows.push({ id: k.id, family: k.family_id, best, sec: Math.max(0, Math.round(sec)), tries: Number(r.tries) || 1 });
      }
      kids.push(...rows.values());
    }
    kids.sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b || b.total - a.total || a.name.localeCompare(b.name));
    for (const ex of Object.values(exams)) ex.rows.sort((a, b) => b.best - a.best || a.sec - b.sec);
    return { at: now(), kids, exams, test };
  }
  function boardFor(s, grade) {
    if (!board || now() - board.at > 30000) board = buildBoard();
    const names = new Map(board.kids.map(k => [k.id, k.name]));
    const mine = id => board.kids.find(k => k.id === id)?.family === s.family_id;
    const shown = r => !board.test.has(r.id) || mine(r.id);   // the Dev's test kids stay off the other families' board
    const kids = board.kids.filter(k => k.grade === grade && shown(k));
    const view = r => ({ name: names.get(r.id), mine: mine(r.id), ...(mine(r.id) ? { kid: r.id } : {}) });
    return {
      kids: kids.map(({ id, family, grade: _g, ...k }) => ({ ...k, ...view({ id }) })),
      exams: Object.fromEntries(Object.entries(board.exams).filter(([id, ex]) => ex.grade === grade && library.seenBy(id, s.family_id))
        .map(([id, { grade: _g, ...ex }]) => [id, { ...ex, rows: ex.rows.filter(shown).slice(0, 50).map(r => ({ ...view(r), best: r.best, sec: r.sec, tries: r.tries })) }])),
    };
  }

  // ── routes ──
  const routes = {
    'GET /api/board': async req => {
      const s = auth(req);
      const grade = Number(new URL(req.url, 'http://x').searchParams.get('grade')) || 2;
      return boardFor(s, grade);
    },
    // ── assigned tests (a parent or a teacher gives a test to some kids, or to every kid of a grade) ──
    'GET /api/assign': async req => {
      const s = auth(req);
      return { assigned: assignedTo(s) };
    },
    'POST /api/assign': async req => {
      const s = auth(req); parent(s);
      const b = await body(req);
      const examId = String(b.examId || '');
      if (!/^[\w-]{1,40}$/.test(examId) || !library.canAssign(examId, s.family_id)) fail(400, 'bad_assign');
      const title = String(b.title || '').trim().slice(0, 80) || examId;
      const grade = count(b.grade, 1, 13), days = count(b.days ?? 0, 0, 60), term = count(b.term ?? 0, 0, 2);
      const mine = new Set([...q.kids.all(s.family_id).map(k => k.id), ...(s.role === 'class' ? classes.studentIds(s.family_id) : [])]);
      const kids = Array.isArray(b.kids) ? [...new Set(b.kids.map(Number))].filter(id => mine.has(id)) : [];
      if (Array.isArray(b.kids) && b.kids.length && !kids.length) fail(400, 'bad_assign');
      if (q.assigns.all(s.family_id).length >= 200) fail(400, 'too_many');
      q.addAssign.run(s.family_id, examId, title, grade, String(b.subject || '').slice(0, 8), term, days ? now() + days * DAY : 0, kids.join(','), now());
      return { assigned: assignedTo(s) };
    },
    'POST /api/register': async (req, res) => {
      const b = await body(req);
      const code = String(b.invite || '').trim().toLowerCase();
      // an invite made on the admin page (uses left, not expired, not revoked), or the old shared code while it is on
      const inv = code ? q.inviteByCode.get(code) : null;
      const invOk = inv && !inv.revoked && inv.used < inv.max_uses && (!inv.expires || inv.expires > now()) && ['family', 'class'].includes(inv.kind);
      const legacyOk = !invOk && config.inviteCode && setting('legacyInviteOff', '0') !== '1'
        && sameText(code, String(config.inviteCode).toLowerCase());
      if (!invOk && !legacyOk) { await pause(); fail(403, 'bad_invite'); }
      const u = username(b.username), p = password(b.password);
      if (q.familyByName.get(u)) fail(409, 'taken');
      if (invOk && !q.useInvite.run(inv.id).changes) fail(403, 'bad_invite');
      // a teacher's invite makes a class account (same pages, students instead of children)
      const r = q.addFamilyInv.run(u, hashPassword(p), now(), invOk ? inv.id : null, invOk && inv.kind === 'class' ? 'class' : 'family');
      startSession(res, req, Number(r.lastInsertRowid));
      return { ok: true };
    },
    // a student signs up with a class code (no invite): an account of their own with one profile, in that class
    'POST /api/register-class': async (req, res) => {
      const b = await body(req);
      const room = await classes.signupRoom(b.code);
      const u = username(b.username), p = password(b.password), name = kidName(b.name);
      if (q.familyByName.get(u)) fail(409, 'taken');
      const t = now();
      const fam = Number(q.addFamilyInv.run(u, hashPassword(p), t, null, 'family').lastInsertRowid);
      q.setStudent.run(fam);
      // the age group that fits the class's grade (a student can change it later)
      const g = grade(room.grade), a = ageFor(g);
      const kid = Number(q.addKid.run(fam, name, hero(b.hero), age(b.age || a), g, JSON.stringify({ grade: g }), t, t).lastInsertRowid);
      classes.join(room, kid, fam);
      startSession(res, req, fam);
      return { ok: true };
    },
    'POST /api/login': async (req, res) => {
      const b = await body(req);
      const f = q.familyByName.get(String(b.username || '').trim().toLowerCase());
      if (!f || !checkPassword(String(b.password || ''), f.pass)) { await pause(); fail(401, 'bad_login'); }
      if (f.locked) fail(403, 'locked');
      q.cleanSessions.run(now());
      startSession(res, req, f.id);
      return { ok: true };
    },
    'POST /api/logout': async (req, res) => {
      const token = cookies(req).dkp_s;
      if (token) { q.dropViews.run(sha(token)); q.dropSession.run(sha(token)); }
      setCookie(res, req, '', 0);
      return { ok: true };
    },
    'GET /api/me': async req => me(auth(req)),
    // The admin looks at any kid exactly as the kid sees it (menus, subjects, tests), read-only.
    // The admin password again each time; the view is a session of the kid's family that only reads, tied to this admin session.
    'POST /api/admin/view': async req => {
      const s = own(req); if (s.role !== 'admin') fail(403, 'admin');
      // no password again: the admin account has no kids, so nobody but the admin is on it (THIET-KE-QUAN-TRI.md)
      const b = await body(req);
      const k = q.kidAny.get(Number(b.kid));
      if (!k) fail(404, 'no_kid');
      q.dropViews.run(s.tokenHash);   // one view at a time
      const token = randomBytes(32).toString('base64url'), t = now();
      q.addView.run(sha(token), k.family_id, t, Math.min(t + VIEW_MS, s.expires), k.id, s.family_id, s.tokenHash, t);
      return { token, kid: k.id, name: k.name, family: k.username };
    },
    'POST /api/admin/view/end': async req => { const s = own(req); q.dropViews.run(s.tokenHash); return { ok: true }; },
    'POST /api/parent': async req => {
      const s = auth(req);
      const b = await body(req);
      const f = q.familyByName.get(s.username);
      if (!checkPassword(String(b.password || ''), f.pass)) { await pause(); fail(401, 'bad_password'); }
      const until = now() + PARENT_MS;
      q.unlock.run(until, s.tokenHash);
      return { ok: true, parentUntil: until };
    },
    // Lock the parent corner again (a child starts playing, or the parent leaves the corner)
    'POST /api/parent/lock': async req => {
      const s = auth(req);
      q.unlock.run(0, s.tokenHash);
      q.leaveView.run(s.tokenHash);   // a parent who looked at a password kid: that kid is closed on this device
      return { ok: true };
    },
    // What this device shows now, for the admin's 'who is online' (sent every minute while the page is open)
    'POST /api/ping': async req => {
      const s = auth(req);
      const b = await body(req);
      q.place.run(now(), String(b.place || '').replace(/[\u0000-\u001f]/g, '').slice(0, 60), s.tokenHash);
      return { ok: true };
    },
    'POST /api/password': async req => {
      const s = auth(req); parent(s);
      const b = await body(req);
      q.setPass.run(hashPassword(password(b.password)), s.family_id);
      q.dropOtherSessions.run(s.family_id, s.tokenHash); // other devices must log in again
      return { ok: true };
    },
    // the user guide has opened by itself (js/guide.js): not again on any device
    'POST /api/guide-seen': async req => { const s = auth(req); if (!s.viewOnly) q.seenGuide.run(s.family_id); return { ok: true }; },
    // the grown-up's name and gender, for the greeting ('Chào cô Lan', 'Chào mẹ Hoa')
    'PUT /api/profile': async req => {
      const s = auth(req); parent(s);
      const b = await body(req);
      const name = String(b.name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
      const gender = ['f', 'm'].includes(b.gender) ? b.gender : '';
      q.setProfile.run(name, gender, s.family_id);
      return { ok: true, name, gender };
    },
    'POST /api/kids': async req => {
      const s = auth(req); parent(s);
      if (s.role === 'admin') fail(403, 'admin_no_kids');
      const b = await body(req);
      if (q.countKids.get(s.family_id).n >= maxKids(s)) fail(400, 'too_many');
      const data = b.data ? progress(b.data) : {};
      const t = now();
      const r = q.addKid.run(s.family_id, kidName(b.name), hero(b.hero), age(b.age), grade(b.grade), JSON.stringify({ ...data, grade: grade(b.grade) }), t, t);
      const id = Number(r.lastInsertRowid);
      q.setPin.run(lockFrom(id, b), id);
      if (b.room) classes.setKidRoom(s, id, b.room);   // a teacher's student: its class
      return kidView(q.kid.get(id, s.family_id));
    },
  };

  // the tests given to this account's kids: its own, and (đợt 3) those of the classes its kids are linked to
  // (a class test for 'every kid of a grade' reaches a linked kid of that grade; it comes with that kid's id)
  function assignedTo(s) {
    const own = q.assigns.all(s.family_id).map(assignView);
    if (s.role === 'class') return own;
    const kids = new Map(q.kids.all(s.family_id).map(k => [k.id, k]));
    const out = [...own];
    for (const { kid_id: kid, class_id: cls } of classes.kidsIn(s.family_id)) {
      for (const a of q.assigns.all(cls).map(assignView)) {
        if (a.kids.length ? !a.kids.includes(kid) : kids.get(kid)?.grade !== a.grade) continue;
        out.push({ ...a, kids: [kid], fromClass: true });
      }
    }
    return out;
  }
  const assignView = a => ({ id: a.id, examId: a.exam_id, title: a.title, grade: a.grade, subject: a.subject, term: a.term,
    due: a.due, kids: a.kids ? a.kids.split(',').map(Number) : [], created: a.created });

  // ── admin (Dev) page: needs the admin account and a fresh password (15 minutes) ──
  const inviteView = i => ({ id: i.id, code: i.code, kind: i.kind, maxUses: i.max_uses, used: i.used, expires: i.expires,
    note: i.note, created: i.created, state: i.revoked ? 'revoked' : i.used >= i.max_uses ? 'used' : i.expires && i.expires <= now() ? 'expired' : 'open' });
  function serverInfo() {
    const out = { ...status(), templates: courseTemplates().length };
    if (!dataDir) return out;
    const ph = photos.usage(); out.photos = ph.n; out.photoBytes = ph.bytes;
    try { out.dbBytes = ['dkp.db', 'dkp.db-wal'].reduce((n, f) => { try { return n + statSync(join(dataDir, f)).size; } catch { return n; } }, 0); } catch { /* ignore */ }
    try {
      const files = readdirSync(join(dataDir, 'backups')).filter(f => /^dkp-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
      out.backups = files.length; out.lastBackup = files.at(-1)?.slice(4, 14) || '';
    } catch { /* ignore */ }
    try { const f = statfsSync(dataDir); out.diskFree = f.bavail * f.bsize; out.diskSize = f.blocks * f.bsize; } catch { /* old Node */ }
    return out;
  }
  function overview() {
    const t = now();
    const kidsBy = new Map();
    for (const k of q.famKids.all()) {
      if (!kidsBy.has(k.family_id)) kidsBy.set(k.family_id, []);
      kidsBy.get(k.family_id).push({ id: k.id, name: k.name, grade: k.grade, lock: lockOf(k), updated: k.updated });
    }
    const online = q.online.all(t - ONLINE_MS);
    const photoUse = photos.usage().byFamily;
    // the admin account itself is not listed (it has no kids and is not a family)
    // a student's own account sits under the class of its teacher (the teacher made it, or the student signed up with its code)
    const linkTo = new Map(q.studentLinks.all().map(l => [l.family_id, l.class_id]));
    const teacherOf = f => (f.student ? f.created_by || linkTo.get(f.id) || null : null);
    const all = q.families.all().filter(f => f.role !== 'admin');
    const classIds = new Set(all.filter(f => f.role === 'class').map(f => f.id));
    const roomsBy = new Map();
    for (const r of q.adminRooms.all()) {
      if (!roomsBy.has(r.teacher_id)) roomsBy.set(r.teacher_id, []);
      roomsBy.get(r.teacher_id).push({ id: r.id, name: r.name, grade: r.grade });
    }
    const roomOf = new Map();
    for (const r of q.adminStudentRooms.all()) if (!roomOf.has(r.family_id)) roomOf.set(r.family_id, { id: r.id, name: r.name, grade: r.grade });
    const families = all.map(f => ({
      id: f.id, username: f.username, role: f.role, created: f.created, seen: f.seen, locked: !!f.locked,
      maxKids: f.role === 'admin' ? 0 : maxKids(f), ownMax: f.max_kids || null, kids: kidsBy.get(f.id) || [], invite: f.invite_id,
      scanQuota: scanQuota(f), ownScan: f.scan_quota ?? null, photoBytes: photoUse.get(f.id) || 0,
      devices: online.filter(o => o.family_id === f.id).length, teacher: teacherOf(f),
      ...(f.role === 'class' ? { rooms: roomsBy.get(f.id) || [] } : {}), ...(f.student ? { room: roomOf.get(f.id) || null } : {}),
    }));
    for (const f of families) if (f.role === 'class') f.students = families.filter(x => x.teacher === f.id && classIds.has(x.teacher));
    const top = families.filter(f => !(f.teacher && classIds.has(f.teacher)));
    return {
      now: t, families: top,
      // one line per device seen in the last 2 minutes: who (kid or parent) and what it shows
      online: online.map(o => ({ family: o.username, role: o.role, kid: o.kid && !o.kid_view ? o.kid : null, parentView: !!o.kid_view, place: o.place, seen: o.seen })),
      invites: q.invites.all().map(inviteView),
      shareAsks: library.requests(),
      sharedAsks: shared.asking(),
      settings: { defaultMaxKids: Number(setting('defaultMaxKids', DEFAULT_MAX_KIDS)), defaultMaxClass: Number(setting('defaultMaxClass', DEFAULT_MAX_CLASS)),
        scanFamily: Number(setting('scanFamily', SCAN_FAMILY)), scanClass: Number(setting('scanClass', SCAN_CLASS)),
        photoMB: Number(setting('photoMB', PHOTO_MB)),
        speakLevel: speakLevels.site().level, speakPct: speakLevels.site().pct,
        legacyInvite: config.inviteCode ? setting('legacyInviteOff', '0') !== '1' : null },
      server: serverInfo(),
    };
  }
  const count = (v, lo, hi) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) fail(400, 'bad_number'); return n; };
  Object.assign(routes, {
    'GET /api/admin': async req => { admin(auth(req)); return overview(); },
    'POST /api/admin/settings': async req => {
      admin(auth(req));
      const b = await body(req);
      if (b.defaultMaxKids !== undefined) q.setSetting.run('defaultMaxKids', String(count(b.defaultMaxKids, 1, 40)));
      if (b.defaultMaxClass !== undefined) q.setSetting.run('defaultMaxClass', String(count(b.defaultMaxClass, 1, 60)));
      if (b.scanFamily !== undefined) q.setSetting.run('scanFamily', String(count(b.scanFamily, 0, 500)));
      if (b.scanClass !== undefined) q.setSetting.run('scanClass', String(count(b.scanClass, 0, 500)));
      if (b.photoMB !== undefined) q.setSetting.run('photoMB', String(count(b.photoMB, 10, 2000)));
      if (b.speakLevel !== undefined) q.setSetting.run('speakLevel', String(count(b.speakLevel, 1, 5)));
      if (b.speakPct !== undefined) q.setSetting.run('speakPct', String(cleanPct(b.speakPct)));
      if (b.legacyInvite !== undefined) q.setSetting.run('legacyInviteOff', b.legacyInvite ? '0' : '1');
      return overview();
    },
    'POST /api/admin/invites': async req => {
      admin(auth(req));
      const b = await body(req);
      const a = randomBytes(6).toString('hex');
      const code = `${a.slice(0, 4)}-${a.slice(4, 8)}-${a.slice(8)}`;
      const days = count(b.days ?? 30, 0, 365);
      q.addInvite.run(code, b.kind === 'class' ? 'class' : 'family', count(b.maxUses ?? 1, 1, 100), days ? now() + days * DAY : 0, String(b.note || '').slice(0, 60), now());
      return inviteView(q.inviteByCode.get(code));
    },
  });
  async function adminRoute(req, what, id, action) {
    const s = auth(req); admin(s);
    if (what === 'invites' && req.method === 'DELETE' && !action) { q.revokeInvite.run(id); return { ok: true }; }
    if (what !== 'families') fail(404, 'not_found');
    const f = q.familyById.get(id);
    if (!f) fail(404, 'no_family');
    if (!action && req.method === 'PATCH') {
      const b = await body(req);
      if (b.maxKids !== undefined) q.setMax.run(b.maxKids === null ? null : count(b.maxKids, 1, 60), id);
      if (b.scanQuota !== undefined) q.setScan.run(b.scanQuota === null ? null : count(b.scanQuota, 0, 500), id);
      if (b.locked !== undefined) {
        if (f.id === s.family_id) fail(400, 'self');   // the admin cannot lock themself out
        q.setLocked.run(b.locked ? 1 : 0, id);
        if (b.locked) q.dropFamilySessions.run(id);    // every device of that family is signed out now
      }
      return overview();
    }
    // delete a family's (or a student's) account for good: profiles, progress, photos, recordings, its own tests. The admin
    // types the username again (checked here too). Teacher accounts are not deleted here: classes and students hang on them.
    if (!action && req.method === 'DELETE') {
      if (f.role !== 'family') fail(400, 'not_family_account');
      if (String((await body(req)).confirm || '').trim().toLowerCase() !== f.username.toLowerCase()) fail(400, 'confirm_name');
      const kids = q.kids.all(id);
      db.exec('BEGIN');
      try {
        for (const k of kids) { classes.dropKid(k.id); db.prepare('DELETE FROM grades WHERE kid_id = ?').run(k.id); }
        q.dropAssigns.run(id);
        library.dropFamily(id);
        q.dropFamily.run(id);   // its kids and sessions go with it
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      for (const k of kids) { photos.dropKid(k.id); audio.dropKid(k.id); }   // rows and files
      return overview();
    }
    // a new password for a parent who forgot theirs: shown once to the admin, every device signs in again
    if (action === 'password' && req.method === 'POST') {
      if (f.role === 'admin') fail(400, 'self');
      const pw = randomBytes(9).toString('base64url');
      q.setPass.run(hashPassword(pw), id);
      q.dropFamilySessions.run(id);
      return { password: pw };
    }
    fail(404, 'not_found');
  }

  // Routes with a kid id: /api/kids/:id[/enter|/data|/password]
  async function kidRoute(req, res, id, action) {
    const s = auth(req);
    const k = kidOf(s, id);
    const m = req.method;
    const text = lockOf(k) === 'text';
    // a kid with a text password: only the device where that kid entered (or the unlocked parent) reads and writes the progress
    const mine = () => s.kid_id === k.id && (!s.kid_view || s.parent_until >= now());
    if (text && action === 'data' && !mine() && s.parent_until < now() && !(s.viewOnly && s.kid_id === k.id)) fail(403, 'kid_locked');
    if (!action && m === 'PATCH') {
      parent(s);
      const b = await body(req);
      q.editKid.run(b.name !== undefined ? kidName(b.name) : k.name, b.hero !== undefined ? hero(b.hero) : k.hero,
        b.age !== undefined ? age(b.age) : k.age, b.grade !== undefined ? grade(b.grade) : k.grade, now(), k.id);
      // the profile is the source of the age and character: write them into the progress too, as the newest settings,
      // so an older copy on a device cannot bring the old look back when it syncs
      if (b.age !== undefined || b.hero !== undefined || b.grade !== undefined) {
        const e = q.kid.get(k.id, s.family_id), d = JSON.parse(e.data), t = now();
        Object.assign(d, { age: e.age, grade: e.grade, hero: e.hero, settingsAt: Math.max(Number(d.settingsAt) || 0, Date.now()) });
        q.saveKid.run(JSON.stringify(d), e.hero, e.age, t, k.id);
      }
      if (b.pin !== undefined || b.password !== undefined) q.setPin.run(lockFrom(k.id, b), k.id);
      if (b.room !== undefined) classes.setKidRoom(s, k.id, b.room);
      if (b.fullName !== undefined) q.setFullName.run(fullName(b.fullName), k.id);
      board = null; // the name or grade on the board may have changed
      return kidView(q.kid.get(k.id, s.family_id));
    }
    if (!action && m === 'DELETE') { parent(s); q.dropKid.run(k.id, s.family_id); photos.dropKid(k.id); audio.dropKid(k.id); classes.dropKid(k.id); return { ok: true }; }
    if (action === 'enter' && m === 'POST') {
      const b = await body(req);
      // A parent who unlocked the corner (checked here, never trusted from the client) switches kids there:
      // no picture PIN, and the unlock stays as it is (not extended). Otherwise exactly as for a child.
      const asParent = b.asParent === true && s.parent_until >= now();
      if (s.viewOnly) {
        if (s.kid_id !== k.id) fail(403, 'view_only');
        return { kid: kidView(k), data: fromProfile(JSON.parse(k.data), k), updated: k.updated, view: false };
      }
      if (text && !asParent) {
        kidWait(k.id);
        if (!checkPassword(String(b.password || ''), k.pin)) { kidWrong(k.id); await pause(); fail(401, 'bad_kidpw'); }
        kidTries.delete(k.id);
      } else if (k.pin && !asParent) {
        if (!sameText(pinHash(k.id, pinText(b.pin)), k.pin)) { await pause(); fail(401, 'bad_pin'); }
      }
      if (!asParent) q.unlock.run(0, s.tokenHash); // a child is playing now: parent corner needs the password again
      // the parent may look at a password kid from the corner (view), which ends when the corner locks
      q.enterKid.run(k.id, asParent && text ? 1 : 0, now(), s.tokenHash);
      return { kid: kidView(k), data: fromProfile(JSON.parse(k.data), k), updated: k.updated, view: asParent && text };
    }
    // the kid changes their own text password (needs the old one)
    if (action === 'password' && m === 'POST') {
      if (!text || !mine() || s.kid_view) fail(403, 'kid_locked');
      const b = await body(req);
      kidWait(k.id);
      if (!checkPassword(String(b.old || ''), k.pin)) { kidWrong(k.id); await pause(); fail(401, 'bad_kidpw'); }
      q.setPin.run(hashPassword(kidPassword(b.password)), k.id);
      return { ok: true };
    }
    if (action === 'data' && m === 'GET') return { data: fromProfile(JSON.parse(k.data), k), updated: k.updated };
    if (action === 'data' && m === 'PUT') {
      const b = await body(req);
      if (b.replace) parent(s); // parent erases progress: overwrite instead of merging
      const merged = b.replace ? progress(b.data) : mergeProgress(JSON.parse(k.data), progress(b.data));
      const t = now();
      Object.assign(merged, fromProfile({}, k)); // age and grade are set in the kid's profile only (Parents' Corner → Edit profile)
      q.saveKid.run(JSON.stringify(merged), hero(merged.hero ?? k.hero), k.age, t, k.id);
      board = null; // scores may have changed
      return { data: merged, updated: t };
    }
    fail(404, 'not_found');
  }

  // a kid of this account whose photos this device may send: a kid with a text password only from its own device
  // (or the unlocked parent), as for its progress
  function kidFor(s, id) {
    const k = kidOf(s, id);
    if (lockOf(k) === 'text' && !(s.kid_id === k.id && !s.kid_view) && s.parent_until < now()) fail(403, 'kid_locked');
    return k;
  }
  const classes = createClasses({ db, now, auth, parent, fail, body, pause, maxKids, changed: () => { board = null; } });
  // shared templates (frames and courses): built-in ones + the ones the admin approved
  const shared = createShared({ db, now, auth, fail, body,
    builtins: { frame: builtinFrames, course: () => courseTemplates().map(t => ({ id: t.id, name: t.name, note: t.note || '', data: t.course })) } });
  const grades = createGrades({ db, now, auth, fail, body, classes, shared });

  // ── a teacher gives students their own accounts (THIET-KE-TO-CHUC.md) ──
  const slip = (fam, kid, pw) => ({ username: fam.username, password: pw, name: kid.name, fullName: kid.full_name || '', kid: kid.id });
  function makeStudent(s, room, row) {
    const full = fullName(row.fullName);
    if (!full) fail(400, 'bad_full_name');
    const name = kidName(row.name || full.split(' ').pop());
    let u;
    if (String(row.username || '').trim()) { u = username(row.username); if (q.familyByName.get(u)) fail(409, 'taken'); } else u = autoUsername(full);
    classes.checkRoom(room);
    const pw = tempPassword(), t = now(), g = grade(room.grade);
    const fam = Number(q.addManaged.run(u, hashPassword(pw), t, s.family_id).lastInsertRowid);
    const kid = Number(q.addKid.run(fam, name, 'bip', ageFor(g), g, JSON.stringify({ grade: g, name }), t, t).lastInsertRowid);
    q.setFullName.run(full, kid);
    classes.join(room, kid, fam);
    return slip(q.familyById.get(fam), q.kid.get(kid, fam), pw);
  }
  // sample content for a teacher account (server/demo.mjs): the teacher herself, or the admin for one teacher account.
  // It runs through our own API with a short session of that teacher, then the session is dropped.
  async function demoRoute(req, res, url) {
    const p = url.pathname, m = req.method;
    const am = p.match(/^\/api\/admin\/families\/(\d+)\/demo$/);
    if (!(p === '/api/demo' && m === 'POST') && !(am && m === 'POST')) return null;
    const s = auth(req);
    let fam;
    if (am) { admin(s); fam = q.familyById.get(+am[1]); if (!fam) fail(404, 'not_found'); }
    else { parent(s); fam = q.familyById.get(s.family_id); }
    if (fam.role !== 'class') fail(400, 'not_teacher');
    const token = randomBytes(32).toString('base64url'), t = now();
    q.addSession.run(sha(token), fam.id, t, t + 10 * 60000, t + 10 * 60000);
    const base = `http://127.0.0.1:${req.socket.localPort}`;
    const call = async (method, path, b) => {
      const r = await fetch(base + path, { method, headers: { Cookie: `dkp_s=${token}`, ...(b ? { 'Content-Type': 'application/json' } : {}) }, body: b ? JSON.stringify(b) : undefined });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new HttpError(r.status === 401 ? 500 : r.status, j.error || 'server'); e.at = path; throw e; }
      return j;
    };
    try { return { json: { done: await makeDemo(call), username: fam.username } }; }
    catch (e) { if (e.code === 'demo_exists') fail(409, 'demo_exists'); if (e.at) console.log(`demo for ${fam.username}: ${e.at} → ${e.code}`); throw e; }
    finally { db.prepare('DELETE FROM sessions WHERE token = ?').run(sha(token)); }
  }
  async function studentAccounts(req, res, url) {
    const p = url.pathname, m = req.method;
    let mm = p.match(/^\/api\/rooms\/(\d+)\/students$/);
    if (mm && m === 'POST') {
      const s = auth(req); const room = classes.myRoom(s, mm[1]);
      const rows = (await body(req)).students;
      if (!Array.isArray(rows) || !rows.length || rows.length > 60) fail(400, 'bad_list');
      const out = [];
      for (const row of rows) {
        try { out.push(makeStudent(s, room, row || {})); }
        catch (e) { if (!e.status) throw e; out.push({ fullName: fullName(row?.fullName), username: String(row?.username || ''), error: e.code || e.message }); }
      }
      return { json: { students: out } };
    }
    // one student of the class: change the names (accounts the teacher made), or delete that account
    mm = p.match(/^\/api\/rooms\/(\d+)\/students\/(\d+)$/);
    if (mm && (m === 'PATCH' || m === 'DELETE')) {
      const s = auth(req);
      const l = +mm[1] ? classes.myRoom(s, mm[1]) && classes.link(s, mm[2]) : classes.looseLink(s, mm[2]);   // class 0: in no class
      const fam = l && q.familyById.get(l.family_id);
      if (!fam) fail(404, 'no_kid');
      if (fam.created_by !== s.family_id) fail(403, 'not_managed');
      if (m === 'DELETE') {
        photos.dropKid(l.kid_id); audio.dropKid(l.kid_id); classes.dropKid(l.kid_id);
        q.dropFamily.run(fam.id);   // its kid profile and sessions go with it
        return { json: { ok: true } };
      }
      const b = await body(req);
      if (b.fullName !== undefined) { const f = fullName(b.fullName); if (!f) fail(400, 'bad_full_name'); q.setFullName.run(f, l.kid_id); }
      if (b.name !== undefined) q.renameKid.run(kidName(b.name), now(), l.kid_id);
      const k = q.kid.get(l.kid_id, fam.id);
      return { json: { id: k.id, name: k.name, fullName: k.full_name } };
    }
    mm = p.match(/^\/api\/rooms\/(\d+)\/students\/(\d+)\/password$/);
    if (mm && m === 'POST') {
      const s = auth(req);
      const l = +mm[1] ? classes.myRoom(s, mm[1]) && classes.link(s, mm[2]) : classes.looseLink(s, mm[2]);   // class 0: in no class
      const fam = l && q.familyById.get(l.family_id);
      if (!fam) fail(404, 'no_kid');
      if (fam.created_by !== s.family_id) fail(403, 'not_managed');   // only accounts this teacher made
      const pw = tempPassword();
      q.tempPass.run(hashPassword(pw), fam.id);
      q.dropAllSessions.run(fam.id);
      return { json: slip(fam, q.kid.get(l.kid_id, fam.id), pw) };
    }
    mm = p.match(/^\/api\/kids\/(\d+)\/account$/);
    if (mm && m === 'POST') {
      // an old profile inside the teacher's account moves to its own account, in its class (stars, photos go with it)
      const s = auth(req); if (s.role !== 'class') fail(403, 'class_only'); parent(s);
      const k = kidOf(s, mm[1]);
      if (!k.room_id) fail(400, 'no_room');
      const room = classes.myRoom(s, k.room_id);
      const b = await body(req);
      const full = fullName(b.fullName || k.full_name || k.name);
      let u;
      if (String(b.username || '').trim()) { u = username(b.username); if (q.familyByName.get(u)) fail(409, 'taken'); } else u = autoUsername(full);
      const pw = tempPassword();
      const fam = Number(q.addManaged.run(u, hashPassword(pw), now(), s.family_id).lastInsertRowid);
      q.moveKid.run(fam, k.id);
      q.movePhotos.run(fam, k.id); q.moveAudio.run(fam, k.id);
      q.setFullName.run(full, k.id);
      classes.join(room, k.id, fam);
      return { json: slip(q.familyById.get(fam), q.kid.get(k.id, fam), pw) };
    }
    return null;
  }
  const photos = dataDir ? createPhotos({ db, dataDir, now, auth, fail, kidFor, setting,
    canSee: (s, p) => p.family_id === s.family_id || (s.role === 'class' && classes.teaches(s.family_id, p.kid_id)) })
    : Object.assign(async () => null, { cleanup() {}, dropKid() {}, usage: () => ({ n: 0, bytes: 0, quota: PHOTO_MB * 1048576, byFamily: new Map() }) });
  // recordings of English speaking practice (THIET-KE-BAI-NOI.md): same rights and size limit as the photos
  // speaking level of each child (parents, the class's teacher, the site default)
  const speakLevels = createSpeakLevels({ db, now, auth, fail, body, setting, classes });
  const audio = dataDir ? createAudio({ db, dataDir, now, auth, fail, kidFor, parent, body, quota: () => photos.usage().quota, passOf: speakLevels.passOf,
    canSee: (s, p) => p.family_id === s.family_id || (s.role === 'class' && classes.teaches(s.family_id, p.kid_id)),
    asr: asr || { hear: async () => ({ ok: false, error: 'off' }) } })
    : Object.assign(async () => null, { cleanup() {}, dropKid() {}, listOf: () => [], usage: () => ({ n: 0, bytes: 0, byFamily: new Map() }) });

  // the admin account had test kids before THIET-KE-QUAN-TRI.md: they go (with their photos and class links)
  for (const k of db.prepare("SELECT k.id, k.family_id FROM kids k JOIN families f ON f.id = k.family_id WHERE f.role = 'admin'").all()) {
    q.dropKid.run(k.id, k.family_id); photos.dropKid(k.id); audio.dropKid(k.id); classes.dropKid(k.id);
  }

  const courses = createCourses({ db, now, auth, parent, fail, body, classes, shared });
  const library = dataDir ? createLibrary({ db, dataDir, config, now, auth, admin, parent, fail, body, scanQuota })
    : Object.assign(async () => null, { seenBy: () => true, requests: () => [], canAssign: id => !/lib-/.test(id) });

  // the admin's System page: voice, paper-test reader, backups, logs (server/system.mjs)
  const system = dataDir ? createSystem({ db, dataDir, now, auth, admin, fail, body, tts, status, scanStatus: () => library.scanStatus(), photoUsage: () => photos.usage(), audioUsage: () => audio.usage(), asr })
    : async () => null;

  // competition seasons (THIET-KE-SUU-TAP.md section 7)
  const seasons = createSeasons({ db, dataDir, now, auth, admin, fail, body });

  // Returns true when the request was an /api/ request (handled here).
  const handle = async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith('/api/')) return false;
    const send = (status, obj) => {
      const text = JSON.stringify(obj);
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(text) });
      res.end(text);
    };
    try {
      if (req.method !== 'GET') {
        // Writes must come from our own pages (blocks cross-site form posts).
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) fail(403, 'origin');
      }
      if (req.headers['x-dkp-view'] && req.method !== 'GET' && !/^\/api\/(kids\/\d+\/enter|admin\/view\/end)$/.test(url.pathname)) fail(403, 'view_only');
      for (const mod of [library, photos, audio, speakLevels, classes, courses, studentAccounts, grades, shared, demoRoute, system, seasons]) {
        const r = await mod(req, res, url);
        if (r) { if (!r.sent) send(200, r.json); return true; }
      }
      const key = `${req.method} ${url.pathname}`;
      const m = url.pathname.match(/^\/api\/kids\/(\d+)(?:\/(enter|data|password))?$/);
      const a = url.pathname.match(/^\/api\/admin\/(families|invites)\/(\d+)(?:\/(password))?$/);
      const as = req.method === 'DELETE' && url.pathname.match(/^\/api\/assign\/(\d+)$/);
      if (as) { const s = auth(req); parent(s); q.dropAssign.run(+as[1], s.family_id); send(200, { assigned: q.assigns.all(s.family_id).map(assignView) }); return true; }
      const out = routes[key] ? await routes[key](req, res) : m ? await kidRoute(req, res, m[1], m[2])
        : a ? await adminRoute(req, a[1], +a[2], a[3]) : fail(404, 'not_found');
      send(200, out);
    } catch (e) {
      if (e instanceof HttpError) send(e.status, { error: e.code });
      else { console.error(e); send(500, { error: 'server' }); }
    }
    return true;
  };
  // The signed-in family of a request, or null (used by the server voice, /api/tts in serve.mjs)
  handle.family = req => { try { return auth(req).family_id; } catch { return null; } };
  handle.cleanup = () => { photos.cleanup(); audio.cleanup(); };   // old photos and recordings (serve.mjs, every few hours)
  return handle;
}
