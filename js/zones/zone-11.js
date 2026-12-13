// Zone 11: Shape Studio (Xưởng Vẽ Hình). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
// Grade 2, harder end: drawing with a pen (pen up / pen down), broken lines, measuring, calendars, picture graphs,
// certain / possible / impossible, quadrilaterals; Vietnamese l / n, an / ang, words by topic.
import { L, STAR, P, TURTLE } from './helpers.js';

const PEN = [...TURTLE, 'loop', 'pu', 'pd'];

export const zone = {
  id: 11, isle: 'choi2', name: ['Xưởng Vẽ Hình', 'Shape Studio'], skill: ['Vẽ bằng bút', 'Drawing with a pen'], theme: 'jungle', ready: true,
  intro: ['Ở xưởng vẽ, {hero} cầm một cây bút ✏️: đi tới đâu là vẽ tới đó. Bút đang hạ mà đi ra ngoài hình là lem, nên khi cần đi qua chỗ trống thì nhấc bút lên. Bé vẽ hình vuông, chữ U, chữ E, dấu cộng, tường lâu đài; xen giữa là chuỗi hạt và tháp số.',
    'In the studio {hero} holds a pen ✏️: wherever {hero} goes, it draws. Going off the picture with the pen down makes a smudge, so lift the pen to cross an empty spot. Draw squares, the letters U and E, a plus sign and a castle wall; in between: bead strings and a number pyramid.'],
  blocks: [...PEN, 'call'],
};

