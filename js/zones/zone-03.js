// Zone 3: Debug Cave (Hang Gỡ Lỗi). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P } from './helpers.js';

export const zone = {
  id: 3, name: ['Hang Gỡ Lỗi', 'Debug Cave'], skill: ['Sửa lỗi', 'Debugging'], theme: 'cave', ready: true,
  intro: ['Trong hang có rất nhiều "con bọ" 🐞: chương trình đi sai, thiếu bước, thừa bước, lặp sai hướng, các bước bị đảo lộn. Chạy thử, tìm ra chỗ sai và sửa lại nhé!',
    'The cave is full of "bugs" 🐞: programs that go wrong, a missing step, an extra step, a Repeat the wrong way, steps out of order. Run, find each mistake and fix it!'],
  blocks: ['up', 'right', 'down', 'left', 'loop'],
};

export const levels = [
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
  {
    id: '3-13', zone: 3, title: ['Thiếu một bước', 'A missing step'], fixes: 1,
    say: ['Chương trình này thiếu mất một mũi tên nên {hero} đâm vào vách hang. Tìm chỗ thiếu và thêm vào nhé!', 'This program is missing one arrow, so {hero} bumps into the cave wall. Find the gap and add it!'],
    grid: ['S..TT', 'TT.TT', 'TT..B'],
    solution: P('right', 'right', 'down', 'down', 'right', 'right'),
    bugged: P('right', 'right', 'down', 'right', 'right'),
    hints: [['Xem {hero} đụng vào đâu: lúc đó còn phải đi xuống nữa không?', 'Watch where {hero} bumps: should it still go down there?'], ['Cần ↓ hai lần, chương trình mới có một.', 'You need ↓ twice; the program has only one.']],
  },
  {
    id: '3-14', zone: 3, title: ['Thừa một bước', 'One step too many'], fixes: 1,
    say: ['Lần này có một mũi tên bị thừa. Bỏ nó đi là {hero} tới nơi!', 'This time one arrow is extra. Take it out and {hero} gets there!'],
    grid: ['TTTTT', 'S..TT', 'TT..B'],
    solution: P('right', 'right', 'down', 'right', 'right'),
    bugged: P('right', 'right', 'up', 'down', 'right', 'right'),
    hints: [['Có một mũi tên chỉ lên: {hero} có cần đi lên không?', 'There is an up arrow: does {hero} need to go up?'], ['Chạm vào ↑ để bỏ nó đi.', 'Tap ↑ to take it out.']],
  },
  { id: '3-5', zone: 3, title: ['Tìm con bọ', 'Find the bug'], gen: { kind: 'findbug', base: { kind: 'walk', w: 5, h: 4, items: 2, rocks: 2, minPath: 4, maxPath: 8 } } },
  {
    id: '3-15', zone: 3, title: ['Lặp sai hướng', 'Repeat the wrong way'], loops: true, maxBlocks: 4, fixes: 1,
    say: ['Khối Lặp thứ hai chứa mũi tên sai hướng. Sửa mũi tên bên trong khối Lặp nhé!', 'The second Repeat holds an arrow pointing the wrong way. Fix the arrow inside the Repeat!'],
    grid: ['S....', 'TTTT.', 'TTTT.', 'TTTTB'],
    solution: P(L(4, 'right'), L(3, 'down')),
    bugged: P(L(4, 'right'), L(3, 'up')),
    hints: [['{Item} ở phía dưới, không phải phía trên.', 'The {item} is below, not above.'], ['Đổi ↑ trong khối Lặp thứ hai thành ↓.', 'Change ↑ in the second Repeat to ↓.']],
  },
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
  {
    id: '3-16', zone: 3, title: ['Hai con bọ', 'Two bugs'], fixes: 2,
    say: ['Khó hơn: chương trình có HAI chỗ sai. Chạy thử từng bước ⏭ để tìm ra cả hai!', 'Harder: the program has TWO mistakes. Use Step ⏭ to find both!'],
    grid: ['S..TTT', 'TT...T', 'TTTT.B'],
    solution: P('right', 'right', 'down', 'right', 'right', 'down', 'right'),
    bugged: P('right', 'right', 'down', 'right', 'down', 'right', 'right'),
    hints: [['Ở hàng giữa, {hero} phải đi sang phải 2 ô rồi mới xuống.', 'On the middle row, {hero} must go right 2 squares before going down.'], ['Đổi khối thứ 5 thành → và khối thứ 6 thành ↓.', 'Change block 5 to → and block 6 to ↓.']],
  },
  { id: '3-9', zone: 3, title: ['Xếp lại dãy số', 'Fix the number line'], gen: { kind: 'order', what: 'numbers', n: 5, fix: true, swaps: 2 } },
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
];
