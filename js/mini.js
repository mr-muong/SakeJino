// Mini-game generators (no arrows, no map): drag cards, fill letters, jigsaw, fix a sum,
// sort into baskets, conveyor rules (if-then), pay with money, listen and pick.
// Pure functions: same seed -> same puzzle. Checked by tools/kiem-tra-man.mjs.
//
//   order   : put picture cards (a daily routine) or numbers in the right order. fix: true -> cards start in a wrong order.
//   guess   : English word. mode 'fill' (some letters missing), 'scramble' (all letters mixed), 'fix' (one letter is wrong).
//   jigsaw  : picture pieces carry a sum; drop each piece on the square showing its answer.
//   fixsum  : a list of sums, one answer is wrong; drop the right answer on it.
//   sort    : drag each card into the YES or NO basket of an if-rule (fruit? > 50? = 20? starts with B?).
//   rules   : conveyor belt; build "If 🍎 then ⬅️ … otherwise ➡️" so every item reaches its basket.
//   pay     : pay a price (or give change) with Vietnamese money notes.
//   listen  : hear an English word, drag the right picture into the cart.
import { wordPool } from './words.js';

const sub = (s, v) => s.replace(/\[(\w+)\]/g, (m, k) => (k in v ? v[k] : m));
const pair = (vi, en, v = {}) => [sub(vi, v), sub(en, v)];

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

// Daily routines for the order cards (every step must come after the one before it).
export const ROUTINES = [
  { name: ['Đánh răng', 'Brushing teeth'], steps: [['🪥', 'Lấy bàn chải', 'Take the brush'], ['🧴', 'Bóp kem đánh răng', 'Add toothpaste'], ['😁', 'Chải răng', 'Brush'], ['🚰', 'Súc miệng', 'Rinse']] },
  { name: ['Trồng cây', 'Planting a tree'], steps: [['⛏️', 'Đào hố', 'Dig a hole'], ['🌱', 'Đặt cây con', 'Put in the seedling'], ['🟫', 'Lấp đất', 'Fill with soil'], ['💧', 'Tưới nước', 'Water it'], ['🌳', 'Cây lớn lên', 'It grows']] },
  { name: ['Rửa tay', 'Washing hands'], steps: [['🚰', 'Mở vòi nước', 'Turn on the tap'], ['🧼', 'Xoa xà phòng', 'Use soap'], ['👐', 'Kỳ tay thật kỹ', 'Scrub well'], ['💦', 'Rửa sạch', 'Rinse'], ['🧻', 'Lau khô', 'Dry']] },
  { name: ['Làm nước cam', 'Making orange juice'], steps: [['🍊', 'Lấy quả cam', 'Take an orange'], ['🔪', 'Cắt đôi (nhờ người lớn)', 'Cut it (ask a grown-up)'], ['🫗', 'Vắt lấy nước', 'Squeeze it'], ['🥤', 'Rót vào cốc', 'Pour into a cup'], ['😋', 'Uống', 'Drink']] },
  { name: ['Qua đường', 'Crossing the road'], steps: [['🛑', 'Dừng ở mép đường', 'Stop at the kerb'], ['👀', 'Nhìn trái, nhìn phải', 'Look left and right'], ['🚦', 'Chờ đèn xanh', 'Wait for green'], ['🚶', 'Đi sang đường', 'Walk across']] },
  { name: ['Gói quà', 'Wrapping a gift'], steps: [['🧸', 'Bỏ quà vào hộp', 'Put the gift in a box'], ['📦', 'Đóng hộp', 'Close the box'], ['🎁', 'Bọc giấy màu', 'Wrap it'], ['🎀', 'Thắt nơ', 'Tie a bow'], ['💌', 'Gắn thiệp', 'Add a card']] },
  { name: ['Làm bánh', 'Baking a cake'], steps: [['🥚', 'Đập trứng', 'Crack the eggs'], ['🥣', 'Trộn bột', 'Mix the batter'], ['🔥', 'Nướng bánh', 'Bake'], ['🎂', 'Cắm nến', 'Add candles'], ['🥳', 'Thổi nến', 'Blow them out']] },
  { name: ['Cây đậu lớn lên', 'A bean grows'], steps: [['🫘', 'Hạt đậu', 'A bean'], ['🌱', 'Nảy mầm', 'It sprouts'], ['🌿', 'Ra lá', 'Leaves grow'], ['🌼', 'Ra hoa', 'It flowers'], ['🫛', 'Ra quả đậu', 'Bean pods']] },
];

// Pictures for the jigsaw
const PICTURES = ['🦁', '🐘', '🦒', '🚀', '🏰', '🐢', '🦄', '🐳', '🚂', '🐼', '🦋', '🌻', '🎠', '🦖', '🐙', '🏝️'];

// Vietnamese money (thousand dong)
export const NOTES = [1, 2, 5, 10, 20, 50];
export function fewestNotes(sum) { // greedy is optimal for 1-2-5 money
  let n = 0;
  for (const v of [...NOTES].reverse()) { n += Math.floor(sum / v); sum %= v; }
  return n;
}

const shuffleApart = (r, arr, ok) => { for (let i = 0; i < 50; i++) { const s = r.shuffle(arr); if (ok(s)) return s; } return null; };
const signed = (a, op, b) => `${a} ${op === '+' ? '+' : '−'} ${b}`;
const calc = (a, op, b) => (op === '+' ? a + b : a - b);

