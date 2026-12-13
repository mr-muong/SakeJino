// Zone 3: Debug Cave (Hang Gỡ Lỗi). The zone card and its levels, in play order.
// Text pairs are [Vietnamese, English]; see helpers.js for the map symbols, {tokens} and block helpers.
import { L, P } from './helpers.js';

export const zone = {
  id: 3, name: ['Hang Gỡ Lỗi', 'Debug Cave'], skill: ['Sửa lỗi', 'Debugging'], theme: 'cave', ready: true,
  intro: ['Trong hang có rất nhiều "con bọ" 🐞: chương trình đi sai, các bước bị đảo lộn, chữ tiếng Anh viết sai, bài toán sai đáp số. Tìm ra chỗ sai và sửa lại nhé!',
    'The cave is full of "bugs" 🐞: programs that go wrong, steps in the wrong order, misspelled English words, sums with wrong answers. Find each mistake and fix it!'],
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
];
