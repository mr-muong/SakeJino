// Deploy layout check: runs the server the way the home mini PC does (deploy/cap-nhat.ps1) before a version goes live.
// There the server runs from <Root>\server (server\*.mjs, *.py and server\mau), the site from <Root>\site (the repo minus
// tools, deploy, server, data, *.md ...) and the data from <Root>\data, so a file the server or the page reads from the
// wrong place shows up here, not on sakejino.com. Run: node tools/kiem-tra-trien-khai.mjs  (exit 1 on a failure)
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = mkdtempSync(join(tmpdir(), 'dkp-trien-khai-'));
const site = join(root, 'site'), server = join(root, 'server'), data = join(root, 'data');
let bad = 0, proc = null;
const ok = (cond, what) => { console.log(`  ${cond ? '✓' : '✗'} ${what}`); if (!cond) bad++; };

// the same copy rules as deploy/cap-nhat.ps1 (robocopy /XD ... /XF ...); gitignored folders are not in the mini PC's repo
const SKIP_DIRS = new Set(['.git', '.github', '.claude', 'tools', 'deploy', 'server', 'data', 'node_modules', 'tts', 'huong-dan-anh']);
const SKIP_FILE = f => extname(f) === '.md' || ['package.json', 'package-lock.json', '.gitignore', '.gitattributes'].includes(f);
function copySite(from, to) {
  mkdirSync(to, { recursive: true });
  for (const e of readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!(from === repo && SKIP_DIRS.has(e.name))) copySite(join(from, e.name), join(to, e.name)); }
    else if (!SKIP_FILE(e.name)) cpSync(join(from, e.name), join(to, e.name));
  }
}

try {
  copySite(repo, site);
  mkdirSync(server, { recursive: true }); mkdirSync(data, { recursive: true });
  for (const f of readdirSync(join(repo, 'server'))) if (/\.(mjs|py)$/.test(f)) cpSync(join(repo, 'server', f), join(server, f));
  const mauSrc = join(repo, 'server', 'mau');
  if (existsSync(mauSrc)) cpSync(mauSrc, join(server, 'mau'), { recursive: true });

  // 1) the server starts
  const port = 5300 + Math.floor(Math.random() * 400);
  let out = '';
  proc = spawn(process.execPath, [join(server, 'serve.mjs'), String(port), site, data], { cwd: server });
  proc.stdout.on('data', d => { out += d; }); proc.stderr.on('data', d => { out += d; });
  const base = `http://127.0.0.1:${port}`;
  let up = false;
  for (let i = 0; i < 60 && !up && proc.exitCode === null; i++) {
    await new Promise(r => setTimeout(r, 250));
    up = await fetch(base + '/api/me').then(() => true, () => false);
  }
  ok(up, `máy chủ khởi động được theo cách xếp thư mục của mini PC${up ? '' : `:\n${out.trim().split('\n').slice(-8).join('\n')}`}`);
  if (up) {
    // 2) the page and the account API answer
    const home = await fetch(base + '/');
    ok(home.status === 200 && /js\/app\.js/.test(await home.text()), 'trang chủ trả về index.html');
    ok((await fetch(base + '/api/me')).status === 401, 'API tài khoản trả lời (401 khi chưa đăng nhập)');
    // 3) every file the offline copy lists is served (a missing one breaks the offline install)
    const sw = readFileSync(join(site, 'sw.js'), 'utf8');
    const files = [...(sw.match(/const FILES = \[([\s\S]*?)\];/)?.[1] || '').matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
    const missing = [];
    for (const f of files) if ((await fetch(new URL(f, base + '/')).catch(() => ({ status: 0 }))).status !== 200) missing.push(f);
    ok(files.length > 20 && !missing.length, `${files.length} tệp ngoại tuyến (sw.js) đều tải được${missing.length ? `; thiếu: ${missing.join(', ')}` : ''}`);
    // 4) every JS module the page imports exists in the site folder (a missing import leaves the page on "Loading")
    const lost = [];
    const seen = new Set();
    const walk = f => {
      if (seen.has(f)) return; seen.add(f);
      if (!existsSync(f)) { lost.push(f.slice(site.length + 1)); return; }
      for (const m of readFileSync(f, 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)[^'"\n;]*?from\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) walk(join(dirname(f), m[1] || m[2]));
    };
    walk(join(site, 'js', 'app.js'));
    ok(seen.size > 20 && !lost.length, `${seen.size} module của trang đều có trong thư mục site${lost.length ? `; thiếu: ${lost.join(', ')}` : ''}`);
    // 4b) syntax older iPads (Safari before 16.4) cannot parse: one such file stops the whole page on "Loading"
    const OLD_SAFARI = [[/\(\?<[=!]/, 'look-behind (?<= / (?<! trong biểu thức chính quy'], [/\/[dgimsuy]*v[dgimsuy]*\s*[.,;)]/, 'cờ /v của biểu thức chính quy'],
      [/\bstatic\s*\{/, 'khối static {} trong class'], [/\bimport\s[^;]*\swith\s*\{/, 'import ... with {}']];
    const old = [];
    for (const f of seen) if (existsSync(f)) {
      readFileSync(f, 'utf8').split('\n').forEach((ln, i) => { for (const [re, what] of OLD_SAFARI) if (re.test(ln.replace(/\/\/ .*$/, ''))) old.push(`${f.slice(site.length + 1)}:${i + 1} (${what})`); });
    }
    ok(!old.length, `không có cú pháp mà iPad / Safari cũ không đọc được${old.length ? `:\n      ${old.slice(0, 10).join('\n      ')}` : ''}`);
  }
  // 5) the server finds the ready-made courses from where it runs
  const want = existsSync(mauSrc) ? readdirSync(mauSrc).filter(f => f.endsWith('.json')).length : 0;
  const { courseTemplates } = await import(pathToFileURL(join(server, 'courses.mjs')).href);
  ok(courseTemplates().length === want, `máy chủ đọc được ${want} khung mẫu (server/mau)`);
} catch (e) {
  ok(false, `lỗi khi kiểm tra: ${e.message}`);
} finally {
  if (proc && proc.exitCode === null) proc.kill();
  await new Promise(r => setTimeout(r, 300));
  try { rmSync(root, { recursive: true, force: true }); } catch { /* the OS may hold the db a moment */ }
}
console.log(bad ? `${bad} kiểm tra triển khai lỗi.` : 'Kiểm tra triển khai (cách xếp thư mục của mini PC) đều ổn.');
process.exit(bad ? 1 : 0);
