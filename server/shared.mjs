// Shared templates (khung chung) for grade-book frames and courses (THIET-KE-KHUNG-CHUNG.md).
// Two stores: the built-in ones (frames in js/grade-calc.js, courses in server/mau) and the rows of shared_tpls.
// A teacher proposes one of her own frames / courses (a snapshot); the admin approves it (a new shared template, or it
// replaces one), rejects it, or makes a teacher's frame / course shared directly. The admin can hide, rename or delete.
// Every class gets its own copy when it uses a template, so changing a shared template never changes a class.
import { randomBytes } from 'node:crypto';

const KINDS = new Set(['frame', 'course']);
const MAX_ASK = 10;   // a teacher's proposals waiting at once
const ID = /^[\w-]{1,40}$/;

// builtins: { frame: () => [{ id, name, note, data }], course: () => [...] }
export function createShared({ db, now, auth, fail, body, builtins }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shared_tpls (
      kind TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', data TEXT NOT NULL,
      author_id INTEGER NOT NULL DEFAULT 0, source TEXT NOT NULL DEFAULT '', replaces TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (kind, id)
    );
  `);
  // the admin's answer to a proposal (why not, or a note with the approval): shown to the teacher (THIET-KE-QUAN-TRI.md)
  if (!db.prepare('PRAGMA table_info(shared_tpls)').all().some(c => c.name === 'reply')) db.exec("ALTER TABLE shared_tpls ADD COLUMN reply TEXT NOT NULL DEFAULT ''");
  // status: 'ok' shared, 'off' hidden by the admin (a built-in id: hides the built-in), 'ask' waiting,
  // 'no' rejected, 'done' approved as a replacement (its content went into another template), 'gone' deleted
  // prepared on first use: grade_frames is made by the grades module, created after this one
  const cache = new Map();
  const st = sql => ({ get: (...a) => prep(sql).get(...a), all: (...a) => prep(sql).all(...a), run: (...a) => prep(sql).run(...a) });
  const prep = sql => cache.get(sql) || cache.set(sql, db.prepare(sql)).get(sql);
  const q = {
    all: st('SELECT * FROM shared_tpls WHERE kind = ? ORDER BY created'),
    one: st('SELECT * FROM shared_tpls WHERE kind = ? AND id = ?'),
    any: st("SELECT * FROM shared_tpls WHERE status <> 'gone' ORDER BY updated DESC"),
    mine: st("SELECT * FROM shared_tpls WHERE author_id = ? AND status IN ('ask', 'no', 'ok', 'done') ORDER BY updated DESC"),
    asking: st("SELECT COUNT(*) AS n FROM shared_tpls WHERE author_id = ? AND status = 'ask'"),
    add: st('INSERT INTO shared_tpls (kind, id, name, note, data, author_id, source, replaces, status, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    put: st(`INSERT INTO shared_tpls (kind, id, name, note, data, author_id, source, replaces, status, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, '', 'ok', ?, ?)
      ON CONFLICT (kind, id) DO UPDATE SET name = excluded.name, note = excluded.note, data = excluded.data, author_id = excluded.author_id,
      source = excluded.source, status = 'ok', updated = excluded.updated`),
    status: st('UPDATE shared_tpls SET status = ?, updated = ? WHERE kind = ? AND id = ?'),
    rename: st('UPDATE shared_tpls SET name = ?, note = ?, updated = ? WHERE kind = ? AND id = ?'),
    reply: st('UPDATE shared_tpls SET reply = ? WHERE kind = ? AND id = ?'),
    frameAny: st('SELECT g.id, g.name, g.data, g.updated, f.username AS who FROM grade_frames g JOIN families f ON f.id = g.teacher_id WHERE g.id = ? AND g.removed = 0'),
    courseAny: st("SELECT c.id, c.name, c.data, c.updated, f.username AS who FROM courses c JOIN families f ON f.id = c.family_id WHERE c.id = ? AND c.hidden < 2 AND f.role = 'class'"),
    frame: st('SELECT id, name, data, teacher_id AS owner FROM grade_frames WHERE id = ? AND removed = 0'),
    course: st('SELECT id, name, data, family_id AS owner FROM courses WHERE id = ? AND hidden < 2'),
    frames: st('SELECT g.id, g.name, g.data, g.updated, f.username AS who FROM grade_frames g JOIN families f ON f.id = g.teacher_id WHERE g.removed = 0 ORDER BY g.updated DESC LIMIT 300'),
    courses: st("SELECT c.id, c.name, c.data, c.updated, f.username AS who FROM courses c JOIN families f ON f.id = c.family_id WHERE c.hidden < 2 AND f.role = 'class' ORDER BY c.updated DESC LIMIT 300"),
    who: st("SELECT COALESCE(NULLIF(display_name, ''), username) AS name FROM families WHERE id = ?"),
  };
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
  const parse = s => { try { return JSON.parse(s); } catch { return {}; } };
  const kindOf = k => { if (!KINDS.has(k)) fail(400, 'bad_kind'); return k; };
  const bName = n => (Array.isArray(n) ? n[0] : n);
  const author = id => (id ? q.who.get(id)?.name || '' : '');
  // a short summary for lists: columns of a frame, topics / lessons of a course
  function size(kind, d) {
    if (kind === 'frame') { let n = 0; const w = a => (a || []).forEach(x => (x.kind === 'group' ? w(x.items) : n++)); w(d.items); return { cols: n }; }
    return { icon: d.icon || '📘', grade: d.grade, topics: (d.topics || []).length, lessons: (d.topics || []).reduce((a, tp) => a + (tp.lessons || []).length, 0) };
  }
  const view = (kind, r, d, extra = {}) => ({ kind, id: r.id, name: r.name, note: r.note || '', author: author(r.author_id), updated: r.updated || 0, ...size(kind, d), ...extra });

  // the shared templates a teacher can use: built-ins (unless hidden or replaced) then the approved ones
  function usable(kind) {
    const rows = q.all.all(kind), byId = new Map(rows.map(r => [r.id, r]));
    const out = [];
    for (const b of builtins[kind]()) {
      const r = byId.get(b.id);
      if (r && r.status === 'off') continue;
      out.push(r && r.status === 'ok' ? { ...view(kind, r, parse(r.data), { builtin: true }), data: parse(r.data) } : { ...view(kind, { id: b.id, name: bName(b.name), note: b.note }, b.data, { builtin: true }), nameEn: Array.isArray(b.name) ? b.name[1] : '', data: b.data });
    }
    const ids = new Set(builtins[kind]().map(b => b.id));
    for (const r of rows) if (r.status === 'ok' && !ids.has(r.id)) out.push({ ...view(kind, r, parse(r.data)), data: parse(r.data) });
    return out;
  }
  // one shared template's content (a copy), or null
  const get = (kind, id) => { const x = usable(kind).find(t => t.id === String(id)); return x ? { name: x.name, note: x.note, data: structuredClone(x.data) } : null; };
  const strip = ({ data, ...x }) => x;

  // a snapshot of the teacher's own frame / course (pinned tests are the teacher's own: not shared)
  function snapshot(kind, id, s) {
    const r = q[kind].get(String(id));
    if (!r || (s && r.owner !== s.family_id)) fail(404, 'not_found');
    const d = parse(r.data);
    if (kind === 'frame') return { name: r.name, data: { ...d, locked: false, pub: false }, owner: r.owner };
    for (const tp of d.topics || []) tp.tests = [];
    delete d.id; delete d.hidden; delete d.updated;
    return { name: d.name || r.name, data: d, owner: r.owner };
  }
  const isAdmin = s => { if (s.role !== 'admin') fail(403, 'admin_only'); return s; };
  const teacher = s => { if (s.role !== 'class') fail(403, 'class_only'); return s; };

  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (!p.startsWith('/api/shared')) return null;
    const s = auth(req);
    if (p === '/api/shared' && m === 'GET') {
      if (s.role !== 'class' && s.role !== 'admin') fail(403, 'class_only');
      return { json: { list: usable(kindOf(url.searchParams.get('kind'))).map(strip) } };
    }
    // a teacher's proposals and what came of them
    if (p === '/api/shared/mine' && m === 'GET') {
      teacher(s);
      return { json: { list: q.mine.all(s.family_id).map(r => ({ ...view(r.kind, r, parse(r.data)), status: r.status, source: r.source, replaces: r.replaces, updated: r.updated, reply: r.reply || '' })) } };
    }
    if (p === '/api/shared/propose' && m === 'POST') {
      teacher(s);
      const b = await body(req), kind = kindOf(b.kind);
      if (q.asking.get(s.family_id).n >= MAX_ASK) fail(400, 'too_many_asks');
      const snap = snapshot(kind, b.source, s);
      const replaces = b.replaces ? String(b.replaces) : '';
      if (replaces && !usable(kind).some(t => t.id === replaces)) fail(404, 'not_found');
      const id = `s${randomBytes(5).toString('hex')}`, t = now();
      q.add.run(kind, id, text(b.name, 60) || snap.name, text(b.note, 300), JSON.stringify(snap.data), s.family_id, String(b.source), replaces, 'ask', t, t);
      return { json: { ok: true, id } };
    }
    // ── admin ──
    if (p === '/api/shared/admin' && m === 'GET') {
      isAdmin(s);
      const usableIds = { frame: new Set(usable('frame').map(x => x.id)), course: new Set(usable('course').map(x => x.id)) };
      const rows = q.any.all().map(r => ({ ...view(r.kind, r, parse(r.data)), status: r.status, replaces: r.replaces, updated: r.updated, data: r.status === 'ask' ? parse(r.data) : undefined }));
      const shared = ['frame', 'course'].flatMap(kind => {
        const list = usable(kind).map(x => ({ ...strip(x), kind, status: 'ok' }));
        // hidden ones, to show again
        for (const r of q.all.all(kind)) if (r.status === 'off' && !usableIds[kind].has(r.id)) {
          const b = builtins[kind]().find(x => x.id === r.id);
          list.push(b ? { ...view(kind, { id: b.id, name: bName(b.name), note: b.note }, b.data, { builtin: true }), status: 'off' } : { ...view(kind, r, parse(r.data)), status: 'off' });
        }
        return list;
      });
      const theirs = kind => q[kind === 'frame' ? 'frames' : 'courses'].all().map(r => ({ kind, id: r.id, name: r.name, who: r.who, updated: r.updated, ...size(kind, parse(r.data)) }));
      return { json: { asks: rows.filter(r => r.status === 'ask'), shared, teachers: [...theirs('frame'), ...theirs('course')] } };
    }
    // one template with its whole content, for the admin to look through before deciding:
    // ?src=own a teacher's own frame / course; otherwise a proposal, a shared or hidden one, or a built-in
    const one = p.match(/^\/api\/shared\/admin\/(frame|course)\/([\w-]{1,40})$/);
    if (one && m === 'GET') {
      isAdmin(s);
      const [, kind, id] = one;
      if (url.searchParams.get('src') === 'own') {
        const r = q[kind === 'frame' ? 'frameAny' : 'courseAny'].get(id);
        if (!r) fail(404, 'not_found');
        return { json: { kind, id: r.id, name: r.name, note: '', status: 'own', who: r.who, updated: r.updated, data: parse(r.data), ...size(kind, parse(r.data)) } };
      }
      const r = q.one.get(kind, id), b = builtins[kind]().find(x => x.id === id);
      if (!r && !b) fail(404, 'not_found');
      const used = usable(kind).find(x => x.id === id);
      const d = r ? parse(r.data) : b.data;
      const out = { ...view(kind, r || { id, name: bName(b.name), note: b.note }, d, b ? { builtin: true } : {}), status: r ? (b && r.status === 'ok' ? 'ok' : r.status) : 'ok',
        data: used && r?.status !== 'ask' ? used.data : d, replaces: r?.replaces || '', reply: r?.reply || '', updated: r?.updated || 0, created: r?.created || 0 };
      if (out.replaces) { const old = usable(kind).find(x => x.id === out.replaces); out.replacesName = old ? old.name : out.replaces; }
      return { json: out };
    }
    const am = p.match(/^\/api\/shared\/admin\/(frame|course)\/([\w-]{1,40})$/);
    if (am && m === 'POST') {
      isAdmin(s);
      const [, kind, id] = am, b = await body(req), t = now();
      const r = q.one.get(kind, id), builtin = builtins[kind]().find(x => x.id === id);
      switch (b.action) {
        case 'ok': {        // approve a proposal: a new shared template, or its content replaces another one
          if (!r || r.status !== 'ask') fail(404, 'not_found');
          q.reply.run(text(b.reply, 300), kind, id);
          if (r.replaces && usable(kind).some(x => x.id === r.replaces)) {
            const old = get(kind, r.replaces);
            q.put.run(kind, r.replaces, text(b.name, 60) || old.name, r.note || old.note || '', r.data, r.author_id, r.source, t, t);
            q.status.run('done', t, kind, id);
          } else q.status.run('ok', t, kind, id);
          break;
        }
        case 'no': if (!r || r.status !== 'ask') fail(404, 'not_found'); q.status.run('no', t, kind, id); q.reply.run(text(b.reply, 300), kind, id); break;
        case 'off':         // hide a shared template (a built-in one too)
          if (r) q.status.run('off', t, kind, id);
          else if (builtin) q.add.run(kind, id, bName(builtin.name), builtin.note || '', JSON.stringify(builtin.data), 0, '', '', 'off', t, t);
          else fail(404, 'not_found');
          break;
        case 'on':
          if (!r || r.status !== 'off') fail(404, 'not_found');
          // a built-in that was only hidden: the row goes, the built-in shows again
          if (builtin && !r.author_id && r.data === JSON.stringify(builtin.data)) db.prepare('DELETE FROM shared_tpls WHERE kind = ? AND id = ?').run(kind, id);
          else q.status.run('ok', t, kind, id);
          break;
        case 'rename':
          if (r) q.rename.run(text(b.name, 60) || r.name, text(b.note, 300), t, kind, id);
          else if (builtin) q.put.run(kind, id, text(b.name, 60) || bName(builtin.name), text(b.note, 300), JSON.stringify(builtin.data), 0, '', t, t);
          else fail(404, 'not_found');
          break;
        case 'delete':      // an approved one goes for good (a built-in can only be hidden)
          if (!r || builtin) fail(400, 'builtin');
          q.status.run('gone', t, kind, id);
          break;
        case 'promote': {   // a teacher's own frame / course made shared at once
          const snap = snapshot(kind, id, null);
          q.add.run(kind, `s${randomBytes(5).toString('hex')}`, text(b.name, 60) || snap.name, text(b.note, 300), JSON.stringify(snap.data), snap.owner, id, '', 'ok', t, t);
          break;
        }
        default: fail(400, 'bad_action');
      }
      return { json: { ok: true } };
    }
    return null;
  }
  handle.get = get;
  handle.asking = () => q.any.all().filter(r => r.status === 'ask').length;
  handle.usable = kind => usable(kind).map(strip);
  return handle;
}
