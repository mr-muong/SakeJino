// Admin (Dev) account, made on the server machine only (never through the web page):
//   node quan-tri.mjs tao <name>        create the admin account (asks the password twice, hidden; at least 12 characters)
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

// read lines without showing what is typed (one reader for all questions, so piped input works too)
let rl = null, muted = false;
const lines = [], waiting = [];
function hidden(question) {
  if (!rl) {
    rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
    rl._writeToOutput = s => { if (!muted) process.stdout.write(s); else if (/[\r\n]/.test(s)) process.stdout.write('\n'); };
    rl.on('line', l => (waiting.length ? waiting.shift()(l) : lines.push(l)));
    rl.on('close', () => { while (waiting.length) waiting.shift()(null); });
  }
  muted = false; process.stdout.write(question); muted = true;
  return new Promise(res => (lines.length ? res(lines.shift()) : waiting.push(res))).then(a => {
    if (!process.stdin.isTTY) process.stdout.write('\n');
    if (a === null) stop('Chưa nhập mật khẩu.');
    return a;
  });
}
async function newPassword(min) {
  const a = await hidden('Mật khẩu mới: ');
  if (a.length < min) stop(`Mật khẩu cần ít nhất ${min} ký tự.`);
  if (a !== await hidden('Gõ lại mật khẩu: ')) stop('Hai lần gõ chưa giống nhau.');
  rl.close();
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