// A sum in range 0..100 for grade 2. kind: 'easy' (no carrying), 'any'
function makeSum(r, op, { carry = true } = {}) {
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

// ───────── order ─────────
function genOrder(def, r) {
  const g = def.gen;
  if (g.what === 'numbers') {
    const n = g.n || 5;
    const nums = new Set();
    while (nums.size < n) nums.add(r.int(g.min || 1, g.max || 100));
    const asc = g.dir !== 'down';
    const sorted = [...nums].sort((a, b) => (asc ? a - b : b - a));
    const cards = sorted.map((v, i) => ({ id: i, big: String(v), vi: '', en: '' }));
    const start = g.fix ? swapsFrom(r, cards.map(c => c.id), g.swaps || 1) : null;
    const v = { dir: asc ? 'bé đến lớn' : 'lớn đến bé', dirEn: asc ? 'smallest to biggest' : 'biggest to smallest', first: sorted[0] };
    return {
      kind: 'order', cards, start, numbers: true, expr: `${asc ? '<' : '>'} ${sorted.join(', ')}`,
      say: g.fix ? pair('{Hero} xếp các số từ [dir] nhưng bị nhầm chỗ. Kéo một thẻ đè lên thẻ khác để đổi chỗ, rồi bấm Kiểm tra.',
        '{Hero} tried to put the numbers from [dirEn] but mixed some up. Drag a card onto another to swap them, then press Check.', v)
        : pair('Kéo các thẻ số vào ô, xếp từ [dir].', 'Drag the number cards into the boxes, from [dirEn].', v),
      hints: [pair('So sánh hàng chục trước, rồi mới tới hàng đơn vị.', 'Compare the tens first, then the ones.', v),
        pair('Thẻ đầu tiên là [first].', 'The first card is [first].', v)],
    };
  }
  const rt = r.pick(ROUTINES);
  const cards = rt.steps.map(([emoji, vi, en], i) => ({ id: i, big: emoji, vi, en }));
  const start = g.fix ? swapsFrom(r, cards.map(c => c.id), g.swaps || 1) : null;
  const v = { vi: rt.name[0].toLowerCase(), en: rt.name[1].toLowerCase(), s1: rt.steps[0][1].toLowerCase(), s1en: rt.steps[0][2].toLowerCase() };
  return {
    kind: 'order', cards, start, title2: rt.name,
    say: g.fix ? pair('{Hero} viết các bước [vi] nhưng sai thứ tự (một con bọ!). Kéo thẻ đè lên thẻ khác để đổi chỗ, rồi bấm Kiểm tra.',
      '{Hero} wrote the steps for [en] but in the wrong order (a bug!). Drag a card onto another to swap them, then press Check.', v)
      : pair('Một chương trình là các bước làm theo thứ tự. Kéo thẻ vào ô để xếp các bước [vi].', 'A program is steps done in order. Drag the cards to put the steps for [en] in order.', v),
    hints: [pair('Việc nào phải làm trước thì việc sau mới làm được?', 'Which step must happen before the next one can?', v),
      pair('Bước đầu tiên là: [s1].', 'The first step is: [s1en].', v)],
  };
}
// A wrong starting order made of `k` swaps of the right one (never right by chance).
function swapsFrom(r, ids, k) {
  for (;;) {
    const a = [...ids];
    for (let i = 0; i < k; i++) {
      const x = r.int(0, a.length - 1); let y = r.int(0, a.length - 2); if (y >= x) y++;
      [a[x], a[y]] = [a[y], a[x]];
    }
    if (minSwaps(a) === k) return a;
  }
}
export function minSwaps(order) { // fewest swaps to sort a permutation of 0..n-1
  const seen = new Set(); let s = 0;
  for (let i = 0; i < order.length; i++) {
    if (seen.has(i)) continue;
    let j = i, len = 0;
    while (!seen.has(j)) { seen.add(j); j = order[j]; len++; }
    s += len - 1;
  }
  return s;
}

// ───────── guess (English word) ─────────
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
function genGuess(def, r, opts) {
  const g = def.gen;
  const [lo, hi] = g.len || [3, 5];
  const pool = wordPool(opts.unit || 0).filter(w => w.en.length >= lo && w.en.length <= hi && /^[a-z]+$/.test(w.en));
  const w = r.pick(pool);
  const word = w.en;
  const decoys = () => r.shuffle([...LETTERS].filter(c => !word.includes(c))).slice(0, g.decoys ?? 2);
  const v = { W: word.toUpperCase(), vi: w.vi, L: word[0].toUpperCase(), n: word.length };
  const base = { kind: 'guess', mode: g.mode, word, wordInfo: w };
  if (g.mode === 'fix') {
    const i = r.int(0, word.length - 1);
    const wrongCh = r.pick([...LETTERS].filter(c => c !== word[i]));
    const shown = word.slice(0, i) + wrongCh + word.slice(i + 1);
    const tiles = r.shuffle([word[i], ...r.shuffle([...LETTERS].filter(c => c !== word[i] && c !== wrongCh)).slice(0, 2)]);
    return {
      ...base, shown, bad: i, tiles,
      say: pair('Từ tiếng Anh này có MỘT chữ bị sai. Kéo chữ đúng đè lên chữ sai nhé!', 'ONE letter of this English word is wrong. Drag the right letter onto the wrong one!', v),
      hints: [pair('Bấm 🔊 nghe đọc từ đúng. Từ này nghĩa là "[vi]".', 'Press 🔊 to hear the right word. It means "[vi]" in Vietnamese.', v),
        pair('Từ đúng là [W].', 'The right word is [W].', v)],
    };
  }
  const hide = g.mode === 'scramble' ? word.length : Math.min(g.hide || 1, word.length - 1);
  const holes = g.mode === 'scramble' ? [...word].map((_, i) => i) : r.shuffle([...word].map((_, i) => i)).slice(0, hide).sort((a, b) => a - b);
  const tiles = r.shuffle([...holes.map(i => word[i]), ...(g.mode === 'scramble' ? [] : decoys())]);
  if (g.mode === 'scramble' && tiles.join('') === word) return null;
  return {
    ...base, holes, tiles,
    say: g.mode === 'scramble'
      ? pair('Các chữ cái bị xáo trộn! Kéo chữ vào ô cho đúng thứ tự để ghép thành từ tiếng Anh.', 'The letters are mixed up! Drag them into the boxes to spell the English word.', v)
      : pair('Đoán chữ: từ tiếng Anh này bị mất [h] chữ cái. Kéo chữ đúng vào ô trống.', 'Guess the letters: this English word is missing [h] letter[s]. Drag the right letters into the gaps.', { ...v, h: hide, s: hide > 1 ? 's' : '' }),
    hints: [pair('Bấm 🔊 nghe đọc từ. Từ này nghĩa là "[vi]".', 'Press 🔊 to hear the word. It means "[vi]" in Vietnamese.', v),
      pair('Từ đúng là [W].', 'The word is [W].', v)],
  };
}

// ───────── jigsaw ─────────
function genJigsaw(def, r, opts) {
  const g = def.gen;
  const size = g.size || 2, n = size * size;
  if (g.mode === 'words') { // English word pieces onto pictures
    const uniq = list => [...new Map([...new Map(list.map(w => [w.emoji, w])).values()].map(w => [w.en, w])).values()];
    const mine = r.shuffle(uniq(wordPool(opts.unit || 0)));          // the unit being studied first
    const rest = r.shuffle(uniq(wordPool(0)).filter(w => !mine.some(m => m.en === w.en || m.emoji === w.emoji)));
    const words = [...mine, ...rest].slice(0, n);
    if (words.length < n) return null;
    return {
      kind: 'jigsaw', size, words: true, picture: r.pick(PICTURES),
      pieces: words.map((w, i) => ({ id: i, label: w.en, answer: w.emoji, expr: w.en, vi: w.vi })),
      order: r.shuffle(words.map((_, i) => i)),
      say: pair('Ghép hình tiếng Anh! Mỗi mảnh có một từ tiếng Anh. Kéo mảnh vào ô có hình đúng với từ đó.',
        'English jigsaw! Each piece has an English word. Drag it onto the square with the matching picture.'),
      hints: [pair('Đọc to từng từ. Từ nào chỉ con vật, từ nào chỉ đồ vật?', 'Read each word aloud. Which ones are animals, which are things?'),
        pair('Làm từ dễ nhất trước, các mảnh còn lại sẽ ít đi.', 'Start with the easiest word; fewer pieces will be left.')],
    };
  }
  const ops = g.op === 'mix' ? ['+', '-'] : [g.op || '+'];
  const pieces = [];
  const used = new Set();
  while (pieces.length < n) {
    const s = makeSum(r, r.pick(ops), { carry: g.carry !== false });
    if (used.has(s.c)) continue;
    used.add(s.c);
    pieces.push({ id: pieces.length, label: signed(s.a, s.op, s.b), answer: s.c, expr: `${signed(s.a, s.op, s.b)} = ${s.c}` });
  }
  const picture = r.pick(PICTURES);
  return {
    kind: 'jigsaw', size, pieces, picture, slots: pieces.map(p => p.answer),
    order: r.shuffle(pieces.map(p => p.id)),
    say: pair('Ghép hình! Mỗi mảnh ghép có một phép tính. Kéo mảnh vào ô có đúng kết quả để hiện ra bức tranh.',
      'Jigsaw! Each piece has a sum. Drag it onto the square with the right answer to build the picture.'),
    hints: [pair('Tính từng phép tính ra nháp trước, rồi tìm ô có số đó.', 'Work out each sum first, then find the square with that number.'),
      pair('Cộng hàng đơn vị trước, nhớ sang hàng chục nếu quá 10.', 'Add the ones first; carry to the tens if it goes over 10.')],
  };
}

// ───────── fixsum ─────────
function genFixSum(def, r) {
  const g = def.gen;
  const n = g.n || 4;
  const ops = g.op === 'mix' ? ['+', '-'] : [g.op || '+'];
  const rows = Array.from({ length: n }, () => makeSum(r, r.pick(ops), { carry: g.carry !== false }));
  const bug = r.int(0, n - 1);
  const right = rows[bug].c;
  const off = r.pick([-10, 10, -1, 1, -2, 2]);
  const wrong = right + off;
  if (wrong < 0 || wrong > 100) return null;
  const near = [right + 10, right - 10, right + 1, right - 1].filter(x => x >= 0 && x <= 100 && x !== wrong);
  const choices = r.shuffle([right, ...r.shuffle(near).slice(0, 2)]);
  if (choices.length < 3) return null;
  const show = rows.map((s, i) => ({ text: signed(s.a, s.op, s.b), c: i === bug ? wrong : s.c }));
  return {
    kind: 'fixsum', rows: show, bug, right, choices, expr: `${show[bug].text} = ${right}`,
    say: pair('{Hero} làm bài tập nhưng có MỘT phép tính sai đáp số. Tìm phép sai rồi kéo đáp số đúng đè lên.',
      '{Hero} did the homework, but ONE answer is wrong. Find it and drag the right answer onto it.'),
    hints: [pair('Tính lại từng phép, so với đáp số {hero} viết.', 'Work out each sum again and compare with {hero}\'s answer.'),
      pair('Phép sai là: [t].', 'The wrong one is: [t].', { t: show[bug].text })],
  };
}

// ───────── sort ─────────
function genSort(def, r) {
  const g = def.gen;
  const n = g.n || 8;
  let items, yesLabel, noLabel, rule, explain;
  if (g.rule === 'category') {
    const cat = r.pick(g.cats || ['fruit', 'animal', 'vehicle']);
    const yes = r.shuffle(THINGS.filter(t => t.cat === cat)).slice(0, Math.ceil(n / 2));
    const no = r.shuffle(THINGS.filter(t => t.cat !== cat)).slice(0, n - yes.length);
    items = [...yes, ...no].map(t => ({ big: t.emoji, small: t.en, yes: t.cat === cat, why: [t.vi, t.en] }));
    rule = [`Nếu là ${CATS[cat][0].toLowerCase()}`, `If it is ${CATS[cat][1].toLowerCase()}`];
  } else if (g.rule === 'compare') {
    const k = r.pick([30, 40, 50, 60, 70]);
    const nums = new Set();
    while (nums.size < n) { const x = r.int(Math.max(1, k - 35), Math.min(99, k + 35)); if (x !== k) nums.add(x); }
    items = [...nums].map(x => ({ big: String(x), yes: x > k, expr: `${x} ${x > k ? '>' : '<'} ${k}` }));
    if (items.filter(i => i.yes).length < 2 || items.filter(i => !i.yes).length < 2) return null;
    rule = pair('Nếu lớn hơn [k]', 'If it is bigger than [k]', { k });
  } else if (g.rule === 'equals') {
    const k = r.pick([10, 20, 30, 50, 100].filter(x => x <= (g.max || 100)));
    const seen = new Set();
    items = [];
    while (items.length < n) {
      const want = items.length % 2 === 0;
      const op = r.pick(g.op === 'mix' ? ['+', '-'] : ['+']);
      let a, b;
      if (op === '+') { a = r.int(1, k - 1); b = want ? k - a : r.int(1, k + 5 - a); }
      else { a = r.int(k + 1, Math.min(99, k + 40)); b = want ? a - k : r.int(1, a - 1); }
      const c = calc(a, op, b);
      const text = signed(a, op, b);
      if ((!want && c === k) || c > 100 || c < 0) continue;
      if (seen.has(text)) continue;
      seen.add(text);
      items.push({ big: text, yes: c === k, expr: `${text} = ${c}` });
    }
    rule = pair('Nếu bằng [k]', 'If it equals [k]', { k });
  } else { // english: starts with a letter
    const byLetter = {};
    for (const t of THINGS) (byLetter[t.en[0]] ||= []).push(t);
    const letter = r.pick(Object.keys(byLetter).filter(l => byLetter[l].length >= 2));
    const yes = r.shuffle(byLetter[letter]).slice(0, 3);
    const no = r.shuffle(THINGS.filter(t => t.en[0] !== letter)).slice(0, n - yes.length);
    items = [...yes, ...no].map(t => ({ big: t.emoji, small: t.en, yes: t.en[0] === letter, why: [t.vi, t.en] }));
    rule = pair('Nếu tên tiếng Anh bắt đầu bằng chữ [L]', 'If its English name starts with [L]', { L: letter.toUpperCase() });
  }
  items = r.shuffle(items).map((it, i) => ({ ...it, id: i }));
  const v = { rule: rule[0], ruleEn: rule[1] };
  return {
    kind: 'sort', items, rule,
    say: pair('Luật phân loại: [rule] thì bỏ vào giỏ ✅, còn lại bỏ vào giỏ ❌. Kéo từng thẻ vào đúng giỏ!',
      'Sorting rule: [ruleEn], put it in the ✅ basket, otherwise in the ❌ basket. Drag each card into the right basket!', v),
    hints: [pair('Đọc lại luật: [rule]. Đúng thì ✅, sai thì ❌.', 'Read the rule again: [ruleEn]. True means ✅, false means ❌.', v),
      pair('Làm từng thẻ một, không cần vội.', 'One card at a time, no hurry.', v)],
  };
}

// ───────── rules (conveyor belt) ─────────
// gen.groups: how many kinds go to each basket, e.g. [1, 1] or [2, 1, 1]. Baskets: left, down, right.
function genRules(def, r) {
  const groups = def.gen.groups || [1, 1];
  const nKinds = groups.reduce((a, b) => a + b, 0);
  const cat = r.pick(['fruit', 'animal', 'vehicle', 'veg']);
  const pool = THINGS.filter(t => t.cat === cat);
  if (pool.length < nKinds) return null;
  const kinds = r.shuffle(pool).slice(0, nKinds);
  const exits = r.shuffle(['left', 'down', 'right']).slice(0, groups.length);
  const want = { left: [], down: [], right: [] };
  let k = 0;
  groups.forEach((size, i) => { for (let j = 0; j < size; j++) want[exits[i]].push(kinds[k++].emoji); });
  const queue = [];
  for (const t of kinds) queue.push(t.emoji, t.emoji);
  for (let i = queue.length; i < (def.gen.items || 8); i++) queue.push(r.pick(kinds).emoji);
  const q = r.shuffle(queue);
  // Fewest rules: every kind except the ones of the biggest basket, which "otherwise" can take.
  const minRules = nKinds - Math.max(...groups);
  return {
    kind: 'rules', kinds: kinds.map(t => ({ emoji: t.emoji, en: t.en, vi: t.vi })), want, queue: q, rows: nKinds, minRules,
    say: pair('Băng chuyền chở đồ tới ngã ba. Hãy viết luật "Nếu … thì …" để mỗi món đi đúng vào giỏ của nó. Dòng "Còn lại thì" dùng cho mọi món khác.',
      'The belt carries things to a junction. Write "If … then …" rules so each thing goes into its basket. "Otherwise" is for everything else.'),
    hints: [pair('Kéo hình món đồ vào ô "Nếu", kéo mũi tên vào ô "thì".', 'Drag a picture into the "If" box and an arrow into the "then" box.'),
      pair('Giỏ có nhiều món nhất có thể dùng dòng "Còn lại thì", như vậy chỉ cần [n] luật Nếu.', 'The basket with the most things can use "Otherwise", so you need just [n] If rule[s].', { n: minRules, s: minRules > 1 ? 's' : '' })],
  };
}

// ───────── pay ─────────
const PAY_GOODS = [['🍦', 'cây kem', 'an ice cream'], ['🥖', 'ổ bánh mì', 'a loaf of bread'], ['🧃', 'hộp nước ép', 'a juice box'], ['✏️', 'hộp bút chì', 'a box of pencils'],
  ['🎈', 'quả bóng bay', 'a balloon'], ['🪁', 'con diều', 'a kite'], ['📘', 'quyển truyện', 'a storybook'], ['🧸', 'gấu bông', 'a teddy bear'], ['🍉', 'quả dưa hấu', 'a watermelon']];
function genPay(def, r) {
  const g = def.gen;
  const [emoji, vi, en] = r.pick(PAY_GOODS);
  if (g.mode === 'change') {
    const given = r.pick(g.given || [20, 50, 100]);
    const price = r.int(Math.ceil(given * 0.3), given - 3);
    const target = given - price;
    const v = { p: price, g: given, c: target, vi, en, emoji };
    return {
      kind: 'pay', mode: 'change', price, given, target, buy: { emoji, vi, en }, minNotes: fewestNotes(target), expr: `${given} − ${price} = ${target}`,
      say: pair('Bé bán hàng! Khách mua [vi] [emoji] giá [p] nghìn và đưa [g] nghìn. Kéo tiền vào khay để thối lại cho đúng.',
        'You run the shop! A customer buys [en] [emoji] for [p] thousand and pays [g] thousand. Drag money to the tray to give the right change.', v),
      hints: [pair('Tiền thối = [g] − [p].', 'Change = [g] − [p].', v), pair('Cần thối [c] nghìn.', 'The change is [c] thousand.', v)],
    };
  }
  const price = r.int(g.min || 7, g.max || 49);
  const v = { p: price, vi, en, emoji, n: fewestNotes(price) };
  return {
    kind: 'pay', mode: 'exact', price, target: price, buy: { emoji, vi, en }, minNotes: fewestNotes(price), expr: `= ${price}`,
    say: pair('Mua [vi] [emoji] giá [p] nghìn đồng. Kéo tiền vào khay cho vừa đủ [p] nghìn, rồi bấm Trả tiền. Dùng ít tờ nhất thì được 3 sao!',
      'Buy [en] [emoji] for [p] thousand dong. Drag money into the tray to make exactly [p], then press Pay. Fewest notes gets 3 stars!', v),
    hints: [pair('Bắt đầu bằng tờ lớn nhất không quá [p].', 'Start with the biggest note that is not more than [p].', v),
      pair('Có thể trả [p] nghìn bằng [n] tờ.', '[p] thousand can be paid with [n] notes.', v)],
  };
}

// ───────── listen ─────────
function genListen(def, r, opts) {
  const pool = wordPool(opts.unit || 0);
  const rounds = def.gen.rounds || 3, nChoices = def.gen.choices || 4;
  const targets = r.shuffle([...new Map(pool.map(w => [w.en, w])).values()]).slice(0, rounds);
  const all = [...new Map(wordPool(0).map(w => [w.emoji, w])).values()];
  const list = targets.map(tg => ({
    word: tg,
    choices: r.shuffle([tg, ...r.shuffle(all.filter(w => w.emoji !== tg.emoji && w.en !== tg.en)).slice(0, nChoices - 1)]),
  }));
  return {
    kind: 'listen', rounds: list,
    say: pair('Nghe từ tiếng Anh (bấm 🔊), rồi kéo đúng hình vào giỏ 🛒. Nếu nghe thấy từ nào thì chọn hình đó!',
      'Listen to the English word (press 🔊), then drag the right picture into the cart 🛒!'),
    hints: [pair('Bấm 🔊 để nghe lại bao nhiêu lần cũng được.', 'Press 🔊 to listen again as many times as you like.'),
      pair('Bấm 👁 để xem từ được viết ra.', 'Press 👁 to see the word written down.')],
  };
}

// ───────── pattern: find the repeating part (the ⭐ of a sequence) ─────────
const SHAPES = ['🔴', '🔵', '🟡', '🟢', '🔺', '⭐', '🌸', '🍀', '🟣', '🔶'];
function genPattern(def, r) {
  const g = def.gen;
  const star = def.zone >= 5; // before the workshop the kid knows the Repeat block, not ⭐
  if (g.mode === 'numbers') { // skip counting
    const step = r.pick(g.steps || [2, 5, 10]);
    const len = 7;
    const top = 100 - step * (len - 1);
    const a = g.round ? step * r.int(0, Math.floor(top / step)) : r.int(g.min ?? 0, top); // round: 0, 10, 20… or 0, 5, 10…
    const seq = Array.from({ length: len }, (_, i) => a + step * i);
    const gaps = r.shuffle([2, 3, 4, 5, 6]).slice(0, g.gaps || 2).sort((x, y) => x - y);
    const tray = r.shuffle([...new Set([...gaps.map(i => seq[i]), seq[gaps[0]] + 1, seq[gaps[0]] - 1, seq[gaps[gaps.length - 1]] + step])].filter(x => !seq.includes(x) || gaps.some(i => seq[i] === x)));
    const v = { k: step, a: seq[0], b: seq[1] };
    return {
      kind: 'pattern', numbers: true, star, seq: seq.map(String), gaps, tray: tray.map(String), step, expr: `+${step}: ${seq.join(', ')}`,
      say: star ? pair('Dãy số này cứ cộng thêm một số giống nhau (như một khối ⭐ chạy lặp lại). Kéo số đúng vào ô trống.',
        'This number line keeps adding the same number (like a ⭐ block run again and again). Drag the right numbers into the gaps.', v)
        : pair('Dãy số này cứ nhảy thêm một số giống nhau, như khối Lặp. Kéo số đúng vào ô trống.',
          'This number line keeps jumping by the same number, like a Repeat block. Drag the right numbers into the gaps.', v),
      hints: [pair('Từ [a] tới [b] là cộng mấy?', 'From [a] to [b], what is added?', v), pair('Mỗi bước là +[k].', 'Each step is +[k].', v)],
    };
  }
  const u = r.int(...(g.unit || [2, 3]));
  const unit = r.shuffle(SHAPES).slice(0, u);
  if (u === 2 && r() < 0.5) unit.push(unit[0]); // A B A patterns too
  const reps = Math.max(3, Math.ceil(9 / unit.length));
  const seq = Array.from({ length: unit.length * reps }, (_, i) => unit[i % unit.length]);
  const gapN = g.gaps || 3;
  const gaps = Array.from({ length: gapN }, (_, i) => seq.length - gapN + i);
  if (g.middle) gaps[0] = r.int(unit.length, seq.length - gapN - 1);
  const tray = r.shuffle([...new Set([...unit, r.pick(SHAPES.filter(x => !unit.includes(x)))])]);
  const v = { u: unit.join(''), n: reps };
  return {
    kind: 'pattern', star, seq, gaps: [...new Set(gaps)].sort((a, b) => a - b), tray, unit, expr: null,
    say: pair('Chuỗi hạt có một đoạn lặp đi lặp lại. Tìm đoạn đó rồi kéo hạt đúng vào ô trống.', 'The bead string repeats one part again and again. Find it and drag the right beads into the gaps.'),
    hints: [pair('Đọc to từ đầu: chỗ nào bắt đầu lặp lại?', 'Read it from the start: where does it start again?', v),
      star ? pair('Đoạn lặp lại là [u] (như khối ⭐ = [u]).', 'The repeating part is [u] (like ⭐ = [u]).', v)
        : pair('Đoạn lặp lại là [u].', 'The repeating part is [u].', v)],
  };
}

// ───────── machine: a ⭐ number machine. 'out' = work out the outputs, 'rule' = find the rule ─────────
function genMachine(def, r) {
  const g = def.gen;
  const rules = g.rules || [1, 2, 5, 10, -1, -10, 11, 9, 20];
  const k = r.pick(rules);
  const name = n => (n > 0 ? `+${n}` : `−${-n}`);
  const ins = new Set();
  while (ins.size < 4) { const x = r.int(Math.max(1, -k + 1), Math.min(99, 99 - k)); ins.add(x); }
  const inputs = [...ins];
  const outs = inputs.map(x => x + k);
  if (outs.some(o => o < 0 || o > 100)) return null;
  const v = { k: name(k) };
  if (g.mode === 'rule') {
    const decoys = r.shuffle(rules.filter(x => x !== k)).slice(0, 3);
    const shown = inputs.slice(0, 3);
    const ask = inputs[3];
    const nums = r.shuffle([...new Set([ask + k, ask + k + 1, ask + k - 10, ask - k].filter(x => x >= 0 && x <= 100))]).slice(0, 3);
    if (!nums.includes(ask + k)) nums[0] = ask + k;
    return {
      kind: 'machine', mode: 'rule', k, rule: name(k), pairs: shown.map(x => [x, x + k]), ask, answer: ask + k,
      ruleCards: r.shuffle([k, ...decoys]).map(name), nums: r.shuffle(nums), expr: `${ask} ${name(k)} = ${ask + k}`,
      say: pair('Máy ⭐ biến số này thành số khác bằng một luật bí mật. Nhìn các cặp số, kéo luật đúng vào máy, rồi tính số cuối cùng.',
        'The ⭐ machine turns each number into another with a secret rule. Look at the pairs, drag the right rule into the machine, then work out the last number.', v),
      hints: [pair('Số ra lớn hơn hay nhỏ hơn số vào? Hơn bao nhiêu?', 'Is the output bigger or smaller than the input? By how much?', v), pair('Luật là [k].', 'The rule is [k].', v)],
    };
  }
  const use = inputs.slice(0, 3);
  const answers = use.map(x => x + k);
  const decoys = [answers[0] + (k === 10 ? 1 : 10), answers[1] - 1, answers[2] + 1].filter(x => x >= 0 && x <= 100 && !answers.includes(x));
  return {
    kind: 'machine', mode: 'out', k, rule: name(k), inputs: use, answers, nums: r.shuffle([...new Set([...answers, ...decoys])]), expr: `${name(k)}: ${use.map((x, i) => `${x}→${answers[i]}`).join(', ')}`,
    say: pair('Đây là máy ⭐ = [k]. Số nào đi vào máy cũng được [k]. Kéo số đi ra đúng vào từng ô.',
      'This is the ⭐ machine = [k]. Every number that goes in gets [k]. Drag the right output into each box.', v),
    hints: [pair('Máy ⭐ giống khối ⭐: viết một lần, dùng cho mọi số.', 'The ⭐ machine is like a ⭐ block: made once, used for every number.', v),
      pair('Lấy từng số vào rồi tính [k].', 'Take each input and do [k].', v)],
  };
}

// ───────── group: equal groups (multiplication) and sharing (division) ─────────
const GROUP_THINGS = ['🍎', '🍓', '🥚', '🍪', '🐟', '🌸', '⚽', '🍬'];
function genGroup(def, r) {
  const g = def.gen;
  const boxes = r.int(...(g.boxes || [2, 4])), per = r.pick(g.per || [2, 3, 5]);
  const total = boxes * per;
  const thing = r.pick(GROUP_THINGS);
  const right = g.mode === 'divide' ? per : total;
  const nums = r.shuffle([...new Set([right, right + 1, right - 1, g.mode === 'divide' ? boxes : boxes + per].filter(x => x > 0))]).slice(0, 3);
  if (!nums.includes(right)) nums[0] = right;
  const v = { n: boxes, k: per, t: total, e: thing, adds: Array(boxes).fill(per).join(' + ') };
  return {
    kind: 'group', mode: g.mode || 'mult', boxes, per, total, thing, answer: right, nums: r.shuffle(nums),
    expr: g.mode === 'divide' ? `${total} : ${boxes} = ${per}` : `${per} × ${boxes} = ${total}`,
    say: g.mode === 'divide'
      ? pair('Chia đều [t] [e] vào [n] hộp: hộp nào cũng có số [e] bằng nhau. Kéo từng cái vào hộp, rồi cho biết mỗi hộp có mấy cái.',
        'Share [t] [e] equally into [n] boxes, the same number in each. Drag them in one by one, then say how many are in each box.', v)
      : pair('Có [n] hộp, mỗi hộp cần [k] [e]. Kéo [e] vào cho đủ mỗi hộp, rồi cho biết tất cả có bao nhiêu.',
        '[n] boxes, each needs [k] [e]. Fill every box, then say how many there are in all.', v),
    hints: g.mode === 'divide'
      ? [pair('Bỏ lần lượt mỗi hộp một cái, cứ vòng như vậy (giống khối Lặp).', 'Put one in each box in turn, round and round (like a Repeat).', v), pair('[t] : [n] = [k].', '[t] ÷ [n] = [k].', v)]
      : [pair('Đếm thêm từng hộp: [adds].', 'Add box by box: [adds].', v), pair('[k] × [n] = [t].', '[k] × [n] = [t].', v)],
  };
}

// ───────── compound: two small English words make a big one ─────────
export const COMPOUNDS = [['sun', 'flower', '🌻', 'hoa hướng dương'], ['rain', 'bow', '🌈', 'cầu vồng'], ['pop', 'corn', '🍿', 'bỏng ngô'], ['cup', 'cake', '🧁', 'bánh nướng nhỏ'],
  ['butter', 'fly', '🦋', 'con bướm'], ['pan', 'cake', '🥞', 'bánh kếp'], ['snow', 'man', '⛄', 'người tuyết'], ['tooth', 'brush', '🪥', 'bàn chải đánh răng'],
  ['jelly', 'fish', '🪼', 'con sứa'], ['water', 'melon', '🍉', 'dưa hấu'], ['pine', 'apple', '🍍', 'quả dứa'], ['straw', 'berry', '🍓', 'quả dâu'],
  ['lady', 'bug', '🐞', 'con bọ rùa'], ['foot', 'ball', '⚽', 'bóng đá'], ['bed', 'room', '🛏️', 'phòng ngủ'], ['sun', 'glasses', '🕶️', 'kính râm']];
function genCompound(def, r) {
  const rounds = r.shuffle(COMPOUNDS).slice(0, def.gen.rounds || 3).map(([a, b, emoji, vi]) => ({ a, b, emoji, vi, word: a + b }));
  const halves = rounds.flatMap(x => [x.a, x.b]);
  if (new Set(halves).size !== halves.length) return null; // no two rounds share a half (e.g. sun)
  return {
    kind: 'compound', rounds, tray: r.shuffle(halves),
    say: pair('Ghép hai từ tiếng Anh nhỏ thành một từ lớn đúng với hình. Ví dụ: sun + flower = sunflower 🌻.',
      'Put two small English words together to make the big word for the picture. For example: sun + flower = sunflower 🌻.'),
    hints: [pair('Nhìn hình rồi nghĩ: hình có những phần nào? Ví dụ 🌈 = rain (mưa) + bow (cái cung).', 'Look at the picture: what parts does it have? 🌈 = rain + bow.'),
      pair('Từ đầu tiên là: [w].', 'The first word is: [w].', { w: `${rounds[0].a} + ${rounds[0].b}` })],
  };
}

// ═════════ Zone 6 (Creator Peak) ═════════

// ───────── pyramid: each brick is the sum of the two under it ─────────
// rows[0] is the bottom row. `holes` are [row, col] to fill. Always solvable step by step (unique).
export function pyramidSolve(rows, holes) {
  const known = rows.map((r, i) => r.map((_, j) => !holes.some(([a, b]) => a === i && b === j)));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i + 1].length; j++) {
      const k = [known[i][j], known[i][j + 1], known[i + 1][j]];
      if (k.filter(Boolean).length === 2) { known[i][j] = known[i][j + 1] = known[i + 1][j] = true; changed = true; }
    }
  }
  return known.every(r => r.every(Boolean));
}
function genPyramid(def, r) {
  const g = def.gen, n = g.rows || 3;
  const bottom = Array.from({ length: n }, () => r.int(g.lo || 2, g.hi || 15));
  const rows = [bottom];
  while (rows.at(-1).length > 1) { const p = rows.at(-1); rows.push(p.slice(1).map((v, i) => p[i] + v)); }
  if (rows.at(-1)[0] > 100) return null;
  const cells = rows.flatMap((row, i) => row.map((_, j) => [i, j]));
  const holes = r.shuffle(cells.filter(([i]) => g.bottomHoles || i > 0)).slice(0, g.holes || 3);
  if (!pyramidSolve(rows, holes)) return null;
  const vals = holes.map(([i, j]) => rows[i][j]);
  const decoys = r.shuffle([vals[0] + 1, vals[0] - 1, vals.at(-1) + 10, vals.at(-1) - 2].filter(v => v > 0 && !vals.includes(v))).slice(0, 2);
  const v = { a: rows[0][0], b: rows[0][1], c: rows[0][0] + rows[0][1] };
  return {
    kind: 'pyramid', rows, holes, tray: r.shuffle([...vals, ...decoys]), expr: `pyramid ${rows.map(x => x.join(' ')).join(' / ')}`,
    say: pair('Tháp số: mỗi viên gạch bằng TỔNG hai viên ngay dưới nó. Kéo số đúng vào các viên còn trống.',
      'Number pyramid: each brick is the SUM of the two bricks under it. Drag the right numbers into the empty bricks.', v),
    hints: [pair('Ví dụ: hai viên dưới là [a] và [b] thì viên trên là [a] + [b] = [c].', 'For example: [a] and [b] under it make [a] + [b] = [c].', v),
      pair('Nếu biết viên trên và một viên dưới, lấy viên trên trừ đi viên dưới.', 'If you know the top brick and one under it, take the top minus the one you know.', v)],
  };
}

