// The admin's System page (THIET-KE-QUAN-TRI.md): the server voice, the paper-test reader (doc-scan), backups, logs.
//   GET  /api/admin/system                      everything the page shows (the voice job check takes about a second)
//   POST /api/admin/system/voice  { action }    'retry' the online voice now (after it rested), 'start' / 'stop' making
//                                               the voice of every lesson text ahead of time (tools/tao-giong.mjs)
//   POST /api/admin/system/backup               a copy of the database now (kept: the last 5 made this way)
// Folders on the mini PC: <root>\data, <root>\logs, <root>\repo\tools; here: ./data, ./data/logs, ./tools.
import { spawn, execFile } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MANUAL_KEEP = 5;
const VOICE_PS = "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*tao-giong.mjs*' }";

export function createSystem({ db, dataDir, now, auth, admin, fail, body, tts, status, scanStatus, photoUsage }) {
  const logs = existsSync(join(dataDir, '..', 'logs')) ? join(dataDir, '..', 'logs') : join(dataDir, 'logs');
  const tool = [join(dataDir, '..', 'repo', 'tools', 'tao-giong.mjs'), join(HERE, '..', 'tools', 'tao-giong.mjs')].find(existsSync) || '';
  let job = null;   // the voice job started from this page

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
    const ph = photoUsage?.() || {};
    return {
      now: now(), version: st.version || '', started: st.started || 0, node: process.version, platform: process.platform,
      voice: { ...voice, job: { running: await voiceRunning(), canRun: !!tool, log: tail('tao-giong.log', 8), errors: tail('tao-giong-loi.log', 3) } },
      scan: scanStatus ? await scanStatus() : { configured: false },
      data: { dbBytes: dbBytes(), photos: ph.n ?? null, photoBytes: ph.bytes ?? null, backups: backups() },
      update: tail('cap-nhat.log', 15),
    };
  }

  return async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (!p.startsWith('/api/admin/system')) return null;
    const s = auth(req); admin(s);
    if (p === '/api/admin/system' && m === 'GET') return { json: await info() };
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
