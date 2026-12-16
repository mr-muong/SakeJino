// Generated tests for door 1, built on the same layout as the class 2C6 tests (de-co/de.json), so every test plays the
// same way. Questions are written fresh each time from our own templates, word lists and passages:
//   Toán (10 câu, 10 điểm): 6 multiple choice, 1 "tính" with 4 sums, 1 fill-in (chain, Đ/S, >,<,=, number pyramid),
//                           2 word problems answered on paper and marked by a parent.
//   Tiếng Việt (16 điểm):   a passage with 4 multiple choice, 1 open answer, word kinds, sentence kinds, write a sentence,
//                           2 spelling fill-ins, a paragraph (6 điểm) and a dictation (3 điểm) marked by a parent.
//   Tiếng Anh (10–12 câu):  listen and pick the picture, picture → word, missing letters, join pictures to words, Yes / No,
//                           first letter, odd one out, sentence with a missing word, word order, join question to answer.
// The scope follows the term and the mid-term mark of the textbooks (grade.mid in lop-2.js).
import { rng } from '../gen.js';
import { subjectOf, gradeById } from './index.js';
import { UNITS, UNITS3 } from '../words.js';
import { UNIT_SENTENCES } from '../games/order.js';
import { READ_TEXTS } from '../games/read-texts.js';
import { WORD_KINDS, PATTERNS } from '../games/vsort.js';
import { SPELL, spellOptions } from '../games/vspell.js';
import { MODES as M3 } from '../games/math3.js';

// ───── helpers ─────
const W = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
// Vietnamese reading of 0..999 ("chín mươi tư", "một trăm linh năm")
export function viNum(n) {
  const two = x => {
    const t = Math.floor(x / 10), o = x % 10;
    if (t === 0) return W[o];
    if (t === 1) return 'mười' + (o ? ' ' + (o === 5 ? 'lăm' : W[o]) : '');
    return `${W[t]} mươi` + (o ? ' ' + (o === 1 ? 'mốt' : o === 4 ? 'tư' : o === 5 ? 'lăm' : W[o]) : '');
  };
  if (n < 100) return two(n);
  const h = Math.floor(n / 100), rest = n % 100;
  if (n === 1000) return 'một nghìn';
  return `${W[h]} trăm` + (!rest ? '' : rest < 10 ? ` linh ${W[rest]}` : ' ' + two(rest));
}
const uniq = arr => [...new Set(arr)];
// A multiple-choice question: right answer plus distinct wrong ones, shuffled
function choice(r, prompt, right, wrongs, extra = {}) {
  const w = uniq(wrongs.map(String)).filter(x => x !== String(right) && !/^-\d/.test(x)).slice(0, extra.n || 3);
  const options = r.shuffle([String(right), ...w]);
  const { n, ...rest } = extra;
  return { type: 'choice', prompt, options, correct: options.indexOf(String(right)), answer: String(right), points: 1, ...rest };
}
const near = (r, x, spread, lo = 0, hi = 100) => uniq([x + 1, x - 1, x + 10, x - 10, x + spread, x - spread].filter(v => v >= lo && v <= hi && v !== x));
const sign = op => (op === '+' ? '+' : '−');
const calc = (a, op, b) => (op === '+' ? a + b : a - b);
const carries = (a, b) => (a % 10) + (b % 10) >= 10;
const borrows = (a, b) => (a % 10) < (b % 10);
// A two-number sum or difference within max: carry = 'no' | 'yes' | 'any'
function pair(r, op, { max = 100, carry = 'any', min = 0 } = {}) {
  for (let i = 0; i < 200; i++) {
    let a = r.int(Math.max(2, min), max), b = r.int(1, max);
    if (op === '+' && a + b > max) continue;
    if (op === '-') { if (b >= a) continue; }
    const c = op === '+' ? carries(a, b) : borrows(a, b);
    if (carry === 'no' && c) continue;
    if (carry === 'yes' && !c) continue;
    if (a < 10 && b < 10 && max > 20 && r() < 0.8) continue;
    return [a, b];
  }
  return op === '+' ? [12, 7] : [19, 7];
}
const CLOCK = h => String.fromCodePoint(0x1F550 + ((h + 11) % 12));
const DAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

