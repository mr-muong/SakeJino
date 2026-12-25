// Test library (THIET-KE-TAI-KHOAN.md). Tests imported from paper:
// - by the admin (Dev): shown to every kid of that grade;
// - by a family or a class (đợt 2): shown to that account's kids only, until it asks to share it and the admin approves.
// Reading from paper costs the mini PC time: each account has pages per day (the admin none) and one test at a time.
// Import: the page uploads a file -> this server sends it to the doc-scan service (its token stays here, read from a
// file at each call) -> the page asks for the job until it is done -> gets result.json + the picture crops (kept in
// <data>/scan-tmp/<job>/ for 2 days) -> the admin checks the draft (js/admin-import.js) -> publishes it here.
// Published tests live in the 'library' table; their pictures in <data>/library-img/<id>/. A test is hidden, never deleted
// (kids' results point at it).
// doc-scan settings: <data>/config.json "docScan": { "url": "http://127.0.0.1:8847/v1", "tokenFile": "C:\\...\\token.txt" }
// or the environment variables DKP_DOCSCAN_URL / DKP_DOCSCAN_TOKEN_FILE.
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync, statSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_UPLOAD = 25 * 1024 * 1024;
const TMP_KEEP_MS = 2 * 86400000;
const SUBJECTS = new Set(['toan', 'tv', 'ta']);
const FILE = /^[\w.-]{1,80}\.(png|jpe?g|webp)$/i;
const JOB = /^[a-f0-9]{8,64}$/;

