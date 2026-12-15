// Talk to the mini PC's LAN station (deploy/tram-lan.mjs) from this PC on the home network.
// Needs data/tram-lan.json = {"url":"http://<mini PC>:8790","key":"..."} (the line printed by deploy\cai-tram-lan.ps1;
// data/ is not in Git: never commit or share the key).
// Run:
//   node tools/may-chu.mjs                     status (same as 'trang-thai')
//   node tools/may-chu.mjs cap-nhat [--force]  update from GitHub now and show what happened
//   node tools/may-chu.mjs nhat-ky [cap-nhat|tao-giong|tao-giong-loi|tram-lan] [lines]
//   node tools/may-chu.mjs khoi-dong-lai       restart the web server
//   node tools/may-chu.mjs tao-giong | dung-tao-giong
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
let cfg;
try { cfg = JSON.parse(readFileSync(process.env.TRAM_LAN_JSON || join(HERE, '..', 'data', 'tram-lan.json'), 'utf8')); }
catch { console.error('Chưa có data/tram-lan.json: chạy deploy\\cai-tram-lan.ps1 trên mini PC rồi dán dòng nó in ra vào file đó.'); process.exit(2); }

const [cmd = 'trang-thai', ...rest] = process.argv.slice(2);
const GET = { 'trang-thai': () => '/trang-thai', giong: () => '/giong', 'nhat-ky': () => `/nhat-ky?ten=${rest[0] || 'cap-nhat'}&dong=${rest[1] || 80}` };
const POST = { 'cap-nhat': () => `/cap-nhat${rest.includes('--force') ? '?force=1' : ''}`, 'khoi-dong-lai': () => '/khoi-dong-lai', 'tao-giong': () => '/tao-giong', 'dung-tao-giong': () => '/dung-tao-giong' };
const path = (GET[cmd] || POST[cmd])?.();
if (!path) { console.error(`Lệnh lạ: ${cmd}. Có: ${[...Object.keys(GET), ...Object.keys(POST)].join(', ')}`); process.exit(2); }

try {
  const r = await fetch(cfg.url.replace(/\/$/, '') + path, {
    method: POST[cmd] ? 'POST' : 'GET', headers: { Authorization: `Bearer ${cfg.key}` },
    signal: AbortSignal.timeout(cmd === 'cap-nhat' ? 600000 : 60000),
  });
  const o = await r.json();
  for (const [k, v] of Object.entries(o)) console.log(typeof v === 'string' && v.includes('\n') ? `${k}:\n${v}` : `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  process.exit(r.ok ? 0 : 1);
} catch (e) {
  console.error(`Không gọi được trạm (${cfg.url}): ${e.cause?.code || e.message}. Mini PC có bật không, đã cài trạm chưa?`);
  process.exit(1);
}