// ───────── sudoku 4×4 with pictures ─────────
const SUDO_SETS = [['🍎', '🍌', '🍇', '🍊'], ['🐶', '🐱', '🐰', '🐻'], ['🔴', '🔵', '🟡', '🟢'], ['🚗', '🚲', '✈️', '🚀'], ['☀️', '🌙', '⭐', '☁️']];
export function sudokuCount(grid, limit = 2) { // number of solutions (stops at limit); grid cells 0..3 or null
  const g = grid.map(r => [...r]);
  let count = 0;
  const ok = (y, x, v) => {
    for (let i = 0; i < 4; i++) if (g[y][i] === v || g[i][x] === v) return false;
    const by = y - (y % 2), bx = x - (x % 2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (g[by + i][bx + j] === v) return false;
    return true;
  };
  const go = () => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      if (g[y][x] != null) continue;
      for (let v = 0; v < 4; v++) if (ok(y, x, v)) { g[y][x] = v; go(); g[y][x] = null; if (count >= limit) return; }
      return;
    }
    count++;
  };
  go();
  return count;
}
function genSudoku(def, r) {
  const g = def.gen;
  const base = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
  const sym = r.shuffle([0, 1, 2, 3]);
  const band = r.shuffle([0, 1]), stack = r.shuffle([0, 1]);
  const rowOrder = band.flatMap(b => r.shuffle([b * 2, b * 2 + 1])), colOrder = stack.flatMap(b => r.shuffle([b * 2, b * 2 + 1]));
  const sol = rowOrder.map(y => colOrder.map(x => sym[base[y][x]]));
  const puzzle = sol.map(row => [...row]);
  let blanks = 0;
  for (const [y, x] of r.shuffle(sol.flatMap((row, y) => row.map((_, x) => [y, x])))) {
    if (blanks >= (g.blanks || 6)) break;
    const keep = puzzle[y][x];
    puzzle[y][x] = null;
    if (sudokuCount(puzzle) === 1) blanks++; else puzzle[y][x] = keep;
  }
  if (blanks < (g.blanks || 6)) return null;
  const set = r.pick(SUDO_SETS);
  return {
    kind: 'sudoku', sol, puzzle, set, blanks,
    say: pair('Ô số bí ẩn 4×4: mỗi HÀNG, mỗi CỘT và mỗi Ô VUÔNG 2×2 phải có đủ 4 hình, không hình nào lặp lại. Kéo hình vào ô trống.',
      'Mystery square 4×4: every ROW, every COLUMN and every 2×2 BOX must have all 4 pictures, none repeated. Drag pictures into the empty cells.'),
    hints: [pair('Tìm hàng hoặc cột chỉ còn thiếu MỘT hình: đó là hình chưa có mặt.', 'Find a row or column missing just ONE picture: it is the one not there yet.'),
      pair('Một ô phải khác mọi hình trong hàng, cột và ô vuông 2×2 của nó.', 'A cell must differ from everything in its row, column and 2×2 box.')],
  };
}

