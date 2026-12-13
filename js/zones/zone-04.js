// Zone 4: If-Then Market (Chợ Điều Kiện). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, IF, P } from './helpers.js';

export const zone = {
  id: 4, name: ['Chợ Điều Kiện', 'If-Then Market'], skill: ['Nếu – thì', 'Conditions'], theme: 'market', ready: true,
  intro: ['Ở chợ mọi thứ đều có luật NẾU … THÌ …: nếu là trái cây thì vào giỏ này, nếu gặp ô 🟥 thì rẽ, gặp ô 🟦 thì đi lên. Băng chuyền thông minh cũng chạy theo luật!',
    'At the market everything follows IF … THEN … rules: if it is fruit, it goes in this basket; if {hero} is on 🟥 it turns, on 🟦 it goes up. The smart belts follow rules too!'],
  blocks: ['up', 'right', 'down', 'left', 'loop', 'ifR', 'ifU'],
};

export const levels = [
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
  {
    id: '4-13', zone: 4, title: ['Nếu gặp ô xanh', 'If you meet blue'], loops: true, maxBlocks: 4, ifs: true,
    say: ['{Hero} đi sang phải mãi. NẾU đứng trên ô 🟦 THÌ đi lên một ô.', '{Hero} keeps going right. IF it stands on 🟦 THEN it goes up one square.'],
    grid: ['TTTTT..B', 'TT...UTT', 'S.UTTTTT'],
    solution: P(L(7, 'right', IF('U', 'up'))),
    hints: [['Giống màn Khối Nếu đầu tiên, nhưng ô 🟦 thì đi lên.', 'Like your first If, but 🟦 means go up.'], ['Lặp 7 [→, Nếu 🟦 thì ↑].', 'Repeat 7 [→, If 🟦 then ↑].']],
  },
  { id: '4-4', zone: 4, title: ['Băng chuyền thông minh', 'The smart belt'], gen: { kind: 'rules', groups: [1, 1], items: 7 } },
  {
    id: '4-5', zone: 4, title: ['Ô đỏ và ô xanh', 'Red and blue'], loops: true, maxBlocks: 6, ifs: true,
    say: ['Có hai loại ô: 🟥 thì đi xuống, 🟦 thì đi lên. Dùng hai khối Nếu trong một khối Lặp nhé!', 'Two kinds of squares: 🟥 means go down, 🟦 means go up. Use two If blocks inside one Repeat!'],
    grid: ['SR..RT.B', 'T.UT..UT'],
    solution: P(L(7, 'right', IF('R', 'down'), IF('U', 'up'))),
    hints: [['Trong khối Lặp có 3 khối: →, Nếu 🟥, Nếu 🟦.', 'Inside the Repeat: →, If 🟥, If 🟦.'],
      ['Lặp 7 lần [ →, Nếu 🟥 thì ↓, Nếu 🟦 thì ↑ ].', 'Repeat 7 × [ →, If 🟥 then ↓, If 🟦 then ↑ ].']],
  },
  {
    id: '4-14', zone: 4, title: ['Đi xuống, gặp đỏ thì rẽ', 'Down, and turn on red'], loops: true, maxBlocks: 4, ifs: true,
    say: ['Lần này {hero} đi xuống mãi. NẾU đứng trên ô 🟥 THÌ sang phải một ô.', 'This time {hero} keeps going down. IF it stands on 🟥 THEN it moves right one square.'],
    grid: ['STT', '.TT', 'R.T', 'T.T', 'TR.', 'TT.', 'TTB'],
    solution: P(L(6, 'down', IF('R', 'right'))),
    hints: [['Trong khối Lặp: ↓ trước, rồi Nếu 🟥 thì →.', 'Inside the Repeat: ↓ first, then If 🟥 then →.'], ['Lặp 6 [↓, Nếu 🟥 thì →].', 'Repeat 6 [↓, If 🟥 then →].']],
  },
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
];
