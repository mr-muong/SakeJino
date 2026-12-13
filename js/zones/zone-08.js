// Zone 8: Sensor Maze (Mê Cung Cảm Biến). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { IF, TURTLE, UNTIL } from './helpers.js';

export const zone = {
  id: 8, isle: 'choi2', name: ['Mê Cung Cảm Biến', 'Sensor Maze'], skill: ['Lặp tới khi và cảm biến', 'Repeat until and sensors'], theme: 'maze', ready: true,
  intro: ['Mê cung quá dài để đếm bước! {Hero} có khối "Lặp tới đích" và các cảm biến: biết phía trước có bị chặn không, bên trái hay bên phải có đường không. Viết một chương trình ngắn để {hero} tự tìm đường, giống robot thật. Xen giữa là chính tả, từ loại và dấu câu tiếng Việt.',
    'The maze is too long to count steps! {Hero} gets "Repeat until the goal" and sensors: is the way ahead blocked, is there a path on the left or right? Write a short program so {hero} finds the way alone, like a real robot. In between: Vietnamese spelling, word kinds and punctuation.'],
  blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
};

export const levels = [
  // ───────── Zone 8: repeat until the goal, sensors ─────────
  {
    id: '8-1', zone: 8, title: ['Lặp tới đích', 'Repeat until the goal'], turtle: true, face: 'right', loops: true, maxBlocks: 2, blocks: [...TURTLE, 'loop', 'until'],
    say: ['Đường dài quá, khối Lặp không đếm hết! Khối "Lặp tới đích" chạy mãi tới khi {hero} tới {item} thì tự dừng. Chỉ dùng 2 khối nhé.',
      'The path is too long for a counted Repeat! "Repeat until the goal" keeps going until {hero} reaches the {item}, then stops by itself. Use only 2 blocks.'],
    grid: ['S..............B'],
    solution: [UNTIL('fwd')],
    hints: [['Không cần đếm bước: để khối "Lặp tới đích" lo việc đó.', 'No need to count steps: let "Repeat until the goal" do it.'], ['Lặp tới đích [Đi tới].', 'Repeat until the goal [Forward].']],
  },
  { id: '8-2', zone: 8, title: ['Tách số', 'Split the number'], gen: { kind: 'place', mode: 'expand', rounds: 3 } },
  { id: '8-3', zone: 8, title: ['Chính tả: ng / ngh, g / gh', 'Spelling: ng / ngh, g / gh'], gen: { kind: 'vspell', sets: ['ngngh', 'ggh'], rounds: 6 } },
  {
    id: '8-4', zone: 8, title: ['Cảm biến phía trước', 'The front sensor'], turtle: true, face: 'right', loops: true, maxBlocks: 4, blocks: [...TURTLE, 'until', 'ifF'],
    say: ['{Hero} có cảm biến 🧱: biết phía trước có bị chặn không. Đường xoắn ốc này luôn rẽ phải ở góc. Chỉ 4 khối: Lặp tới đích, Nếu phía trước bị chặn thì Rẽ phải, Đi tới.',
      '{Hero} has a 🧱 sensor: it knows if the way ahead is blocked. This spiral always turns right at corners. Only 4 blocks: Repeat until the goal, If blocked ahead then Turn right, Forward.'],
    grid: ['S....', '####.', '..B#.', '.###.', '.....'],
    solution: [UNTIL(IF('F', 'tr'), 'fwd')],
    hints: [['Ở mỗi bước, {hero} hỏi: phía trước có bị chặn không? Có thì rẽ phải, rồi đi tới.', 'At every step {hero} asks: is the way ahead blocked? If so turn right, then go forward.'],
      ['Lặp tới đích [Nếu 🧱 thì Rẽ phải; Đi tới].', 'Repeat until the goal [If 🧱 then Turn right; Forward].']],
  },
  { id: '8-5', zone: 8, title: ['Sau bao lâu?', 'How much later?'], gen: { kind: 'clock', mins: [0, 30], add: [30, 60], rounds: 3 } },
  { id: '8-6', zone: 8, title: ['Đong nước khó', 'Harder measuring'], gen: { kind: 'jugs', caps: [[3, 5], [4, 7], [3, 7], [5, 8], [4, 9]], steps: [5, 8] } },
  { id: '8-7', zone: 8, title: ['Từ chỉ sự vật, từ chỉ hoạt động', 'Things and actions'], gen: { kind: 'vsort', set: 'kind2', n: 8 } },
  {
    id: '8-8', zone: 8, title: ['Đường quanh co', 'Winding path'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifLo', 'ifRo'],
    say: ['Đường này rẽ trái rồi lại rẽ phải, không đều. Dùng hai cảm biến: bên trái có đường thì rẽ trái, bên phải có đường thì rẽ phải, rồi đi tới.',
      'This path turns left and right, all mixed up. Use two sensors: path on the left, turn left; path on the right, turn right; then forward.'],
    grid: ['S..####', '##.#..B', '##.#.##', '##...##'],
    solution: [UNTIL(IF('Lo', 'tl'), IF('Ro', 'tr'), 'fwd')],
    hints: [['Ở đoạn thẳng, hai bên đều là cây nên {hero} cứ đi tới. Ở góc chỉ có một bên có đường.', 'On straight parts both sides are blocked, so {hero} just goes forward. At a corner only one side is open.'],
      ['Lặp tới đích [Nếu ↰ thì Rẽ trái; Nếu ↱ thì Rẽ phải; Đi tới].', 'Repeat until the goal [If ↰ then Turn left; If ↱ then Turn right; Forward].']],
  },
  { id: '8-9', zone: 8, title: ['Câu tiếng Anh dài hơn', 'Longer English sentences'], gen: { kind: 'order', what: 'sentence', len: [5, 6] } },
  {
    id: '8-10', zone: 8, title: ['Bám tường trái', 'Follow the left wall'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifF', 'ifLo', 'ifRo'],
    say: ['Mẹo của người đi mê cung: luôn đưa tay trái chạm tường. Có đường bên trái thì rẽ trái; phía trước bị chặn thì rẽ phải; rồi đi tới.',
      'A maze trick: always keep your left hand on the wall. Path on the left: turn left; blocked ahead: turn right; then forward.'],
    grid: ['STTTTTT', '.T...TT', '...T.TT', 'TTTT..B'],
    solution: [UNTIL(IF('Lo', 'tl'), IF('F', 'tr'), 'fwd')],
    hints: [['Thứ tự rất quan trọng: hỏi bên trái trước, rồi mới hỏi phía trước.', 'The order matters: ask about the left first, then about the front.'],
      ['Lặp tới đích [Nếu ↰ thì Rẽ trái; Nếu 🧱 thì Rẽ phải; Đi tới].', 'Repeat until the goal [If ↰ then Turn left; If 🧱 then Turn right; Forward].']],
  },
  { id: '8-11', zone: 8, title: ['Mật thư', 'Secret message'], gen: { kind: 'cipher' } },
  { id: '8-12', zone: 8, title: ['Dấu chấm, dấu hỏi, dấu chấm than', 'Full stop, question and exclamation marks'], gen: { kind: 'punct', marks: ['.', '?', '!'], rounds: 5 } },
  { id: '8-13', zone: 8, title: ['Chia đôi can nước', 'Share the water'], gen: { kind: 'jugs', caps: [[8, 5, 3]], start: [8, 0, 0], tap: false, steps: [5, 8] } },
  {
    id: '8-14', zone: 8, title: ['Ô màu chỉ đường', 'Coloured signs'], turtle: true, face: 'right', loops: true, maxBlocks: 6, blocks: [...TURTLE, 'until', 'ifR', 'ifU'],
    say: ['Trên đường có ô màu: 🟥 nghĩa là rẽ phải, 🟦 nghĩa là rẽ trái. Viết chương trình để {hero} nghe theo các ô màu tới {item}.',
      'The path has coloured squares: 🟥 means turn right, 🟦 means turn left. Write a program so {hero} follows the squares to the {item}.'],
    grid: ['S.....R', 'TTTTTT.', 'TTTTTT.', 'TU....R', 'T.TTTTT', 'TBTTTTT'],
    solution: [UNTIL(IF('R', 'tr'), IF('U', 'tl'), 'fwd')],
    hints: [['Mỗi bước, {hero} nhìn ô dưới chân: đỏ thì rẽ phải, xanh thì rẽ trái, rồi đi tới.', 'Every step {hero} checks the square underfoot: red, turn right; blue, turn left; then forward.'],
      ['Lặp tới đích [Nếu 🟥 thì Rẽ phải; Nếu 🟦 thì Rẽ trái; Đi tới].', 'Repeat until the goal [If 🟥 then Turn right; If 🟦 then Turn left; Forward].']],
  },
  { id: '8-15', zone: 8, title: ['Ô số bí ẩn rất khó', 'Very hard mystery square'], gen: { kind: 'sudoku', blanks: 10 } },
  { id: '8-16', zone: 8, title: ['Cân nhiều quả', 'Heavier scales'], gen: { kind: 'balance', rounds: 4 } },
  { id: '8-17', zone: 8, title: ['Xếp từ thành câu', 'Build a Vietnamese sentence'], gen: { kind: 'vorder', len: [4, 6] } },
  { id: '8-18', zone: 8, title: ['Cân gạo hai đĩa', 'Weights on both pans'], gen: { kind: 'weigh', sets: [[1, 2, 5], [1, 3, 9], [2, 5, 10], [1, 4, 6]], both: true, rounds: 2 } },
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
