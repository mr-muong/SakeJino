// Mini-game 'math3' (grade 3 maths, chủ đề 3–16): one quiz game with many small kinds of question, each drawn with a
// little picture (an equation, a bar model, a segment, a rectangle, a thermometer, a data table…). The kid picks the answer.
// Our own questions, written fresh from templates (no textbook exercise is copied).
// gen: { modes: [...], rounds }  — the rounds go through `modes` in turn. Modes:
//   shapes   : mid (midpoint), circle (radius / diameter), angle (right or not), shape (name a shape), solid (faces, edges, corners)
//   ×, : to 100 : mul21, times (gấp lên), less (giảm đi), rem (chia có dư), div21, twostep (two-step word problem)
//   units    : mm, g, ml, temp (thermometer), unit (which unit fits)
//   to 1 000 : mul31, div31, expr (value of an expression), ratio (số lớn gấp mấy lần số bé)
//   to 10 000: read4, place4, cmp4, roman, round4, add4, sub4, mul41, div41
//   perimeter / area: peri, area
//   to 100 000: read5, place5, cmp5, round5, add5, sub5, mul51, div51
//   clock / money: months, money, change
//   data     : table (read a data table), chance (certain / possible / impossible)
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

// ───── numbers in words (to 100 000) ─────
const W = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const two = x => {
  const t = Math.floor(x / 10), o = x % 10;
  if (t === 0) return W[o];
  if (t === 1) return 'mười' + (o ? ' ' + (o === 5 ? 'lăm' : W[o]) : '');
  return `${W[t]} mươi` + (o ? ' ' + (o === 1 ? 'mốt' : o === 4 ? 'tư' : o === 5 ? 'lăm' : W[o]) : '');
};
// 0..999; `inside` = there is a thousands part before it ("hai nghìn không trăm linh năm")
const three = (n, inside) => {
  const h = Math.floor(n / 100), rest = n % 100;
  if (!inside && h === 0) return two(rest);
  const head = `${W[h]} trăm`;
  if (!rest) return head;
  return `${head} ${rest < 10 ? 'linh ' + W[rest] : two(rest)}`;
};
export function readNum(n) {
  if (n === 100000) return 'một trăm nghìn';
  const th = Math.floor(n / 1000), rest = n % 1000;
  if (!th) return three(rest, false);
  return `${three(th, false)} nghìn` + (rest ? ' ' + three(rest, true) : '');
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');   // 12 345, the way the books write it
const nb = n => fmt(n).replace(/ /g, '\u00a0');   // 12 345 kept on one line
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
const roundTo = (n, k) => Math.floor((n + k / 2) / k) * k;

// ───── pictures ─────
const eq = s => `<div class="m3-eq">${String(s).split(' ').map(p => `<span class="${p === '?' ? 'q' : ''}">${p}</span>`).join(' ')}</div>`;
const story = s => `<div class="m3-story">${s}</div>`;
const bars = (a, times, lbl) => `<div class="m3-bars"><div><b>${lbl[0]}</b><span class="seg">${a}</span></div>
  <div><b>${lbl[1]}</b>${Array.from({ length: times }, () => `<span class="seg">${a}</span>`).join('')}</div></div>`;
const seg = (len, mid) => `<svg class="m3-svg" viewBox="0 0 240 60"><line x1="20" y1="30" x2="220" y2="30" stroke="#334" stroke-width="4"/>
  <circle cx="20" cy="30" r="5"/><circle cx="220" cy="30" r="5"/>${mid ? '<circle cx="120" cy="30" r="6" fill="#e11d48"/><text x="114" y="18">M</text>' : ''}
  <text x="10" y="56">A</text><text x="214" y="56">B</text><text x="96" y="56" class="m3-len">${len} cm</text></svg>`;
const circle = (lbl, v) => `<svg class="m3-svg" viewBox="0 0 200 140"><circle cx="100" cy="70" r="58" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/>
  <circle cx="100" cy="70" r="4"/><text x="92" y="90">O</text>${lbl === 'r'
    ? '<line x1="100" y1="70" x2="158" y2="70" stroke="#e11d48" stroke-width="3"/>'
    : '<line x1="42" y1="70" x2="158" y2="70" stroke="#e11d48" stroke-width="3"/>'}<text x="${lbl === 'r' ? 112 : 70}" y="62" class="m3-len">${v} cm</text></svg>`;
const angle = (deg) => { const a = deg * Math.PI / 180, x = 60 + 120 * Math.cos(a), y = 120 - 120 * Math.sin(a);
  return `<svg class="m3-svg" viewBox="0 0 220 140"><polyline points="${x.toFixed(0)},${y.toFixed(0)} 60,120 190,120" fill="none" stroke="#334" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="120" r="5" fill="#e11d48"/></svg>`; };
const SHAPES = {
  vuong: ['hình vuông', 'a square', '40,20 120,20 120,100 40,100'],
  cn: ['hình chữ nhật', 'a rectangle', '20,30 180,30 180,100 20,100'],
  tg: ['hình tam giác', 'a triangle', '100,15 180,110 25,110'],
  tug: ['hình tứ giác', 'a quadrilateral', '30,40 150,15 185,105 55,110'],
  tron: ['hình tròn', 'a circle', null],
};
const shapeSvg = k => `<svg class="m3-svg" viewBox="0 0 200 125">${SHAPES[k][2] ? `<polygon points="${SHAPES[k][2]}" fill="#fde68a" stroke="#b45309" stroke-width="4" stroke-linejoin="round"/>` : '<circle cx="100" cy="62" r="52" fill="#fde68a" stroke="#b45309" stroke-width="4"/>'}</svg>`;
const rect = (w, h, unit = 'cm') => { const k = Math.min(170 / w, 95 / h), W = Math.round(w * k), H = Math.round(h * k);   // drawn to scale: a square looks square
  return `<svg class="m3-svg" viewBox="0 0 240 150"><rect x="30" y="20" width="${W}" height="${H}" fill="#dcfce7" stroke="#15803d" stroke-width="4"/>
  <text x="${30 + W / 2 - 16}" y="${H + 42}" class="m3-len">${w} ${unit}</text><text x="${36 + W}" y="${20 + H / 2 + 6}" class="m3-len">${h} ${unit}</text></svg>`; };
const thermo = t => `<svg class="m3-svg m3-thermo" viewBox="0 0 120 200"><rect x="48" y="10" width="24" height="160" rx="12" fill="#fff" stroke="#334" stroke-width="3"/>
  ${[0, 10, 20, 30, 40].map(v => `<line x1="72" x2="84" y1="${160 - v * 3.5}" y2="${160 - v * 3.5}" stroke="#334" stroke-width="2"/><text x="88" y="${165 - v * 3.5}" font-size="13">${v}</text>`).join('')}
  <rect class="hg" x="54" y="${160 - t * 3.5}" width="12" height="${t * 3.5 + 12}"/><circle class="hg" cx="60" cy="178" r="16"/></svg>`;
const table = (title, rows) => `<table class="m3-table"><caption>${title}</caption><tr>${rows.map(r => `<th>${r[0]}</th>`).join('')}</tr><tr>${rows.map(r => `<td>${r[1]}</td>`).join('')}</tr></table>`;
const notes = list => `<div class="m3-notes">${list.map(n => `<span class="m3-note n${n}">${fmt(n)} đ</span>`).join('')}</div>`;

// ───── one round ─────
// q(pic, answer, wrongs, ask, why, log, { calc }) — calc = a JS sum whose value is the answer (checked by tools/kiem-tra-man.mjs)
function q(r, pic, answer, wrongs, ask, why, log, extra = {}) {
  const numeric = typeof answer === 'number';
  let opts;
  if (numeric) opts = numberOptions(r, answer, wrongs);
  else {
    const w = [...new Set(wrongs.map(String))].filter(x => x !== String(answer));
    const list = r.shuffle([String(answer), ...r.shuffle(w).slice(0, 3)]);
    opts = { options: list, answer: list.indexOf(String(answer)) };
  }
  return { pic, ...opts, value: answer, ask: Array.isArray(ask) ? ask : [ask, ask], why: Array.isArray(why) ? why : [why, why], log, ...extra };
}
const A = (vi, en) => [vi, en];
const NAMES = [['Lan', 'quả cam'], ['Minh', 'viên bi'], ['Hoa', 'bông hoa'], ['Nam', 'quyển vở'], ['Mai', 'cái kẹo'], ['An', 'con tem']];

export const MODES = {
  // ── Chủ đề 3: shapes ──
  mid: r => { const L = r.int(2, 12) * 2; return q(r, seg(L, true), L / 2, [L, L * 2, L / 2 + 1, L / 2 - 1], A('M là trung điểm của đoạn thẳng AB. Độ dài đoạn AM là bao nhiêu xăng-ti-mét?', 'M is the midpoint of AB. How many centimetres long is AM?'),
    A(`Trung điểm chia đoạn thẳng thành hai phần bằng nhau: ${L} : 2 = ${L / 2} cm.`, `The midpoint cuts the segment into two equal parts: ${L} : 2 = ${L / 2} cm.`), `AB = ${L} cm, AM = ${L / 2} cm`, { calc: `${L}/2` }); },
  circle: r => { const rr = r.int(2, 9), toD = r() < 0.5;
    return toD ? q(r, circle('r', rr), rr * 2, [rr, rr + 2, rr * 3, rr * 4], A('Bán kính hình tròn dài như hình. Đường kính dài bao nhiêu xăng-ti-mét?', 'The radius is shown. How many centimetres is the diameter?'),
      A(`Đường kính dài gấp 2 lần bán kính: ${rr} × 2 = ${rr * 2} cm.`, `The diameter is 2 times the radius: ${rr} × 2 = ${rr * 2} cm.`), `bán kính ${rr} → đường kính ${rr * 2}`, { calc: `${rr}*2` })
      : q(r, circle('d', rr * 2), rr, [rr * 2, rr * 4, rr + 1, rr - 1], A('Đường kính hình tròn dài như hình. Bán kính dài bao nhiêu xăng-ti-mét?', 'The diameter is shown. How many centimetres is the radius?'),
        A(`Bán kính bằng một nửa đường kính: ${rr * 2} : 2 = ${rr} cm.`, `The radius is half the diameter: ${rr * 2} : 2 = ${rr} cm.`), `đường kính ${rr * 2} → bán kính ${rr}`, { calc: `${rr * 2}/2` }); },
  angle: r => { const right = r() < 0.5, deg = right ? 90 : r.pick([40, 55, 120, 135, 150]);
    return q(r, angle(deg), right ? 'góc vuông' : 'góc không vuông', [right ? 'góc không vuông' : 'góc vuông'], A('Đây là góc vuông hay góc không vuông?', 'Is this a right angle or not?'),
      A('Dùng ê-ke đặt vào đỉnh góc: hai cạnh trùng hai cạnh ê-ke thì là góc vuông.', 'Put a set square on the corner: if both sides fit, it is a right angle.'), `góc ${deg}°`); },
  shape: r => { const k = r.pick(Object.keys(SHAPES)); return q(r, shapeSvg(k), SHAPES[k][0], Object.values(SHAPES).map(s => s[0]), A('Đây là hình gì?', 'What shape is this?'),
    A('Đếm số cạnh, số góc vuông: hình vuông có 4 cạnh bằng nhau, hình chữ nhật có 4 góc vuông và 2 cạnh dài bằng nhau.', 'Count the sides and right angles: a square has 4 equal sides, a rectangle has 4 right angles.'), SHAPES[k][0]); },
  solid: r => { const [what, n] = r.pick([['mặt', 6], ['đỉnh', 8], ['cạnh', 12]]), box = r() < 0.5 ? ['khối lập phương', '🧊'] : ['khối hộp chữ nhật', '📦'];
    return q(r, `<div class="m3-big">${box[1]}</div>`, n, [6, 8, 12, 4, 10].filter(x => x !== n), A(`${box[0][0].toUpperCase() + box[0].slice(1)} có bao nhiêu ${what}?`, `How many ${what === 'mặt' ? 'faces' : what === 'đỉnh' ? 'corners' : 'edges'} does it have?`),
      A('Khối lập phương và khối hộp chữ nhật đều có 6 mặt, 8 đỉnh, 12 cạnh.', 'A cube and a cuboid both have 6 faces, 8 corners and 12 edges.'), `${box[0]}: ${n} ${what}`); },

  // ── Chủ đề 4: × and : within 100 ──
  mul21: r => { const b = r.int(2, 6), a = r.int(11, Math.floor(99 / b)); return q(r, eq(`${a} × ${b} = ?`), a * b, [a * b + 10, a * b - 10, a * b + b, a * b - 1, a + b],
    A('Tính: kết quả là bao nhiêu?', 'Work it out: what is the answer?'), A(`Nhân lần lượt từ hàng đơn vị: ${a} × ${b} = ${a * b}.`, `Multiply the ones first, then the tens: ${a} × ${b} = ${a * b}.`), `${a} × ${b} = ${a * b}`, { calc: `${a}*${b}` }); },
  times: r => { const a = r.int(2, 12), k = r.int(2, 6); return q(r, bars(a, k, ['Số đã cho', `Gấp ${k} lần`]), a * k, [a + k, a * k + a, a * k - a, a * (k + 1)],
    A(`${a} gấp lên ${k} lần được bao nhiêu?`, `${a} made ${k} times bigger is?`), A(`Muốn gấp một số lên nhiều lần, ta nhân số đó với số lần: ${a} × ${k} = ${a * k}.`, `To make a number k times bigger, multiply: ${a} × ${k} = ${a * k}.`), `${a} gấp ${k} lần = ${a * k}`, { calc: `${a}*${k}` }); },
  less: r => { const k = r.int(2, 6), a = r.int(2, 12) * k; return q(r, bars(a / k, k, [`Giảm ${k} lần`, 'Số đã cho']), a / k, [a - k, a / k + 1, a / k + k, a * k].filter(x => x > 0),
    A(`${a} giảm đi ${k} lần được bao nhiêu?`, `${a} made ${k} times smaller is?`), A(`Muốn giảm một số đi nhiều lần, ta chia số đó cho số lần: ${a} : ${k} = ${a / k}.`, `To make a number k times smaller, divide: ${a} : ${k} = ${a / k}.`), `${a} giảm ${k} lần = ${a / k}`, { calc: `${a}/${k}` }); },
  rem: r => { const b = r.int(2, 9), k = r.int(2, 9), d = r.int(1, b - 1), a = b * k + d;
    const ans = `${k}, dư ${d}`; return q(r, eq(`${a} : ${b} = ?`), ans, [`${k}, dư ${d + 1}`, `${k + 1}, dư ${d}`, `${k - 1}, dư ${d + b}`, `${k}`],
      A('Phép chia này được bao nhiêu, dư bao nhiêu?', 'What is the answer and the remainder?'), A(`${k} × ${b} = ${b * k}, ${a} − ${b * k} = ${d}. Số dư (${d}) phải bé hơn số chia (${b}).`, `${k} × ${b} = ${b * k}, ${a} − ${b * k} = ${d}. The remainder must be smaller than ${b}.`), `${a} : ${b} = ${k} dư ${d}`); },
  div21: r => { const b = r.int(2, 6), k = r.int(11, Math.floor(99 / b)), a = b * k; return q(r, eq(`${a} : ${b} = ?`), k, [k + 1, k - 1, k + 10, k - 10, a - b],
    A('Tính: kết quả là bao nhiêu?', 'Work it out: what is the answer?'), A(`Chia lần lượt từ hàng chục: ${a} : ${b} = ${k}. Thử lại: ${k} × ${b} = ${a}.`, `Divide the tens first: ${a} : ${b} = ${k}. Check: ${k} × ${b} = ${a}.`), `${a} : ${b} = ${k}`, { calc: `${a}/${b}` }); },
  twostep: r => { const [who, thing] = r.pick(NAMES), t = r.int(0, 2);
    if (t === 0) { const a = r.int(12, 40), b = r.int(3, 9), c = a + b; return q(r, story(`${who} có ${a} ${thing}. Bạn của ${who} có nhiều hơn ${who} ${b} ${thing}. Hỏi cả hai bạn có bao nhiêu ${thing}?`), a + c, [c, a + b, a + c + b, a + c - 10],
      A('Cả hai bạn có bao nhiêu?', 'How many do they have together?'), A(`Bước 1: ${a} + ${b} = ${c}. Bước 2: ${a} + ${c} = ${a + c}.`, `Step 1: ${a} + ${b} = ${c}. Step 2: ${a} + ${c} = ${a + c}.`), `hai bước: ${a}+${b}, ${a}+${c}`, { calc: `${a}+(${a}+${b})` }); }
    if (t === 1) { const n = r.int(3, 6), each = r.int(4, 9), give = r.int(2, n * each - 5); return q(r, story(`Có ${n} hộp, mỗi hộp có ${each} ${thing}. ${who} cho bạn ${give} ${thing}. Hỏi còn lại bao nhiêu ${thing}?`), n * each - give, [n * each, n * each + give, n + each - give, n * each - give + 1].filter(x => x > 0),
      A('Còn lại bao nhiêu?', 'How many are left?'), A(`Bước 1: ${n} × ${each} = ${n * each}. Bước 2: ${n * each} − ${give} = ${n * each - give}.`, `Step 1: ${n} × ${each} = ${n * each}. Step 2: ${n * each} − ${give} = ${n * each - give}.`), `hai bước: ${n}×${each}−${give}`, { calc: `${n}*${each}-${give}` }); }
    const k = r.int(2, 5), a = r.int(3, 12), b = a * k; return q(r, story(`Rổ thứ nhất có ${a} ${thing}. Rổ thứ hai có số ${thing} gấp ${k} lần rổ thứ nhất. Hỏi cả hai rổ có bao nhiêu ${thing}?`), a + b, [b, a * k + k, a + b + a, a + k],
      A('Cả hai rổ có bao nhiêu?', 'How many in both baskets?'), A(`Bước 1: ${a} × ${k} = ${b}. Bước 2: ${a} + ${b} = ${a + b}.`, `Step 1: ${a} × ${k} = ${b}. Step 2: ${a} + ${b} = ${a + b}.`), `hai bước: ${a}×${k}+${a}`, { calc: `${a}+${a}*${k}` }); },

  // ── Chủ đề 5: mm, g, ml, °C ──
  mm: r => { const c = r.int(1, 9), back = r() < 0.5; return back ? q(r, eq(`${c} cm = ? mm`), c * 10, [c, c * 100, c + 10, c * 10 + 1], A('Số nào thay cho dấu ?', 'Which number goes in place of ?'), A(`1 cm = 10 mm, nên ${c} cm = ${c * 10} mm.`, `1 cm = 10 mm, so ${c} cm = ${c * 10} mm.`), `${c} cm = ${c * 10} mm`, { calc: `${c}*10` })
    : q(r, eq(`${c * 10} mm = ? cm`), c, [c * 10, c * 100, c + 1, c + 10], A('Số nào thay cho dấu ?', 'Which number goes in place of ?'), A(`10 mm = 1 cm, nên ${c * 10} mm = ${c} cm.`, `10 mm = 1 cm, so ${c * 10} mm = ${c} cm.`), `${c * 10} mm = ${c} cm`, { calc: `${c * 10}/10` }); },
  g: r => { const t = r.int(0, 1); if (t) { const k = r.int(1, 5); return q(r, eq(`${k} kg = ? g`), k * 1000, [k * 100, k * 10, k * 1000 + 100, k + 1000], A('Số nào thay cho dấu ?', 'Which number goes in place of ?'), A(`1 kg = 1000 g, nên ${k} kg = ${k * 1000} g.`, `1 kg = 1000 g, so ${k} kg = ${k * 1000} g.`), `${k} kg = ${k * 1000} g`, { calc: `${k}*1000` }); }
    const a = r.int(1, 9) * 100, b = r.int(1, 9) * 50; return q(r, eq(`${a} g + ${b} g = ? g`), a + b, [a + b + 100, a + b - 50, a + b + 10, a * b / 100].filter(x => x > 0), A('Tính:', 'Work it out:'), A(`${a} + ${b} = ${a + b}, nhớ viết đơn vị g.`, `${a} + ${b} = ${a + b}, then write g.`), `${a} g + ${b} g = ${a + b} g`, { calc: `${a}+${b}` }); },
  ml: r => { const t = r.int(0, 1); if (t) { const k = r.int(1, 5); return q(r, eq(`${k} l = ? ml`), k * 1000, [k * 100, k * 10, k * 1000 + 100], A('Số nào thay cho dấu ?', 'Which number goes in place of ?'), A(`1 l = 1000 ml, nên ${k} l = ${k * 1000} ml.`, `1 l = 1000 ml, so ${k} l = ${k * 1000} ml.`), `${k} l = ${k * 1000} ml`, { calc: `${k}*1000` }); }
    const cup = r.pick([100, 200, 250]), n = r.int(2, 4); return q(r, story(`Mỗi cốc chứa ${cup} ml nước. Rót đầy ${n} cốc thì cần bao nhiêu mi-li-lít nước?`), cup * n, [cup + n, cup * (n + 1), cup * n + 100, cup * n - 50], A('Cần bao nhiêu mi-li-lít?', 'How many millilitres?'), A(`${cup} × ${n} = ${cup * n} (ml).`, `${cup} × ${n} = ${cup * n} (ml).`), `${n} cốc × ${cup} ml`, { calc: `${cup}*${n}` }); },
  temp: r => { const t = r.pick([5, 10, 15, 20, 25, 30, 35]); return q(r, thermo(t), `${t} °C`, [t + 5, t - 5, t + 10, t * 2].filter(x => x > 0 && x <= 40).map(x => `${x} °C`), A('Nhiệt kế chỉ bao nhiêu độ C?', 'What temperature does it show?'),
    A('Nhìn đỉnh cột đỏ rồi đọc số ở vạch ngang bên cạnh; mỗi vạch nhỏ là 5 °C.', 'Look at the top of the red column and read the mark beside it; each step is 5 °C.'), `nhiệt kế ${t} °C`); },
  unit: r => { const [s, u, all] = r.pick([['Cây bút chì dài 15 …', 'cm', ['mm', 'cm', 'm', 'km']], ['Con kiến dài khoảng 5 …', 'mm', ['mm', 'cm', 'm', 'km']], ['Quả trứng gà nặng khoảng 50 …', 'g', ['g', 'kg', 'ml', 'l']], ['Bao gạo nặng 25 …', 'kg', ['g', 'kg', 'ml', 'l']],
    ['Lọ thuốc nhỏ mắt chứa 10 …', 'ml', ['ml', 'l', 'g', 'kg']], ['Can nước chứa 5 …', 'l', ['ml', 'l', 'g', 'kg']], ['Nhiệt độ cơ thể người khoảng 37 …', '°C', ['°C', 'cm', 'g', 'ml']], ['Quãng đường từ nhà em đến biển dài 30 …', 'km', ['mm', 'cm', 'm', 'km']]]);
    return q(r, story(s), u, all, A('Chọn đơn vị đo thích hợp cho chỗ chấm.', 'Pick the right unit for the gap.'), A('Nghĩ xem vật ấy to hay nhỏ, nặng hay nhẹ, rồi chọn đơn vị cho hợp.', 'Think how big or heavy it is, then pick the unit that fits.'), s.replace('…', u)); },

  // ── Chủ đề 6: × and : within 1 000, expressions ──
  mul31: r => { const b = r.int(2, 5), a = r.int(101, Math.floor(999 / b)); return q(r, eq(`${a} × ${b} = ?`), a * b, [a * b + 10, a * b - 10, a * b + 100, a * b - b], A('Tính: kết quả là bao nhiêu?', 'Work it out: what is the answer?'), A(`Nhân từ hàng đơn vị sang trái, nhớ sang hàng bên trái: ${a} × ${b} = ${a * b}.`, `Multiply from the ones to the left, carrying over: ${a} × ${b} = ${a * b}.`), `${a} × ${b} = ${a * b}`, { calc: `${a}*${b}` }); },
  div31: r => { const b = r.int(2, 9), k = r.int(Math.ceil(100 / b), Math.floor(999 / b)), a = b * k; return q(r, eq(`${a} : ${b} = ?`), k, [k + 1, k - 1, k + 10, k - 10, k + 100], A('Tính: kết quả là bao nhiêu?', 'Work it out: what is the answer?'), A(`Chia từ hàng trăm: ${a} : ${b} = ${k}. Thử lại: ${k} × ${b} = ${a}.`, `Divide from the hundreds: ${a} : ${b} = ${k}. Check: ${k} × ${b} = ${a}.`), `${a} : ${b} = ${k}`, { calc: `${a}/${b}` }); },
  expr: r => { const t = r.int(0, 3);
    if (t === 0) { const a = r.int(10, 90), b = r.int(2, 9), c = r.int(2, 9); return q(r, eq(`${a} + ${b} × ${c} = ?`), a + b * c, [(a + b) * c, a + b + c, a + b * c + 10, a * b + c], A('Tính giá trị của biểu thức:', 'Work out the value:'), A(`Nhân, chia trước; cộng, trừ sau: ${b} × ${c} = ${b * c}, ${a} + ${b * c} = ${a + b * c}.`, `Multiply first, then add: ${b} × ${c} = ${b * c}, ${a} + ${b * c} = ${a + b * c}.`), `${a}+${b}×${c}`, { calc: `${a}+${b}*${c}` }); }
    if (t === 1) { const a = r.int(2, 20), b = r.int(2, 20), c = r.int(2, 6); return q(r, eq(`( ${a} + ${b} ) × ${c} = ?`), (a + b) * c, [a + b * c, (a + b) * c + c, a * c + b, (a + b) * (c + 1)], A('Tính giá trị của biểu thức:', 'Work out the value:'), A(`Trong ngoặc làm trước: ${a} + ${b} = ${a + b}, rồi ${a + b} × ${c} = ${(a + b) * c}.`, `Brackets first: ${a} + ${b} = ${a + b}, then × ${c} = ${(a + b) * c}.`), `(${a}+${b})×${c}`, { calc: `(${a}+${b})*${c}` }); }
    if (t === 2) { const c = r.int(2, 9), k = r.int(2, 9), a = r.int(c * k + 5, 99); return q(r, eq(`${a} − ${c * k} : ${c} = ?`), a - k, [(a - c * k) / c, a - k + 1, a - c * k, a + k].filter(x => Number.isInteger(x) && x > 0), A('Tính giá trị của biểu thức:', 'Work out the value:'), A(`Chia trước: ${c * k} : ${c} = ${k}, rồi ${a} − ${k} = ${a - k}.`, `Divide first: ${c * k} : ${c} = ${k}, then ${a} − ${k} = ${a - k}.`), `${a}−${c * k}:${c}`, { calc: `${a}-${c * k}/${c}` }); }
    const a = r.int(20, 90), b = r.int(5, 40), c = r.int(5, 30); if (a - b + c <= 0 || b >= a) return null; return q(r, eq(`${a} − ${b} + ${c} = ?`), a - b + c, [a - (b + c), a + b - c, a - b + c + 10, a - b].filter(x => x > 0), A('Tính giá trị của biểu thức:', 'Work out the value:'), A(`Chỉ có cộng, trừ thì tính từ trái sang phải: ${a} − ${b} = ${a - b}, ${a - b} + ${c} = ${a - b + c}.`, `Only + and −: left to right: ${a} − ${b} = ${a - b}, then + ${c} = ${a - b + c}.`), `${a}−${b}+${c}`, { calc: `${a}-${b}+${c}` }); },
  ratio: r => { const b = r.int(2, 9), k = r.int(2, 9), a = b * k; return q(r, bars(b, k, ['Số bé', 'Số lớn']), k, [k + 1, k - 1, a - b, a + b].filter(x => x > 0), A(`Số lớn là ${a}, số bé là ${b}. Số lớn gấp mấy lần số bé?`, `The big number is ${a}, the small one ${b}. How many times bigger?`),
    A(`Lấy số lớn chia cho số bé: ${a} : ${b} = ${k} (lần).`, `Divide the big number by the small one: ${a} : ${b} = ${k}.`), `${a} gấp ${b} ${k} lần`, { calc: `${a}/${b}` }); },

  // ── Chủ đề 8 & 11: numbers to 10 000 and 100 000 ──
  read4: r => readN(r, 1001, 9999), read5: r => readN(r, 10001, 99999),
  place4: r => placeN(r, 4), place5: r => placeN(r, 5),
  cmp4: r => cmpN(r, 1000, 9999), cmp5: r => cmpN(r, 10000, 99999),
  round4: r => roundN(r, [10, 100], 1000, 9999), round5: r => roundN(r, [1000, 10000], 10000, 99999),
  roman: r => { const n = r.int(1, 20), toRoman = r() < 0.5;
    return toRoman ? q(r, eq(`${n} = ?`), ROMAN[n], [ROMAN[n - 1], ROMAN[n + 1], ROMAN[(n + 5) % 20 + 1], ROMAN[(n + 9) % 20 + 1]].filter(Boolean), A('Viết số này bằng chữ số La Mã:', 'Write it in Roman numerals:'),
      A('I = 1, V = 5, X = 10. Chữ số bé đứng trước chữ số lớn thì trừ (IV = 4, IX = 9), đứng sau thì cộng (VI = 6).', 'I = 1, V = 5, X = 10. A small one before a big one takes away (IV = 4), after it adds (VI = 6).'), `${n} = ${ROMAN[n]}`)
      : q(r, `<div class="m3-eq">${ROMAN[n]}</div>`, n, [n + 1, n - 1, n + 2, n + 10, n - 10 > 0 ? n - 10 : n + 5], A('Chữ số La Mã này là số mấy?', 'Which number is this?'),
        A('I = 1, V = 5, X = 10. Chữ số bé đứng trước chữ số lớn thì trừ (IV = 4, IX = 9), đứng sau thì cộng (VI = 6).', 'I = 1, V = 5, X = 10. A small one before a big one takes away (IV = 4), after it adds (VI = 6).'), `${ROMAN[n]} = ${n}`); },
  add4: r => addSub(r, '+', 1000, 9999), sub4: r => addSub(r, '−', 1000, 9999), add5: r => addSub(r, '+', 10000, 99999), sub5: r => addSub(r, '−', 10000, 99999),
  mul41: r => mulBig(r, 1000, 9999), mul51: r => mulBig(r, 10000, 99999),
  div41: r => divBig(r, 1000, 9999), div51: r => divBig(r, 10000, 99999),

  // ── Chủ đề 9: perimeter and area ──
  peri: r => { const t = r.int(0, 3);
    if (t === 0) { const a = r.int(3, 12), b = r.int(2, a - 1); return q(r, rect(a, b), (a + b) * 2, [a + b, a * b, (a + b) * 2 + 2, a * 2 + b], A('Chu vi hình chữ nhật là bao nhiêu xăng-ti-mét?', 'What is the perimeter of the rectangle in cm?'), A(`Chu vi hình chữ nhật = (dài + rộng) × 2 = (${a} + ${b}) × 2 = ${(a + b) * 2} cm.`, `Perimeter = (length + width) × 2 = (${a} + ${b}) × 2 = ${(a + b) * 2} cm.`), `chu vi HCN ${a}×${b}`, { calc: `(${a}+${b})*2` }); }
    if (t === 1) { const a = r.int(2, 12); return q(r, rect(a, a), a * 4, [a * a, a * 2, a + 4, a * 4 + 4].filter(x => x !== a * 4), A('Chu vi hình vuông là bao nhiêu xăng-ti-mét?', 'What is the perimeter of the square in cm?'), A(`Chu vi hình vuông = cạnh × 4 = ${a} × 4 = ${a * 4} cm.`, `Perimeter of a square = side × 4 = ${a} × 4 = ${a * 4} cm.`), `chu vi HV ${a}`, { calc: `${a}*4` }); }
    const s = Array.from({ length: t === 2 ? 3 : 4 }, () => r.int(3, 15)), p = s.reduce((x, y) => x + y, 0);
    if (Math.max(...s) * 2 >= p) return null;   // no such shape: the longest side must be shorter than the others together
    return q(r, story(`Hình ${t === 2 ? 'tam giác ABC' : 'tứ giác ABCD'} có các cạnh dài ${s.map(x => x + ' cm').join(', ')}.`), p, [p + 1, p - 1, p + 10, s[0] * s.length], A('Chu vi của hình là bao nhiêu xăng-ti-mét?', 'What is the perimeter in cm?'), A(`Chu vi là tổng độ dài các cạnh: ${s.join(' + ')} = ${p} cm.`, `The perimeter is the sum of the sides: ${s.join(' + ')} = ${p} cm.`), `chu vi ${s.join('+')}`, { calc: s.join('+') }); },
  area: r => { const sq = r() < 0.4, a = r.int(2, 12), b = sq ? a : r.int(2, a - 1 || 1); if (!sq && b >= a) return null;
    return q(r, rect(a, b), `${a * b} cm²`, [(a + b) * 2, a + b, a * b + a, a * b - b].filter(x => x > 0 && x !== a * b).map(x => `${x} cm²`), A(`Diện tích ${sq ? 'hình vuông' : 'hình chữ nhật'} là bao nhiêu?`, `What is the area of the ${sq ? 'square' : 'rectangle'}?`),
      A(sq ? `Diện tích hình vuông = cạnh × cạnh = ${a} × ${a} = ${a * a} cm².` : `Diện tích hình chữ nhật = dài × rộng = ${a} × ${b} = ${a * b} cm².`, sq ? `Area of a square = side × side = ${a * a} cm².` : `Area = length × width = ${a} × ${b} = ${a * b} cm².`), `diện tích ${a}×${b}`); },

  // ── Chủ đề 13: months, money ──
  months: r => { const m = r.int(1, 12), d = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    return q(r, `<div class="m3-big">📅</div>`, m === 2 ? '28 hoặc 29 ngày' : `${d} ngày`, ['30 ngày', '31 ngày', '28 hoặc 29 ngày', '32 ngày'], A(`Tháng ${m} có bao nhiêu ngày?`, `How many days are there in month ${m}?`),
      A('Nắm tay đếm: đốt lồi là tháng 31 ngày, chỗ lõm là tháng 30 ngày; tháng 2 có 28 hoặc 29 ngày.', 'Count on your knuckles: a knuckle is a 31-day month, a dip a 30-day month; February has 28 or 29 days.'), `tháng ${m}: ${d}`); },
  money: r => { const pool = [1000, 2000, 5000, 10000, 20000, 50000], list = r.shuffle(pool).slice(0, r.int(2, 3)).sort((a, b) => b - a), s = list.reduce((a, b) => a + b, 0);
    return q(r, notes(list), `${fmt(s)} đồng`, [s + 1000, s - 1000, s + 10000, s * 2].filter(x => x > 0).map(x => `${fmt(x)} đồng`), A('Có tất cả bao nhiêu tiền?', 'How much money is there in all?'), A(`Cộng các tờ tiền: ${list.map(fmt).join(' + ')} = ${fmt(s)} đồng.`, `Add the notes: ${list.map(fmt).join(' + ')} = ${fmt(s)} dong.`), `tiền ${list.join('+')}`); },
  change: r => { const price = r.int(2, 18) * 1000, paid = price <= 10000 ? 10000 : 20000;
    return q(r, story(`Em mua một món đồ giá ${fmt(price)} đồng và đưa cô bán hàng tờ ${fmt(paid)} đồng.`), `${fmt(paid - price)} đồng`, [paid - price + 1000, paid - price - 1000, price, paid].filter(x => x > 0 && x !== paid - price).map(x => `${fmt(x)} đồng`),
      A('Cô bán hàng trả lại em bao nhiêu tiền?', 'How much change do you get?'), A(`${fmt(paid)} − ${fmt(price)} = ${fmt(paid - price)} đồng.`, `${fmt(paid)} − ${fmt(price)} = ${fmt(paid - price)} dong.`), `trả lại ${paid}-${price}`); },

  // ── Chủ đề 15: data ──
  table: r => { const kinds = r.pick([['Số bạn thích mỗi loại quả', ['🍎 Táo', '🍌 Chuối', '🍊 Cam', '🍉 Dưa hấu']], ['Số cây lớp 3A trồng được', ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm']], ['Số sách mỗi tổ quyên góp', ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4']]]);
    const vals = []; while (vals.length < 4) { const v = r.int(3, 25); if (!vals.includes(v)) vals.push(v); }
    const rows = kinds[1].map((k, i) => [k, vals[i]]), t = r.int(0, 3), max = Math.max(...vals), min = Math.min(...vals), sum = vals.reduce((a, b) => a + b, 0);
    if (t === 0) return q(r, table(kinds[0], rows), rows.find(x => x[1] === max)[0], rows.map(x => x[0]), A('Cột nào có số lớn nhất?', 'Which one has the biggest number?'), A('So sánh các số trong hàng dưới để tìm số lớn nhất.', 'Compare the numbers in the bottom row.'), `bảng: nhiều nhất ${max}`);
    if (t === 1) return q(r, table(kinds[0], rows), rows.find(x => x[1] === min)[0], rows.map(x => x[0]), A('Cột nào có số bé nhất?', 'Which one has the smallest number?'), A('So sánh các số trong hàng dưới để tìm số bé nhất.', 'Compare the numbers in the bottom row.'), `bảng: ít nhất ${min}`);
    if (t === 2) return q(r, table(kinds[0], rows), max - min, [max + min, max - min + 1, max, min], A('Số lớn nhất hơn số bé nhất bao nhiêu?', 'How much bigger is the biggest than the smallest?'), A(`${max} − ${min} = ${max - min}.`, `${max} − ${min} = ${max - min}.`), `bảng: ${max}-${min}`, { calc: `${max}-${min}` });
    return q(r, table(kinds[0], rows), sum, [sum + 1, sum - 1, sum + 10, max * 4], A('Cộng tất cả các số trong bảng được bao nhiêu?', 'What do all the numbers add up to?'), A(`${vals.join(' + ')} = ${sum}.`, `${vals.join(' + ')} = ${sum}.`), `bảng: tổng ${sum}`, { calc: vals.join('+') }); },
  chance: r => { const red = r.int(0, 5), blue = red ? r.int(0, 4) : r.int(2, 5); if (!red && !blue) return null; const ask = r.pick(['đỏ', 'xanh']), has = ask === 'đỏ' ? red : blue, other = ask === 'đỏ' ? blue : red;
    const ans = !has ? 'không thể' : !other ? 'chắc chắn' : 'có thể';
    return q(r, `<div class="m3-big">${'🔴'.repeat(red)}${'🔵'.repeat(blue)}</div>`, ans, ['chắc chắn', 'có thể', 'không thể'], A(`Lấy ra 1 quả bóng (không nhìn). Lấy được quả màu ${ask} là việc…`, `Take one ball without looking. Getting a ${ask === 'đỏ' ? 'red' : 'blue'} one is…`),
      A('Hộp chỉ có màu ấy: chắc chắn. Có màu ấy và màu khác: có thể. Không có màu ấy: không thể.', 'Only that colour: certain. That colour and another: possible. None of it: impossible.').map((x, i) => `${x} ${i ? `Here: ${ans === 'chắc chắn' ? 'certain' : ans === 'có thể' ? 'possible' : 'impossible'}.` : `Ở đây: ${ans}.`}`), `${red} đỏ ${blue} xanh: ${ans}`,
      { text: !blue ? `Trong hộp chỉ có ${red} quả bóng đỏ, không có quả bóng xanh nào.` : !red ? `Trong hộp chỉ có ${blue} quả bóng xanh, không có quả bóng đỏ nào.` : `Trong hộp có ${red} quả bóng đỏ và ${blue} quả bóng xanh.` }); },
};

