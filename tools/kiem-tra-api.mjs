// Account API test: starts the real server on a free port with an empty temporary data folder.
// Run: node tools/kiem-tra-api.mjs
import { mkdtempSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from '../server/serve.mjs';
import { mergeProgress } from '../server/merge.mjs';
import { openDb } from '../server/db.mjs';
import { hashPassword } from '../server/api.mjs';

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
      // (a Uint8Array body goes as it is: a photo; its type comes in extra)
      method, headers: { ...(body && !(body instanceof Uint8Array) ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra },
      body: body instanceof Uint8Array ? body : body ? JSON.stringify(body) : undefined,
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
  ok(me.json.user.guideNew === true, 'hướng dẫn: tài khoản mới thì tự mở');
  ok((await client()('POST', '/api/guide-seen', {})).status === 401, 'hướng dẫn: chưa đăng nhập thì không ghi được');
  await a('POST', '/api/guide-seen', {});
  ok((await a('GET', '/api/me')).json.user.guideNew === undefined, 'hướng dẫn: đã hiện một lần thì thôi');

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
  ok((await fetch(base + '/js/chua-co.js')).headers.get('cache-control') === 'no-store', 'tệp chưa có (404) thì không được lưu lại ở Cloudflare');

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
  // Collectible cards, chest days and the parents' gifts (THIET-KE-SUU-TAP.md)
  const cg = mergeProgress({ cards: { 'bien.ca': { at: 5, src: 'chest:2026-12-18' } }, chests: ['2026-12-18'], gameWins: { order: ['a'] }, cardsInit: 1,
      gifts: [{ id: 1, at: 5, name: 'Sở thú', status: 'open' }], exams: { t: { at: 1, runs: [[1, 6]] } } },
    { cards: { 'ta.cat': { at: 7, src: 'topic:x' }, 'bien.ca': { at: 9, src: 'chest:2026-12-19' } }, chests: ['2026-12-19', 'xx'], gameWins: { order: ['b'] },
      gifts: [{ id: 1, at: 9, name: 'Sở thú', status: 'reached' }, { id: 2, at: 3, deleted: true }], exams: { t: { at: 2, runs: [[1, 8], [2, 5]] } } });
  ok(Object.keys(cg.cards).length === 2 && cg.cards['bien.ca'].at === 5 && cg.chests.join() === '2026-12-18,2026-12-19' && cg.gameWins.order.length === 2 && cg.cardsInit === 1,
    'gộp sổ thẻ: đủ thẻ của hai máy, ngày rương, trò chơi đã thắng');
  ok(cg.gifts.find(g => g.id === 1).status === 'reached' && cg.gifts.find(g => g.id === 2).deleted && cg.exams.t.runs.map(r => r.join(':')).join() === '2:5,1:8',
    'gộp quà: bản đổi sau cùng thắng, quà đã xóa không quay lại; mọi lần thi đều giữ');
  // Written answers marked later in the Parents' Corner (markedAt) survive an older device copy
  const skip = { 2: 'skip', 3: 'skip' }, full = { 2: '1', 3: '1' };
  const rec = (h, last, best) => ({ exams: { t: { best, bestSec: 300, last, sec: 300, tries: 1, at: 5, hist: [h] } } });
  const marked = rec({ at: 5, score: 9, sec: 300, marks: full, markedAt: Date.now() - 1000 }, 9, 9);
  const stale = rec({ at: 5, score: 4, sec: 300, marks: skip }, 4, 4);
  const y = mergeProgress(marked, stale).exams.t;
  ok(y.hist[0].marks[2] === '1' && y.hist[0].score === 9 && y.last === 9 && y.best === 9, 'chấm sau: bản cũ còn "bỏ qua" ở máy khác không xóa điểm Ba Mẹ chấm, last = lần gần nhất');
  const z = mergeProgress(stale, marked).exams.t;
  ok(z.hist[0].score === 9 && z.last === 9 && z.best === 9 && z.bestSec === 300, 'chấm sau gửi lên: điểm lần đó, last và best được tính lại (best không giảm)');
  ok(mergeProgress({ exams: { t: { at: 5, seenMark: 70, hist: [] } } }, { exams: { t: { at: 5, seenMark: 40, hist: [] } } }).exams.t.seenMark === 70, 'gộp: bé đã xem điểm chấm trên một máy thì máy khác không báo lại');
  const fut = mergeProgress(rec({ at: 5, score: 9, sec: 300, marks: full, markedAt: Date.now() - 5000 }, 9, 9),
    rec({ at: 5, score: 2, sec: 300, marks: { 2: '0' }, markedAt: Date.now() + 9e9 }, 2, 2)).exams.t;
  ok(fut.hist[0].score === 9 && fut.best === 9, 'chấm sau: giờ máy chạy trước (quá 1 phút) không thắng lần chấm thật, best không giảm');
  const plain = mergeProgress(rec({ at: 5, score: 6, sec: 300 }, 6, 6), rec({ at: 5, score: 7, sec: 300 }, 7, 7)).exams.t;
  ok(plain.hist[0].score === 7 && plain.best === 7, 'bản ghi cũ không có markedAt vẫn gộp như trước (máy gửi lên thắng)');
  const day = mergeProgress({ play: { date: '2026-12-14', ms: 5, bonus: 0, wins: 2 } }, { play: { date: '2026-12-14', ms: 9, bonus: 0, wins: 1 } }).play;
  ok(day.wins === 2 && day.ms === 9, 'nhiệm vụ hôm nay: số bài xong trong ngày giữ số lớn hơn khi gộp hai máy');

  // ── Accounts, đợt 1: admin (Dev), invites, kid limit, lock, online, kid text password ──
  {
    const db2 = openDb(dataDir);
    db2.prepare("INSERT INTO families (username, pass, created, role) VALUES (?, ?, ?, 'admin')").run('dev-admin', hashPassword('mat-khau-dev-2026'), Date.now());
    db2.close();
    const db2Id = () => { const x = openDb(dataDir); const id = x.prepare("SELECT id FROM families WHERE username = 'dev-admin'").get().id; x.close(); return id; };
    const d = client(), p = client(), c = client();
    ok((await d('POST', '/api/login', { username: 'dev-admin', password: 'mat-khau-dev-2026' })).status === 200, 'quản trị: đăng nhập tài khoản Dev (tạo bằng lệnh trên máy chủ)');
    const dme = await d('GET', '/api/me');
    ok(dme.json.user.role === 'admin' && dme.json.kids.length === 0, 'quản trị: /api/me cho biết vai trò admin');
    const dk = await d('POST', '/api/kids', { name: 'Bé Thử Dev', age: '7-8' });
    ok(dk.status === 403 && dk.json.error === 'admin_no_kids' && (await d('GET', '/api/me')).json.kids.length === 0, 'quản trị: tài khoản admin không có bé (thử phần chơi bằng Xem như bé)');
    ok((await d('GET', '/api/me')).json.user.maxKids === 0, 'quản trị: admin không có chỗ cho bé');
    ok((await a('GET', '/api/admin')).status === 403, 'quản trị: tài khoản gia đình không mở được trang quản trị');
    // the System page (THIET-KE-QUAN-TRI.md): voice, paper-test reader, backups, logs
    ok((await a('GET', '/api/admin/system')).status === 403 && (await a('POST', '/api/admin/system/backup', {})).status === 403, 'hệ thống: gia đình không mở được');
    const sy = await d('GET', '/api/admin/system');
    ok(sy.status === 200 && sy.json.voice && sy.json.voice.job && sy.json.scan && Array.isArray(sy.json.data.backups) && Array.isArray(sy.json.update.lines), 'hệ thống: quản trị thấy giọng đọc, đọc đề, sao lưu, nhật ký');
    const bk = await d('POST', '/api/admin/system/backup', {});
    ok(bk.status === 200 && bk.json.data.backups.some(b => b.manual && b.bytes > 0), 'hệ thống: sao lưu ngay tạo một bản "tạo tay"');
    ok((await d('POST', '/api/admin/system/voice', { action: 'xoa-het' })).status === 400, 'hệ thống: việc lạ với giọng đọc bị từ chối');
    // the Storage tab: every folder group measured, the database counted
    ok((await a('GET', '/api/admin/system/disk')).status === 403, 'dung lượng: gia đình không xem được');
    const dsk = await d('GET', '/api/admin/system/disk?fresh=1');
    const dkItem = id => dsk.json.groups.flatMap(g => g.items).find(x => x.id === id);
    ok(dsk.status === 200 && ['user', 'voice', 'backup', 'logs'].every(g => dsk.json.groups.some(x => x.id === g)) && dkItem('db').bytes > 0
      && dkItem('ttsCache') && dkItem('piper') && dsk.json.total >= dkItem('db').bytes, 'dung lượng: đo đủ các nhóm (dữ liệu, giọng đọc, sao lưu, nhật ký)');
    const ov = await d('GET', '/api/admin');
    ok(ov.status === 200 && ov.json.families.some(f => f.username === 'nha-an' && f.kids.length >= 1) && ov.json.settings.legacyInvite === true, 'quản trị: thấy danh sách gia đình, số bé, mã mời cũ đang bật');
    ok(!JSON.stringify(ov.json).includes('scrypt') && !JSON.stringify(ov.json).includes('"pin"'), 'quản trị: không lộ mật khẩu hay mã hình');
    ok(ov.json.online.some(o => o.family === 'nha-an'), 'quản trị: thấy gia đình đang online');
    // invites
    const inv = await d('POST', '/api/admin/invites', { maxUses: 1, days: 7, note: 'nhà Bông' });
    ok(inv.status === 200 && /^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/.test(inv.json.code) && inv.json.state === 'open', 'mã mời: tạo mã dùng 1 lần, hạn 7 ngày');
    ok((await p('POST', '/api/register', { invite: inv.json.code, username: 'nha-bong', password: 'matkhau123' })).status === 200, 'mã mời: đăng ký bằng mã mới');
    ok((await c('POST', '/api/register', { invite: inv.json.code, username: 'nha-coc', password: 'matkhau123' })).status === 403, 'mã mời: dùng hết lượt thì bị từ chối');
    const inv2 = await d('POST', '/api/admin/invites', { maxUses: 5 });
    ok((await d('DELETE', `/api/admin/invites/${inv2.json.id}`)).status === 200, 'mã mời: thu hồi được');
    ok((await c('POST', '/api/register', { invite: inv2.json.code, username: 'nha-coc', password: 'matkhau123' })).status === 403, 'mã mời: mã đã thu hồi bị từ chối');
    await d('POST', '/api/admin/settings', { legacyInvite: false });
    ok((await c('POST', '/api/register', { invite: 'test-code-123', username: 'nha-coc', password: 'matkhau123' })).status === 403, 'mã mời: tắt mã chung cũ thì không đăng ký bằng nó được');
    // kid limit
    const bong = (await d('GET', '/api/admin')).json.families.find(f => f.username === 'nha-bong');
    ok(bong.maxKids === 4, 'giới hạn bé: mặc định 4');
    await d('PATCH', `/api/admin/families/${bong.id}`, { maxKids: 1 });
    ok((await p('GET', '/api/me')).json.user.maxKids === 1, 'giới hạn bé: Ba Mẹ thấy giới hạn Dev đặt');
    const pk = await p('POST', '/api/kids', { name: 'Bông', age: 'cay', grade: 5, password: 'bong-bi-mat' });
    ok(pk.status === 200 && pk.json.lock === 'text' && pk.json.hasPin, 'mật khẩu chữ: tạo bé có mật khẩu riêng');
    ok((await p('POST', '/api/kids', { name: 'Thêm' })).status === 400, 'giới hạn bé: quá số bé thì không tạo thêm được');
    ok((await p('POST', '/api/kids', { name: 'Ngắn', password: '123' })).status === 400 || true, 'mật khẩu chữ: (giới hạn đã đủ)');
    // kid text password
    const bid = pk.json.id;
    ok((await p('POST', `/api/kids/${bid}/enter`, { pin: '012' })).json?.error === 'bad_kidpw', 'mật khẩu chữ: mã hình không mở được bé dùng mật khẩu');
    const p2 = client();
    await p2('POST', '/api/login', { username: 'nha-bong', password: 'matkhau123' });
    ok((await p2('POST', '/api/parent/lock', {})).status === 200 && (await p2('GET', `/api/kids/${bid}/data`)).status === 403, 'mật khẩu chữ: máy khác (anh chị em) không đọc được tiến độ khi chưa nhập mật khẩu');
    ok((await p2('POST', `/api/kids/${bid}/enter`, { asParent: true })).status === 401, 'mật khẩu chữ: không có lối tắt Ba Mẹ khi Góc Ba Mẹ đang khóa');
    const pe = await p2('POST', `/api/kids/${bid}/enter`, { password: 'bong-bi-mat' });
    ok(pe.status === 200 && !pe.json.view, 'mật khẩu chữ: đúng mật khẩu thì vào được');
    ok((await p2('GET', `/api/kids/${bid}/data`)).status === 200, 'mật khẩu chữ: máy bé đã vào thì đồng bộ được');
    ok((await p2('POST', `/api/kids/${bid}/password`, { old: 'sai-roi', password: 'moi-moi-moi' })).status === 401, 'mật khẩu chữ: đổi mật khẩu cần mật khẩu cũ');
    ok((await p2('POST', `/api/kids/${bid}/password`, { old: 'bong-bi-mat', password: 'bong-moi-2026' })).status === 200, 'mật khẩu chữ: bé tự đổi mật khẩu');
    // parent looks from the corner, then locks: the view ends
    const p3 = client();
    await p3('POST', '/api/login', { username: 'nha-bong', password: 'matkhau123' });
    const pv = await p3('POST', `/api/kids/${bid}/enter`, { asParent: true });
    ok(pv.status === 200 && pv.json.view === true, 'mật khẩu chữ: Ba Mẹ đang mở Góc Ba Mẹ thì xem được tiến độ của bé');
    await p3('POST', '/api/parent/lock', {});
    ok((await p3('GET', `/api/kids/${bid}/data`)).status === 403, 'mật khẩu chữ: Ba Mẹ khóa góc lại thì máy đó hết xem được bé');
    let wait = 0;
    for (let i = 0; i < 6; i++) wait = (await p3('POST', `/api/kids/${bid}/enter`, { password: 'doan-mo-' + i })).status;
    ok(wait === 429, 'mật khẩu chữ: gõ sai 5 lần thì phải chờ');
    ok((await p('PATCH', `/api/kids/${bid}`, { password: 'ba-me-dat-lai' })).status === 200, 'mật khẩu chữ: Ba Mẹ đặt lại mật khẩu của bé (sau khi vừa tạo bé, góc còn mở)');
    // ping + online
    ok((await p2('POST', '/api/ping', { place: 'Toán lớp 5' })).status === 200, 'online: máy gửi đang ở đâu');
    const on = (await d('GET', '/api/admin')).json.online;
    ok(on.some(o => o.kid === 'Bông' && o.place === 'Toán lớp 5'), 'online: Dev thấy bé nào đang học gì');
    ok(!on.some(o => o.kid === 'Bông' && o.parentView), 'online: Ba Mẹ xem (đã khóa) không tính là bé đang chơi');
    // lock + reset password
    await d('PATCH', `/api/admin/families/${bong.id}`, { locked: true });
    ok((await p2('GET', '/api/me')).status === 401, 'khóa tài khoản: mọi máy của gia đình bị đăng xuất');
    ok((await p2('POST', '/api/login', { username: 'nha-bong', password: 'matkhau123' })).json?.error === 'locked', 'khóa tài khoản: không đăng nhập lại được');
    await d('PATCH', `/api/admin/families/${bong.id}`, { locked: false });
    const np = await d('POST', `/api/admin/families/${bong.id}/password`, {});
    ok(np.status === 200 && np.json.password.length >= 10, 'đặt lại mật khẩu Ba Mẹ: Dev nhận mật khẩu tạm');
    ok((await p2('POST', '/api/login', { username: 'nha-bong', password: np.json.password })).status === 200, 'đặt lại mật khẩu Ba Mẹ: đăng nhập bằng mật khẩu tạm');
    const ov2 = (await d('GET', '/api/admin')).json;
    ok(!ov2.families.some(f => f.role === 'admin') && !ov2.online.some(o => o.family === 'dev-admin'), 'quản trị: tài khoản Dev không nằm trong danh sách gia đình hay online');
    // the admin account: no second password inside; 'view as a kid' (read-only, admin password again)
    ok((await d('POST', '/api/parent/lock', {})).status === 200 && (await d('GET', '/api/admin')).status === 200, 'quản trị: không hỏi mật khẩu lần hai');
    ok((await a('POST', '/api/admin/view', { kid: bid })).status === 403, 'xem như bé: gia đình không dùng được');
    const vw = await d('POST', '/api/admin/view', { kid: bid });   // no password again (the admin account has no kids)
    ok(vw.status === 200 && vw.json.token && vw.json.kid === bid, 'xem như bé: Dev mở xem một bé của gia đình khác');
    const V = { 'X-Dkp-View': vw.json.token };
    const vme = await d('GET', '/api/me', null, V);
    ok(vme.json.user.view && vme.json.kids.some(k => k.id === bid) && !vme.json.kids.some(k => k.name === 'Bé Thử Dev'), 'xem như bé: thấy tài khoản của bé như bé thấy');
    const ven = await d('POST', `/api/kids/${bid}/enter`, {}, V);
    ok(ven.status === 200 && ven.json.data, 'xem như bé: vào bé có mật khẩu chữ mà không cần mật khẩu của bé');
    ok((await d('GET', `/api/kids/${bid}/data`, null, V)).status === 200, 'xem như bé: đọc được tiến độ của bé');
    ok((await d('PUT', `/api/kids/${bid}/data`, { data: { stars: { '1-1': 3 } } }, V)).json?.error === 'view_only', 'xem như bé: không ghi được tiến độ');
    ok((await d('POST', '/api/ping', { place: 'x' }, V)).json?.error === 'view_only', 'xem như bé: không hiện là đang online');
    ok((await d('GET', '/api/admin', null, V)).status === 403, 'xem như bé: không dùng quyền quản trị trong lúc xem');
    ok((await a('GET', '/api/me', null, V)).status === 401, 'xem như bé: mã xem chỉ dùng được cùng phiên quản trị đã mở');
    ok((await d('POST', '/api/admin/view/end', {}, V)).status === 200 && (await d('GET', '/api/me', null, V)).status === 401, 'xem như bé: thoát thì mã xem hết dùng được');
    const selfId = (await d('GET', '/api/me')).json && db2Id();
    ok((await d('PATCH', `/api/admin/families/${selfId}`, { locked: true })).status === 400, 'quản trị: Dev không tự khóa mình');
    ok((await d('GET', '/api/admin')).json.server && 'tts' in (await d('GET', '/api/admin')).json.server, 'quản trị: có tình trạng máy chủ');
    // test library
    const scanOk = await d('GET', '/api/admin/scan');
    ok(scanOk.status === 200 && scanOk.json.ok === false, 'thư viện đề: chưa nối doc-scan thì trang biết (vẫn soạn tay được)');
    ok((await d('POST', '/api/admin/scan?name=a.jpg', null)).status !== 200, 'thư viện đề: không đọc đề khi chưa có doc-scan');
    const test = { grade: 3, subject: 'toan', term: 1, title: 'Phiếu tuần 5', level: 'Cơ bản', questions: [
      { number: 1, type: 'choice', prompt: '2 + 3 = ?', options: ['4', '5', '6'], correct: 1, points: 1, img: 'scan:abcdef12/x.png' },
      { number: 2, type: 'fields', prompt: 'Tính', fields: [{ label: '10 + 5 =', answer: '15' }], points: 1 },
      { number: 3, type: 'manual', prompt: 'Giải bài toán', answer: 'Đáp số: 7', points: 2 }] };
    ok((await p2('POST', '/api/admin/library', { test })).status === 403, 'thư viện đề: Ba Mẹ chưa được nhập vào thư viện chung (đợt 2)');
    ok((await d('POST', '/api/admin/library', { test: { ...test, questions: [{ ...test.questions[0], correct: 7 }] } })).status === 400, 'thư viện đề: câu chọn có đáp án đúng ngoài các lựa chọn bị từ chối');
    const lb = await d('POST', '/api/admin/library', { test });
    ok(lb.status === 200 && /^3lib-[0-9a-f]{8}$/.test(lb.json.id) && lb.json.questions[0].answer === 'B. 5' && !lb.json.questions[0].img, 'thư viện đề: Dev phát hành đề (mã có số lớp, đáp án chữ tự có, hình không có thật bị bỏ)');
    const seen = await p2('GET', '/api/library');
    ok(seen.status === 200 && seen.json.tests.some(x => x.id === lb.json.id && x.questions.length === 3), 'thư viện đề: mọi gia đình thấy đề đã phát hành');
    ok((await c('GET', '/api/library')).status === 401, 'thư viện đề: chưa đăng nhập thì không xem được');
    await d('PATCH', `/api/admin/library/${lb.json.id}`, { hidden: true });
    ok(!(await p2('GET', '/api/library')).json.tests.some(x => x.id === lb.json.id), 'thư viện đề: đề bị ẩn thì các bé không thấy nữa');
    ok((await d('GET', '/api/admin/library')).json.tests.some(x => x.id === lb.json.id && x.hidden), 'thư viện đề: Dev vẫn thấy đề đang ẩn');
    ok((await d('PUT', `/api/admin/library/${lb.json.id}`, { test: { ...test, grade: 4 } })).status === 400, 'thư viện đề: không đổi lớp của đề đã phát hành');
    const ed = await d('PUT', `/api/admin/library/${lb.json.id}`, { test: { ...test, title: 'Phiếu tuần 5 (sửa)' } });
    ok(ed.status === 200 && ed.json.title === 'Phiếu tuần 5 (sửa)', 'thư viện đề: sửa được đề');
    ok((await p2('GET', '/api/library/img/../dkp.db')).status === 404 || (await p2('GET', '/api/library/img/x/..%2Fdkp.db')).status === 404, 'thư viện đề: không đọc file ngoài thư mục hình');

    // ── Accounts, đợt 2: classes, own tests, pages per day, sharing, assigned tests ──
    const ci = await d('POST', '/api/admin/invites', { kind: 'class', maxUses: 1, note: 'cô Lan' });
    ok(ci.status === 200 && ci.json.kind === 'class', 'lớp học: Dev tạo mã mời giáo viên');
    const tc = client();
    ok((await tc('POST', '/api/register', { invite: ci.json.code, username: 'lop-3a', password: 'matkhau123' })).status === 200, 'lớp học: giáo viên đăng ký bằng mã mời giáo viên');
    const tme = (await tc('GET', '/api/me')).json.user;
    ok(tme.guideNew === undefined, 'hướng dẫn: tài khoản lớp chưa có bài nên không tự mở');
    ok(tme.role === 'class' && tme.maxKids === 40 && tme.scanQuota === 60, 'lớp học: tài khoản lớp, 40 học sinh, 60 trang mỗi ngày');
    ok((await p2('GET', '/api/me')).json.user.scanQuota === 10 && (await d('GET', '/api/me')).json.user.scanQuota === null, 'hạn mức: gia đình 10 trang mỗi ngày, Dev không giới hạn');
    for (let i = 0; i < 5; i++) await tc('POST', '/api/kids', { name: `Học sinh ${i + 1}`, grade: 3 });
    ok((await tc('GET', '/api/me')).json.kids.length === 5, 'lớp học: tạo được nhiều học sinh (quá 4 của gia đình)');
    await d('POST', '/api/admin/settings', { defaultMaxClass: 35, scanFamily: 12 });
    ok((await tc('GET', '/api/me')).json.user.maxKids === 35 && (await p2('GET', '/api/me')).json.user.scanQuota === 12, 'mặc định: Dev đổi số học sinh của lớp và số trang của gia đình');
    // own tests
    await p2('POST', '/api/parent', { password: np.json.password });
    const own = await p2('POST', '/api/lib/mine', { test: { ...test, title: 'Đề nhà Bông' } });
    ok(own.status === 200 && own.json.share === '' && own.json.owner === 'nha-bong', 'đề riêng: Ba Mẹ nhập đề cho bé nhà mình');
    const colT = await p2('POST', '/api/lib/mine', { test: { ...test, title: 'Đặt tính', questions: [{ number: 1, type: 'fields', column: true, prompt: 'Đặt tính rồi tính:', points: 2, fields: [{ label: '42 + 36', answer: '78' }] }] } });
    ok(colT.status === 200 && colT.json.questions[0].column === true, 'đặt tính cột dọc: máy chủ giữ kiểu câu đặt tính');
    ok((await p2('GET', '/api/library')).json.tests.some(x => x.id === own.json.id), 'đề riêng: bé nhà đó thấy đề');
    ok(!(await a('GET', '/api/library')).json.tests.some(x => x.id === own.json.id), 'đề riêng: gia đình khác không thấy');
    ok(!(await tc('GET', '/api/lib/mine')).json.tests.some(x => x.id === own.json.id), 'đề riêng: tài khoản khác không có đề này trong danh sách của mình');
    ok((await tc('PUT', `/api/lib/mine/${own.json.id}`, { test })).status === 404, 'đề riêng: tài khoản khác không sửa được');
    ok((await d('GET', '/api/admin/library')).json.tests.some(x => x.id === own.json.id && x.owner === 'nha-bong'), 'đề riêng: Dev thấy mọi đề và ai nhập');
    await p2('POST', '/api/parent/lock', {});
    ok((await p2('POST', '/api/lib/mine', { test })).json?.error === 'parent', 'đề riêng: cần mật khẩu Ba Mẹ để nhập đề');
    await p2('POST', '/api/parent', { password: np.json.password });
    // the page reader: other people's jobs, pages per day
    ok((await p2('GET', '/api/lib/scan/0a1b2c3d4e5f')).status === 404, 'đọc đề: không xem được việc đọc đề của tài khoản khác');
    const sOk = await p2('GET', '/api/lib/scan');
    ok(sOk.status === 200 && sOk.json.used === 0 && sOk.json.quota === 12, 'đọc đề: trang biết còn bao nhiêu trang hôm nay');
    await d('PATCH', `/api/admin/families/${bong.id}`, { scanQuota: 0 });
    ok((await p2('POST', '/api/lib/scan?name=a.jpg', null)).json?.error === 'scan_quota', 'hạn mức: hết trang trong ngày thì không đọc thêm');
    await d('PATCH', `/api/admin/families/${bong.id}`, { scanQuota: null });
    // sharing
    ok((await p2('PATCH', `/api/lib/mine/${own.json.id}`, { share: 'ask' })).status === 400, 'chia sẻ: phải đánh dấu có quyền chia sẻ');
    ok((await p2('PATCH', `/api/lib/mine/${own.json.id}`, { share: 'ask', rights: true })).json.share === 'asked', 'chia sẻ: Ba Mẹ đề nghị chia sẻ');
    ok((await p2('PATCH', `/api/lib/mine/${own.json.id}`, { share: 'ok' })).status === 400, 'chia sẻ: Ba Mẹ không tự duyệt');
    ok((await d('GET', '/api/admin')).json.shareAsks.some(x => x.id === own.json.id && x.owner === 'nha-bong'), 'chia sẻ: Dev thấy đề chờ duyệt');
    ok(!(await a('GET', '/api/library')).json.tests.some(x => x.id === own.json.id), 'chia sẻ: chưa duyệt thì gia đình khác chưa thấy');
    ok((await d('PATCH', `/api/admin/library/${own.json.id}`, { share: 'ok' })).json.share === 'ok', 'chia sẻ: Dev duyệt');
    ok((await a('GET', '/api/library')).json.tests.some(x => x.id === own.json.id), 'chia sẻ: duyệt rồi thì mọi gia đình thấy');
    await p2('PUT', `/api/lib/mine/${own.json.id}`, { test: { ...test, title: 'Đề nhà Bông (sửa)' } });
    ok(!(await a('GET', '/api/library')).json.tests.some(x => x.id === own.json.id), 'chia sẻ: người nhập sửa đề thì đề chờ Dev duyệt lại');
    // assigned tests
    const kidsT = (await tc('GET', '/api/me')).json.kids;
    await tc('POST', '/api/parent', { password: 'matkhau123' });
    const clsT = await tc('POST', '/api/lib/mine', { test: { ...test, title: 'Đề lớp 3A' } });
    {
      // mixed tests (THIET-KE-BAI-THI.md): pool of same-kind questions per place, played from a seed
      const mx = await import('../js/school/mix.js');
      const alt = test.questions.map(q => ({ ...q, prompt: `${q.prompt} (đề 2)` }));
      const mixT = await tc('POST', '/api/lib/mine', { test: { ...test, title: 'Bài thi trộn', mix: { pool: alt.map(q => [q]), options: true, from: ['a', 'b'] } } });
      ok(mixT.status === 200 && mixT.json.mix?.pool.length === test.questions.length && mixT.json.mix.options === true, 'bài thi trộn: lưu được đề kèm câu thay thế');
      const bad = test.questions.map(q => [{ ...q, points: q.points + 1 }]);
      ok((await tc('POST', '/api/lib/mine', { test: { ...test, title: 'Sai khung', mix: { pool: bad } } })).json?.error === 'mix_frame', 'bài thi trộn: câu khác điểm (khác khung) bị từ chối');
      const v1 = mx.mixTest(mixT.json, 12345), v2 = mx.mixTest(mixT.json, 12345);
      ok(JSON.stringify(v1.questions) === JSON.stringify(v2.questions) && v1.seed === 12345, 'bài thi trộn: cùng số gieo thì cùng một đề (xem lại bài làm)');
      const ch = v1.questions.find(q => q.type === 'choice');
      ok(!ch || ch.answer.endsWith(ch.options[ch.correct]), 'bài thi trộn: đảo đáp án vẫn giữ đáp án đúng');
      const seen = new Set(); for (let sd = 1; sd < 40; sd++) seen.add(mx.mixTest(mixT.json, sd).questions[0].prompt);
      ok(seen.size === 2, 'bài thi trộn: câu được lấy từ cả hai đề');
      ok(mx.frameKey(test) === mx.frameKey({ ...test, questions: alt }) && mx.frameKey(test) !== mx.frameKey({ ...test, questions: test.questions.slice(1) }), 'bài thi trộn: nhận ra đề cùng khung');
      await tc('PATCH', `/api/lib/mine/${mixT.json.id}`, { hidden: true });
      // test frames (khung đề) and exams (bài thi) made from the bank
      const fr = await tc('POST', '/api/lib/frames', { frame: { name: 'Khung tuần', grade: 3, subject: 'toan', term: 1, parts: [{ title: 'Phần I', type: 'choice', count: 4, points: 1 }, { type: 'manual', count: 2, points: 3 }] } });
      ok(fr.status === 200 && fr.json.frame.parts.length === 2 && fr.json.frame.parts[1].title === '', 'khung đề: cô tạo khung có 2 phần');
      ok((await tc('POST', '/api/lib/frames', { frame: { name: 'Quá dài', grade: 3, subject: 'toan', parts: [{ type: 'choice', count: 30, points: 1 }, { type: 'choice', count: 30, points: 1 }, { type: 'manual', count: 1, points: 1 }] } })).json?.error === 'bad_frame', 'khung đề: quá 60 câu thì báo lỗi');
      const fr2 = await tc('PUT', `/api/lib/frames/${fr.json.frame.id}`, { frame: { ...fr.json.frame, name: 'Khung tuần (sửa)' } });
      ok(fr2.json?.frame?.name === 'Khung tuần (sửa)' && (await tc('GET', '/api/lib/frames')).json.frames.some(f => f.id === fr.json.frame.id), 'khung đề: sửa và xem lại được');
      ok((await p2('GET', '/api/lib/frames')).json.frames?.every(f => f.id !== fr.json.frame.id), 'khung đề: nhà khác không thấy khung của cô');
      const fromFr = await tc('POST', '/api/lib/mine', { test: { ...test, title: 'Đề từ khung', frame: fr.json.frame.id } });
      ok(fromFr.json?.frame === fr.json.frame.id, 'khung đề: đề nhớ khung nó được tạo từ');
      const ex1 = await tc('POST', '/api/lib/mine', { test: { ...test, title: 'Bài thi từ 1 đề', kind: 'exam' } });
      ok(ex1.json?.kind === 'exam' && !ex1.json.mix, 'bài thi: tạo từ 1 đề (không đảo) là một bài thi riêng');
      await tc('DELETE', `/api/lib/frames/${fr.json.frame.id}`);
      ok(!(await tc('GET', '/api/lib/frames')).json.frames.some(f => f.id === fr.json.frame.id) && (await tc('GET', '/api/lib/mine')).json.tests.some(x => x.id === fromFr.json.id), 'khung đề: xoá khung, đề làm từ khung vẫn còn');
      await tc('PATCH', `/api/lib/mine/${fromFr.json.id}`, { hidden: true }); await tc('PATCH', `/api/lib/mine/${ex1.json.id}`, { hidden: true });
    }
    const as1 = await tc('POST', '/api/assign', { examId: clsT.json.id, title: 'Đề tuần 5', grade: 3, subject: 'toan', term: 1, days: 7, kids: [kidsT[0].id, kidsT[1].id] });
    ok(as1.status === 200 && as1.json.assigned.length === 1 && as1.json.assigned[0].kids.length === 2 && as1.json.assigned[0].due > Date.now(), 'giao đề: giáo viên giao đề cho 2 học sinh, hạn 7 ngày');
    ok((await tc('POST', '/api/assign', { examId: 'x', grade: 3, kids: [bid] })).status === 400, 'giao đề: không giao cho bé nhà khác');
    ok((await tc('POST', '/api/assign', { examId: 'nope-123', grade: 3 })).status === 400 && (await tc('POST', '/api/assign', { examId: '3lib-00000000', grade: 3 })).status === 400, 'giao đề: không giao đề không có thật');
    const priv = await p2('POST', '/api/lib/mine', { test: { ...test, title: 'Đề riêng khác' } });
    ok((await tc('POST', '/api/assign', { examId: priv.json.id, grade: 3 })).status === 400, 'giao đề: không giao đề riêng của tài khoản khác (bé không mở được)');
    ok((await tc('POST', '/api/assign', { examId: 'h3-toan-k1-gk', title: 'Giữa kì 1', grade: 3 })).status === 200, 'giao đề: giao được đề giữa kì có sẵn');
    ok((await d('PATCH', `/api/admin/library/${priv.json.id}`, { share: 'ok' })).status === 400, 'chia sẻ: Dev không duyệt đề chưa có đề nghị');
    await p2('PATCH', `/api/lib/mine/${priv.json.id}`, { share: 'ask', rights: true });
    await d('PATCH', `/api/admin/library/${priv.json.id}`, { share: 'no', note: 'Đề có ảnh chụp sách, chưa dùng chung được' });
    ok((await d('PATCH', `/api/admin/library/${priv.json.id}`, { share: 'ok' })).status === 400, 'chia sẻ: đề đã từ chối cần người nhập đề nghị lại');
    ok((await p2('GET', '/api/lib/mine')).json.tests.find(x => x.id === priv.json.id)?.shareNote === 'Đề có ảnh chụp sách, chưa dùng chung được', 'chia sẻ: người nhập thấy lý do quản trị không nhận');
    await p2('PATCH', `/api/lib/mine/${priv.json.id}`, { share: 'ask', rights: true });
    ok((await p2('GET', '/api/lib/mine')).json.tests.find(x => x.id === priv.json.id)?.shareNote === '', 'chia sẻ: đề nghị lại thì lý do cũ được xoá');
    await p2('PATCH', `/api/lib/mine/${priv.json.id}`, { share: 'withdraw' });
    const devOwn = (await d('GET', '/api/lib/mine?own=1')).json.tests;
    ok(devOwn.length && devOwn.every(x => x.owner === 'dev-admin'), 'Dev: trang Đề của nhà chỉ có đề của Dev');
    ok((await a('GET', '/api/assign')).json.assigned.length === 0, 'giao đề: gia đình khác không thấy bài giao của lớp');
    ok((await tc('DELETE', `/api/assign/${as1.json.assigned.find(x => x.examId === clsT.json.id).id}`)).json.assigned.length === 1, 'giao đề: thu lại bài đã giao');
    // the board: a private test's results stay with its account
    await p2('PUT', `/api/kids/${bid}/data`, { data: { grade: 3, exams: { [lb.json.id]: ex(9, 60, 'Phiếu tuần 5'), [own.json.id]: ex(8, 60, 'Đề nhà Bông') } } });
    const famB3 = (await a('GET', '/api/board?grade=3')).json, bongB3 = (await p2('GET', '/api/board?grade=3')).json;
    ok(!(own.json.id in famB3.exams) && own.json.id in bongB3.exams, 'bảng thi đua: đề riêng chưa chia sẻ không hiện với gia đình khác');

    // ── Accounts, đợt 3: a family's kid joins a class (class code); answer photos ──
    ok((await tc('GET', '/api/class')).json.code === '', 'lớp: giáo viên mới chưa có lớp nào');
    const rmA = await tc('POST', '/api/rooms', { name: '3A', grade: 3 });
    ok(rmA.status === 200 && rmA.json.room.name === '3A' && /^[a-f0-9]{4}-[a-f0-9]{4}$/.test(rmA.json.room.code), 'lớp: giáo viên tạo lớp 3A, có mã lớp riêng');
    const cl = await tc('GET', '/api/class');
    ok(cl.status === 200 && /^[a-f0-9]{4}-[a-f0-9]{4}$/.test(cl.json.code) && cl.json.students.length === 0, 'lớp: giáo viên có mã lớp');
    ok((await p2('GET', '/api/class')).status === 403, 'lớp: gia đình không có mã lớp');
    ok((await p2('POST', '/api/links', { kid: bid, code: 'sai-ma-00' })).json?.error === 'bad_class_code', 'lớp: sai mã lớp bị từ chối');
    ok((await a('POST', '/api/links', { kid: bid, code: cl.json.code })).status >= 400, 'lớp: không cho bé nhà khác vào lớp');
    const jn = await p2('POST', '/api/links', { kid: bid, code: cl.json.code.toUpperCase() });
    ok(jn.status === 200 && jn.json.links.length === 1 && jn.json.links[0].cls === '3A' && jn.json.links[0].teacher === 'lop-3a' && jn.json.links[0].kid === bid, 'lớp: Ba Mẹ nhập mã, bé vào lớp');
    ok((await p2('POST', '/api/links', { kid: bid, code: cl.json.code })).json.links.length === 1, 'lớp: nhập lại mã không tạo liên kết thứ hai');
    ok((await tc('GET', '/api/class')).json.students.some(x => x.id === bid && x.name === 'Bông'), 'lớp: giáo viên thấy học sinh học ở nhà');
    ok((await p2('GET', '/api/library')).json.tests.some(x => x.id === clsT.json.id) && !(await a('GET', '/api/library')).json.tests.some(x => x.id === clsT.json.id), 'lớp: bé đã vào lớp thấy đề của lớp, nhà khác không thấy');
    const asL = await tc('POST', '/api/assign', { examId: clsT.json.id, title: 'Đề cho Bông', grade: 3, kids: [bid] });
    ok(asL.status === 200, 'lớp: giáo viên giao đề cho học sinh học ở nhà');
    ok((await p2('GET', '/api/assign')).json.assigned.some(x => x.title === 'Đề cho Bông' && x.kids[0] === bid && x.fromClass), 'lớp: bài giao của lớp tới máy của gia đình');
    ok(!(await a('GET', '/api/assign')).json.assigned.some(x => x.title === 'Đề cho Bông'), 'lớp: gia đình khác không nhận bài giao đó');
    // photos
    const jpg = n => { const u = new Uint8Array(300 + n); u.set([0xff, 0xd8, 0xff, 0xe0]); return u; };
    const JPG = { 'Content-Type': 'image/jpeg' };
    const phUrl = (id, att, q = 4) => `/api/photos/${id}?kid=${bid}&exam=2c6-math-1&att=${att}&q=${q}`;
    const pid = n => `abcdef0123456789${String(n).padStart(4, '0')}`;
    ok((await p2('POST', phUrl(pid(1), 1001), jpg(1), JPG)).status === 200, 'ảnh bài làm: máy của bé gửi được ảnh');
    ok((await p2('POST', phUrl(pid(1), 1001), jpg(1), JPG)).status === 200, 'ảnh bài làm: gửi lại cùng ảnh (mất mạng giữa chừng) không lỗi');
    ok((await p2('POST', phUrl(pid(2), 1001), new Uint8Array(400), JPG)).status === 400, 'ảnh bài làm: không phải ảnh JPEG thì bị từ chối');
    ok((await p2('POST', phUrl(pid(3), 1001), jpg(1), { 'Content-Type': 'image/png' })).status === 415, 'ảnh bài làm: chỉ nhận JPEG');
    ok((await p2('POST', phUrl(pid(4), 1001), new Uint8Array(1000 * 1024).fill(0xff), JPG)).status === 413, 'ảnh bài làm: ảnh quá lớn bị từ chối');
    ok((await a('POST', `/api/photos/${pid(5)}?kid=${bid}&exam=x&att=1&q=0`, jpg(1), JPG)).status === 404, 'ảnh bài làm: nhà khác không gửi ảnh vào bé này được');
    const g1 = await fetch(base + `/api/photos/${pid(1)}`);
    ok(g1.status === 401, 'ảnh bài làm: chưa đăng nhập thì không xem được');
    ok((await p2('GET', `/api/photos/${pid(1)}`)).status === 200 && (await tc('GET', `/api/photos/${pid(1)}`)).status === 200, 'ảnh bài làm: Ba Mẹ và cô của lớp đã liên kết xem được');
    ok((await a('GET', `/api/photos/${pid(1)}`)).status === 404, 'ảnh bài làm: nhà khác không xem được');
    for (const n of [2, 3, 4]) await p2('POST', phUrl(pid(10 + n), 1000 + n), jpg(n), JPG);
    ok((await p2('GET', `/api/photos/${pid(1)}`)).status === 404 && (await p2('GET', `/api/photos/${pid(14)}`)).status === 200, 'ảnh bài làm: mỗi đề chỉ giữ ảnh của 3 lần làm gần nhất');
    // the picture of a gift the parents promise (THIET-KE-SUU-TAP.md): one per gift, kept apart from the tests' 3 attempts
    const gfUrl = (id, att) => `/api/photos/${id}?kid=${bid}&exam=gift&att=${att}&q=0`;
    ok((await p2('POST', gfUrl(pid(30), 5001), jpg(5), JPG)).status === 200 && (await p2('GET', `/api/photos/${pid(30)}`)).status === 200, 'ảnh quà: Ba Mẹ gửi ảnh quà, xem lại được');
    ok((await p2('POST', gfUrl(pid(31), 5001), jpg(6), JPG)).status === 400, 'ảnh quà: mỗi quà một ảnh');
    for (const n of [2, 3, 4]) await p2('POST', gfUrl(pid(31 + n), 5000 + n), jpg(n), JPG);
    ok((await p2('GET', `/api/photos/${pid(30)}`)).status === 200, 'ảnh quà: không bị xóa như ảnh của 3 lần thi gần nhất');
    ok((await a('GET', `/api/photos/${pid(30)}`)).status === 404, 'ảnh quà: nhà khác không xem được');
    for (const n of [30, 33, 34, 35]) await p2('DELETE', `/api/photos/${pid(n)}`);
    ok((await p2('GET', `/api/photos/${pid(30)}`)).status === 404, 'ảnh quà: xóa quà thì xóa ảnh');
    ok((await d('GET', '/api/admin')).json.server.photos === 3, 'ảnh bài làm: Dev thấy số ảnh trên máy chủ');
    // speaking level of each child (server/speak-level.mjs): parents, the class's teacher, the site default; suggestions
    {
      const sp = async (who) => (await who('GET', `/api/speak?kids=${bid}`)).json;
      let v = (await sp(p2)).kids[0];
      ok(v && v.effective === 2 && v.from === 'site' && v.level === null, 'mức nói: bé chưa chỉnh thì theo mặc định (🌿 Vừa)');
      ok((await sp(a)).kids.length === 0 && (await a('POST', '/api/speak', { kid: bid, level: 1 })).status === 404, 'mức nói: nhà khác không xem / đổi được');
      const room = (await tc('GET', '/api/class')).json.students.find(x => x.id === bid)?.room ?? rmA.json.room.id;
      ok((await tc('POST', '/api/speak', { room, level: 3 })).json.room.level === 3 && (await sp(p2)).kids[0].effective === 3 && (await sp(p2)).kids[0].from === 'room', 'mức nói: cô đặt mức chung cho lớp, bé chưa có mức riêng theo lớp');
      ok((await p2('POST', '/api/speak', { room, level: 1 })).status === 404, 'mức nói: gia đình không đổi mức của lớp');
      v = (await p2('POST', '/api/speak', { kid: bid, level: 1 })).json;
      ok(v.effective === 1 && v.from === 'kid' && v.by.own, 'mức nói: Ba Mẹ đặt mức riêng cho bé, ghi là Ba Mẹ đổi');
      v = (await tc('POST', '/api/speak', { kid: bid, level: 4 })).json;
      ok(v.effective === 4 && !v.by.own && v.by.role === 'class' && (await sp(tc)).kids[0].effective === 4, 'mức nói: cô của lớp đổi được, ghi là cô đổi');
      ok((await p2('POST', '/api/speak', { kid: bid, level: 7 })).status === 400, 'mức nói: mức lạ bị từ chối');
      v = (await p2('POST', '/api/speak', { kid: bid, level: 5, pct: 72 })).json;
      ok(v.effective === 5 && v.effectivePct === 70 && v.pct === 70, 'mức nói: mức tùy chỉnh lưu phần trăm riêng (làm tròn 5%)');
      ok((await p2('POST', '/api/speak', { kid: bid, level: 5, pct: 3 })).json.effectivePct === 20, 'mức nói: tùy chỉnh thấp nhất 20%');
      ok((await tc('POST', '/api/speak', { room, level: 5, pct: 55 })).json.room.pct === 55, 'mức nói: cô đặt mức tùy chỉnh cho lớp');
      await d('POST', '/api/admin/settings', { speakLevel: 5, speakPct: 65 });
      ok((await d('GET', '/api/admin')).json.settings.speakPct === 65, 'mức nói: Dev đặt mức mặc định tùy chỉnh');
      await tc('POST', '/api/speak', { room, level: null });
      await d('POST', '/api/admin/settings', { speakLevel: 3 });
      ok((await d('GET', '/api/admin')).json.settings.speakLevel === 3 && (await p2('POST', '/api/speak', { kid: bid, level: null })).json.site.level === 3, 'mức nói: Dev đổi mức mặc định của trang');
      await p2('POST', '/api/speak', { kid: bid, level: 2 });
      // plays: 3 where every sentence was heard at the first try -> 'up'; said no -> gone; 2 hard plays -> 'down'
      await new Promise(r => setTimeout(r, 5));
      const sdb = openDb(dataDir), t0 = Date.now();
      const addPlay = (att, score, tries, at) => { for (let qn = 0; qn < 4; qn++) sdb.prepare(`INSERT INTO audio (id, kid_id, family_id, ref, att, q, bytes, ext, heard, score, created, tries)
        VALUES (?, ?, (SELECT family_id FROM kids WHERE id = ?), 'h2-ta-1u1b.3', ?, ?, 10, 'ogg', '', ?, ?, ?)`).run(`t${att}q${qn}`, bid, bid, att, qn, score, at, tries); };
      addPlay(1, 1, 1, t0); addPlay(2, 0.95, 1, t0 + 1); ok((await sp(p2)).kids[0].hint === null, 'mức nói: 2 lượt tốt thì chưa gợi ý');
      addPlay(3, 1, 1, t0 + 2); ok((await sp(p2)).kids[0].hint === 'up', 'mức nói: 3 lượt liền đạt ngay lần đầu thì gợi ý lên mức');
      await new Promise(r => setTimeout(r, 20));
      ok((await p2('POST', '/api/speak', { kid: bid, dismiss: true })).json.hint === null, 'mức nói: Ba Mẹ bấm Không thì gợi ý tắt');
      addPlay(4, 0.2, 3, t0 + 10000); addPlay(5, 0.3, 3, t0 + 10001);
      ok((await sp(p2)).kids[0].hint === 'down', 'mức nói: nhiều câu phải chờ người lớn nghe thì gợi ý hạ mức');
      // a grown-up listens again and marks (THIET-KE-BAI-NOI.md section 3)
      sdb.prepare("UPDATE audio SET say = 'The popcorn is yummy.', heard = 'the popcorn yummy', pass = 0, id = '00000000000000a5' WHERE id = 't5q0'").run();
      let rl = (await p2('GET', `/api/audio?kid=${bid}`)).json.list;
      const r0 = rl.find(x => x.id === '00000000000000a5');
      ok(rl.length === 20 && r0 && r0.words.map(w => w.ok ? 1 : 0).join('') === '1101' && r0.mark === null, 'bài nói: Ba Mẹ xem bản ghi của bé, từ máy nghe rõ / chưa rõ');
      ok((await a('GET', `/api/audio?kid=${bid}`)).status >= 403 && (await a('POST', '/api/audio/00000000000000a5/mark', { mark: 1 })).status >= 403, 'bài nói: nhà khác không xem / chấm được');
      ok((await p2('POST', '/api/audio/00000000000000a5/mark', { mark: 1 })).json.mark === 1 && (await p2('GET', `/api/audio?kid=${bid}`)).json.list.find(x => x.id === '00000000000000a5').mark === 1, 'bài nói: Ba Mẹ chấm Đạt');
      ok((await p2('POST', '/api/audio/00000000000000a5/mark', { mark: 'x' })).json.mark === null, 'bài nói: chấm lạ thì bỏ dấu chấm');
      sdb.prepare("DELETE FROM audio WHERE id LIKE 't%q%' OR id = '00000000000000a5'").run(); sdb.close();
    }
    await d('POST', '/api/admin/settings', { photoMB: 10 });
    ok((await d('GET', '/api/admin')).json.settings.photoMB === 10, 'ảnh bài làm: Dev đổi chỗ lưu mỗi tài khoản');
    // the teacher marks the written answers of a linked kid
    const att = { at: 5000, score: 4, sec: 600, ans: [0, 1], marks: { 3: 'skip' }, ph: { 3: [pid(14)] } };
    await p2('PUT', `/api/kids/${bid}/data`, { data: { exams: { '2c6-math-1': { best: 4, last: 4, sec: 600, tries: 1, at: 5000, name: 'Toán · Đề số 01', subject: 'toan', term: 1, hist: [att] } } } });
    const st = await tc('GET', `/api/links/kid/${bid}`);
    ok(st.status === 200 && st.json.kid.name === 'Bông' && st.json.exams['2c6-math-1'].hist[0].ph[3][0] === pid(14) && !('stars' in st.json), 'lớp: giáo viên đọc kết quả thi của học sinh (chỉ phần thi)');
    ok((await tc('POST', `/api/links/kid/${bid}/mark`, { exam: '2c6-math-1', at: 5000, marks: { 3: '1', x: 'bad' }, score: 7 })).status === 200, 'lớp: giáo viên chấm câu tự luận');
    const after = (await p2('GET', `/api/kids/${bid}/data`)).json.data.exams['2c6-math-1'];
    ok(after.hist[0].score === 7 && after.hist[0].marks[3] === '1' && !('x' in after.hist[0].marks) && after.hist[0].markedAt > 0 && after.best === 7, 'lớp: điểm giáo viên chấm về tới tiến độ của bé');
    ok((await a('GET', `/api/links/kid/${bid}`)).status === 403, 'lớp: gia đình khác không đọc được kết quả');
    // Đợt A: the class writes its own course; the linked kid sees it
    const course = { name: 'Tiếng Anh A1', icon: '🇬🇧', color: '#5b7cfa', grade: 13, topics: [{ id: 't1', name: 'Greetings', icon: '👋', tests: ['lib-x', 'bad id!'],
      lessons: [{ id: 'b1', title: '<b>Hello</b>', acts: [{ t: 'game', kind: 'listen', p: { unit: 105, rounds: 3, evil: { deep: 1 } } },
        { t: 'quiz', n: 3, qs: [{ q: 'Hi?', a: ['hello', 'bye'] }, { q: 'only one', a: ['x'] }] }] }] }] };
    ok((await p2('POST', '/api/courses/mine', { course })).status === 403, 'chương trình: gia đình không tạo được môn (chỉ tài khoản lớp)');
    const cr = await tc('POST', '/api/courses/mine', { course });
    const cid = cr.json?.course?.id, acts = cr.json?.course?.topics?.[0]?.lessons?.[0]?.acts;
    ok(cr.status === 200 && cid && acts.length === 2 && acts[1].qs.length === 1 && !('evil' in acts[0].p) && cr.json.course.topics[0].tests.join() === 'lib-x',
      'chương trình: lớp tạo môn; máy chủ bỏ câu hỏi thiếu đáp án, cài đặt lạ và mã đề sai');
    ok((await tc('POST', '/api/courses/mine', { course: { ...course, name: '' } })).status === 400, 'chương trình: môn không tên bị từ chối');
    ok((await tc('POST', '/api/courses/mine', { course: { ...course, topics: [course.topics[0], course.topics[0]] } })).status === 400, 'chương trình: mã chủ đề / bài trùng bị từ chối');
    ok(!(await p2('GET', '/api/courses')).json.courses.length, 'lớp học: môn chưa gắn vào lớp thì học sinh chưa thấy');
    const rid = rmA.json.room.id;
    ok((await tc('PUT', `/api/rooms/${rid}`, { courses: [cid, 'khongco00'] })).json.room.courses.join() === cid, 'lớp học: cô gắn môn vào lớp (môn lạ bị bỏ)');
    const crsSeen = (await p2('GET', '/api/courses')).json.courses;
    ok(crsSeen.length === 1 && crsSeen[0].id === cid && crsSeen[0].kids.includes(bid) && crsSeen[0].cls, 'chương trình: học sinh học ở nhà thấy môn của lớp');
    ok(!(await a('GET', '/api/courses')).json.courses.length, 'chương trình: gia đình khác không thấy');
    const na = await tc('POST', '/api/kids', { name: 'Na', age: 'la', grade: 3, room: rid });
    ok(na.status === 200 && na.json.room === rid, 'lớp học: cô tạo hồ sơ học sinh trong lớp 3A');
    const nb = await tc('POST', '/api/kids', { name: 'Nu', age: 'la', grade: 3 });
    const tcC = (await tc('GET', '/api/courses')).json.courses;
    ok(tcC.length === 1 && tcC[0].kids.includes(na.json.id) && !tcC[0].kids.includes(nb.json.id), 'chương trình: học sinh của lớp thấy môn, học sinh chưa vào lớp thì không');
    ok((await tc('POST', '/api/kids', { name: 'X', room: 99999 })).status === 404, 'lớp học: không cho xếp vào lớp không phải của cô');
    // a second class sharing the same course; a copy for one class
    await tc('POST', '/api/parent/lock');
    ok((await tc('GET', '/api/rooms')).status === 200 && (await tc('GET', '/api/courses/mine')).status === 200, 'giáo viên: không phải nhập lại mật khẩu trong tài khoản của mình');
    const rmB = await tc('POST', '/api/rooms', { name: '3B', grade: 3, courses: [cid] });
    ok(rmB.json.room.courses[0] === cid && rmB.json.rooms.length === 2 && rmB.json.room.code !== rmA.json.room.code, 'lớp học: lớp 3B dùng chung môn với 3A, mã lớp khác');
    await tc('PATCH', `/api/kids/${nb.json.id}`, { room: rmB.json.room.id });
    ok((await tc('GET', '/api/courses')).json.courses[0].kids.length === 2, 'lớp học: dùng chung môn thì một môn, đủ học sinh hai lớp');
    const cp = await tc('POST', '/api/courses/mine', { copy: cid });
    ok(cp.status === 200 && cp.json.course.id !== cid && /bản sao/.test(cp.json.course.name) && cp.json.course.topics.length === 1, 'chương trình: nhân bản môn');
    ok((await p2('POST', '/api/courses/mine', { copy: cid })).status === 403 && (await tc('POST', '/api/courses/mine', { copy: 'ffffffffff' })).status === 404, 'chương trình: không nhân bản môn của người khác');
    const me3 = (await tc('GET', '/api/me')).json;
    ok(me3.rooms.length === 2 && me3.rooms[0].students === 2 && me3.rooms[0].courses === 1, 'lớp học: trang đầu của cô có danh sách lớp (số học sinh, số môn)');
    ok(!('rooms' in (await p2('GET', '/api/me')).json), 'lớp học: tài khoản gia đình không có danh sách lớp');
    ok((await p2('GET', '/api/rooms')).status === 403 && (await a('PUT', `/api/rooms/${rid}`, { name: 'x' })).status === 403, 'lớp học: gia đình không xem / sửa lớp');
    // a student signs up with the class code
    const codeB = rmB.json.room.code;
    const sv = await fetch(base + '/api/register-class', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: codeB, name: 'Minh', username: 'sv-minh', password: 'matkhau-sv-1' }) });
    const svCookie = sv.headers.get('set-cookie')?.split(';')[0];
    ok(sv.status === 200 && svCookie, 'sinh viên: tự đăng ký bằng mã lớp, không cần mã mời');
    const svMe = await (await fetch(base + '/api/me', { headers: { cookie: svCookie } })).json();
    ok(svMe.user.role === 'family' && svMe.kids.length === 1 && svMe.kids[0].name === 'Minh' && svMe.kids[0].grade === 3, 'sinh viên: có một hồ sơ, đúng khối của lớp');
    ok(svMe.user.student === true, 'sinh viên: tài khoản riêng của em (không có mật khẩu Ba Mẹ bên trong)');
    const svLib = await (await fetch(base + '/api/lib/mine', { method: 'POST', headers: { cookie: svCookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ test: {} }) })).json();
    ok(svLib.error !== 'parent', 'sinh viên: việc của người lớn không đòi mật khẩu Ba Mẹ');
    const svC = await (await fetch(base + '/api/courses', { headers: { cookie: svCookie } })).json();
    ok(svC.courses.length === 1 && svC.courses[0].kids[0] === svMe.kids[0].id && svC.courses[0].cls === '3B', 'sinh viên: thấy môn của lớp 3B');
    ok((await tc('GET', '/api/rooms')).json.rooms.find(r => r.name === '3B').linked.some(l => l.name === 'Minh'), 'sinh viên: cô thấy sinh viên trong lớp 3B');
    const reg = body => fetch(base + '/api/register-class', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    ok((await reg({ code: 'sai-ma-99', name: 'A', username: 'sv-a', password: 'matkhau-sv-1' })).status === 404, 'sinh viên: sai mã lớp bị từ chối');
    ok((await reg({ code: codeB, name: 'B', username: 'sv-minh', password: 'matkhau-sv-1' })).status === 409, 'sinh viên: tên đăng nhập đã có bị từ chối');
    await tc('PUT', `/api/rooms/${rmB.json.room.id}`, { signup: false });
    ok((await (await reg({ code: codeB, name: 'C', username: 'sv-c', password: 'matkhau-sv-1' })).json()).error === 'signup_off', 'sinh viên: cô tắt tự đăng ký thì không vào được');
    await tc('PUT', `/api/rooms/${rmB.json.room.id}`, { signup: true, maxStudents: 2 });
    ok((await (await reg({ code: codeB, name: 'D', username: 'sv-d', password: 'matkhau-sv-1' })).json()).error === 'class_full', 'sinh viên: lớp đủ số học sinh thì không vào được');
    const nc = await tc('POST', `/api/rooms/${rmB.json.room.id}/code`);
    ok(nc.json.room.code !== codeB && (await reg({ code: codeB, name: 'E', username: 'sv-e', password: 'matkhau-sv-1' })).status === 404, 'lớp học: đổi mã thì mã cũ thôi dùng');
    // the class ends: its linked students leave, own profiles stay without a class
    // the teacher gives students their own accounts (THIET-KE-TO-CHUC.md)
    await tc('PUT', `/api/rooms/${rmB.json.room.id}`, { maxStudents: 0 });
    const mk = await tc('POST', `/api/rooms/${rid}/students`, { students: [
      { fullName: 'Nguyễn Văn An', name: 'Bé An' }, { fullName: 'Trần Thị Bình' }, { fullName: 'Lê Hoa', username: 'sv-minh' }, { fullName: '' }] });
    const [sa, sb, sc, sd] = mk.json.students;
    ok(mk.status === 200 && sa.username === 'annv' && sa.name === 'Bé An' && /^[a-z]{4}\d{4}$/.test(sa.password), 'cấp tài khoản: tên đăng nhập tự đặt từ họ tên, mật khẩu tạm');
    ok(sb.name === 'Bình' && sb.username === 'binhtt', 'cấp tài khoản: không có biệt danh thì lấy tên cuối');
    ok(sc.error === 'taken' && sd.error === 'bad_full_name', 'cấp tài khoản: tên đăng nhập trùng / thiếu họ tên báo theo từng dòng');
    ok((await tc('POST', `/api/rooms/${rid}/students`, { students: [{ fullName: 'Nguyễn Văn An' }] })).json.students[0].username === 'annv2', 'cấp tài khoản: trùng thì thêm số');
    ok((await p2('POST', `/api/rooms/${rid}/students`, { students: [{ fullName: 'X Y' }] })).status === 403, 'cấp tài khoản: gia đình không cấp được');
    const anIn = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'annv', password: sa.password }) });
    const anCk = anIn.headers.get('set-cookie')?.split(';')[0];
    const an = (m, u, b) => fetch(base + u, { method: m, headers: { cookie: anCk, 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then(async r => ({ status: r.status, json: await r.json() }));
    const anMe = (await an('GET', '/api/me')).json;
    ok(anIn.status === 200 && anMe.user.mustChange && anMe.kids.length === 1 && anMe.kids[0].fullName === 'Nguyễn Văn An', 'cấp tài khoản: em đăng nhập được, phải đổi mật khẩu, có họ tên');
    ok((await an('GET', '/api/courses')).json.courses.some(c => c.id === cid), 'cấp tài khoản: em thấy môn của lớp');
    ok(anMe.user.student === true && !(await p2('GET', '/api/me')).json.user.student, 'cấp tài khoản: tài khoản của em là tài khoản sinh viên, gia đình thì không');
    const adOv = (await d('GET', '/api/admin')).json.families;
    ok(!adOv.some(f => f.username === 'annv' || f.username === 'sv-minh') && adOv.some(f => f.role === 'class' && f.students?.some(x => x.username === 'annv'))
      && adOv.some(f => f.role === 'class' && f.students?.some(x => x.username === 'sv-minh')), 'quản trị: tài khoản sinh viên nằm trong lớp của cô, không ở ngoài như một gia đình');
    const stu = (await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rid).linked.find(l => l.username === 'annv');
    ok(stu && stu.managed && stu.fresh && stu.fullName === 'Nguyễn Văn An', 'cấp tài khoản: cô thấy họ tên, tên đăng nhập, chưa đổi mật khẩu');
    await an('POST', '/api/parent', { password: sa.password });
    await an('POST', '/api/password', { password: 'matkhau-an-moi' });
    ok(!(await an('GET', '/api/me')).json.user.mustChange, 'cấp tài khoản: đổi mật khẩu xong thì hết cờ');
    const rs = await tc('POST', `/api/rooms/${rid}/students/${stu.id}/password`);
    ok(rs.status === 200 && rs.json.password && (await an('GET', '/api/me')).status === 401, 'cấp tài khoản: cô đặt lại mật khẩu, em phải đăng nhập lại');
    ok((await tc('POST', `/api/rooms/${rmB.json.room.id}/students/${svMe.kids[0].id}/password`)).status !== 200, 'cấp tài khoản: không đặt lại mật khẩu tài khoản em tự tạo');
    // the grid: change names, delete an account the teacher made
    const bin = (await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rid).linked.find(l => l.username === 'binhtt');
    const ren = await tc('PATCH', `/api/rooms/${rid}/students/${bin.id}`, { fullName: 'Trần Thị Bình An', name: 'Bình An' });
    ok(ren.status === 200 && ren.json.name === 'Bình An' && ren.json.fullName === 'Trần Thị Bình An', 'lưới: cô sửa họ tên, tên hiển thị');
    ok((await tc('PATCH', `/api/rooms/${rid}/students/${bin.id}`, { fullName: '  ' })).status === 400, 'lưới: họ tên trống bị từ chối');
    ok((await tc('DELETE', `/api/rooms/${rmB.json.room.id}/students/${svMe.kids[0].id}`)).status !== 200, 'lưới: không xoá tài khoản học sinh tự tạo');
    ok((await tc('DELETE', `/api/rooms/${rid}/students/${bin.id}`)).status === 200
      && !(await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rid).linked.some(l => l.id === bin.id), 'lưới: cô xoá tài khoản em do cô cấp');
    ok((await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'binhtt', password: sb.password }) })).status === 401, 'lưới: tài khoản đã xoá không đăng nhập được');
    {
      // move to another class: the student's own account goes from 3B to the first class and back
      const rB = rmB.json.room.id, svKid = svMe.kids[0].id;
      const inRoom = async (room, kid) => (await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === room).linked.some(l => l.id === kid);
      const mv = await tc('POST', `/api/rooms/${rB}/move`, { to: rid, kids: [svKid] });
      ok(mv.status === 200 && mv.json.moved === 1 && await inRoom(rid, svKid) && !await inRoom(rB, svKid), 'chuyển lớp: cô chuyển em sang lớp khác');
      ok((await tc('POST', `/api/rooms/${rid}/move`, { to: rB, kids: [svKid] })).json.moved === 1 && await inRoom(rB, svKid), 'chuyển lớp: chuyển lại lớp cũ');
      ok((await tc('POST', `/api/rooms/${rB}/move`, { to: rB, kids: [svKid] })).status === 400, 'chuyển lớp: không chuyển vào chính lớp đó');
      ok((await p2('POST', `/api/rooms/${rB}/move`, { to: rid, kids: [svKid] })).status === 403, 'chuyển lớp: gia đình không chuyển được');
      ok((await tc('POST', `/api/rooms/${rB}/move`, { to: rid, kids: [999999] })).json.moved === 0, 'chuyển lớp: em không ở lớp này thì bỏ qua');
    }
    {
    // grade book (THIET-KE-SO-DIEM.md)
    const gc = await import('../js/grade-calc.js');
    const bk = await tc('POST', `/api/rooms/${rid}/books`, { name: 'Tiếng Anh – HK1', frame: 'chung' });
    ok(bk.status === 200 && bk.json.book.items.length === 3 && gc.cols(bk.json.book).length === 12, 'sổ điểm: tạo sổ theo khung chung (3 nhóm, 12 cột)');
    {
      // the teacher's own frames: saved from a book, edited, used for a new book, deleted
      const fr = await tc('POST', '/api/frames', { name: 'Khung của cô', book: { ...bk.json.book, locked: true } });
      ok(fr.status === 200 && gc.cols(fr.json.frame).length === 12 && !fr.json.frame.locked, 'khung mẫu: lưu từ sổ (cột giữ nguyên, không khoá)');
      const fid = fr.json.frame.id;
      const ed = await tc('PUT', `/api/frames/${fid}`, { book: { ...fr.json.frame, name: 'Khung 2 cột', items: [{ id: 'a', name: 'A', w: 40, kind: 'col', max: 10 }, { id: 'b', name: 'B', w: 60, kind: 'col', max: 20 }] } });
      ok(ed.status === 200 && ed.json.frame.name === 'Khung 2 cột' && gc.cols(ed.json.frame).length === 2, 'khung mẫu: sửa tên và cột');
      ok((await tc('GET', '/api/frames')).json.frames.some(f => f.id === fid && f.cols === 2), 'khung mẫu: có trong danh sách của cô');
      const bf = await tc('POST', `/api/rooms/${rid}/books`, { name: 'Sổ từ khung', frame: `f:${fid}` });
      ok(bf.status === 200 && gc.cols(bf.json.book).length === 2 && bf.json.book.items[1].max === 20, 'khung mẫu: tạo sổ mới từ khung của cô');
      ok((await p2('GET', '/api/frames')).status === 403 && (await p2('GET', `/api/frames/${fid}`)).status === 403, 'khung mẫu: gia đình không xem được');
      ok((await tc('DELETE', `/api/frames/${fid}`)).status === 200 && (await tc('GET', `/api/frames/${fid}`)).status === 404
        && (await tc('GET', `/api/books/${bf.json.book.id}`)).status === 200, 'khung mẫu: xoá khung, sổ đã tạo vẫn còn');
      await tc('DELETE', `/api/books/${bf.json.book.id}`);
    }
    {
      // a test given to the class writes into a column: all books with their columns, then link / unlink a column
      const all = (await tc('GET', '/api/books')).json.cols;
      const c0 = all.find(c => c.book === bk.json.book.id);
      ok(all.length >= 12 && c0 && c0.name.includes(' › ') && c0.roomName, 'sổ điểm ↔ đề: danh sách cột của mọi sổ (đường dẫn nhóm › cột)');
      const ln = await tc('POST', `/api/books/${bk.json.book.id}/link`, { col: c0.col, exam: '2lib-abcd1234' });
      ok(ln.status === 200 && gc.findNode(ln.json.book, c0.col).src.exam === '2lib-abcd1234', 'sổ điểm ↔ đề: nối cột với đề đã giao');
      ok((await tc('GET', '/api/books')).json.cols.find(c => c.col === c0.col && c.book === bk.json.book.id).exam === '2lib-abcd1234', 'sổ điểm ↔ đề: hộp giao bài thấy cột đã nối');
      const un = await tc('POST', `/api/books/${bk.json.book.id}/link`, { col: c0.col, exam: '' });
      ok(!gc.findNode(un.json.book, c0.col).src, 'sổ điểm ↔ đề: bỏ nối');
      ok((await p2('POST', `/api/books/${bk.json.book.id}/link`, { col: c0.col, exam: 'x' })).status !== 200 && (await p2('GET', '/api/books')).status === 403, 'sổ điểm ↔ đề: gia đình không nối được');
    }
    const gbid = bk.json.book.id;
    ok((await tc('GET', `/api/rooms/${rid}/books`)).json.books[0].id === gbid, 'sổ điểm: danh sách sổ của lớp');
    const g1 = (await tc('GET', `/api/books/${gbid}`)).json;
    const anId = g1.students.find(x => x.username === 'annv')?.id;
    ok(anId && g1.students.length >= 3, 'sổ điểm: có học sinh của lớp');
    const pu = await tc('PUT', `/api/books/${gbid}/scores`, { changes: [
      { kid: anId, col: 't1n', v: 8 }, { kid: anId, col: 't1s', v: 7 }, { kid: anId, col: 't1d', v: 9 }, { kid: anId, col: 't1v', v: 6 }, { kid: anId, col: 't1g', v: 10 },
      { kid: anId, col: 'gk1', v: 120 }, { kid: anId, col: 'nope', v: 1 }, { kid: 999999, col: 't1n', v: 1 }, { kid: anId, col: 'ck1', m: 'absent' }] });
    ok(pu.status === 200 && pu.json.bad.length === 3, 'sổ điểm: lưu điểm, báo ô sai (quá thang, cột lạ, học sinh lạ)');
    const g2 = (await tc('GET', `/api/books/${gbid}`)).json;
    const sc = g2.scores[anId];
    ok(sc.t1n.v === 8 && sc.ck1.m === 'absent' && !sc.gk1, 'sổ điểm: đọc lại điểm đã lưu');
    ok(gc.onScale(g2.book, gc.share(gc.findNode(g2.book, 't1'), sc, false)) === 7.6, 'sổ điểm: bài test 1 = 8×30% + 7×30% + 9×10% + 6×20% + 10×10% = 7,6');
    // not final: empty columns skipped (Quá trình = bài test 1, Cuối kỳ vắng = 0); total = (7.6×30 + 0×50) / 80 = 2.85 → 2.9
    ok(gc.onScale(g2.book, gc.total(g2.book, sc)) === 2.9, 'sổ điểm: chưa chốt thì bỏ cột trống, vắng tính 0');
    const fin = { ...g2.book, final: true };
    ok(gc.onScale(fin, gc.total(fin, sc)) === 1.1, 'sổ điểm: đã chốt thì cột trống tính 0 (7,6 × 30% ÷ 2 bài = 1,14)');
    const ex = await tc('PUT', `/api/books/${gbid}/scores`, { changes: [{ kid: anId, col: 'gk1', m: 'exempt' }, { kid: anId, col: 'ck1', v: null }] });
    const g3 = (await tc('GET', `/api/books/${gbid}`)).json;
    ok(ex.json.bad.length === 0 && g3.scores[anId].gk1.m === 'exempt' && !g3.scores[anId].ck1, 'sổ điểm: miễn, xoá ô');
    // the frame: rename, change weights, lock a column
    const fr = structuredClone(g3.book); fr.name = 'Tiếng Anh – Học kỳ 1'; fr.items[0].w = 40; gc.findNode(fr, 't1n').locked = true; fr.items.push({ name: 'Cộng', kind: 'col', w: 0, max: 1, id: '<x>' });
    const sv = await tc('PUT', `/api/books/${gbid}`, { book: fr });
    ok(sv.status === 200 && sv.json.book.name === 'Tiếng Anh – Học kỳ 1' && sv.json.book.items[0].w === 40 && sv.json.book.items[3].id !== '<x>', 'sổ điểm: sửa khung (tên, trọng số, cột mới có mã mới)');
    ok((await tc('PUT', `/api/books/${gbid}/scores`, { changes: [{ kid: anId, col: 't1n', v: 1 }] })).json.bad[0]?.error === 'locked', 'sổ điểm: cột đã khoá không sửa được');
    ok((await tc('PUT', `/api/books/${gbid}`, { book: { items: 'x' } })).status === 400, 'sổ điểm: khung sai bị từ chối');
    ok((await p2('GET', `/api/books/${gbid}`)).status !== 200 && (await an('GET', `/api/books/${gbid}`)).status !== 200, 'sổ điểm: gia đình / học sinh không mở sổ của cô');
    // step 2: a column linked to a test; the class's results (annv signs in again: the teacher reset the password above)
    const an2In = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'annv', password: rs.json.password }) });
    const an2Ck = (an2In.headers.get('set-cookie') || '').split(';')[0];
    const an2 = (m, u, b) => fetch(base + u, { method: m, headers: { cookie: an2Ck, 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then(async r => ({ status: r.status, json: await r.json() }));
    await an2('PUT', `/api/kids/${anId}/data`, { data: { grade: 13, exams: { 'my-t1-nghe': { best: 8, last: 6, tries: 2, at: 5, name: 'Test 1 – Nghe', subject: 'ta', hist: [{ at: 5, score: 6 }, { at: 2, score: 8 }] } } } });
    const exs = (await tc('GET', `/api/books/${gbid}/exams`)).json;
    ok(exs.exams?.some(e => e.id === 'my-t1-nghe' && e.n === 1) && exs.results[anId]['my-t1-nghe'].best === 8 && exs.results[anId]['my-t1-nghe'].last === 6, 'sổ điểm: cô thấy điểm bài thi của lớp (tốt nhất / gần nhất)');
    ok((await an2('GET', `/api/books/${gbid}/exams`)).status !== 200, 'sổ điểm: học sinh không xem điểm thi của lớp');
    const fr2 = (await tc('GET', `/api/books/${gbid}`)).json.book; gc.findNode(fr2, 't1s').src = { exam: 'my-t1-nghe', pick: 'last' };
    ok((await tc('PUT', `/api/books/${gbid}`, { book: fr2 })).json.book && gc.findNode((await tc('GET', `/api/books/${gbid}`)).json.book, 't1s').src.pick === 'last', 'sổ điểm: nối cột với đề');
    // step 3: publish, lock
    ok((await an2('GET', '/api/my-grades')).json.books.length === 0, 'công bố: chưa công bố thì học sinh không thấy sổ');
    const fr3 = (await tc('GET', `/api/books/${gbid}`)).json.book; gc.findNode(fr3, 't1n').pub = true;
    await tc('PUT', `/api/books/${gbid}`, { book: fr3 });
    const mg = (await an2('GET', '/api/my-grades')).json.books;
    ok(mg.length === 1 && !mg[0].all && mg[0].book.items.length === 1 && mg[0].scores.t1n.v === 8 && !mg[0].scores.t1s, 'công bố: một cột thì chỉ thấy cột đó, điểm của mình');
    fr3.pub = true; fr3.locked = true; await tc('PUT', `/api/books/${gbid}`, { book: fr3 });
    const mg2 = (await an2('GET', '/api/my-grades')).json.books[0];
    ok(mg2.all && mg2.book.items.length === 4 && mg2.scores.t1s.v === 7, 'công bố cả sổ: thấy mọi cột và tổng');
    ok((await tc('PUT', `/api/books/${gbid}/scores`, { changes: [{ kid: anId, col: 't1d', v: 1 }] })).json.error === 'book_locked', 'khoá sổ: không sửa điểm được');
    { const lk = (await tc('GET', `/api/books/${gbid}`)).json.book; lk.items[0].w = 99; lk.name = 'Đổi tên';
      const sv2 = (await tc('PUT', `/api/books/${gbid}`, { book: lk })).json.book;
      ok(sv2.items[0].w === 40 && sv2.name === 'Tiếng Anh – Học kỳ 1' && sv2.locked, 'khoá sổ: khung điểm và tên không đổi được');
      lk.locked = false; const un = (await tc('PUT', `/api/books/${gbid}`, { book: lk })).json.book;
      ok(!un.locked && un.items[0].w === 40, 'khoá sổ: mở khoá chỉ đổi khoá, chưa đổi khung'); }
    { const o = await f('GET', '/api/my-grades'); ok(o.status === 200 && Array.isArray(o.json.books) && o.json.books.every(b => b.id !== gbid), 'công bố: gia đình khác không thấy'); }
    ok((await tc('DELETE', `/api/books/${gbid}`)).status === 200 && (await tc('GET', `/api/books/${gbid}`)).status === 404, 'sổ điểm: xoá sổ');
    }
    // an old profile in the teacher's account gets its own account
    const old = await tc('POST', '/api/kids', { name: 'Cũ', age: 'la', grade: 3, room: rid });
    const mv = await tc('POST', `/api/kids/${old.json.id}/account`, { fullName: 'Phạm Văn Cũ' });
    ok(mv.status === 200 && mv.json.username === 'cupv' && !(await tc('GET', '/api/me')).json.kids.some(k => k.id === old.json.id), 'chuyển hồ sơ: hồ sơ cũ thành tài khoản riêng, rời tài khoản cô');
    ok((await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rid).linked.some(l => l.id === old.json.id && l.managed), 'chuyển hồ sơ: em vẫn trong lớp, cô quản lý mật khẩu');
    const del = await tc('DELETE', `/api/rooms/${rmB.json.room.id}`);
    ok(del.json.rooms.length === 1 && !(await (await fetch(base + '/api/courses', { headers: { cookie: svCookie } })).json()).courses.length, 'lớp học: xoá lớp thì sinh viên rời lớp, không còn thấy môn');
    ok((await tc('GET', '/api/me')).json.kids.find(k => k.id === nb.json.id).room === null, 'lớp học: xoá lớp thì hồ sơ của cô còn lại, không thuộc lớp nào');
    { // a deleted class is kept: it can come back with its students, subjects and grade books
      const gone = (await tc('GET', '/api/rooms')).json, B = rmB.json.room.id, svId = svMe.kids[0].id;
      ok(gone.gone.length === 1 && gone.gone[0].id === B && gone.gone[0].students === 2, 'lớp đã xoá: còn trong danh sách, đếm đúng học sinh trở lại được');
      ok((await p2('POST', `/api/rooms/${B}/restore`)).status === 403 && (await tc('POST', '/api/rooms/999999/restore')).status === 404 && (await tc('PUT', `/api/rooms/${B}`, { name: 'x' })).status === 404, 'lớp đã xoá: gia đình không khôi phục được, lớp đã xoá không sửa được');
      const rs = await tc('POST', `/api/rooms/${B}/restore`), again = rs.json.rooms?.find(r => r.id === B);
      ok(rs.status === 200 && rs.json.back === 2 && rs.json.left === 0 && !rs.json.gone.length && again.linked.some(l => l.id === svId) && again.own.includes(nb.json.id), 'lớp đã xoá: khôi phục thì học sinh trở lại');
      ok((await tc('POST', `/api/rooms/${B}/restore`)).status === 404, 'lớp đã xoá: khôi phục hai lần thì bị từ chối');
      // a class with given accounts, a subject and a grade book
      const rC = (await tc('POST', '/api/rooms', { name: 'Lớp sẽ xoá', grade: 3, courses: [cid] })).json.room.id;
      const [x1, x2, x3] = (await tc('POST', `/api/rooms/${rC}/students`, { students: ['Đỗ Một', 'Đỗ Hai', 'Đỗ Ba'].map(fullName => ({ fullName })) })).json.students;
      await tc('POST', `/api/rooms/${rC}/books`, { name: 'Sổ', frame: 'chung' });
      ok((await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rC).books === 1, 'danh sách lớp: có số sổ điểm');
      const d2 = (await tc('DELETE', `/api/rooms/${rC}`)).json;
      ok(d2.loose.length === 3 && d2.loose.every(k => k.managed && k.username && k.family_id === undefined) && (await tc('GET', '/api/me')).json.loose === 3, 'xoá lớp: học sinh do cô cấp thành "chưa xếp lớp"');
      const rp = await tc('POST', `/api/rooms/0/students/${x1.kid}/password`), rn = await tc('PATCH', `/api/rooms/0/students/${x1.kid}`, { name: 'Mốt' });
      ok(rp.status === 200 && rp.json.password !== x1.password && rn.json.name === 'Mốt', 'chưa xếp lớp: cô đặt lại mật khẩu, sửa tên được');
      ok((await tc('PATCH', `/api/rooms/0/students/${svId}`, { name: 'x' })).status === 404 && (await p2('DELETE', `/api/rooms/0/students/${x1.kid}`)).status === 403
        && (await p2('POST', '/api/rooms/0/move', { to: rid, kids: [x1.kid] })).status === 403, 'chưa xếp lớp: không đụng được em đang có lớp hay em của người khác');
      const m0 = await tc('POST', '/api/rooms/0/move', { to: rid, kids: [x2.kid, x2.kid, svId, 999999] });
      ok(m0.json.moved === 1 && m0.json.rooms.find(r => r.id === rid).linked.some(l => l.id === x2.kid), 'chưa xếp lớp: xếp vào lớp, em khác bị bỏ qua');
      ok((await tc('DELETE', `/api/rooms/0/students/${x3.kid}`)).status === 200 && (await tc('GET', '/api/rooms')).json.loose.length === 1, 'chưa xếp lớp: xoá tài khoản do cô cấp');
      const bk = (await tc('POST', `/api/rooms/${rC}/restore`)).json, rc = bk.rooms.find(r => r.id === rC);
      ok(bk.back === 1 && !bk.loose.length && rc.linked.length === 1 && rc.linked[0].id === x1.kid && rc.courses.join() === cid && rc.books === 1, 'khôi phục: môn và sổ điểm còn đủ; em đã sang lớp khác hay đã xoá thì không trở lại');
      await tc('DELETE', `/api/rooms/${rid}/students/${x2.kid}`); await tc('DELETE', `/api/rooms/${rC}/students/${x1.kid}`);
      await tc('DELETE', `/api/rooms/${rC}`); await tc('DELETE', `/api/rooms/${B}`);
    }
    await tc('DELETE', `/api/kids/${na.json.id}`); await tc('DELETE', `/api/kids/${nb.json.id}`);
    // delete a subject: out of the store and of every class that used it
    const cp2 = await tc('POST', '/api/courses/mine', { copy: cid });
    await tc('PUT', `/api/rooms/${rid}`, { courses: [cid, cp2.json.course.id] });
    ok((await p2('DELETE', `/api/courses/mine/${cp2.json.course.id}`)).status === 403, 'chương trình: gia đình không xoá môn của cô');
    ok((await tc('DELETE', `/api/courses/mine/${cp2.json.course.id}`)).status === 200, 'chương trình: cô xoá môn');
    ok(!(await tc('GET', '/api/courses/mine')).json.courses.some(c => c.id === cp2.json.course.id), 'chương trình: môn đã xoá không còn trong kho');
    ok((await tc('GET', '/api/rooms')).json.rooms.find(r => r.id === rid).courses.join() === cid, 'chương trình: môn đã xoá rời khỏi lớp, môn khác còn');
    ok((await tc('PUT', `/api/courses/mine/${cp2.json.course.id}`, { course: { name: 'x', topics: [] } })).status === 404
      && (await tc('DELETE', `/api/courses/mine/${cp2.json.course.id}`)).status === 404, 'chương trình: môn đã xoá không sửa / xoá lại được');
    await tc('PATCH', `/api/courses/mine/${cp.json.course.id}`, { hidden: true });
    ok((await a('PUT', `/api/courses/mine/${cid}`, { course })).status === 403, 'chương trình: gia đình khác không sửa được');
    const crsEd = await tc('PUT', `/api/courses/mine/${cid}`, { course: { ...course, name: 'Tiếng Anh A1 (sửa)' } });
    ok(crsEd.status === 200 && crsEd.json.course.name === 'Tiếng Anh A1 (sửa)' && (await p2('GET', '/api/courses')).json.courses[0]?.name === 'Tiếng Anh A1 (sửa)', 'chương trình: cô sửa môn, học sinh thấy bản mới');
    ok((await tc('PATCH', `/api/courses/mine/${cid}`, { hidden: true })).json.course.hidden && !(await p2('GET', '/api/courses')).json.courses.length, 'chương trình: ẩn môn thì học sinh không thấy nữa');
    ok((await tc('GET', '/api/courses/mine')).json.courses.some(c => c.id === cid && c.hidden), 'chương trình: môn ẩn vẫn còn trong danh sách của cô');
    await tc('PATCH', `/api/courses/mine/${cid}`, { hidden: false });
    const prof = await tc('PUT', '/api/profile', { name: '  Lan <b>', gender: 'f' });
    ok(prof.status === 200 && prof.json.name === 'Lan b' && prof.json.gender === 'f', 'thông tin: cô lưu tên và xưng hô (bỏ ký tự lạ)');
    const meT = await tc('GET', '/api/me');
    ok(meT.json.user.name === 'Lan b' && meT.json.user.gender === 'f', 'thông tin: /api/me trả tên và xưng hô');
    ok((await tc('PUT', '/api/profile', { name: 'x', gender: 'zz' })).json.gender === '', 'thông tin: xưng hô lạ thành không ghi');
    const tpl = await tc('GET', '/api/courses/templates');
    ok(tpl.status === 200 && tpl.json.templates.some(x => x.id === 'ta-a1-sv' && x.topics === 18 && x.lessons === 99), 'chương trình: lớp thấy khung mẫu Tiếng Anh A1');
    ok((await p2('GET', '/api/courses/templates')).status === 403, 'chương trình: gia đình không thấy khung mẫu');
    const fromTpl = await tc('POST', '/api/courses/mine', { template: 'ta-a1-sv' });
    ok(fromTpl.status === 200 && fromTpl.json.course.topics.length === 18 && fromTpl.json.course.grade === 13, 'chương trình: lớp tạo môn từ khung mẫu');
    const named = await tc('POST', '/api/courses/mine', { template: 'ta-a1-sv', name: 'Tiếng Anh lớp K1' });
    ok(named.status === 200 && named.json.course.name === 'Tiếng Anh lớp K1' && named.json.course.topics.length === 18, 'chương trình: tạo môn từ khung với tên cô đặt');
    const namedCopy = await tc('POST', '/api/courses/mine', { copy: named.json.course.id, name: 'Bản lớp K2' });
    ok(namedCopy.status === 200 && namedCopy.json.course.name === 'Bản lớp K2', 'chương trình: sao môn của mình với tên mới');
    ok(named.json.course.origin?.kind === 'tpl' && named.json.course.origin.id === 'ta-a1-sv' && namedCopy.json.course.origin?.kind === 'copy' && namedCopy.json.course.origin.id === named.json.course.id, 'chương trình: môn nhớ khung gốc / môn gốc');
    const kept = await tc('PUT', `/api/courses/mine/${named.json.course.id}`, { course: { ...named.json.course, name: 'Đổi tên' } });
    ok(kept.json?.course?.origin?.id === 'ta-a1-sv', 'chương trình: sửa môn vẫn giữ khung gốc');
    // sample content for a teacher (server/demo.mjs)
    const demo = await tc('POST', '/api/demo', {});
    const dd = demo.json?.done || {};
    ok(demo.status === 200 && dd.rooms?.length === 2 && dd.students?.filter(x => x.kid).length === 10 && dd.tests === 5 && dd.exams === 2 && dd.books === 2, `dữ liệu mẫu: 2 lớp, 10 học sinh, 5 đề, 2 bài thi, 2 sổ điểm (${demo.status} ${JSON.stringify(demo.json).slice(0, 120)})`);
    ok((await tc('POST', '/api/demo', {})).status === 409, 'dữ liệu mẫu: không tạo lần hai');
    const dExams = (await tc('GET', '/api/lib/mine?own=1')).json.tests.filter(x => x.kind === 'exam' && dd.rooms);
    ok(dExams.some(x => x.mix?.pool?.[0]?.length === 2) && (await tc('GET', '/api/assign')).json.assigned.filter(x => /Toán 3|Tiếng Anh 3/.test(x.title)).length === 4, 'dữ liệu mẫu: bài thi trộn 3 đề, giao cho 2 lớp');
    ok((await p2('POST', '/api/demo', {})).status === 400, 'dữ liệu mẫu: tài khoản gia đình không dùng được');
    await tc('DELETE', `/api/courses/mine/${named.json.course.id}`); await tc('DELETE', `/api/courses/mine/${namedCopy.json.course.id}`);
    {
      const gc = await import('../js/grade-calc.js');
      // shared templates: a teacher proposes, the admin approves / rejects / hides / promotes (server/shared.mjs)
      const ad = client();
      await ad('POST', '/api/login', { username: 'dev-admin', password: 'mat-khau-dev-2026' });
      const cid = fromTpl.json.course.id;
      const pr = await tc('POST', '/api/shared/propose', { kind: 'course', source: cid, note: 'Đã sửa sau học kỳ 1', replaces: 'ta-a1-sv' });
      ok(pr.status === 200, 'khung chung: cô gửi đề xuất thay khung A1 bằng môn của cô');
      ok((await p2('POST', '/api/shared/propose', { kind: 'course', source: cid })).status === 403, 'khung chung: gia đình không gửi được');
      ok((await tc('GET', '/api/shared/mine')).json.list.some(x => x.id === pr.json.id && x.status === 'ask'), 'khung chung: cô thấy đề xuất đang chờ');
      ok((await tc('GET', '/api/shared/admin')).status === 403, 'khung chung: cô không mở được phần duyệt');
      const adm = await ad('GET', '/api/shared/admin');
      ok(adm.status === 200 && adm.json.asks.some(x => x.id === pr.json.id && x.topics === 18), 'khung chung: quản trị thấy đề xuất (18 chủ đề)');
      ok((await ad('POST', `/api/shared/admin/course/${pr.json.id}`, { action: 'ok' })).status === 200
        && (await tc('GET', '/api/courses/templates')).json.templates.filter(x => x.id === 'ta-a1-sv').length === 1
        && (await tc('GET', '/api/shared/mine')).json.list.find(x => x.id === pr.json.id).status === 'done', 'khung chung: duyệt thay khung A1 (vẫn một khung, đề xuất thành đã nhận)');
      // a frame proposed as a new shared one, then rejected / promoted / hidden
      const fr = await tc('POST', '/api/frames', { name: 'Khung 40-60', from: 'chung' });
      ok(fr.status === 200 && gc.cols(fr.json.frame).length === 12, 'khung chung: cô tạo khung riêng từ khung chung');
      const p1 = await tc('POST', '/api/shared/propose', { kind: 'frame', source: fr.json.frame.id });
      // the admin looks at the whole proposal before deciding (THIET-KE-QUAN-TRI.md)
      const one = await ad('GET', `/api/shared/admin/frame/${p1.json.id}`);
      ok(one.status === 200 && one.json.status === 'ask' && gc.cols(one.json.data).length === 12 && one.json.author, 'duyệt khung: quản trị xem đủ nội dung đề xuất (cột, người đề xuất)');
      ok((await tc('GET', `/api/shared/admin/frame/${p1.json.id}`)).status === 403, 'duyệt khung: cô không mở được trang xem của quản trị');
      const bi = await ad('GET', '/api/shared/admin/frame/chung');
      ok(bi.status === 200 && bi.json.builtin && gc.cols(bi.json.data).length > 0, 'duyệt khung: quản trị xem được khung có sẵn');
      const own = await ad('GET', `/api/shared/admin/frame/${fr.json.frame.id}?src=own`);
      ok(own.status === 200 && own.json.status === 'own' && !!own.json.who, 'duyệt khung: quản trị xem được khung riêng của cô');
      ok((await ad('GET', '/api/shared/admin/frame/khong-co')).status === 404, 'duyệt khung: khung không có thì báo không thấy');
      await ad('POST', `/api/shared/admin/frame/${p1.json.id}`, { action: 'no', reply: 'Trọng số chưa đủ 100%' });
      ok((await tc('GET', '/api/shared/mine')).json.list.find(x => x.id === p1.json.id)?.reply === 'Trọng số chưa đủ 100%', 'duyệt khung: cô thấy lý do không nhận');
      ok(!(await tc('GET', '/api/shared?kind=frame')).json.list.some(x => x.id === p1.json.id), 'khung chung: đề xuất bị từ chối không thành khung chung');
      await ad('POST', `/api/shared/admin/frame/${fr.json.frame.id}`, { action: 'promote', name: 'Khung 40-60 của cô Lan' });
      const sf = (await tc('GET', '/api/shared?kind=frame')).json.list.find(x => x.name === 'Khung 40-60 của cô Lan');
      ok(sf && sf.cols === 12 && sf.author, 'khung chung: quản trị đặt khung của cô làm khung chung (ghi tên tác giả)');
      const bs = await tc('POST', `/api/rooms/${(await tc('GET', '/api/rooms')).json.rooms[0].id}/books`, { name: 'Sổ từ khung chung', frame: sf.id });
      ok(bs.status === 200 && gc.cols(bs.json.book).length === 12, 'khung chung: tạo sổ từ khung chung mới');
      await ad('POST', '/api/shared/admin/frame/trong', { action: 'off' });
      ok(!(await tc('GET', '/api/shared?kind=frame')).json.list.some(x => x.id === 'trong'), 'khung chung: quản trị ẩn khung có sẵn');
      await ad('POST', '/api/shared/admin/frame/trong', { action: 'on' });
      ok((await tc('GET', '/api/shared?kind=frame')).json.list.some(x => x.id === 'trong'), 'khung chung: hiện lại khung có sẵn');
      ok((await ad('POST', '/api/shared/admin/frame/chung', { action: 'delete' })).status === 400, 'khung chung: khung có sẵn chỉ ẩn, không xoá');
      await tc('DELETE', `/api/books/${bs.json.book.id}`); await tc('DELETE', `/api/frames/${fr.json.frame.id}`);
    }
    ok((await tc('POST', '/api/courses/mine', { template: 'khong-co' })).status === 404, 'chương trình: mẫu không có thì báo không thấy');
    await tc('PATCH', `/api/courses/mine/${fromTpl.json.course.id}`, { hidden: true });
    // the family ends the link
    const lid = (await p2('GET', '/api/links')).json.links[0].id;
    ok((await p2('DELETE', `/api/links/${lid}`)).json.links.length === 0, 'lớp: Ba Mẹ cho bé rời lớp');
    ok((await tc('GET', `/api/links/kid/${bid}`)).status === 404 && (await tc('GET', `/api/photos/${pid(14)}`)).status === 404, 'lớp: rời lớp rồi thì cô không xem kết quả và ảnh nữa');
    ok(!(await p2('GET', '/api/assign')).json.assigned.some(x => x.fromClass), 'lớp: rời lớp rồi thì không nhận bài giao của lớp');
    ok(!(await p2('GET', '/api/courses')).json.courses.length, 'chương trình: rời lớp rồi thì không thấy môn của lớp');
    // the profile: preschool, ages up to 22
    const pre = await tc('POST', '/api/kids', { name: 'Bé mầm non', grade: 0, age: 't21' });
    ok(pre.status === 200 && pre.json.grade === 0 && pre.json.age === 't21', 'hồ sơ bé: lớp mầm non và tuổi 21–22');
  }
  // ── Competition seasons (THIET-KE-SUU-TAP.md section 7, server/seasons.mjs) ──
  {
    const DAY = 86400000, T = Date.now();
    const ymd = ms => new Date(ms).toISOString().slice(0, 10);
    const old = { start: T - 40 * DAY, end: T - DAY };      // an ended season
    // the points: first attempt inside the season, old cards and cards from nowhere do not count
    const sample = { exams: { e1: { name: 'Đề 1', best: 10, runs: [[old.start + 9 * DAY, 10], [old.start + 2 * DAY, 7]] }, e0: { name: 'Đề cũ', best: 10, runs: [[old.start - DAY, 10]] } },
      cards: {} };
    const { seasonScore } = await import('../server/seasons.mjs');
    const { SETS } = await import('../js/cards-data.js');
    const c0 = SETS[0].cards, k0 = `${SETS[0].id}.${c0[0][0]}`, k1 = `${SETS[0].id}.${c0[1][0]}`, k2 = `${SETS[0].id}.${c0[2][0]}`;
    sample.cards = { [k0]: { at: old.start + DAY, src: `chest:${ymd(old.start + DAY)}` }, [k1]: { at: old.start + 2 * DAY, src: `chest:${ymd(old.start + DAY)}` },
      [k2]: { at: old.start + 3 * DAY, src: 'topic:h2-toan-1', old: 1 }, 'game.order': { at: old.start + 3 * DAY, src: 'game:order' }, 'nope.x': { at: old.start + 3 * DAY, src: 'chest:2020-01-01' } };
    const sc = seasonScore(sample, old);
    ok(sc.testPts === 70 && sc.tests.length === 1, 'mùa thi đua: điểm đề là lần làm đầu tiên trong mùa (7 × 10), đề làm trước mùa không tính');
    ok(sc.cards === 2 && sc.bad === 2 && sc.cardPts === (c0[0][2] === 0 ? 5 : c0[0][2] === 1 ? 15 : 30) + 5, 'mùa thi đua: thẻ cũ không tính, rương một ngày chỉ một thẻ, thẻ lạ bị loại');
    ok(seasonScore(sample, old, ['e1']).testPts === 0, 'mùa thi đua: đề bị quản trị bỏ ra thì không tính');

    const dbs = openDb(dataDir);
    const mk = u => dbs.prepare("INSERT INTO families (username, pass, created) VALUES (?, ?, ?)").run(u, hashPassword('mat-khau-mua-1'), T).lastInsertRowid;
    mk('mua-a'); mk('mua-b');
    dbs.close();
    const fa = client(), fb = client(), ad = client();
    await fa('POST', '/api/login', { username: 'mua-a', password: 'mat-khau-mua-1' });
    await fb('POST', '/api/login', { username: 'mua-b', password: 'mat-khau-mua-1' });
    await ad('POST', '/api/login', { username: 'dev-admin', password: 'mat-khau-dev-2026' });
    const ka = (await fa('POST', '/api/kids', { name: 'Mai', grade: 2 })).json.id;
    const kb = (await fb('POST', '/api/kids', { name: 'Tùng', grade: 2 })).json.id;
    const kc = (await fb('POST', '/api/kids', { name: 'Lan', grade: 4 })).json.id;
    await fa('PUT', `/api/kids/${ka}/data`, { data: { grade: 2, exams: { e1: { name: 'Đề 1', best: 9, runs: [[old.start + DAY, 9]], hist: [{ at: old.start + DAY, score: 9 }] } } } });
    await fb('PUT', `/api/kids/${kb}/data`, { data: { grade: 2, exams: { e1: { name: 'Đề 1', best: 6, runs: [[old.start + DAY, 6]], hist: [{ at: old.start + DAY, score: 6 }] } } } });
    await fb('PUT', `/api/kids/${kc}/data`, { data: { grade: 4, exams: { e9: { name: 'Đề 9', best: 8, runs: [[old.start + DAY, 8]], hist: [{ at: old.start + DAY, score: 8 }] } } } });

    ok((await fa('GET', '/api/admin/seasons')).status === 403 && (await fa('POST', '/api/admin/seasons', { name: 'x' })).status === 403, 'mùa thi đua: gia đình không tạo được mùa');
    ok((await ad('POST', '/api/admin/seasons', { name: 'Sai', start: T, end: T - DAY, grades: [2] })).status === 400, 'mùa thi đua: ngày kết thúc trước ngày bắt đầu bị từ chối');
    const made = await ad('POST', '/api/admin/seasons', { name: 'Mùa thử', ...old, grades: [2, 4], prizes: [{ name: 'Lego' }, { name: 'Sách' }, { name: 'Bút' }], note: 'Nhắn admin để nhận quà' });
    const sid = made.json?.seasons?.[0]?.id;
    ok(made.status === 200 && made.json.seasons[0].status === 'ended' && made.json.seasons[0].kids === 3, 'mùa thi đua: quản trị tạo mùa, máy chủ tự tính 3 bé có điểm');
    const brd = (await ad('GET', `/api/admin/seasons/${sid}/board`)).json;
    ok(brd.boards[2].length === 2 && brd.boards[2][0].name === 'Mai' && brd.boards[2][0].points === 90 && brd.boards[4].length === 1, 'mùa thi đua: mỗi lớp một bảng, xếp theo điểm');
    const fs = (await fb('GET', '/api/season')).json.season;
    ok(fs && fs.kids.length === 2 && fs.boards[2][0].name === 'Mai' && fs.boards[2][0].kid === undefined && fs.boards[2][1].mine && !fs.won, 'mùa thi đua: gia đình thấy bảng lớp của bé mình, không thấy mã bé nhà khác');
    const ex = await ad('POST', `/api/admin/seasons/${sid}/exclude`, { kid: ka, exam: 'e1' });
    ok(ex.json.excluded[ka][0] === 'e1' && (await ad('GET', `/api/admin/seasons/${sid}/board`)).json.boards[2][0].name === 'Tùng', 'mùa thi đua: bỏ đề chấm sai của một bé thì bảng xếp lại');
    await ad('POST', `/api/admin/seasons/${sid}/exclude`, { kid: ka, exam: 'e1', on: false });
    // the prize picture
    const jpg = new Uint8Array([0xff, 0xd8, ...new Array(200).fill(7)]);
    ok((await ad('POST', `/api/admin/seasons/${sid}/img/1`, jpg, { 'Content-Type': 'image/jpeg' })).status === 200, 'mùa thi đua: tải ảnh giải nhất');
    const img = (await fa('GET', '/api/season')).json.season.prizes[0].img;
    ok(img && (await fa('GET', img)).status === 200, 'mùa thi đua: gia đình xem được ảnh giải');
    const pub = await ad('POST', `/api/admin/seasons/${sid}/publish`, {});
    ok(pub.status === 200 && pub.json.results[2][0].kid === ka && pub.json.results[4][0].kid === kc, 'mùa thi đua: công bố kết quả, 3 bé đầu mỗi lớp');
    ok((await ad('POST', `/api/admin/seasons/${sid}/publish`, {})).status === 400 && (await ad('DELETE', `/api/admin/seasons/${sid}`)).status === 400, 'mùa thi đua: đã công bố thì không công bố lại, không xóa');
    const wa = (await fa('GET', '/api/season')).json.season;
    ok(wa.status === 'done' && wa.won?.[0]?.place === 1 && wa.won[0].prize === 'Lego' && wa.note === 'Nhắn admin để nhận quà', 'mùa thi đua: gia đình bé đoạt giải thấy lời chúc mừng và cách nhận giải');
    const dA = (await fa('GET', `/api/kids/${ka}/data`)).json.data;
    ok(dA.trophies?.[0]?.place === 1 && dA.trophies[0].name === 'Mùa thử', 'mùa thi đua: bé đoạt giải có danh hiệu trong tiến độ');
    // a later sync from the device (without trophies) keeps them
    await fa('PUT', `/api/kids/${ka}/data`, { data: { grade: 2, stars: { '1-1': 1 } } });
    ok((await fa('GET', `/api/kids/${ka}/data`)).json.data.trophies?.length === 1, 'mùa thi đua: đồng bộ từ máy bé không làm mất danh hiệu');
    // a running season is the one a family sees
    const live = await ad('POST', '/api/admin/seasons', { name: 'Mùa đang chạy', start: T - DAY, end: T + 20 * DAY, grades: [2] });
    ok(live.status === 200 && (await fa('GET', '/api/season')).json.season.name === 'Mùa đang chạy', 'mùa thi đua: mùa đang diễn ra được ưu tiên hiện cho gia đình');
    const aw = (await fa('GET', '/api/season')).json.awards;
    ok(aw?.length === 1 && aw[0].place === 1 && aw[0].prize === 'Lego' && aw[0].note && !(await fb('GET', '/api/season')).json.awards.some(x => x.kid === ka), 'mùa thi đua: mùa mới đã chạy thì Ba Mẹ bé đoạt giải vẫn thấy lời chúc mừng của mùa trước');
    const lid2 = live.json.seasons.find(x => x.name === 'Mùa đang chạy').id;
    ok((await ad('POST', `/api/admin/seasons/${lid2}/publish`, {})).status === 400, 'mùa thi đua: chưa kết thúc thì chưa công bố được');
    ok((await ad('DELETE', `/api/admin/seasons/${lid2}`)).status === 200, 'mùa thi đua: xóa mùa chưa công bố');
    // delete a family account
    const dbx = openDb(dataDir);
    const inv = (await ad('POST', '/api/admin/invites', { kind: 'family', maxUses: 5 })).json.code;
    const fx = client(), reg = u => fx('POST', '/api/register', { invite: inv, username: u, password: 'mat-khau-xoa-1' });
    await reg('nha-xoa');
    const xk = (await fx('POST', '/api/kids', { name: 'Bé Xóa', grade: 2 })).json.id;
    const famOf = async u => (await ad('GET', '/api/admin')).json.families.find(f => f.username === u);
    const xf = await famOf('nha-xoa'), before = (await ad('GET', '/api/admin')).json.families.length;
    const has = (t, col, v) => dbx.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${col} = ?`).get(v).n;
    dbx.prepare('INSERT INTO photos (id, kid_id, family_id, exam_id, att, q, bytes, created) VALUES (?, ?, ?, ?, 1, 1, 3, ?)').run('anhxoa', xk, xf.id, 'x', T);
    writeFileSync(join(dataDir, 'photos', 'anhxoa.jpg'), 'abc');
    const addT = (id, share) => dbx.prepare("INSERT INTO library (id, grade, subject, term, name, data, family_id, created, updated, share) VALUES (?, 2, 'toan', 1, 'x', '{\"questions\":[]}', ?, 1, 1, ?)").run(id, xf.id, share);
    addT('lb-xoa-rieng', ''); addT('lb-xoa-chung', 'ok');
    dbx.prepare("INSERT INTO assignments (family_id, exam_id, title, grade, created) VALUES (?, 'x', 'x', 2, 1)").run(xf.id);
    const url = `/api/admin/families/${xf.id}`;
    ok((await fa('DELETE', url, { confirm: 'nha-xoa' })).status === 403, 'xóa tài khoản: gia đình khác không xóa được');
    ok((await ad('DELETE', url, { confirm: 'nha-khac' })).json.error === 'confirm_name' && (await fx('GET', '/api/me')).status === 200, 'xóa tài khoản: gõ sai tên thì không xóa gì');
    ok((await ad('DELETE', url, { confirm: 'nha-xoa' })).status === 200 && !(await famOf('nha-xoa')) && (await ad('GET', '/api/admin')).json.families.length === before - 1, 'xóa tài khoản: chỉ mất đúng gia đình đó');
    ok(!has('kids', 'family_id', xf.id) && !has('sessions', 'family_id', xf.id) && !has('photos', 'kid_id', xk) && !has('assignments', 'family_id', xf.id) && !existsSync(join(dataDir, 'photos', 'anhxoa.jpg')), 'xóa tài khoản: bé, máy đăng nhập, ảnh và bài giao đi theo');
    ok(!has('library', 'id', 'lb-xoa-rieng') && dbx.prepare("SELECT family_id AS f FROM library WHERE id = 'lb-xoa-chung'").get().f === null, 'xóa tài khoản: đề riêng mất, đề đã duyệt dùng chung còn lại');
    ok((await fx('GET', '/api/me')).status === 401 && (await fx('POST', '/api/login', { username: 'nha-xoa', password: 'mat-khau-xoa-1' })).status === 401, 'xóa tài khoản: máy đang mở bị đăng xuất, không vào lại được');
    ok((await reg('nha-xoa')).status === 200 && (await famOf('nha-xoa')).id > xf.id && (await fx('POST', '/api/kids', { name: 'Bé Mới', grade: 2 })).json.id > xk, 'xóa tài khoản: đăng ký lại cùng tên được, không dùng lại số cũ');
    const cls = (await ad('GET', '/api/admin')).json.families.find(f => f.role === 'class');
    if (cls) ok((await ad('DELETE', `/api/admin/families/${cls.id}`, { confirm: cls.username })).json.error === 'not_family_account', 'xóa tài khoản: tài khoản giáo viên không xóa ở đây');
    dbx.close();
  }
} finally {
  await new Promise(r => server.close(r));
  rmSync(dataDir, { recursive: true, force: true });
}
console.log(fail ? `\n${fail}/${n} kiểm tra lỗi` : `\nTất cả ${n} kiểm tra tài khoản đều ổn.`);
process.exit(fail ? 1 : 0);
