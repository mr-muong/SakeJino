// Admin (Dev) account, made on the server machine only (never through the web page):
//   node quan-tri.mjs tao <name>        create the admin account (asks the password twice, shown as *; at least 12 characters)
//   node quan-tri.mjs mat-khau <name>   set a new password for any account (admin or family)
//   node quan-tri.mjs mo-khoa <name>    unlock a family account
// Data folder: ../data next to this file (C:\DaoKhamPha\data on the mini PC, ./data in the repo), or --data <folder>.
import { createInterface } from 'node:readline';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import { hashPassword } from './api.mjs';

const args = process.argv.slice(2);
const di = args.indexOf('--data');
const dataDir = resolve(di >= 0 ? args.splice(di, 2)[1] : join(dirname(fileURLToPath(import.meta.url)), '..', 'data'));
const [cmd, rawName] = args;
const name = String(rawName || '').trim().toLowerCase();
const stop = msg => { console.error(msg); process.exit(1); };
if (!['tao', 'mat-khau', 'mo-khoa'].includes(cmd) || !/^[a-z0-9._-]{3,32}$/.test(name)) {
  stop('Cách dùng: node quan-tri.mjs tao|mat-khau|mo-khoa <tên đăng nhập> [--data <thư mục data>]');
}

// Read a password. In a terminal each typed character shows as '*' (so it is clear that keys arrive);
// piped input (tests, scripts) is read line by line through one reader.
let rl = null;
const lines = [], waiting = [];
function piped(question) {
  if (!rl) {
    rl = createInterface({ input: process.stdin, terminal: false });
    rl.on('line', l => (waiting.length ? waiting.shift()(l) : lines.push(l)));
    rl.on('close', () => { while (waiting.length) waiting.shift()(null); });
  }
  process.stdout.write(question);
  return new Promise(res => (lines.length ? res(lines.shift()) : waiting.push(res))).then(a => { process.stdout.write('\n'); return a; });
}
function typed(question) {
  return new Promise(res => {
    const input = process.stdin;
    let a = '';
    process.stdout.write(question);
    input.setRawMode(true); input.setEncoding('utf8'); input.resume();
    const done = v => { input.off('data', onData); input.setRawMode(false); input.pause(); process.stdout.write('\n'); res(v); };
    function onData(chunk) {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return done(a);
        if (ch === '\u0003') { process.stdout.write('\n'); process.exit(1); }       // Ctrl+C
        if (ch === '\b' || ch === '\u007f') { if (a) { a = a.slice(0, -1); process.stdout.write('\b \b'); } continue; }
        if (ch < ' ') continue;                                                      // other control keys
        a += ch; process.stdout.write('*');
      }
    }
    input.on('data', onData);
  });
}
async function hidden(question) {
  const a = await (process.stdin.isTTY ? typed(question) : piped(question));
  if (a === null) stop('Chưa nhập mật khẩu.');
  return a;
}
async function newPassword(min) {
  const a = await hidden('Mật khẩu mới: ');
  if (a.length < min) stop(`Mật khẩu cần ít nhất ${min} ký tự.`);
  if (a !== await hidden('Gõ lại mật khẩu: ')) stop('Hai lần gõ chưa giống nhau.');
  rl?.close();
  return a;
}

const db = openDb(dataDir);
const fam = db.prepare('SELECT * FROM families WHERE username = ?').get(name);
if (cmd === 'tao') {
  if (fam) stop(`Tên "${name}" đã có. Chọn tên khác cho tài khoản quản trị.`);
  const pw = await newPassword(12);
  db.prepare("INSERT INTO families (username, pass, created, role) VALUES (?, ?, ?, 'admin')").run(name, hashPassword(pw), Date.now());
  console.log(`Đã tạo tài khoản quản trị "${name}" trong ${dataDir}. Đăng nhập trên trang như Ba Mẹ.`);
} else if (cmd === 'mat-khau') {
  if (!fam) stop(`Không có tài khoản "${name}".`);
  const pw = await newPassword(fam.role === 'admin' ? 12 : 8);
  db.prepare('UPDATE families SET pass = ? WHERE id = ?').run(hashPassword(pw), fam.id);
  db.prepare('DELETE FROM sessions WHERE family_id = ?').run(fam.id);
  console.log(`Đã đổi mật khẩu của "${name}". Mọi máy của tài khoản này phải đăng nhập lại.`);
} else {
  if (!fam) stop(`Không có tài khoản "${name}".`);
  db.prepare('UPDATE families SET locked = 0 WHERE id = ?').run(fam.id);
  console.log(`Đã mở khóa "${name}".`);
}
db.close();