// ───────── balance: make both pans weigh the same ─────────
function genBalance(def, r) {
  const g = def.gen;
  const rounds = [];
  for (let k = 0; k < (g.rounds || 3); k++) {
    for (let tries = 0; tries < 50; tries++) {
      const left = Array.from({ length: r.int(2, g.maxLeft || 3) }, () => r.int(3, 35));
      const sum = left.reduce((a, b) => a + b, 0);
      if (sum > 90) continue;
      const known = r.int(2, sum - 2);
      const ans = sum - known;
      const choices = r.shuffle([...new Set([ans, ans + 1, ans - 1, ans + 10, ans - 10].filter(x => x > 0))]).slice(0, 4);
      if (!choices.includes(ans)) choices[0] = ans;
      rounds.push({ left, known, answer: ans, sum, choices: r.shuffle(choices), expr: `${left.join(' + ')} = ${known} + ${ans}` });
      break;
    }
  }
  if (rounds.length < (g.rounds || 3)) return null;
  return {
    kind: 'balance', rounds,
    say: pair('Cân thăng bằng: kéo quả cân đúng sang đĩa bên phải để hai bên nặng BẰNG nhau.',
      'Balance the scales: drag the right weight onto the right pan so both sides weigh the SAME.'),
    hints: [pair('Cộng hết bên trái trước. Bên phải còn thiếu bao nhiêu nữa?', 'Add up the left side first. How much is the right side still missing?'),
      pair('Lấy tổng bên trái trừ đi quả cân đã có bên phải.', 'Take the left total minus the weight already on the right.')],
  };
}

