// Zone 9: Variable Valley (Thung Lũng Biến Số). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P, TURTLE } from './helpers.js';

export const zone = {
  id: 9, isle: 'choi2', name: ['Thung Lũng Biến Số', 'Variable Valley'], skill: ['Biến số: cái hộp có tên', 'Variables: a box with a name'], theme: 'jungle', ready: true, tree: true,
  intro: ['Ở thung lũng này có cái hộp 🎒: hộp cất một con số, và con số đó thay đổi được (người lập trình gọi là "biến số"). Phần lớn là trò kéo thả: hộp bí ẩn, heo đất, máy bí mật, làm thu ngân, chính tả và đọc hiểu tiếng Việt… chỉ có 3 màn lập trình. Mỗi màn thắng, cây 🌱 của thung lũng lớn thêm một chút!',
    'In this valley there is a box 🎒: it keeps a number, and the number can change (programmers call it a "variable"). Most levels are drag-and-drop games: mystery box, piggy bank, secret machine, cashier, Vietnamese spelling and reading… and only 3 coding levels. Each level you win makes the valley\'s tree 🌱 grow a little!'],
  blocks: [...TURTLE, 'loop', 'set', 'add', 'fwdn'],
};

export const levels = [
  // ───────── Zone 9: the number box 🎒 (variables), mostly drag-and-drop ─────────
  { id: '9-1', zone: 9, title: ['Phòng thử nghiệm', 'Test lab'], gen: { kind: 'lab', rounds: 3 } },
  { id: '9-2', zone: 9, title: ['Hộp bí ẩn', 'Mystery box'], gen: { kind: 'box', max: 40, rounds: 4 } },
  { id: '9-3', zone: 9, title: ['Chính tả: c / k, ch / tr', 'Spelling: c / k, ch / tr'], gen: { kind: 'vspell', sets: ['ck', 'chtr'], rounds: 6 } },
  {
    id: '9-4', zone: 9, title: ['Cửa đếm táo', 'The apple gate'], turtle: true, face: 'right', maxBlocks: 10, blocks: [...TURTLE, 'loop'],
    tokens: { 1: { emoji: '🍎', en: 'apple', bag: 1 }, 2: { door: 3 } },
    say: ['Mỗi quả táo 🍎 {hero} nhặt được làm hộp 🎒 thêm 1. Cửa 🚪3 chỉ mở khi hộp có đúng 3: nhặt thiếu hay thừa đều bị chặn! Đưa {hero} tới {item}.',
      'Each apple 🍎 {hero} picks up adds 1 to the box 🎒. Gate 🚪3 only opens when the box holds exactly 3: too few or too many and it stays shut! Take {hero} to the {item}.'],
    grid: ['S111.T', 'TTT1.T', 'TTT.2B'],
    solution: P(L(4, 'fwd'), 'tr', L(2, 'fwd'), 'tl', 'fwd'),
    hints: [['Đếm táo trên đường đi: tới cửa phải có đúng 3 quả.', 'Count the apples on your way: you need exactly 3 at the gate.'],
      ['Đường bên phải không có quả táo thứ tư: Lặp 4 [Đi tới], Rẽ phải, Lặp 2 [Đi tới], Rẽ trái, Đi tới.', 'The right-hand way has no fourth apple: Repeat 4 [Forward], Turn right, Repeat 2 [Forward], Turn left, Forward.']],
  },
  { id: '9-5', zone: 9, title: ['Heo đất cả tuần', 'Piggy bank week'], gen: { kind: 'piggy', days: 4, start: [5, 10] } },
  { id: '9-6', zone: 9, title: ['Số tiếng Anh bằng chữ', 'Numbers in English words'], gen: { kind: 'numword', min: 13, max: 99, rounds: 4 } },
  { id: '9-7', zone: 9, title: ['Sự vật, hoạt động, đặc điểm', 'Things, actions, qualities'], gen: { kind: 'vsort', set: 'kind3', n: 9 } },
  { id: '9-8', zone: 9, title: ['Máy bí mật', 'The secret machine'], gen: { kind: 'secret', rules: ['+2', '+3', '+5', '+10', '-1', '-2', '-3'], rounds: 2 } },
  { id: '9-9', zone: 9, title: ['Đường biển báo', 'Road of signs'], gen: { kind: 'signs', ops: ['+1', '+2', '+3', '-1', '-2', 'x2'], stages: 3, rounds: 2 } },
  {
    id: '9-10', zone: 9, title: ['Đường xoắn ốc', 'The spiral'], turtle: true, face: 'right', loops: true, maxBlocks: 6, bag: 0,
    tokens: { 1: { door: 5 } },
    say: ['Đường xoắn ốc dài dần: 1, 2, 3, 4, 5 bước. Khối "Đi 🎒 bước" đi đúng số trong hộp. Đặt 🎒 = 1, rồi lặp: đi 🎒 bước, rẽ trái, 🎒 + 1. Cửa 🚪5 cần hộp có đúng 5. Chỉ dùng 6 khối!',
      'The spiral gets longer: 1, 2, 3, 4, 5 steps. "Forward 🎒 steps" goes as many steps as the box holds. Set 🎒 = 1, then repeat: forward 🎒 steps, turn left, 🎒 + 1. Gate 🚪5 needs exactly 5 in the box. Use only 6 blocks!'],
    grid: ['....TT', '.TT.TT', '.TS.TT', '.TTTTT', '..1..B'],
    solution: [{ t: 'set', v: 1 }, L(5, 'fwdn', 'tl', { t: 'add', v: 1 })],
    hints: [['Lần đầu hộp có 1, lần sau 2, rồi 3… Mỗi vòng lặp hộp được thêm 1.', 'First the box holds 1, then 2, then 3… Each round the box gets 1 more.'],
      ['🎒 = 1, Lặp 5 [Đi 🎒 bước, Rẽ trái, 🎒 + 1].', '🎒 = 1, Repeat 5 [Forward 🎒 steps, Turn left, 🎒 + 1].']],
  },
  { id: '9-11', zone: 9, title: ['Bé làm thu ngân', 'Be the cashier'], gen: { kind: 'cashier', items: 3, maxPrice: 15, rounds: 2 } },
  { id: '9-12', zone: 9, title: ['Sơ đồ đoạn thẳng', 'Bar model'], gen: { kind: 'bars', modes: ['more', 'less'], min: 12, max: 40 } },
  { id: '9-13', zone: 9, title: ['Ai là gì? Ai làm gì? Ai thế nào?', 'Three sentence patterns'], gen: { kind: 'vsort', set: 'pattern', n: 6 } },
  { id: '9-14', zone: 9, title: ['Máy bí mật nhân', 'Secret times machine'], gen: { kind: 'secret', rules: ['x2', 'x5'], rounds: 2 } },
  { id: '9-15', zone: 9, title: ['Dãy số lên xuống', 'Up and down number lines'], gen: { kind: 'pattern', mode: 'numbers', box: true, steps: [3, 4, 6, -2, -3, -5], gaps: 2 } },
  { id: '9-16', zone: 9, title: ['Câu tiếng Anh có số', 'English sentences with numbers'], gen: { kind: 'order', what: 'sentence', pool: 'num', len: [4, 7] } },
  { id: '9-17', zone: 9, title: ['Đọc hiểu', 'Reading'], gen: { kind: 'vread', level: 1, qs: 3 } },
  { id: '9-18', zone: 9, title: ['Heo đất gấp đôi', 'Piggy bank doubles'], gen: { kind: 'piggy', days: 6, double: true, start: [3, 8] } },
  {
    id: '9-19', zone: 9, title: ['Thử thách: xoắn ốc có cửa', 'Challenge: spiral with gates'], turtle: true, face: 'right', loops: true, maxBlocks: 6, bag: 0,
    tokens: { 1: { door: 4 }, 2: { door: 6 } },
    say: ['Xoắn ốc lớn bắt đầu bằng 2 bước: 2, 3, 4, 5, 6. Hai cửa 🚪4 và 🚪6 chỉ mở khi hộp đúng số. Viết chương trình với hộp 🎒, tối đa 6 khối, để cây ra quả!',
      'The big spiral starts with 2 steps: 2, 3, 4, 5, 6. Gates 🚪4 and 🚪6 only open when the box holds that number. Write the program with the box 🎒, at most 6 blocks, and the tree will bear fruit!'],
    grid: ['..1..TT', '.TTT.TT', '.TTT.TT', '.TS..TT', '.TTTTTT', '...2..B'],
    solution: [{ t: 'set', v: 2 }, L(5, 'fwdn', 'tl', { t: 'add', v: 1 })],
    hints: [['Đoạn đầu dài 2 bước: hộp phải bắt đầu bằng mấy?', 'The first piece is 2 steps: what must the box start with?'],
      ['🎒 = 2, Lặp 5 [Đi 🎒 bước, Rẽ trái, 🎒 + 1].', '🎒 = 2, Repeat 5 [Forward 🎒 steps, Turn left, 🎒 + 1].']],
  },
];
