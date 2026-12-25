// Web server for Discovery Isle: static files + the account API (/api/). Needs only Node.js 22.13+.
//   On this PC:   node server/serve.mjs [port]                                -> http://localhost:5173, data in ./data
//   On mini PC:   node serve.mjs 8080 C:\DaoKhamPha\site C:\DaoKhamPha\data  (set up by deploy/cai-dat.ps1)
// Listens on 127.0.0.1 only: just the Cloudflare Tunnel on the same machine can reach it.
// Invite code for new family accounts: <data>/config.json (made on first start).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { openDb, loadConfig, backupDaily } from './db.mjs';
import { createApi } from './api.mjs';
import { createTts } from './tts.mjs';
import { createAsr } from './asr.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};
const COMPRESS = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.webmanifest', '.txt']);
const HIDDEN = /(^|[\\/])(\.|tools|deploy|server|data|node_modules)/; // never serve hidden files, tools, server code or data

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; media-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'",
};

// /api/tts: GET -> { ok, online: { vi, en } | null, piper }; POST { lang, text, speed } -> audio (mp3 online voice, wav Piper);
// POST { warm: [{ lang, text, speed }] } -> 202 { queued }: texts the page will read soon, made in the background.
async function readJson(req, max = 8192) {
  let body = '';
  for await (const c of req) { body += c; if (body.length > max) throw Object.assign(new Error('big'), { status: 413 }); }
  return JSON.parse(body || '{}');
}

export function start({ port = 5173, root, dataDir, host = '127.0.0.1', quiet = false } = {}) {
  root = resolve(root);
  const db = openDb(dataDir);
  const config = loadConfig(dataDir);
  const tts = createTts({ dataDir, config, quiet });
  const asr = createAsr({ dataDir, quiet });
  // the site's version (sw.js VERSION, 'dkp-<commit>' on the mini PC) and when this server started, for the admin's System page
  const started = Date.now();
  const version = () => { try { return (/VERSION = '([^']+)'/.exec(readFileSync(join(root, 'sw.js'), 'utf8')) || [])[1] || ''; } catch { return ''; } };
  const api = createApi({ db, config, dataDir, tts, asr, status: () => ({ tts: tts.ok, asr: asr.ok, version: version(), started }) });
  const backup = () => {
    try { backupDaily(db, dataDir); } catch (e) { console.error('Backup failed:', e.message); }
    try { api.cleanup(); } catch (e) { console.error('Photo clean-up failed:', e.message); }   // old answer photos
  };
  backup();
  const timer = setInterval(backup, 6 * 3600000); timer.unref();

  async function speak(req, res) {
    const json = (st, o) => { res.writeHead(st, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); return st; };
    if (req.method === 'GET') return json(200, tts.info());
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return json(403, { error: 'origin' });
    // Only signed-in families may make new speech (the mini PC's CPU), limited per family in tts.mjs
    const fam = api.family(req);
    if (!fam) return json(401, { error: 'login' });
    try {
      const body = await readJson(req, 32768);
      if (Array.isArray(body.warm)) return json(202, { queued: tts.warmLater(body.warm, `f${fam}`) });   // read soon: make ahead
      const a = await tts.audio(body, `f${fam}`);
      if (!a) { res.writeHead(204, { 'Cache-Control': 'no-store' }); res.end(); return 204; }   // { ready: true }: not made yet
      res.writeHead(200, { 'Content-Type': a.type, 'Content-Length': a.bytes.length, 'X-Voice': a.voice, 'Cache-Control': 'private, max-age=86400' });
      res.end(a.bytes); return 200;
    } catch (e) { return json(e.status || 500, { error: e.status ? e.message : 'server' }); }
  }

  const server = createServer(async (req, res) => {
  const t0 = Date.now();
  let status = 200;
  try {
    for (const [k, v] of Object.entries(SECURITY)) res.setHeader(k, v);
    if (req.url.split('?')[0] === '/api/tts') { status = await speak(req, res); return; }
    if (await api(req, res)) { status = res.statusCode; return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { status = 405; res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const rel = normalize(p).replace(/^[\\/]+/, '');
    const file = join(root, rel);
    if (!file.startsWith(root + sep) || HIDDEN.test(rel)) throw new Error('blocked');
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not file');

    const ext = extname(file);
    let body = await readFile(file);
    const headers = {
      ...SECURITY,
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      // HTML, JS, CSS, sw.js luôn kiểm tra bản mới để cập nhật từ GitHub hiện ra ngay; ảnh được lưu 1 ngày
      'Cache-Control': ext === '.png' || ext === '.webp' ? 'public, max-age=86400' : 'no-cache',
      'Last-Modified': info.mtime.toUTCString(),
    };
    if (req.headers['if-modified-since'] && new Date(req.headers['if-modified-since']) >= new Date(info.mtime.toUTCString())) {
      status = 304; res.writeHead(304, headers); return res.end();
    }
    if (COMPRESS.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      body = gzipSync(body); headers['Content-Encoding'] = 'gzip'; headers['Vary'] = 'Accept-Encoding';
    }
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    status = 404;
    // no-store: otherwise Cloudflare keeps the 404 of a new file asked for just before an update, and the page cannot start
    res.writeHead(404, { ...SECURITY, 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Không tìm thấy · Not found');
  } finally {
    if (process.env.LOG) console.log(`${new Date().toISOString()} ${status} ${req.method} ${req.url} ${Date.now() - t0}ms`);
  }
  });
  server.on('close', () => { clearInterval(timer); tts.stop(); asr.stop(); db.close(); });
  return new Promise(ok => server.listen(port, host, () => {
    if (!quiet) console.log(`Discovery Isle: http://${host === '0.0.0.0' ? 'localhost' : host}:${server.address().port}  (site: ${root}, data: ${resolve(dataDir)})`);
    ok(server);
  }));
}

// Run directly: node serve.mjs [port] [siteRoot] [dataDir]
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const here = dirname(fileURLToPath(import.meta.url));
  start({
    port: +(process.argv[2] || process.env.PORT || 5173),
    root: process.argv[3] || process.env.SITE_ROOT || join(here, '..'),
    dataDir: process.argv[4] || process.env.DATA_DIR || join(here, '..', 'data'),
    host: process.env.HOST || '127.0.0.1',
  });
}
