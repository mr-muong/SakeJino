// Zones and levels. Every visible text is a pair [Vietnamese, English].
// Words in {braces} are filled from the selected character (characters.js -> vocab):
//   {hero} name · {go} walk/swim · {item} one collectible · {items}/{itemS} plural · {rock}/{rockS}
//   {water}/{waterS} the blocking "~" tiles · {lake} · {tree} · {grove} · {place1}/{place2} · {dive} · {climbTitle} · {climb}
//   Capitalise the first letter ({Hero}, {Item}) to get a capitalised word.
// Map symbols: . empty · S start · B collectible · # rock · ~ water (or swamp / net) · T tree (or fern / coral)
// Loop levels (loops: true) have a block limit (maxBlocks) and a reference solution.
// Levels with `gen` are generated fresh each play (gen.js): kind 'spell' | 'hundred' | 'predict'.

const L = (n, ...body) => ({ t: 'loop', n, body: body.map(t => ({ t })) });

export const ISLANDS = [
  { id: 'mam', name: ['Đảo Mầm', 'Sprout Isle'], age: '5–6', icon: '🌱', ready: false },
  { id: 'choi', name: ['Đảo Chồi', 'Bud Isle'], age: '7–8', icon: '🌿', ready: true },
  { id: 'la', name: ['Đảo Lá', 'Leaf Isle'], age: '9–10', icon: '🍃', ready: false },
  { id: 'cay', name: ['Đảo Cây', 'Tree Isle'], age: '11–12', icon: '🌳', ready: false },
  { id: 'rung', name: ['Đảo Rừng Già', 'Old Forest Isle'], age: '13+', icon: '🏝️', ready: false },
];

export const ZONES = [
  {
    id: 1, name: ['{Place1} Khởi Đầu', 'First Steps {Place1}'], skill: ['Tuần tự', 'Sequencing'], theme: 'beach', ready: true,
    intro: ['{story}', '{story}'],
    blocks: ['up', 'right', 'down', 'left'],
  },
  {
    id: 2, name: ['{Place2} Lặp Lại', 'Loop {Place2}'], skill: ['Vòng lặp', 'Loops'], theme: 'forest', ready: true,
    intro: ['Đường trong {place2} rất dài, mà {hero} chỉ nhớ được ít khối lệnh. Dùng khối Lặp để viết ngắn lại nhé!',
      'Paths in the {place2} are long, but {hero} can only remember a few blocks. Use the Repeat block to keep it short!'],
    blocks: ['up', 'right', 'down', 'left', 'loop'],
  },
  { id: 3, name: ['Hang Gỡ Lỗi', 'Debug Cave'], skill: ['Sửa lỗi', 'Debugging'], theme: 'cave', ready: false },
  { id: 4, name: ['Chợ Điều Kiện', 'If-Then Market'], skill: ['Nếu – thì', 'Conditions'], theme: 'market', ready: false },
  { id: 5, name: ['Xưởng Hàm', 'Function Workshop'], skill: ['Chia nhỏ vấn đề', 'Decomposition'], theme: 'workshop', ready: false },
  { id: 6, name: ['Đỉnh Núi Sáng Tạo', 'Creator Peak'], skill: ['Tự thiết kế', 'Design your own'], theme: 'peak', ready: false },
];

