// Mini-game 'vorder': put word cards in order to make a Vietnamese sentence (shown with the 'order' screen).
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { pair } from './kit.js';

// ───────── Vietnamese word order ─────────
// [sentence without the full stop, picture, other right orders]
export const VI_SENTENCES = [
  ['Em giúp mẹ quét nhà', '🧹', ['Em quét nhà giúp mẹ']], ['Bà kể chuyện cho em nghe', '👵', []], ['Chúng em trồng cây ở sân trường', '🌳', []],
  ['Mặt trời mọc ở đằng đông', '🌅', []], ['Đàn vịt bơi trên ao', '🦆', []], ['Bố đưa em đến trường', '🏫', []], ['Cô giáo dạy chúng em hát', '🎵', []],
  ['Em tưới nước cho cây hoa', '🌷', []], ['Chú mèo nằm ngủ trên ghế', '🐱', []], ['Ông em đọc báo mỗi sáng', '📰', ['Mỗi sáng ông em đọc báo']],
  ['Mùa thu lá vàng rơi đầy sân', '🍂', []], ['Chú bộ đội canh giữ biển đảo', '🫡', []], ['Đàn chim bay về tổ', '🐦', []], ['Em vừa có chiếc cặp mới', '🎒', []],
];

// Grade 3 sentences (gen.bank: 3), longer; no word twice in a sentence
export const VI_SENTENCES3 = [
  ['Chúng em đọc truyện trong thư viện', '📚', []], ['Ông dẫn hai chị em lên đồi thông', '🌲', []], ['Đàn cò trắng bay về phía cánh đồng', '🕊️', []],
  ['Mẹ dạy em cách làm món trứng rán', '🍳', []], ['Bố cùng em tập đi xe đạp', '🚲', []], ['Các bạn nhỏ xây lâu đài cát trên bãi biển', '🏖️', []],
  ['Chú công nhân sửa đèn cho phao tiêu', '🛟', []], ['Bà kể chuyện cổ tích cho cả nhà nghe', '👵', []], ['Cơn mưa rào làm mát cả khu vườn', '🌧️', []],
  ['Học sinh lớp ba trồng cây ở sân trường', '🌳', []], ['Những chiếc ghe ngo lao vút trên sông', '🚣', []], ['Chúng mình cùng nhặt rác trên bãi biển', '♻️', []],
  ['Đàn voi đi tắm ở con suối', '🐘', []], ['Em viết thư thăm ông bà ở quê', '✉️', []],
];

function genVorder(def, r) {
  const g = def.gen;
  const [lo, hi] = g.len || [4, 6];
  const pool = (g.bank === 3 ? VI_SENTENCES3 : VI_SENTENCES).filter(x => { const n = x[0].split(' ').length; return n >= lo && n <= hi; });
  const [text, emoji, alts] = r.pick(pool);
  const words = text.split(' ');
  const cards = words.map((w, i) => ({ id: i, big: w, vi: '', en: '' }));
  const v = { first: words[0] };
  return {
    kind: 'order', cards, start: null, words: true, vi: true, sentence: text, alts, title2: [emoji, emoji],
    say: pair('Xếp các thẻ thành một câu tiếng Việt đúng, hợp với hình ở trên. Chữ viết hoa đứng đầu câu.', 'Put the cards in order to make a Vietnamese sentence that fits the picture. The capital letter starts the sentence.', v),
    hints: [pair('Câu thường bắt đầu bằng người hoặc con vật (Ai?), rồi đến việc làm (làm gì?).', 'A sentence usually starts with who (a person or animal), then what they do.', v),
      pair('Từ đầu tiên là "[first]".', 'The first word is "[first]".', v)],
  };
}

export default { kind: 'vorder', icon: '🗂️', gen: genVorder };