export function createLibrary({ db, dataDir, config, now, auth, admin, parent, fail, body, scanQuota }) {
  // test frames ("khung đề", THIET-KE-BAI-THI.md): a layout of parts (kind, how many questions, points each) to make tests from
  db.exec(`CREATE TABLE IF NOT EXISTS test_frames (
      id TEXT PRIMARY KEY, family_id INTEGER NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}',
      created INTEGER NOT NULL, updated INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS test_frames_family ON test_frames(family_id);`);
  const tf = {
    mine: db.prepare('SELECT * FROM test_frames WHERE family_id = ? AND removed = 0 ORDER BY updated DESC'),
    one: db.prepare('SELECT * FROM test_frames WHERE id = ? AND family_id = ? AND removed = 0'),
    count: db.prepare('SELECT COUNT(*) AS n FROM test_frames WHERE family_id = ? AND removed = 0'),
    add: db.prepare('INSERT INTO test_frames (id, family_id, name, data, created, updated) VALUES (?, ?, ?, ?, ?, ?)'),
    save: db.prepare('UPDATE test_frames SET name = ?, data = ?, updated = ? WHERE id = ?'),
    drop: db.prepare('UPDATE test_frames SET removed = 1, updated = ? WHERE id = ?'),
  };
  const MAX_TFRAMES = 50;
  // the admin's answer to a share ask (THIET-KE-QUAN-TRI.md): why it was declined, or a note with the approval
  if (!db.prepare('PRAGMA table_info(library)').all().some(c => c.name === 'share_note')) db.exec("ALTER TABLE library ADD COLUMN share_note TEXT NOT NULL DEFAULT ''");
  const WITH_OWNER = 'SELECT l.*, f.username AS owner, f.role AS owner_role FROM library l LEFT JOIN families f ON f.id = l.family_id';
  const q = {
    all: db.prepare(`${WITH_OWNER} ORDER BY l.grade, l.subject, l.term, l.created`),
    mine: db.prepare(`${WITH_OWNER} WHERE l.family_id = ? ORDER BY l.grade, l.subject, l.term, l.created`),
    // what a kid of this account sees: the admin's tests, approved shared tests, and the account's own
    // (and, đợt 3, the tests of the classes its kids are linked to)
    visible: db.prepare(`${WITH_OWNER} WHERE l.hidden = 0 AND (l.family_id IS NULL OR f.role = 'admin' OR l.share = 'ok' OR l.family_id = ?
      OR l.family_id IN (SELECT class_id FROM class_links WHERE family_id = ? AND removed = 0)) ORDER BY l.grade, l.subject, l.term, l.created`),
    inClass: db.prepare('SELECT 1 FROM class_links WHERE class_id = ? AND family_id = ? AND removed = 0 LIMIT 1'),
    asked: db.prepare(`${WITH_OWNER} WHERE l.share = 'asked' ORDER BY l.share_at`),
    one: db.prepare(`${WITH_OWNER} WHERE l.id = ?`),
    add: db.prepare('INSERT INTO library (id, grade, subject, term, name, data, family_id, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    save: db.prepare('UPDATE library SET grade = ?, subject = ?, term = ?, name = ?, data = ?, updated = ? WHERE id = ?'),
    hide: db.prepare('UPDATE library SET hidden = ?, updated = ? WHERE id = ?'),
    share: db.prepare('UPDATE library SET share = ?, share_at = ?, updated = ? WHERE id = ?'),
    shareNote: db.prepare('UPDATE library SET share_note = ? WHERE id = ?'),
    job: db.prepare('SELECT * FROM scan_jobs WHERE id = ? AND family_id = ?'),
    addJob: db.prepare('INSERT OR IGNORE INTO scan_jobs (id, family_id, created) VALUES (?, ?, ?)'),
    endJob: db.prepare('UPDATE scan_jobs SET done = 1, pages = ? WHERE id = ? AND family_id = ? AND done = 0'),
    busy: db.prepare('SELECT id FROM scan_jobs WHERE family_id = ? AND done = 0 AND created > ? LIMIT 1'),
    pagesSince: db.prepare('SELECT COALESCE(SUM(pages), 0) AS n FROM scan_jobs WHERE family_id = ? AND created >= ?'),
  };
  const isAdmin = s => s.role === 'admin';
  // start of today on the server's clock (the mini PC runs on local time)
  const today = () => { const d = new Date(now()); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const usage = s => ({ used: q.pagesSince.get(s.family_id, today()).n, quota: scanQuota(s) });
  const shared = r => !r.family_id || r.owner_role === 'admin' || r.share === 'ok';
  const tmpDir = job => join(dataDir, 'scan-tmp', job);
  const imgDir = id => join(dataDir, 'library-img', id);

  // ── doc-scan service ──
  function docScan() {
    const c = config.docScan || {};
    const url = process.env.DKP_DOCSCAN_URL || c.url;
    const tokenFile = process.env.DKP_DOCSCAN_TOKEN_FILE || c.tokenFile;
    if (!url || !tokenFile) fail(503, 'no_scan');
    let token = '';
    try { token = readFileSync(tokenFile, 'utf8').trim(); } catch { fail(503, 'no_scan'); }
    if (!token) fail(503, 'no_scan');
    return { url: url.replace(/\/+$/, ''), headers: { Authorization: `Bearer ${token}` } };
  }
  async function scanCall(path, opts = {}) {
    const ds = docScan();
    let r;
    try { r = await fetch(ds.url + path, { ...opts, headers: { ...ds.headers, ...(opts.headers || {}) }, signal: AbortSignal.timeout(60000) }); }
    catch { fail(503, 'scan_down'); }
    return r;
  }
  async function scanJson(path, opts) {
    const r = await scanCall(path, opts);
    let j = {}; try { j = await r.json(); } catch { /* empty */ }
    if (!r.ok) fail(r.status === 429 ? 429 : r.status === 413 ? 413 : r.status === 415 ? 415 : 502, `scan_${j?.error?.code || r.status}`);
    return j;
  }
  const jobView = j => ({ id: j.id, status: j.status, position: j.position, file: j.file, pagesDone: j.pages_done, pagesTotal: j.pages_total,
    error: j.error?.code || null, seconds: j.seconds });
  function cleanTmp() {
    const dir = join(dataDir, 'scan-tmp');
    if (!existsSync(dir)) return;
    for (const d of readdirSync(dir)) { try { if (now() - statSync(join(dir, d)).mtimeMs > TMP_KEEP_MS) rmSync(join(dir, d), { recursive: true, force: true }); } catch { /* ignore */ } }
  }

  // ── checking a test before it is saved ──
  const str = (v, max, min = 0) => { const s = String(v ?? '').trim(); if (s.length < min || s.length > max) fail(400, 'bad_test'); return s; };
  const int = (v, lo, hi) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) fail(400, 'bad_test'); return n; };
  function cleanTest(t) {
    if (!t || typeof t !== 'object') fail(400, 'bad_test');
    const out = {
      grade: int(t.grade, 1, 5), subject: SUBJECTS.has(t.subject) ? t.subject : fail(400, 'bad_test'), term: int(t.term, 1, 2),
      title: str(t.title, 80, 1), level: str(t.level, 40),
    };
    if (t.passage) { out.passage = str(t.passage, 6000); out.passageTitle = str(t.passageTitle, 80); }
    if (t.frame) out.frame = str(t.frame, 40);          // the test frame it was made from
    if (t.kind === 'exam') out.kind = 'exam';           // a test to give ("bài thi"), made from one test or a mix of tests
    if (!Array.isArray(t.questions) || !t.questions.length || t.questions.length > 60) fail(400, 'bad_test');
    out.questions = t.questions.map(cleanQ);
    // a mixed test ("bài thi trộn", THIET-KE-BAI-THI.md): for each question, other questions of the same kind and points
    // (taken from tests of the same frame); each attempt picks one of them, and may shuffle the choices
    if (t.mix && typeof t.mix === 'object') {
      if (!Array.isArray(t.mix.pool) || t.mix.pool.length !== out.questions.length) fail(400, 'bad_test');
      const pool = t.mix.pool.map((alts, k) => {
        if (!Array.isArray(alts) || alts.length > 9) fail(400, 'bad_test');
        const base = out.questions[k];
        return alts.map(cleanQ).map(x => (x.type === base.type && x.points === base.points ? { ...x, number: base.number } : fail(400, 'mix_frame')));
      });
      if (pool.some(a => a.length) || t.mix.options) out.mix = { pool, options: !!t.mix.options, from: Array.isArray(t.mix.from) ? t.mix.from.slice(0, 10).map(x => str(x, 40)) : [] };
    }
    return out;
  }
  function cleanQ(x) {
    {
      const qn = { number: int(x.number, 1, 99), type: ['choice', 'fields', 'manual'].includes(x.type) ? x.type : fail(400, 'bad_test'),
        prompt: str(x.prompt, 2000, 1), points: Number(x.points) > 0 && Number(x.points) <= 10 ? Math.round(Number(x.points) * 4) / 4 : fail(400, 'bad_test') };
      if (x.answer) qn.answer = str(x.answer, 1000);
      if (x.img) qn.img = String(x.img);
      if (qn.type === 'choice') {
        if (!Array.isArray(x.options) || x.options.length < 2 || x.options.length > 6) fail(400, 'bad_test');
        qn.options = x.options.map(o => str(o, 300, 1));
        qn.correct = int(x.correct, 0, qn.options.length - 1);
        if (!qn.answer) qn.answer = `${'ABCDEF'[qn.correct]}. ${qn.options[qn.correct]}`;
      }
      if (qn.type === 'fields') {
        if (!Array.isArray(x.fields) || !x.fields.length || x.fields.length > 12) fail(400, 'bad_test');
        qn.fields = x.fields.map(f => ({ label: str(f?.label, 200), answer: str(f?.answer, 100, 1) }));
        if (x.column === true) qn.column = true;   // column sums: the label is "a + b", the answer its result
        else if (x.match === true) qn.match = true;   // "Nối": each label joins the card that is its answer
      }
      return qn;
    }
  }
  // a test frame: name, grade, subject, term, and its parts (kind, number of questions, points each; 60 questions at most)
  function cleanFrame(f) {
    if (!f || typeof f !== 'object' || !Array.isArray(f.parts) || !f.parts.length || f.parts.length > 12) fail(400, 'bad_frame');
    const out = { name: str(f.name, 60, 1), grade: int(f.grade, 1, 5), subject: SUBJECTS.has(f.subject) ? f.subject : fail(400, 'bad_frame'),
      term: int(f.term ?? 1, 1, 2), note: str(f.note, 200) };
    out.parts = f.parts.map(x => ({ title: str(x?.title, 80), type: ['choice', 'fields', 'manual'].includes(x?.type) ? x.type : fail(400, 'bad_frame'),
      count: int(x.count, 1, 30), points: Number(x.points) > 0 && Number(x.points) <= 10 ? Math.round(Number(x.points) * 4) / 4 : fail(400, 'bad_frame') }));
    if (out.parts.reduce((a, x) => a + x.count, 0) > 60) fail(400, 'bad_frame');
    return out;
  }
  const frameView = r => ({ id: r.id, ...JSON.parse(r.data), updated: r.updated });

  // pictures: 'scan:<job>/<file>' (from a draft) is copied next to the test; '/api/library/img/<id>/<file>' stays
  // (a picture of a scan job comes only from a job of the same account, or any job for the admin)
  function placePictures(id, test, s) {
    for (const x of [...test.questions, ...(test.mix?.pool || []).flat()]) {
      if (!x.img) continue;
      const m = /^scan:([a-f0-9]{8,64})\/([\w.-]+)$/.exec(x.img);
      // a mixed test takes pictures of the account's own tests (or any test, for the admin): copied next to it
      const o = /^\/api\/library\/img\/([\w-]{1,40})\/([\w.-]+)$/.exec(x.img);
      if (o && o[1] !== id && FILE.test(o[2])) {
        const src = q.one.get(o[1]);
        if (src && (isAdmin(s) || src.family_id === s.family_id) && existsSync(join(imgDir(o[1]), o[2]))) {
          mkdirSync(imgDir(id), { recursive: true });
          copyFileSync(join(imgDir(o[1]), o[2]), join(imgDir(id), o[2]));
          x.img = `/api/library/img/${id}/${o[2]}`;
        } else delete x.img;
        continue;
      }
      if (m && FILE.test(m[2]) && (isAdmin(s) || q.job.get(m[1], s.family_id)) && existsSync(join(tmpDir(m[1]), m[2]))) {
        mkdirSync(imgDir(id), { recursive: true });
        copyFileSync(join(tmpDir(m[1]), m[2]), join(imgDir(id), m[2]));
        x.img = `/api/library/img/${id}/${m[2]}`;
      } else if (!new RegExp(`^/api/library/img/${id}/[\\w.-]+$`).test(x.img)) delete x.img;
    }
  }
  const row = r => ({ id: r.id, ...JSON.parse(r.data), hidden: !!r.hidden, created: r.created, updated: r.updated,
    owner: r.owner || '', ownerRole: r.owner_role || '', share: r.owner_role === 'admin' ? 'all' : r.share || '', shareNote: r.share_note || '' });
  const mayEdit = (s, r) => isAdmin(s) || r.family_id === s.family_id;

  async function readRaw(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_UPLOAD) fail(413, 'too_big'); chunks.push(c); }
    if (!size) fail(400, 'empty');
    return Buffer.concat(chunks);
  }

  // Returns { json } for an answer, { sent: true } when it wrote the response itself, or null (not a library path).
  async function handle(req, res, url) {
    let p = url.pathname;
    const m = req.method;
    // every signed-in device: the tests its kids may take, and their pictures
    if (p === '/api/library' && m === 'GET') {
      const s = auth(req);
      return { json: { tests: q.visible.all(s.family_id, s.family_id).map(row).map(({ hidden, created, updated, owner, ownerRole, ...t }) => t) } };
    }
    let mm = /^\/api\/library\/img\/([\w-]{1,40})\/([\w.-]{1,80})$/.exec(p);
    if (mm && m === 'GET') {
      auth(req);
      if (!FILE.test(mm[2])) fail(404, 'not_found');
      const f = join(imgDir(mm[1]), mm[2]);
      if (!existsSync(f)) fail(404, 'not_found');
      const data = readFileSync(f);
      res.writeHead(200, { 'Content-Type': /\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : 'image/jpeg', 'Content-Length': data.length, 'Cache-Control': 'private, max-age=86400' });
      res.end(data);
      return { sent: true };
    }
    // the admin page's older paths are the same routes, for the admin only
    let s;
    if (p.startsWith('/api/admin/scan') || p.startsWith('/api/admin/library')) {
      s = auth(req); admin(s);
      p = p.replace('/api/admin/scan', '/api/lib/scan').replace('/api/admin/library', '/api/lib/mine');
    } else if (p.startsWith('/api/lib/')) {
      s = auth(req); parent(s);   // parents, teachers and the admin, with the password given in the last 15 minutes
    } else return null;

    // ── reading a paper test ──
    if (p === '/api/lib/scan' && m === 'GET') {   // is the reader running? pages left today
      const u = usage(s);
      try { docScan(); } catch { return { json: { ok: false, error: 'no_scan', ...u } }; }
      try { const r = await scanCall('/health'); return { json: { ok: r.ok, ...u } }; } catch { return { json: { ok: false, error: 'scan_down', ...u } }; }
    }
    if (p === '/api/lib/scan' && m === 'POST') {
      if (!isAdmin(s)) {
        const u = usage(s);
        if (u.quota != null && u.used >= u.quota) fail(429, 'scan_quota');
        if (q.busy.get(s.family_id, now() - 30 * 60000)) fail(429, 'scan_busy');   // one test at a time
      }
      const name = String(url.searchParams.get('name') || 'de.jpg').replace(/[^\w.\- ]+/g, '_').slice(-80);
      const data = await readRaw(req);
      cleanTmp();
      const j = await scanJson(`/jobs?filename=${encodeURIComponent(name)}`, { method: 'POST', body: data, headers: { 'Content-Type': 'application/octet-stream' } });
      if (!JOB.test(String(j.id))) fail(502, 'scan_bad');
      q.addJob.run(j.id, s.family_id, now());
      return { json: jobView(j) };
    }
    mm = /^\/api\/lib\/scan\/([a-f0-9]{8,64})(?:\/pic\/([\w.-]{1,80}))?$/.exec(p);
    if (mm && m === 'GET') {
      const id = mm[1];
      // a job is seen only by the account that started it (the admin: any)
      if (!isAdmin(s) && !q.job.get(id, s.family_id)) fail(404, 'not_found');
      if (mm[2]) {   // a picture crop of the draft
        if (!FILE.test(mm[2])) fail(404, 'not_found');
        const f = join(tmpDir(id), mm[2]);
        if (!existsSync(f)) fail(404, 'not_found');
        const data = readFileSync(f);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': data.length, 'Cache-Control': 'private, max-age=3600' });
        res.end(data);
        return { sent: true };
      }
      const j = await scanJson(`/jobs/${id}`);
      if (j.status === 'failed') q.endJob.run(0, id, s.family_id);
      if (j.status !== 'done') return { json: jobView(j) };
      q.endJob.run(Math.max(1, Number(j.pages_total) || 1), id, s.family_id);   // the pages count from now on
      const result = await scanJson(`/jobs/${id}/result`);
      // keep the picture crops here (doc-scan removes finished jobs after a day)
      mkdirSync(tmpDir(id), { recursive: true });
      for (const f of j.pictures || []) {
        const file = String(f).replace(/^pictures\//, '');
        if (!FILE.test(file) || existsSync(join(tmpDir(id), file))) continue;
        const r = await scanCall(`/jobs/${id}/pictures/${encodeURIComponent(file)}`);
        if (r.ok) writeFileSync(join(tmpDir(id), file), Buffer.from(await r.arrayBuffer()));
      }
      writeFileSync(join(tmpDir(id), 'result.json'), JSON.stringify(result));
      return { json: { ...jobView(j), result } };
    }

    // ── test frames: the account's own ──
    if (p === '/api/lib/frames' && m === 'GET') return { json: { frames: tf.mine.all(s.family_id).map(frameView) } };
    if (p === '/api/lib/frames' && m === 'POST') {
      if (tf.count.get(s.family_id).n >= MAX_TFRAMES) fail(400, 'too_many_tframes');
      const b = await body(req), f = cleanFrame(b.frame);
      const id = randomBytes(5).toString('hex');
      tf.add.run(id, s.family_id, f.name, JSON.stringify(f), now(), now());
      return { json: { frame: frameView(tf.one.get(id, s.family_id)) } };
    }
    mm = /^\/api\/lib\/frames\/([a-f0-9]{10})$/.exec(p);
    if (mm) {
      const r = tf.one.get(mm[1], s.family_id);
      if (!r) fail(404, 'not_found');
      if (m === 'PUT') { const f = cleanFrame((await body(req)).frame); tf.save.run(f.name, JSON.stringify(f), now(), r.id); return { json: { frame: frameView(tf.one.get(r.id, s.family_id)) } }; }
      if (m === 'DELETE') { tf.drop.run(now(), r.id); return { json: { ok: true } }; }
    }

    // ── tests: the admin sees all, others their own ──
    // ?own=1: only this account's tests (the admin's corner page; the admin page lists all)
    if (p === '/api/lib/mine' && m === 'GET') return { json: { tests: (isAdmin(s) && url.searchParams.get('own') !== '1' ? q.all.all() : q.mine.all(s.family_id)).map(row), ...usage(s) } };
    if (p === '/api/lib/mine' && m === 'POST') {
      const b = await body(req);
      const test = cleanTest(b.test);
      if (!isAdmin(s) && q.mine.all(s.family_id).length >= 300) fail(400, 'too_many');
      const id = `${test.grade}lib-${randomBytes(4).toString('hex')}`;
      placePictures(id, test, s);
      q.add.run(id, test.grade, test.subject, test.term, test.title, JSON.stringify(test), s.family_id, now(), now());
      return { json: row(q.one.get(id)) };
    }
    mm = /^\/api\/lib\/mine\/([\w-]{1,40})$/.exec(p);
    if (mm) {
      const r = q.one.get(mm[1]);
      if (!r || !mayEdit(s, r)) fail(404, 'not_found');
      const b = await body(req);
      if (m === 'PATCH') {
        if (b.hidden !== undefined) q.hide.run(b.hidden ? 1 : 0, now(), r.id);
        if (b.share !== undefined) {
          const own = r.family_id === s.family_id && r.owner_role !== 'admin';
          // the owner asks (saying it has the right to share the test) or takes it back; the admin approves or declines
          if (b.share === 'ask' && own) { if (b.rights !== true) fail(400, 'rights'); q.share.run('asked', now(), now(), r.id); q.shareNote.run('', r.id); }
          else if (b.share === 'withdraw' && own) q.share.run('', 0, now(), r.id);
          // the admin approves only a test that waits (a declined one needs a new ask), and may take an approval back
          else if (isAdmin(s) && ((b.share === 'ok' && r.share === 'asked') || (b.share === 'no' && ['asked', 'ok'].includes(r.share)))) {
            q.share.run(b.share === 'no' && r.share === 'ok' ? 'off' : b.share, r.share_at, now(), r.id);
            q.shareNote.run(String(b.note ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 300), r.id);
          }
          else fail(400, 'bad_share');
        }
        return { json: row(q.one.get(r.id)) };
      }
      if (m === 'PUT') {
        const test = cleanTest(b.test);
        // the id keeps its grade digit (results and the board read the grade from it)
        if (test.grade !== r.grade) fail(400, 'grade_fixed');
        placePictures(r.id, test, s);
        q.save.run(test.grade, test.subject, test.term, test.title, JSON.stringify(test), now(), r.id);
        // a shared test changed by its owner waits for the admin again
        if (!isAdmin(s) && r.share === 'ok') q.share.run('asked', now(), now(), r.id);
        return { json: row(q.one.get(r.id)) };
      }
    }
    fail(404, 'not_found');
  }
  // the admin's System page: is the paper-test reader set up, and does it answer?
  handle.scanStatus = async () => {
    const c = config.docScan || {}, url = process.env.DKP_DOCSCAN_URL || c.url || '';
    try { docScan(); } catch { return { configured: false, url: '' }; }
    const t0 = now();
    try { const r = await scanCall('/health'); return { configured: true, up: r.ok, ms: now() - t0, url: url.replace(/\/\/[^/@]*@/, '//') }; }
    catch { return { configured: true, up: false, url }; }
  };
  // the shared board: may this account see a test (and its results)? Private library tests stay with their account.
  handle.seenBy = (examId, familyId) => {
    if (!/lib-/.test(examId)) return true;
    const r = q.one.get(examId);
    return !r || shared(r) || r.family_id === familyId || (r.family_id && !!q.inClass.get(r.family_id, familyId));
  };
  // may this account give the test to its kids? a library test they can see, or a test made by the game itself
  handle.canAssign = (examId, familyId) => {
    if (!/lib-/.test(examId)) return /^h\d{1,2}-(toan|tv|ta)-k[12]-(gk|ck)$/.test(examId) || /^2c6-[\w-]{1,30}$/.test(examId);
    const r = q.one.get(examId);
    return !!r && !r.hidden && (shared(r) || r.family_id === familyId);
  };
  // the admin page: tests waiting for approval
  // the account is deleted: its own tests go (with their pictures); a test the admin approved for everyone stays, without an owner
  handle.dropFamily = familyId => {
    db.prepare("UPDATE library SET family_id = NULL WHERE family_id = ? AND share = 'ok'").run(familyId);
    const own = q.mine.all(familyId);
    for (const t of ['library', 'test_frames', 'scan_jobs']) db.prepare(`DELETE FROM ${t} WHERE family_id = ?`).run(familyId);
    for (const r of own) rmSync(imgDir(r.id), { recursive: true, force: true });
  };
  handle.requests = () => q.asked.all().map(row).map(({ questions, ...t }) => ({ ...t, questions: questions.length }));
  return handle;
}
