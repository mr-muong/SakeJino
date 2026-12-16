// Đợt A (THIET-KE-CHUONG-TRINH.md): a class account writes its own subjects -> topics -> lessons (each lesson 1-5
// activities: a ready-made game with a few settings, or the teacher's own questions, reading, ordering, pairs, groups, speaking)
// and pins tests of its library to a topic. The class's own kids and the kids linked to the class (đợt 3) play them.
// A course is hidden or deleted (hidden = 2: gone from the teacher's store and every class), never erased: the kids' stars point at its lessons.
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Ready-made courses a class can start from (server/mau/<id>.json: { id, name, note, course }). Only class accounts
// see them (they hold a teacher's own material), never the public site.
// In the repo they sit next to this file; on the home mini PC the server runs from C:\DaoKhamPha\server while the
// templates stay in C:\DaoKhamPha\repo\server\mau unless the update script copied them (deploy/cap-nhat.ps1).
const MAU = ['./mau/', '../repo/server/mau/'].map(p => fileURLToPath(new URL(p, import.meta.url))).find(p => existsSync(p)) || fileURLToPath(new URL('./mau/', import.meta.url));
let templates = null;
function loadTemplates() {
  if (templates) return templates;
  templates = [];
  let files = [];
  try { files = readdirSync(MAU).filter(f => /^[\w-]+\.json$/.test(f)); } catch { /* none */ }
  for (const f of files) {
    try { const t = JSON.parse(readFileSync(MAU + f, 'utf8')); templates.push({ ...t, course: cleanCourse(t.course) }); }
    catch (e) { console.log(`course template ${f} skipped: ${e.message}`); }
  }
  return templates;
}

const MAX_COURSES = 20, MAX_TOPICS = 30, MAX_LESSONS = 40, MAX_ACTS = 5, MAX_BYTES = 800 * 1024;
// a course is sent whole: MAX_BYTES counts characters, UTF-8 needs up to 3 bytes for one (Vietnamese)
const MAX_BODY = 3 * MAX_BYTES + 64 * 1024;
const ID = /^[a-z0-9]{1,10}$/;
const TEST_ID = /^[\w-]{1,64}$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const KINDS = new Set(['game', 'quiz', 'read', 'order', 'pairs', 'groups', 'speak']);