export const LEVELS = [
  // ───────── Zone 1: sequencing (+ spelling, hundred board, predict) ─────────
  {
    id: '1-1', zone: 1, title: ['Bước đầu tiên', 'First step'],
    say: ['{Item} ở bên phải {hero}. Chạm mũi tên sang phải để {hero} {go} tới đó, rồi bấm Chạy nhé!',
      'The {item} is to the right of {hero}. Tap the right arrow to {go} there, then press Run!'],
    grid: ['.....', 'S..B.', '.....'],
    hints: [['Đếm xem {hero} cần {go} mấy ô.', 'Count how many squares {hero} must {go}.'],
      ['{Item} cách {hero} 3 ô về bên phải.', 'The {item} is 3 squares to the right.']],
  },
  {
    id: '1-2', zone: 1, title: ['Đi xuống dưới', 'Going down'],
    say: ['Lần này {item} ở phía dưới. Mũi tên nào giúp {hero} đi xuống?', 'This time the {item} is below. Which arrow moves {hero} down?'],
    grid: ['..S..', '.....', '.....', '..B..'],
    hints: [['Mũi tên chỉ xuống dưới là ↓.', 'The down arrow is ↓.'], ['{Hero} cần đi xuống 3 ô.', '{Hero} needs to go down 3 squares.']],
  },
  { id: '1-3', zone: 1, title: ['Ghép chữ tiếng Anh', 'Spell a word'], gen: { kind: 'spell', len: [3, 3], w: 4, h: 3, maxPath: 9 } },
  { id: '1-4', zone: 1, title: ['Bảng số 100', 'Hundred board'], gen: { kind: 'hundred', tens: [0, 1], ones: [2, 5], sign: '+' } },
  {
    id: '1-5', zone: 1, title: ['{Rock} chắn đường', 'A {rock} in the way'],
    say: ['Ôi, có {rock} chắn giữa {hero} và {item}. Tìm đường đi vòng qua nhé!', 'Oh no, a {rock} blocks the way. Find a path around it!'],
    grid: ['.....', '.S#B.', '.....'],
    hints: [['{Hero} không {go} xuyên qua {rock} được.', '{Hero} cannot {go} through a {rock}.'],
      ['Thử đi lên trên một ô trước, rồi sang phải.', 'Try going up one square first, then right.']],
  },
  { id: '1-6', zone: 1, title: ['Đoán đích', 'Where will it stop?'], gen: { kind: 'predict', w: 4, h: 3, segs: [2, 3], rocks: 1 } },
  {
    id: '1-7', zone: 1, title: ['Vòng qua {waterS}', 'Around the {waterS}'],
    say: ['{Water} chắn ngang đường. {Hero} không qua được, tìm chỗ đi vòng nhé!', 'A {water} blocks the way. {Hero} can\'t cross it, so find a way around!'],
    grid: ['S.~..', '..~..', '..~.B', '.....'],
    hints: [['{Water} chỉ dài tới hàng thứ ba thôi.', 'The {water} stops at the third row.'],
      ['Đi xuống tận hàng dưới cùng rồi mới sang phải.', 'Go all the way down to the bottom row, then right.']],
  },
  { id: '1-8', zone: 1, title: ['Thêm chục, thêm đơn vị', 'Tens and ones'], gen: { kind: 'hundred', tens: [1, 3], ones: [1, 4], sign: '+' } },
  { id: '1-9', zone: 1, title: ['Đánh vần', 'Spelling path'], gen: { kind: 'spell', len: [4, 4], w: 5, h: 4, decoys: 1, rocks: 1, maxPath: 14 } },
  {
    id: '1-10', zone: 1, title: ['Mê cung nhỏ', 'Little maze'],
    say: ['Một mê cung {rockS}! Nhìn kỹ xem đường nào thông tới {item}.', 'A maze of {rockS}! Look closely for the open path.'],
    grid: ['S.#...', '..#.#.', '.##.#.', '....#B'],
    hints: [['Lối ra khỏi bên trái nằm ở hàng dưới cùng.', 'The way out of the left side is on the bottom row.'],
      ['Xuống 3, phải 3, lên 3, phải 2, xuống 3.', 'Down 3, right 3, up 3, right 2, down 3.']],
  },
  { id: '1-11', zone: 1, title: ['Dừng ở số mấy?', 'Which number?'], gen: { kind: 'predict', board: 'hundred', segs: [2, 2] } },
  {
    id: '1-12', zone: 1, title: ['Thử thách {place1}', '{Place1} challenge'],
    say: ['Màn cuối của {place1}! Ba {item}, có {waterS}, có {rockS}. Bạn làm được mà!', 'Final {place1} level! Three {items}, a {waterS} and {rockS}. You can do it!'],
    grid: ['S..~...', '.#.~.B.', '.#.....', '.B.##..', '...~..B'],
    hints: [['Có một {item} ở gần {hero}, phía dưới.', 'One {item} is close to {hero}, down below.'],
      ['Lấy {item} dưới bên trái trước, rồi tìm chỗ {waterS} bị đứt.', 'Get the lower-left {item} first, then find the gap in the {waterS}.']],
  },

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
  {
    id: '2-4', zone: 2, title: ['Cầu thang', 'Staircase'], loops: true, maxBlocks: 4,
    say: ['Đường đi giống cái cầu thang. Có hai bước nào lặp đi lặp lại không?', 'The path looks like stairs. Which two steps keep repeating?'],
    grid: ['S.TTTT', 'TB.TTT', 'TTB.TT', 'TTTB.T', 'TTTTB.'],
    solution: [L(4, 'right', 'down')],
    hints: [['Mỗi bậc gồm: sang phải một ô, rồi xuống một ô.', 'Each stair: one right, then one down.'],
      ['Lặp 4 lần [ → ↓ ].', 'Repeat 4 × [ → ↓ ].']],
  },
  { id: '2-5', zone: 2, title: ['Đoán đích có Lặp', 'Predict with loops'], gen: { kind: 'predict', w: 6, h: 5, segs: [2, 3], loops: true, rocks: 2 } },
  { id: '2-6', zone: 2, title: ['Từ dài hơn', 'Longer words'], gen: { kind: 'spell', len: [4, 5], w: 6, h: 4, decoys: 2, rocks: 2, maxPath: 18 } },
  { id: '2-7', zone: 2, title: ['Cộng bằng Lặp', 'Adding with loops'], loops: true, maxBlocks: 4, gen: { kind: 'hundred', tens: [2, 5], ones: [2, 5], sign: '+', loops: true } },
  {
    id: '2-8', zone: 2, title: ['Vòng quanh {lake}', 'Around the {lake}'], loops: true, maxBlocks: 7,
    say: ['Ba {item} ở ba góc {lake}. {Hero} {go} vòng quanh để nhặt hết nhé!', 'The {items} sit on three corners of the {lake}. {Go} around it!'],
    grid: ['S...B', '.~~~.', '.~~~.', '.~~~.', 'B...B'],
    solution: [L(4, 'right'), L(4, 'down'), L(4, 'left')],
    hints: [['Mỗi cạnh {lake} dài 4 ô.', 'Each side of the {lake} is 4 squares.'],
      ['Lặp 4 →, Lặp 4 ↓, Lặp 4 ←.', 'Repeat 4 →, Repeat 4 ↓, Repeat 4 ←.']],
  },
  { id: '2-9', zone: 2, title: ['Đi lùi: phép trừ', 'Going back: subtraction'], loops: true, maxBlocks: 4, gen: { kind: 'hundred', tens: [2, 5], ones: [2, 5], sign: '-', loops: true } },
  { id: '2-10', zone: 2, title: ['Cộng trừ trong đầu', 'Mental maths'], gen: { kind: 'predict', board: 'hundred', segs: [2, 3], loops: true } },
  {
    id: '2-11', zone: 2, title: ['{climbTitle}', '{climbTitle}'], loops: true, maxBlocks: 5,
    say: ['{Hero} {climb} lên cao. Mỗi chặng gồm mấy bước nhỉ?', '{Hero} {climb} up high. How many moves make one stage?'],
    grid: ['###B#', '###.#', '##B.#', '##.##', '#B.##', '#.###', 'S.###'],
    solution: [L(3, 'right', 'up', 'up')],
    hints: [['Mỗi chặng: sang phải một ô, rồi lên hai ô.', 'Each stage: one right, two up.'],
      ['Lặp 3 lần [ → ↑ ↑ ].', 'Repeat 3 × [ → ↑ ↑ ].']],
  },
  {
    id: '2-12', zone: 2, title: ['Thử thách {place2}', '{Place2} challenge'], loops: true, maxBlocks: 9,
    say: ['Màn cuối của {place2}! Xuống dốc, đi ngang, rồi lên dốc. Bạn là nhà lập trình giỏi rồi đó!',
      'Final {place2} level! Down, across, then up. You are a real coder now!'],
    grid: ['STTTTTT.B', '.BTTTT.BT', 'T.BTT.BTT', 'TT.B.BTTT'],
    solution: [L(3, 'down', 'right'), L(2, 'right'), L(3, 'up', 'right')],
    hints: [['Chia đường thành ba đoạn: xuống, ngang, lên.', 'Split it into three parts: down, across, up.'],
      ['Lặp 3 [ ↓ → ], Lặp 2 →, Lặp 3 [ ↑ → ].', 'Repeat 3 [ ↓ → ], Repeat 2 →, Repeat 3 [ ↑ → ].']],
  },
];

export const levelById = id => LEVELS.find(l => l.id === id);
export const levelsOfZone = z => LEVELS.filter(l => l.zone === z);
export const zoneById = id => ZONES.find(z => z.id === id);