// ───── Toán ─────
// Each template: [first textbook topic it needs, maker(r, ctx)]
const MATH_CHOICE = [
  [1, r => { const a = r.int(2, 9), b = r.int(0, 9); return choice(r, `Số gồm ${a} chục và ${b} đơn vị là:`, a * 10 + b, uniq([b * 10 + a, a * 10, (a + 1) * 10 + b, a * 10 + b + 1, (a - 1) * 10 + b, a * 10 + b - 1].filter(x => x > 0 && x < 100 && x !== a * 10 + b)).slice(0, 4)); }],
  [1, r => { const n = r.int(21, 99); return choice(r, `Số ${n} được đọc là:`, viNum(n), uniq([n + 1, n - 1, (n % 10) * 10 + Math.floor(n / 10), n + 10, n - 10, n + 2].filter(x => x > 0 && x < 100 && x !== n)).map(viNum)); }],
  [1, r => { const n = r.int(11, 98), before = r() < 0.5; return choice(r, `Số liền ${before ? 'trước' : 'sau'} của số ${n} là:`, before ? n - 1 : n + 1, before ? [n + 1, n - 10, n + 10] : [n - 1, n + 10, n - 10]); }],
  [1, r => { const xs = []; while (xs.length < 4) { const x = r.int(10, 99); if (!xs.includes(x)) xs.push(x); } const up = [...xs].sort((a, b) => a - b); const big = r() < 0.5;
    return choice(r, `Sắp xếp các số ${xs.join(', ')} theo thứ tự từ ${big ? 'lớn đến bé' : 'bé đến lớn'}:`, (big ? [...up].reverse() : up).join(', '), [r.shuffle(up).join(', '), (big ? up : [...up].reverse()).join(', '), [up[1], up[0], up[2], up[3]].join(', ')]); }],
  [1, r => { const [a, b] = pair(r, '-', { carry: 'no' }); const k = r.int(0, 2), names = ['Số bị trừ', 'Số trừ', 'Hiệu'];
    return choice(r, `Trong phép tính ${a} − ${b} = ${a - b}, số ${[a, b, a - b][k]} được gọi là:`, names[k], [...names.filter((_, i) => i !== k), 'Tổng']); }],
  [1, r => { const [a, b] = pair(r, '+', { carry: 'no' }); const k = r.int(0, 1);
    return choice(r, `Trong phép tính ${a} + ${b} = ${a + b}, số ${k ? a + b : a} được gọi là:`, k ? 'Tổng' : 'Số hạng', k ? ['Số hạng', 'Hiệu', 'Số bị trừ'] : ['Tổng', 'Hiệu', 'Số trừ']); }],
  [1, r => { const [x, y, thing] = r.pick([['Tổ Một', 'Tổ Hai', 'ngôi sao'], ['Lan', 'Hoa', 'bông hoa giấy'], ['Lớp 2A', 'Lớp 2B', 'cây'], ['Anh Nam', 'Bé Na', 'viên bi']]);
    const a = r.int(25, 89), b = r.int(3, 9), more = r() < 0.5, c = more ? a + b : a - b;
    if (c > 99) return null;
    return choice(r, `${x} có ${a} ${thing}, ${y} có ${more ? 'nhiều' : 'ít'} hơn ${x} ${b} ${thing}. ${y} có:`, `${c} ${thing}`, uniq([more ? a - b : a + b, c + 10, c - 10, c + 1, c - 1].filter(v => v > 0 && v < 100 && v !== c)).slice(0, 3).map(v => `${v} ${thing}`)); }],
  [1, r => { const a = r.int(30, 95), b = r.int(10, a - 5); return choice(r, `Số ${a} hơn số ${b} bao nhiêu đơn vị?`, a - b, [a + b > 99 ? a - b + 10 : a + b, a - b + 1, a - b - 10].filter(x => x > 0)); }],
  [2, r => { const a = r.int(6, 9), b = r.int(11 - a, 9), k = 10 - a; return choice(r, `Điền số thích hợp: ${a} + ${b} = ${a} + ${k} + …`, b - k, [b, k, b - k + 1, b - k - 1].filter(x => x >= 0)); }],
  [2, r => { const op = r.pick(['+', '-']); const [a, b] = op === '+' ? [r.int(5, 9), r.int(5, 9)] : [r.int(11, 18), r.int(3, 9)]; const c = calc(a, op, b);
    if (op === '-' && (b >= a || c > 9)) return null; return choice(r, `Kết quả của phép tính ${a} ${sign(op)} ${b} là:`, c, near(r, c, 2, 0, 20)); }],
  [3, r => { const u = r.pick(['l', 'kg']); const op = r.pick(['+', '-']); const [a, b] = pair(r, op, { carry: r() < 0.5 ? 'yes' : 'no' }); const c = calc(a, op, b);
    return choice(r, `${a} ${u} ${sign(op)} ${b} ${u} = ?`, `${c} ${u}`, near(r, c, 10).map(x => `${x} ${u}`)); }],
  [3, r => { const [x, y] = r.pick([['Quả bưởi', 'quả cam'], ['Bao gạo', 'bao ngô'], ['Con ngỗng', 'con gà']]); const a = r.int(5, 12), b = r.int(1, a - 1);
    return choice(r, `${x} nặng ${a} kg, ${y} nặng ${b} kg. ${x} nặng hơn ${y} bao nhiêu ki-lô-gam?`, `${a - b} kg`, [a + b, a - b + 1, a - b - 1].filter(v => v > 0).map(v => `${v} kg`)); }],
  [4, r => { const op = r.pick(['+', '-']); const [a, b] = pair(r, op, { carry: 'yes' }); const c = calc(a, op, b);
    return choice(r, `Kết quả của phép tính ${a} ${sign(op)} ${b} là:`, c, op === '+' ? [c - 10, c + 1, c + 10] : [c + 10, c - 1, c - 10]); }],
  [4, r => { const [a, b] = pair(r, '+', { carry: 'yes' }); return choice(r, `Số nào điền vào chỗ chấm? ${a} + … = ${a + b}`, b, [b + 10, b - 10, b + 1, a + b + a].filter(x => x > 0 && x < 100)); }],
  [4, r => { const [a, b] = pair(r, '+', { carry: 'yes' }), s = a + b; return choice(r, `Số ${s} là tổng của hai số nào?`, `${a} và ${b}`, [`${a} và ${b + 10}`, `${a + 1} và ${b}`, `${a - 1} và ${b - 1}`, `${a} và ${b - 10}`].filter(x => !/-|và 0$/.test(x))); }],
  [5, r => { const segs = Array.from({ length: r.int(2, 3) }, () => r.int(3, 15)); const s = segs.reduce((a, b) => a + b, 0); const names = 'ABCD'.slice(0, segs.length + 1).split('').join('');
    return choice(r, `Đường gấp khúc ${names} gồm ${segs.length} đoạn thẳng dài ${segs.map(x => x + ' cm').join(', ')}. Độ dài đường gấp khúc ${names} là:`, `${s} cm`, [s + 1, s - 1, s + 10, segs[0] * segs.length + (s === segs[0] * segs.length ? 3 : 0)].filter(x => x > 0).map(x => `${x} cm`)); }],
  [5, r => { const n = r.int(3, 5), letters = 'ABCDE'.slice(0, n).split('').join(', '); const k = n * (n - 1) / 2;
    return choice(r, `Trên một đường thẳng có ${n} điểm ${letters}. Hình vẽ có bao nhiêu đoạn thẳng?`, k, [n - 1, n, k + 1, 2 * n].filter(x => x !== k)); }],
  [6, r => { const h = r.int(13, 21), am = h - 12, part = h >= 18 ? 'tối' : 'chiều';
    return choice(r, `${h} giờ còn được gọi là:`, `${am} giờ ${part}`, [`${am + 1} giờ ${part}`, `${am} giờ sáng`, `${am - 1} giờ ${part}`, `${h - 10} giờ ${part}`]); }],
  [6, r => { const d = r.int(1, 6), day = r.int(1, 20), add = r.int(2, 8), want = (d + add) % 7;
    return choice(r, `Hôm nay là ${DAYS[d].replace('Thứ', 'thứ')} ngày ${day}. Ngày ${day + add} cùng tháng là:`, DAYS[want], [DAYS[(want + 1) % 7], DAYS[(want + 6) % 7], DAYS[d]]); }],
  [6, r => { const h = r.int(1, 12); return choice(r, 'Đồng hồ trong hình chỉ mấy giờ?', `${h} giờ`, [h % 12 + 1, (h + 10) % 12 + 1, (h + 5) % 12 + 1].map(x => `${x} giờ`), { pic: CLOCK(h) }); }],
  [6, r => r.pick([
    () => choice(r, 'Một ngày có bao nhiêu giờ?', '24 giờ', ['12 giờ', '60 giờ', '10 giờ']),
    () => choice(r, '1 giờ = … phút', '60', ['100', '24', '10']),
    () => choice(r, 'Tháng 12 có bao nhiêu ngày?', '31 ngày', ['30 ngày', '28 ngày', '12 ngày']),
  ])()],
  [8, r => { const k = r.pick([2, 5]), n = r.int(2, 10); return choice(r, `${k} × ${n} = ?`, k * n, near(r, k * n, k, 0, 60)); }],
  [8, r => { const k = r.pick([2, 5]), n = r.int(2, 5); return choice(r, `Phép nhân ${k} × ${n} ứng với tổng nào?`, Array(n).fill(k).join(' + '), [Array(k).fill(n).join(' + '), Array(n + 1).fill(k).join(' + '), `${k} + ${n}`, `${k} + ${n + 1}`, Array(n + 2).fill(k).join(' + ')]); }],
  [8, r => { const k = r.pick([2, 5]), n = r.int(2, 9), thing = r.pick(['cái kẹo', 'quả cam', 'quyển vở', 'bông hoa']);
    return choice(r, `Có ${k * n} ${thing} chia đều cho ${k} bạn. Mỗi bạn được:`, `${n} ${thing}`, [n + 1, n - 1, k * n - k, k].filter(x => x > 0 && x !== n).map(x => `${x} ${thing}`)); }],
  [9, r => { const kinds = { cầu: ['quả bóng', 'viên bi', 'quả cam'], trụ: ['lon nước ngọt', 'hộp sữa tròn', 'cái trống'], hộp: ['hộp bút', 'viên gạch', 'quyển sách'] };
    const k = r.pick(['cầu', 'trụ']), other = Object.keys(kinds).filter(x => x !== k);
    return choice(r, `Đồ vật nào có dạng khối ${k}?`, r.pick(kinds[k]), other.flatMap(o => kinds[o]).slice(0, 6).filter((_, i) => i % 2 === 0)); }],
  [10, r => { const h = r.int(1, 9), t = r.int(0, 9), o = r.int(0, 9), n = h * 100 + t * 10 + o;
    return choice(r, `Số gồm ${h} trăm, ${t} chục và ${o} đơn vị là:`, n, uniq([h * 100 + o * 10 + t, h * 100 + t, h * 10 + t * 100 + o, n + 100, n - 100, n + 10, n - 10].filter(x => x > 0 && x < 1000 && x !== n)).slice(0, 3)); }],
  [10, r => { const n = r.int(101, 999); return choice(r, `Số ${n} được đọc là:`, viNum(n), [n + 1, n + 10, n - 100, Math.floor(n / 100) * 100 + (n % 10) * 10 + Math.floor(n / 10) % 10].filter(x => x > 100 && x < 1000 && x !== n).map(viNum)); }],
  [10, r => { const xs = []; while (xs.length < 4) { const x = r.int(100, 999); if (!xs.includes(x)) xs.push(x); } const big = r() < 0.5;
    const right = big ? Math.max(...xs) : Math.min(...xs); return choice(r, `Số ${big ? 'lớn' : 'bé'} nhất trong các số ${xs.join(', ')} là:`, right, xs.filter(x => x !== right)); }],
  [11, r => r.pick([
    () => choice(r, '1 m = … cm', '100', ['10', '1000', '60']),
    () => choice(r, '1 m = … dm', '10', ['100', '1000', '1']),
    () => choice(r, '1 km = … m', '1000', ['100', '10', '60']),
    () => { const d = r.int(2, 9); return choice(r, `${d} dm = … cm`, d * 10, [d, d * 100, d + 10]); },
  ])()],
  [12, r => { const op = r.pick(['+', '-']); const [a, b] = pair(r, op, { max: 999, min: 100, carry: r() < 0.5 ? 'yes' : 'no' }); const c = calc(a, op, b);
    return choice(r, `Kết quả của phép tính ${a} ${sign(op)} ${b} là:`, c, [c + 10, c - 10, c + 100, c - 1].filter(x => x > 0 && x <= 1000)); }],
  [13, r => { const [col, other] = r.pick([['đỏ', 'xanh'], ['vàng', 'trắng']]); const k = r.int(0, 2), n = r.int(3, 6);
    const box = k === 0 ? `${n} viên bi ${col}` : k === 1 ? `${n} viên bi ${col} và ${n - 1} viên bi ${other}` : `${n} viên bi ${col}`;
    const ask = k === 2 ? other : col; const right = k === 0 ? 'chắc chắn' : k === 1 ? 'có thể' : 'không thể';
    return choice(r, `Trong hộp có ${box}. Lấy ra 1 viên bi. Khả năng lấy được viên bi ${ask} là:`, right, ['chắc chắn', 'có thể', 'không thể']); }],
  // more per topic, so each topic has its own test (2026-12-15)
  [2, r => { const a = r.int(3, 9), b = r.int(2, 9), c = a + b; return choice(r, `Điền số thích hợp: … + ${b} = ${c}`, a, [c, b, a + 1, a - 1].filter(x => x >= 0)); }],
  [2, r => { const a = r.int(11, 18), b = r.int(2, 9), d = a - b; return choice(r, `Trong phép trừ ${a} − ${b} = ${d}, số ${a} gọi là:`, 'số bị trừ', ['số trừ', 'hiệu', 'tổng']); }],
  [2, r => { const n = r.int(11, 17), a = r.int(n - 9, 9), right = `${a} + ${n - a}`;
    const wrongs = [`${a} + ${n - a + 1}`, `${a + 1} + ${n - a + 1}`, `${n + 1} − ${a}`, `${a - 1} + ${n - a - 1}`].filter(x => !/-|\b0\b/.test(x));
    return choice(r, `Phép tính nào có kết quả bằng ${n}?`, right, wrongs); }],
  [3, r => { const [x, y] = r.pick([['quả dưa hấu', 'quả bí'], ['bao gạo', 'bao đậu'], ['túi cam', 'túi táo']]), a = r.int(2, 9); let b = r.int(2, 9); if (b === a) b = a + 1;
    return choice(r, `${x[0].toUpperCase() + x.slice(1)} cân nặng ${a} kg, ${y} cân nặng ${b} kg. Vật nào nặng hơn?`, a > b ? x : y, [a > b ? y : x, 'hai vật nặng bằng nhau']); }],
  [3, r => { const [right, ...wrong] = r.pick([['can nước mắm', 'bao gạo', 'quả bưởi', 'quyển vở'], ['bình sữa', 'túi đường', 'con gà', 'cái bút'], ['xô nước', 'bao khoai', 'quả dưa', 'cái thước']]);
    return choice(r, 'Lượng chất lỏng trong vật nào thường được đo bằng lít (l)?', right, wrong); }],
  [5, r => { const n = r.int(3, 5), name = 'ABCDEF'.slice(0, n + 1); return choice(r, `Đường gấp khúc ${name} gồm mấy đoạn thẳng?`, n, [n + 1, n - 1, n + 2]); }],
  [5, r => r.pick([
    () => choice(r, 'Hình có 4 cạnh và 4 đỉnh gọi là:', 'hình tứ giác', ['hình tam giác', 'hình tròn', 'đường gấp khúc']),
    () => choice(r, 'Hình có 3 cạnh và 3 đỉnh gọi là:', 'hình tam giác', ['hình tứ giác', 'hình tròn', 'đoạn thẳng']),
    () => choice(r, 'Ba điểm cùng nằm trên một đường thẳng gọi là:', 'ba điểm thẳng hàng', ['đường gấp khúc', 'hình tam giác', 'đoạn thẳng']),
  ])()],
  [9, r => r.pick([
    () => choice(r, 'Khối nào lăn được về mọi phía?', 'khối cầu', ['khối trụ', 'khối hộp chữ nhật', 'khối lập phương']),
    () => choice(r, 'Khối trụ có mấy mặt là hình tròn?', '2', ['1', '3', '4']),
    () => choice(r, 'Khối lập phương có mấy mặt?', '6', ['4', '5', '8']),
  ])()],
  [9, r => { const [x, k] = r.pick([['quả địa cầu', 'khối cầu'], ['lon sữa', 'khối trụ'], ['hộp bánh', 'khối hộp chữ nhật'], ['con xúc xắc', 'khối lập phương']]);
    return choice(r, `Đồ vật "${x}" có dạng:`, k, ['khối cầu', 'khối trụ', 'khối hộp chữ nhật', 'khối lập phương'].filter(v => v !== k)); }],
  [11, r => { const [x, n, u] = r.pick([['Chiếc bút chì', 15, 'cm'], ['Cái bàn học', 1, 'm'], ['Quãng đường từ Hà Nội đến Hải Phòng', 100, 'km'], ['Gang tay của em', 1, 'dm'], ['Cột cờ của trường', 10, 'm']]);
    return choice(r, `${x} dài khoảng:`, `${n} ${u}`, ['cm', 'dm', 'm', 'km'].filter(v => v !== u).map(v => `${n} ${v}`)); }],
  [11, r => { const a = r.int(12, 45), b = r.int(10, 40); return choice(r, `Đoạn thẳng AB dài ${a} cm, đoạn thẳng BC dài ${b} cm. Đường gấp khúc ABC dài:`, `${a + b} cm`, [`${a + b} dm`, `${Math.abs(a - b)} cm`, `${a + b + 10} cm`]); }],
  [12, r => { const op = r.pick(['+', '-']), a = r.int(2, 8) * 100, b = r.int(1, op === '+' ? 9 - a / 100 : a / 100 - 1) * 100, c = calc(a, op, b);
    return choice(r, `Tính nhẩm: ${a} ${sign(op)} ${b} = …`, c, [c + 100, c - 100, c + 10, op === '+' ? a - b : a + b].filter(x => x > 0 && x <= 1000)); }],
  [12, r => { const [who, x, y, unit] = r.pick([['Trường em', 'học sinh nam', 'học sinh nữ', 'học sinh'], ['Thư viện', 'quyển truyện', 'quyển sách khoa học', 'quyển'], ['Vườn nhà bác Ba', 'cây cam', 'cây bưởi', 'cây']]);
    const a = r.int(120, 480), b = r.int(110, 470), c = a + b;
    return choice(r, `${who} có ${a} ${x} và ${b} ${y}. Có tất cả bao nhiêu ${unit}?`, c, [c + 10, c - 100, Math.abs(a - b), c + 100].filter(x => x > 0 && x < 1000)); }],
  [12, r => { const a = r.int(2, 6) * 100 + r.int(1, 9) * 10, b = r.int(1, 3) * 100, c = a + b;
    return choice(r, `Điền số thích hợp: … + ${b} = ${c}`, a, [c, a + 100, a - 100, c + b].filter(x => x > 0 && x < 1000)); }],
  [13, r => { const fruits = r.shuffle([['🍎', 'táo'], ['🍌', 'chuối'], ['🍊', 'cam'], ['🍐', 'lê']]).slice(0, 3), ns = r.shuffle([2, 3, 4, 5, 6]).slice(0, 3);
    const most = r() < 0.5, k = ns.indexOf(most ? Math.max(...ns) : Math.min(...ns)), rows = fruits.map(([e, n], i) => `${n}: ${e.repeat(ns[i])}`).join('\n');
    return choice(r, `Biểu đồ tranh số quả trong giỏ:\n${rows}\nLoại quả nào ${most ? 'nhiều' : 'ít'} nhất?`, fruits[k][1], fruits.filter((_, i) => i !== k).map(f => f[1])); }],
  [13, r => { const a = r.int(2, 6), b = r.int(2, 6); return choice(r, `Biểu đồ tranh: tổ Một có ${'⭐'.repeat(a)}, tổ Hai có ${'⭐'.repeat(b)}. Cả hai tổ có bao nhiêu ngôi sao?`, a + b, [a + b + 1, a + b - 1, Math.abs(a - b) || a + b + 2]); }],
];

