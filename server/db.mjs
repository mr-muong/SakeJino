// Data store: one SQLite file (built into Node.js 22.13+, nothing to install).
// Families (one parent login each) own kid profiles; each kid has a JSON progress blob.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

export function openDb(dataDir) {
  mkdirSync(join(dataDir, 'backups'), { recursive: true });
  const db = new DatabaseSync(join(dataDir, 'dkp.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS families (
      id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, family_id INTEGER NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      created INTEGER NOT NULL, expires INTEGER NOT NULL, parent_until INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS kids (
      id INTEGER PRIMARY KEY, family_id INTEGER NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      name TEXT NOT NULL, hero TEXT NOT NULL DEFAULT 'bip', age TEXT NOT NULL DEFAULT 'choi', pin TEXT NOT NULL DEFAULT '',
      data TEXT NOT NULL DEFAULT '{}', updated INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS kids_family ON kids(family_id);
  `);
  // 2026-12: the grade (1-5) is part of the kid's profile (door 1 opens only that grade). Add-only change:
  // the column is added once and filled from the grade the kid's progress had in its settings.
  if (!db.prepare('PRAGMA table_info(kids)').all().some(c => c.name === 'grade')) {
    db.exec('ALTER TABLE kids ADD COLUMN grade INTEGER NOT NULL DEFAULT 2');
    for (const k of db.prepare('SELECT id, data FROM kids').all()) {
      let g = 2; try { g = Number(JSON.parse(k.data).grade) || 2; } catch { /* keep 2 */ }
      db.prepare('UPDATE kids SET grade = ? WHERE id = ?').run(Math.min(5, Math.max(1, g)), k.id);
    }
  }
  // 2026-12 accounts, đợt 1 (THIET-KE-TAI-KHOAN.md). Add-only: new columns and tables, nothing renamed or dropped.
  const addCol = (table, col, def) => {
    if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  addCol('families', 'role', "TEXT NOT NULL DEFAULT 'family'");   // 'family' | 'class' (a teacher's class) | 'admin'
  addCol('families', 'max_kids', 'INTEGER');                         // null = the default from settings
  addCol('families', 'locked', 'INTEGER NOT NULL DEFAULT 0');
  addCol('families', 'seen', 'INTEGER NOT NULL DEFAULT 0');           // last request of any device
  addCol('families', 'invite_id', 'INTEGER');
  addCol('families', 'display_name', "TEXT NOT NULL DEFAULT ''");  // the grown-up's own name (greeting: 'Chào cô Lan')
  addCol('families', 'gender', "TEXT NOT NULL DEFAULT ''");        // 'f' | 'm' | '' (not said)
  addCol('sessions', 'kid_id', 'INTEGER');                            // the kid who entered on this device
  addCol('sessions', 'kid_view', 'INTEGER NOT NULL DEFAULT 0');      // 1 = a parent looks at a password kid from the corner
  addCol('sessions', 'seen', 'INTEGER NOT NULL DEFAULT 0');
  addCol('sessions', 'place', "TEXT NOT NULL DEFAULT ''");           // what the device shows now (for 'who is online')
  // 2026-12-15: 'view as a kid' (admin page): a read-only session of the kid's family, tied to the admin's own session
  addCol('sessions', 'view_by', 'INTEGER');                           // the admin family that looks (null = a normal session)
  addCol('sessions', 'view_of', 'TEXT');                              // the admin session it belongs to (ends with it)
  db.exec(`
    CREATE TABLE IF NOT EXISTS invites (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, kind TEXT NOT NULL DEFAULT 'family',
      max_uses INTEGER NOT NULL DEFAULT 1, used INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS library (
      id TEXT PRIMARY KEY, grade INTEGER NOT NULL, subject TEXT NOT NULL, term INTEGER NOT NULL, name TEXT NOT NULL,
      data TEXT NOT NULL, family_id INTEGER, created INTEGER NOT NULL, updated INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0
    );
  `);
  // 2026-12 accounts, đợt 2: classes, tests imported by parents / teachers, pages per day, sharing, assigned tests
  addCol('families', 'scan_quota', 'INTEGER');                       // pages read per day; null = the default for its kind
  addCol('library', 'share', "TEXT NOT NULL DEFAULT ''");             // '' own | 'asked' | 'ok' (approved by the admin) | 'no' (declined) | 'off' (approval taken back)
  addCol('library', 'share_at', 'INTEGER NOT NULL DEFAULT 0');
  db.exec(`
    CREATE TABLE IF NOT EXISTS scan_jobs (
      id TEXT NOT NULL, family_id INTEGER NOT NULL, created INTEGER NOT NULL,
      pages INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (id, family_id)
    );
    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY, family_id INTEGER NOT NULL, exam_id TEXT NOT NULL, title TEXT NOT NULL,
      grade INTEGER NOT NULL, subject TEXT NOT NULL DEFAULT '', term INTEGER NOT NULL DEFAULT 0,
      due INTEGER NOT NULL DEFAULT 0, kids TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS assignments_family ON assignments(family_id);
  `);
  // 2026-12 accounts, đợt 3: a family's kid joins a teacher's class (class code), photos of written answers
  addCol('families', 'class_code', "TEXT NOT NULL DEFAULT ''");
  db.exec(`
    CREATE TABLE IF NOT EXISTS class_links (
      id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL, kid_id INTEGER NOT NULL, family_id INTEGER NOT NULL,
      created INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS class_links_class ON class_links(class_id);
    CREATE INDEX IF NOT EXISTS class_links_family ON class_links(family_id);
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY, family_id INTEGER NOT NULL, grade INTEGER NOT NULL DEFAULT 2, name TEXT NOT NULL,
      data TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS courses_family ON courses(family_id);
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY, kid_id INTEGER NOT NULL, family_id INTEGER NOT NULL, exam_id TEXT NOT NULL,
      att INTEGER NOT NULL, q INTEGER NOT NULL, bytes INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS photos_kid ON photos(kid_id, exam_id);
  `);
  // 2026-12 English speaking practice (THIET-KE-BAI-NOI.md): recordings, kept like the photos
  db.exec(`
    CREATE TABLE IF NOT EXISTS audio (
      id TEXT PRIMARY KEY, kid_id INTEGER NOT NULL, family_id INTEGER NOT NULL, ref TEXT NOT NULL, att INTEGER NOT NULL,
      q INTEGER NOT NULL, bytes INTEGER NOT NULL, ext TEXT NOT NULL, heard TEXT, score REAL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS audio_kid ON audio(kid_id, ref);
  `);
  addCol('audio', 'tries', 'INTEGER NOT NULL DEFAULT 1');   // takes of this sentence in this play (the best one is kept)
  // a grown-up listens again (THIET-KE-BAI-NOI.md section 3): the sentence, the machine's verdict, the grown-up's mark
  addCol('audio', 'say', 'TEXT');          // the sentence the child read
  addCol('audio', 'pass', 'INTEGER');      // 1 = the machine heard enough, 0 = not, NULL = nobody could listen
  addCol('audio', 'mark', 'INTEGER');      // the grown-up: 1 = good, 0 = again, NULL = not marked yet
  addCol('audio', 'marked_at', 'INTEGER');
  // 2026-12 teacher – course – class – student (THIET-KE-GIAO-VIEN.md): a teacher account has several classes;
  // a class uses courses from the teacher's store; class_links.class_id stays the teacher's account id
  db.exec(`
    CREATE TABLE IF NOT EXISTS classrooms (
      id INTEGER PRIMARY KEY, teacher_id INTEGER NOT NULL, name TEXT NOT NULL, grade INTEGER NOT NULL DEFAULT 2,
      code TEXT NOT NULL UNIQUE, signup INTEGER NOT NULL DEFAULT 1, max_students INTEGER NOT NULL DEFAULT 0,
      created INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS classrooms_teacher ON classrooms(teacher_id);
    CREATE TABLE IF NOT EXISTS room_courses (
      room_id INTEGER NOT NULL, course_id TEXT NOT NULL, pos INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (room_id, course_id)
    );
  `);
  addCol('class_links', 'room_id', 'INTEGER');   // the class (classrooms.id) the child is in
  addCol('kids', 'room_id', 'INTEGER');          // a teacher's own student profile: its class
  addCol('kids', 'left_room', 'INTEGER');        // ... the deleted class it was in (it goes back when the class is restored)
  // 2026-12 accounts (THIET-KE-TO-CHUC.md): a teacher gives students their own accounts
  addCol('families', 'created_by', 'INTEGER');                      // the teacher who made this account (null = self-made)
  addCol('families', 'must_change', 'INTEGER NOT NULL DEFAULT 0');  // 1 = a temporary password: change it on first sign-in
  addCol('families', 'guide_seen', 'INTEGER NOT NULL DEFAULT 0');   // 1 = the user guide has opened by itself once (THIET-KE-HUONG-DAN.md)
  addCol('kids', 'full_name', "TEXT NOT NULL DEFAULT ''");          // full name (kids.name stays the display name / nickname)
  // 2026-12-16 speaking level per child (THIET-KE-BAI-NOI.md section 7, server/speak-level.mjs): 1-4, null = the class's / site's
  addCol('kids', 'speak_level', 'INTEGER');                         // 1-4 named, 5 = custom (speak_pct)
  addCol('kids', 'speak_pct', 'INTEGER');
  addCol('classrooms', 'speak_pct', 'INTEGER');
  addCol('kids', 'speak_by', 'INTEGER');                            // the account that set it (parents or a teacher)
  addCol('kids', 'speak_at', 'INTEGER');
  addCol('kids', 'speak_hint_at', 'INTEGER');                       // the suggestion looks at plays after this (changed / said no)
  addCol('classrooms', 'speak_level', 'INTEGER');                   // the class's level (the teacher's choice), null = the site's
  // 2026-12-15: a student's own account (given by a teacher, or signed up with a class code): no grown-up password inside
  if (!db.prepare('PRAGMA table_info(families)').all().some(c => c.name === 'student')) {
    db.exec("ALTER TABLE families ADD COLUMN student INTEGER NOT NULL DEFAULT 0");
    db.exec(`UPDATE families SET student = 1 WHERE role = 'family' AND (created_by IS NOT NULL
      OR (invite_id IS NULL AND id IN (SELECT family_id FROM class_links)))`);
  }
  // 2026-12-15 fix: families that signed up with the old shared invite (no invite id) and later linked a kid to a class were
  // marked as students. A student who signed up with a class code has one kid, linked within seconds of the sign-up.
  if (!db.prepare("SELECT 1 FROM settings WHERE key = 'studentFix1'").get()) {
    db.exec(`UPDATE families SET student = 0 WHERE student = 1 AND created_by IS NULL AND (
      (SELECT COUNT(*) FROM kids k WHERE k.family_id = families.id) <> 1
      OR NOT EXISTS (SELECT 1 FROM class_links l WHERE l.family_id = families.id AND l.created - families.created BETWEEN 0 AND 10000))`);
    db.exec("INSERT INTO settings (key, value) VALUES ('studentFix1', '1')");
  }
  // 2026-12-25: the number of a deleted account or kid is never given out again. SQLite reuses the highest one, and a new
  // family would then meet what the old one left: progress on a device, a season prize, a column in a grade book.
  for (const t of ['families', 'kids']) {
    db.exec(`CREATE TRIGGER IF NOT EXISTS ${t}_gone AFTER DELETE ON ${t} BEGIN
      INSERT OR IGNORE INTO settings (key, value) VALUES ('lastId.${t}', '0');
      UPDATE settings SET value = CAST(OLD.id AS TEXT) WHERE key = 'lastId.${t}' AND CAST(value AS INTEGER) < OLD.id;
    END`);
  }
  return db;
}
// SQL for the id of a new row in families / kids: above every id ever used
export const newId = t => `(SELECT 1 + MAX(COALESCE((SELECT MAX(id) FROM ${t}), 0),
  COALESCE((SELECT CAST(value AS INTEGER) FROM settings WHERE key = 'lastId.${t}'), 0)))`;

// Server settings in <data>/config.json. The invite code is made on first start if missing.
export function loadConfig(dataDir) {
  const file = join(dataDir, 'config.json');
  let cfg = {};
  // a BOM (written by Windows editors and PowerShell) must not make the config unreadable
  if (existsSync(file)) { try { cfg = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { cfg = {}; } }
  if (!cfg.inviteCode) {
    const a = randomBytes(6).toString('hex');
    cfg.inviteCode = `${a.slice(0, 4)}-${a.slice(4, 8)}-${a.slice(8)}`;
    writeFileSync(file, JSON.stringify(cfg, null, 2));
    console.log(`New invite code (stored in ${file}): ${cfg.inviteCode}`);
  }
  return cfg;
}

// Daily backup with VACUUM INTO (a consistent copy even while the server runs). Keeps the newest `keep`.
export function backupDaily(db, dataDir, keep = 14) {
  const dir = join(dataDir, 'backups');
  const name = `dkp-${new Date().toISOString().slice(0, 10)}.db`;
  if (!existsSync(join(dir, name))) {
    db.exec(`VACUUM INTO '${join(dir, name).replace(/'/g, "''")}'`);
  }
  const files = readdirSync(dir).filter(f => /^dkp-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const f of files.slice(0, Math.max(0, files.length - keep))) rmSync(join(dir, f));
}
