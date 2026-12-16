// Trạm LAN (LAN station) of the Đảo Khám Phá mini PC: lets the developer's PC on the same home network update and look
// after the server without going to the machine. It only does a few fixed jobs (no command of the caller's choosing):
//   GET  /trang-thai                 deployed commit, the web / update tasks, the voice job, disk space
//   GET  /nhat-ky?ten=cap-nhat&dong=80   the end of a log: cap-nhat, tao-giong, tao-giong-loi, tram-lan
//   POST /cap-nhat[?force=1]         update from GitHub now (the same script as the 2-minute task) and send its output
//   POST /khoi-dong-lai              restart the web server task
//   GET  /giong                      how far the voice is made (texts done / all) and how big the voice cache is
//   POST /tao-giong                  start making the lessons' voice (tools/tao-giong.mjs) in the background
//   POST /dung-tao-giong             stop it
// Access: callers on the local network only (private addresses) with the key in <Root>\tram-lan.key
// (header "Authorization: Bearer <key>"). Installed once by deploy\cai-tram-lan.ps1; runs as task DaoKhamPha-Tram.
// Run: node tram-lan.mjs [port] [root]      (defaults 8790, C:\DaoKhamPha)
import { createServer } from 'node:http';
import { readFileSync, existsSync, appendFileSync, statSync, openSync, readSync, closeSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';
import { timingSafeEqual, createHash } from 'node:crypto';

const PORT = +(process.argv[2] || 8790);
const ROOT = process.argv[3] || 'C:\\DaoKhamPha';
const LOGS = join(ROOT, 'logs');
const KEY = readFileSync(join(ROOT, 'tram-lan.key'), 'utf8').trim();
if (KEY.length < 32) throw new Error('tram-lan.key is too short');
const LOG_NAMES = { 'cap-nhat': 'cap-nhat.log', 'tao-giong': 'tao-giong.log', 'tao-giong-loi': 'tao-giong-loi.log', 'tram-lan': 'tram-lan.log' };
const NODE = process.execPath;
const PS = 'powershell.exe';

const now = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
const log = msg => { try { appendFileSync(join(LOGS, 'tram-lan.log'), `${now()}  ${msg}\r\n`); } catch { /* logs folder missing */ } };
const hash = s => createHash('sha256').update(s).digest();
const keyOk = h => { const m = /^Bearer\s+(\S+)$/.exec(h || ''); return !!m && timingSafeEqual(hash(m[1]), hash(KEY)); };
// home network only: 10.x, 172.16-31.x, 192.168.x, this machine
const lan = ip => { ip = String(ip || '').replace(/^::ffff:/, ''); return ip === '::1' || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip); };

