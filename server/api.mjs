// JSON API under /api/ : family accounts (invite code), kid profiles, progress sync.
// Security: scrypt password hashes, random session tokens (only their SHA-256 is stored),
// HttpOnly SameSite cookies, Origin check on writes, a short pause after each wrong password or PIN.
// Parent-only actions need a fresh password check ("parent unlock", 15 minutes).
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mergeProgress } from './merge.mjs';

const DAY = 86400000;
const SESSION_MS = 180 * DAY;
const PARENT_MS = 15 * 60000;
const MAX_BODY = 256 * 1024;
const HEROES = new Set(['bip', 'rex', 'shark']);
const AGES = new Set(['mam', 'choi', 'la', 'cay', 'teen']);

const sha = s => createHash('sha256').update(s).digest('hex');

function hashPassword(pw) {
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

export function createApi({ db, config, now = () => Date.now() }) {

  const q = {
    familyByName: db.prepare('SELECT * FROM families WHERE username = ?'),
    addFamily: db.prepare('INSERT INTO families (username, pass, created) VALUES (?, ?, ?)'),
    setPass: db.prepare('UPDATE families SET pass = ? WHERE id = ?'),
    addSession: db.prepare('INSERT INTO sessions (token, family_id, created, expires, parent_until) VALUES (?, ?, ?, ?, ?)'),
    session: db.prepare('SELECT s.*, f.username FROM sessions s JOIN families f ON f.id = s.family_id WHERE s.token = ? AND s.expires > ?'),
    unlock: db.prepare('UPDATE sessions SET parent_until = ? WHERE token = ?'),
    dropSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
    dropOtherSessions: db.prepare('DELETE FROM sessions WHERE family_id = ? AND token <> ?'),
    cleanSessions: db.prepare('DELETE FROM sessions WHERE expires < ?'),
    kids: db.prepare('SELECT id, name, hero, age, grade, pin <> \'\' AS hasPin, updated FROM kids WHERE family_id = ? ORDER BY id'),
    kid: db.prepare('SELECT * FROM kids WHERE id = ? AND family_id = ?'),
    countKids: db.prepare('SELECT COUNT(*) AS n FROM kids WHERE family_id = ?'),
    addKid: db.prepare('INSERT INTO kids (family_id, name, hero, age, grade, data, updated, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    setPin: db.prepare('UPDATE kids SET pin = ? WHERE id = ?'),
    editKid: db.prepare('UPDATE kids SET name = ?, hero = ?, age = ?, grade = ?, updated = ? WHERE id = ?'),
    saveKid: db.prepare('UPDATE kids SET data = ?, hero = ?, age = ?, updated = ? WHERE id = ?'),
    dropKid: db.prepare('DELETE FROM kids WHERE id = ? AND family_id = ?'),
    allKids: db.prepare('SELECT id, family_id, name, grade, data FROM kids'),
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
  async function body(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) fail(415, 'json_only');
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_BODY) fail(413, 'too_big'); chunks.push(c); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { fail(400, 'bad_json'); }
  }
  function startSession(res, req, familyId) {
    const token = randomBytes(32).toString('base64url');
    const t = now();
    q.addSession.run(sha(token), familyId, t, t + SESSION_MS, t + PARENT_MS);
    setCookie(res, req, token, SESSION_MS);
  }
  function auth(req) {
    const token = cookies(req).dkp_s;
    if (!token) fail(401, 'login');
    const s = q.session.get(sha(token), now());
    if (!s) fail(401, 'login');
    return { ...s, tokenHash: sha(token) };
  }
  const parent = s => { if (s.parent_until < now()) fail(403, 'parent'); };
  function kidOf(s, id) {
    const k = q.kid.get(+id, s.family_id);
    if (!k) fail(404, 'no_kid');
    return k;
  }
  const kidView = k => ({ id: k.id, name: k.name, hero: k.hero, age: k.age, grade: k.grade, hasPin: !!(k.hasPin ?? k.pin), updated: k.updated });
  const me = s => ({ user: { username: s.username }, parentUntil: s.parent_until, kids: q.kids.all(s.family_id).map(kidView) });

  // ── validation ──
  const username = v => { const u = String(v || '').trim().toLowerCase(); if (!/^[a-z0-9._-]{3,32}$/.test(u)) fail(400, 'bad_username'); return u; };
  const password = v => { const p = String(v || ''); if (p.length < 8 || p.length > 200) fail(400, 'bad_password'); return p; };
  const kidName = v => { const n = String(v || '').trim().slice(0, 24); if (!n) fail(400, 'bad_name'); return n; };
  const pinText = v => { const p = String(v ?? ''); if (p && !/^[0-8]{3}$/.test(p)) fail(400, 'bad_pin'); return p; };
  const hero = v => (HEROES.has(v) ? v : 'bip');
  const age = v => (AGES.has(v) ? v : 'choi');
  const grade = v => (Number.isInteger(+v) && +v >= 1 && +v <= 13 ? +v : 2); // 1-12, 13 = university student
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
    const kids = [], exams = {};
    for (const k of q.allKids.all()) {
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
    return { at: now(), kids, exams };
  }
  function boardFor(s, grade) {
    if (!board || now() - board.at > 30000) board = buildBoard();
    const names = new Map(board.kids.map(k => [k.id, k.name]));
    const mine = id => board.kids.find(k => k.id === id)?.family === s.family_id;
    const kids = board.kids.filter(k => k.grade === grade);
    const view = r => ({ name: names.get(r.id), mine: mine(r.id), ...(mine(r.id) ? { kid: r.id } : {}) });
    return {
      kids: kids.map(({ id, family, grade: _g, ...k }) => ({ ...k, ...view({ id }) })),
      exams: Object.fromEntries(Object.entries(board.exams).filter(([, ex]) => ex.grade === grade)
        .map(([id, { grade: _g, ...ex }]) => [id, { ...ex, rows: ex.rows.slice(0, 50).map(r => ({ ...view(r), best: r.best, sec: r.sec, tries: r.tries })) }])),
    };
  }

  // ── routes ──
  const routes = {
    'GET /api/board': async req => {
      const s = auth(req);
      const grade = Number(new URL(req.url, 'http://x').searchParams.get('grade')) || 2;
      return boardFor(s, grade);
    },
    'POST /api/register': async (req, res) => {
      const b = await body(req);
      if (!config.inviteCode || !sameText(String(b.invite || '').trim().toLowerCase(), String(config.inviteCode).toLowerCase())) { await pause(); fail(403, 'bad_invite'); }
      const u = username(b.username), p = password(b.password);
      if (q.familyByName.get(u)) fail(409, 'taken');
      const r = q.addFamily.run(u, hashPassword(p), now());
      startSession(res, req, Number(r.lastInsertRowid));
      return { ok: true };
    },
    'POST /api/login': async (req, res) => {
      const b = await body(req);
      const f = q.familyByName.get(String(b.username || '').trim().toLowerCase());
      if (!f || !checkPassword(String(b.password || ''), f.pass)) { await pause(); fail(401, 'bad_login'); }
      q.cleanSessions.run(now());
      startSession(res, req, f.id);
      return { ok: true };
    },
    'POST /api/logout': async (req, res) => {
      const token = cookies(req).dkp_s;
      if (token) q.dropSession.run(sha(token));
      setCookie(res, req, '', 0);
      return { ok: true };
    },
    'GET /api/me': async req => me(auth(req)),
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
      return { ok: true };
    },
    'POST /api/password': async req => {
      const s = auth(req); parent(s);
      const b = await body(req);
      q.setPass.run(hashPassword(password(b.password)), s.family_id);
      q.dropOtherSessions.run(s.family_id, s.tokenHash); // other devices must log in again
      return { ok: true };
    },
    'POST /api/kids': async req => {
      const s = auth(req); parent(s);
      const b = await body(req);
      if (q.countKids.get(s.family_id).n >= 12) fail(400, 'too_many');
      const data = b.data ? progress(b.data) : {};
      const t = now();
      const r = q.addKid.run(s.family_id, kidName(b.name), hero(b.hero), age(b.age), grade(b.grade), JSON.stringify({ ...data, grade: grade(b.grade) }), t, t);
      const id = Number(r.lastInsertRowid);
      q.setPin.run(pinHash(id, pinText(b.pin)), id);
      return kidView(q.kid.get(id, s.family_id));
    },
  };

  // Routes with a kid id: /api/kids/:id[/enter|/data]
  async function kidRoute(req, res, id, action) {
    const s = auth(req);
    const k = kidOf(s, id);
    const m = req.method;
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
      if (b.pin !== undefined) q.setPin.run(pinHash(k.id, pinText(b.pin)), k.id);
      board = null; // the name or grade on the board may have changed
      return kidView(q.kid.get(k.id, s.family_id));
    }
    if (!action && m === 'DELETE') { parent(s); q.dropKid.run(k.id, s.family_id); return { ok: true }; }
    if (action === 'enter' && m === 'POST') {
      const b = await body(req);
      // A parent who unlocked the corner (checked here, never trusted from the client) switches kids there:
      // no picture PIN, and the unlock stays as it is (not extended). Otherwise exactly as for a child.
      const asParent = b.asParent === true && s.parent_until >= now();
      if (k.pin && !asParent) {
        if (!sameText(pinHash(k.id, pinText(b.pin)), k.pin)) { await pause(); fail(401, 'bad_pin'); }
      }
      if (!asParent) q.unlock.run(0, s.tokenHash); // a child is playing now: parent corner needs the password again
      return { kid: kidView(k), data: fromProfile(JSON.parse(k.data), k), updated: k.updated };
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
      const key = `${req.method} ${url.pathname}`;
      const m = url.pathname.match(/^\/api\/kids\/(\d+)(?:\/(enter|data))?$/);
      const out = routes[key] ? await routes[key](req, res) : m ? await kidRoute(req, res, m[1], m[2]) : fail(404, 'not_found');
      send(200, out);
    } catch (e) {
      if (e instanceof HttpError) send(e.status, { error: e.code });
      else { console.error(e); send(500, { error: 'server' }); }
    }
    return true;
  };
  // The signed-in family of a request, or null (used by the server voice, /api/tts in serve.mjs)
  handle.family = req => { try { return auth(req).family_id; } catch { return null; } };
  return handle;
}