// ───────── crossword: two English words that share a letter ─────────
function genCrossword(def, r, opts) {
  const pool = [...new Map(wordPool(opts.unit || 0).filter(w => /^[a-z]{3,6}$/.test(w.en)).map(w => [w.en, w])).values()];
  const pool2 = [...new Map(wordPool(0).filter(w => /^[a-z]{3,6}$/.test(w.en)).map(w => [w.en, w])).values()];
  const a = r.pick(pool);
  const cands = r.shuffle(pool2.filter(b => b.emoji !== a.emoji && !a.en.includes(b.en) && !b.en.includes(a.en)));
  for (const b of cands) {
    const pairs = [];
    [...a.en].forEach((c, i) => [...b.en].forEach((d, j) => { if (c === d) pairs.push([i, j]); }));
    if (!pairs.length) continue;
    const [i, j] = r.pick(pairs);
    // a across at row j, starting col 0; b down at col i, starting row 0
    const w = Math.max(a.en.length, i + 1), h = b.en.length;
    const cells = {};
    [...a.en].forEach((c, x) => { cells[`${x},${j}`] = c; });
    [...b.en].forEach((c, y) => { cells[`${i},${y}`] = c; });
    const keys = Object.keys(cells);
    const shown = [`${i},${j}`]; // the shared letter is given
    const need = keys.filter(k => !shown.includes(k)).map(k => cells[k]);
    const decoys = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !need.includes(c))).slice(0, 2);
    return {
      kind: 'crossword', w, h, cells, shown, across: { ...a, x: 0, y: j }, down: { ...b, x: i, y: 0 },
      tray: r.shuffle([...need, ...decoys]),
      say: pair('Ô chữ tiếng Anh: một từ đi NGANG, một từ đi DỌC, hai từ chung một chữ cái. Nhìn hình gợi ý rồi kéo chữ vào ô.',
        'English crossword: one word goes ACROSS, one goes DOWN, and they share one letter. Look at the picture clues and drag letters into the boxes.'),
      hints: [pair('Ngang: [a] = [av]. Dọc: [b] = [bv].', 'Across: [a] = [av]. Down: [b] = [bv].', { a: a.emoji, av: a.vi, b: b.emoji, bv: b.vi }),
        pair('Hai từ là [A] và [B].', 'The words are [A] and [B].', { A: a.en.toUpperCase(), B: b.en.toUpperCase() })],
    };
  }
  return null;
}

