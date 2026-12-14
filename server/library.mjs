// Shared test library: tests the admin (Dev) imports from paper, shown to every kid of that grade (THIET-KE-TAI-KHOAN.md).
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

export function createLibrary({ db, dataDir, config, now, auth, admin, fail, body }) {
  const q = {
    all: db.prepare('SELECT * FROM library ORDER BY grade, subject, term, created'),
    visible: db.prepare('SELECT * FROM library WHERE hidden = 0 ORDER BY grade, subject, term, created'),
    one: db.prepare('SELECT * FROM library WHERE id = ?'),
    add: db.prepare('INSERT INTO library (id, grade, subject, term, name, data, family_id, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    save: db.prepare('UPDATE library SET grade = ?, subject = ?, term = ?, name = ?, data = ?, updated = ? WHERE id = ?'),
    hide: db.prepare('UPDATE library SET hidden = ?, updated = ? WHERE id = ?'),
  };
  const tmpDir = job => join(dataDir, 'scan-tmp', job);
  const imgDir = id => join(dataDir, 'library-img', id);
  const jobs = new Map();   // doc-scan job id -> family id of the admin who started it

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
    if (!Array.isArray(t.questions) || !t.questions.length || t.questions.length > 60) fail(400, 'bad_test');
    out.questions = t.questions.map(x => {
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
      }
      return qn;
    });
    return out;
  }
  // pictures: 'scan:<job>/<file>' (from a draft) is copied next to the test; '/api/library/img/<id>/<file>' stays
  function placePictures(id, test) {
    for (const x of test.questions) {
      if (!x.img) continue;
      const m = /^scan:([a-f0-9]{8,64})\/([\w.-]+)$/.exec(x.img);
      if (m && FILE.test(m[2]) && existsSync(join(tmpDir(m[1]), m[2]))) {
        mkdirSync(imgDir(id), { recursive: true });
        copyFileSync(join(tmpDir(m[1]), m[2]), join(imgDir(id), m[2]));
        x.img = `/api/library/img/${id}/${m[2]}`;
      } else if (!new RegExp(`^/api/library/img/${id}/[\\w.-]+$`).test(x.img)) delete x.img;
    }
  }
  const row = r => ({ id: r.id, ...JSON.parse(r.data), hidden: !!r.hidden, created: r.created, updated: r.updated });

  async function readRaw(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_UPLOAD) fail(413, 'too_big'); chunks.push(c); }
    if (!size) fail(400, 'empty');
    return Buffer.concat(chunks);
  }

  // Returns { json } for an answer, { sent: true } when it wrote the response itself, or null (not a library path).
  return async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    // every signed-in device: the visible tests, and their pictures
    if (p === '/api/library' && m === 'GET') {
      auth(req);
      return { json: { tests: q.visible.all().map(row).map(({ hidden, created, updated, ...t }) => t) } };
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
    if (!p.startsWith('/api/admin/scan') && !p.startsWith('/api/admin/library')) return null;
    const s = auth(req); admin(s);

    // ── scanning ──
    if (p === '/api/admin/scan' && m === 'GET') {   // is the doc-scan service set up and running?
      try { docScan(); } catch { return { json: { ok: false, error: 'no_scan' } }; }
      try { const r = await scanCall('/health'); return { json: { ok: r.ok } }; } catch { return { json: { ok: false, error: 'scan_down' } }; }
    }
    if (p === '/api/admin/scan' && m === 'POST') {
      const name = String(url.searchParams.get('name') || 'de.jpg').replace(/[^\w.\- ]+/g, '_').slice(-80);
      const data = await readRaw(req);
      cleanTmp();
      const j = await scanJson(`/jobs?filename=${encodeURIComponent(name)}`, { method: 'POST', body: data, headers: { 'Content-Type': 'application/octet-stream' } });
      jobs.set(j.id, s.family_id);
      return { json: jobView(j) };
    }
    mm = /^\/api\/admin\/scan\/([a-f0-9]{8,64})(?:\/pic\/([\w.-]{1,80}))?$/.exec(p);
    if (mm && m === 'GET') {
      const id = mm[1];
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
      if (j.status !== 'done') return { json: jobView(j) };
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

    // ── the library ──
    if (p === '/api/admin/library' && m === 'GET') return { json: { tests: q.all.all().map(row) } };
    if (p === '/api/admin/library' && m === 'POST') {
      const b = await body(req);
      const test = cleanTest(b.test);
      const id = `${test.grade}lib-${randomBytes(4).toString('hex')}`;
      placePictures(id, test);
      q.add.run(id, test.grade, test.subject, test.term, test.title, JSON.stringify(test), s.family_id, now(), now());
      return { json: row(q.one.get(id)) };
    }
    mm = /^\/api\/admin\/library\/([\w-]{1,40})$/.exec(p);
    if (mm) {
      const r = q.one.get(mm[1]);
      if (!r) fail(404, 'not_found');
      const b = await body(req);
      if (m === 'PATCH') { q.hide.run(b.hidden ? 1 : 0, now(), r.id); return { json: row(q.one.get(r.id)) }; }
      if (m === 'PUT') {
        const test = cleanTest(b.test);
        // the id keeps its grade digit (results and the board read the grade from it)
        if (test.grade !== r.grade) fail(400, 'grade_fixed');
        placePictures(r.id, test);
        q.save.run(test.grade, test.subject, test.term, test.title, JSON.stringify(test), now(), r.id);
        return { json: row(q.one.get(r.id)) };
      }
    }
    fail(404, 'not_found');
  };
}
