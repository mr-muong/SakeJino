// Zone 2: Loop {Place2} ({Place2} Lặp Lại). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P } from './helpers.js';

export const zone = {
  id: 2, name: ['{Place2} Lặp Lại', 'Loop {Place2}'], skill: ['Vòng lặp', 'Loops'], theme: 'forest', ready: true,
  intro: ['Đường trong {place2} rất dài, mà {hero} chỉ nhớ được ít khối lệnh. Dùng khối Lặp để viết ngắn lại nhé!',
    'Paths in the {place2} are long, but {hero} can only remember a few blocks. Use the Repeat block to keep it short!'],
  blocks: ['up', 'right', 'down', 'left', 'loop'],
};

export const levels = [
  // ───────── Zone 2: loops ─────────
  {
    id: '2-1', zone: 2, title: ['Khối Lặp đầu tiên', 'Your first loop'], loops: true, maxBlocks: 3,
    say: ['Đường thẳng dài 7 ô, nhưng {hero} chỉ nhớ được 3 khối. Chạm khối Lặp, đặt mũi tên vào trong, rồi chọn số lần nhé!',
      'The path is 7 squares long, but {hero} remembers only 3 blocks. Tap Repeat, put an arrow inside, then set the count!'],
    grid: ['TTTTTTTT', 'S......B', 'TTTTTTTT'],
    solution: [L(7, 'right')],
    hints: [['Khối Lặp làm đi làm lại những lệnh nằm bên trong nó.', 'Repeat runs the blocks inside it again and again.'],
      ['Đặt → vào trong khối Lặp và chọn 7 lần.', 'Put → inside Repeat and set it to 7.']],
  },
  {
    id: '2-2', zone: 2, title: ['{dive}', '{dive}'], loops: true, maxBlocks: 3,
    say: ['{Hero} phải xuống thật sâu. Dùng khối Lặp nhé!', '{Hero} must go deep down. Use a Repeat block!'],
    grid: ['TST', 'T.T', 'T.T', 'T.T', 'T.T', 'TBT'],
    solution: [L(5, 'down')],
    hints: [['Đếm số ô cần đi xuống.', 'Count the squares going down.'], ['Lặp 5 lần ↓.', 'Repeat 5 × ↓.']],
  },
  { id: '2-3', zone: 2, title: ['Nhảy từng chục', 'Jump by tens'], loops: true, maxBlocks: 2, gen: { kind: 'hundred', tens: [3, 6], ones: [0, 0], sign: '+', loops: true } },
  { id: '2-4', zone: 2, title: ['Chuỗi hạt lặp lại', 'Repeating beads'], gen: { kind: 'pattern', unit: [2, 2], gaps: 2 } },
  {
    id: '2-5', zone: 2, title: ['Cầu thang', 'Staircase'], loops: true, maxBlocks: 4,
    say: ['Đường đi giống cái cầu thang. Có hai bước nào lặp đi lặp lại không?', 'The path looks like stairs. Which two steps keep repeating?'],
    grid: ['S.TTTT', 'TB.TTT', 'TTB.TT', 'TTTB.T', 'TTTTB.'],
    solution: [L(4, 'right', 'down')],
    hints: [['Mỗi bậc gồm: sang phải một ô, rồi xuống một ô.', 'Each stair: one right, then one down.'],
      ['Lặp 4 lần [ → ↓ ].', 'Repeat 4 × [ → ↓ ].']],
  },
  { id: '2-6', zone: 2, title: ['Nhảy cách đều', 'Skip counting'], gen: { kind: 'pattern', mode: 'numbers', steps: [10, 5, 2], gaps: 2, round: true } },
  { id: '2-7', zone: 2, title: ['Đoán đích có Lặp', 'Predict with loops'], gen: { kind: 'predict', w: 6, h: 5, segs: [2, 3], loops: true, rocks: 2 } },
  { id: '2-8', zone: 2, title: ['Từ dài hơn', 'Longer words'], gen: { kind: 'spell', len: [4, 5], w: 6, h: 4, decoys: 2, rocks: 2, maxPath: 18 } },
  { id: '2-9', zone: 2, title: ['Cộng bằng Lặp', 'Adding with loops'], loops: true, maxBlocks: 4, gen: { kind: 'hundred', tens: [2, 5], ones: [2, 5], sign: '+', loops: true } },
  {
    id: '2-17', zone: 2, title: ['Hành lang chữ L', 'L-shaped hall'], loops: true, maxBlocks: 4,
    say: ['Hành lang dài hình chữ L. Dùng một khối Lặp cho mỗi đoạn thẳng, chỉ 4 khối thôi!', 'A long L-shaped hall. Use one Repeat for each straight part, just 4 blocks!'],
    grid: ['S.....', 'TTTTT.', 'TTTTT.', 'TTTTT.', 'TTTTTB'],
    solution: P(L(5, 'right'), L(4, 'down')),
    hints: [['Đếm: sang phải mấy ô, xuống mấy ô?', 'Count: how many squares right, how many down?'], ['Lặp 5 →, rồi Lặp 4 ↓.', 'Repeat 5 →, then Repeat 4 ↓.']],
  },
  {
    id: '2-11', zone: 2, title: ['Vòng quanh {lake}', 'Around the {lake}'], loops: true, maxBlocks: 7,
    say: ['Ba {item} ở ba góc {lake}. {Hero} {go} vòng quanh để nhặt hết nhé!', 'The {items} sit on three corners of the {lake}. {Go} around it!'],
    grid: ['S...B', '.~~~.', '.~~~.', '.~~~.', 'B...B'],
    solution: [L(4, 'right'), L(4, 'down'), L(4, 'left')],
    hints: [['Mỗi cạnh {lake} dài 4 ô.', 'Each side of the {lake} is 4 squares.'],
      ['Lặp 4 →, Lặp 4 ↓, Lặp 4 ←.', 'Repeat 4 →, Repeat 4 ↓, Repeat 4 ←.']],
  },
  { id: '2-12', zone: 2, title: ['Đi lùi: phép trừ', 'Going back: subtraction'], loops: true, maxBlocks: 4, gen: { kind: 'hundred', tens: [2, 5], ones: [2, 5], sign: '-', loops: true } },
  { id: '2-13', zone: 2, title: ['Cộng trừ trong đầu', 'Mental maths'], gen: { kind: 'predict', board: 'hundred', segs: [2, 3], loops: true } },
  {
    id: '2-18', zone: 2, title: ['Bậc thang dài', 'Long steps'], loops: true, maxBlocks: 4,
    say: ['Mỗi bậc thang là: sang phải 2 ô rồi xuống 1 ô. Có 3 bậc. Khối Lặp chứa được nhiều mũi tên!', 'Each step is: 2 squares right, then 1 down. There are 3 steps. A Repeat can hold several arrows!'],
    grid: ['S..TTTT', 'TT...TT', 'TTTT...', 'TTTTTTB'],
    solution: P(L(3, 'right', 'right', 'down')),
    hints: [['Một bậc = → → ↓.', 'One step = → → ↓.'], ['Lặp 3 [→ → ↓].', 'Repeat 3 [→ → ↓].']],
  },
  {
    id: '2-15', zone: 2, title: ['{climbTitle}', '{climbTitle}'], loops: true, maxBlocks: 5,
    say: ['{Hero} {climb} lên cao. Mỗi chặng gồm mấy bước nhỉ?', '{Hero} {climb} up high. How many moves make one stage?'],
    grid: ['###B#', '###.#', '##B.#', '##.##', '#B.##', '#.###', 'S.###'],
    solution: [L(3, 'right', 'up', 'up')],
    hints: [['Mỗi chặng: sang phải một ô, rồi lên hai ô.', 'Each stage: one right, two up.'],
      ['Lặp 3 lần [ → ↑ ↑ ].', 'Repeat 3 × [ → ↑ ↑ ].']],
  },
  {
    id: '2-16', zone: 2, title: ['Thử thách {place2}', '{Place2} challenge'], loops: true, maxBlocks: 9,
    say: ['Màn cuối của {place2}! Xuống dốc, đi ngang, rồi lên dốc. Bạn là nhà lập trình giỏi rồi đó!',
      'Final {place2} level! Down, across, then up. You are a real coder now!'],
    grid: ['STTTTTT.B', '.BTTTT.BT', 'T.BTT.BTT', 'TT.B.BTTT'],
    solution: [L(3, 'down', 'right'), L(2, 'right'), L(3, 'up', 'right')],
    hints: [['Chia đường thành ba đoạn: xuống, ngang, lên.', 'Split it into three parts: down, across, up.'],
      ['Lặp 3 [ ↓ → ], Lặp 2 →, Lặp 3 [ ↑ → ].', 'Repeat 3 [ ↓ → ], Repeat 2 →, Repeat 3 [ ↑ → ].']],
  },
];
