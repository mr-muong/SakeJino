// Zones and levels. Every visible text is a pair [Vietnamese, English].
// Words in {braces} are filled from the selected character (characters.js -> vocab):
//   {hero} name · {go} walk/swim · {item} one collectible · {items}/{itemS} plural · {rock}/{rockS}
//   {water}/{waterS} the blocking "~" tiles · {lake} · {tree} · {grove} · {place1}/{place2} · {dive} · {climbTitle} · {climb}
//   Capitalise the first letter ({Hero}, {Item}) to get a capitalised word.
// Map symbols: . empty · S start · B collectible · # rock · ~ water (or swamp / net) · T tree (or fern / coral)
// Loop levels (loops: true) have a block limit (maxBlocks) and a reference solution.
// Levels with `gen` are generated fresh each play (gen.js): kind 'spell' | 'hundred' | 'predict'.

const L = (n, ...body) => ({ t: 'loop', n, body: body.map(b => (typeof b === 'string' ? { t: b } : b)) });
const IF = (c, ...body) => ({ t: 'if', c, body: body.map(t => ({ t })) });
const STAR = { t: 'call' };
const P = (...b) => b.map(x => (typeof x === 'string' ? { t: x } : x));
const FN_BLOCKS = ['up', 'right', 'down', 'left', 'call'];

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
  {
    id: 3, name: ['Hang Gỡ Lỗi', 'Debug Cave'], skill: ['Sửa lỗi', 'Debugging'], theme: 'cave', ready: true,
    intro: ['Trong hang có rất nhiều "con bọ" 🐞: chương trình đi sai, các bước bị đảo lộn, chữ tiếng Anh viết sai, bài toán sai đáp số. Tìm ra chỗ sai và sửa lại nhé!',
      'The cave is full of "bugs" 🐞: programs that go wrong, steps in the wrong order, misspelled English words, sums with wrong answers. Find each mistake and fix it!'],
    blocks: ['up', 'right', 'down', 'left', 'loop'],
  },
  {
    id: 4, name: ['Chợ Điều Kiện', 'If-Then Market'], skill: ['Nếu – thì', 'Conditions'], theme: 'market', ready: true,
    intro: ['Ở chợ mọi thứ đều có luật NẾU … THÌ …: nếu là trái cây thì vào giỏ này, nếu gặp ô 🟥 thì rẽ. Bé còn được tập trả tiền, thối tiền và nghe tiếng Anh nữa!',
      'At the market everything follows IF … THEN … rules: if it is fruit, it goes in this basket; if {hero} is on 🟥, it turns. You also pay, give change and listen to English!'],
    blocks: ['up', 'right', 'down', 'left', 'loop', 'ifR', 'ifU'],
  },
  {
    id: 5, name: ['Xưởng Hàm', 'Function Workshop'], skill: ['Chia nhỏ vấn đề', 'Decomposition'], theme: 'workshop', ready: true,
    intro: ['Ở xưởng, việc lớn được chia thành phần nhỏ dùng lại nhiều lần: khối ⭐ tự làm, máy ⭐ biến số, chuỗi hạt lặp lại, chia đồ vào các hộp bằng nhau, ghép hai từ nhỏ thành từ lớn.',
      'In the workshop, big jobs are split into small parts used again and again: your own ⭐ block, the ⭐ number machine, repeating beads, equal boxes, and small words that build big words.'],
    blocks: ['up', 'right', 'down', 'left', 'loop', 'call'],
  },
  {
    id: 6, name: ['Đỉnh Núi Sáng Tạo', 'Creator Peak'], skill: ['Tự thiết kế', 'Design your own'], theme: 'peak', ready: true,
    intro: ['Lên tới đỉnh núi, bé không chỉ giải đố nữa mà còn tự sáng tạo: vẽ tranh bằng lệnh, giải tháp số, ô số bí ẩn, mật thư, ô chữ tiếng Anh, và tự thiết kế màn chơi để đố Ba Mẹ!',
      'At the peak you do more than solve puzzles, you create: draw pictures with code, crack number pyramids, mystery squares, secret messages and English crosswords, and design your own levels to challenge your parents!'],
    blocks: ['up', 'right', 'down', 'left', 'loop', 'call'],
  },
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
  { id: '1-3', zone: 1, title: ['Xếp các bước', 'Steps in order'], gen: { kind: 'order' } },
  { id: '1-4', zone: 1, title: ['Ghép chữ tiếng Anh', 'Spell a word'], gen: { kind: 'spell', len: [3, 3], w: 4, h: 3, maxPath: 9 } },
  { id: '1-5', zone: 1, title: ['Bảng số 100', 'Hundred board'], gen: { kind: 'hundred', tens: [0, 1], ones: [2, 5], sign: '+' } },
  { id: '1-6', zone: 1, title: ['Nghe và chọn', 'Listen and pick'], gen: { kind: 'listen', rounds: 2, choices: 3 } },
  {
    id: '1-7', zone: 1, title: ['{Rock} chắn đường', 'A {rock} in the way'],
    say: ['Ôi, có {rock} chắn giữa {hero} và {item}. Tìm đường đi vòng qua nhé!', 'Oh no, a {rock} blocks the way. Find a path around it!'],
    grid: ['.....', '.S#B.', '.....'],
    hints: [['{Hero} không {go} xuyên qua {rock} được.', '{Hero} cannot {go} through a {rock}.'],
      ['Thử đi lên trên một ô trước, rồi sang phải.', 'Try going up one square first, then right.']],
  },
  { id: '1-8', zone: 1, title: ['Đoán đích', 'Where will it stop?'], gen: { kind: 'predict', w: 4, h: 3, segs: [2, 3], rocks: 1 } },
  { id: '1-9', zone: 1, title: ['Đoán chữ còn thiếu', 'Missing letter'], gen: { kind: 'guess', mode: 'fill', len: [3, 4], hide: 1, decoys: 2 } },
  {
    id: '1-10', zone: 1, title: ['Vòng qua {waterS}', 'Around the {waterS}'],
    say: ['{Water} chắn ngang đường. {Hero} không qua được, tìm chỗ đi vòng nhé!', 'A {water} blocks the way. {Hero} can\'t cross it, so find a way around!'],
    grid: ['S.~..', '..~..', '..~.B', '.....'],
    hints: [['{Water} chỉ dài tới hàng thứ ba thôi.', 'The {water} stops at the third row.'],
      ['Đi xuống tận hàng dưới cùng rồi mới sang phải.', 'Go all the way down to the bottom row, then right.']],
  },
  { id: '1-11', zone: 1, title: ['Thêm chục, thêm đơn vị', 'Tens and ones'], gen: { kind: 'hundred', tens: [1, 3], ones: [1, 4], sign: '+' } },
  { id: '1-12', zone: 1, title: ['Đánh vần', 'Spelling path'], gen: { kind: 'spell', len: [4, 4], w: 5, h: 4, decoys: 1, rocks: 1, maxPath: 14 } },
  { id: '1-13', zone: 1, title: ['Ghép hình phép cộng', 'Sum jigsaw'], gen: { kind: 'jigsaw', size: 2, op: '+', carry: false } },
  {
    id: '1-14', zone: 1, title: ['Mê cung nhỏ', 'Little maze'],
    say: ['Một mê cung {rockS}! Nhìn kỹ xem đường nào thông tới {item}.', 'A maze of {rockS}! Look closely for the open path.'],
    grid: ['S.#...', '..#.#.', '.##.#.', '....#B'],
    hints: [['Lối ra khỏi bên trái nằm ở hàng dưới cùng.', 'The way out of the left side is on the bottom row.'],
      ['Xuống 3, phải 3, lên 3, phải 2, xuống 3.', 'Down 3, right 3, up 3, right 2, down 3.']],
  },
  { id: '1-15', zone: 1, title: ['Dừng ở số mấy?', 'Which number?'], gen: { kind: 'predict', board: 'hundred', segs: [2, 2] } },
  {
    id: '1-16', zone: 1, title: ['Thử thách {place1}', '{Place1} challenge'],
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
  { id: '2-10', zone: 2, title: ['Xếp vào hộp', 'Filling boxes'], gen: { kind: 'group', mode: 'mult', boxes: [2, 3], per: [2, 5, 10] } },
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
  { id: '2-14', zone: 2, title: ['Chữ bị xáo trộn', 'Mixed-up letters'], gen: { kind: 'guess', mode: 'scramble', len: [3, 4] } },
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
  // ───────── Zone 3: debugging (fix programs, steps, words, sums) ─────────
  {
    id: '3-1', zone: 3, title: ['Một mũi tên sai', 'One wrong arrow'],
    say: ['{Hero} đã viết sẵn chương trình để lấy {item}, nhưng có một mũi tên sai. Bấm Chạy để xem, rồi sửa đúng một khối nhé!',
      '{Hero} wrote a program to get the {item}, but one arrow is wrong. Press Run to watch, then fix just that one block!'],
    grid: ['S..TT', 'TT...', 'TTTTB'],
    solution: P('right', 'right', 'down', 'right', 'right', 'down'),
    bugged: P('right', 'right', 'down', 'right', 'right', 'right'), fixes: 1,
    hints: [['Xem {hero} đụng vào đâu. Khối cuối cùng có đúng hướng không?', 'Watch where {hero} bumps. Is the last block pointing the right way?'],
      ['Chạm vào khối cuối để xóa, rồi thêm ↓.', 'Tap the last block to remove it, then add ↓.']],
  },
  { id: '3-2', zone: 3, title: ['Sửa thứ tự các bước', 'Fix the steps'], gen: { kind: 'order', fix: true, swaps: 1 } },
  { id: '3-3', zone: 3, title: ['Đoán chữ còn thiếu', 'Missing letters'], gen: { kind: 'guess', mode: 'fill', hide: 1, len: [3, 4], decoys: 2 } },
  { id: '3-4', zone: 3, title: ['Ghép hình phép cộng', 'Adding jigsaw'], gen: { kind: 'jigsaw', size: 2, op: '+', carry: false } },
  { id: '3-5', zone: 3, title: ['Tìm con bọ', 'Find the bug'], gen: { kind: 'findbug', base: { kind: 'walk', w: 5, h: 4, items: 2, rocks: 2, minPath: 4, maxPath: 8 } } },
  { id: '3-6', zone: 3, title: ['Bài toán có bọ', 'A bug in the sums'], gen: { kind: 'fixsum', n: 4, op: '+' } },
  {
    id: '3-7', zone: 3, title: ['Đếm sai số lần', 'Wrong count'], loops: true, maxBlocks: 4,
    say: ['Khối Lặp ở đây đếm sai nên {hero} dừng quá sớm. Chạm vào con số trong khối Lặp để sửa nhé!',
      'The Repeat block counts wrong, so {hero} stops too early. Tap the number in the Repeat block to fix it!'],
    grid: ['S......', 'TTTTTT.', 'TTTTTT.', 'TTTTTTB'],
    solution: P(L(6, 'right'), L(3, 'down')),
    bugged: P(L(5, 'right'), L(3, 'down')), fixes: 1,
    hints: [['Đếm số ô {hero} phải {go} sang phải.', 'Count the squares {hero} must {go} to the right.'],
      ['Sang phải 6 ô, nên Lặp 6 lần.', '6 squares to the right, so Repeat 6 times.']],
  },
  { id: '3-8', zone: 3, title: ['Chữ bị viết sai', 'A wrong letter'], gen: { kind: 'guess', mode: 'fix', len: [3, 5] } },
  { id: '3-9', zone: 3, title: ['Xếp lại dãy số', 'Fix the number line'], gen: { kind: 'order', what: 'numbers', n: 5, fix: true, swaps: 2 } },
  { id: '3-10', zone: 3, title: ['Ghép hình cộng trừ', 'Plus-minus jigsaw'], gen: { kind: 'jigsaw', size: 3, op: 'mix' } },
  { id: '3-11', zone: 3, title: ['Chữ bị xáo trộn', 'Scrambled word'], gen: { kind: 'guess', mode: 'scramble', len: [4, 5] } },
  {
    id: '3-12', zone: 3, title: ['Thử thách hang', 'Cave challenge'], loops: true, maxBlocks: 9,
    say: ['Màn cuối của hang! Chương trình có vài chỗ sai: có khối bị đổi thứ tự. Bạn sửa được với ít thay đổi nhất không?',
      'Final cave level! The program has a few mistakes, and two blocks are in the wrong order. Can you fix it with the fewest changes?'],
    grid: ['S.TTTTTT', 'TB.TTTTT', 'TTB.TTTB', 'TTTB.TT.', 'TTTTB...'],
    solution: P(L(4, 'right', 'down'), L(3, 'right'), L(2, 'up')),
    bugged: P(L(4, 'down', 'right'), L(3, 'right'), L(3, 'up')), fixes: 3,
    hints: [['Bậc thang đầu tiên: {hero} đi sang phải trước hay xuống trước?', 'The first stairs: does {hero} go right first, or down first?'],
      ['Đổi chỗ hai mũi tên trong khối Lặp đầu, và sửa số lần của khối Lặp cuối.', 'Swap the two arrows in the first Repeat, and fix the count of the last Repeat.']],
  },

  // ───────── Zone 4: if-then (rules, sorting, money, listening) ─────────
  {
    id: '4-1', zone: 4, title: ['Khối Nếu đầu tiên', 'Your first If'], loops: true, maxBlocks: 4, ifs: true,
    say: ['{Hero} đi sang phải mãi. NẾU đứng trên ô 🟥 THÌ đi xuống một ô. Đặt khối Nếu 🟥 vào trong khối Lặp nhé!',
      '{Hero} keeps going right. IF it stands on 🟥 THEN it goes down one square. Put an If 🟥 block inside the Repeat!'],
    grid: ['S.RTTTTT', 'TT...RTT', 'TTTTT..B'],
    solution: P(L(7, 'right', IF('R', 'down'))),
    hints: [['Lặp 7 lần: → rồi Nếu 🟥 thì ↓.', 'Repeat 7 times: → then If 🟥 then ↓.'],
      ['Chạm Lặp, thêm →, rồi chạm Nếu 🟥 và thêm ↓ vào trong nó.', 'Tap Repeat, add →, then tap If 🟥 and put ↓ inside it.']],
  },
  { id: '4-2', zone: 4, title: ['Phân loại vào giỏ', 'Sort into baskets'], gen: { kind: 'sort', rule: 'category', n: 8 } },
  { id: '4-3', zone: 4, title: ['Trả tiền vừa đủ', 'Pay the exact price'], gen: { kind: 'pay', mode: 'exact', min: 8, max: 39 } },
  { id: '4-4', zone: 4, title: ['Băng chuyền thông minh', 'The smart belt'], gen: { kind: 'rules', groups: [1, 1], items: 7 } },
  {
    id: '4-5', zone: 4, title: ['Ô đỏ và ô xanh', 'Red and blue'], loops: true, maxBlocks: 6, ifs: true,
    say: ['Có hai loại ô: 🟥 thì đi xuống, 🟦 thì đi lên. Dùng hai khối Nếu trong một khối Lặp nhé!', 'Two kinds of squares: 🟥 means go down, 🟦 means go up. Use two If blocks inside one Repeat!'],
    grid: ['SR..RT.B', 'T.UT..UT'],
    solution: P(L(7, 'right', IF('R', 'down'), IF('U', 'up'))),
    hints: [['Trong khối Lặp có 3 khối: →, Nếu 🟥, Nếu 🟦.', 'Inside the Repeat: →, If 🟥, If 🟦.'],
      ['Lặp 7 lần [ →, Nếu 🟥 thì ↓, Nếu 🟦 thì ↑ ].', 'Repeat 7 × [ →, If 🟥 then ↓, If 🟦 then ↑ ].']],
  },
  { id: '4-6', zone: 4, title: ['Phép tính nào bằng?', 'Which sums match?'], gen: { kind: 'sort', rule: 'equals', op: 'mix', n: 8 } },
  { id: '4-7', zone: 4, title: ['Nghe và chọn', 'Listen and pick'], gen: { kind: 'listen', rounds: 3, choices: 4 } },
  { id: '4-8', zone: 4, title: ['Bé bán hàng thối tiền', 'Giving change'], gen: { kind: 'pay', mode: 'change', given: [20, 50] } },
  { id: '4-9', zone: 4, title: ['Chữ cái đầu tiên', 'First letter'], gen: { kind: 'sort', rule: 'english', n: 8 } },
  {
    id: '4-10', zone: 4, title: ['Đoán đích có Nếu', 'Predict with If'], kind: 'predict',
    say: ['Đọc chương trình: {hero} đi sang phải, gặp 🟥 thì đi xuống. Chạy xong thì {hero} dừng ở đâu? Chạm vào ô đó.',
      'Read the program: {hero} goes right, and goes down on 🟥. Where does {hero} stop? Tap that square.'],
    grid: ['S..RTTT', 'TTT..RT', 'TTTTT..'],
    program: P(L(6, 'right', IF('R', 'down'))),
    hints: [['Đi từng vòng một: →, rồi xem có đang đứng trên 🟥 không.', 'One round at a time: →, then check if {hero} is on 🟥.'],
      ['Có 6 bước sang phải và 2 lần đi xuống.', 'There are 6 moves right and 2 moves down.']],
  },
  { id: '4-11', zone: 4, title: ['Băng chuyền ba ngả', 'Three-way belt'], gen: { kind: 'rules', groups: [2, 1, 1], items: 9 } },
  {
    id: '4-12', zone: 4, title: ['Thử thách chợ', 'Market challenge'], loops: true, maxBlocks: 6, ifs: true,
    say: ['Màn cuối của chợ! Đường rất dài và lắt léo, nhưng {hero} chỉ nhớ 6 khối. Khối Nếu sẽ giúp bạn!',
      'Final market level! The path is long and twisty, but {hero} remembers only 6 blocks. If blocks will help!'],
    grid: ['SRT...RTTTTTT', 'T..UTT.RTT.RT', 'TTTTTTT...U.B'],
    solution: P(L(13, 'right', IF('R', 'down'), IF('U', 'up'))),
    hints: [['Đường đi lên xuống không đều, nên Lặp thường không đủ. Hãy để 🟥 và 🟦 chỉ đường.', 'The ups and downs are uneven, so a plain Repeat is not enough. Let 🟥 and 🟦 show the way.'],
      ['Lặp 13 lần [ →, Nếu 🟥 thì ↓, Nếu 🟦 thì ↑ ].', 'Repeat 13 × [ →, If 🟥 then ↓, If 🟦 then ↑ ].']],
  },

  // ───────── Zone 5: your own ⭐ block (functions, patterns, equal groups) ─────────
  {
    id: '5-1', zone: 5, title: ['Khối ⭐ đầu tiên', 'Your first ⭐ block'], maxBlocks: 6, fnLevel: true, blocks: FN_BLOCKS,
    say: ['Đường đi gồm 3 đoạn giống hệt nhau: → → ↓. Làm khối ⭐ = → → ↓, rồi đặt ⭐ ba lần vào chương trình chính.',
      'The path has 3 identical parts: → → ↓. Build ⭐ = → → ↓, then put ⭐ three times in the main program.'],
    grid: ['S..TTTT', 'TTB..TT', 'TTTTB..', 'TTTTTTB'],
    solution: P(STAR, STAR, STAR), solutionFn: P('right', 'right', 'down'),
    hints: [['Chạm vào khung "Khối ⭐ của tôi" rồi thêm → → ↓.', 'Tap the "My ⭐ block" box, then add → → ↓.'],
      ['Chạm khung Chương trình chính rồi thêm ⭐ ⭐ ⭐.', 'Tap the Main program box, then add ⭐ ⭐ ⭐.']],
  },
  { id: '5-2', zone: 5, title: ['Máy ⭐ cộng số', 'The ⭐ number machine'], gen: { kind: 'machine', mode: 'out', rules: [1, 2, 5, 10, 20, -1, -10] } },
  { id: '5-3', zone: 5, title: ['Chuỗi hạt lặp lại', 'Repeating beads'], gen: { kind: 'pattern', unit: [2, 3], gaps: 3 } },
  { id: '5-4', zone: 5, title: ['Xếp vào hộp', 'Filling boxes'], gen: { kind: 'group', mode: 'mult', boxes: [2, 4], per: [2, 3, 5] } },
  { id: '5-5', zone: 5, title: ['Phép nhân là cộng lặp lại', 'Times is repeated adding'], blocks: FN_BLOCKS, gen: { kind: 'times', ks: [11, 12, 21], n: [3, 4] } },
  { id: '5-6', zone: 5, title: ['Ghép từ tiếng Anh', 'Word building'], gen: { kind: 'compound', rounds: 3 } },
  { id: '5-7', zone: 5, title: ['Đoán luật của máy', 'Guess the machine rule'], gen: { kind: 'machine', mode: 'rule', rules: [1, 2, 5, 10, 11, 9, 20, -1, -10] } },
  { id: '5-8', zone: 5, title: ['Đếm cách đều', 'Skip counting'], gen: { kind: 'pattern', mode: 'numbers', steps: [2, 5, 10, 3], gaps: 2 } },
  {
    id: '5-9', zone: 5, title: ['Ba ngọn đồi', 'Three hills'], loops: true, maxBlocks: 10, fnLevel: true,
    say: ['Ba thung lũng giống nhau. Mỗi cái: sang phải 3, xuống 3, sang phải 3, lên 3. Đặt khối Lặp vào trong ⭐ cho gọn!',
      'Three identical valleys. Each: right 3, down 3, right 3, up 3. Put Repeat blocks inside ⭐ to keep it short!'],
    grid: ['S...TT....TT....TTB', 'TTT.TT.TT.TT.TT.TT.', 'TTT.TT.TT.TT.TT.TT.', 'TTT...BTT...BTT...B'],
    solution: P(L(3, STAR)), solutionFn: P(L(3, 'right'), L(3, 'down'), L(3, 'right'), L(3, 'up')),
    hints: [['⭐ = Lặp 3 →, Lặp 3 ↓, Lặp 3 →, Lặp 3 ↑.', '⭐ = Repeat 3 →, Repeat 3 ↓, Repeat 3 →, Repeat 3 ↑.'], ['Chương trình chính chỉ cần Lặp 3 [⭐].', 'The main program is just Repeat 3 [⭐].']],
  },
  { id: '5-10', zone: 5, title: ['Ghép hình tiếng Anh', 'English jigsaw'], gen: { kind: 'jigsaw', mode: 'words', size: 3 } },
  { id: '5-11', zone: 5, title: ['Chia đều', 'Sharing equally'], gen: { kind: 'group', mode: 'divide', boxes: [2, 5], per: [2, 3, 4, 5] } },
  {
    id: '5-12', zone: 5, title: ['Con rắn', 'The snake'], loops: true, maxBlocks: 10, fnLevel: true,
    say: ['{Hero} bò ngoằn ngoèo như con rắn để nhặt hết {itemS}. Hai hàng là một khúc rắn giống nhau.',
      '{Hero} slithers like a snake to collect every {item}. Every two rows make the same snake piece.'],
    grid: ['SB.BT', 'B.B.T', '.B.BT', 'B.B.T', '....B'],
    solution: P(L(2, STAR), L(4, 'right')), solutionFn: P(L(3, 'right'), 'down', L(3, 'left'), 'down'),
    hints: [['⭐ = Lặp 3 →, ↓, Lặp 3 ←, ↓.', '⭐ = Repeat 3 →, ↓, Repeat 3 ←, ↓.'], ['Lặp 2 [⭐], rồi Lặp 4 →.', 'Repeat 2 [⭐], then Repeat 4 →.']],
  },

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
  { id: '6-7', zone: 6, title: ['Ô chữ tiếng Anh', 'English crossword'], gen: { kind: 'crossword' } },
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

export const levelById = id => LEVELS.find(l => l.id === id);
export const levelsOfZone = z => LEVELS.filter(l => l.zone === z);
export const zoneById = id => ZONES.find(z => z.id === id);