function readN(r, lo, hi) {
  let n = r.int(lo, hi); if (r() < 0.5) n = Math.floor(n / 100) * 100 + r.pick([0, 5, 10, 15, 21, 4]) % 100;
  const fake = [n + 1, n + 10, n + 100, n + 1000, n - 1].filter(x => x >= lo && x <= hi && x !== n);
  return q(r, `<div class="m3-eq">${fmt(n)}</div>`, readNum(n), fake.map(readNum), A('Số này đọc là:', 'This number is read:'), A(`Đọc từ trái sang phải: nghìn rồi đến trăm, chục, đơn vị. Số ${fmt(n)} đọc là: ${readNum(n)}.`, `Read left to right: thousands, then hundreds, tens and ones: ${readNum(n)}.`), `${n}: ${readNum(n)}`);
}
function placeN(r, digits) {
  const n = r.int(10 ** (digits - 1), 10 ** digits - 1), ds = String(n).split('').map(Number);
  const names = digits === 5 ? ['chục nghìn', 'nghìn', 'trăm', 'chục', 'đơn vị'] : ['nghìn', 'trăm', 'chục', 'đơn vị'];
  const text = ds.map((d, i) => `${d} ${names[i]}`).join(', ');
  const swap = (i, j) => { const x = [...ds]; [x[i], x[j]] = [x[j], x[i]]; return +x.join(''); };
  return q(r, story(`Số gồm ${text} là số nào?`), n, [swap(0, 1), swap(1, 2), swap(2, 3), n + 10 ** (digits - 2), n - 10, n + 1, n - 100].filter(x => String(x).length === digits && x !== n), A('Chọn số đúng:', 'Pick the right number:'),
    A(`Viết lần lượt các chữ số từ hàng cao nhất đến hàng đơn vị: ${n}.`, `Write the digits from the biggest place down to the ones: ${n}.`), `${text} → ${n}`, { calc: ds.map((d, i) => `${d}*${10 ** (digits - 1 - i)}`).join('+') });
}
function cmpN(r, lo, hi) {
  const a = r.int(lo, hi), t = r.int(0, 2), b = t === 0 ? a : t === 1 ? a + r.pick([1, 10, 100, 1000]) : a - r.pick([1, 10, 100]);
  if (b < lo || b > hi) return null;
  const s = a > b ? '>' : a < b ? '<' : '=';
  return q(r, eq(`${fmt(a).replace(/ /g, ' ')} ? ${fmt(b).replace(/ /g, ' ')}`), s, ['>', '<', '='], A('Chọn dấu thích hợp thay cho dấu ?', 'Pick the sign for ?'),
    A('Số nào có nhiều chữ số hơn thì lớn hơn; bằng nhau thì so từng hàng từ trái sang phải.', 'More digits means bigger; same number of digits: compare place by place from the left.'), `${a} ${s} ${b}`);
}
function roundN(r, ks, lo, hi) {
  const k = r.pick(ks), n = r.int(lo, hi), x = roundTo(n, k);
  if (n % k === 0) return null;
  const name = { 10: 'chục', 100: 'trăm', 1000: 'nghìn', 10000: 'chục nghìn' }[k];
  return q(r, `<div class="m3-eq">${fmt(n)}</div>`, x, [x + k, x - k, Math.floor(n / k) * k === x ? Math.ceil(n / k) * k : Math.floor(n / k) * k, n].filter(v => v > 0 && v !== x),
    A(`Làm tròn số này đến hàng ${name}:`, `Round it to the nearest ${k}:`), A(`Nhìn chữ số ngay bên phải hàng ${name}: bé hơn 5 thì làm tròn xuống, từ 5 trở lên thì làm tròn lên. Được ${fmt(x)}.`, `Look at the digit just right of that place: under 5 round down, 5 or more round up. You get ${fmt(x)}.`), `${n} ≈ ${x} (hàng ${name})`);
}
function addSub(r, op, lo, hi) {
  let a = r.int(lo, hi), b = r.int(Math.floor(lo / 2), hi - lo);
  if (op === '+' && a + b > hi) a = hi - b; if (op === '−' && b >= a) [a, b] = [b + lo, a];
  if (a < lo || b < 1) return null;
  const c = op === '+' ? a + b : a - b; if (c < 1 || c > (hi === 99999 ? 100000 : 10000)) return null;
  return q(r, eq(`${fmt(a).replace(/ /g, '\u00a0')} ${op} ${fmt(b).replace(/ /g, '\u00a0')} = ?`), c, [c + 10, c - 10, c + 100, c - 1000, c + 1].filter(x => x > 0), A('Tính: kết quả là bao nhiêu?', 'Work it out:'),
    A(`Đặt tính thẳng hàng, tính từ hàng đơn vị, nhớ ${op === '+' ? 'sang hàng bên trái' : 'thì trả lại ở hàng bên trái'}: ${a} ${op} ${b} = ${c}.`, `Line the digits up, start with the ones and carry: ${a} ${op} ${b} = ${c}.`), `${a} ${op} ${b} = ${c}`, { calc: `${a}${op === '+' ? '+' : '-'}${b}` });
}
function mulBig(r, lo, hi) {
  const b = r.int(2, hi > 9999 ? 4 : 5), a = r.int(lo, Math.floor((hi === 99999 ? 100000 : 10000) / b) - 1); if (a < lo) return null;
  return q(r, eq(`${nb(a)} × ${b} = ?`), a * b, [a * b + 10, a * b - 100, a * b + 1000, a * b - b], A('Tính: kết quả là bao nhiêu?', 'Work it out:'), A(`Nhân từ hàng đơn vị, nhớ sang hàng bên trái: ${a} × ${b} = ${a * b}.`, `Multiply from the ones, carrying: ${a} × ${b} = ${a * b}.`), `${a} × ${b} = ${a * b}`, { calc: `${a}*${b}` });
}
function divBig(r, lo, hi) {
  const b = r.int(2, 9), k = r.int(Math.ceil(lo / b), Math.floor(hi / b)), a = b * k; if (a < lo) return null;
  return q(r, eq(`${nb(a)} : ${b} = ?`), k, [k + 1, k - 1, k + 10, k * 10, k - 100].filter(x => x > 0), A('Tính: kết quả là bao nhiêu?', 'Work it out:'), A(`Chia từ hàng cao nhất: ${a} : ${b} = ${k}. Thử lại: ${k} × ${b} = ${a}.`, `Divide from the biggest place: ${a} : ${b} = ${k}. Check: ${k} × ${b} = ${a}.`), `${a} : ${b} = ${k}`, { calc: `${a}/${b}` });
}

