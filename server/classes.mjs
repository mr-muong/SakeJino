// Đợt 3 (THIET-KE-TAI-KHOAN.md): a child of a family joins a teacher's class.
// The teacher gives the class code; a parent types it in the Parents' Corner for one child (that is the parents' OK).
// Then both sides see the child's test results: the teacher marks written answers and sees the photos, the class's own
// tests and the tests the teacher gives reach the child at home. Either side can end the link.
import { randomBytes } from 'node:crypto';

const MAX_CLASSES = 3;   // classes one child may be in
const MARKS = new Set(['1', '0.5', '0', 'skip']);

export function createClasses({ db, now, auth, parent, fail, body, pause, maxKids, changed }) {
  const st = sql => db.prepare(sql);
  const q = {
    code: st('SELECT class_code FROM families WHERE id = ?'),
    setCode: st('UPDATE families SET class_code = ? WHERE id = ?'),
    byCode: st("SELECT * FROM families WHERE class_code = ? AND role = 'class' AND locked = 0"),
    // the students linked to a class (with their family's kid profile)
    students: st(`SELECT l.id AS link, l.created AS since, k.id, k.name, k.grade, k.hero, k.age FROM class_links l
      JOIN kids k ON k.id = l.kid_id WHERE l.class_id = ? AND l.removed = 0 ORDER BY k.name`),
    // a family's links: which kid is in which class
    ofFamily: st(`SELECT l.id, l.kid_id AS kid, l.created AS since, f.username AS cls FROM class_links l
      JOIN families f ON f.id = l.class_id WHERE l.family_id = ? AND l.removed = 0 ORDER BY l.id`),
    one: st('SELECT * FROM class_links WHERE id = ? AND removed = 0'),
    active: st('SELECT * FROM class_links WHERE class_id = ? AND kid_id = ? AND removed = 0'),
    ofKid: st('SELECT COUNT(*) AS n FROM class_links WHERE kid_id = ? AND removed = 0'),
    count: st('SELECT COUNT(*) AS n FROM class_links WHERE class_id = ? AND removed = 0'),
    own: st('SELECT COUNT(*) AS n FROM kids WHERE family_id = ?'),
    add: st('INSERT INTO class_links (class_id, kid_id, family_id, created) VALUES (?, ?, ?, ?)'),
    end: st('UPDATE class_links SET removed = ? WHERE id = ?'),
    endKid: st('UPDATE class_links SET removed = ? WHERE kid_id = ? AND removed = 0'),
    kid: st('SELECT * FROM kids WHERE id = ?'),
    family: st('SELECT * FROM families WHERE id = ?'),
    save: st('UPDATE kids SET data = ?, updated = ? WHERE id = ?'),
    classesOf: st('SELECT DISTINCT class_id FROM class_links WHERE family_id = ? AND removed = 0'),
    kidsIn: st('SELECT kid_id, class_id FROM class_links WHERE family_id = ? AND removed = 0'),
  };
  const isClass = s => { if (s.role !== 'class') fail(403, 'class_only'); };
  const newCode = () => { const a = randomBytes(4).toString('hex'); return `${a.slice(0, 4)}-${a.slice(4)}`; };
  function codeOf(id) {
    let c = q.code.get(id)?.class_code;
    if (!c) { c = newCode(); q.setCode.run(c, id); }
    return c;
  }
  const famLinks = id => q.ofFamily.all(id);
  // the teacher's linked student, or 404
  function linked(s, kidId) {
    isClass(s); parent(s);
    const l = q.active.get(s.family_id, +kidId);
    if (!l) fail(404, 'no_kid');
    return q.kid.get(l.kid_id);
  }

  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (p === '/api/class' && m === 'GET') {
      const s = auth(req); isClass(s); parent(s);
      return { json: { code: codeOf(s.family_id), students: q.students.all(s.family_id) } };
    }
    if (p === '/api/class/code' && m === 'POST') {   // a new code: the old one stops working (links made stay)
      const s = auth(req); isClass(s); parent(s);
      const c = newCode(); q.setCode.run(c, s.family_id);
      return { json: { code: c, students: q.students.all(s.family_id) } };
    }
    if (p === '/api/links' && m === 'GET') return { json: { links: famLinks(auth(req).family_id) } };
    if (p === '/api/links' && m === 'POST') {
      const s = auth(req); parent(s);
      if (s.role === 'class') fail(400, 'class_only');
      const b = await body(req);
      const k = q.kid.get(Number(b.kid));
      if (!k || k.family_id !== s.family_id) fail(404, 'no_kid');
      const code = String(b.code || '').trim().toLowerCase();
      const c = /^[a-z0-9-]{4,20}$/.test(code) ? q.byCode.get(code) : null;
      if (!c) { await pause(); fail(404, 'bad_class_code'); }
      if (!q.active.get(c.id, k.id)) {
        if (q.ofKid.get(k.id).n >= MAX_CLASSES) fail(400, 'too_many');
        if (q.own.get(c.id).n + q.count.get(c.id).n >= maxKids(q.family.get(c.id))) fail(400, 'class_full');
        q.add.run(c.id, k.id, s.family_id, now());
        changed();
      }
      return { json: { links: famLinks(s.family_id) } };
    }
    let mm = /^\/api\/links\/(\d+)$/.exec(p);
    if (mm && m === 'DELETE') {   // the family or the class ends the link
      const s = auth(req); parent(s);
      const l = q.one.get(+mm[1]);
      if (!l || (l.family_id !== s.family_id && l.class_id !== s.family_id)) fail(404, 'not_found');
      q.end.run(now(), l.id); changed();
      return { json: s.role === 'class' ? { students: q.students.all(s.family_id) } : { links: famLinks(s.family_id) } };
    }
    // the teacher reads a linked child's test results (nothing else of the progress)
    mm = /^\/api\/links\/kid\/(\d+)(\/mark)?$/.exec(p);
    if (mm && m === 'GET' && !mm[2]) {
      const k = linked(auth(req), mm[1]);
      let d = {}; try { d = JSON.parse(k.data); } catch { /* empty */ }
      return { json: { kid: { id: k.id, name: k.name, grade: k.grade, hero: k.hero }, exams: d.exams || {} } };
    }
    // ... and marks the written answers of one attempt: the score the page counted again is kept, as when a parent marks
    if (mm && m === 'POST' && mm[2]) {
      const k = linked(auth(req), mm[1]);
      const b = await body(req);
      let d = {}; try { d = JSON.parse(k.data); } catch { /* empty */ }
      const r = d.exams?.[String(b.exam || '')], h = Array.isArray(r?.hist) ? r.hist.find(x => x && x.at === Number(b.at)) : null;
      if (!h) fail(404, 'not_found');
      const score = Number(b.score);
      if (!Number.isFinite(score) || score < 0 || score > 10 || !b.marks || typeof b.marks !== 'object') fail(400, 'bad_mark');
      const marks = {};
      for (const [i, v] of Object.entries(b.marks).slice(0, 60)) if (/^\d{1,2}$/.test(i) && MARKS.has(String(v))) marks[i] = String(v);
      Object.assign(h, { marks, score: Math.round(score * 2) / 2, markedAt: now() });   // markedAt: the newest marking wins a sync
      if (r.hist[0] === h) r.last = h.score;
      if (h.score > (Number(r.best) || 0)) { r.best = h.score; r.bestSec = h.sec; }
      q.save.run(JSON.stringify(d), now(), k.id);
      changed();
      return { json: { exams: d.exams } };
    }
    return null;
  }
  // the classes whose tests a family's kids see; the linked kids of a family, with their class
  handle.classesOf = familyId => q.classesOf.all(familyId).map(r => r.class_id);
  handle.kidsIn = familyId => q.kidsIn.all(familyId);
  handle.studentIds = classId => q.students.all(classId).map(r => r.id);
  handle.students = classId => q.students.all(classId);
  // may this account see this child's photos (the child's class)?
  handle.teaches = (classId, kidId) => !!q.active.get(classId, kidId);
  handle.dropKid = kidId => q.endKid.run(now(), kidId);
  return handle;
}
