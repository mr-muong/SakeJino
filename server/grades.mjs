// Grade books of a teacher's classes (THIET-KE-SO-DIEM.md): a frame (tree of weighted groups and columns) and the scores.
// The maths lives in js/grade-calc.js (shared with the page and the checks).
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';

// The grade maths is one file shared with the page (js/grade-calc.js). In the repo it sits next to this folder;
// on the home mini PC the server runs from C:\DaoKhamPha\server and the site from C:\DaoKhamPha\site (deploy/cap-nhat.ps1).
const calcUrl = ['../js/grade-calc.js', '../site/js/grade-calc.js'].map(p => new URL(p, import.meta.url)).find(u => existsSync(u));
if (!calcUrl) throw new Error('grade-calc.js not found next to the server (../js or ../site/js)');
const { walk, cols, findNode, MAX_ITEMS, MAX_DEPTH, FRAMES } = await import(calcUrl.href);

// the built-in frames, for the shared templates (server/shared.mjs)
export const builtinFrames = () => Object.entries(FRAMES).map(([id, f]) => ({ id, name: f.name, note: '', data: { scale: 10, decimals: 1, items: f.items() } }));

const MAX_BOOKS = 30;   // per class
const MAX_FRAMES = 30;  // a teacher's own frames

export function createGrades({ db, now, auth, fail, body, classes, shared }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS gradebooks (
      id TEXT PRIMARY KEY, teacher_id INTEGER NOT NULL, room_id INTEGER NOT NULL, name TEXT NOT NULL,
      data TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL, updated INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS gradebooks_room ON gradebooks(room_id);
    CREATE TABLE IF NOT EXISTS grade_frames (
      id TEXT PRIMARY KEY, teacher_id INTEGER NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}',
      created INTEGER NOT NULL, updated INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS grade_frames_teacher ON grade_frames(teacher_id);
    CREATE TABLE IF NOT EXISTS grades (
      book_id TEXT NOT NULL, item_id TEXT NOT NULL, kid_id INTEGER NOT NULL, v REAL, mark TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL, PRIMARY KEY (book_id, item_id, kid_id)
    );
  `);
  const st = sql => db.prepare(sql);
  const q = {
    ofRoom: st('SELECT id, name, data, updated FROM gradebooks WHERE room_id = ? AND removed = 0 ORDER BY created'),
    one: st('SELECT * FROM gradebooks WHERE id = ? AND removed = 0'),
    count: st('SELECT COUNT(*) AS n FROM gradebooks WHERE room_id = ? AND removed = 0'),
    add: st('INSERT INTO gradebooks (id, teacher_id, room_id, name, data, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    save: st('UPDATE gradebooks SET name = ?, data = ?, updated = ? WHERE id = ?'),
    drop: st('UPDATE gradebooks SET removed = ? WHERE id = ?'),
    scores: st('SELECT item_id, kid_id, v, mark, note FROM grades WHERE book_id = ?'),
    put: st(`INSERT INTO grades (book_id, item_id, kid_id, v, mark, note, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (book_id, item_id, kid_id) DO UPDATE SET v = excluded.v, mark = excluded.mark, note = excluded.note, updated = excluded.updated`),
    clear: st('DELETE FROM grades WHERE book_id = ? AND item_id = ? AND kid_id = ?'),
    kidData: st('SELECT id, data FROM kids WHERE id = ?'),
    kidScores: st('SELECT item_id, v, mark FROM grades WHERE book_id = ? AND kid_id = ?'),
    frames: st('SELECT id, name, data, updated FROM grade_frames WHERE teacher_id = ? AND removed = 0 ORDER BY name'),
    frame: st('SELECT * FROM grade_frames WHERE id = ? AND teacher_id = ? AND removed = 0'),
    frameCount: st('SELECT COUNT(*) AS n FROM grade_frames WHERE teacher_id = ? AND removed = 0'),
    addFrame: st('INSERT INTO grade_frames (id, teacher_id, name, data, created, updated) VALUES (?, ?, ?, ?, ?, ?)'),
    saveFrame: st('UPDATE grade_frames SET name = ?, data = ?, updated = ? WHERE id = ?'),
    dropFrame: st('UPDATE grade_frames SET removed = ? WHERE id = ?'),
    roomInfo: st(`SELECT r.name, COALESCE(NULLIF(f.display_name, ''), f.username) AS teacher FROM classrooms r JOIN families f ON f.id = r.teacher_id WHERE r.id = ? AND r.removed = 0`),
  };
  const newId = () => randomBytes(5).toString('hex');
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

  // a frame from the page: checked and cleaned (ids kept, unknown fields dropped)
  function cleanFrame(b) {
    if (!b || typeof b !== 'object' || !Array.isArray(b.items)) fail(400, 'bad_book');
    const seen = new Set();
    let count = 0;
    const node = (n, depth) => {
      if (!n || typeof n !== 'object') fail(400, 'bad_book');
      if (++count > MAX_ITEMS || depth >= MAX_DEPTH) fail(400, 'book_too_big');
      const id = /^[a-z0-9_-]{1,16}$/i.test(n.id) && !seen.has(n.id) ? n.id : newId();
      seen.add(id);
      const name = text(n.name, 60) || '—';
      const w = Math.max(0, Math.min(1000, Math.round((Number(n.w) || 0) * 100) / 100));
      if (n.kind === 'group') return { id, name, w, kind: 'group', open: n.open !== false, items: (Array.isArray(n.items) ? n.items : []).map(c => node(c, depth + 1)) };
      const max = Math.max(0.01, Math.min(1000, Number(n.max) || 10));
      const src = n.src && typeof n.src === 'object' && /^[\w.-]{1,80}$/.test(n.src.exam || '')
        ? { exam: n.src.exam, pick: ['best', 'last', 'first'].includes(n.src.pick) ? n.src.pick : 'best' } : undefined;
      return { id, name, w, kind: 'col', max, ...(n.locked ? { locked: true } : {}), ...(n.pub ? { pub: true } : {}), ...(src ? { src } : {}) };
    };
    const items = b.items.map(n => node(n, 0));
    return {
      scale: Math.max(1, Math.min(100, Number(b.scale) || 10)), decimals: Math.max(0, Math.min(2, Math.round(Number(b.decimals ?? 1)))),
      final: !!b.final, letters: !!b.letters, pub: !!b.pub, locked: !!b.locked, items,
    };
  }
  const data = r => { try { return JSON.parse(r.data); } catch { return { items: [] }; } };
  const view = r => ({ id: r.id, room: r.room_id, name: r.name, updated: r.updated, ...data(r) });

  // the teacher's book (its class must be the teacher's)
  function myBook(s, id) {
    const r = q.one.get(String(id));
    if (!r || r.teacher_id !== s.family_id) fail(404, 'not_found');
    classes.myRoom(s, r.room_id);
    return r;
  }
  const scoresOf = id => {
    const out = {};
    for (const g of q.scores.all(id)) ((out[g.kid_id] ||= {})[g.item_id] = { v: g.v, m: g.mark, n: g.note });
    return out;
  };

  // a teacher's own frames (only the structure, never marks): made from a book or a ready frame, used for new books
  const teacher = req => { const s = auth(req); if (s.role !== 'class') fail(403, 'class_only'); return s; };
  const asFrame = b => ({ ...cleanFrame(b), locked: false });   // a frame never starts a book locked
  const myFrame = (s, id) => { const r = q.frame.get(String(id), s.family_id); if (!r) fail(404, 'not_found'); return r; };
  const frameView = r => ({ id: r.id, name: r.name, updated: r.updated, ...data(r) });

  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (p === '/api/frames' && m === 'GET') {
      const s = teacher(req);
      return { json: { frames: q.frames.all(s.family_id).map(r => ({ id: r.id, name: r.name, updated: r.updated, cols: cols(data(r)).length })) } };
    }
    if (p === '/api/frames' && m === 'POST') {
      const s = teacher(req);
      if (q.frameCount.get(s.family_id).n >= MAX_FRAMES) fail(400, 'too_many_frames');
      const b = await body(req);
      // 'from': start from a shared template (built-in or approved)
      const from = b.from ? shared.get('frame', b.from) : null;
      if (b.from && !from) fail(404, 'not_found');
      const id = newId(), t = now();
      q.addFrame.run(id, s.family_id, text(b.name, 60) || 'Khung điểm', JSON.stringify(asFrame(from ? from.data : b.book)), t, t);
      return { json: { frame: frameView(q.frame.get(id, s.family_id)) } };
    }
    let fm = p.match(/^\/api\/frames\/([a-f0-9]{10})$/);
    if (fm && m === 'GET') { const s = teacher(req); return { json: { frame: frameView(myFrame(s, fm[1])) } }; }
    if (fm && m === 'PUT') {
      const s = teacher(req); const r = myFrame(s, fm[1]);
      const b = (await body(req)).book || {};
      q.saveFrame.run(text(b.name, 60) || r.name, JSON.stringify(asFrame(b)), now(), r.id);
      return { json: { frame: frameView(myFrame(s, r.id)) } };
    }
    if (fm && m === 'DELETE') { const s = teacher(req); const r = myFrame(s, fm[1]); q.dropFrame.run(now(), r.id); return { json: { ok: true } }; }
    // every book of the teacher's classes with its columns (the 'Write the marks into' box when giving a test)
    if (p === '/api/books' && m === 'GET') {
      const s = teacher(req);
      const out = [];
      for (const room of classes.roomList(s.family_id)) for (const b of q.ofRoom.all(room.id)) {
        const d = data(b), path = [];
        walk(d.items, (n, dd) => { path[dd] = n.name; if (n.kind === 'col') out.push({ book: b.id, bookName: b.name, room: room.id, roomName: room.name,
          locked: !!d.locked, col: n.id, name: path.slice(0, dd + 1).join(' › '), exam: n.src?.exam || '' }); });
      }
      return { json: { cols: out } };
    }
    // one column takes its marks from a test (the test given to the class); exam '' unlinks it
    let lk = p.match(/^\/api\/books\/([a-f0-9]{10})\/link$/);
    if (lk && m === 'POST') {
      const s = auth(req); const r = myBook(s, lk[1]);
      const book = data(r);
      if (book.locked) fail(400, 'book_locked');
      const b = await body(req), col = findNode(book, String(b.col || ''));
      if (!col || col.kind !== 'col') fail(404, 'not_found');
      const exam = String(b.exam || '');
      if (exam && !/^[\w.-]{1,80}$/.test(exam)) fail(400, 'bad_exam');
      if (exam) col.src = { exam, pick: ['best', 'last', 'first'].includes(b.pick) ? b.pick : (col.src?.pick || 'best') }; else delete col.src;
      q.save.run(r.name, JSON.stringify(book), now(), r.id);
      return { json: { book: view(q.one.get(r.id)) } };
    }
    let mm = p.match(/^\/api\/rooms\/(\d+)\/books$/);
    if (mm && m === 'GET') {
      const s = auth(req); classes.myRoom(s, mm[1]);
      return { json: { books: q.ofRoom.all(+mm[1]).map(r => ({ id: r.id, name: r.name, updated: r.updated, cols: cols(data(r)).length })) } };
    }
    if (mm && m === 'POST') {
      const s = auth(req); const room = classes.myRoom(s, mm[1]);
      if (q.count.get(room.id).n >= MAX_BOOKS) fail(400, 'too_many_books');
      const b = await body(req);
      // a ready frame ('chung', 'a1', 'trong') or one of the teacher's own ('f:<id>')
      const own = /^f:[a-f0-9]{10}$/.test(b.frame || '') && q.frame.get(b.frame.slice(2), s.family_id);
      const sh = !own && b.frame ? shared.get('frame', String(b.frame)) : null;
      const book = own ? asFrame(data(own)) : sh ? asFrame(sh.data) : cleanFrame({ scale: 10, decimals: 1, items: FRAMES.trong.items() });
      const id = newId(), t = now();
      q.add.run(id, s.family_id, room.id, text(b.name, 60) || 'Sổ điểm', JSON.stringify(book), t, t);
      return { json: { book: view(q.one.get(id)) } };
    }
    mm = p.match(/^\/api\/books\/([a-f0-9]{10})$/);
    if (mm && m === 'GET') {
      const s = auth(req); const r = myBook(s, mm[1]);
      return { json: { book: view(r), students: classes.roomStudents(s.family_id, r.room_id), scores: scoresOf(r.id) } };
    }
    if (mm && m === 'PUT') {
      const s = auth(req); const r = myBook(s, mm[1]);
      const b = (await body(req)).book || {};
      let book = cleanFrame(b), name = text(b.name, 60) || r.name;
      const old = data(r);
      if (old.locked) { book = { ...old, locked: book.locked, pub: book.pub, letters: book.letters }; name = r.name; }
      q.save.run(name, JSON.stringify(book), now(), r.id);
      return { json: { book: view(q.one.get(r.id)) } };
    }
    if (mm && m === 'DELETE') {
      const s = auth(req); const r = myBook(s, mm[1]);
      q.drop.run(now(), r.id);
      return { json: { ok: true } };
    }
    mm = p.match(/^\/api\/books\/([a-f0-9]{10})\/scores$/);
    if (mm && m === 'PUT') {
      const s = auth(req); const r = myBook(s, mm[1]);
      const book = data(r), kids = new Set(classes.roomStudents(s.family_id, r.room_id).map(k => k.id));
      if (book.locked) fail(400, 'book_locked');
      const changes = (await body(req)).changes;
      if (!Array.isArray(changes) || changes.length > 5000) fail(400, 'bad_scores');
      const t = now(), bad = [];
      db.exec('BEGIN');
      try {
        for (const c of changes) {
          const col = findNode(book, String(c?.col));
          if (!col || col.kind !== 'col' || !kids.has(+c.kid)) { bad.push({ kid: c?.kid, col: c?.col, error: 'not_found' }); continue; }
          if (col.locked) { bad.push({ kid: c.kid, col: c.col, error: 'locked' }); continue; }
          const mark = ['absent', 'exempt'].includes(c.m) ? c.m : '';
          const v = c.v === null || c.v === undefined || c.v === '' || mark ? null : Number(c.v);
          if (v !== null && (!Number.isFinite(v) || v < 0 || v > col.max)) { bad.push({ kid: c.kid, col: c.col, error: 'bad_score' }); continue; }
          const note = text(c.n, 200);
          if (v === null && !mark && !note) q.clear.run(r.id, col.id, +c.kid);
          else q.put.run(r.id, col.id, +c.kid, v === null ? null : Math.round(v * 100) / 100, mark, note, t);
        }
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return { json: { ok: true, bad } };
    }
    // step 2: the class's test results, to fill columns linked to a test (score /10 → the column's scale on the page)
    mm = p.match(/^\/api\/books\/([a-f0-9]{10})\/exams$/);
    if (mm && m === 'GET') {
      const s = auth(req); const r = myBook(s, mm[1]);
      const exams = {}, results = {};
      for (const k of classes.roomStudents(s.family_id, r.room_id)) {
        let d = {}; try { d = JSON.parse(q.kidData.get(k.id)?.data || '{}'); } catch { /* empty */ }
        for (const [id, x] of Object.entries(d.exams || {}).slice(0, 300)) {
          if (!x || !x.name || !Number(x.tries)) continue;
          const e = exams[id] ||= { id, name: String(x.name).slice(0, 80), subject: String(x.subject || '').slice(0, 8), n: 0 };
          e.n++;
          (results[k.id] ||= {})[id] = { best: Number(x.best) || 0, last: Number(x.last ?? x.best) || 0, first: Number(x.hist?.at?.(-1)?.score ?? x.last) || 0 };
        }
      }
      return { json: { exams: Object.values(exams).sort((a, b) => a.name.localeCompare(b.name, 'vi')), results } };
    }
    // step 3: a family (or a student's own account) reads the published marks of its kids
    if (p === '/api/my-grades' && m === 'GET') {
      const s = auth(req);
      const out = [];
      for (const { kid, room } of classes.kidRooms(s)) {
        const info = q.roomInfo.get(room); if (!info) continue;
        for (const b of q.ofRoom.all(room)) {
          const book = data(b);
          const pubCols = cols(book).filter(c => book.pub || c.pub);
          if (!pubCols.length) continue;
          const sc = {};
          for (const g of q.kidScores.all(b.id, kid)) if (pubCols.some(c => c.id === g.item_id)) sc[g.item_id] = { v: g.v, m: g.mark };
          out.push({ kid, room: info.name, teacher: info.teacher, id: b.id, name: b.name, all: !!book.pub,
            book: book.pub ? { scale: book.scale, decimals: book.decimals, final: book.final, letters: book.letters, items: book.items }
              : { scale: book.scale, decimals: book.decimals, items: pubCols.map(c => ({ id: c.id, name: c.name, kind: 'col', max: c.max, w: c.w })) },
            scores: sc });
        }
      }
      return { json: { books: out } };
    }
    return null;
  }
  handle.cleanFrame = cleanFrame;
  return handle;
}
