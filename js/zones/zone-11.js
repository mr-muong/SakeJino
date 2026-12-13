// Zone 11: Shape Studio (Xưởng Vẽ Hình). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
// Grade 2, harder end: drawing with a pen (pen up / pen down), broken lines, measuring, calendars, picture graphs,
// certain / possible / impossible, quadrilaterals; Vietnamese l / n, an / ang, words by topic.
import { L, STAR, P, TURTLE } from './helpers.js';

const PEN = [...TURTLE, 'loop', 'pu', 'pd'];

export const zone = {
  id: 11, isle: 'choi2', name: ['Xưởng Vẽ Hình', 'Shape Studio'], skill: ['Vẽ bằng bút, đo và lịch', 'Drawing, measuring and calendars'], theme: 'jungle', ready: true,
  intro: ['Ở xưởng vẽ, {hero} cầm một cây bút ✏️: đi tới đâu là vẽ tới đó. Bút đang hạ mà đi ra ngoài hình là lem, nên khi cần đi qua chỗ trống thì nhấc bút lên. Xen giữa là đường gấp khúc, đo độ dài, xem lịch, biểu đồ tranh, hình tứ giác và chính tả.',
    'In the studio {hero} holds a pen ✏️: wherever {hero} goes, it draws. Going off the picture with the pen down makes a smudge, so lift the pen to cross an empty spot. In between: broken lines, measuring, calendars, picture graphs, four-sided shapes and Vietnamese spelling.'],
  blocks: [...PEN, 'call'],
};