function genMath3(def, r) {
  const g = def.gen, modes = g.modes || ['mul21'], n = g.rounds || 4, rounds = [];
  for (let i = 0, tries = 0; rounds.length < n && tries < 200; tries++) {
    const m = modes[i % modes.length], rd = MODES[m]?.(r);
    if (!rd || rounds.some(x => x.log === rd.log)) continue;
    rounds.push({ ...rd, mode: m }); i++;
  }
  if (rounds.length < n) return null;
  return {
    kind: 'math3', rounds, expr: rounds.map(x => x.log).join(' | '),
    say: pair('Đọc kỹ câu hỏi, nhìn hình rồi chọn đáp án đúng.', 'Read the question, look at the picture, then pick the right answer.'),
    hints: [pair('Làm ra nháp từng bước trước khi chọn.', 'Work it out step by step on scrap paper first.'),
      pair('Thử lại kết quả: phép nhân thử bằng phép chia, phép cộng thử bằng phép trừ.', 'Check your answer: check × with :, and + with −.')],
  };
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    if (!MODES[rd.mode]) return bad(id, `dạng lạ: ${rd.mode}`);
    const shown = rd.options[rd.answer];
    if (String(shown) !== String(rd.value)) return bad(id, `đáp án lệch: ${rd.log}`);
    if (rd.calc) { const v = Function(`return (${rd.calc})`)(); if (v !== rd.value) return bad(id, `tính sai: ${rd.calc} = ${v}, đáp án ${rd.value}`); }
    if (typeof rd.value === 'number' && (!Number.isInteger(rd.value) || rd.value <= 0)) return bad(id, `đáp án không phải số tự nhiên dương: ${rd.log}`);
  }
  return `toán 3: ${lv.expr}`;
}

