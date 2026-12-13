// Zone 10: Coordinate Bridge (Cầu Tọa Độ). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { IF, L, TURTLE, UNTIL } from './helpers.js';

export const zone = {
  id: 10, isle: 'choi2', name: ['Cầu Tọa Độ', 'Coordinate Bridge'], skill: ['Tọa độ và nhảy tới ô', 'Coordinates and jumping'], theme: 'jungle', ready: true, bridge: true,
  intro: ['Mỗi ô trên bản đồ có một cái tên: chữ của CỘT (A, B, C…) rồi số của HÀNG (1, 2, 3… đếm từ dưới lên), như ô C4. Ở đây bé đọc tọa độ, đoán đích và tìm chữ theo tọa độ. Khối mới 🦘 "Nhảy tới ô" giúp {hero} nhảy qua sông. Mỗi màn thắng, cây cầu dài thêm một tấm ván!',
    'Every square on the map has a name: the COLUMN letter (A, B, C…) then the ROW number (1, 2, 3… counted from the bottom), like C4. Here you read coordinates, predict where a program stops and find letters by their squares. The new block 🦘 "Jump to" lets {hero} leap over the river. Each level you win adds a plank to the bridge!'],
  blocks: [...TURTLE, 'loop', 'jump'],
};

export const levels = [
  // ───────── Zone 10: coding levels and thinking puzzles (study games moved to door 1, js/school) ─────────
  { id: '10-1', zone: 10, title: ['Tên của ô', 'Name the square'], gen: { kind: 'coord', w: 6, h: 6, rounds: 4, modes: ['find', 'name'] } },
  {
    id: '10-3', zone: 10, title: ['Nhảy qua hồ', 'Jump across the lake'], turtle: true, face: 'right', coords: true, maxBlocks: 3, blocks: [...TURTLE, 'jump'],
    say: ['Ba {itemS} bị {waterS} vây quanh, {hero} không {go} tới được. Khối 🦘 "Nhảy tới ô" đưa {hero} tới thẳng ô có tên đó. Đọc tên ô của từng {item} (cột trước, hàng sau) rồi nhảy tới! Chỉ dùng 3 khối.',
      'Three {itemS} are surrounded by {waterS}: {hero} cannot {go} there. The 🦘 "Jump to" block takes {hero} straight to the square you name. Read the square of each {item} (column first, then row) and jump! Use only 3 blocks.'],
    grid: ['S.~~~B', '..~~~~', '~~~B~~', '~~~~~~', 'B~~~~.'],
    solution: [{ t: 'jump', x: 5, y: 0 }, { t: 'jump', x: 3, y: 2 }, { t: 'jump', x: 0, y: 4 }],
    hints: [['Chữ ở trên cùng là tên cột, số ở bên trái là tên hàng. Hàng 1 ở dưới cùng.', 'The letters on top name the columns, the numbers on the left name the rows. Row 1 is at the bottom.'],
      ['Nhảy tới F5, nhảy tới D3, nhảy tới A1.', 'Jump to F5, jump to D3, jump to A1.']],
  },
  {
    id: '10-16', zone: 10, title: ['Nhảy rồi đi', 'Jump, then walk'], turtle: true, face: 'right', coords: true, maxBlocks: 3, blocks: [...TURTLE, 'loop', 'jump'],
    say: ['Một hàng {itemS} nằm trên đảo giữa {waterS}. Nhảy 🦘 tới đầu hàng, rồi Lặp để {go} dọc hàng. Chỉ 3 khối!',
      'A row of {itemS} lies on an island in the {waterS}. Jump 🦘 to the start of the row, then Repeat to {go} along it. Only 3 blocks!'],
    grid: ['S..~~~~~', '~~~~~~~~', '~~.BBBB~', '~~~~~~~~'],
    solution: [{ t: 'jump', x: 2, y: 2 }, L(4, 'fwd')],
    hints: [['Đầu hàng là ô trống ngay trước {item} đầu tiên: cột C, hàng 2.', 'The start of the row is the empty square just before the first {item}: column C, row 2.'],
      ['Nhảy tới C2, Lặp 4 [Đi tới].', 'Jump to C2, Repeat 4 [Forward].']],
  },
  { id: '10-7', zone: 10, title: ['Ô chữ tọa độ', 'Coordinate word hunt'], gen: { kind: 'gridword', w: 5, h: 5, rounds: 3, minLen: 3, maxLen: 5 } },
  { id: '10-11', zone: 10, title: ['Dừng ở ô nào?', 'Which square does it stop on?'], coords: true, gen: { kind: 'predict', w: 6, h: 5, segs: [2, 3], loops: true, rocks: 2 } },
  {
    id: '10-17', zone: 10, title: ['Nhảy rồi rẽ', 'Jump, then turn'], turtle: true, face: 'right', coords: true, maxBlocks: 6, blocks: [...TURTLE, 'loop', 'jump'],
    say: ['Đảo này có hình như số 7: một cạnh ngang ở trên, rồi đi xuống ở bên phải. Nhảy tới đầu bên trái của cạnh trên, đi dọc cạnh trên, rẽ, rồi đi xuống. Chỉ 6 khối!',
      'This island is shaped like the number 7: a bar along the top, then down on the right. Jump to the left end of the top bar, walk along it, turn, then walk down. Only 6 blocks!'],
    grid: ['S.~~~~~~', '~~~~~~~~', '~~.BBBB~', '~~~~~~B~', '~~~~~~B~', '~~~~~~B~', '~~~~~~B~'],
    solution: [{ t: 'jump', x: 2, y: 2 }, L(4, 'fwd'), 'tr', L(4, 'fwd')].map(b => (typeof b === 'string' ? { t: b } : b)),
    hints: [['Bảng có 7 hàng: hàng 1 ở dưới cùng. Ô bắt đầu là C5.', 'The board has 7 rows, row 1 at the bottom. The start square is C5.'],
      ['Nhảy tới C5, Lặp 4 [Đi tới], Rẽ phải, Lặp 4 [Đi tới].', 'Jump to C5, Repeat 4 [Forward], Turn right, Repeat 4 [Forward].']],
  },
  {
    id: '10-18', zone: 10, title: ['Nhảy ghép chữ', 'Jump to spell'], turtle: true, face: 'right', coords: true, loops: false, maxBlocks: 4, blocks: [...TURTLE, 'jump'],
    word: 'sun', wordInfo: { en: 'sun', vi: 'mặt trời', emoji: '☀️' },
    say: ['Nhảy 🦘 tới các chữ cái theo đúng thứ tự để ghép thành từ tiếng Anh SUN (mặt trời), rồi nhảy tới {item}. Đọc tên ô: cột trước, hàng sau.',
      'Jump 🦘 to the letters in the right order to spell the English word SUN, then jump to the {item}. Read each square: column first, then row.'],
    grid: ['S~~~~~', '~~s~a~', '~o~~u~', '~n~~~~', '~~~~~B'],
    solution: [{ t: 'jump', x: 2, y: 1 }, { t: 'jump', x: 4, y: 2 }, { t: 'jump', x: 1, y: 3 }, { t: 'jump', x: 5, y: 4 }],
    hints: [['Chữ s ở cột C. Hàng 1 ở dưới cùng, vậy s ở hàng mấy?', 'The s is in column C. Row 1 is at the bottom, so which row is the s in?'],
      ['Nhảy tới C4 (s), E3 (u), B2 (n), rồi F1.', 'Jump to C4 (s), E3 (u), B2 (n), then F1.']],
  },
  {
    id: '10-19', zone: 10, title: ['Nhảy vào mê cung', 'Jump into the maze'], turtle: true, face: 'right', coords: true, maxBlocks: 5, blocks: [...TURTLE, 'until', 'ifF', 'jump'],
    say: ['Mê cung xoắn nằm giữa {waterS}. Nhảy 🦘 tới cửa mê cung, rồi dùng "Lặp tới đích" với cảm biến 🧱: bị chặn thì rẽ phải. Chỉ 5 khối!',
      'A spiral maze sits in the middle of the {waterS}. Jump 🦘 to its door, then use "Repeat until the goal" with the 🧱 sensor: blocked, turn right. Only 5 blocks!'],
    grid: ['S~~~~~~~', '~~~~~~~~', '~~.....~', '~~####.~', '~~..B#.~', '~~.###.~', '~~.....~'],
    solution: [{ t: 'jump', x: 2, y: 2 }, UNTIL(IF('F', 'tr'), 'fwd')],
    hints: [['Cửa mê cung ở góc trên bên trái của nó: ô C5.', 'The maze door is its top left corner: square C5.'],
      ['Nhảy tới C5, Lặp tới đích [Nếu 🧱 thì Rẽ phải; Đi tới].', 'Jump to C5, Repeat until the goal [If 🧱 then Turn right; Forward].']],
  },
  { id: '10-20', zone: 10, title: ['Dừng ở ô nào? (khó)', 'Which square? (hard)'], coords: true, gen: { kind: 'predict', w: 7, h: 6, segs: [3, 4], loops: true, rocks: 3 } },
  {
    id: '10-15', zone: 10, title: ['Thử thách: hai hàng ván cầu', 'Challenge: two rows of planks'], turtle: true, face: 'right', coords: true, maxBlocks: 6, blocks: [...TURTLE, 'loop', 'jump'],
    say: ['Bên kia {waterS} có hai hàng {itemS}, mỗi hàng 4. Nhảy tới đầu hàng rồi dùng Lặp để {go} dọc hàng. Chỉ được 6 khối: nhảy tới từng {item} thì không đủ đâu!',
      'Across the {waterS} are two rows of {itemS}, 4 in each row. Jump to the start of a row, then use Repeat to {go} along it. Only 6 blocks: jumping to every {item} is not enough!'],
    grid: ['S.~~~~~', '..~BBBB', '~~~~~~~', '~~~BBBB', '~~~~~~~'],
    solution: [{ t: 'jump', x: 3, y: 1 }, L(3, 'fwd'), { t: 'jump', x: 3, y: 3 }, L(3, 'fwd')],
    hints: [['Hàng trên bắt đầu ở ô D4, hàng dưới bắt đầu ở ô D2. {Hero} vẫn nhìn sang phải sau khi nhảy.', 'The top row starts at D4, the bottom row at D2. {Hero} still faces right after a jump.'],
      ['Nhảy tới D4, Lặp 3 [Đi tới], Nhảy tới D2, Lặp 3 [Đi tới].', 'Jump to D4, Repeat 3 [Forward], Jump to D2, Repeat 3 [Forward].']],
  },
];
