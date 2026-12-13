// Zone 7: Turning Woods (Rừng Rẽ Hướng). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P, TURTLE } from './helpers.js';

// Big Bud Isle (Đảo Chồi Lớn, 7–8, harder) starts here.
export const zone = {
  id: 7, isle: 'choi2', name: ['Rừng Rẽ Hướng', 'Turning Woods'], skill: ['Hướng nhìn và rẽ', 'Facing and turning'], theme: 'jungle', ready: true,
  intro: ['Chào mừng tới Đảo Chồi Lớn! Ở đây {hero} không đi theo mũi tên nữa mà nhìn về một hướng: "Đi tới" là đi thẳng trước mặt, "Rẽ trái" và "Rẽ phải" là quay người tại chỗ. Mũi tên nhỏ cho biết {hero} đang nhìn về đâu. Xen giữa là số đến 1000, xem đồng hồ và xếp câu tiếng Anh.',
    'Welcome to Big Bud Isle! Here {hero} no longer follows arrows but faces a way: "Forward" steps straight ahead, "Turn left" and "Turn right" turn on the spot. The small arrow shows where {hero} is facing. In between: numbers to 1000, telling the time and English sentences.'],
  blocks: [...TURTLE, 'loop'],
};

export const levels = [
  // ───────── Zone 7: facing and turning (Big Bud Isle) ─────────
  {
    id: '7-1', zone: 7, title: ['Đi tới và rẽ phải', 'Forward and turn right'], turtle: true, face: 'right', maxBlocks: 8, blocks: TURTLE,
    say: ['{Hero} đang nhìn sang phải (xem mũi tên nhỏ). "Đi tới" là bước thẳng trước mặt. Tới góc thì "Rẽ phải" để quay mặt xuống dưới, rồi đi tiếp tới {item}.',
      '{Hero} is facing right (see the small arrow). "Forward" steps straight ahead. At the corner, "Turn right" to face down, then go on to the {item}.'],
    grid: ['S...', 'TTT.', 'TTTB'],
    solution: P('fwd', 'fwd', 'fwd', 'tr', 'fwd', 'fwd'),
    hints: [['Rẽ không làm {hero} bước đi, chỉ quay người thôi.', 'Turning does not move {hero}, it only turns.'], ['Đi tới 3 lần, Rẽ phải, Đi tới 2 lần.', 'Forward 3 times, Turn right, Forward 2 times.']],
  },
  { id: '7-2', zone: 7, title: ['Trăm, chục, đơn vị', 'Hundreds, tens, ones'], gen: { kind: 'place', mode: 'read', rounds: 3 } },
  {
    id: '7-3', zone: 7, title: ['Rẽ trái, rẽ phải', 'Left and right turns'], turtle: true, face: 'right', maxBlocks: 9, blocks: TURTLE,
    say: ['Lần này phải rẽ cả hai phía. Nhớ: rẽ trái hay phải là tính theo hướng {hero} đang nhìn, không phải theo màn hình!',
      'This time you turn both ways. Remember: left and right depend on where {hero} is facing, not on the screen!'],
    grid: ['TT..B', 'TT.TT', 'S..TT'],
    solution: P('fwd', 'fwd', 'tl', 'fwd', 'fwd', 'tr', 'fwd', 'fwd'),
    hints: [['Đứng sau lưng {hero} mà tưởng tượng: đường đi lên là ở bên tay trái hay tay phải?', 'Imagine standing behind {hero}: is the way up on the left hand or the right hand?'],
      ['Đi tới 2, Rẽ trái, Đi tới 2, Rẽ phải, Đi tới 2.', 'Forward 2, Turn left, Forward 2, Turn right, Forward 2.']],
  },
  { id: '7-4', zone: 7, title: ['Xem đồng hồ', 'Telling the time'], gen: { kind: 'clock', mins: [0, 30], rounds: 3 } },
  { id: '7-5', zone: 7, title: ['Đong nước', 'Measuring water'], gen: { kind: 'jugs', caps: [[2, 5], [3, 5], [2, 7], [3, 4]], steps: [2, 4] } },
  {
    id: '7-6', zone: 7, title: ['Vẽ hình vuông', 'Draw a square'], turtle: true, face: 'right', paint: true, loops: true, maxBlocks: 6, blocks: [...TURTLE, 'loop'],
    say: ['{Hero} cầm cọ! Một hình vuông có 4 cạnh bằng nhau và 4 góc giống nhau. Vẽ một cạnh và một góc, rồi Lặp lại.',
      '{Hero} has a brush! A square has 4 equal sides and 4 equal corners. Draw one side and one corner, then Repeat.'],
    grid: ['SBBB', 'B..B', 'B..B', 'BBBB'],
    solution: P(L(4, 'fwd', 'fwd', 'fwd', 'tr')),
    hints: [['Một cạnh là Đi tới 3 lần. Một góc là Rẽ phải.', 'One side is Forward 3 times. One corner is Turn right.'], ['Lặp 4 [Đi tới, Đi tới, Đi tới, Rẽ phải].', 'Repeat 4 [Forward, Forward, Forward, Turn right].']],
  },
  { id: '7-7', zone: 7, title: ['So sánh số có ba chữ số', 'Comparing 3-digit numbers'], gen: { kind: 'order', what: 'numbers', n: 5, min: 100, max: 999 } },
  {
    id: '7-8', zone: 7, title: ['Nhìn xuống dưới', 'Facing down'], turtle: true, face: 'down', loops: true, maxBlocks: 8, blocks: [...TURTLE, 'loop'],
    say: ['Khó hơn rồi: {hero} đang nhìn XUỐNG dưới. Khi nhìn xuống mà rẽ trái thì {hero} sẽ quay về phía nào?',
      'Harder now: {hero} is facing DOWN. Facing down, which way does {hero} face after turning left?'],
    grid: ['STTTT', '.TTBT', '.TT.T', '....T'],
    solution: P(L(3, 'fwd'), 'tl', L(3, 'fwd'), 'tl', L(2, 'fwd')),
    hints: [['Nhìn xuống mà rẽ trái là quay sang phải màn hình. Thử xoay tờ giấy hoặc tự đứng quay người xem!', 'Facing down, a left turn points to the right of the screen. Try turning around yourself!'],
      ['Lặp 3 [Đi tới], Rẽ trái, Lặp 3 [Đi tới], Rẽ trái, Lặp 2 [Đi tới].', 'Repeat 3 [Forward], Turn left, Repeat 3 [Forward], Turn left, Repeat 2 [Forward].']],
  },
  { id: '7-9', zone: 7, title: ['Xếp câu tiếng Anh', 'Build an English sentence'], gen: { kind: 'order', what: 'sentence', len: [3, 4] } },
  { id: '7-10', zone: 7, title: ['Cân gạo', 'Weighing rice'], gen: { kind: 'weigh', sets: [[1, 2, 5], [1, 2, 4], [2, 3, 5]], rounds: 2 } },
  {
    id: '7-11', zone: 7, title: ['Cầu thang', 'Staircase'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'loop'],
    say: ['Leo cầu thang và nhặt {items} trên mỗi bậc. Mỗi bậc giống hệt nhau, vậy chỉ cần viết một bậc rồi Lặp.',
      'Climb the stairs and pick up the {items} on each step. Every step is the same, so write one step and Repeat it.'],
    grid: ['TTTB', 'TTB.', 'TB.T', 'S.TT'],
    solution: P(L(3, 'fwd', 'tl', 'fwd', 'tr')),
    hints: [['Một bậc: đi tới, quay lên, đi tới, quay lại hướng cũ.', 'One step: forward, face up, forward, face the old way again.'], ['Lặp 3 [Đi tới, Rẽ trái, Đi tới, Rẽ phải].', 'Repeat 3 [Forward, Turn left, Forward, Turn right].']],
  },
  { id: '7-12', zone: 7, title: ['Tháp số khó', 'Harder number pyramid'], gen: { kind: 'pyramid', rows: 4, holes: 6, lo: 3, hi: 12, bottomHoles: true } },
  { id: '7-13', zone: 7, title: ['Đồng hồ 15 phút', 'Quarter hours'], gen: { kind: 'clock', mins: [0, 15, 30, 45], rounds: 4 } },
  {
    id: '7-14', zone: 7, title: ['Thử thách: vẽ đường rắn', 'Challenge: snake path'], turtle: true, face: 'right', paint: true, loops: true, maxBlocks: 13, blocks: [...TURTLE, 'loop'],
    say: ['Tô kín cả hình vuông bằng một đường rắn lượn: sang phải, quay xuống, sang trái, quay xuống… Tìm đoạn lặp lại và chỉ dùng 13 khối!',
      'Paint the whole square with a snake path: right, turn down, left, turn down… Find the part that repeats and use only 13 blocks!'],
    grid: ['SBBB', 'BBBB', 'BBBB', 'BBBB'],
    solution: P(L(2, 'fwd', 'fwd', 'fwd', 'tr', 'fwd', 'tr', 'fwd', 'fwd', 'fwd', 'tl', 'fwd', 'tl')),
    hints: [['Hai hàng đầu (sang phải rồi quay về) giống hệt hai hàng sau.', 'The first two rows (right, then back) are the same as the next two.'],
      ['Lặp 2 [Đi tới ×3, Rẽ phải, Đi tới, Rẽ phải, Đi tới ×3, Rẽ trái, Đi tới, Rẽ trái].', 'Repeat 2 [Forward ×3, Turn right, Forward, Turn right, Forward ×3, Turn left, Forward, Turn left].']],
  },
];
