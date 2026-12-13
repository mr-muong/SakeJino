// Data and small helpers shared by more than one mini-game (js/games/*.js). Pure functions.

// ───────── Picture cards ─────────
// Things with a category, for sorting and conveyor belts. Our own list.
export const THINGS = [
  ['🍎', 'quả táo', 'apple', 'fruit'], ['🍌', 'quả chuối', 'banana', 'fruit'], ['🥭', 'quả xoài', 'mango', 'fruit'], ['🍇', 'chùm nho', 'grapes', 'fruit'],
  ['🍊', 'quả cam', 'orange', 'fruit'], ['🍉', 'dưa hấu', 'watermelon', 'fruit'], ['🍓', 'quả dâu', 'strawberry', 'fruit'], ['🍐', 'quả lê', 'pear', 'fruit'],
  ['🐶', 'con chó', 'dog', 'animal'], ['🐱', 'con mèo', 'cat', 'animal'], ['🐔', 'con gà', 'hen', 'animal'], ['🐟', 'con cá', 'fish', 'animal'],
  ['🐄', 'con bò', 'cow', 'animal'], ['🦆', 'con vịt', 'duck', 'animal'], ['🐷', 'con lợn', 'pig', 'animal'], ['🐸', 'con ếch', 'frog', 'animal'],
  ['🚗', 'xe ô tô', 'car', 'vehicle'], ['🚲', 'xe đạp', 'bike', 'vehicle'], ['🚌', 'xe buýt', 'bus', 'vehicle'], ['🚂', 'tàu hỏa', 'train', 'vehicle'],
  ['⛵', 'thuyền buồm', 'boat', 'vehicle'], ['✈️', 'máy bay', 'plane', 'vehicle'],
  ['🥕', 'củ cà rốt', 'carrot', 'veg'], ['🌽', 'bắp ngô', 'corn', 'veg'], ['🥦', 'súp lơ', 'broccoli', 'veg'], ['🥔', 'củ khoai tây', 'potato', 'veg'],
].map(([emoji, vi, en, cat]) => ({ emoji, vi, en, cat }));
export const CATS = {
  fruit: ['Trái cây', 'Fruit'], animal: ['Con vật', 'Animals'], vehicle: ['Xe cộ', 'Vehicles'], veg: ['Rau củ', 'Vegetables'],
};

// Vietnamese money (thousand dong)
export const NOTES = [1, 2, 5, 10, 20, 50];
export function fewestNotes(sum) { // greedy is optimal for 1-2-5 money
  let n = 0;
  for (const v of [...NOTES].reverse()) { n += Math.floor(sum / v); sum %= v; }
  return n;
}

export const shuffleApart = (r, arr, ok) => { for (let i = 0; i < 50; i++) { const s = r.shuffle(arr); if (ok(s)) return s; } return null; };
export const signed = (a, op, b) => `${a} ${op === '+' ? '+' : '−'} ${b}`;
export const calc = (a, op, b) => (op === '+' ? a + b : a - b);

// A sum in range 0..100 for grade 2. kind: 'easy' (no carrying), 'any'
// `max` (school lessons): keep every number up to max, e.g. 20 for "phép cộng, phép trừ trong phạm vi 20".
// `over10` (grade 2 "qua 10"): one-digit numbers whose sum passes 10, or a teen minus a one-digit number that crosses 10.
export function makeSum(r, op, { carry = true, max = 0, over10 = false } = {}) {
  if (over10) {
    if (op === '+') { const a = r.int(2, 9), b = r.int(Math.max(2, 11 - a), 9); return { a, op, b, c: a + b }; }
    const a = r.int(11, 18), b = r.int(Math.max(a % 10 + 1, a - 9), 9); return { a, op, b, c: a - b };
  }
  if (max) {
    for (;;) {
      if (op === '+') { const a = r.int(2, max - 2), b = r.int(1, max - a); if (!carry && (a % 10) + (b % 10) >= 10) continue; return { a, op, b, c: a + b }; }
      const a = r.int(Math.min(11, max - 1), max), b = r.int(1, a - 1); if (!carry && (a % 10) < (b % 10)) continue; return { a, op, b, c: a - b };
    }
  }
  for (;;) {
    if (op === '+') {
      const a = r.int(10, 89), b = r.int(2, 99 - a);
      if (!carry && (a % 10) + (b % 10) >= 10) continue;
      return { a, op, b, c: a + b };
    }
    const a = r.int(20, 99), b = r.int(2, a - 5);
    if (!carry && (a % 10) < (b % 10)) continue;
    return { a, op, b, c: a - b };
  }
}

// ───────── secret: a machine with a hidden rule; feed it numbers, then guess the rule ─────────
// gen: { rules: ['+3', '-2', 'x2', …], rounds }
export const applyRule = (rule, x) => (rule[0] === '+' ? x + +rule.slice(1) : rule[0] === '-' ? x - +rule.slice(1) : x * +rule.slice(1));
export const ruleName = rule => (rule[0] === '-' ? `−${rule.slice(1)}` : rule[0] === 'x' ? `×${rule.slice(1)}` : rule);
export const COLS = 'ABCDEFGH';
// (x, y) with y counted from the top of the board -> "C4"
export const cellName = (x, y, h) => `${COLS[x]}${h - y}`;
export function cellAt(name, h) {
  const x = COLS.indexOf(name[0]), row = +name.slice(1);
  return { x, y: h - row };
}

// Mini-games (no map): each kind has one right answer, and the numbers are right.
export const evalSum = text => { const m = text.match(/^(\d+) ([+−]) (\d+)$/); return m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]; };
export const inRange = x => Number.isInteger(x) && x >= 0 && x <= 100;

// Checks a multiple-choice puzzle (kit.js quizScreen): every round has an ask, 2+ different options and one answer.
// Returns an error text, or '' when fine.
export function quizProblem(lv) {
  if (!lv.rounds?.length) return 'không có lượt nào';
  for (const rd of lv.rounds) {
    const key = o => (Array.isArray(o) ? o[0] : String(o));
    if (!Array.isArray(rd.ask) || rd.ask.length !== 2) return 'câu hỏi thiếu bản dịch';
    if (rd.options.length < 2 || new Set(rd.options.map(key)).size !== rd.options.length) return `lựa chọn trùng: ${rd.options.map(key)}`;
    if (!Number.isInteger(rd.answer) || rd.answer < 0 || rd.answer >= rd.options.length) return 'đáp án ngoài danh sách';
    if (!rd.log) return 'thiếu ghi chép cho Ba Mẹ';
  }
  return '';
}
// Options for a number answer: the answer plus up to `n - 1` nearby wrong numbers (above 0), shuffled.
export function numberOptions(r, answer, wrong, n = 4) {
  const w = [...new Set(wrong.filter(x => x > 0 && x !== answer))];
  const opts = r.shuffle([answer, ...r.shuffle(w).slice(0, n - 1)]);
  return { options: opts, answer: opts.indexOf(answer) };
}