// a sum within 20 (topic 2 of grade 2): over ten for +, from a teen number for −
const pair20 = (r, op) => { if (op === '+') { const a = r.int(2, 9); return [a, r.int(Math.max(2, 11 - a), 9)]; } const a = r.int(11, 18); return [a, r.int(Math.max(2, a - 9), 9)]; };
const within20 = ctx => ctx.from === 2;
// a topic test of term 2 before the numbers to 1000: times and division only
const timesOnly = ctx => ctx.from && ctx.term === 2 && ctx.T < 10;
// "Tính" with four sums for the term and the scope
function mathCompute(r, ctx) {
  const ops = [];
  const add = (a, op, b) => ops.push({ label: `${a} ${sign(op)} ${b} =`, answer: String(calc(a, op, b)) });
  if (within20(ctx)) {
    for (const op of ['+', '+', '-', '-']) add(...((p) => [p[0], op, p[1]])(pair20(r, op)));
    return { type: 'fields', prompt: 'Tính:', fields: ops, answer: ops.map(f => `${f.label} ${f.answer}`).join('; '), points: 1, tag: 'Tính' };
  }
  if (timesOnly(ctx)) {
    for (let i = 0; i < 4; i++) { const k = r.pick([2, 5]), n = r.int(2, 10); ops.push(i % 2 ? { label: `${k * n} : ${k} =`, answer: String(n) } : { label: `${k} × ${n} =`, answer: String(k * n) }); }
    return { type: 'fields', prompt: 'Tính:', fields: ops, answer: ops.map(f => `${f.label} ${f.answer}`).join('; '), points: 1, tag: 'Tính' };
  }
  if (ctx.term === 1) {
    for (const op of ['+', '+', '-', '-']) {
      const [a, b] = ctx.T >= 4 ? pair(r, op, { carry: 'yes' }) : (r() < 0.5 ? pair(r, op, { carry: 'no' }) : (op === '+' ? [r.int(5, 9), r.int(5, 9)] : [r.int(11, 18), r.int(2, 9)]));
      add(a, op, b);
    }
  } else if (ctx.T < 12) {
    const k = r.pick([2, 5]), n = r.int(3, 10);
    ops.push({ label: `${k} × ${n} =`, answer: String(k * n) });
    const k2 = k === 2 ? 5 : 2, n2 = r.int(2, 10);
    ops.push({ label: `${k2 * n2} : ${k2} =`, answer: String(n2) });
    const h1 = r.int(1, 5) * 100, h2 = r.int(1, 4) * 100;
    add(h1, '+', h2); { const x = h1 + h2 + r.int(0, 9) * 10; add(x, '-', r.int(1, Math.min(3, Math.floor(x / 100))) * 100); }
  } else {
    for (const op of ['+', '+', '-', '-']) { const [a, b] = pair(r, op, { max: 999, min: 100, carry: r() < 0.6 ? 'yes' : 'no' }); add(a, op, b); }
  }
  // column: true = the sums are set out in columns on screen, the child types each digit (exam.js columnHtml)
  return { type: 'fields', column: true, prompt: 'Đặt tính rồi tính:', fields: ops, answer: ops.map(f => `${f.label} ${f.answer}`).join('; '), points: 1, tag: 'Đặt tính rồi tính' };
}

// The fill-in question (question 8)
function mathFill(r, ctx) {
  const big = ctx.term === 2 && ctx.T >= 12;
  const kinds = ['chain', 'ds', 'cmp', 'match', ...(ctx.T >= 4 && ctx.term === 1 ? ['pyramid'] : [])];
  const k = r.pick(kinds);
  const pr = (op, opts) => (within20(ctx) ? pair20(r, op) : pair(r, op, timesOnly(ctx) ? { ...opts, max: 99 } : opts));
  const off = () => r.pick(within20(ctx) ? [1, -1, 2, -2] : [10, -10, 1, -1]);
  if (k === 'match') {   // "Nối": four sums, the four results on the right in another order (all different)
    const fields = [];
    for (const op of r.shuffle(['+', '-', '+', '-'])) {
      const [a, b] = big ? pair(r, op, { max: 999, min: 100 }) : pr(op, { carry: 'any' }); const c = calc(a, op, b);
      if (fields.some(f => f.answer === String(c))) return mathFill(r, ctx);
      fields.push({ label: `${a} ${sign(op)} ${b}`, answer: String(c) });
    }
    return { type: 'fields', match: true, prompt: 'Nối mỗi phép tính với kết quả đúng:', fields, right: r.shuffle(fields.map(f => f.answer)),
      answer: fields.map(f => `${f.label} – ${f.answer}`).join('; '), points: 1, tag: 'Nối' };
  }
  if (k === 'chain') {
    const small = within20(ctx);
    let x = big ? r.int(120, 400) : small ? r.int(3, 9) : r.int(15, 50); const steps = [], fields = [];
    for (let i = 0; i < 3; i++) {
      const op = i % 2 ? '-' : '+'; const b = big ? r.int(1, 9) * 10 + r.int(0, 9) : small ? r.int(2, 9) : r.int(6, 29);
      const y = calc(x, op, b); if (y < 0 || y > (big ? 999 : small ? 20 : 100)) return mathFill(r, ctx);
      steps.push(`${sign(op)} ${b}`); fields.push({ label: `Ô thứ ${['nhất', 'hai', 'ba'][i]}`, answer: String(y) }); x = y;
    }
    const start = +fields[0].answer - (+steps[0].slice(2));
    return { type: 'fields', prompt: `Số? Viết số thích hợp vào ô trống:\n${start} → ${steps[0]} → ☐ → ${steps[1]} → ☐ → ${steps[2]} → ☐`, fields, answer: fields.map(f => `${f.label}: ${f.answer}`).join('; '), points: 1, tag: 'Điền số' };
  }
  if (k === 'ds') {
    const fields = [], lines = [];
    for (const [i, op] of ['+', '-', '+', '-'].entries()) {
      const [a, b] = big ? pair(r, op, { max: 999, min: 100 }) : pr(op, { carry: 'yes' }); const c = calc(a, op, b); const ok = r() < 0.5;
      let shown = ok ? c : c + off(); if (shown < 0) shown = c + 1; if (timesOnly(ctx) && shown > 99) shown = c - (shown - c);
      lines.push(`${'abcd'[i]}) ${a} ${sign(op)} ${b} = ${shown}`); fields.push({ label: `${'abcd'[i]}) ${a} ${sign(op)} ${b} = ${shown}`, answer: ok ? 'Đ' : 'S', choices: ['Đ', 'S'] });
    }
    return { type: 'fields', prompt: 'Đúng ghi Đ, sai ghi S:', fields, answer: fields.map(f => `${f.label}: ${f.answer}`).join('; '), points: 1, tag: 'Đúng / sai' };
  }
  if (k === 'cmp') {
    const fields = [];
    for (let i = 0; i < 3; i++) {
      const op = r.pick(['+', '-']); const [a, b] = big ? pair(r, op, { max: 999, min: 100 }) : pr(op, {}); const c = calc(a, op, b);
      let other = c + (r() < 0.2 ? 0 : off()); if (other < 0) other = c + 1; if (timesOnly(ctx) && other > 99) other = c - (other - c); const ans = c > other ? '>' : c < other ? '<' : '=';
      fields.push({ label: `${a} ${sign(op)} ${b} … ${other}`, answer: ans, choices: ['>', '<', '='] });
    }
    return { type: 'fields', prompt: 'Điền dấu >, < hoặc =:', fields, answer: fields.map(f => `${f.label}: ${f.answer}`).join('; '), points: 1, tag: 'So sánh' };
  }
  const b = [r.int(10, 30), r.int(10, 30), r.int(10, 30)], m = [b[0] + b[1], b[1] + b[2]], top = m[0] + m[1];
  if (top > 100) return mathFill(r, ctx);
  const fields = [{ label: 'Hàng giữa bên trái', answer: String(m[0]) }, { label: 'Hàng giữa bên phải', answer: String(m[1]) }, { label: 'Ô trên đỉnh', answer: String(top) }];
  return { type: 'fields', prompt: 'Tháp số: mỗi ô bằng tổng hai ô ngay bên dưới. Viết số thích hợp vào ô trống.', fields,
    gridKind: 'pyramid', grid: [[2], [0, 1], b.map(String)], answer: fields.map(f => `${f.label}: ${f.answer}`).join('; '), points: 1, tag: 'Tháp số' };
}

