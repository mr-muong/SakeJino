// Photos of written answers (THIET-KE-TAI-KHOAN.md, đợt 3). The child photographs the paper answer of a written
// question; the page makes it small first (about 100 KB, grey, JPEG), then sends it here. Parents, and the teacher of a
// class the child is linked to, look at it while marking.
// Kept as files in <data>/photos/<id>.jpg (not in the database: the database and its backups stay small).
// Not kept for ever: the last 3 attempts of a test, at most 60 days, and each account has a size limit (admin setting).
// The picture of a gift the parents promise (THIET-KE-SUU-TAP.md: exam 'gift', att = the gift's id) stays until the gift
// is deleted; at most GIFT_PHOTOS per child.
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DAY = 86400000;
const ID = '[a-f0-9]{16,32}';
const MAX_PHOTO = 900 * 1024;       // a photo made small by the page is ~100 KB; a bigger one is refused
const PER_ATTEMPT = 16;             // photos of one attempt of one test
const KEEP_ATTEMPTS = 3;            // the attempts the progress keeps (js/school/exam.js HIST)
export const KEEP_DAYS = 60;
export const PHOTO_MB = 100;
const GIFT_PHOTOS = 12;        // default size limit of each family / class

export function createPhotos({ db, dataDir, now, auth, fail, kidFor, canSee, setting }) {
  const dir = join(dataDir, 'photos');
  mkdirSync(dir, { recursive: true });
  const file = id => join(dir, `${id}.jpg`);
  const st = sql => db.prepare(sql);
  const q = {
    one: st('SELECT * FROM photos WHERE id = ?'),
    add: st('INSERT INTO photos (id, kid_id, family_id, exam_id, att, q, bytes, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    drop: st('DELETE FROM photos WHERE id = ?'),
    used: st('SELECT (SELECT COALESCE(SUM(bytes), 0) FROM photos WHERE family_id = ?1) + (SELECT COALESCE(SUM(bytes), 0) FROM audio WHERE family_id = ?1) AS n'),
    inAtt: st('SELECT COUNT(*) AS n FROM photos WHERE kid_id = ? AND exam_id = ? AND att = ?'),
    atts: st('SELECT DISTINCT att FROM photos WHERE kid_id = ? AND exam_id = ? ORDER BY att DESC'),
    ofAtt: st('SELECT id FROM photos WHERE kid_id = ? AND exam_id = ? AND att = ?'),
    old: st("SELECT id FROM photos WHERE created < ? AND exam_id <> 'gift'"),
    gifts: st("SELECT COUNT(*) AS n FROM photos WHERE kid_id = ? AND exam_id = 'gift'"),
    orphans: st('SELECT p.id FROM photos p LEFT JOIN kids k ON k.id = p.kid_id WHERE k.id IS NULL'),
    ofKid: st('SELECT id FROM photos WHERE kid_id = ?'),
    total: st('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS bytes FROM photos'),
    byFamily: st('SELECT family_id, COALESCE(SUM(bytes), 0) AS bytes FROM photos GROUP BY family_id'),
  };
  const remove = id => { q.drop.run(id); rmSync(file(id), { force: true }); };
  const quota = () => (Number(setting('photoMB', PHOTO_MB)) || PHOTO_MB) * 1024 * 1024;

  async function raw(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_PHOTO) fail(413, 'too_big'); chunks.push(c); }
    return Buffer.concat(chunks);
  }

  // Returns { json }, { sent: true } or null (not a photo path)
  async function handle(req, res, url) {
    const m = new RegExp(`^/api/photos/(${ID})$`).exec(url.pathname);
    if (!m) return null;
    const id = m[1], s = auth(req);
    if (req.method === 'POST') {
      const p = url.searchParams;
      const k = kidFor(s, p.get('kid'));
      const exam = String(p.get('exam') || ''), att = Number(p.get('att')), qn = Number(p.get('q'));
      if (!/^[\w-]{1,40}$/.test(exam) || !Number.isSafeInteger(att) || att <= 0 || !Number.isInteger(qn) || qn < 0 || qn > 99) fail(400, 'bad_photo');
      const old = q.one.get(id);
      if (old) { if (old.kid_id !== k.id) fail(409, 'taken'); return { json: { ok: true } }; }   // sent again after a lost answer
      if (!/^image\/jpeg\b/.test(req.headers['content-type'] || '')) fail(415, 'jpeg_only');
      if (q.inAtt.get(k.id, exam, att).n >= (exam === 'gift' ? 1 : PER_ATTEMPT)) fail(400, 'too_many');
      if (exam === 'gift' && q.gifts.get(k.id).n >= GIFT_PHOTOS) fail(400, 'too_many');
      const buf = await raw(req);
      if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) fail(400, 'bad_photo');
      if (q.used.get(k.family_id).n + buf.length > quota()) fail(413, 'photo_quota');
      writeFileSync(file(id), buf);
      q.add.run(id, k.id, k.family_id, exam, att, qn, buf.length, now());
      // only the last attempts of a test keep their photos
      if (exam !== 'gift') for (const { att: a } of q.atts.all(k.id, exam).slice(KEEP_ATTEMPTS)) for (const r of q.ofAtt.all(k.id, exam, a)) remove(r.id);
      return { json: { ok: true, used: q.used.get(k.family_id).n, quota: quota() } };
    }
    const r = q.one.get(id);
    if (!r || !canSee(s, r)) fail(404, 'not_found');
    if (req.method === 'GET') {
      if (!existsSync(file(id))) fail(404, 'not_found');
      const buf = readFileSync(file(id));
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'private, max-age=604800' });
      res.end(buf);
      return { sent: true };
    }
    if (req.method === 'DELETE') {
      if (r.family_id !== s.family_id) fail(403, 'parent');
      remove(id);
      return { json: { ok: true } };
    }
    fail(404, 'not_found');
  }
  // every few hours: photos older than KEEP_DAYS, and photos of deleted kids
  handle.cleanup = () => {
    for (const r of q.old.all(now() - KEEP_DAYS * DAY)) remove(r.id);
    for (const r of q.orphans.all()) remove(r.id);
  };
  handle.dropKid = kidId => { for (const r of q.ofKid.all(kidId)) remove(r.id); };
  handle.usage = () => ({ ...q.total.get(), quota: quota(), byFamily: new Map(q.byFamily.all().map(r => [r.family_id, r.bytes])) });
  return handle;
}
