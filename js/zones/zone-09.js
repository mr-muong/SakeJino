// Zone 9: Variable Valley (Thung Lũng Biến Số). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P, TURTLE } from './helpers.js';

export const zone = {
  id: 9, isle: 'choi2', name: ['Thung Lũng Biến Số', 'Variable Valley'], skill: ['Biến số: cái hộp có tên', 'Variables: a box with a name'], theme: 'jungle', ready: true, tree: true,
  intro: ['Ở thung lũng này có cái hộp 🎒: hộp cất một con số, và con số đó thay đổi được (người lập trình gọi là "biến số"). Khối mới: đặt số vào hộp, thêm vào hộp, và "Đi 🎒 bước". Xen giữa là phòng thử nghiệm, heo đất, máy bí mật và đường biển báo. Mỗi màn thắng, cây 🌱 của thung lũng lớn thêm một chút!',
    'In this valley there is a box 🎒: it keeps a number, and the number can change (programmers call it a "variable"). New blocks: put a number in the box, add to the box, and "Forward 🎒 steps". In between: the test lab, the piggy bank, the secret machine and the road of signs. Each level you win makes the valley\'s tree 🌱 grow a little!'],
  blocks: [...TURTLE, 'loop', 'set', 'add', 'fwdn'],
};

export const levels = [
  // ───────── Zone 9: coding levels and thinking puzzles (study games moved to door 1, js/school) ─────────
  { id: '9-1', zone: 9, title: ['Phòng thử nghiệm', 'Test lab'], gen: { kind: 'lab', rounds: 3 } },
  {
    id: '9-20', zone: 9, title: ['Hộp số 4', 'The box holds 4'], turtle: true, face: 'right', loops: true, maxBlocks: 4, bag: 0, blocks: [...TURTLE, 'loop', 'set', 'fwdn'],
    tokens: { 1: { door: 4 } },
    say: ['Khối "Đi 🎒 bước" đi đúng số trong hộp. Đặt 🎒 = 4 rồi đi ba cạnh của hình vuông. Cửa 🚪4 chỉ mở khi hộp có 4. Chỉ 4 khối!',
      '"Forward 🎒 steps" goes as many steps as the box holds. Set 🎒 = 4, then walk three sides of the square. Gate 🚪4 only opens when the box holds 4. Only 4 blocks!'],
    grid: ['S.1.B', '.TTT.', '.TTT.', '.TTT.', 'B...B'],
    solution: [{ t: 'set', v: 4 }, L(3, 'fwdn', 'tr')],
    hints: [['Mỗi cạnh dài 4 bước: đúng bằng số trong hộp.', 'Each side is 4 steps: just what the box holds.'],
      ['🎒 = 4, Lặp 3 [Đi 🎒 bước, Rẽ phải].', '🎒 = 4, Repeat 3 [Forward 🎒 steps, Turn right].']],
  },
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
  {
    id: '9-21', zone: 9, title: ['Đi bằng số táo', 'Walk as far as the apples'], turtle: true, face: 'right', loops: true, maxBlocks: 4, bag: 0, blocks: [...TURTLE, 'loop', 'fwdn'],
    tokens: { 1: { emoji: '🍎', en: 'apple', bag: 1 } },
    say: ['Mỗi quả táo 🍎 cho hộp 🎒 thêm 1. Nhặt hết táo, quay xuống, rồi "Đi 🎒 bước": hộp có bao nhiêu táo thì đi bấy nhiêu bước. Chỉ 4 khối!',
      'Each apple 🍎 adds 1 to the box 🎒. Pick up all the apples, turn down, then "Forward 🎒 steps": as many steps as apples in the box. Only 4 blocks!'],
    grid: ['S111T', 'TTT.T', 'TTT.T', 'TTTBT'],
    solution: P(L(3, 'fwd'), 'tr', 'fwdn'),
    hints: [['Có 3 quả táo, và đường xuống dài đúng 3 bước.', 'There are 3 apples, and the way down is exactly 3 steps long.'],
      ['Lặp 3 [Đi tới], Rẽ phải, Đi 🎒 bước.', 'Repeat 3 [Forward], Turn right, Forward 🎒 steps.']],
  },
  { id: '9-8', zone: 9, title: ['Máy bí mật', 'The secret machine'], gen: { kind: 'secret', rules: ['+2', '+3', '+5', '+10', '-1', '-2', '-3'], rounds: 2 } },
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
  {
    id: '9-22', zone: 9, title: ['Cửa số chẵn', 'Even gates'], turtle: true, face: 'right', loops: true, maxBlocks: 5, bag: 0, blocks: [...TURTLE, 'loop', 'add'],
    tokens: { 1: { door: 2 }, 2: { door: 4 }, 3: { door: 6 } },
    say: ['Ba cửa 🚪2, 🚪4, 🚪6. Trước mỗi cửa, cho hộp 🎒 thêm 2. Viết một lần rồi Lặp, chỉ 5 khối!',
      'Three gates: 🚪2, 🚪4, 🚪6. Before each gate, add 2 to the box 🎒. Write it once and Repeat, only 5 blocks!'],
    grid: ['S.1.2.3B'],
    solution: P(L(3, { t: 'add', v: 2 }, 'fwd', 'fwd'), 'fwd'),
    hints: [['Hộp bắt đầu bằng 0. 0 + 2 = 2, 2 + 2 = 4, 4 + 2 = 6.', 'The box starts at 0. 0 + 2 = 2, 2 + 2 = 4, 4 + 2 = 6.'],
      ['Lặp 3 [🎒 + 2, Đi tới, Đi tới], Đi tới.', 'Repeat 3 [🎒 + 2, Forward, Forward], Forward.']],
  },
  { id: '9-9', zone: 9, title: ['Đường biển báo', 'Road of signs'], gen: { kind: 'signs', ops: ['+1', '+2', '+3', '-1', '-2', 'x2'], stages: 3, rounds: 2 } },
  {
    id: '9-23', zone: 9, title: ['Bậc thang cao dần', 'Steps that grow'], turtle: true, face: 'right', loops: true, maxBlocks: 6, bag: 1, blocks: [...TURTLE, 'loop', 'add', 'fwdn'],
    tokens: { 1: { door: 3 } },
    say: ['Bậc thang cao dần: 1, 2, rồi 3 ô. Hộp 🎒 đã có sẵn 1. Mỗi bậc: đi tới, quay lên, "Đi 🎒 bước", quay lại, rồi 🎒 + 1. Cửa 🚪3 cần hộp có đúng 3.',
      'The steps grow: 1, 2, then 3 squares high. The box 🎒 already holds 1. Each step: forward, face up, "Forward 🎒 steps", face back, then 🎒 + 1. Gate 🚪3 needs exactly 3.'],
    grid: ['TTTB', 'TTT1', 'TTT.', 'TT..', 'TT.T', 'T..T', 'S.TT'],
    solution: P(L(3, 'fwd', 'tl', 'fwdn', 'tr', { t: 'add', v: 1 })),
    hints: [['Bậc đầu cao 1, bậc sau cao 2: mỗi bậc hộp thêm 1.', 'The first step is 1 high, the next 2: each step the box grows by 1.'],
      ['Lặp 3 [Đi tới, Rẽ trái, Đi 🎒 bước, Rẽ phải, 🎒 + 1].', 'Repeat 3 [Forward, Turn left, Forward 🎒 steps, Turn right, 🎒 + 1].']],
  },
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
