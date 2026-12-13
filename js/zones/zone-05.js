// Zone 5: Function Workshop (Xưởng Hàm). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, STAR, P, FN_BLOCKS } from './helpers.js';

export const zone = {
  id: 5, name: ['Xưởng Hàm', 'Function Workshop'], skill: ['Chia nhỏ vấn đề', 'Decomposition'], theme: 'workshop', ready: true,
  intro: ['Ở xưởng, việc lớn được chia thành phần nhỏ dùng lại nhiều lần: khối ⭐ tự làm, máy ⭐ biến số, chuỗi hạt lặp lại, chia đồ vào các hộp bằng nhau, ghép hai từ nhỏ thành từ lớn.',
    'In the workshop, big jobs are split into small parts used again and again: your own ⭐ block, the ⭐ number machine, repeating beads, equal boxes, and small words that build big words.'],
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
  { id: '5-2', zone: 5, title: ['Máy ⭐ cộng số', 'The ⭐ number machine'], gen: { kind: 'machine', mode: 'out', rules: [1, 2, 5, 10, 20, -1, -10] } },
  { id: '5-3', zone: 5, title: ['Chuỗi hạt lặp lại', 'Repeating beads'], gen: { kind: 'pattern', unit: [2, 3], gaps: 3 } },
  { id: '5-4', zone: 5, title: ['Xếp vào hộp', 'Filling boxes'], gen: { kind: 'group', mode: 'mult', boxes: [2, 4], per: [2, 3, 5] } },
  { id: '5-5', zone: 5, title: ['Phép nhân là cộng lặp lại', 'Times is repeated adding'], blocks: FN_BLOCKS, gen: { kind: 'times', ks: [11, 12, 21], n: [3, 4] } },
  { id: '5-6', zone: 5, title: ['Ghép từ tiếng Anh', 'Word building'], gen: { kind: 'compound', rounds: 3 } },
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
  { id: '5-10', zone: 5, title: ['Ghép hình tiếng Anh', 'English jigsaw'], gen: { kind: 'jigsaw', mode: 'words', size: 3 } },
  { id: '5-11', zone: 5, title: ['Chia đều', 'Sharing equally'], gen: { kind: 'group', mode: 'divide', boxes: [2, 5], per: [2, 3, 4, 5] } },
  {
    id: '5-12', zone: 5, title: ['Con rắn', 'The snake'], loops: true, maxBlocks: 10, fnLevel: true,
    say: ['{Hero} bò ngoằn ngoèo như con rắn để nhặt hết {itemS}. Hai hàng là một khúc rắn giống nhau.',
      '{Hero} slithers like a snake to collect every {item}. Every two rows make the same snake piece.'],
    grid: ['SB.BT', 'B.B.T', '.B.BT', 'B.B.T', '....B'],
    solution: P(L(2, STAR), L(4, 'right')), solutionFn: P(L(3, 'right'), 'down', L(3, 'left'), 'down'),
    hints: [['⭐ = Lặp 3 →, ↓, Lặp 3 ←, ↓.', '⭐ = Repeat 3 →, ↓, Repeat 3 ←, ↓.'], ['Lặp 2 [⭐], rồi Lặp 4 →.', 'Repeat 2 [⭐], then Repeat 4 →.']],
  },
];