export const levels = [
  // ───────── Zone 11: coding levels and thinking puzzles (study games moved to door 1, js/school) ─────────
  {
    id: '11-1', zone: 11, title: ['Vẽ chữ L', 'Draw the letter L'], turtle: true, paint: true, pen: true, face: 'down', loops: true, maxBlocks: 5, blocks: [...TURTLE, 'loop'],
    say: ['{Hero} cầm bút ✏️: ô nào {hero} đi qua sẽ được vẽ. Vẽ hết các ô viền nét đứt để thành chữ L. Đừng đi ra ngoài hình kẻo lem! Chỉ dùng 5 khối.',
      '{Hero} holds a pen ✏️: every cell {hero} walks on gets drawn. Draw all the dashed cells to make the letter L. Do not leave the picture or it smudges! Use only 5 blocks.'],
    grid: ['S....', 'B....', 'B....', 'BBBB.', '.....'],
    solution: P(L(3, 'fwd'), 'tl', L(3, 'fwd')),
    hints: [['{Hero} đang nhìn xuống. Đi tới 3 bước, rồi rẽ để nhìn sang phải.', '{Hero} is facing down. Go forward 3 steps, then turn to face right.'],
      ['Lặp 3 [Đi tới], Rẽ trái, Lặp 3 [Đi tới]. (Nhìn xuống mà rẽ trái thì quay sang bên phải màn hình.)', 'Repeat 3 [Forward], Turn left, Repeat 3 [Forward]. (Facing down, a left turn points to the right of the screen.)']],
  },
  {
    id: '11-16', zone: 11, title: ['Vẽ hình vuông', 'Draw a square'], turtle: true, paint: true, pen: true, face: 'right', loops: true, maxBlocks: 4, blocks: PEN,
    say: ['Vẽ một hình vuông, mỗi cạnh 2 bước. Một cạnh là "Lặp 2 [Đi tới]", rồi rẽ phải. Đặt cả hai vào một khối Lặp nữa. Chỉ 4 khối!',
      'Draw a square, 2 steps on each side. One side is "Repeat 2 [Forward]", then turn right. Put both inside another Repeat. Only 4 blocks!'],
    grid: ['SBB', 'B.B', 'BBB'],
    solution: P(L(4, L(2, 'fwd'), 'tr')),
    hints: [['Hình vuông có 4 cạnh và 4 góc giống nhau.', 'A square has 4 sides and 4 corners, all the same.'],
      ['Lặp 4 [Lặp 2 [Đi tới], Rẽ phải].', 'Repeat 4 [Repeat 2 [Forward], Turn right].']],
  },
  {
    id: '11-5', zone: 11, title: ['Vạch kẻ đường', 'Road markings'], turtle: true, paint: true, pen: true, face: 'right', loops: true, needLift: true, maxBlocks: 8, blocks: PEN,
    say: ['Vẽ vạch kẻ đường: các đoạn ngắn cách nhau bởi chỗ trống. Khối ✏️↑ "Nhấc bút" để đi mà không vẽ, ✏️↓ "Hạ bút" để vẽ tiếp. Chỉ dùng 8 khối.',
      'Paint the road markings: short dashes with gaps between them. ✏️↑ "Pen up" lets {hero} move without drawing, ✏️↓ "Pen down" draws again. Use only 8 blocks.'],
    grid: ['..........', 'SB..BB..BB', '..........'],
    solution: P('fwd', L(2, 'pu', 'fwd', 'fwd', 'pd', 'fwd', 'fwd')),
    hints: [['Mỗi lần lặp: nhấc bút, đi qua 2 ô trống, hạ bút, vẽ 2 ô.', 'Each round: pen up, cross 2 empty cells, pen down, draw 2 cells.'],
      ['Đi tới, rồi Lặp 2 [Nhấc bút, Đi tới, Đi tới, Hạ bút, Đi tới, Đi tới].', 'Forward, then Repeat 2 [Pen up, Forward, Forward, Pen down, Forward, Forward].']],
  },
  {
    id: '11-17', zone: 11, title: ['Vẽ chữ U', 'Draw the letter U'], turtle: true, paint: true, pen: true, face: 'down', loops: true, maxBlocks: 8, blocks: PEN,
    say: ['Vẽ chữ U: xuống, sang phải, rồi lên. {Hero} đang nhìn xuống, nhớ rẽ cho đúng phía! Chỉ 8 khối.',
      'Draw the letter U: down, across to the right, then up. {Hero} is facing down, so turn the right way! Only 8 blocks.'],
    grid: ['S...B', 'B...B', 'B...B', 'BBBBB'],
    solution: P(L(3, 'fwd'), 'tl', L(4, 'fwd'), 'tl', L(3, 'fwd')),
    hints: [['Nhìn xuống mà rẽ trái thì quay sang phải màn hình. Ở đáy, rẽ trái lần nữa để nhìn lên.', 'Facing down, a left turn points to the right of the screen. At the bottom, turn left again to face up.'],
      ['Lặp 3 [Đi tới], Rẽ trái, Lặp 4 [Đi tới], Rẽ trái, Lặp 3 [Đi tới].', 'Repeat 3 [Forward], Turn left, Repeat 4 [Forward], Turn left, Repeat 3 [Forward].']],
  },
  { id: '11-21', zone: 11, title: ['Chuỗi hạt khó', 'Harder bead strings'], gen: { kind: 'pattern', unit: [3, 4], gaps: 3 } },
  {
    id: '11-18', zone: 11, title: ['Vẽ dấu cộng', 'Draw a plus sign'], turtle: true, paint: true, pen: true, face: 'up', loops: true, maxBlocks: 8, blocks: PEN,
    say: ['{Hero} đứng giữa dấu cộng. Vẽ một nhánh: đi ra 2 bước, quay đầu, đi về 2 bước, rồi rẽ sang nhánh tiếp theo. Đi lại trên nét đã vẽ thì không lem. Chỉ 8 khối!',
      '{Hero} stands in the middle of the plus. Draw one arm: out 2 steps, turn around, back 2 steps, then turn to the next arm. Walking on a line already drawn does not smudge. Only 8 blocks!'],
    grid: ['..B..', '..B..', 'BBSBB', '..B..', '..B..'],
    solution: P(L(4, L(2, 'fwd'), L(2, 'tr'), L(2, 'fwd'), 'tl')),
    hints: [['Đi về tới giữa thì {hero} nhìn ngược nhánh vừa vẽ. Rẽ trái là quay sang nhánh mới.', 'Back in the middle, {hero} faces away from the arm just drawn. Turn left to face the next arm.'],
      ['Lặp 4 [Lặp 2 [Đi tới], Lặp 2 [Rẽ phải], Lặp 2 [Đi tới], Rẽ trái].', 'Repeat 4 [Repeat 2 [Forward], Repeat 2 [Turn right], Repeat 2 [Forward], Turn left].']],
  },
  {
    id: '11-9', zone: 11, title: ['Vẽ cầu thang', 'Draw a staircase'], turtle: true, paint: true, pen: true, face: 'down', loops: true, maxBlocks: 5, blocks: PEN,
    say: ['Vẽ một cầu thang đi xuống. Mỗi bậc giống hệt nhau: tìm một bậc rồi cho vào khối Lặp. Chỉ dùng 5 khối.',
      'Draw a staircase going down. Every step is the same: find one step and put it in a Repeat. Use only 5 blocks.'],
    grid: ['S.....', 'BB....', '.BB...', '..BB..', '...BB.'],
    solution: P(L(4, 'fwd', 'tl', 'fwd', 'tr')),
    hints: [['Một bậc: đi xuống 1 ô, quay sang phải, đi 1 ô, rồi quay xuống lại.', 'One step: down 1 cell, turn to face right, 1 cell, then turn to face down again.'],
      ['Lặp 4 [Đi tới, Rẽ trái, Đi tới, Rẽ phải].', 'Repeat 4 [Forward, Turn left, Forward, Turn right].']],
  },
  {
    id: '11-19', zone: 11, title: ['Vẽ chữ E', 'Draw the letter E'], turtle: true, paint: true, pen: true, face: 'right', loops: true, maxBlocks: 11, blocks: [...TURTLE, 'loop'],
    say: ['Chữ E có ba nét ngang giống hệt nhau. Vẽ một nét: đi ra 3 bước, quay đầu, đi về; rồi xuống 2 ô tới nét sau. Chỉ 11 khối!',
      'The letter E has three identical bars. Draw one bar: out 3 steps, turn around, back; then down 2 squares to the next bar. Only 11 blocks!'],
    grid: ['SBBB', 'B...', 'BBBB', 'B...', 'BBBB'],
    solution: P(L(3, L(3, 'fwd'), L(2, 'tr'), L(3, 'fwd'), 'tl', L(2, 'fwd'), 'tl')),
    hints: [['Về tới cột trái, {hero} nhìn sang trái: rẽ trái để nhìn xuống.', 'Back at the left column, {hero} faces left: turn left to face down.'],
      ['Lặp 3 [Lặp 3 [Đi tới], Lặp 2 [Rẽ phải], Lặp 3 [Đi tới], Rẽ trái, Lặp 2 [Đi tới], Rẽ trái].', 'Repeat 3 [Repeat 3 [Forward], Repeat 2 [Turn right], Repeat 3 [Forward], Turn left, Repeat 2 [Forward], Turn left].']],
  },
  { id: '11-22', zone: 11, title: ['Tháp số 5 tầng', 'Five-floor pyramid'], gen: { kind: 'pyramid', rows: 5, holes: 7, lo: 1, hi: 5, bottomHoles: true } },
  {
    id: '11-20', zone: 11, title: ['Tường lâu đài', 'The castle wall'], turtle: true, paint: true, pen: true, face: 'right', loops: true, maxBlocks: 10, blocks: [...TURTLE, 'loop'],
    say: ['Vẽ đỉnh tường lâu đài: sang 1, lên 1, sang 1, xuống 1, rồi sang 1. Mẫu này lặp lại 3 lần. Chỉ 10 khối!',
      'Draw the top of the castle wall: across 1, up 1, across 1, down 1, then across 1. The pattern repeats 3 times. Only 10 blocks!'],
    grid: ['.BB.BB.BB.', 'SBBBBBBBBB'],
    solution: P(L(3, 'fwd', 'tl', 'fwd', 'tr', 'fwd', 'tr', 'fwd', 'tl', 'fwd')),
    hints: [['Một mẫu: đi tới, lên, sang, xuống, đi tới.', 'One pattern: forward, up, across, down, forward.'],
      ['Lặp 3 [Đi tới, Rẽ trái, Đi tới, Rẽ phải, Đi tới, Rẽ phải, Đi tới, Rẽ trái, Đi tới].', 'Repeat 3 [Forward, Turn left, Forward, Turn right, Forward, Turn right, Forward, Turn left, Forward].']],
  },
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
