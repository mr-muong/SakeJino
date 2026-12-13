// Zone 1: First Steps {Place1} ({Place1} Khởi Đầu). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
export const zone = {
  id: 1, name: ['{Place1} Khởi Đầu', 'First Steps {Place1}'], skill: ['Tuần tự', 'Sequencing'], theme: 'beach', ready: true,
  intro: ['{story}', '{story}'],
  blocks: ['up', 'right', 'down', 'left'],
};

export const levels = [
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
  {
    id: '1-17', zone: 1, title: ['Hai {itemS}', 'Two {items}'],
    say: ['Có hai {item}! Nhặt cả hai nhé: đi xuống dưới trước, rồi sang góc bên phải.', 'Two {items}! Get both: go down first, then to the right corner.'],
    grid: ['S...', '.TT.', 'B..B'],
    hints: [['Đi xuống trước để lấy {item} thứ nhất.', 'Go down first to get the first {item}.'], ['↓ ↓, rồi → → →.', '↓ ↓, then → → →.']],
  },
  {
    id: '1-7', zone: 1, title: ['{Rock} chắn đường', 'A {rock} in the way'],
    say: ['Ôi, có {rock} chắn giữa {hero} và {item}. Tìm đường đi vòng qua nhé!', 'Oh no, a {rock} blocks the way. Find a path around it!'],
    grid: ['.....', '.S#B.', '.....'],
    hints: [['{Hero} không {go} xuyên qua {rock} được.', '{Hero} cannot {go} through a {rock}.'],
      ['Thử đi lên trên một ô trước, rồi sang phải.', 'Try going up one square first, then right.']],
  },
  { id: '1-8', zone: 1, title: ['Đoán đích', 'Where will it stop?'], gen: { kind: 'predict', w: 4, h: 3, segs: [2, 3], rocks: 1 } },
  {
    id: '1-18', zone: 1, title: ['Đi đường vòng', 'The long way round'],
    say: ['{Rock} chắn ngang đường tới {item}. {Hero} phải đi vòng xuống dưới rồi mới lên được.', 'A {rock} blocks the way to the {item}. {Hero} must go round underneath, then come back up.'],
    grid: ['S.#B', '..#.', '....'],
    hints: [['Không đi thẳng được: thử đi xuống hàng dưới cùng.', 'You cannot go straight: try the bottom row.'], ['↓ ↓, → → →, ↑ ↑.', '↓ ↓, → → →, ↑ ↑.']],
  },
  {
    id: '1-10', zone: 1, title: ['Vòng qua {waterS}', 'Around the {waterS}'],
    say: ['{Water} chắn ngang đường. {Hero} không qua được, tìm chỗ đi vòng nhé!', 'A {water} blocks the way. {Hero} can\'t cross it, so find a way around!'],
    grid: ['S.~..', '..~..', '..~.B', '.....'],
    hints: [['{Water} chỉ dài tới hàng thứ ba thôi.', 'The {water} stops at the third row.'],
      ['Đi xuống tận hàng dưới cùng rồi mới sang phải.', 'Go all the way down to the bottom row, then right.']],
  },
  { id: '1-11', zone: 1, title: ['Thêm chục, thêm đơn vị', 'Tens and ones'], gen: { kind: 'hundred', tens: [1, 3], ones: [1, 4], sign: '+' } },
  { id: '1-12', zone: 1, title: ['Đánh vần', 'Spelling path'], gen: { kind: 'spell', len: [4, 4], w: 5, h: 4, decoys: 1, rocks: 1, maxPath: 14 } },
  {
    id: '1-19', zone: 1, title: ['Đường chữ Z', 'Z-shaped road'],
    say: ['Con đường có hình chữ Z. Đếm từng đoạn: sang phải mấy ô, xuống mấy ô?', 'The road is shaped like a Z. Count each part: how many squares right, how many down?'],
    grid: ['S.TT', 'T.TT', 'T..B'],
    hints: [['Đoạn đầu chỉ có 1 ô sang phải.', 'The first part is just 1 square right.'], ['→, ↓ ↓, → →.', '→, ↓ ↓, → →.']],
  },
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
];