// ───────── cipher: work out each sum, look up the letter, read the secret word ─────────
function genCipher(def, r, opts) {
  const pool = [...new Map(wordPool(opts.unit || 0).filter(w => /^[a-z]{3,5}$/.test(w.en) && new Set(w.en).size === w.en.length).map(w => [w.en, w])).values()];
  if (!pool.length) return null;
  const w = r.pick(pool);
  const letters = [...w.en];
  const extra = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !letters.includes(c))).slice(0, 8 - letters.length);
  const keyLetters = r.shuffle([...letters, ...extra]);
  const nums = r.shuffle(Array.from({ length: 80 }, (_, i) => i + 12)).slice(0, keyLetters.length);
  const key = keyLetters.map((c, i) => ({ c, n: nums[i] }));
  const code = letters.map(c => {
    const n = key.find(k => k.c === c).n;
    if (r() < 0.5) { const b = r.int(2, n - 5); return { c, n, sum: `${n - b} + ${b}` }; }
    const b = r.int(2, 100 - n); return { c, n, sum: `${n + b} − ${b}` };
  });
  return {
    kind: 'cipher', word: w.en, wordInfo: w, key: [...key].sort((a, b) => a.n - b.n), code, tray: r.shuffle(keyLetters),
    expr: code.map(x => `${x.sum} = ${x.n}`).join(', '),
    say: pair('Mật thư! Tính từng phép tính, tìm số đó trong bảng mật mã để biết chữ cái, rồi kéo chữ vào ô. Ghép lại thành một từ tiếng Anh.',
      'Secret message! Work out each sum, find that number in the code table to get the letter, then drag it into the box. Together they spell an English word.'),
    hints: [pair('Phép đầu tiên: [s] = [n], trong bảng [n] là chữ [C].', 'First one: [s] = [n], and [n] in the table is [C].', { s: code[0].sum, n: code[0].n, C: code[0].c.toUpperCase() }),
      pair('Từ bí mật có nghĩa là "[vi]".', 'The secret word means "[vi]" in Vietnamese.', { vi: w.vi })],
  };
}