export const css = `
.m3-eq { font-size: clamp(1.6rem, 7vw, 2.3rem); font-weight: 900; text-align: center; letter-spacing: .03em; overflow-wrap: anywhere; }
.m3-eq .q { display: inline-block; min-width: 1.6em; border: 3px dashed var(--accent); border-radius: 12px; color: var(--accent); }
.m3-story { font-size: 1.15rem; line-height: 1.5; max-width: 34rem; margin: 0 auto; text-align: left; }
.m3-big { font-size: 3rem; text-align: center; letter-spacing: .1em; word-break: break-all; }
.m3-svg { display: block; width: min(100%, 300px); margin: 0 auto; font: 700 15px system-ui, sans-serif; color: var(--ink); fill: currentColor; }
.m3-svg [stroke] { stroke: currentColor; }
.m3-svg rect, .m3-svg polygon, .m3-svg circle[r="58"], .m3-svg circle[r="52"] { fill: color-mix(in srgb, var(--primary) 25%, var(--card)); stroke: var(--primary); }
.m3-svg .m3-len, .m3-svg line[stroke="#e11d48"], .m3-svg circle[fill="#e11d48"] { fill: var(--accent); stroke: var(--accent); }
.m3-svg .m3-len { stroke: none; font-size: 16px; }
.m3-svg.m3-thermo { width: min(100%, 120px); }
.m3-svg.m3-thermo rect { fill: var(--card); stroke: currentColor; }
.m3-svg.m3-thermo .hg { fill: var(--bad); stroke: none; }
.m3-bars { display: grid; gap: .4rem; max-width: 30rem; margin: 0 auto; }
.m3-bars > div { display: flex; align-items: center; gap: .3rem; min-width: 0; }
.m3-bars b { width: 5.2rem; flex: none; font-size: .85rem; text-align: right; }
.m3-bars .seg { display: inline-block; flex: 0 1 2.8rem; min-width: 0; text-align: center; color: var(--ink); background: color-mix(in srgb, var(--primary) 35%, var(--card)); border: 2px solid var(--primary); border-radius: 6px; font-weight: 800; }
.m3-table { margin: 0 auto; border-collapse: collapse; font-size: 1rem; max-width: 100%; }
.m3-table caption { font-weight: 800; padding-bottom: .3rem; }
.m3-table th, .m3-table td { border: 2px solid var(--line); padding: .3rem .5rem; text-align: center; }
.m3-table td { font-weight: 900; font-size: 1.2rem; }
.m3-notes { display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; }
.m3-notes .m3-note { flex: none; white-space: nowrap; padding: .5rem .7rem; border-radius: 8px; font-weight: 900; color: var(--ink); background: color-mix(in srgb, var(--good) 25%, var(--card)); border: 2px solid var(--good); }
.m3-notes .n1000, .m3-notes .n2000 { background: color-mix(in srgb, var(--warn) 25%, var(--card)); border-color: var(--warn); }
.m3-notes .n5000, .m3-notes .n10000 { background: color-mix(in srgb, var(--primary) 25%, var(--card)); border-color: var(--primary); }
.m3-notes .n20000, .m3-notes .n50000 { background: color-mix(in srgb, var(--accent) 25%, var(--card)); border-color: var(--accent); }
`;

export default { kind: 'math3', icon: '🧮', gen: genMath3, screen: quizScreen(rd => rd.pic, ['Bé giỏi toán lớp 3 quá!', 'Great grade-3 maths!']), check, css };
