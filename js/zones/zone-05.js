// Zone 5: Function Workshop (Xưởng Hàm). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, STAR, P, FN_BLOCKS } from './helpers.js';

export const zone = {
  id: 5, name: ['Xưởng Hàm', 'Function Workshop'], skill: ['Chia nhỏ vấn đề', 'Decomposition'], theme: 'workshop', ready: true,
  intro: ['Ở xưởng, việc lớn được chia thành phần nhỏ dùng lại nhiều lần: khối ⭐ tự làm, máy bí ẩn biến số theo luật, chuỗi hạt lặp lại.',
    'In the workshop, big jobs are split into small parts used again and again: your own ⭐ block, the mystery machine that changes numbers by a rule, repeating beads.'],
  blocks: ['up', 'right', 'down', 'left', 'loop', 'call'],
};

export const levels = [
  // ───────── Zone 5: your own ⭐ block (functions, patterns, equal groups) ─────────
  {
    id: '5-1', zone: 5, title: ['Khối ⭐ đầu tiên', 'Your first ⭐ block'], maxBlocks: 6, fnLevel: true, blocks: FN_BLOCKS,
    say: ['Đường đi gồm 3 đoạn giống hệt nhau: → → ↓. Làm khối ⭐ = → → ↓, rồi đặt ⭐ ba lần vào chương trình chính.',
      'The path has 3 identical parts: → → ↓. Build ⭐ = → → ↓, then put ⭐ three times in the main program.'],
    grid: ['S..TTTT', 'TTB..TT', 'TTTTB..', 'TTTTTTB'],
    solution: P(STAR, STAR, STAR), solutionFn: P('right', 'right', 'down'),
    hints: [['Chạm vào khung "Khối ⭐ của tôi" rồi thêm → → ↓.', 'Tap the "My ⭐ block" box, then add → → ↓.'],
      ['Chạm khung Chương trình chính rồi thêm ⭐ ⭐ ⭐.', 'Tap the Main program box, then add ⭐ ⭐ ⭐.']],
  },
  {
    id: '5-13', zone: 5, title: ['Ba bậc ⭐', 'Three ⭐ steps'], maxBlocks: 6, fnLevel: true, blocks: FN_BLOCKS,
    say: ['Mỗi đoạn đường là: xuống, xuống, sang phải. Làm khối ⭐ cho một đoạn rồi dùng nó ba lần.', 'Each part of the road is: down, down, right. Build ⭐ for one part, then use it three times.'],
    grid: ['STTT', '.TTT', '.BTT', 'T.TT', 'T.BT', 'TT.T', 'TT.B'],
    solution: P(STAR, STAR, STAR), solutionFn: P('down', 'down', 'right'),
    hints: [['⭐ = ↓ ↓ →.', '⭐ = ↓ ↓ →.'], ['Chương trình chính: ⭐ ⭐ ⭐.', 'Main program: ⭐ ⭐ ⭐.']],
  },
  { id: '5-3', zone: 5, title: ['Chuỗi hạt lặp lại', 'Repeating beads'], gen: { kind: 'pattern', unit: [2, 3], gaps: 3 } },
  {
    id: '5-14', zone: 5, title: ['Nhảy qua ba ụ đất', 'Over three bumps'], maxBlocks: 7, fnLevel: true, blocks: FN_BLOCKS,
    say: ['Mỗi ụ đất: lên, sang phải, xuống, sang phải. Trên đỉnh mỗi ụ có {item}, và cuối đường còn một {item} nữa!', 'Each bump: up, right, down, right. There is one on top of every bump, and one more at the end of the road!'],
    grid: ['.B.B.BT', 'S.....B'],
    solution: P(STAR, STAR, STAR), solutionFn: P('up', 'right', 'down', 'right'),
    hints: [['⭐ = ↑ → ↓ →.', '⭐ = ↑ → ↓ →.'], ['Chương trình chính: ⭐ ⭐ ⭐.', 'Main program: ⭐ ⭐ ⭐.']],
  },
  {
    id: '5-15', zone: 5, title: ['Khối ⭐ dài hơn', 'A longer ⭐ block'], maxBlocks: 7, fnLevel: true, blocks: FN_BLOCKS,
    say: ['Ba đoạn giống nhau, mỗi đoạn: sang phải 3 ô rồi xuống 1 ô. Khối ⭐ có 4 mũi tên, dùng nó ba lần!', 'Three identical parts, each: 3 squares right, then 1 down. ⭐ holds 4 arrows; use it three times!'],
    grid: ['S...TTTTTT', 'TTT....TTT', 'TTTTTT....', 'TTTTTTTTTB'],
    solution: P(STAR, STAR, STAR), solutionFn: P('right', 'right', 'right', 'down'),
    hints: [['⭐ = → → → ↓.', '⭐ = → → → ↓.'], ['Chương trình chính: ⭐ ⭐ ⭐.', 'Main program: ⭐ ⭐ ⭐.']],
  },
  { id: '5-7', zone: 5, title: ['Đoán luật của máy', 'Guess the machine rule'], gen: { kind: 'machine', mode: 'rule', rules: [1, 2, 5, 10, 11, 9, 20, -1, -10] } },
  { id: '5-8', zone: 5, title: ['Đếm cách đều', 'Skip counting'], gen: { kind: 'pattern', mode: 'numbers', steps: [2, 5, 10, 3], gaps: 2 } },
  {
    id: '5-9', zone: 5, title: ['Ba ngọn đồi', 'Three hills'], loops: true, maxBlocks: 10, fnLevel: true,
    say: ['Ba thung lũng giống nhau. Mỗi cái: sang phải 3, xuống 3, sang phải 3, lên 3. Đặt khối Lặp vào trong ⭐ cho gọn!',
      'Three identical valleys. Each: right 3, down 3, right 3, up 3. Put Repeat blocks inside ⭐ to keep it short!'],
    grid: ['S...TT....TT....TTB', 'TTT.TT.TT.TT.TT.TT.', 'TTT.TT.TT.TT.TT.TT.', 'TTT...BTT...BTT...B'],
    solution: P(L(3, STAR)), solutionFn: P(L(3, 'right'), L(3, 'down'), L(3, 'right'), L(3, 'up')),
    hints: [['⭐ = Lặp 3 →, Lặp 3 ↓, Lặp 3 →, Lặp 3 ↑.', '⭐ = Repeat 3 →, Repeat 3 ↓, Repeat 3 →, Repeat 3 ↑.'], ['Chương trình chính chỉ cần Lặp 3 [⭐].', 'The main program is just Repeat 3 [⭐].']],
  },
  {
    id: '5-12', zone: 5, title: ['Con rắn', 'The snake'], loops: true, maxBlocks: 10, fnLevel: true,
    say: ['{Hero} bò ngoằn ngoèo như con rắn để nhặt hết {itemS}. Hai hàng là một khúc rắn giống nhau.',
      '{Hero} slithers like a snake to collect every {item}. Every two rows make the same snake piece.'],
    grid: ['SB.BT', 'B.B.T', '.B.BT', 'B.B.T', '....B'],
    solution: P(L(2, STAR), L(4, 'right')), solutionFn: P(L(3, 'right'), 'down', L(3, 'left'), 'down'),
    hints: [['⭐ = Lặp 3 →, ↓, Lặp 3 ←, ↓.', '⭐ = Repeat 3 →, ↓, Repeat 3 ←, ↓.'], ['Lặp 2 [⭐], rồi Lặp 4 →.', 'Repeat 2 [⭐], then Repeat 4 →.']],
  },
];
