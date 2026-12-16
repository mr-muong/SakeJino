// The admin's System page (THIET-KE-QUAN-TRI.md): the server voice, the paper-test reader (doc-scan), backups, logs.
//   GET  /api/admin/system                      everything the page shows (the voice job check takes about a second)
//   POST /api/admin/system/voice  { action }    'retry' the online voice now (after it rested), 'start' / 'stop' making
//                                               the voice of every lesson text ahead of time (tools/tao-giong.mjs)
//   POST /api/admin/system/backup               a copy of the database now (kept: the last 5 made this way)
//   GET  /api/admin/system/disk[?fresh=1]       the size of each folder of the site (measured, kept 10 minutes)
// Folders on the mini PC: <root>\data, <root>\logs, <root>\repo\tools; here: ./data, ./data/logs, ./tools.
import { spawn, execFile } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, statfsSync } from 'node:fs';
import { readdir, lstat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MANUAL_KEEP = 5;
const DISK_KEEP_MS = 10 * 60 * 1000;

// bytes and files under a folder (links are not followed); by: extension -> { bytes, files } when asked
async function measure(dir, byExt = false) {
  const out = { bytes: 0, files: 0, exists: existsSync(dir), ext: byExt ? {} : undefined };
  if (!out.exists) return out;
  const walk = async d => {
    let list;
    try { list = await readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const f = join(d, e.name);
      if (e.isDirectory()) await walk(f);
      else if (e.isFile()) {
        try {
          const n = (await lstat(f)).size; out.bytes += n; out.files++;
          if (byExt) { const x = (e.name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase(); (out.ext[x] ||= { bytes: 0, files: 0 }); out.ext[x].bytes += n; out.ext[x].files++; }
        } catch { /* gone meanwhile */ }
      }
    }
  };
  await walk(dir);
  return out;
}
const fileBytes = f => { try { return statSync(f).size; } catch { return 0; } };
const VOICE_PS = "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*tao-giong.mjs*' }";

export function createSystem({ db, dataDir, now, auth, admin, fail, body, tts, status, scanStatus, photoUsage, audioUsage, asr }) {
  const logs = existsSync(join(dataDir, '..', 'logs')) ? join(dataDir, '..', 'logs') : join(dataDir, 'logs');
  const tool = [join(dataDir, '..', 'repo', 'tools', 'tao-giong.mjs'), join(HERE, '..', 'tools', 'tao-giong.mjs')].find(existsSync) || '';
  let job = null;   // the voice job started from this page
  let disk = null;  // the last folder measure

  // The site's folders, grouped as the Storage tab shows them. On the mini PC everything sits in one root
  // (C:\DaoKhamPha: data, tts, logs, repo, site, server); here the project folder holds data and tts.
  const root = resolve(dataDir, '..');
  const ttsDir = resolve(process.env.DKP_TTS || join(dataDir, '..', 'tts'));
  async function measureAll() {
    const t0 = Date.now();
    const db = ['dkp.db', 'dkp.db-wal', 'dkp.db-shm'].reduce((n, f) => n + fileBytes(join(dataDir, f)), 0);
    const [photos, libImg, scanTmp, cache, piper, bk, lg, repo, site, server, dataAll] = await Promise.all([
      measure(join(dataDir, 'photos')), measure(join(dataDir, 'library-img')), measure(join(dataDir, 'scan-tmp')),
      measure(join(dataDir, 'tts-cache'), true), measure(ttsDir), measure(join(dataDir, 'backups')), measure(logs),
      measure(join(root, 'repo')), measure(join(root, 'site')), measure(join(root, 'server')), measure(dataDir)]);
    const bkl = backups();
    const manual = bkl.filter(b => b.manual);
    const top = db_top();
    const item = (id, m, extra = {}) => ({ id, bytes: m.bytes, files: m.files, exists: m.exists !== false, ...extra });
    const groups = [
      { id: 'user', items: [item('db', { bytes: db, files: 1 }), item('photos', photos, { top }), item('libImg', libImg, { tests: libImg.exists ? readdirSafe(join(dataDir, 'library-img')).length : 0 }), item('scanTmp', scanTmp)] },
      { id: 'voice', items: [item('ttsCache', cache, { mp3: cache.ext?.mp3 || { bytes: 0, files: 0 }, wav: cache.ext?.wav || { bytes: 0, files: 0 }, max: tts?.details?.().cache?.max || 0 }), item('piper', piper)] },
      { id: 'backup', items: [item('backups', bk, { daily: bkl.length - manual.length, manual: manual.length })] },
      { id: 'code', items: [item('repo', repo), item('site', site), item('server', server)].filter(x => x.exists) },
      { id: 'logs', items: [item('logs', lg)] },
    ];
    // what else sits in the data folder (settings, other small files)
    const inData = db + photos.bytes + libImg.bytes + scanTmp.bytes + cache.bytes + bk.bytes + (logs.startsWith(dataDir) ? lg.bytes : 0);
    groups[0].items.push(item('otherData', { bytes: Math.max(0, dataAll.bytes - inData), files: 0 }));
    for (const g of groups) g.bytes = g.items.reduce((n, x) => n + x.bytes, 0);
    let free = null, size = null;
    try { const f = statfsSync(dataDir); free = f.bavail * f.bsize; size = f.blocks * f.bsize; } catch { /* old Node */ }
    return { at: now(), ms: Date.now() - t0, total: groups.reduce((n, g) => n + g.bytes, 0), disk: { free, size }, groups };
  }
  const readdirSafe = d => { try { return readdirSync(d); } catch { return []; } };
  // the accounts whose kids sent the most answer photos
  const topQ = db.prepare(`SELECT p.family_id AS id, f.username, COUNT(*) AS n, SUM(p.bytes) AS bytes FROM photos p
    JOIN families f ON f.id = p.family_id GROUP BY p.family_id ORDER BY bytes DESC LIMIT 10`);
  const db_top = () => { try { return topQ.all(); } catch { return []; } };

  // the last n lines of a log (they are small; read whole)
  const tail = (name, n) => {
    try {
      const f = join(logs, name);
      const lines = readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l.trim());
      return { lines: lines.slice(-n), count: lines.length, at: statSync(f).mtimeMs };
    } catch { return { lines: [], count: 0, at: 0 }; }
  };
  const ps = cmd => new Promise(res => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { timeout: 8000, windowsHide: true },
    (err, out) => res(err ? '' : String(out).trim())));
  // Windows: the machine's own list of processes (a job started from the LAN station counts too; one stopped half-way
  // does not). Elsewhere: the job started here, until it ends.
  async function voiceRunning() {
    if (process.platform === 'win32') return +(await ps(`@(${VOICE_PS}).Count`)) > 0;
    return !!job;
  }
  function backups() {
    try {
      return readdirSync(join(dataDir, 'backups')).filter(f => /^dkp-[\w-]+\.db$/.test(f)).sort().reverse()
        .map(f => { const st = statSync(join(dataDir, 'backups', f)); return { name: f, bytes: st.size, at: st.mtimeMs, manual: f.startsWith('dkp-tay-') }; });
    } catch { return []; }
  }
  const dbBytes = () => ['dkp.db', 'dkp.db-wal'].reduce((n, f) => { try { return n + statSync(join(dataDir, f)).size; } catch { return n; } }, 0);

  async function info() {
    const st = status?.() || {};
    const voice = tts?.details ? tts.details() : { ok: !!st.tts };
    const ph = photoUsage?.() || {}, au = audioUsage?.() || {};
    return {
      now: now(), version: st.version || '', started: st.started || 0, node: process.version, platform: process.platform,
      voice: { ...voice, job: { running: await voiceRunning(), canRun: !!tool, log: tail('tao-giong.log', 8), errors: tail('tao-giong-loi.log', 3) } },
      scan: scanStatus ? await scanStatus() : { configured: false },
      asr: { ok: !!asr?.ok, model: asr?.model || '', lastError: asr?.lastError?.() || '' },
      data: { dbBytes: dbBytes(), photos: ph.n ?? null, photoBytes: ph.bytes ?? null, audio: au.n ?? null, audioBytes: au.bytes ?? null, backups: backups() },
      update: tail('cap-nhat.log', 15),
    };
  }

  return async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (!p.startsWith('/api/admin/system')) return null;
    const s = auth(req); admin(s);
    if (p === '/api/admin/system' && m === 'GET') return { json: await info() };
    if (p === '/api/admin/system/disk' && m === 'GET') {
      if (!disk || url.searchParams.get('fresh') || now() - disk.at > DISK_KEEP_MS) disk = await measureAll();
      return { json: disk };
    }
    if (p === '/api/admin/system/voice' && m === 'POST') {
      const b = await body(req);
      if (b.action === 'retry') { if (!tts?.retry) fail(503, 'no_voice'); tts.retry(); }
      else if (b.action === 'start') {
        if (!tool) fail(409, 'no_tool');
        if (await voiceRunning()) fail(409, 'voice_busy');
        mkdirSync(logs, { recursive: true });
        const out = openSync(join(logs, 'tao-giong.log'), 'w'), err = openSync(join(logs, 'tao-giong-loi.log'), 'w');
        const child = spawn(process.execPath, [tool, '--data', dataDir], { stdio: ['ignore', out, err], windowsHide: true, detached: true });
        child.on('exit', () => { if (job === child) job = null; });
        child.on('error', () => { if (job === child) job = null; });
        child.unref();
        job = child;
      } else if (b.action === 'stop') {
        if (job) { try { job.kill(); } catch { /* gone */ } job = null; }
        if (process.platform === 'win32') await ps(`${VOICE_PS} | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`);
      } else fail(400, 'bad_action');
      return { json: await info() };
    }
    if (p === '/api/admin/system/backup' && m === 'POST') {
      const dir = join(dataDir, 'backups');
      mkdirSync(dir, { recursive: true });
      const d = new Date(now()), two = n => String(n).padStart(2, '0');
      const name = `dkp-tay-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.db`;
      db.exec(`VACUUM INTO '${join(dir, name).replace(/'/g, "''")}'`);
      const manual = readdirSync(dir).filter(f => /^dkp-tay-[\d-]+\.db$/.test(f)).sort();
      for (const f of manual.slice(0, Math.max(0, manual.length - MANUAL_KEEP))) rmSync(join(dir, f));
      return { json: await info() };
    }
    return null;
  };
}