// text the teacher typed: a string, trimmed, at most n characters
const str = (v, n = 120) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const strs = (v, n, len) => list(v, n).map(x => str(x, len)).filter(Boolean);
const int = (v, lo, hi, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

// A game's settings: a small plain object of numbers, short strings, booleans and short lists of them
function params(p) {
  const out = {};
  if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
  const val = v => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'boolean' ? v : typeof v === 'string' ? str(v, 20) : undefined);
  for (const [k, v] of Object.entries(p).slice(0, 12)) {
    if (!/^[a-zA-Z0-9]{1,16}$/.test(k)) continue;
    if (Array.isArray(v)) out[k] = v.slice(0, 20).map(x => (Array.isArray(x) ? x.slice(0, 6).map(val).filter(y => y !== undefined) : val(x))).filter(y => y !== undefined);
    else if (val(v) !== undefined) out[k] = val(v);
  }
  return out;
}
const choiceQ = (q, len = 300) => ({ q: str(q?.q, len), pic: str(q?.pic, 16), a: strs(q?.a, 4, 120) });
function act(a) {
  if (!a || !KINDS.has(a.t)) throw new Error('bad_act');
  switch (a.t) {
    case 'game': if (!/^[a-z0-9]{2,12}$/.test(a.kind || '')) throw new Error('bad_act'); return { t: 'game', kind: a.kind, p: params(a.p) };
    case 'quiz': return { t: 'quiz', n: int(a.n, 1, 20, 5), qs: list(a.qs, 40).map(q => choiceQ(q)).filter(q => q.q && q.a.length >= 2) };
    case 'read': return { t: 'read', title: str(a.title, 120), emoji: str(a.emoji, 16), text: str(a.text, 3000), lang: a.lang === 'en' ? 'en' : 'vi',
      qs: list(a.qs, 8).map(q => choiceQ(q, 200)).filter(q => q.q && q.a.length >= 2) };
    case 'order': return { t: 'order', mode: a.mode === 'steps' ? 'steps' : 'words', lang: a.lang === 'en' ? 'en' : 'vi', list: strs(a.list, 20, 200) };
    // speaking (English): say: hear each line then say it; read: read the lines aloud in order (a tap starts, a quiet stops)
    case 'speak': return { t: 'speak', mode: a.mode === 'read' ? 'read' : 'say', title: str(a.title, 120),
      lines: list(a.lines, 12).map(x => ({ s: str(x?.s, 300), vi: str(x?.vi, 200), pic: str(x?.pic, 16) })).filter(x => x.s) };
    case 'pairs': return { t: 'pairs', title: str(a.title, 80), pairs: list(a.pairs, 24).map(p => strs(p, 2, 80)).filter(p => p.length === 2) };
    default: return { t: 'groups', groups: list(a.groups, 3).map(g => ({ name: str(g?.name, 60), words: strs(g?.words, 15, 80) })).filter(g => g.name && g.words.length) };
  }
}
// The whole course as the teacher sent it, cleaned; throws 'bad_course' when it cannot be kept
export function cleanCourse(c) {
  const ids = new Set();
  const uid = v => { const id = String(v || ''); if (!ID.test(id) || ids.has(id)) throw new Error('bad_course'); ids.add(id); return id; };
  const out = {
    name: str(c?.name, 60), icon: str(c?.icon, 16) || '📘', color: COLOR.test(c?.color || '') ? c.color : '#5b7cfa',
    grade: int(c?.grade, 0, 13, 2),
    topics: list(c?.topics, MAX_TOPICS).map(tp => ({
      id: uid(tp?.id), name: str(tp?.name, 80), icon: str(tp?.icon, 16) || '📗',
      lessons: list(tp?.lessons, MAX_LESSONS).map(l => ({ id: uid(l?.id), title: str(l?.title, 120), acts: list(l?.acts, MAX_ACTS).map(act) })),
      tests: [...new Set(list(tp?.tests, 10).map(String).filter(x => TEST_ID.test(x)))],
    })),
  };
  // where the subject came from: a course frame ('tpl') or another subject of the teacher ('copy')
  if (c?.origin && ['tpl', 'copy', 'own'].includes(c.origin.kind)) out.origin = { kind: c.origin.kind, id: str(c.origin.id, 40), name: str(c.origin.name, 80) };
  if (!out.name) throw new Error('bad_course');
  if (JSON.stringify(out).length > MAX_BYTES) throw new Error('too_big');
  return out;
}

export const courseTemplates = () => loadTemplates();

