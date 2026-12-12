// Máy chủ web tĩnh cho Đảo Khám Phá (không cần cài thêm gì ngoài Node.js).
//   Thử trên máy:   node tools/serve.mjs                  → http://localhost:5173
//   Trên mini PC:   node serve.mjs 8080 C:\DaoKhamPha\site  (do deploy/cai-dat.ps1 tự cài)
// Mặc định chỉ nghe 127.0.0.1: chỉ Cloudflare Tunnel trên cùng máy mới vào được, không lộ ra mạng ngoài.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const port = +(process.argv[2] || process.env.PORT || 5173);
const root = resolve(process.argv[3] || process.env.SITE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const host = process.env.HOST || '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};
const COMPRESS = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.webmanifest', '.txt']);
const HIDDEN = /(^|[\\/])(\.|tools|deploy|node_modules)/; // không phục vụ file ẩn và thư mục công cụ

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
};

createServer(async (req, res) => {
  const t0 = Date.now();
  let status = 200;
  try {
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
      'Cache-Control': ext === '.png' ? 'public, max-age=86400' : 'no-cache',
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
    res.writeHead(404, { ...SECURITY, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Không tìm thấy · Not found');
  } finally {
    if (process.env.LOG) console.log(`${new Date().toISOString()} ${status} ${req.method} ${req.url} ${Date.now() - t0}ms`);
  }
}).listen(port, host, () => console.log(`Đảo Khám Phá: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}  (thư mục: ${root})`));