export const levels = [
  // ───────── Zone 11: drawing with a pen + grade-2 maths and Vietnamese ─────────
  {
    id: '11-1', zone: 11, title: ['Vẽ chữ L', 'Draw the letter L'], turtle: true, paint: true, pen: true, face: 'down', loops: true, maxBlocks: 5, blocks: [...TURTLE, 'loop'],
    say: ['{Hero} cầm bút ✏️: ô nào {hero} đi qua sẽ được vẽ. Vẽ hết các ô viền nét đứt để thành chữ L. Đừng đi ra ngoài hình kẻo lem! Chỉ dùng 5 khối.',
      '{Hero} holds a pen ✏️: every cell {hero} walks on gets drawn. Draw all the dashed cells to make the letter L. Do not leave the picture or it smudges! Use only 5 blocks.'],
    grid: ['S....', 'B....', 'B....', 'BBBB.', '.....'],
    solution: P(L(3, 'fwd'), 'tl', L(3, 'fwd')),
    hints: [['{Hero} đang nhìn xuống. Đi tới 3 bước, rồi rẽ để nhìn sang phải.', '{Hero} is facing down. Go forward 3 steps, then turn to face right.'],
      ['Lặp 3 [Đi tới], Rẽ trái, Lặp 3 [Đi tới]. (Nhìn xuống mà rẽ trái thì quay sang bên phải màn hình.)', 'Repeat 3 [Forward], Turn left, Repeat 3 [Forward]. (Facing down, a left turn points to the right of the screen.)']],
  },
  { id: '11-2', zone: 11, title: ['Đường gấp khúc', 'Broken lines'], gen: { kind: 'polyline', rounds: 3, modes: ['count', 'total', 'total'] } },
  { id: '11-3', zone: 11, title: ['Chính tả: l hay n', 'Spelling: l or n'], gen: { kind: 'vspell', sets: ['ln'], rounds: 6 } },
  { id: '11-4', zone: 11, title: ['Đo độ dài', 'Measuring length'], gen: { kind: 'measure', rounds: 4, modes: ['ruler', 'unit', 'ruler', 'convert'] } },
  {
    id: '11-5', zone: 11, title: ['Vạch kẻ đường', 'Road markings'], turtle: true, paint: true, pen: true, face: 'right', loops: true, needLift: true, maxBlocks: 8, blocks: PEN,
    say: ['Vẽ vạch kẻ đường: các đoạn ngắn cách nhau bởi chỗ trống. Khối ✏️↑ "Nhấc bút" để đi mà không vẽ, ✏️↓ "Hạ bút" để vẽ tiếp. Chỉ dùng 8 khối.',
      'Paint the road markings: short dashes with gaps between them. ✏️↑ "Pen up" lets {hero} move without drawing, ✏️↓ "Pen down" draws again. Use only 8 blocks.'],
    grid: ['..........', 'SB..BB..BB', '..........'],
    solution: P('fwd', L(2, 'pu', 'fwd', 'fwd', 'pd', 'fwd', 'fwd')),
    hints: [['Mỗi lần lặp: nhấc bút, đi qua 2 ô trống, hạ bút, vẽ 2 ô.', 'Each round: pen up, cross 2 empty cells, pen down, draw 2 cells.'],
      ['Đi tới, rồi Lặp 2 [Nhấc bút, Đi tới, Đi tới, Hạ bút, Đi tới, Đi tới].', 'Forward, then Repeat 2 [Pen up, Forward, Forward, Pen down, Forward, Forward].']],
  },
  { id: '11-6', zone: 11, title: ['Từ theo chủ đề', 'Words by topic'], gen: { kind: 'vsort', set: 'topic', n: 9 } },
  { id: '11-7', zone: 11, title: ['Xem lịch', 'Read the calendar'], gen: { kind: 'calendar', rounds: 4, modes: ['weekday', 'first', 'next', 'count'] } },
  { id: '11-8', zone: 11, title: ['Biểu đồ tranh', 'Picture graph'], gen: { kind: 'chart', rounds: 4, modes: ['count', 'most', 'diff', 'total'] } },
  {
    id: '11-9', zone: 11, title: ['Vẽ cầu thang', 'Draw a staircase'], turtle: true, paint: true, pen: true, face: 'down', loops: true, maxBlocks: 5, blocks: PEN,
    say: ['Vẽ một cầu thang đi xuống. Mỗi bậc giống hệt nhau: tìm một bậc rồi cho vào khối Lặp. Chỉ dùng 5 khối.',
      'Draw a staircase going down. Every step is the same: find one step and put it in a Repeat. Use only 5 blocks.'],
    grid: ['S.....', 'BB....', '.BB...', '..BB..', '...BB.'],
    solution: P(L(4, 'fwd', 'tl', 'fwd', 'tr')),
    hints: [['Một bậc: đi xuống 1 ô, quay sang phải, đi 1 ô, rồi quay xuống lại.', 'One step: down 1 cell, turn to face right, 1 cell, then turn to face down again.'],
      ['Lặp 4 [Đi tới, Rẽ trái, Đi tới, Rẽ phải].', 'Repeat 4 [Forward, Turn left, Forward, Turn right].']],
  },
  { id: '11-10', zone: 11, title: ['Chính tả: an hay ang', 'Spelling: an or ang'], gen: { kind: 'vspell', sets: ['anang'], rounds: 6 } },
  { id: '11-11', zone: 11, title: ['Hình tứ giác', 'Four-sided shapes'], gen: { kind: 'shapes', rounds: 4, modes: ['which', 'count', 'which', 'count'] } },
  { id: '11-12', zone: 11, title: ['Chắc chắn, có thể, không thể', 'Certain, possible, impossible'], gen: { kind: 'chance', rounds: 4 } },
  { id: '11-13', zone: 11, title: ['Xếp từ thành câu', 'Build a Vietnamese sentence'], gen: { kind: 'vorder', len: [5, 7] } },
  { id: '11-14', zone: 11, title: ['Nghe và chọn', 'Listen and pick'], gen: { kind: 'listen', rounds: 4, choices: 4 } },
  {
    id: '11-15', zone: 11, title: ['Ba ô cửa sổ', 'Three windows'], turtle: true, paint: true, pen: true, face: 'right', loops: true, fnLevel: true, needLift: true, maxBlocks: 10, blocks: [...PEN, 'call'],
    say: ['Vẽ ba ô cửa sổ vuông giống hệt nhau. Vẽ MỘT ô trong khối ⭐, rồi dùng ⭐ ba lần; giữa hai ô nhớ nhấc bút. Chỉ dùng 10 khối (tính cả khối ⭐).',
      'Draw three identical square windows. Draw ONE window inside the ⭐ block, then use ⭐ three times; lift the pen between them. Use only 10 blocks (the ⭐ block counts too).'],
    grid: ['SB.BB.BB', 'BB.BB.BB', '........'],
    solution: P(L(3, STAR, 'pu', 'fwd', 'fwd', 'fwd', 'pd')), solutionFn: P(L(4, 'fwd', 'tr')),
    hints: [['Một ô cửa sổ: đi tới rồi rẽ phải, làm 4 lần là về chỗ cũ.', 'One window: forward then turn right, 4 times, and you are back where you started.'],
      ['⭐ = Lặp 4 [Đi tới, Rẽ phải]. Chương trình chính: Lặp 3 [⭐, Nhấc bút, Đi tới ×3, Hạ bút].', '⭐ = Repeat 4 [Forward, Turn right]. Main program: Repeat 3 [⭐, Pen up, Forward ×3, Pen down].']],
  },
];
