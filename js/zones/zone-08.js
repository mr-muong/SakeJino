// Zone 8: Sensor Maze (Mê Cung Cảm Biến). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { IF, TURTLE, UNTIL } from './helpers.js';

export const zone = {
  id: 8, isle: 'choi2', name: ['Mê Cung Cảm Biến', 'Sensor Maze'], skill: ['Lặp tới khi và cảm biến', 'Repeat until and sensors'], theme: 'maze', ready: true,
  intro: ['Mê cung quá dài để đếm bước! {Hero} có khối "Lặp tới đích" và các cảm biến: biết phía trước có bị chặn không, bên trái hay bên phải có đường không. Viết một chương trình ngắn để {hero} tự tìm đường, giống robot thật. Xen giữa là mật thư, ô số bí ẩn và cân thăng bằng để nghỉ tay.',
    'The maze is too long to count steps! {Hero} gets "Repeat until the goal" and sensors: is the way ahead blocked, is there a path on the left or right? Write a short program so {hero} finds the way alone, like a real robot. In between: a secret message, a mystery square and balance scales for a break.'],
  blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
};

export const levels = [
  // ───────── Zone 8: coding levels and thinking puzzles (study games moved to door 1, js/school) ─────────
  {
    id: '8-1', zone: 8, title: ['Lặp tới đích', 'Repeat until the goal'], turtle: true, face: 'right', loops: true, maxBlocks: 2, blocks: [...TURTLE, 'loop', 'until'],
    say: ['Đường dài quá, khối Lặp không đếm hết! Khối "Lặp tới đích" chạy mãi tới khi {hero} tới {item} thì tự dừng. Chỉ dùng 2 khối nhé.',
      'The path is too long for a counted Repeat! "Repeat until the goal" keeps going until {hero} reaches the {item}, then stops by itself. Use only 2 blocks.'],
    grid: ['S..............B'],
    solution: [UNTIL('fwd')],
    hints: [['Không cần đếm bước: để khối "Lặp tới đích" lo việc đó.', 'No need to count steps: let "Repeat until the goal" do it.'], ['Lặp tới đích [Đi tới].', 'Repeat until the goal [Forward].']],
  },
  {
    id: '8-4', zone: 8, title: ['Cảm biến phía trước', 'The front sensor'], turtle: true, face: 'right', loops: true, maxBlocks: 4, blocks: [...TURTLE, 'until', 'ifF'],
    say: ['{Hero} có cảm biến 🧱: biết phía trước có bị chặn không. Đường xoắn ốc này luôn rẽ phải ở góc. Chỉ 4 khối: Lặp tới đích, Nếu phía trước bị chặn thì Rẽ phải, Đi tới.',
      '{Hero} has a 🧱 sensor: it knows if the way ahead is blocked. This spiral always turns right at corners. Only 4 blocks: Repeat until the goal, If blocked ahead then Turn right, Forward.'],
    grid: ['S....', '####.', '..B#.', '.###.', '.....'],
    solution: [UNTIL(IF('F', 'tr'), 'fwd')],
    hints: [['Ở mỗi bước, {hero} hỏi: phía trước có bị chặn không? Có thì rẽ phải, rồi đi tới.', 'At every step {hero} asks: is the way ahead blocked? If so turn right, then go forward.'],
      ['Lặp tới đích [Nếu 🧱 thì Rẽ phải; Đi tới].', 'Repeat until the goal [If 🧱 then Turn right; Forward].']],
  },
  {
    id: '8-20', zone: 8, title: ['Cầu thang dài', 'The long staircase'], turtle: true, face: 'right', loops: true, maxBlocks: 5, blocks: [...TURTLE, 'loop', 'until'],
    say: ['Cầu thang này dài lắm, đếm bậc mỏi cả mắt! Viết MỘT bậc trong khối "Lặp tới đích": {hero} cứ leo mãi tới khi lấy được {item} trên đỉnh.',
      'This staircase is very long, counting the steps is tiring! Write ONE step inside "Repeat until the goal": {hero} keeps climbing until the {item} at the top.'],
    grid: ['TTTTTTTTB', 'TTTTTTT..', 'TTTTTT..T', 'TTTTT..TT', 'TTTT..TTT', 'TTT..TTTT', 'TT..TTTTT', 'T..TTTTTT', 'S.TTTTTTT'],
    solution: [UNTIL('fwd', 'tl', 'fwd', 'tr')],
    hints: [['Một bậc: đi tới, quay lên, đi tới, quay lại.', 'One step: forward, face up, forward, face the old way.'],
      ['Lặp tới đích [Đi tới, Rẽ trái, Đi tới, Rẽ phải].', 'Repeat until the goal [Forward, Turn left, Forward, Turn right].']],
  },
  {
    id: '8-8', zone: 8, title: ['Đường quanh co', 'Winding path'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifLo', 'ifRo'],
    say: ['Đường này rẽ trái rồi lại rẽ phải, không đều. Dùng hai cảm biến: bên trái có đường thì rẽ trái, bên phải có đường thì rẽ phải, rồi đi tới.',
      'This path turns left and right, all mixed up. Use two sensors: path on the left, turn left; path on the right, turn right; then forward.'],
    grid: ['S..####', '##.#..B', '##.#.##', '##...##'],
    solution: [UNTIL(IF('Lo', 'tl'), IF('Ro', 'tr'), 'fwd')],
    hints: [['Ở đoạn thẳng, hai bên đều là cây nên {hero} cứ đi tới. Ở góc chỉ có một bên có đường.', 'On straight parts both sides are blocked, so {hero} just goes forward. At a corner only one side is open.'],
      ['Lặp tới đích [Nếu ↰ thì Rẽ trái; Nếu ↱ thì Rẽ phải; Đi tới].', 'Repeat until the goal [If ↰ then Turn left; If ↱ then Turn right; Forward].']],
  },
  { id: '8-11', zone: 8, title: ['Mật thư', 'Secret message'], gen: { kind: 'cipher' } },
  {
    id: '8-10', zone: 8, title: ['Bám tường trái', 'Follow the left wall'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
    say: ['Mẹo của người đi mê cung: luôn đưa tay trái chạm tường. Có đường bên trái thì rẽ trái; phía trước bị chặn thì rẽ phải; rồi đi tới.',
      'A maze trick: always keep your left hand on the wall. Path on the left: turn left; blocked ahead: turn right; then forward.'],
    grid: ['STTTTTT', '.T...TT', '...T.TT', 'TTTT..B'],
    solution: [UNTIL(IF('Lo', 'tl'), IF('F', 'tr'), 'fwd')],
    hints: [['Thứ tự rất quan trọng: hỏi bên trái trước, rồi mới hỏi phía trước.', 'The order matters: ask about the left first, then about the front.'],
      ['Lặp tới đích [Nếu ↰ thì Rẽ trái; Nếu 🧱 thì Rẽ phải; Đi tới].', 'Repeat until the goal [If ↰ then Turn left; If 🧱 then Turn right; Forward].']],
  },
  {
    id: '8-21', zone: 8, title: ['Bám tường phải', 'Follow the right wall'], turtle: true, face: 'left', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
    say: ['Mê cung này cần bám tay PHẢI vào tường. Bên phải có đường thì rẽ phải, phía trước bị chặn thì rẽ trái, rồi đi tới.',
      'This maze needs your RIGHT hand on the wall. Path on the right: turn right; blocked ahead: turn left; then forward.'],
    grid: ['TTTTTTS', 'TT...T.', 'TT.T...', 'B..TTTT'],
    solution: [UNTIL(IF('Ro', 'tr'), IF('F', 'tl'), 'fwd')],
    hints: [['Giống bám tường trái, nhưng đổi trái thành phải.', 'Like the left-wall trick, with left and right swapped.'],
      ['Lặp tới đích [Nếu ↱ thì Rẽ phải; Nếu 🧱 thì Rẽ trái; Đi tới].', 'Repeat until the goal [If ↱ then Turn right; If 🧱 then Turn left; Forward].']],
  },
  { id: '8-15', zone: 8, title: ['Ô số bí ẩn rất khó', 'Very hard mystery square'], gen: { kind: 'sudoku', blanks: 10 } },
  {
    id: '8-14', zone: 8, title: ['Ô màu chỉ đường', 'Coloured signs'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifR', 'ifU'],
    say: ['Trên đường có ô màu: 🟥 nghĩa là rẽ phải, 🟦 nghĩa là rẽ trái. Viết chương trình để {hero} nghe theo các ô màu tới {item}.',
      'The path has coloured squares: 🟥 means turn right, 🟦 means turn left. Write a program so {hero} follows the squares to the {item}.'],
    grid: ['S.....R', 'TTTTTT.', 'TTTTTT.', 'TU....R', 'T.TTTTT', 'TBTTTTT'],
    solution: [UNTIL(IF('R', 'tr'), IF('U', 'tl'), 'fwd')],
    hints: [['Mỗi bước, {hero} nhìn ô dưới chân: đỏ thì rẽ phải, xanh thì rẽ trái, rồi đi tới.', 'Every step {hero} checks the square underfoot: red, turn right; blue, turn left; then forward.'],
      ['Lặp tới đích [Nếu 🟥 thì Rẽ phải; Nếu 🟦 thì Rẽ trái; Đi tới].', 'Repeat until the goal [If 🟥 then Turn right; If 🟦 then Turn left; Forward].']],
  },
  {
    id: '8-22', zone: 8, title: ['Ô đỏ và bức tường', 'Red squares and walls'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifR', 'ifF'],
    say: ['Hai luật: đứng trên ô 🟥 thì rẽ phải; phía trước bị chặn thì rẽ trái. Ghép cả hai vào khối "Lặp tới đích" để {hero} tới {item}.',
      'Two rules: on a 🟥 square, turn right; blocked ahead, turn left. Put both inside "Repeat until the goal" so {hero} reaches the {item}.'],
    grid: ['S...RTB', 'TTTT.T.', 'TTTT...', 'TTTTTTT'],
    solution: [UNTIL(IF('R', 'tr'), IF('F', 'tl'), 'fwd')],
    hints: [['Ô 🟥 bảo rẽ phải dù phía trước còn đường.', 'The 🟥 square says turn right even when the way ahead is open.'],
      ['Lặp tới đích [Nếu 🟥 thì Rẽ phải; Nếu 🧱 thì Rẽ trái; Đi tới].', 'Repeat until the goal [If 🟥 then Turn right; If 🧱 then Turn left; Forward].']],
  },
  { id: '8-16', zone: 8, title: ['Cân nhiều quả', 'Heavier scales'], gen: { kind: 'balance', rounds: 4 } },
  {
    id: '8-19', zone: 8, title: ['Thử thách: mê cung lớn', 'Challenge: the big maze'], turtle: true, face: 'right', loops: true, maxBlocks: 8, blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
    say: ['Mê cung lớn có cả ngõ cụt! Khi vào ngõ cụt, {hero} phải quay đầu: rẽ phải hai lần. Dùng mẹo bám tường trái và tối đa 8 khối.',
      'The big maze has dead ends! In a dead end {hero} must turn around: turn right twice. Use the left-wall trick and at most 8 blocks.'],
    grid: ['S..#....', '#.##.##.', '#....#..', '###.##.#', '#...#..B'],
    solution: [UNTIL(IF('Lo', 'tl'), IF('F', 'tr'), IF('F', 'tr'), 'fwd')],
    hints: [['Nếu rẽ phải một lần mà phía trước vẫn bị chặn thì sao? Hỏi lại một lần nữa!', 'What if the way is still blocked after one right turn? Ask again!'],
      ['Lặp tới đích [Nếu ↰ thì Rẽ trái; Nếu 🧱 thì Rẽ phải; Nếu 🧱 thì Rẽ phải; Đi tới].', 'Repeat until the goal [If ↰ then Turn left; If 🧱 then Turn right; If 🧱 then Turn right; Forward].']],
  },
];
