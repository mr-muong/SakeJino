// Zone 10: Coordinate Bridge (Cầu Tọa Độ). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, TURTLE } from './helpers.js';

export const zone = {
  id: 10, isle: 'choi2', name: ['Cầu Tọa Độ', 'Coordinate Bridge'], skill: ['Tọa độ và tiếng Việt', 'Coordinates and Vietnamese'], theme: 'jungle', ready: true, bridge: true,
  intro: ['Mỗi ô trên bản đồ có một cái tên: chữ của CỘT (A, B, C…) rồi số của HÀNG (1, 2, 3… đếm từ dưới lên), như ô C4. Ở đây bé đọc tọa độ, rào vườn, nghe chỉ đường tiếng Anh, và học nhiều tiếng Việt: chính tả, từ trái nghĩa, dấu câu, đọc hiểu. Khối mới 🦘 "Nhảy tới ô" giúp {hero} nhảy qua sông. Mỗi màn thắng, cây cầu dài thêm một tấm ván!',
    'Every square on the map has a name: the COLUMN letter (A, B, C…) then the ROW number (1, 2, 3… counted from the bottom), like C4. Here you read coordinates, fence gardens, follow English directions, and learn lots of Vietnamese: spelling, opposites, punctuation, reading. The new block 🦘 "Jump to" lets {hero} leap over the river. Each level you win adds a plank to the bridge!'],
  blocks: [...TURTLE, 'loop', 'jump'],
};

export const levels = [
  // ───────── Zone 10: coordinates (lettered grid) + lots of Vietnamese ─────────
  { id: '10-1', zone: 10, title: ['Tên của ô', 'Name the square'], gen: { kind: 'coord', w: 6, h: 6, rounds: 4, modes: ['find', 'name'] } },
  { id: '10-2', zone: 10, title: ['Chính tả: s / x, r / d / gi', 'Spelling: s / x, r / d / gi'], gen: { kind: 'vspell', sets: ['sx', 'rdgi'], rounds: 6 } },
  {
    id: '10-3', zone: 10, title: ['Nhảy qua hồ', 'Jump across the lake'], turtle: true, face: 'right', coords: true, maxBlocks: 3, blocks: [...TURTLE, 'jump'],
    say: ['Ba {itemS} bị {waterS} vây quanh, {hero} không {go} tới được. Khối 🦘 "Nhảy tới ô" đưa {hero} tới thẳng ô có tên đó. Đọc tên ô của từng {item} (cột trước, hàng sau) rồi nhảy tới! Chỉ dùng 3 khối.',
      'Three {itemS} are surrounded by {waterS}: {hero} cannot {go} there. The 🦘 "Jump to" block takes {hero} straight to the square you name. Read the square of each {item} (column first, then row) and jump! Use only 3 blocks.'],
    grid: ['S.~~~B', '..~~~~', '~~~B~~', '~~~~~~', 'B~~~~.'],
    solution: [{ t: 'jump', x: 5, y: 0 }, { t: 'jump', x: 3, y: 2 }, { t: 'jump', x: 0, y: 4 }],
    hints: [['Chữ ở trên cùng là tên cột, số ở bên trái là tên hàng. Hàng 1 ở dưới cùng.', 'The letters on top name the columns, the numbers on the left name the rows. Row 1 is at the bottom.'],
      ['Nhảy tới F5, nhảy tới D3, nhảy tới A1.', 'Jump to F5, jump to D3, jump to A1.']],
  },
  { id: '10-4', zone: 10, title: ['Từ trái nghĩa', 'Opposites'], gen: { kind: 'pairs', modes: ['opp', 'opp'], per: 4 } },
  { id: '10-5', zone: 10, title: ['Rào vườn (chu vi)', 'Fence the garden (perimeter)'], gen: { kind: 'fence', modes: ['perim'], rounds: 3, maxW: 5, maxH: 4 } },
  { id: '10-6', zone: 10, title: ['Dấu phẩy và dấu câu', 'Commas and end marks'], gen: { kind: 'punct', marks: [',', '.', '?', '!'], rounds: 6 } },
  { id: '10-7', zone: 10, title: ['Ô chữ tọa độ', 'Coordinate word hunt'], gen: { kind: 'gridword', w: 5, h: 5, rounds: 3, minLen: 3, maxLen: 5 } },
  { id: '10-8', zone: 10, title: ['Chỉ đường bằng tiếng Anh', 'Directions in English'], gen: { kind: 'compass', w: 6, h: 6, rounds: 3, moves: [2, 2, 3] } },
  { id: '10-9', zone: 10, title: ['Dấu hỏi hay dấu ngã?', 'Hỏi or ngã tone?'], gen: { kind: 'vspell', sets: ['hoinga'], rounds: 6 } },
  { id: '10-10', zone: 10, title: ['Cùng nghĩa, trái nghĩa', 'Same and opposite'], gen: { kind: 'pairs', modes: ['same', 'opp'], per: 4 } },
  { id: '10-11', zone: 10, title: ['Dừng ở ô nào?', 'Which square does it stop on?'], coords: true, gen: { kind: 'predict', w: 6, h: 5, segs: [2, 3], loops: true, rocks: 2 } },
  { id: '10-12', zone: 10, title: ['Chu vi và diện tích', 'Perimeter and area'], gen: { kind: 'fence', modes: ['area', 'perim', 'area', 'perim'], rounds: 4, lshape: true, maxW: 6, maxH: 4 } },
  { id: '10-13', zone: 10, title: ['Xếp câu dài hơn', 'Longer sentences'], gen: { kind: 'vorder', len: [5, 7] } },
  { id: '10-14', zone: 10, title: ['Đọc hiểu', 'Reading'], gen: { kind: 'vread', level: 2, qs: 4 } },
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