export function createCourses({ db, now, auth, parent, fail, body, classes, shared }) {
  const st = sql => db.prepare(sql);
  const q = {
    mine: st('SELECT * FROM courses WHERE family_id = ? AND hidden < 2 ORDER BY hidden, created'),
    ofClass: st('SELECT c.*, f.username AS cls FROM courses c JOIN families f ON f.id = c.family_id WHERE c.family_id = ? AND c.hidden = 0 ORDER BY c.created'),
    one: st('SELECT * FROM courses WHERE id = ?'),
    count: st('SELECT COUNT(*) AS n FROM courses WHERE family_id = ? AND hidden = 0'),
    add: st('INSERT INTO courses (id, family_id, grade, name, data, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    save: st('UPDATE courses SET grade = ?, name = ?, data = ?, updated = ? WHERE id = ?'),
    hide: st('UPDATE courses SET hidden = ?, updated = ? WHERE id = ?'),
    unroom: st('DELETE FROM room_courses WHERE course_id = ?'),
  };
  const writer = s => { if (s.role !== 'class' && s.role !== 'admin') fail(403, 'class_only'); parent(s); };
  const out = (r, extra = {}) => { let d = {}; try { d = JSON.parse(r.data); } catch { /* empty */ } return { ...d, id: r.id, hidden: !!r.hidden, updated: r.updated, ...extra }; };
  const clean = c => { try { return cleanCourse(c); } catch (e) { return fail(400, e.message === 'too_big' ? 'course_too_big' : 'bad_course'); } };
  function own(s, id) {
    const r = q.one.get(String(id));
    if (!r || r.family_id !== s.family_id || r.hidden === 2) fail(404, 'not_found');
    return r;
  }

  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    // what the kids of this account play: the courses of the classes they are in (THIET-KE-GIAO-VIEN.md),
    // one entry per course with the kids who have it; the admin's test kids play the admin's own courses
    if (p === '/api/courses' && m === 'GET') {
      const s = auth(req);
      const byCourse = new Map();   // course id -> { kids: Set, cls }
      for (const { kid, room } of classes.kidRooms(s)) {
        const cls = classes.roomName(room)?.name || '';
        for (const id of classes.roomCourses(room)) {
          const e = byCourse.get(id) || byCourse.set(id, { kids: new Set(), cls }).get(id);
          e.kids.add(kid);
        }
      }
      const list = [];
      for (const [id, e] of byCourse) { const r = q.one.get(id); if (r && !r.hidden) list.push(out(r, { cls: e.cls, kids: [...e.kids] })); }
      if (s.role === 'admin') for (const r of q.ofClass.all(s.family_id)) if (!byCourse.has(r.id)) list.push(out(r, { cls: r.cls, kids: null }));
      return { json: { courses: list } };
    }
    if (p === '/api/courses/mine' && m === 'GET') {
      const s = auth(req); writer(s);
      return { json: { courses: q.mine.all(s.family_id).map(r => out(r)) } };
    }
    if (p === '/api/courses/templates' && m === 'GET') {
      const s = auth(req); writer(s);
      // built-in and approved shared courses (server/shared.mjs)
      return { json: { templates: shared.usable('course').map(t => ({ id: t.id, name: t.name, note: t.note, icon: t.icon, grade: t.grade,
        topics: t.topics, lessons: t.lessons, author: t.author })) } };
    }
    if (p === '/api/courses/mine' && m === 'POST') {
      const s = auth(req); writer(s);
      if (q.count.get(s.family_id).n >= MAX_COURSES) fail(400, 'too_many_courses');
      const b = await body(req, MAX_BODY);
      const sh = b.template ? shared.get('course', String(b.template)) : null;
      if (b.template && !sh) fail(404, 'not_found');
      const tpl = sh ? { course: clean({ ...sh.data, name: sh.data.name || sh.name }) } : null;
      // 'copy': a course of one's own, copied to change it for one class (the classes using the first one keep it)
      const src = b.copy ? own(s, b.copy) : null;
      const c = tpl ? structuredClone(tpl.course) : src ? { ...out(src), name: `${out(src).name} (bản sao)`.slice(0, 60) } : clean(b.course);
      if (src) { delete c.id; delete c.hidden; delete c.updated; }
      if (sh) c.origin = { kind: 'tpl', id: String(b.template).slice(0, 40), name: String(sh.name || c.name).slice(0, 80) };
      if (src) c.origin = { kind: 'copy', id: src.id, name: out(src).name.slice(0, 80) };
      // the name the teacher typed for the new subject (from a frame, a copy or empty)
      if ((tpl || src) && typeof b.name === 'string' && b.name.trim()) c.name = b.name.trim().slice(0, 60);
      const id = randomBytes(5).toString('hex'), t = now();
      q.add.run(id, s.family_id, c.grade, c.name, JSON.stringify(c), t, t);
      return { json: { course: out(q.one.get(id)) } };
    }
    const mm = /^\/api\/courses\/mine\/([a-f0-9]{6,20})$/.exec(p);
    if (mm && m === 'PUT') {
      const s = auth(req); writer(s);
      const r = own(s, mm[1]);
      const c = clean((await body(req, MAX_BODY)).course);
      q.save.run(c.grade, c.name, JSON.stringify(c), now(), r.id);
      return { json: { course: out(q.one.get(r.id)) } };
    }
    if (mm && m === 'PATCH') {   // hide / show
      const s = auth(req); writer(s);
      const r = own(s, mm[1]);
      const b = await body(req);
      if (!b.hidden && r.hidden && q.count.get(s.family_id).n >= MAX_COURSES) fail(400, 'too_many_courses');
      q.hide.run(b.hidden ? 1 : 0, now(), r.id);
      return { json: { course: out(q.one.get(r.id)) } };
    }
    if (mm && m === 'DELETE') {  // delete: out of the store and out of every class
      const s = auth(req); writer(s);
      const r = own(s, mm[1]);
      q.hide.run(2, now(), r.id);
      q.unroom.run(r.id);
      return { json: { ok: true } };
    }
    return null;
  }
  return handle;
}
