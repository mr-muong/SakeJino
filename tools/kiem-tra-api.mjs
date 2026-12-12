// Account API test: starts the real server on a free port with an empty temporary data folder.
// Run: node tools/kiem-tra-api.mjs
import { mkdtempSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from '../server/serve.mjs';
import { mergeProgress } from '../server/merge.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = mkdtempSync(join(tmpdir(), 'dkp-test-'));
writeFileSync(join(dataDir, 'config.json'), JSON.stringify({ inviteCode: 'test-code-123' }));
const server = await start({ port: 0, root: join(here, '..'), dataDir, quiet: true });
const base = `http://127.0.0.1:${server.address().port}`;

let fail = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fail++; console.log(`  ✗ ${msg}`); } else console.log(`  ✓ ${msg}`); };

// A tiny client that keeps its own cookie, like one browser.
function client() {
  let cookie = '';
  return async (method, path, body, extra = {}) => {
    const r = await fetch(base + path, {
      method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    let json = null; try { json = await r.json(); } catch { /* not json */ }
    return { status: r.status, json, set };
  };
}

try {
  const a = client(), b = client();
  ok((await a('GET', '/api/me')).status === 401, 'chưa đăng nhập thì /api/me trả 401');
  ok((await a('POST', '/api/register', { invite: 'wrong', username: 'nha-an', password: 'matkhau123' })).status === 403, 'sai mã mời bị từ chối');
  ok((await a('POST', '/api/register', { invite: 'test-code-123', username: 'x', password: 'matkhau123' })).status === 400, 'tên đăng nhập quá ngắn bị từ chối');
  ok((await a('POST', '/api/register', { invite: 'test-code-123', username: 'nha-an', password: 'ngan' })).status === 400, 'mật khẩu ngắn bị từ chối');
  const reg = await a('POST', '/api/register', { invite: 'TEST-CODE-123', username: 'Nha-An', password: 'matkhau123' });
  ok(reg.status === 200 && /HttpOnly/.test(reg.set) && /SameSite=Strict/.test(reg.set), 'đăng ký đúng mã mời, cookie HttpOnly + SameSite');
  ok((await b('POST', '/api/register', { invite: 'test-code-123', username: 'nha-an', password: 'matkhau456' })).status === 409, 'trùng tên đăng nhập bị từ chối');

  const k1 = await a('POST', '/api/kids', { name: 'An', hero: 'rex', age: 'choi', pin: '125', data: { stars: { '1-1': 2 } } });
  ok(k1.status === 200 && k1.json.hasPin && k1.json.hero === 'rex', 'Ba Mẹ vừa đăng ký tạo được hồ sơ bé có mã hình');
  const k2 = await a('POST', '/api/kids', { name: 'Bình', hero: 'shark', age: 'mam' });
  ok(k2.status === 200 && !k2.json.hasPin, 'tạo bé thứ hai không có mã');
  const me = await a('GET', '/api/me');
  ok(me.json.kids.length === 2 && me.json.user.username === 'nha-an', '/api/me liệt kê 2 bé');

  ok((await a('POST', `/api/kids/${k1.json.id}/enter`, { pin: '000' })).status === 401, 'sai mã hình không vào được');
  const enter = await a('POST', `/api/kids/${k1.json.id}/enter`, { pin: '125' });
  ok(enter.status === 200 && enter.json.data.stars['1-1'] === 2, 'đúng mã hình thì vào được, có dữ liệu cũ');
  ok((await a('POST', '/api/kids', { name: 'Lén' })).status === 403, 'bé vào chơi thì Góc Ba Mẹ khóa lại (cần mật khẩu)');

  // Sync: offline device sends older and newer bits, server keeps the best of both
  const put = await a('PUT', `/api/kids/${k1.json.id}/data`, { data: { stars: { '1-1': 1, '1-2': 3 }, best: { '1-2': 5 }, hero: 'bip', settingsAt: 10, play: { date: '2026-12-12', ms: 5000, bonus: 0 } } });
  ok(put.status === 200 && put.json.data.stars['1-1'] === 2 && put.json.data.stars['1-2'] === 3, 'đồng bộ: giữ số sao cao nhất');
  const after = await a('GET', '/api/me');
  ok(after.json.kids.find(k => k.id === k1.json.id).hero === 'bip', 'đổi nhân vật trong game cập nhật vào hồ sơ');

  // Another family cannot see or touch these kids
  const c = client();
  await c('POST', '/api/register', { invite: 'test-code-123', username: 'nha-khac', password: 'matkhau789' });
  ok((await c('GET', `/api/kids/${k1.json.id}/data`)).status === 404, 'gia đình khác không đọc được dữ liệu của bé');
  ok((await c('PUT', `/api/kids/${k1.json.id}/data`, { data: {} })).status === 404, 'gia đình khác không ghi được');

  // Parent-only actions need a fresh password after 15 minutes: a new login session starts unlocked,
  // so log in on a second device and expire its unlock by asking with a wrong password first.
  const d = client();
  ok((await d('POST', '/api/login', { username: 'nha-an', password: 'sai-mat-khau' })).status === 401, 'sai mật khẩu không đăng nhập được');
  ok((await d('POST', '/api/login', { username: 'NHA-AN', password: 'matkhau123' })).status === 200, 'đăng nhập trên máy thứ hai');
  ok((await d('POST', '/api/parent', { password: 'sai' })).status === 401, 'mở Góc Ba Mẹ sai mật khẩu bị từ chối');
  ok((await d('POST', '/api/parent', { password: 'matkhau123' })).status === 200, 'mở Góc Ba Mẹ đúng mật khẩu');
  ok((await d('PATCH', `/api/kids/${k2.json.id}`, { name: 'Bình Bình', pin: '' })).json?.name === 'Bình Bình', 'Ba Mẹ sửa tên bé');
  const rep = await d('PUT', `/api/kids/${k1.json.id}/data`, { data: { stars: {} }, replace: true });
  ok(rep.status === 200 && !Object.keys(rep.json.data.stars).length, 'Ba Mẹ xóa tiến độ (ghi đè, không gộp)');
  ok((await d('DELETE', `/api/kids/${k2.json.id}`)).status === 200, 'Ba Mẹ xóa hồ sơ bé');
  ok((await d('GET', '/api/me')).json.kids.length === 1, 'còn 1 bé sau khi xóa');
  await d('POST', '/api/parent/lock', {});
  ok((await d('PATCH', `/api/kids/${k1.json.id}`, { name: 'X' })).status === 403, 'rời Góc Ba Mẹ thì khóa lại');

  ok((await a('POST', '/api/kids', { name: 'X' }, { Origin: 'https://evil.example' })).status === 403, 'trang lạ (Origin khác) không ghi được');
  ok((await a('PUT', `/api/kids/${k1.json.id}/data`, 'x', { 'Content-Type': 'text/plain' })).status === 415, 'chỉ nhận JSON');

  ok((await d('POST', '/api/logout')).status === 200 && (await d('GET', '/api/me')).status === 401, 'đăng xuất xong là hết phiên');
  ok((await a('GET', '/api/me')).status === 200, 'máy kia vẫn đăng nhập');

  // Static files and blocked folders
  ok((await fetch(base + '/server/api.mjs')).status === 404 && (await fetch(base + '/data/dkp.db')).status === 404, 'không tải được mã máy chủ và dữ liệu');
  ok((await fetch(base + '/')).status === 200, 'trang chủ vẫn chạy');

  // No lock-out: many wrong tries, then the right password still works at once
  const e = client(); let wrong = 0;
  for (let i = 0; i < 12; i++) if ((await e('POST', '/api/login', { username: 'nha-an', password: 'sai' + i })).status === 401) wrong++;
  for (let i = 0; i < 12; i++) await e('POST', '/api/login', { username: 'nha-an', password: 'matkhau123' });
  ok(wrong === 12 && (await e('POST', '/api/login', { username: 'nha-an', password: 'matkhau123' })).status === 200, 'sai nhiều lần hay đăng nhập nhiều lần vẫn không bị khóa');

  ok(readdirSync(join(dataDir, 'backups')).length === 1, 'có bản sao lưu dữ liệu trong ngày');

  // Merge rules
  const m = mergeProgress({ stars: { a: 3 }, best: { a: 4 }, lang: 'vi', settingsAt: 5, log: { w: { cat: [2, 1] } } },
    { stars: { a: 1, b: 2 }, best: { a: 6, b: 9 }, lang: 'en', settingsAt: 3, log: { w: { cat: [1, 4] } } });
  ok(m.stars.a === 3 && m.stars.b === 2 && m.best.a === 4 && m.best.b === 9, 'gộp: sao cao nhất, ít khối nhất');
  ok(m.lang === 'vi' && m.log.w.cat[0] === 2 && m.log.w.cat[1] === 4, 'gộp: cài đặt theo lần đổi mới nhất, đếm lỗi lấy lớn nhất');
  const u = mergeProgress({ unlockAll: false, settingsAt: 5 }, { unlockAll: true, settingsAt: 9 });
  ok(u.unlockAll === true && mergeProgress(u, { unlockAll: false, settingsAt: 7 }).unlockAll === true, 'gộp: "mở khóa mọi vùng" đồng bộ giữa các máy');
} finally {
  await new Promise(r => server.close(r));
  rmSync(dataDir, { recursive: true, force: true });
}
console.log(fail ? `\n${fail}/${n} kiểm tra lỗi` : `\nTất cả ${n} kiểm tra tài khoản đều ổn.`);
process.exit(fail ? 1 : 0);
