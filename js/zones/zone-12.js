// Zone 12: Event Tower (Tháp Sự Kiện). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
// Event rules { t: 'on', c, body } sit beside the main program and run by themselves (engine.js, zone 12).
import { ON, TURTLE, UNTIL } from './helpers.js';

const EV = [...TURTLE, 'until'];
export const zone = {
  id: 12, isle: 'choi2', name: ['Tháp Sự Kiện', 'Event Tower'], skill: ['Sự kiện: khi … thì …', 'Events: when … do …'], theme: 'maze', ready: true,
  intro: ['Trong tháp này, {hero} có những luật "Khi …": khi chạm tường, khi tới ô 🟥 hay 🟦, khi nhặt được đồ. Luật đặt riêng bên cạnh chương trình chính và tự chạy mỗi khi chuyện đó xảy ra, giống trò chơi trên máy tính: bấm nút thì nhân vật nhảy. Chương trình chính thường chỉ cần "Lặp tới đích [Đi tới]".',
    'In this tower {hero} gets "When …" rules: when hitting a wall, when reaching a 🟥 or 🟦 square, when picking something up. A rule sits beside the main program and runs by itself every time that happens, like a computer game: press a button and the character jumps. The main program is often just "Repeat until the goal [Forward]".'],
  blocks: [...EV, 'onF', 'onR', 'onU', 'onB'],
};

