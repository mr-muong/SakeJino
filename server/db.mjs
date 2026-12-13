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
  return db;
}

// Server settings in <data>/config.json. The invite code is made on first start if missing.
export function loadConfig(dataDir) {
  const file = join(dataDir, 'config.json');
  let cfg = {};
  if (existsSync(file)) { try { cfg = JSON.parse(readFileSync(file, 'utf8')); } catch { cfg = {}; } }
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
