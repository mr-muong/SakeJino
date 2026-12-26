// Đợt 3 (THIET-KE-TAI-KHOAN.md): a child of a family joins a teacher's class.
// THIET-KE-GIAO-VIEN.md: a teacher account has several classes (classrooms), each with its own code and the courses
// it uses from the teacher's store. class_links.class_id stays the teacher's account id; class_links.room_id is the class.
// The teacher gives the class code; a parent types it in the Parents' Corner for one child (that is the parents' OK).
// Then both sides see the child's test results: the teacher marks written answers and sees the photos, the class's own
// tests and the tests the teacher gives reach the child at home. Either side can end the link.
import { randomBytes } from 'node:crypto';

const MAX_CLASSES = 3;   // classes one child may be in
const MAX_ROOMS = 10;    // classes one teacher may have
const MARKS = new Set(['1', '0.5', '0', 'skip']);

export function createClasses({ db, now, auth, parent, fail, body, pause, maxKids, changed }) {
  const st = sql => db.prepare(sql);
  const q = {
    code: st('SELECT class_code FROM families WHERE id = ?'),
    setCode: st('UPDATE families SET class_code = ? WHERE id = ?'),
    // a class by its code (the teacher's account not locked)
    roomByCode: st(`SELECT r.*, f.max_kids, f.role, f.username AS teacher FROM classrooms r JOIN families f ON f.id = r.teacher_id
      WHERE r.code = ? AND r.removed = 0 AND f.locked = 0 AND f.role = 'class'`),
    // the students linked to a teacher's classes (with their family's kid profile)
    students: st(`SELECT l.id AS link, l.created AS since, l.room_id AS room, k.id, k.name, k.full_name AS fullName, k.grade, k.hero, k.age,
      sf.username, (sf.created_by = l.class_id) AS managed, sf.must_change AS fresh FROM class_links l
      JOIN kids k ON k.id = l.kid_id JOIN families sf ON sf.id = k.family_id WHERE l.class_id = ? AND l.removed = 0 ORDER BY k.name`),
    // a family's links: which kid is in which class (class name, teacher)
    ofFamily: st(`SELECT l.id, l.kid_id AS kid, l.created AS since, COALESCE(r.name, f.username) AS cls, f.username AS teacher,
      f.display_name AS teacherName, f.gender AS teacherGender FROM class_links l
      JOIN families f ON f.id = l.class_id LEFT JOIN classrooms r ON r.id = l.room_id WHERE l.family_id = ? AND l.removed = 0 ORDER BY l.id`),
    rooms: st('SELECT * FROM classrooms WHERE teacher_id = ? AND removed = 0 ORDER BY id'),
    room: st('SELECT * FROM classrooms WHERE id = ? AND teacher_id = ? AND removed = 0'),
    roomCount: st('SELECT COUNT(*) AS n FROM classrooms WHERE teacher_id = ? AND removed = 0'),
    addRoom: st('INSERT INTO classrooms (teacher_id, name, grade, code, signup, max_students, created) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    editRoom: st('UPDATE classrooms SET name = ?, grade = ?, signup = ?, max_students = ? WHERE id = ?'),
    roomCode: st('UPDATE classrooms SET code = ? WHERE id = ?'),
    dropRoom: st('UPDATE classrooms SET removed = ? WHERE id = ?'),
    roomCourses: st(`SELECT rc.course_id AS id FROM room_courses rc JOIN courses c ON c.id = rc.course_id
      WHERE rc.room_id = ? AND c.hidden = 0 ORDER BY rc.pos, c.name`),
    clearCourses: st('DELETE FROM room_courses WHERE room_id = ?'),
    addCourse: st('INSERT OR IGNORE INTO room_courses (room_id, course_id, pos) VALUES (?, ?, ?)'),
    ownCourse: st('SELECT id FROM courses WHERE id = ? AND family_id = ?'),
    roomLinks: st('SELECT COUNT(*) AS n FROM class_links WHERE room_id = ? AND removed = 0'),
    roomOwn: st('SELECT COUNT(*) AS n FROM kids WHERE room_id = ?'),
    ownStudents: st('SELECT id, name, grade, hero, age, room_id AS room FROM kids WHERE family_id = ? ORDER BY name'),
    endRoom: st('UPDATE class_links SET removed = ? WHERE room_id = ? AND removed = 0'),
    freeKids: st('UPDATE kids SET left_room = room_id, room_id = NULL WHERE room_id = ?'),
    setKidRoom: st('UPDATE kids SET room_id = ?, left_room = NULL WHERE id = ?'),
    // deleted classes: kept with their subjects and grade books, so that the teacher can take one back
    gone: st('SELECT * FROM classrooms WHERE teacher_id = ? AND removed > 0 ORDER BY removed DESC LIMIT 20'),
    goneOne: st('SELECT * FROM classrooms WHERE id = ? AND teacher_id = ? AND removed > 0'),
    // its students who can come back: they left with the class (same moment) and are in no other class of this teacher since
    goneLinks: st(`SELECT l.id, l.kid_id FROM class_links l JOIN kids k ON k.id = l.kid_id WHERE l.room_id = ? AND l.removed = ?
      AND NOT EXISTS (SELECT 1 FROM class_links x WHERE x.kid_id = l.kid_id AND x.class_id = l.class_id AND x.removed = 0)`),
    goneKids: st('SELECT id FROM kids WHERE left_room = ? AND family_id = ? AND room_id IS NULL'),
    backLink: st('UPDATE class_links SET removed = 0 WHERE id = ?'),
    // accounts the teacher made whose student is in none of the teacher's classes now
    loose: st(`SELECT k.id, k.name, k.full_name AS fullName, k.grade, k.hero, k.age, k.family_id, sf.username, 1 AS managed, sf.must_change AS fresh
      FROM kids k JOIN families sf ON sf.id = k.family_id WHERE sf.created_by = ? AND NOT EXISTS
      (SELECT 1 FROM class_links l WHERE l.kid_id = k.id AND l.class_id = sf.created_by AND l.removed = 0) ORDER BY k.name`),
    codeTaken: st('SELECT 1 FROM classrooms WHERE code = ?'),
    // which course ids the kids of an account play: a family's linked kids by their class, a teacher's own students by theirs
    linkRooms: st('SELECT kid_id AS kid, room_id AS room FROM class_links WHERE family_id = ? AND removed = 0 AND room_id IS NOT NULL'),
    ownRooms: st(`SELECT k.id AS kid, k.room_id AS room FROM kids k JOIN classrooms r ON r.id = k.room_id
      WHERE k.family_id = ? AND r.removed = 0`),
    roomName: st('SELECT r.name, f.username AS teacher FROM classrooms r JOIN families f ON f.id = r.teacher_id WHERE r.id = ?'),
    one: st('SELECT * FROM class_links WHERE id = ? AND removed = 0'),
    active: st('SELECT * FROM class_links WHERE class_id = ? AND kid_id = ? AND removed = 0'),
    ofKid: st('SELECT COUNT(*) AS n FROM class_links WHERE kid_id = ? AND removed = 0'),
    count: st('SELECT COUNT(*) AS n FROM class_links WHERE class_id = ? AND removed = 0'),
    own: st('SELECT COUNT(*) AS n FROM kids WHERE family_id = ?'),
    add: st('INSERT INTO class_links (class_id, kid_id, family_id, created, room_id) VALUES (?, ?, ?, ?, ?)'),
    activeRoom: st('SELECT * FROM class_links WHERE room_id = ? AND kid_id = ? AND removed = 0'),
    end: st('UPDATE class_links SET removed = ? WHERE id = ?'),
    moveLink: st('UPDATE class_links SET room_id = ? WHERE id = ?'),
    endKid: st('UPDATE class_links SET removed = ? WHERE kid_id = ? AND removed = 0'),
    kid: st('SELECT * FROM kids WHERE id = ?'),
    family: st('SELECT * FROM families WHERE id = ?'),
    save: st('UPDATE kids SET data = ?, updated = ? WHERE id = ?'),
    classesOf: st('SELECT DISTINCT class_id FROM class_links WHERE family_id = ? AND removed = 0'),
    kidsIn: st('SELECT kid_id, class_id FROM class_links WHERE family_id = ? AND removed = 0'),
  };
  const isClass = s => { if (s.role !== 'class') fail(403, 'class_only'); };
  const newCode = () => { for (;;) { const a = randomBytes(4).toString('hex'), c = `${a.slice(0, 4)}-${a.slice(4)}`; if (!q.codeTaken.get(c)) return c; } };

  // Once, for the class accounts made before classes existed: one class named after the account, with its old code,
  // its visible courses, its own students and its links (THIET-KE-GIAO-VIEN.md, "Chuyển dữ liệu cũ")
  for (const f of st("SELECT id, username, class_code FROM families WHERE role = 'class'").all()) {
    if (st('SELECT COUNT(*) AS n FROM classrooms WHERE teacher_id = ?').get(f.id).n) continue;
    // only accounts used as a class before (a code, students or courses); a new teacher starts with no class
    const used = f.class_code || st('SELECT 1 FROM kids WHERE family_id = ?').get(f.id) || st('SELECT 1 FROM courses WHERE family_id = ?').get(f.id)
      || st('SELECT 1 FROM class_links WHERE class_id = ?').get(f.id);
    if (!used) continue;
    const g = st('SELECT grade, COUNT(*) AS n FROM kids WHERE family_id = ? GROUP BY grade ORDER BY n DESC').get(f.id)?.grade ?? 2;
    const code = f.class_code && !q.codeTaken.get(f.class_code) ? f.class_code : newCode();
    const r = q.addRoom.run(f.id, f.username, g, code, 1, 0, Date.now());
    const room = Number(r.lastInsertRowid);
    st('SELECT id FROM courses WHERE family_id = ? AND hidden = 0 ORDER BY created').all(f.id).forEach((c, i) => q.addCourse.run(room, c.id, i));
    st('UPDATE kids SET room_id = ? WHERE family_id = ? AND room_id IS NULL').run(room, f.id);
    st('UPDATE class_links SET room_id = ? WHERE class_id = ? AND room_id IS NULL').run(room, f.id);
  }

  // grade books of a class (server/grades.mjs makes the table after this file)
  let books = null;
  const bookCount = id => (books = books || st('SELECT COUNT(*) AS n FROM gradebooks WHERE room_id = ? AND removed = 0')).get(id).n;
  const looseOf = teacherId => q.loose.all(teacherId).map(({ family_id, ...k }) => k);
  const goneOf = teacherId => q.gone.all(teacherId).map(r => ({ id: r.id, name: r.name, grade: r.grade, at: r.removed,
    students: q.goneLinks.all(r.id, r.removed).length + q.goneKids.all(r.id, teacherId).length, books: bookCount(r.id) }));
  const allOf = teacherId => ({ rooms: roomsOf(teacherId), loose: looseOf(teacherId), gone: goneOf(teacherId) });
  // a teacher's class with what the pages show: own students, linked students, courses
  function roomView(r, linkedAll, own) {
    return { id: r.id, name: r.name, grade: r.grade, code: r.code, signup: !!r.signup, maxStudents: r.max_students,
      courses: q.roomCourses.all(r.id).map(c => c.id),
      own: own.filter(k => k.room === r.id).map(k => k.id), books: bookCount(r.id),
      linked: linkedAll.filter(l => l.room === r.id) };
  }
  function roomsOf(teacherId) {
    const linkedAll = q.students.all(teacherId), own = q.ownStudents.all(teacherId);
    return q.rooms.all(teacherId).map(r => roomView(r, linkedAll, own));
  }
  // a short list for /api/me (the teacher's start page)
  const roomList = teacherId => roomsOf(teacherId).map(r => ({ id: r.id, name: r.name, grade: r.grade, code: r.code, linked: r.linked.length,
    students: r.own.length + r.linked.length, courses: r.courses.length }));
  const full = r => r.max_students > 0 && q.roomLinks.get(r.id).n + q.roomOwn.get(r.id).n >= r.max_students;
  const roomText = v => { const n = String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40); if (!n) fail(400, 'bad_name'); return n; };
  const gradeOf = v => Math.max(0, Math.min(13, Math.round(Number(v)) || 0));
  function myRoom(s, id) { const r = q.room.get(+id, s.family_id); if (!r) fail(404, 'not_found'); return r; }
  function setRoomCourses(s, room, ids) {
    q.clearCourses.run(room);
    (Array.isArray(ids) ? ids : []).slice(0, 40).forEach((id, i) => { if (q.ownCourse.get(String(id), s.family_id)) q.addCourse.run(room, String(id), i); });
  }
  const famLinks = id => q.ofFamily.all(id);
  // the teacher's linked student, or 404
  function linked(s, kidId) {
    isClass(s); parent(s);
    const l = q.active.get(s.family_id, +kidId);
    if (!l) fail(404, 'no_kid');
    return q.kid.get(l.kid_id);
  }

  // a class from a typed code (a wrong code answers slowly); is there room for one more student?
  async function roomByCode(v) {
    const code = String(v || '').trim().toLowerCase();
    const r = /^[a-z0-9-]{4,20}$/.test(code) ? q.roomByCode.get(code) : null;
    if (!r) { await pause(); fail(404, 'bad_class_code'); }
    return r;
  }
  function checkRoom(r) {
    if (full(r) || q.own.get(r.teacher_id).n + q.count.get(r.teacher_id).n >= maxKids(q.family.get(r.teacher_id))) fail(400, 'class_full');
  }

  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    // the teacher's classes (each: code, own students, linked students, courses)
    if (p === '/api/rooms' && m === 'GET') {
      const s = auth(req); isClass(s); parent(s);
      return { json: allOf(s.family_id) };
    }
    if (p === '/api/rooms' && m === 'POST') {
      const s = auth(req); isClass(s); parent(s);
      if (q.roomCount.get(s.family_id).n >= MAX_ROOMS) fail(400, 'too_many_rooms');
      const b = await body(req);
      const r = q.addRoom.run(s.family_id, roomText(b.name), gradeOf(b.grade ?? 2), newCode(), 1, 0, now());
      const id = Number(r.lastInsertRowid);
      if (b.courses) setRoomCourses(s, id, b.courses);
      changed();
      return { json: { room: roomsOf(s.family_id).find(x => x.id === id), rooms: roomsOf(s.family_id) } };
    }
    // students move to another class of the same teacher: a link (own or family account) changes class, an old profile of the
    // teacher's account too; results, stars and the account stay. Already in the other class: only leaves this one.
    const mv = /^\/api\/rooms\/(\d+)\/move$/.exec(p);
    if (mv && m === 'POST') {
      const s = auth(req); isClass(s); parent(s);
      const b = await body(req), from = +mv[1] ? myRoom(s, mv[1]) : { id: 0 };   // 0: accounts the teacher made that are in no class
      const to = myRoom(s, b.to);
      if (to.id === from.id) fail(400, 'same_room');
      const ids = Array.isArray(b.kids) ? b.kids.map(Number).filter(Number.isInteger).slice(0, 200) : [];
      if (!ids.length) fail(400, 'bad_list');
      let moved = 0;
      if (!from.id) {
        const free = new Map(q.loose.all(s.family_id).map(k => [k.id, k]));
        for (const id of new Set(ids)) {
          if (!free.has(id)) continue;
          checkRoom(to);
          q.add.run(s.family_id, id, free.get(id).family_id, now(), to.id); moved++;
        }
      } else for (const id of ids) {
        const l = q.activeRoom.get(from.id, id);
        const k = !l && q.kid.get(id);
        const ownHere = k && k.family_id === s.family_id && k.room_id === from.id;
        if (!l && !ownHere) continue;
        if (l && q.activeRoom.get(to.id, id)) { q.end.run(now(), l.id); moved++; continue; }
        if (full(to)) fail(400, 'class_full');
        if (l) q.moveLink.run(to.id, l.id); else q.setKidRoom.run(to.id, id);
        moved++;
      }
      changed();
      return { json: { moved, rooms: roomsOf(s.family_id) } };
    }
    let rm = /^\/api\/rooms\/(\d+)(\/code)?$/.exec(p);
    if (rm && m === 'PUT' && !rm[2]) {
      const s = auth(req); isClass(s); parent(s);
      const r = myRoom(s, rm[1]), b = await body(req);
      q.editRoom.run(b.name !== undefined ? roomText(b.name) : r.name, b.grade !== undefined ? gradeOf(b.grade) : r.grade,
        b.signup !== undefined ? (b.signup ? 1 : 0) : r.signup, b.maxStudents !== undefined ? Math.max(0, Math.min(200, Math.round(Number(b.maxStudents)) || 0)) : r.max_students, r.id);
      if (b.courses !== undefined) setRoomCourses(s, r.id, b.courses);
      changed();
      return { json: { room: roomsOf(s.family_id).find(x => x.id === r.id) } };
    }
    if (rm && m === 'POST' && rm[2]) {   // a new code: the old one stops working (students already in stay)
      const s = auth(req); isClass(s); parent(s);
      const r = myRoom(s, rm[1]);
      q.roomCode.run(newCode(), r.id);
      return { json: { room: roomsOf(s.family_id).find(x => x.id === r.id) } };
    }
    if (rm && m === 'DELETE' && !rm[2]) {   // the class ends: its students leave it; class, subjects and grade books are kept for a restore
      const s = auth(req); isClass(s); parent(s);
      const r = myRoom(s, rm[1]), t = now();
      q.dropRoom.run(t, r.id); q.endRoom.run(t, r.id); q.freeKids.run(r.id);
      changed();
      return { json: allOf(s.family_id) };
    }
    const back = /^\/api\/rooms\/(\d+)\/restore$/.exec(p);
    if (back && m === 'POST') {   // a deleted class comes back, with the students who are in no other class since
      const s = auth(req); isClass(s); parent(s);
      const r = q.goneOne.get(+back[1], s.family_id);
      if (!r) fail(404, 'not_found');
      if (q.roomCount.get(s.family_id).n >= MAX_ROOMS) fail(400, 'too_many_rooms');
      let room = maxKids(q.family.get(s.family_id)) - q.own.get(s.family_id).n - q.count.get(s.family_id).n, left = 0;   // places left in the account
      const links = q.goneLinks.all(r.id, r.removed), own = q.goneKids.all(r.id, s.family_id);
      q.dropRoom.run(0, r.id);
      for (const k of own) q.setKidRoom.run(r.id, k.id);
      for (const l of links) { if (room > 0 && q.ofKid.get(l.kid_id).n < MAX_CLASSES) { q.backLink.run(l.id); room--; } else left++; }
      changed();
      return { json: { ...allOf(s.family_id), back: own.length + links.length - left, left } };
    }
    // the old one-class page (before classes): the first class
    if (p === '/api/class' && m === 'GET') {
      const s = auth(req); isClass(s); parent(s);
      return { json: { code: q.rooms.all(s.family_id)[0]?.code || '', students: q.students.all(s.family_id), rooms: roomsOf(s.family_id) } };
    }
    if (p === '/api/links' && m === 'GET') return { json: { links: famLinks(auth(req).family_id) } };
    if (p === '/api/links' && m === 'POST') {
      const s = auth(req); parent(s);
      if (s.role === 'class') fail(400, 'class_only');
      const b = await body(req);
      const k = q.kid.get(Number(b.kid));
      if (!k || k.family_id !== s.family_id) fail(404, 'no_kid');
      const r = await roomByCode(b.code);
      if (!q.activeRoom.get(r.id, k.id)) {
        if (q.ofKid.get(k.id).n >= MAX_CLASSES) fail(400, 'too_many');
        checkRoom(r);
        q.add.run(r.teacher_id, k.id, s.family_id, now(), r.id);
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
      for (const [i, v] of Object.entries(b.marks).slice(0, 60)) if (/^\d{1,2}$/.test(i) && (MARKS.has(String(v)) || /^[01-]{1,20}$/.test(String(v)))) marks[i] = String(v);   // (a 'Bài giải': one 1 / 0 per step)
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
  handle.roomList = roomList;
  // a teacher's own student profile: its class (must be one of the teacher's)
  handle.setKidRoom = (s, kidId, room) => {
    if (s.role !== 'class') return;
    const r = room ? q.room.get(+room, s.family_id) : null;
    if (room && !r) fail(404, 'not_found');
    q.setKidRoom.run(r ? r.id : null, kidId);
  };
  // the classes of this account's kids: [{ kid, room }]
  handle.kidRooms = s => (s.role === 'class' ? q.ownRooms.all(s.family_id) : q.linkRooms.all(s.family_id));
  handle.roomCourses = room => q.roomCourses.all(room).map(c => c.id);
  handle.roomName = room => q.roomName.get(room);
  // a student signing up with a class code: the class (checked: code, sign-up on, room left)
  handle.signupRoom = async code => {
    const r = await roomByCode(code);
    if (!r.signup) fail(403, 'signup_off');
    checkRoom(r);
    return r;
  };
  handle.join = (r, kidId, familyId) => { q.add.run(r.teacher_id, kidId, familyId, now(), r.id); changed(); };
  // the teacher's own class (page routes in api.mjs), the room check, a linked student's link
  handle.myRoom = (s, id) => { isClass(s); parent(s); return myRoom(s, id); };
  handle.checkRoom = checkRoom;
  // everyone in one class (accounts in it, and old profiles of the teacher's account), for the grade book
  const ownInRoom = st('SELECT id, name, full_name AS fullName FROM kids WHERE family_id = ? AND room_id = ?');
  handle.roomStudents = (teacherId, roomId) => [
    ...q.students.all(teacherId).filter(l => l.room === +roomId).map(l => ({ id: l.id, name: l.name, fullName: l.fullName || '', username: l.username })),
    ...ownInRoom.all(teacherId, +roomId).map(k => ({ id: k.id, name: k.name, fullName: k.fullName || '', username: '' })),
  ];
  handle.link = (s, kidId) => q.active.get(s.family_id, +kidId);
  // the same for /api/rooms/0/…: an account this teacher made whose student is in no class
  handle.looseLink = (s, kidId) => { isClass(s); parent(s); const k = q.loose.all(s.family_id).find(x => x.id === +kidId); return k ? { kid_id: k.id, family_id: k.family_id } : null; };
  handle.looseCount = teacherId => q.loose.all(teacherId).length;
  return handle;
}