export const levels = [
  // ───────── Zone 12: event rules ─────────
  {
    id: '12-1', zone: 12, title: ['Khi chạm tường', 'When you hit a wall'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 4, blocks: [...EV, 'onF'],
    say: ['Chương trình chính: "Lặp tới đích [Đi tới]". Thêm một luật: "Khi 🧱 chạm tường thì Rẽ phải". Luật tự chạy mỗi lần {hero} sắp đâm vào tường!',
      'Main program: "Repeat until the goal [Forward]". Add one rule: "When 🧱 hitting a wall, Turn right". The rule runs by itself every time {hero} is about to bump into a wall!'],
    grid: ['S....', '####.', '..B#.', '.###.', '.....'],
    solution: [UNTIL('fwd'), ON('F', 'tr')],
    hints: [['Khối "Khi" không nằm trong khối Lặp: đặt nó riêng ở ngoài.', 'The "When" block does not go inside the Repeat: put it on its own, outside.'],
      ['Lặp tới đích [Đi tới], và Khi 🧱 [Rẽ phải].', 'Repeat until the goal [Forward], and When 🧱 [Turn right].']],
  },
  {
    id: '12-2', zone: 12, title: ['Khi tới ô màu', 'When you reach a coloured square'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 6, blocks: [...EV, 'onR', 'onU'],
    say: ['Hai luật: khi tới ô 🟥 thì rẽ phải, khi tới ô 🟦 thì rẽ trái. Chương trình chính chỉ việc đi tới mãi.',
      'Two rules: when reaching 🟥, turn right; when reaching 🟦, turn left. The main program just keeps going forward.'],
    grid: ['S.....R', 'TTTTTT.', 'TTTTTT.', 'TU....R', 'T.TTTTT', 'TBTTTTT'],
    solution: [UNTIL('fwd'), ON('R', 'tr'), ON('U', 'tl')],
    hints: [['Mỗi ô màu là một sự kiện. Cần một luật cho mỗi màu.', 'Each coloured square is an event. You need one rule for each colour.'],
      ['Lặp tới đích [Đi tới], Khi 🟥 [Rẽ phải], Khi 🟦 [Rẽ trái].', 'Repeat until the goal [Forward], When 🟥 [Turn right], When 🟦 [Turn left].']],
  },
  {
    id: '12-3', zone: 12, title: ['Khi nhặt được đồ', 'When you pick something up'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 4, blocks: [...EV, 'onB'],
    say: ['{Items} nằm ở các góc đường. Luật mới: "Khi ✋ nhặt được đồ thì Rẽ phải". Nhặt xong là {hero} tự quay sang đoạn đường tiếp theo!',
      'The {items} lie at the corners. New rule: "When ✋ picking something up, Turn right". After each pickup {hero} turns to the next piece of road by itself!'],
    grid: ['S..B', 'TTT.', 'TTT.', 'B..B'],
    solution: [UNTIL('fwd'), ON('B', 'tr')],
    hints: [['Ở mỗi góc có một {item}: nhặt xong thì phải rẽ.', 'There is an {item} at every corner: after picking it up, turn.'],
      ['Lặp tới đích [Đi tới], Khi ✋ [Rẽ phải].', 'Repeat until the goal [Forward], When ✋ [Turn right].']],
  },
  {
    id: '12-4', zone: 12, title: ['Chạm tường thì quay đầu', 'Hit a wall, turn around'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 5, blocks: [...EV, 'onF'],
    say: ['Có {item} ở hai đầu đường. Khi chạm tường, {hero} phải quay đầu lại: một luật có thể có nhiều khối bên trong!',
      'There is an {item} at both ends. When {hero} hits a wall, it must turn around: a rule can hold several blocks!'],
    grid: ['B...S...B'],
    solution: [UNTIL('fwd'), ON('F', 'tr', 'tr')],
    hints: [['Quay đầu là rẽ hai lần.', 'Turning around is two turns.'],
      ['Lặp tới đích [Đi tới], Khi 🧱 [Rẽ phải, Rẽ phải].', 'Repeat until the goal [Forward], When 🧱 [Turn right, Turn right].']],
  },
  { id: '12-5', zone: 12, title: ['Ô số bí ẩn rất khó', 'Very hard mystery square'], gen: { kind: 'sudoku', blanks: 10 } },
  {
    id: '12-6', zone: 12, title: ['Hai luật cùng lúc', 'Two rules at once'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 6, blocks: [...EV, 'onF', 'onU'],
    say: ['Khi chạm tường thì rẽ phải, khi tới ô 🟦 thì rẽ trái. Hai luật cùng canh chừng, cái nào xảy ra trước thì chạy trước.',
      'When hitting a wall, turn right; when reaching 🟦, turn left. Both rules keep watch, and whichever happens first runs first.'],
    grid: ['S...TT', 'TTT.TT', 'TTT.TT', 'TTTU..', 'TTTTTB'],
    solution: [UNTIL('fwd'), ON('F', 'tr'), ON('U', 'tl')],
    hints: [['Đi xuống tới ô 🟦 mà không rẽ thì sẽ đâm vào đâu?', 'Going down to the 🟦 square without turning, where would you bump?'],
      ['Lặp tới đích [Đi tới], Khi 🧱 [Rẽ phải], Khi 🟦 [Rẽ trái].', 'Repeat until the goal [Forward], When 🧱 [Turn right], When 🟦 [Turn left].']],
  },
  {
    id: '12-7', zone: 12, title: ['Nhặt rồi rẽ trái', 'Pick up, then turn left'], turtle: true, face: 'right', loops: true, events: true, maxBlocks: 4, blocks: [...EV, 'onB', 'onF'],
    say: ['Đường xoắn vào trong, ngược chiều kim đồng hồ. Mỗi lần nhặt được {item} là tới chỗ rẽ. Rẽ phía nào?',
      'The path winds inwards, anticlockwise. Every {item} you pick up marks a turn. Which way?'],
    grid: ['B...B', '.TTT.', 'B.BT.', 'TTTT.', 'S...B'],
    solution: [UNTIL('fwd'), ON('B', 'tl')],
    hints: [['Ở góc dưới bên phải, đường đi lên trên: đang nhìn sang phải mà muốn nhìn lên thì rẽ trái.', 'At the bottom right corner the road goes up: facing right, to face up you turn left.'],
      ['Lặp tới đích [Đi tới], Khi ✋ [Rẽ trái].', 'Repeat until the goal [Forward], When ✋ [Turn left].']],
  },
  {
    id: '12-8', zone: 12, title: ['Máy cắt cỏ', 'The lawn mower'], turtle: true, face: 'right', paint: true, loops: true, events: true, maxBlocks: 10, blocks: [...EV, 'onR', 'onU'],
    say: ['{Hero} cắt cỏ từng hàng! Tới ô 🟥 ở cuối hàng: rẽ phải, đi tới, rẽ phải để sang hàng dưới. Tới ô 🟦: làm ngược lại. Tô hết cỏ, chỉ 10 khối.',
      '{Hero} mows the lawn row by row! On the 🟥 square at the end of a row: turn right, forward, turn right to reach the next row. On 🟦: the other way round. Mow all the grass, only 10 blocks.'],
    grid: ['SBBBR', 'UBBBB', 'BBBBR', 'UBBBB'],
    solution: [UNTIL('fwd'), ON('R', 'tr', 'fwd', 'tr'), ON('U', 'tl', 'fwd', 'tl')],
    hints: [['Ô 🟥 ở bên phải: quay xuống, xuống một hàng, quay sang trái. Ô 🟦 thì đổi phải thành trái.', 'The 🟥 square is on the right: face down, go down one row, face left. On 🟦, swap right and left.'],
      ['Lặp tới đích [Đi tới], Khi 🟥 [Rẽ phải, Đi tới, Rẽ phải], Khi 🟦 [Rẽ trái, Đi tới, Rẽ trái].', 'Repeat until the goal [Forward], When 🟥 [Turn right, Forward, Turn right], When 🟦 [Turn left, Forward, Turn left].']],
  },
  { id: '12-9', zone: 12, title: ['Cân thăng bằng khó', 'Harder balance scales'], gen: { kind: 'balance', rounds: 5 } },
  {
    id: '12-10', zone: 12, title: ['Thử thách: cánh đồng lớn', 'Challenge: the big field'], turtle: true, face: 'right', paint: true, loops: true, events: true, maxBlocks: 10, blocks: [...EV, 'onF', 'onU'],
    say: ['Cánh đồng lớn không có ô 🟥: hàng sang phải kết thúc ở bờ tường, hàng sang trái kết thúc ở ô 🟦. Dùng luật chạm tường và luật ô 🟦 để cắt hết cỏ, chỉ 10 khối!',
      'The big field has no 🟥 squares: rows going right end at the wall, rows going left end on a 🟦 square. Use the wall rule and the 🟦 rule to mow it all, only 10 blocks!'],
    grid: ['SBBBBB', 'UBBBBB', 'BBBBBB', 'UBBBBB', 'BBBBBB'],
    solution: [UNTIL('fwd'), ON('F', 'tr', 'fwd', 'tr'), ON('U', 'tl', 'fwd', 'tl')],
    hints: [['Ở bờ bên phải, luật chạm tường làm việc của ô 🟥 ở màn trước.', 'At the right edge, the wall rule does what the 🟥 square did in the last level.'],
      ['Lặp tới đích [Đi tới], Khi 🧱 [Rẽ phải, Đi tới, Rẽ phải], Khi 🟦 [Rẽ trái, Đi tới, Rẽ trái].', 'Repeat until the goal [Forward], When 🧱 [Turn right, Forward, Turn right], When 🟦 [Turn left, Forward, Turn left].']],
  },
];