// Word problems, answered on paper; the key reads like a teacher's model answer
const KEY = (sol, expr, c, unit) => `${sol}: ${expr} = ${c} (${unit}). Đáp số: ${c} ${unit}. (Lời giải 0,25đ; phép tính 0,5đ; đáp số 0,25đ)`;
const WP1 = [ // [topic, maker]
  [1, (r, big) => { const [a, b] = big ? pair(r, '-', { max: 999, min: 200 }) : pair(r, '-', { min: 30 }); const [what, unit] = r.pick([['chiếc xe đạp', 'chiếc xe đạp'], ['quả trứng', 'quả trứng'], ['quyển truyện', 'quyển truyện']]);
    return { prompt: `Cửa hàng có ${a} ${what}, đã bán ${b} ${what}. Hỏi cửa hàng còn lại bao nhiêu ${what}?`, answer: KEY(`Cửa hàng còn lại số ${what} là`, `${a} − ${b}`, a - b, unit) }; }],
  [1, (r, big) => { const [a, b] = big ? pair(r, '+', { max: 999, min: 100 }) : pair(r, '+', { min: 20 }); const [x, y] = r.pick([['Lớp 2A', 'Lớp 2B'], ['Tổ Một', 'Tổ Hai'], ['Thôn Đông', 'Thôn Đoài']]);
    return { prompt: `${x} trồng được ${a} cây, ${y} trồng được nhiều hơn ${x} ${b} cây. Hỏi ${y} trồng được bao nhiêu cây?`, answer: KEY(`${y} trồng được số cây là`, `${a} + ${b}`, a + b, 'cây') }; }],
  [1, (r, big) => { const [a, b] = big ? pair(r, '-', { max: 999, min: 200 }) : pair(r, '-', { min: 30 });
    return { prompt: `Lan có ${a} nhãn vở, Mai có ít hơn Lan ${b} nhãn vở. Hỏi Mai có bao nhiêu nhãn vở?`, answer: KEY('Mai có số nhãn vở là', `${a} − ${b}`, a - b, 'nhãn vở') }; }],
  [1, (r, big) => { const [a, b] = big ? pair(r, '+', { max: 999, min: 100 }) : pair(r, '+', { min: 20 });
    return { prompt: `Buổi sáng cửa hàng bán được ${a} gói kẹo, buổi chiều bán được ${b} gói kẹo. Hỏi cả hai buổi cửa hàng bán được bao nhiêu gói kẹo?`, answer: KEY('Cả hai buổi cửa hàng bán được số gói kẹo là', `${a} + ${b}`, a + b, 'gói kẹo') }; }],
  [3, r => { const [a, b] = pair(r, '-', { min: 30 });
    return { prompt: `Bao gạo to nặng ${a} kg, bao gạo nhỏ nhẹ hơn bao gạo to ${b} kg. Hỏi bao gạo nhỏ nặng bao nhiêu ki-lô-gam?`, answer: KEY('Bao gạo nhỏ nặng là', `${a} − ${b}`, a - b, 'kg') }; }],
  [3, r => { const [a, b] = pair(r, '+', { min: 10 });
    return { prompt: `Can thứ nhất đựng ${a} l dầu, can thứ hai đựng ${b} l dầu. Hỏi cả hai can đựng bao nhiêu lít dầu?`, answer: KEY('Cả hai can đựng số lít dầu là', `${a} + ${b}`, a + b, 'l') }; }],
  [5, r => { const [a, b] = pair(r, '-', { min: 40 });
    return { prompt: `Sợi dây dài ${a} cm, bố cắt đi ${b} cm. Hỏi sợi dây còn lại dài bao nhiêu xăng-ti-mét?`, answer: KEY('Sợi dây còn lại dài là', `${a} − ${b}`, a - b, 'cm') }; }],
  [6, r => { const a = r.int(6, 9), b = a + r.int(2, 3);
    return { prompt: `Bố đi thăm bạn lúc ${a} giờ sáng và về nhà lúc ${b} giờ sáng. Hỏi bố đi thăm bạn hết mấy giờ?`, answer: KEY('Bố đi thăm bạn hết số giờ là', `${b} − ${a}`, b - a, 'giờ') }; }],
  [8, r => { const k = r.pick([2, 5]), n = r.int(3, 9);
    return { prompt: `Mỗi bàn có ${k} bạn ngồi. Hỏi ${n} bàn như thế có bao nhiêu bạn?`, answer: KEY(`${n} bàn có số bạn là`, `${k} × ${n}`, k * n, 'bạn') }; }],
  [8, r => { const k = r.pick([2, 5]), n = r.int(3, 9);
    return { prompt: `Có ${k * n} quả cam xếp đều vào ${k} đĩa. Hỏi mỗi đĩa có bao nhiêu quả cam?`, answer: KEY('Mỗi đĩa có số quả cam là', `${k * n} : ${k}`, n, 'quả cam') }; }],
  [11, r => { const a = r.int(200, 600), b = r.int(100, 300);
    return { prompt: `Quãng đường từ nhà Nam đến trường dài ${a} m, từ trường đến nhà bà dài hơn ${b} m. Hỏi quãng đường từ trường đến nhà bà dài bao nhiêu mét?`, answer: KEY('Quãng đường từ trường đến nhà bà dài là', `${a} + ${b}`, a + b, 'm') }; }],
];
const WP2 = [ // harder, two steps or a twist (question 10 of an end-of-term test)
  [1, (r, big) => { const [a, b] = big ? pair(r, '+', { max: 400, min: 100 }) : pair(r, '+', { max: 49, min: 10 });
    return { prompt: `Huy có ${a} ngôi sao, Minh có nhiều hơn Huy ${b} ngôi sao. Hỏi cả hai bạn có tất cả bao nhiêu ngôi sao?`,
      answer: `Số ngôi sao của Minh là: ${a} + ${b} = ${a + b} (ngôi sao). Cả hai bạn có số ngôi sao là: ${a} + ${a + b} = ${2 * a + b} (ngôi sao). Đáp số: ${2 * a + b} ngôi sao. (Mỗi bước 0,5 điểm)` }; }],
  [1, r => { const f = r.int(28, 40), c = r.int(6, 9), y = r.int(2, 5);
    return { prompt: `Năm nay bố ${f} tuổi, con ${c} tuổi. Hỏi: a) Bố hơn con bao nhiêu tuổi? b) Sau ${y} năm nữa, bố hơn con bao nhiêu tuổi?`,
      answer: `a) Bố hơn con số tuổi là: ${f} − ${c} = ${f - c} (tuổi). b) Sau ${y} năm nữa, bố vẫn hơn con ${f - c} tuổi (vì mỗi năm ai cũng thêm 1 tuổi). Đáp số: a) ${f - c} tuổi; b) ${f - c} tuổi. (Mỗi phần 0,5 điểm)` }; }],
  [4, r => { const x = r.int(20, 50), a = r.int(10, 39), b = r.int(5, 25); if (x + a - b > 99 || x + a > 99) return null;
    return { prompt: `Tìm một số, biết rằng lấy số đó cộng với ${a} rồi trừ đi ${b} thì được ${x + a - b}.`,
      answer: `Số trước khi trừ ${b} là: ${x + a - b} + ${b} = ${x + a}. Số cần tìm là: ${x + a} − ${a} = ${x}. Đáp số: ${x}. (Mỗi bước 0,5 điểm)` }; }],
  [8, r => { const k = r.pick([2, 5]), n = r.int(3, 8), m = r.int(2, 6);
    return { prompt: `Mỗi hộp có ${k} cái bánh. Mẹ mua ${n} hộp bánh, cả nhà đã ăn ${m} cái. Hỏi còn lại bao nhiêu cái bánh?`,
      answer: `Mẹ mua số cái bánh là: ${k} × ${n} = ${k * n} (cái). Còn lại số cái bánh là: ${k * n} − ${m} = ${k * n - m} (cái). Đáp số: ${k * n - m} cái bánh. (Mỗi bước 0,5 điểm)` }; }],
];

// A word problem the child solves in the 'Bài giải' frame (solve.js): the steps of the key, read from its text
// ("… là: 19 + 26 = 45 (ngôi sao). … Đáp số: 64 ngôi sao."), so the calculations and the answer are marked by the page.
// (a + b) × 2 counts as two steps. Kept on paper (null): parts a) b), a remainder, a step without a calculation.
const NUM = '(\\d+)', OPS = '([+−×:])';
export function solOf(prompt, answer) {
  if (/\b[ab]\)/.test(prompt) || /dư|vì /.test(answer)) return null;
  const steps = [];
  const re = new RegExp(`(?:\\(${NUM} ${OPS} ${NUM}\\) ${OPS} ${NUM}|${NUM} ${OPS} ${NUM}) = ${NUM}(?: \\(([^)]+)\\))?`, 'g');
  let m;
  while ((m = re.exec(answer))) {
    const u = m[10] || '';
    if (m[1]) {   // (a + b) × c
      const s1 = solCalc(+m[1], m[2], +m[3]);
      steps.push({ a: +m[1], op: m[2], b: +m[3], r: s1, u }, { a: s1, op: m[4], b: +m[5], r: +m[9], u });
    } else steps.push({ a: +m[6], op: m[7], b: +m[8], r: +m[9], u });
  }
  const f = /Đáp số: (\d+)\s*([^.;(]*)/.exec(answer);
  if (!steps.length || !f || steps.some(x => solCalc(x.a, x.op, x.b) !== x.r) || +f[1] !== steps[steps.length - 1].r) return null;
  return { steps, r: +f[1], u: f[2].trim() };
}
const solCalc = (a, op, b) => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : b && a % b === 0 ? a / b : NaN);
// a written word problem: the frame when its steps can be read, paper otherwise
const wordQ = (q, extra = {}) => { const sol = solOf(q.prompt, q.answer); return sol ? { ...q, ...extra, type: 'solve', sol } : { ...q, ...extra, type: 'manual' }; };