// ───────── builder: the kid designs a level ─────────
function genBuilder(def, r) {
  const g = def.gen;
  return {
    kind: 'builder', w: g.w || 6, h: g.h || 5, items: g.items || 3, minPath: g.minPath || 8, mode: g.mode || 'design',
    say: g.mode === 'challenge'
      ? pair('Đố Ba Mẹ! Thiết kế một màn thật khó: đặt điểm xuất phát 🚩, ít nhất [n] món cần nhặt và chướng ngại. Rồi bé phải tự giải được màn đó trước khi đố Ba Mẹ.',
        'Challenge your parents! Design a tricky level: a start 🚩, at least [n] things to collect and obstacles. You must solve it yourself before you can challenge them.', { n: g.items || 3 })
      : pair('Bé là người thiết kế! Chọn một loại ô ở dưới rồi chạm vào lưới để đặt: điểm xuất phát 🚩, ít nhất [n] món cần nhặt, đá và nước để chắn đường.',
        'You are the designer! Pick a tile below, then tap the grid to place it: a start 🚩, at least [n] things to collect, and rocks and water in the way.', { n: g.items || 3 }),
    hints: [pair('Đường đi phải dài ít nhất [m] bước, và phải đi tới được mọi món.', 'The path must be at least [m] steps long, and every item must be reachable.', { m: g.minPath || 8 }),
      pair('Đặt đá thành bức tường để đường đi phải vòng qua.', 'Put rocks in a wall so the path has to go around.')],
  };
}

export const MINI_GENS = { pyramid: genPyramid, sudoku: genSudoku, balance: genBalance, crossword: genCrossword, cipher: genCipher, builder: genBuilder, pattern: genPattern, machine: genMachine, group: genGroup, compound: genCompound, order: genOrder, guess: genGuess, jigsaw: genJigsaw, fixsum: genFixSum, sort: genSort, rules: genRules, pay: genPay, listen: genListen };
export const MINI_KINDS = new Set(Object.keys(MINI_GENS));

// Runs a conveyor program: rules [{ c: emoji, d: dir }], otherwise dir (or null). Returns where each item goes.
export function runBelt(queue, rules, otherwise) {
  return queue.map(e => {
    const hit = rules.find(rl => rl.c === e && rl.d);
    return hit ? hit.d : otherwise || null;
  });
}
export const beltOk = (lv, rules, otherwise) => runBelt(lv.queue, rules, otherwise).every((d, i) => d && lv.want[d].includes(lv.queue[i]));
