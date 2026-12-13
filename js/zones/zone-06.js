// Zone 6: Creator Peak (Đỉnh Núi Sáng Tạo). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, STAR, P } from './helpers.js';

export const zone = {
  id: 6, name: ['Đỉnh Núi Sáng Tạo', 'Creator Peak'], skill: ['Tự thiết kế', 'Design your own'], theme: 'peak', ready: true,
  intro: ['Lên tới đỉnh núi, bé không chỉ giải đố nữa mà còn tự sáng tạo: vẽ tranh bằng lệnh, giải tháp số, ô số bí ẩn, mật thư, cân thăng bằng, và tự thiết kế màn chơi để đố Ba Mẹ!',
    'At the peak you do more than solve puzzles, you create: draw pictures with code, crack number pyramids, mystery squares, secret messages and balance scales, and design your own levels to challenge your parents!'],
  blocks: ['up', 'right', 'down', 'left', 'loop', 'call'],
};

export const levels = [
  // ───────── Zone 6: create (draw with code, logic puzzles, design your own level) ─────────
  {
    id: '6-1', zone: 6, title: ['Vẽ khung tranh', 'Draw a frame'], paint: true, loops: true, maxBlocks: 8, blocks: ['up', 'right', 'down', 'left', 'loop'],
    say: ['{Hero} cầm cọ! Ô nào {hero} đi qua sẽ được tô màu. Hãy tô hết các ô có viền nét đứt để vẽ một khung tranh vuông.',
      '{Hero} has a brush! Every cell {hero} walks on gets painted. Paint all the dashed cells to draw a square frame.'],
    grid: ['SBBBB', 'B...B', 'B...B', 'B...B', 'BBBBB'],
    solution: P(L(4, 'right'), L(4, 'down'), L(4, 'left'), L(3, 'up')),
    hints: [['Mỗi cạnh là một đường thẳng: dùng khối Lặp cho từng cạnh.', 'Each side is a straight line: use a Repeat for each side.'], ['Lặp 4 →, Lặp 4 ↓, Lặp 4 ←, Lặp 3 ↑.', 'Repeat 4 →, Repeat 4 ↓, Repeat 4 ←, Repeat 3 ↑.']],
  },
  { id: '6-2', zone: 6, title: ['Tháp số', 'Number pyramid'], gen: { kind: 'pyramid', rows: 3, holes: 3, lo: 5, hi: 25 } },
  { id: '6-3', zone: 6, title: ['Thiết kế màn đầu tiên', 'Design your first level'], gen: { kind: 'builder', w: 6, h: 5, items: 3, minPath: 8 } },
  { id: '6-4', zone: 6, title: ['Ô số bí ẩn', 'Mystery square'], gen: { kind: 'sudoku', blanks: 6 } },
  {
    id: '6-5', zone: 6, title: ['Vẽ ngọn núi', 'Draw a mountain'], paint: true, loops: true, maxBlocks: 6, blocks: ['up', 'right', 'down', 'left', 'loop'],
    say: ['Vẽ một ngọn núi: leo lên như bậc thang, rồi đi xuống như bậc thang.', 'Draw a mountain: climb up like stairs, then come down like stairs.'],
    grid: ['..BB...', '.BBBB..', 'BB..BB.', 'S....BB'],
    solution: P(L(3, 'up', 'right'), L(3, 'down', 'right')),
    hints: [['Lên núi: mỗi bậc là ↑ rồi →.', 'Going up: each step is ↑ then →.'], ['Lặp 3 [↑ →], rồi Lặp 3 [↓ →].', 'Repeat 3 [↑ →], then Repeat 3 [↓ →].']],
  },
  { id: '6-6', zone: 6, title: ['Cân thăng bằng', 'Balance the scales'], gen: { kind: 'balance', rounds: 3 } },
  {
    id: '6-13', zone: 6, title: ['Vẽ chữ U', 'Draw a U'], paint: true, loops: true, maxBlocks: 6, blocks: ['up', 'right', 'down', 'left', 'loop'],
    say: ['Vẽ một chữ U thật to: đi xuống, sang phải, rồi đi lên.', 'Draw a big letter U: go down, go right, then go up.'],
    grid: ['S...B', 'B...B', 'B...B', 'BBBBB'],
    solution: P(L(3, 'down'), L(4, 'right'), L(3, 'up')),
    hints: [['Ba nét thẳng: mỗi nét một khối Lặp.', 'Three straight lines: one Repeat each.'], ['Lặp 3 ↓, Lặp 4 →, Lặp 3 ↑.', 'Repeat 3 ↓, Repeat 4 →, Repeat 3 ↑.']],
  },
  {
    id: '6-8', zone: 6, title: ['Vẽ ba ngọn tháp', 'Draw three towers'], paint: true, loops: true, maxBlocks: 9, fnLevel: true,
    say: ['Ba ngọn tháp giống hệt nhau. Vẽ MỘT ngọn tháp trong khối ⭐, rồi dùng ⭐ ba lần.', 'Three identical towers. Draw ONE tower inside the ⭐ block, then use ⭐ three times.'],
    grid: ['BB.BB.BB..', 'BB.BB.BB..', 'BB.BB.BB..', 'SBBBBBBBBB'],
    solution: P(L(3, STAR)), solutionFn: P(L(3, 'up'), 'right', L(3, 'down'), 'right', 'right'),
    hints: [['Một ngọn tháp: lên 3, sang phải 1, xuống 3, rồi sang phải 2 tới tháp sau.', 'One tower: up 3, right 1, down 3, then right 2 to the next one.'], ['⭐ = Lặp 3 ↑, →, Lặp 3 ↓, →, →. Chương trình chính: Lặp 3 [⭐].', '⭐ = Repeat 3 ↑, →, Repeat 3 ↓, →, →. Main program: Repeat 3 [⭐].']],
  },
  { id: '6-9', zone: 6, title: ['Tháp số 4 tầng', 'Four-floor pyramid'], gen: { kind: 'pyramid', rows: 4, holes: 5, lo: 2, hi: 9, bottomHoles: true } },
  { id: '6-10', zone: 6, title: ['Mật thư', 'Secret message'], gen: { kind: 'cipher' } },
  { id: '6-11', zone: 6, title: ['Ô số bí ẩn khó', 'Harder mystery square'], gen: { kind: 'sudoku', blanks: 9 } },
  { id: '6-12', zone: 6, title: ['Đố Ba Mẹ', 'Challenge your parents'], gen: { kind: 'builder', mode: 'challenge', w: 7, h: 5, items: 4, minPath: 12 } },
];