function pickTemplates(r, list, ctx, n) {
  const ok = list.filter(([t]) => t <= ctx.T && (!ctx.from || t >= ctx.from));
  const recent = ctx.term === 2 ? ok.filter(([t]) => t >= 8) : ok;
  const out = [], used = new Set();
  for (let guard = 0; out.length < n && guard < 400; guard++) {
    const src = ctx.term === 2 && recent.length && out.length < Math.ceil(n * 0.7) ? recent : ok;
    const i = list.indexOf(r.pick(src));
    if (used.has(i) && guard < 300) continue;
    const q = list[i][1](r, ctx.term === 2);
    if (!q) continue;
    used.add(i); out.push(q);
  }
  return out;
}

// ───── Toán lớp 3 ─────
// Multiple choice from the grade-3 game (math3.js) modes the term's lessons use; computing, Đ/S and two word problems.
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function m3Choice(r, mode) {
  for (let i = 0; i < 20; i++) {
    const rd = M3[mode](r); if (!rd) continue;
    if (/<svg|<table/.test(rd.pic)) return null;                       // a drawing the test page cannot show
    const big = /m3-big/.test(rd.pic), bars = /m3-bars/.test(rd.pic);
    const prompt = rd.text ? `${rd.text}\n${rd.ask[0]}` : bars || big ? rd.ask[0] : `${rd.ask[0]}\n${plain(rd.pic)}`;
    const wrong = rd.options.filter((_, k) => k !== rd.answer).map(String);
    return { ...choice(r, prompt, String(rd.value), wrong), ...(big && !rd.text ? { pic: plain(rd.pic) } : {}), tag: M3_TAG[mode] || 'Toán' };
  }
  return null;
}
const M3_TAG = {
  mid: 'Trung điểm', circle: 'Hình tròn', angle: 'Góc', shape: 'Hình phẳng', solid: 'Khối hình',
  mul21: 'Phép nhân', mul31: 'Phép nhân', mul41: 'Phép nhân', mul51: 'Phép nhân', div21: 'Phép chia', div31: 'Phép chia', div41: 'Phép chia', div51: 'Phép chia',
  rem: 'Phép chia có dư', times: 'Gấp một số lên nhiều lần', less: 'Giảm một số đi nhiều lần', ratio: 'So sánh số lớn gấp mấy lần số bé',
  twostep: 'Bài toán hai bước', expr: 'Biểu thức', mm: 'Đơn vị đo', g: 'Đơn vị đo', ml: 'Đơn vị đo', temp: 'Nhiệt độ', unit: 'Đơn vị đo',
  read4: 'Đọc số', read5: 'Đọc số', place4: 'Cấu tạo số', place5: 'Cấu tạo số', cmp4: 'So sánh số', cmp5: 'So sánh số',
  round4: 'Làm tròn số', round5: 'Làm tròn số', roman: 'Chữ số La Mã', add4: 'Phép cộng', add5: 'Phép cộng', sub4: 'Phép trừ', sub5: 'Phép trừ',
  peri: 'Chu vi', area: 'Diện tích', months: 'Tháng – năm', money: 'Tiền Việt Nam', change: 'Tiền Việt Nam', table: 'Bảng số liệu', chance: 'Khả năng xảy ra',
};
const M3_COMPUTE = { mul21: 1, div21: 1, mul31: 1, div31: 1, add4: 1, sub4: 1, mul41: 1, div41: 1, add5: 1, sub5: 1, mul51: 1, div51: 1 };
const WP3 = [ // [topic, maker] — our own stories, answered on paper
  [4, r => { const a = r.int(4, 15), k = r.int(2, 5);
    return { prompt: `Lan gấp được ${a} con hạc giấy. Mai gấp được số con hạc gấp ${k} lần số hạc của Lan. Hỏi Mai gấp được bao nhiêu con hạc giấy?`, answer: KEY('Mai gấp được số con hạc giấy là', `${a} × ${k}`, a * k, 'con hạc') }; }],
  [4, r => { const k = r.int(2, 6), a = r.int(4, 15) * k;
    return { prompt: `Thùng có ${a} l nước. Sau khi dùng, số nước giảm đi ${k} lần. Hỏi trong thùng còn lại bao nhiêu lít nước?`, answer: KEY('Trong thùng còn lại số lít nước là', `${a} : ${k}`, a / k, 'l') }; }],
  [4, r => { const b = r.int(4, 8), q = r.int(5, 9), d = r.int(1, b - 1), a = b * q + d;
    return { prompt: `Có ${a} học sinh, mỗi thuyền chở được ${b} học sinh. Hỏi cần ít nhất bao nhiêu chiếc thuyền để chở hết số học sinh đó?`,
      answer: `${a} : ${b} = ${q} (dư ${d}). ${q} thuyền chở được ${q * b} bạn, còn ${d} bạn cần thêm 1 thuyền nữa. Cần ít nhất ${q + 1} chiếc thuyền. Đáp số: ${q + 1} chiếc thuyền. (Phép chia 0,5đ; lập luận và đáp số 0,5đ)` }; }],
  [4, r => { const n = r.int(3, 6), e = r.int(6, 12), g = r.int(5, n * e - 5);
    return { prompt: `Mỗi túi có ${e} cái kẹo. Mẹ mua ${n} túi kẹo rồi chia cho các bạn ${g} cái. Hỏi còn lại bao nhiêu cái kẹo?`,
      answer: `Mẹ mua số cái kẹo là: ${e} × ${n} = ${e * n} (cái). Còn lại số cái kẹo là: ${e * n} − ${g} = ${e * n - g} (cái). Đáp số: ${e * n - g} cái kẹo. (Mỗi bước 0,5 điểm)` }; }],
  [5, r => { const a = r.int(2, 5) * 100, b = r.int(2, 8) * 50;
    return { prompt: `Một quả dưa nặng ${a} g, một quả táo nặng ${b} g. Hỏi cả hai quả nặng bao nhiêu gam?`, answer: KEY('Cả hai quả nặng là', `${a} + ${b}`, a + b, 'g') }; }],
  [6, r => { const b = r.int(2, 9), a = b * r.int(2, 9);
    return { prompt: `Con gà nặng ${b} kg, con ngỗng nặng ${a} kg. Hỏi con ngỗng nặng gấp mấy lần con gà?`, answer: KEY('Con ngỗng nặng gấp con gà số lần là', `${a} : ${b}`, a / b, 'lần') }; }],
  [6, r => { const a = r.int(110, 240), k = r.int(2, 4);
    return { prompt: `Mỗi bao gạo nặng ${a} kg. Hỏi ${k} bao gạo như thế nặng bao nhiêu ki-lô-gam?`, answer: KEY(`${k} bao gạo nặng là`, `${a} × ${k}`, a * k, 'kg') }; }],
  [9, r => { const a = r.int(8, 30), b = r.int(4, a - 2);
    return { prompt: `Một mảnh vườn hình chữ nhật có chiều dài ${a} m, chiều rộng ${b} m. Hỏi chu vi mảnh vườn là bao nhiêu mét?`, answer: KEY('Chu vi mảnh vườn là', `(${a} + ${b}) × 2`, (a + b) * 2, 'm') }; }],
  [9, r => { const a = r.int(4, 12);
    return { prompt: `Một tờ giấy hình vuông có cạnh ${a} cm. Tính diện tích tờ giấy đó.`, answer: KEY('Diện tích tờ giấy là', `${a} × ${a}`, a * a, 'cm²') }; }],
  [10, r => { const a = r.int(1200, 4800), b = r.int(500, a - 300);
    return { prompt: `Một nhà máy làm được ${a} chiếc áo, đã chuyển đi ${b} chiếc áo. Hỏi nhà máy còn lại bao nhiêu chiếc áo?`, answer: KEY('Nhà máy còn lại số chiếc áo là', `${a} − ${b}`, a - b, 'chiếc áo') }; }],
  [10, r => { const k = r.int(3, 5), n = r.int(1100, Math.floor(9999 / k)) ;
    return { prompt: `Mỗi chuyến xe chở được ${n} kg hàng. Hỏi ${k} chuyến như thế chở được bao nhiêu ki-lô-gam hàng?`, answer: KEY(`${k} chuyến chở được số hàng là`, `${n} × ${k}`, n * k, 'kg') }; }],
  [12, r => { const a = r.int(20000, 60000), b = r.int(5000, 30000);
    return { prompt: `Thư viện có ${a} quyển sách, năm nay mua thêm ${b} quyển. Hỏi thư viện có tất cả bao nhiêu quyển sách?`, answer: KEY('Thư viện có tất cả số quyển sách là', `${a} + ${b}`, a + b, 'quyển sách') }; }],
  [13, r => { const p = r.int(3, 9) * 1000, n = r.int(2, 4), paid = 50000;
    return { prompt: `Mẹ mua ${n} quyển vở, mỗi quyển giá ${p} đồng. Mẹ đưa cô bán hàng tờ ${paid} đồng. Hỏi cô bán hàng trả lại mẹ bao nhiêu tiền?`,
      answer: `Mua vở hết số tiền là: ${p} × ${n} = ${p * n} (đồng). Cô trả lại mẹ số tiền là: ${paid} − ${p * n} = ${paid - p * n} (đồng). Đáp số: ${paid - p * n} đồng. (Mỗi bước 0,5 điểm)` }; }],
  [14, r => { const k = r.int(2, 6), q = r.int(2000, Math.floor(99999 / k)), a = q * k;
    return { prompt: `Có ${a} cây giống chia đều cho ${k} xã. Hỏi mỗi xã nhận được bao nhiêu cây giống?`, answer: KEY('Mỗi xã nhận được số cây giống là', `${a} : ${k}`, q, 'cây') }; }],
];
function math3Test(r, ctx) {
  const s = subjectOf(3, 'toan');
  const tps = s.topics.filter(tp => tp.term === ctx.term && tp.n <= ctx.T && tp.lessons.length);
  const modes = uniq(tps.flatMap(tp => tp.lessons.flatMap(l => (l.parts || [l.gen]).filter(g => g.kind === 'math3').flatMap(g => g.modes))));
  const late = ctx.term === 2 ? modes : modes;
  const qs = [];
  for (const m of r.shuffle([...late, ...late])) { if (qs.length >= 6) break; if (qs.some(q => q.mode === m)) continue; const q = m3Choice(r, m); if (q) qs.push({ ...q, mode: m }); }
  qs.forEach(q => delete q.mode);
  // Tính: four sums of the scope
  const comp = modes.filter(m => M3_COMPUTE[m]), ops = [];
  for (const m of r.shuffle([...comp, ...comp, ...comp])) { if (ops.length >= 4) break; const rd = M3[m](r); if (!rd || !/=/.test(rd.log)) continue; const [l, a] = rd.log.split(' = '); if (ops.some(o => o.label === `${l} =`)) continue; ops.push({ label: `${l} =`, answer: a }); }
  if (ops.length < 4) for (const t of r.shuffle([6, 7, 8, 9]).slice(0, 4 - ops.length)) { const n = r.int(2, 10); ops.push({ label: `${t} × ${n} =`, answer: String(t * n) }); }
  qs.push({ type: 'fields', column: true, prompt: 'Đặt tính rồi tính:', fields: ops, answer: ops.map(f => `${f.label} ${f.answer}`).join('; '), points: 1, tag: 'Đặt tính rồi tính' });
  // Đ / S on the same kinds of sums
  const ds = [];
  for (const o of r.shuffle(ops.slice())) { const ok = r() < 0.5, v = +o.answer + (ok ? 0 : r.pick([10, -10, 1, 100])); ds.push({ label: `${o.label} ${v}`, answer: ok ? 'Đ' : 'S', choices: ['Đ', 'S'] }); }
  qs.push({ type: 'fields', prompt: 'Đúng ghi Đ, sai ghi S:', fields: ds.slice(0, 3), answer: ds.slice(0, 3).map(f => `${f.label}: ${f.answer}`).join('; '), points: 1, tag: 'Đúng / sai' });
  const wp = pickTemplates(r, WP3, { ...ctx, term: 0 }, 2);
  // no look-behind: Safari before iOS 16.4 cannot even parse it, and the whole page would stop loading
  const spaced = t => t.replace(/(^|[^\d,.])(\d{4,})(?!\d)/g, (m, pre, n) => pre + n.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'));   // 59 243, as the book writes it
  for (const w of wp) { const q = wordQ(w, { points: 1, tag: 'Toán có lời văn' }); qs.push({ ...q, prompt: spaced(q.prompt), answer: spaced(q.answer) }); }
  return { questions: qs };
}

// a topic test: 4 questions of the topic and 2 of the earlier topics, no two alike
function topicChoices(r, ctx) {
  // the first topic has nothing before it: all six from the topic itself
  const own = MATH_CHOICE.filter(([t]) => t === ctx.from).length, mine = Math.min(ctx.from === 1 ? 6 : 4, own);
  const before = { ...ctx, from: 0, T: Math.max(1, ctx.from - 1), term: ctx.from - 1 >= 8 ? 2 : 1 };
  const out = [], seen = new Set();
  for (const [c, n] of [[ctx, mine], [before, 6 - mine]]) {
    for (let k = 0; k < 20; k++) {   // pickTemplates gives different templates; try again when two prompts are alike
      const qs = pickTemplates(r, MATH_CHOICE, c, n).filter(q => !seen.has(q.prompt));
      if (qs.length === n || k === 19) { qs.slice(0, n).forEach(q => { seen.add(q.prompt); out.push(q); }); break; }
    }
  }
  return out;
}
function mathTest(r, ctx) {
  const qs = [...(ctx.from ? topicChoices(r, ctx) : pickTemplates(r, MATH_CHOICE, ctx, 6)), mathCompute(r, ctx), mathFill(r, ctx)];
  const wp = ctx.from ? { ...ctx, from: 0 } : ctx;   // a topic test: word problems may use the earlier topics too
  const easy = pickTemplates(r, WP1, wp, 2), hard = ctx.end ? pickTemplates(r, WP2, wp, 1)[0] : null;
  for (const w of [easy[0], hard || easy[1]]) qs.push(wordQ(w, { points: 1, tag: 'Toán có lời văn' }));
  return { questions: qs };
}

// ───── Tiếng Việt ─────
const SITUATIONS = [
  ['Nếu em là {who}, em sẽ nói gì để cảm ơn bạn đã giúp mình? Viết 1 câu.', 'Ví dụ: Cảm ơn bạn đã giúp tớ nhé! (Viết thành câu, đúng ý: 1 điểm; đúng ý nhưng chưa thành câu: 0,5 điểm.)'],
  ['Bạn vừa vẽ xong một bức tranh rất đẹp. Em hãy viết một lời khen dành cho bạn.', 'Ví dụ: Bức tranh của bạn đẹp quá! (Viết thành câu, đúng ý: 1 điểm.)'],
  ['Em lỡ làm rơi bút của bạn. Em sẽ nói gì với bạn? Viết 1 câu.', 'Ví dụ: Tớ xin lỗi, tớ lỡ làm rơi bút của bạn. (Có lời xin lỗi, viết thành câu: 1 điểm.)'],
  ['Bạn em được giải nhất cuộc thi kể chuyện. Em hãy viết lời chúc mừng bạn.', 'Ví dụ: Chúc mừng bạn đã đạt giải nhất! (Viết thành câu: 1 điểm.)'],
  ['Em muốn mượn bạn chiếc thước kẻ. Em sẽ nói thế nào cho lịch sự? Viết 1 câu.', 'Ví dụ: Bạn cho tớ mượn chiếc thước kẻ một lát nhé! (Lịch sự, thành câu: 1 điểm.)'],
  ['Bạn em buồn vì làm mất chiếc bút yêu thích. Em hãy nói một lời an ủi bạn.', 'Ví dụ: Bạn đừng buồn nữa, tớ cho bạn mượn bút của tớ nhé! (Viết thành câu: 1 điểm.)'],
  ['Em nhìn thấy một cầu vồng rực rỡ sau cơn mưa. Em sẽ nói gì? Viết 1 câu thể hiện sự ngạc nhiên.', 'Ví dụ: Ôi, cầu vồng đẹp quá! (Có từ thể hiện ngạc nhiên, dấu chấm than: 1 điểm.)'],
  ['Hết giờ chơi ở nhà bạn, em chuẩn bị về. Em hãy nói lời chào tạm biệt bạn và bố mẹ bạn.', 'Ví dụ: Cháu chào hai bác ạ! Tạm biệt bạn, mai gặp lại nhé! (Lễ phép, thành câu: 1 điểm.)'],
];
const PARAGRAPHS = {
  1: [
    ['giới thiệu một đồ dùng học tập của em', ['Em muốn giới thiệu đồ dùng học tập nào?', 'Nó có hình dáng, màu sắc thế nào?', 'Em dùng nó để làm gì?', 'Em giữ gìn nó ra sao?']],
    ['kể về một việc em đã làm cùng người thân', ['Em đã làm việc gì? Làm cùng ai?', 'Em và người thân làm việc đó thế nào?', 'Em cảm thấy thế nào khi làm việc đó?']],
    ['tả một đồ chơi mà em yêu thích', ['Đó là đồ chơi gì? Ai tặng em?', 'Đồ chơi có hình dáng, màu sắc ra sao?', 'Em thường chơi với nó thế nào?', 'Em giữ gìn đồ chơi ra sao?']],
    ['kể về thầy cô giáo của em', ['Thầy (cô) tên là gì? Dạy em lớp mấy?', 'Thầy (cô) có điểm gì đáng nhớ?', 'Em nhớ nhất điều gì về thầy (cô)?', 'Tình cảm của em với thầy (cô).']],
    ['kể về một hoạt động em tham gia cùng các bạn ở trường', ['Đó là hoạt động gì? Ở đâu?', 'Em và các bạn đã làm gì?', 'Em cảm thấy thế nào?']],
  ],
  2: [
    ['tả một loài cây hoặc một loài hoa mà em thích', ['Đó là cây (hoa) gì? Trồng ở đâu?', 'Thân, lá, hoa có đặc điểm gì?', 'Em thích cây (hoa) ấy vì sao?']],
    ['kể về một con vật nuôi trong nhà em', ['Đó là con vật gì? Nhà em nuôi từ bao giờ?', 'Nó có đặc điểm gì nổi bật?', 'Em chăm sóc nó thế nào?']],
    ['kể về một việc tốt em đã làm để bảo vệ môi trường', ['Em đã làm việc gì? Ở đâu?', 'Em làm việc đó thế nào?', 'Sau khi làm xong, em cảm thấy thế nào?']],
    ['giới thiệu về quê hương hoặc nơi em ở', ['Quê em (nơi em ở) ở đâu?', 'Ở đó có cảnh vật gì đẹp?', 'Em yêu nhất điều gì ở đó?']],
    ['kể về một ngày hội hoặc một chuyến đi chơi đáng nhớ', ['Đó là ngày hội (chuyến đi) nào? Đi cùng ai?', 'Em đã thấy và làm những gì?', 'Điều gì làm em nhớ nhất?']],
  ],
};
const lower1 = s => s[0].toLowerCase() + s.slice(1);

function tvParts(ctx) {
  const s = subjectOf(ctx.grade === 3 ? 3 : 2, 'tv');
  const topics = s.topics.filter(tp => tp.term === ctx.term && tp.n <= ctx.T);
  const lessons = topics.flatMap(tp => tp.lessons);
  const passages = uniq(lessons.flatMap(l => l.parts.filter(g => g.kind === 'vread' && g.passage).map(g => g.passage)));
  const sets = uniq(lessons.flatMap(l => l.parts.filter(g => g.kind === 'vspell').flatMap(g => g.sets || [])));
  return { passages, sets };
}
function spellFill(r, set) {
  const items = r.shuffle(SPELL[set] || []).map(([phrase, answer, , wrong]) => ({ phrase, answer, wrong: wrong || spellOptions(set, answer) })).filter(x => x.wrong.length);
  const pick = []; const seen = new Set();
  for (const x of items) { if (pick.length >= 4) break; if (seen.has(x.answer)) continue; seen.add(x.answer); pick.push(x); }
  if (pick.length < 3) return null;
  const fields = pick.map(x => ({ label: x.phrase.replace('~', '……'), answer: x.answer, choices: r.shuffle([x.answer, ...x.wrong.slice(0, 2)]) }));
  return { type: 'fields', prompt: 'Chính tả · Chọn chữ viết đúng chính tả cho mỗi chỗ chấm:', fields, answer: fields.map(f => f.label.replace('……', f.answer)).join(', '), points: 0.5, tag: 'Chính tả' };
}
function dictation(text) {
  const sent = text.match(/[^.!?]+[.!?]+["”]?/g) || [text];
  let out = '';
  for (const x of sent) { if (out && (out + x).split(/\s+/).length > 40) break; out += x; }
  return out.trim();
}

function tvTest(r, ctx) {
  const { passages, sets } = tvParts(ctx);
  const p = r.pick(passages), other = r.pick(passages.filter(x => x !== p)) || p;
  const qs = r.shuffle(p.qs).slice(0, 3).map(([q, right, ...wrong]) => ({ ...choice(r, q, right, wrong), points: 0.5, tag: 'Đọc hiểu' }));
  const k = r.pick(['vat', 'hd', 'dd']), otherK = ['vat', 'hd', 'dd'].filter(x => x !== k);
  qs.push({ ...choice(r, `Từ nào dưới đây là ${lower1(WORD_KINDS[k].name[0])}?`, r.pick(WORD_KINDS[k].words), otherK.map(o => r.pick(WORD_KINDS[o].words))), points: 0.5, tag: 'Luyện từ' });
  qs.push({ type: 'manual', points: 1, tag: 'Đọc hiểu', prompt: `Em thích nhân vật hoặc chi tiết nào nhất trong bài "${p.title}"? Vì sao? Viết 1 – 2 câu.`,
    answer: 'Con nêu được nhân vật (chi tiết) có trong bài và nói vì sao thích, viết thành câu: 1 điểm; nêu đúng nhưng chưa nói lí do hoặc chưa thành câu: 0,5 điểm.' });
  const kinds = r.shuffle(['vat', 'hd', 'dd', r.pick(['vat', 'hd', 'dd'])]);
  const words = uniq(kinds.map(x => r.pick(WORD_KINDS[x].words)));
  const NAMES = { vat: 'sự vật', hd: 'hoạt động', dd: 'đặc điểm' };
  const kindOf = w => Object.keys(WORD_KINDS).find(x => WORD_KINDS[x].words.includes(w));
  const f1 = words.map(w => ({ label: w, answer: NAMES[kindOf(w)], choices: ['sự vật', 'hoạt động', 'đặc điểm'] }));
  qs.push({ type: 'fields', points: 1, tag: 'Từ chỉ sự vật, hoạt động, đặc điểm', prompt: 'Mỗi từ dưới đây là từ chỉ sự vật, hoạt động hay đặc điểm?', fields: f1, answer: f1.map(f => `${f.label}: ${f.answer}`).join('; ') });
  const PN = { la: 'Câu giới thiệu', lam: 'Câu nêu hoạt động', the: 'Câu nêu đặc điểm' };
  const f2 = r.shuffle(Object.keys(PATTERNS)).map(x => ({ label: r.pick(PATTERNS[x].sentences), answer: PN[x], choices: Object.values(PN) }));
  // (a matching, as on the class tests: the sentences on the left, the kinds on the right in another order)
  f2.forEach(f => delete f.choices);
  qs.push({ type: 'fields', match: true, points: 1, tag: 'Kiểu câu', prompt: 'Nối mỗi câu với kiểu câu phù hợp:', fields: f2, right: r.shuffle(Object.values(PN)), answer: f2.map(f => `${f.label} → ${f.answer}`).join('; ') });
  const [sit, key] = r.pick(SITUATIONS);
  qs.push({ type: 'manual', points: 1, tag: 'Viết câu', prompt: sit.replace('{who}', 'một bạn trong bài'), answer: key });
  for (const set of r.shuffle(sets).slice(0, 4)) { if (qs.filter(q => q.tag === 'Chính tả').length >= 2) break; const q = spellFill(r, set); if (q) qs.push(q); }
  const [topic, hints] = r.pick(PARAGRAPHS[ctx.term]);
  qs.push({ type: 'manual', points: 6, tag: 'Viết đoạn văn', prompt: `Viết đoạn văn (từ 3 đến 5 câu) ${topic}.\nGợi ý:\n${hints.map(h => '– ' + h).join('\n')}`,
    answer: 'Đúng chủ đề, đủ ý theo gợi ý: 3 điểm; câu văn đúng ngữ pháp, dùng từ phù hợp: 1,5 điểm; chữ viết, chính tả, dấu câu: 1,5 điểm. Đoạn chưa đủ 3 câu hoặc lạc đề: tối đa 2 điểm.' });
  const text = dictation(other.text);
  qs.push({ type: 'manual', points: 3, tag: 'Nghe – viết', prompt: `Nghe – viết: Ba Mẹ mở phần "Dành cho Ba Mẹ" bên dưới, đọc chậm từng cụm từ cho con viết vào vở bài "${other.title}".`,
    answer: `Đoạn đọc: ${text} (Viết đúng, đủ, sạch đẹp: 3 điểm; mỗi lỗi chính tả trừ 0,25 điểm.)` });
  return { passageTitle: p.title, passage: p.text, questions: qs };
}

// ───── Tiếng Anh ─────
const DIST = {
  is: ['are', 'am'], are: ['is', 'am'], am: ['is', 'are'], "isn't": ["aren't", "don't"], "can't": ["don't", "isn't"], "don't": ["can't", "isn't"],
  "Let's": ['Can', 'Is'], What: ['Where', 'How'], Where: ['What', 'How'], How: ['What', 'Where'], on: ['in', 'under'], in: ['on', 'under'], near: ['on', 'under'], some: ['a', 'an'],
};
// Units a test covers: grade 3 reads them off the term's lessons (unit −(100+n)); grade 2 keeps its 2-units-per-topic rule
function enUnits(ctx) {
  if (ctx.grade !== 3) return UNITS.filter(u => u.n >= (ctx.from ? ctx.from * 2 - 1 : ctx.term === 1 ? 1 : 9) && u.n <= ctx.T * 2);
  const ids = new Set(subjectOf(3, 'ta').topics.filter(tp => tp.term === ctx.term && tp.n <= ctx.T && tp.n >= (ctx.from || 0))
    .flatMap(tp => tp.lessons.map(l => Math.abs(l.unit || 0))).filter(n => n >= 100 && n <= 120));
  return UNITS3.filter(u => ids.has(u.n));
}
const unitName = n => n === 100 ? 'Starter' : `Unit ${n > 100 ? n - 100 : n}`;
let names = null;
const NAMES = () => names || (names = new Set(Object.values(UNIT_SENTENCES).flat().flatMap(([en]) => en.replace(/[,.!?]/g, '').split(' ').slice(1)).filter(w => /^[A-Z]/.test(w) && !/^I('|$)/.test(w))));
const LOWER_OK = /^(The|Let's|My|His|Her|Your|He|She|It|It's|He's|She's|There|We|They|You|This|That|These|Those|Yes|No|A|An|What|What's|Is|Can|Do|Does|Where|Where's|How|Are|Who|Whose|When|Which|May|Would|Have|Has|Look|Put|Sit|Stand|Open|Close|Come|Don't|Let|I'm|I've|Here|Touch|Point)$/;
const Q_START = /^(What|Is|Can|Do|Does|Where|How|Are|Who|Whose|When|Which|May|Would|Have|Has)\b/;
// A question in the unit's sentences followed by its answer
const QA_STOP = new Set(['what', 'what\'s', 'is', 'are', 'am', 'do', 'does', 'can', 'how', 'where', 'who', 'who\'s', 'the', 'a', 'an', 'you', 'your', 'i', 'my', 'it', 'this', 'that', 'many', 'much', 'have', 'has', 'like', 'to', 'of', 'in', 'on', 'at', 'may', 'would']);
const keyWords = x => new Set(x.toLowerCase().replace(/'s\b/g, '').match(/[a-z]+/g).filter(w => !QA_STOP.has(w)));
function qaPairs(units) {
  const out = [];
  for (const u of units) {
    const ss = UNIT_SENTENCES[u.n] || [];
    ss.forEach((x, i) => {
      const y = ss[i + 1];
      if (!y || !Q_START.test(x[0]) || Q_START.test(y[0])) return;
      const q = keyWords(x[0]), fits = /^(yes|no)\b/i.test(y[0]) || [...keyWords(y[0])].some(w => q.has(w))
        || (/^how old/i.test(x[0]) && /\b(years old|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(y[0]))
        || (/^(what's your name|what is your name)/i.test(x[0]) && /name/i.test(y[0]));
      if (fits) out.push({ q: x[0] + '?', a: y[0] + '.', unit: u.n, open: x[0].split(' ').slice(0, 2).join(' ').toLowerCase() });
    });
  }
  return out;
}
// one blank (or two for long words) in a word: "r _ i n b o w"
function gapWord(r, w) {
  const k = r.int(1, w.length - 1);
  return { label: w.slice(0, k) + '_' + w.slice(k + 1), answer: w[k] };
}
// Each maker returns one question or null; the test takes a mix so every test has many kinds
const EN_KINDS = {
  // look at the picture, pick the word
  pic(r, c) {
    const w = c.take(); if (!w) return null;
    const same = c.words.filter(x => x.unit === w.unit && x.en !== w.en), rest = c.words.filter(x => x.unit !== w.unit);
    return choice(r, 'Bức tranh này là từ nào?', w.en, r.shuffle([...r.shuffle(same).slice(0, 2), ...r.shuffle(rest)]).map(x => x.en), { pic: w.emoji, speak: w.en, tag: `${unitName(w.unit)} · Từ vựng` });
  },
  // listen, pick the picture
  listen(r, c) {
    const w = c.take(); if (!w) return null;
    const others = r.shuffle(c.words.filter(x => x.emoji !== w.emoji && x.en !== w.en));
    return choice(r, 'Bấm 🔊 nghe rồi chọn bức tranh đúng:', w.emoji, others.map(x => x.emoji), { speak: w.en, tag: `${unitName(w.unit)} · Nghe`, big: true });
  },
  // missing letters under three pictures
  letters(r, c) {
    const ws = []; for (let k = 0; k < 12 && ws.length < 3; k++) { const w = c.take(); if (w && w.en.length >= 3 && !ws.some(x => x.en === w.en || x.emoji === w.emoji)) ws.push(w); }
    if (ws.length < 2) return null;
    const fields = ws.map(w => { const g = gapWord(r, w.en); return { label: `${w.emoji} ${g.label}`, answer: g.answer }; });
    return { type: 'fields', points: 1, tag: 'Điền chữ cái còn thiếu', prompt: 'Nhìn tranh, điền chữ cái còn thiếu:', big: true, fields, answer: fields.map(f => `${f.label}: ${f.answer}`).join('; ') };
  },
  // join each picture to its word
  join(r, c) {
    const ws = []; for (let i = 0; i < 4; i++) { const w = c.take(); if (w && !ws.some(x => x.emoji === w.emoji)) ws.push(w); }
    if (ws.length < 3) return null;
    const fields = ws.map(w => ({ label: w.emoji, answer: w.en }));
    return { type: 'fields', match: true, big: true, points: 1, tag: 'Nối tranh với từ', prompt: 'Nối mỗi bức tranh với từ đúng:', fields, right: r.shuffle(fields.map(f => f.answer)), answer: fields.map(f => `${f.label} → ${f.answer}`).join('; ') };
  },
  // look and say Yes / No
  yesno(r, c) {
    const ws = []; for (let k = 0; k < 12 && ws.length < 4; k++) { const w = c.take(); if (w && !ws.some(x => x.en === w.en || x.emoji === w.emoji)) ws.push(w); }
    if (ws.length < 3) return null;
    const shown = new Set(ws.map(w => w.en));
    const fields = ws.map(w => {
      const others = c.words.filter(x => x.unit !== w.unit && !shown.has(x.en) && x.emoji !== w.emoji);
      const ok = r() < 0.5 || !others.length, other = ok ? null : r.pick(others);
      if (other) shown.add(other.en);
      return { label: `${w.emoji} ${ok ? w.en : other.en}`, answer: ok ? 'Yes' : 'No', choices: ['Yes', 'No'] };
    });
    return { type: 'fields', points: 1, tag: 'Nhìn tranh: đúng hay sai', prompt: 'Nhìn tranh và đọc từ. Đúng chọn Yes, sai chọn No:', big: true, fields, answer: fields.map(f => `${f.label}: ${f.answer}`).join('; ') };
  },
  // which word is from another topic
  odd(r, c) {
    const us = r.shuffle(c.units.filter(u => u.words.length >= 3)); if (us.length < 2) return null;
    const [a, b] = us, three = r.shuffle(a.words).slice(0, 3), one = r.pick(b.words.filter(w => !a.words.some(x => x[0] === w[0])));
    if (!one) return null;
    return choice(r, `Từ nào không cùng nhóm với các từ còn lại?`, one[0], three.map(w => w[0]), { tag: 'Từ khác nhóm' });
  },
  // which word starts with this letter
  first(r, c) {
    const w = c.take(); if (!w) return null;
    const L = w.en[0], wrong = r.shuffle(c.words.filter(x => x.en[0] !== L)).map(x => x.en);
    return choice(r, `Từ nào bắt đầu bằng chữ "${L}"?`, w.en, wrong, { tag: 'Chữ cái đầu' });
  },
  // sentence with a missing word
  gap(r, c) {
    while (c.sent.length) {
      const { s: [en, , vi], unit } = c.sent.pop();
      const toks = en.split(' ');
      const idx = r.shuffle(toks.map((_, i) => i)).find(i => { const t = toks[i].replace(/,$/, ''); return DIST[t] || c.vocab.has(t.toLowerCase()); });
      if (idx == null) continue;
      const tok = toks[idx].replace(/,$/, ''), comma = toks[idx].endsWith(',') ? ',' : '';
      const wrong = DIST[tok] || uniq(r.shuffle(c.words.filter(w => w.en !== tok.toLowerCase())).map(w => w.en)).slice(0, 2);
      const shown = toks.map((x, i) => (i === idx ? '___' + comma : x)).join(' ') + (Q_START.test(en) ? '?' : '.');
      return choice(r, `${vi}\n${shown}`, tok, wrong, { tag: `${unitName(unit)} · Mẫu câu` });
    }
    return null;
  },
  // Reading: a short text of one unit (READ_TEXTS) and its questions; the text shows on this question only
  read(r, c) {
    const us = r.shuffle(c.units.filter(u => READ_TEXTS[u.n]));
    if (!us.length) return null;
    const u = us[0], tx = READ_TEXTS[u.n];
    const fields = tx.q.map(([q, right, ...rest]) => ({ label: q, answer: right, choices: r.shuffle([right, ...rest]) }));
    return { type: 'fields', points: 1, tag: `Reading · ${unitName(u.n)}`, prompt: 'Đọc đoạn văn rồi chọn câu trả lời đúng:', fields,
      passageTitle: unitName(u.n), passage: tx.text.join(' '), passageLang: 'en', answer: fields.map(f => `${f.label} ${f.answer}`).join('; ') };
  },
  // Writing: look at the picture, write the missing word of a sentence of the unit (the whole word)
  write(r, c) {
    const out = [];
    for (const { s: [en], unit } of r.shuffle(c.sent.slice())) {
      if (out.length >= 3) break;
      const toks = en.split(' '), idx = toks.findIndex(x => c.vocab.has(x.replace(/,$/, '').toLowerCase()) && /^[a-z]+,?$/.test(x));
      if (idx < 0) continue;
      const w = toks[idx].replace(/,$/, ''), word = c.words.find(x => x.en === w);
      if (!word || out.some(f => f.answer === w || f.emoji === word.emoji)) continue;
      out.push({ label: `${word.emoji} ${toks.map((x, i) => (i === idx ? '______' + (x.endsWith(',') ? ',' : '') : x)).join(' ')}${Q_START.test(en) ? '?' : '.'}`, answer: w, emoji: word.emoji, unit });
    }
    if (out.length < 2) return null;
    const fields = out.map(({ label, answer }) => ({ label, answer }));
    return { type: 'fields', points: 1, tag: 'Writing · Viết từ', prompt: 'Nhìn tranh, viết từ còn thiếu vào câu:', big: true, fields, answer: fields.map(f => f.answer).join('; ') };
  },
  // Speaking: read two short sentences of the units aloud (🎤); the machine hears them, else a parent marks it
  speak(r, c) {
    const lines = [];
    for (const { s: [en, emoji, vi] } of r.shuffle(c.sent.slice())) {
      const n = en.split(' ').length;
      if (lines.length >= 2 || n < 3 || n > 7 || !/^[A-Za-z ,']+$/.test(en) || lines.some(x => x.s.startsWith(en.split(' ')[0] + ' '))) continue;
      lines.push({ s: en + ((/[?!]$/.exec(String(vi).trim()) || ['.'])[0]), emoji });
    }
    if (lines.length < 2) return null;
    return { type: 'speak', points: 1, tag: 'Speaking · Đọc to', prompt: 'Đọc to hai câu này: nhấn giữ 🎤 trong lúc đọc từng câu.', lines, answer: lines.map(x => x.s).join(' / ') };
  },
  // put the words in order
  order(r, c) {
    while (c.sent.length) {
      const { s: [en, , vi], unit } = c.sent.pop();
      if (en.includes(',')) continue;
      const toks = en.split(' ');
      if (toks.length < 3 || toks.length > 7) continue;
      // the capital of the first word would give the answer away: small letters on the cards, a capital on every option
      if (!/^I('|$)/.test(toks[0]) && !NAMES().has(toks[0])) toks[0] = toks[0][0].toLowerCase() + toks[0].slice(1);
      const end = Q_START.test(en) ? '?' : '.', cap = x => x[0].toUpperCase() + x.slice(1), right = cap(toks.join(' ')) + end;
      const wrongs = []; for (let i = 0; i < 12 && wrongs.length < 3; i++) { const x = cap(r.shuffle(toks.slice()).join(' ')) + end; if (x !== right && !wrongs.includes(x)) wrongs.push(x); }
      if (wrongs.length < 2) continue;
      return choice(r, `Sắp xếp thành câu đúng (${vi}):\n${r.shuffle(toks.slice()).join(' / ')}`, right, wrongs, { tag: `${unitName(unit)} · Sắp xếp câu` });
    }
    return null;
  },
  // join each question to its answer
  qa(r, c) {
    // two questions that open the same way ("How old is he?", "How old is your brother?") could swap answers: one of them only
    const ps = []; for (const p of r.shuffle(c.qa)) if (!ps.some(x => x.a === p.a || x.q === p.q || x.open === p.open || x.a.split(' ')[0] === p.a.split(' ')[0] && x.open.split(' ')[0] === p.open.split(' ')[0])) ps.push(p);
    if (ps.length < 3) return null;
    const fields = ps.slice(0, 3).map(p => ({ label: p.q, answer: p.a }));
    return { type: 'fields', match: true, points: 1, tag: 'Hỏi – đáp', prompt: 'Nối câu hỏi với câu trả lời đúng:', fields, right: r.shuffle(fields.map(f => f.answer)), answer: fields.map(f => `${f.label} → ${f.answer}`).join('; ') };
  },
};
// mid-term 10 questions, end of term 12; the order goes from easy (pictures) to harder (sentences)
const EN_PLAN = {
  // Listening, then Reading (pictures, yes / no, a short text), then Writing (letters, words, sentences); end of term: Speaking last
  mid: ['listen', 'listen', 'pic', 'join', 'yesno', 'read', 'letters', 'write', 'gap', 'order'],
  end: ['listen', 'listen', 'pic', 'join', 'yesno', 'read', 'letters', 'write', 'gap', 'order', 'qa', 'speak'],
};
const EN_SPARE = ['pic', 'gap', 'listen', 'first', 'odd'];
function enTest(r, ctx) {
  const units = enUnits(ctx);
  const words = units.flatMap(u => u.words.map(([en, vi, emoji]) => ({ en, vi, emoji, unit: u.n })));
  const once = words.filter((w, i) => words.findIndex(x => x.en === w.en) === i);
  let pool = r.shuffle(once.slice());
  const c = {
    units, words, vocab: new Set(words.map(w => w.en)), qa: qaPairs(units),
    sent: r.shuffle(units.flatMap(u => (UNIT_SENTENCES[u.n] || []).map(s => ({ s, unit: u.n })))),
    take: () => { if (!pool.length) pool = r.shuffle(once.slice()); return pool.pop(); },
  };
  const qs = [];
  for (const k of EN_PLAN[ctx.end ? 'end' : 'mid']) {
    const q = EN_KINDS[k](r, c) || EN_KINDS[r.pick(EN_SPARE)](r, c) || EN_KINDS.pic(r, c);
    if (q) qs.push(q);
  }
  return { questions: qs };
}

// ───── topic tests ─────
// Which subjects have a test per topic (enough questions of their own), and which topics: not the term reviews
export const topicTestable = (gid, sid, tp) => (sid === 'ta' || (sid === 'toan' && gid === 2)) && !!tp.lessons?.length && !tp.soon && !/^Ôn tập/.test(tp.name?.[0] || '');

// ───── one test ─────
// spec: { grade, subject: 'toan' | 'tv' | 'ta', term: 1 | 2, end: bool }
export function makeTest(spec, seed = Math.floor(Math.random() * 2 ** 31)) {
  const r = rng(seed);
  const s = subjectOf(spec.grade, spec.subject);
  const terms = s.topics.filter(tp => tp.term === spec.term);
  // a topic test (English): only that topic, the length of a mid-term test
  const T = spec.topic || (spec.end ? Math.max(...terms.map(tp => tp.n)) : gradeById(spec.grade).mid[spec.subject][spec.term - 1]);
  const ctx = { grade: spec.grade, term: spec.term, end: spec.end, T, from: spec.topic || 0 };
  const made = spec.subject === 'toan' ? (spec.grade === 3 ? math3Test(r, ctx) : mathTest(r, ctx)) : spec.subject === 'tv' ? tvTest(r, ctx) : enTest(r, ctx);
  made.questions.forEach((q, i) => { q.number = i + 1; });
  return { ...made, seed };
}
