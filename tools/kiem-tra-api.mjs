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
  ok((await a('POST', '/api/tts', { lang: 'vi', text: 'xin chào' })).status === 401, 'giọng đọc máy chủ: chưa đăng nhập thì không được nhờ máy chủ đọc');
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
  ok([200, 503].includes((await a('POST', '/api/tts', { lang: 'vi', text: 'xin chào' })).status), 'giọng đọc máy chủ: đã đăng nhập thì được đọc (503 khi máy chưa cài Piper)');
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
  // Parents' Corner kid chips: an unlocked parent switches kids without the picture PIN, the unlock is kept as it was
  const pu = (await d('GET', '/api/me')).json.parentUntil;
  ok((await d('POST', `/api/kids/${k1.json.id}/enter`, { asParent: true })).status === 200 && (await d('GET', '/api/me')).json.parentUntil === pu,
    'Ba Mẹ đã mở khóa đổi bé không cần mã hình, Góc Ba Mẹ vẫn mở (không gia hạn)');
  ok((await a('POST', `/api/kids/${k1.json.id}/enter`, { asParent: true })).status === 401, 'chưa mở khóa (hoặc hết hạn) thì asParent vẫn phải nhập mã hình');
  ok((await c('POST', `/api/kids/${k1.json.id}/enter`, { asParent: true })).status === 404, 'asParent không vào được bé của gia đình khác');
  ok((await d('PATCH', `/api/kids/${k2.json.id}`, { name: 'Bình Bình', pin: '' })).json?.name === 'Bình Bình', 'Ba Mẹ sửa tên bé');
  // Age is set in the profile: an older copy syncing later must not bring the old age (and look) back
  ok((await d('PATCH', `/api/kids/${k2.json.id}`, { age: 'la' })).json?.age === 'la', 'Ba Mẹ đổi độ tuổi trong hồ sơ bé');
  const old = await d('PUT', `/api/kids/${k2.json.id}/data`, { data: { age: 'mam', settingsAt: 1 } });
  ok(old.json.data.age === 'la' && (await d('GET', '/api/me')).json.kids.find(k => k.id === k2.json.id).age === 'la', 'bản cũ đồng bộ lên không đổi lại độ tuổi');
  ok((await d('GET', `/api/kids/${k2.json.id}/data`)).json.data.age === 'la', 'tải tiến độ về mang độ tuổi của hồ sơ');
  // Grade is part of the profile too
  ok((await d('PATCH', `/api/kids/${k2.json.id}`, { grade: 3 })).json?.grade === 3, 'Ba Mẹ đổi lớp trong hồ sơ bé');
  const og = await d('PUT', `/api/kids/${k2.json.id}/data`, { data: { grade: 2, settingsAt: 1 } });
  ok((await d('GET', '/api/me')).json.kids.find(k => k.id === k2.json.id).grade === 3, 'danh sách bé có lớp');
  ok(og.json.data.grade === 3 && (await d('GET', `/api/kids/${k2.json.id}/data`)).json.data.grade === 3, 'bản cũ đồng bộ lên không đổi lại lớp');
  ok((await d('PATCH', `/api/kids/${k2.json.id}`, { grade: 13 })).json?.grade === 13 && (await d('PATCH', `/api/kids/${k2.json.id}`, { grade: 14 })).json?.grade === 2, 'lớp 1–12 và sinh viên (13); số khác thành lớp 2');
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

  // Shared test board: names and scores of every family's kids, a kid can be kept off, nothing else leaks
  const ex = (best, sec, name) => ({ best, bestSec: sec, last: best, sec, tries: 1, at: 1, name, subject: 'toan', term: 1 });
  await a('PUT', `/api/kids/${k1.json.id}/data`, { data: { grade: 2, exams: { 'h2-toan-k1-gk': ex(9, 300, 'Toán · Thi giữa kì 1'), '2c6-math-1': ex(7, 500, 'Toán · Đề số 01') } } });
  const f = client();
  await f('POST', '/api/register', { invite: 'test-code-123', username: 'nha-binh', password: 'matkhau789' });
  const fk = await f('POST', '/api/kids', { name: 'Na', hero: 'bip', age: 'choi' });
  await f('POST', `/api/kids/${fk.json.id}/enter`, {});
  await f('PUT', `/api/kids/${fk.json.id}/data`, { data: { grade: 2, exams: { 'h2-toan-k1-gk': ex(9, 200, 'Toán · Thi giữa kì 1'), '2c6-math-1': ex(9, 400, 'Toán · Đề số 01') } } });
  const fk2 = await f('POST', '/api/kids', { name: 'Ẩn', hero: 'bip', age: 'choi' });
  await f('PUT', `/api/kids/${fk2.json.id}/data`, { data: { grade: 2, boardOff: true, settingsAt: 1, exams: { 'h2-toan-k1-gk': ex(10, 100, 'Toán · Thi giữa kì 1') } } });
  ok((await client()('GET', '/api/board')).status === 401, 'bảng thi đua: phải đăng nhập mới xem được');
  const bd = (await a('GET', '/api/board?grade=2')).json;
  ok(bd.kids.map(k => k.name).join() === 'Na,An' && bd.kids[0].g === 2 && bd.kids[1].g === 1 && bd.kids[1].s === 1, 'bảng tổng: xếp theo huy chương vàng, bạc, đồng');
  ok(!bd.kids.some(k => k.name === 'Ẩn') && !JSON.stringify(bd).includes('nha-'), 'bé bị Ba Mẹ tắt không hiện; không lộ tên gia đình');
  ok(bd.kids.find(k => k.name === 'An').mine && bd.kids.find(k => k.name === 'An').kid === k1.json.id && !bd.kids.find(k => k.name === 'Na').mine && !('kid' in bd.kids.find(k => k.name === 'Na')), 'bảng: chỉ đánh dấu bé của gia đình mình');
  const gk = bd.exams['h2-toan-k1-gk'].rows;
  ok(gk.length === 2 && gk[0].name === 'Na' && gk[0].sec === 200 && bd.exams['2c6-math-1'].rows[0].name === 'Na', 'bảng theo đề: điểm cao nhất, bằng điểm thì nhanh hơn đứng trước');
  ok(!Object.keys(bd.kids[0]).some(k => ['family', 'stars', 'data', 'id'].includes(k)), 'bảng: chỉ gửi tên và điểm');
  // a kid moved up to grade 3 keeps the grade-2 results on the grade-2 board only
  await f('PATCH', `/api/kids/${fk.json.id}`, { grade: 3 }).then(r => r.status === 403 ? f('POST', '/api/parent', { password: 'matkhau789' }).then(() => f('PATCH', `/api/kids/${fk.json.id}`, { grade: 3 })) : r);
  const b2 = (await a('GET', '/api/board?grade=2')).json, b3 = (await a('GET', '/api/board?grade=3')).json;
  ok(b2.kids.some(k => k.name === 'Na') && !b3.kids.length && !Object.keys(b3.exams).length, 'bảng: lên lớp 3 thì điểm thi lớp 2 vẫn ở bảng lớp 2');

  // Merge rules
  const m = mergeProgress({ stars: { a: 3 }, best: { a: 4 }, lang: 'vi', settingsAt: 5, log: { w: { cat: [2, 1] } } },
    { stars: { a: 1, b: 2 }, best: { a: 6, b: 9 }, lang: 'en', settingsAt: 3, log: { w: { cat: [1, 4] } } });
  ok(m.stars.a === 3 && m.stars.b === 2 && m.best.a === 4 && m.best.b === 9, 'gộp: sao cao nhất, ít khối nhất');
  ok(m.lang === 'vi' && m.log.w.cat[0] === 2 && m.log.w.cat[1] === 4, 'gộp: cài đặt theo lần đổi mới nhất, đếm lỗi lấy lớn nhất');
  const u = mergeProgress({ unlockAll: false, settingsAt: 5 }, { unlockAll: true, settingsAt: 9 });
  ok(u.unlockAll === true && mergeProgress(u, { unlockAll: false, settingsAt: 7 }).unlockAll === true, 'gộp: "mở khóa mọi vùng" đồng bộ giữa các máy');
  const x = mergeProgress({ exams: { t: { best: 8, bestSec: 300, tries: 2, at: 5, hist: [{ at: 5, score: 8 }, { at: 2, score: 6 }] } } },
    { exams: { t: { best: 8, bestSec: 200, tries: 3, at: 9, hist: [{ at: 9, score: 7 }, { at: 5, score: 8 }] } } }).exams.t;
  ok(x.best === 8 && x.bestSec === 200 && x.tries === 3 && x.hist.map(h => h.at).join() === '9,5,2', 'gộp điểm thi: điểm cao nhất, thời gian tốt nhất, 3 lần thi gần nhất');
  // Written answers marked later in the Parents' Corner (markedAt) survive an older device copy
  const skip = { 2: 'skip', 3: 'skip' }, full = { 2: '1', 3: '1' };
  const rec = (h, last, best) => ({ exams: { t: { best, bestSec: 300, last, sec: 300, tries: 1, at: 5, hist: [h] } } });
  const marked = rec({ at: 5, score: 9, sec: 300, marks: full, markedAt: Date.now() - 1000 }, 9, 9);
  const stale = rec({ at: 5, score: 4, sec: 300, marks: skip }, 4, 4);
  const y = mergeProgress(marked, stale).exams.t;
  ok(y.hist[0].marks[2] === '1' && y.hist[0].score === 9 && y.last === 9 && y.best === 9, 'chấm sau: bản cũ còn "bỏ qua" ở máy khác không xóa điểm Ba Mẹ chấm, last = lần gần nhất');
  const z = mergeProgress(stale, marked).exams.t;
  ok(z.hist[0].score === 9 && z.last === 9 && z.best === 9 && z.bestSec === 300, 'chấm sau gửi lên: điểm lần đó, last và best được tính lại (best không giảm)');
  const fut = mergeProgress(rec({ at: 5, score: 9, sec: 300, marks: full, markedAt: Date.now() - 5000 }, 9, 9),
    rec({ at: 5, score: 2, sec: 300, marks: { 2: '0' }, markedAt: Date.now() + 9e9 }, 2, 2)).exams.t;
  ok(fut.hist[0].score === 9 && fut.best === 9, 'chấm sau: giờ máy chạy trước (quá 1 phút) không thắng lần chấm thật, best không giảm');
  const plain = mergeProgress(rec({ at: 5, score: 6, sec: 300 }, 6, 6), rec({ at: 5, score: 7, sec: 300 }, 7, 7)).exams.t;
  ok(plain.hist[0].score === 7 && plain.best === 7, 'bản ghi cũ không có markedAt vẫn gộp như trước (máy gửi lên thắng)');
  const day = mergeProgress({ play: { date: '2026-12-14', ms: 5, bonus: 0, wins: 2 } }, { play: { date: '2026-12-14', ms: 9, bonus: 0, wins: 1 } }).play;
  ok(day.wins === 2 && day.ms === 9, 'nhiệm vụ hôm nay: số bài xong trong ngày giữ số lớn hơn khi gộp hai máy');
} finally {
  await new Promise(r => server.close(r));
  rmSync(dataDir, { recursive: true, force: true });
}
console.log(fail ? `\n${fail}/${n} kiểm tra lỗi` : `\nTất cả ${n} kiểm tra tài khoản đều ổn.`);
process.exit(fail ? 1 : 0);