// the end of a text file (the last n lines, at most 64 KB read)
function tail(file, n = 80) {
  if (!existsSync(file)) return '';
  const size = statSync(file).size, len = Math.min(size, 65536), buf = Buffer.alloc(len);
  const fd = openSync(file, 'r'); try { readSync(fd, buf, 0, len, size - len); } finally { closeSync(fd); }
  return buf.toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).slice(-n).join('\n');
}
const run = (exe, args, ms = 60000) => new Promise(done => {
  execFile(exe, args, { timeout: ms, windowsHide: true, maxBuffer: 4 << 20 }, (err, out, errOut) => done({ code: err ? (err.code ?? 1) : 0, out: `${out || ''}${errOut || ''}`.trim() }));
});
const ps = (cmd, ms) => run(PS, ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ${cmd}`], ms);
const taskState = async name => (await ps(`(Get-ScheduledTask -TaskName '${name}' -ErrorAction SilentlyContinue).State`)).out || 'không có';

// the voice job: one at a time
let voiceJob = null;
const voiceRunning = async () => {
  if (voiceJob && voiceJob.exitCode === null) return true;
  const r = await ps("@(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*tao-giong.mjs*' }).Count");
  return +r.out > 0;
};

async function handle(req, url) {
  const path = url.pathname;
  if (req.method === 'GET' && path === '/trang-thai') {
    let disk = null;
    try { const s = statfsSync(ROOT); disk = Math.round(s.bavail * s.bsize / 1e9) + ' GB trống'; } catch { /* old Node */ }
    const deployed = existsSync(join(ROOT, 'deployed.txt')) ? readFileSync(join(ROOT, 'deployed.txt'), 'utf8').trim() : '';
    return {
      may: process.env.COMPUTERNAME, banDangChay: deployed.slice(0, 12), web: await taskState('DaoKhamPha-Web'), banThu: await taskState('DaoKhamPha-Dev'),
      capNhat: await taskState('DaoKhamPha-CapNhat'), taoGiong: (await voiceRunning()) ? 'đang chạy' : 'không chạy',
      taoGiongCuoi: tail(join(LOGS, 'tao-giong.log'), 1), capNhatCuoi: tail(join(LOGS, 'cap-nhat.log'), 3), dia: disk,
    };
  }
  if (req.method === 'GET' && path === '/nhat-ky') {
    const f = LOG_NAMES[url.searchParams.get('ten') || 'cap-nhat'];
    if (!f) return { status: 400, error: `ten: ${Object.keys(LOG_NAMES).join(', ')}` };
    return { text: tail(join(LOGS, f), Math.max(1, Math.min(500, +url.searchParams.get('dong') || 80))) };
  }
  if (req.method === 'GET' && path === '/giong') {
    const tool = join(ROOT, 'repo', 'tools', 'tao-giong.mjs');
    const r = await run(NODE, [tool, '--data', join(ROOT, 'data'), '--check'], 120000);
    return { code: r.code, text: r.out, taoGiong: (await voiceRunning()) ? 'đang chạy' : 'không chạy' };
  }
  if (req.method !== 'POST') return { status: 404, error: 'không có việc này' };
  if (path === '/cap-nhat') {
    // the same script as the scheduled task; it keeps its own lock, so two updates never overlap
    const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, 'repo', 'deploy', 'cap-nhat.ps1'), '-Root', ROOT];
    if (url.searchParams.get('force') === '1') args.push('-Force');
    const r = await run(PS, args, 9 * 60000);
    return { code: r.code, text: r.out || '(không có gì mới, hoặc một lần cập nhật khác đang chạy)', capNhatCuoi: tail(join(LOGS, 'cap-nhat.log'), 5) };
  }
  if (path === '/khoi-dong-lai') {
    const r = await ps("Stop-ScheduledTask -TaskName 'DaoKhamPha-Web' -ErrorAction SilentlyContinue; Start-Sleep 1; Start-ScheduledTask -TaskName 'DaoKhamPha-Web'; (Get-ScheduledTask -TaskName 'DaoKhamPha-Web').State");
    return { code: r.code, web: r.out };
  }
  if (path === '/tao-giong') {
    if (await voiceRunning()) return { taoGiong: 'đang chạy rồi', taoGiongCuoi: tail(join(LOGS, 'tao-giong.log'), 1) };
    const tool = join(ROOT, 'repo', 'tools', 'tao-giong.mjs');
    if (!existsSync(tool)) return { status: 409, error: 'chưa có tools\\tao-giong.mjs (cập nhật trước)' };
    const out = openSync(join(LOGS, 'tao-giong.log'), 'w'), err = openSync(join(LOGS, 'tao-giong-loi.log'), 'w');
    voiceJob = spawn(NODE, [tool, '--data', join(ROOT, 'data')], { stdio: ['ignore', out, err], windowsHide: true, detached: true });
    voiceJob.unref();
    return { taoGiong: 'đã bắt đầu', xem: 'GET /nhat-ky?ten=tao-giong' };
  }
  if (path === '/dung-tao-giong') {
    const r = await ps("Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*tao-giong.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }");
    return { daDung: r.out ? r.out.split(/\s+/).length : 0 };
  }
  return { status: 404, error: 'không có việc này' };
}

// A new tram-lan.mjs (copied here by cap-nhat.ps1): stop when no job is running; the task starts the new one
// (its trigger repeats every 5 minutes and does nothing while the station runs)
const SELF = fileURLToPath(import.meta.url), selfHash = () => createHash('sha256').update(readFileSync(SELF)).digest('hex');
const startHash = selfHash();
let busy = 0;
setInterval(() => { try { if (!busy && selfHash() !== startHash) { log('có bản trạm mới: dừng để tác vụ chạy bản mới'); process.exit(0); } } catch { /* file being copied */ } }, 30000);

let bad = 0, badSince = Date.now();
createServer(async (req, res) => {
  const ip = req.socket.remoteAddress;
  const send = (st, o) => { res.writeHead(st, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o, null, 1)); };
  try {
    if (!lan(ip)) { log(`từ chối ${ip}: không ở mạng nhà`); return send(403, { error: 'chỉ trong mạng nhà' }); }
    if (Date.now() - badSince > 60000) { bad = 0; badSince = Date.now(); }
    if (bad >= 10) return send(429, { error: 'sai mã nhiều lần, chờ một phút' });
    if (!keyOk(req.headers.authorization)) { bad++; log(`sai mã từ ${ip}`); return send(401, { error: 'sai mã khoá' }); }
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST') log(`${ip} ${url.pathname}${url.search}`);
    busy++;
    let o; try { o = await handle(req, url); } finally { busy--; }
    send(o.status || 200, o);
  } catch (e) { log(`lỗi ${e.message}`); send(500, { error: e.message }); }
}).listen(PORT, '0.0.0.0', () => log(`trạm LAN chạy ở cổng ${PORT}`));
