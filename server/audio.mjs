// Recordings of English speaking practice (THIET-KE-BAI-NOI.md). The child says a sentence; the page sends the recording
// here; Whisper (server/asr.mjs) hears it, the words heard are checked against the sentence, and the recording is kept as
// small Opus so parents, or the teacher of a class the child is linked to, can listen and mark it again.
// Kept like the photos of written answers (server/photos.mjs): files in <data>/audio, one row each in table 'audio';
// one recording per sentence (the take the machine heard best, the later one when equal), the last 3 attempts of a
// lesson / test, at most 60 days, and the account's size limit is shared with the photos.
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { matchWords } from './asr.mjs';


const DAY = 86400000;
const ID = '[a-f0-9]{16,32}';
const MAX_AUDIO = 700 * 1024;       // 15 s from Safari (AAC) is ~120 KB; a bigger one is refused
const KEEP_ATTEMPTS = 3;
export const KEEP_DAYS = 60;
const TYPES = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav' };
const MIME = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', wav: 'audio/wav' };

export function createAudio({ db, dataDir, now, auth, fail, kidFor, canSee, quota, asr, parent = () => {}, body, passOf = () => ({ level: 2, pct: 60 }) }) {
  const dir = join(dataDir, 'audio');
  mkdirSync(dir, { recursive: true });
  const st = sql => db.prepare(sql);
  const q = {
    one: st('SELECT * FROM audio WHERE id = ?'),
    add: st('INSERT INTO audio (id, kid_id, family_id, ref, att, q, bytes, ext, heard, score, created, tries, say, pass) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    ofKidAll: st('SELECT id, ref, att, q, say, heard, score, pass, mark, created, tries FROM audio WHERE kid_id = ? ORDER BY created DESC LIMIT 300'),
    mark: st('UPDATE audio SET mark = ?, marked_at = ? WHERE id = ?'),
    tried: st('UPDATE audio SET tries = tries + 1 WHERE id = ?'),
    drop: st('DELETE FROM audio WHERE id = ?'),
    same: st('SELECT * FROM audio WHERE kid_id = ? AND ref = ? AND att = ? AND q = ?'),
    used: st('SELECT (SELECT COALESCE(SUM(bytes), 0) FROM audio WHERE family_id = ?) + (SELECT COALESCE(SUM(bytes), 0) FROM photos WHERE family_id = ?) AS n'),
    atts: st('SELECT DISTINCT att FROM audio WHERE kid_id = ? AND ref = ? ORDER BY att DESC'),
    ofAtt: st('SELECT id, ext FROM audio WHERE kid_id = ? AND ref = ? AND att = ?'),
    ofRef: st('SELECT id, q, att, heard, score, created FROM audio WHERE kid_id = ? AND ref = ? ORDER BY att DESC, q'),
    old: st('SELECT id, ext FROM audio WHERE created < ?'),
    orphans: st('SELECT a.id, a.ext FROM audio a LEFT JOIN kids k ON k.id = a.kid_id WHERE k.id IS NULL'),
    ofKid: st('SELECT id, ext FROM audio WHERE kid_id = ?'),
    total: st('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS bytes FROM audio'),
    byFamily: st('SELECT family_id, COALESCE(SUM(bytes), 0) AS bytes FROM audio GROUP BY family_id'),
  };
  const file = (id, ext) => join(dir, `${id}.${ext}`);
  const remove = r => { q.drop.run(r.id); rmSync(file(r.id, r.ext), { force: true }); };

  async function raw(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_AUDIO) fail(413, 'too_big'); chunks.push(c); }
    return Buffer.concat(chunks);
  }

  // Returns { json }, { sent: true } or null (not an audio path)
  async function handle(req, res, url) {
    // GET /api/audio?kid=<id>: a child's recordings, newest first, for the grown-up who listens again
    if (url.pathname === '/api/audio' && req.method === 'GET') {
      const s = auth(req); parent(s);
      const k = kidFor(s, url.searchParams.get('kid'));
      return { json: { list: q.ofKidAll.all(k.id).map(r => ({ ...r, words: r.say && r.heard != null ? matchWords(r.say, r.heard).words : null })) } };
    }
    const mm = new RegExp(`^/api/audio/(${ID})/mark$`).exec(url.pathname);
    if (mm && req.method === 'POST') {   // { mark: 1 | 0 | null }: the grown-up's mark replaces the machine's
      const s = auth(req); parent(s);
      const r = q.one.get(mm[1]);
      if (!r || !canSee(s, r)) fail(404, 'not_found');
      const b = await body(req), mk = b.mark === 1 || b.mark === 0 ? b.mark : null;
      q.mark.run(mk, mk == null ? null : now(), r.id);
      return { json: { ok: true, mark: mk } };
    }
    const m = new RegExp(`^/api/audio/(${ID})$`).exec(url.pathname);
    if (!m) return null;
    const id = m[1], s = auth(req);
    if (req.method === 'POST') {
      const p = url.searchParams;
      const k = kidFor(s, p.get('kid'));
      const ref = String(p.get('ref') || ''), att = Number(p.get('att') || 1), qn = Number(p.get('q')), say = String(p.get('say') || '').slice(0, 200);
      if (!/^[\w.-]{1,60}$/.test(ref) || !Number.isSafeInteger(att) || att <= 0 || !Number.isInteger(qn) || qn < 0 || qn > 99 || !/[a-z]/i.test(say)) fail(400, 'bad_audio');
      if (q.one.get(id)) fail(409, 'taken');
      const ext = TYPES[String(req.headers['content-type'] || '').split(';')[0].trim()];
      if (!ext) fail(415, 'audio_only');
      const buf = await raw(req);
      if (buf.length < 200) fail(400, 'bad_audio');
      if (q.used.get(k.family_id, k.family_id).n + buf.length > quota()) fail(413, 'photo_quota');
      const tmp = file(`tmp-${id}`, ext);
      writeFileSync(tmp, buf);
      // heard: Whisper on this machine; the small Opus copy replaces the browser's file
      const r = await asr.hear(tmp, say, file(id, 'ogg'));
      let keepExt = 'ogg', heard = null, words = null, score = null;
      if (r.ok && existsSync(file(id, 'ogg'))) {
        rmSync(tmp, { force: true });
        heard = r.text; ({ words, score } = matchWords(say, r.text));
      } else {   // no recognition here (off, busy, could not read it): the recording waits for a grown-up as it came
        renameSync(tmp, file(id, ext)); keepExt = ext;
      }
      const bytes = readFileSync(file(id, keepExt)).length;
      // one recording per sentence: the take heard best stays (the newer one when equal)
      const old = q.same.get(k.id, ref, att, qn);
      let kept = true;
      if (old && old.score != null && (score == null || old.score > score)) { kept = false; rmSync(file(id, keepExt), { force: true }); q.tried.run(old.id); }
      else {
        if (old) remove(old);
        const lv0 = passOf(k.id);
        q.add.run(id, k.id, k.family_id, ref, att, qn, bytes, keepExt, heard, score, now(), (old?.tries || 0) + 1, say, score == null ? null : score >= lv0.pct / 100 - 1e-9 ? 1 : 0);
        for (const { att: a } of q.atts.all(k.id, ref).slice(KEEP_ATTEMPTS)) for (const x of q.ofAtt.all(k.id, ref, a)) remove(x);
      }
      // the child's speaking level decides how much must be heard (server/speak-level.mjs)
      const lv = passOf(k.id), pass = score != null && score >= lv.pct / 100 - 1e-9;
      return { json: { ok: true, heard, words, score, pass, level: lv.level, pct: lv.pct, kept, id: kept ? id : old.id, asr: r.ok ? '' : (r.error === 'off' ? 'off' : 'busy') } };
    }
    const r = q.one.get(id);
    if (!r || !canSee(s, r)) fail(404, 'not_found');
    if (req.method === 'GET') {
      if (!existsSync(file(id, r.ext))) fail(404, 'not_found');
      const buf = readFileSync(file(id, r.ext));
      res.writeHead(200, { 'Content-Type': MIME[r.ext] || 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': 'private, max-age=604800' });
      res.end(buf);
      return { sent: true };
    }
    if (req.method === 'DELETE') {
      if (r.family_id !== s.family_id && !(s.role === 'class' && canSee(s, r))) fail(403, 'parent');
      remove(r);
      return { json: { ok: true } };
    }
    fail(404, 'not_found');
  }
  // the recordings of one lesson / test of a kid (for the grown-up who marks them)
  handle.listOf = (kidId, ref) => q.ofRef.all(kidId, ref);
  handle.cleanup = () => {
    for (const r of q.old.all(now() - KEEP_DAYS * DAY)) remove(r);
    for (const r of q.orphans.all()) remove(r);
  };
  handle.dropKid = kidId => { for (const r of q.ofKid.all(kidId)) remove(r); };
  handle.usage = () => ({ ...q.total.get(), byFamily: new Map(q.byFamily.all().map(r => [r.family_id, r.bytes])) });
  return handle;
}
