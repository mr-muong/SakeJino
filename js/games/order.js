// Mini-game 'order': put picture cards (a daily routine) or numbers in the right order. fix: true -> cards start in a wrong order.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, pair } from './kit.js';

// Daily routines for the order cards (every step must come after the one before it).
export const ROUTINES = [
  { name: ['Đánh răng', 'Brushing teeth'], steps: [['🪥', 'Lấy bàn chải', 'Take the brush'], ['🧴', 'Bóp kem đánh răng', 'Add toothpaste'], ['😁', 'Chải răng', 'Brush'], ['🚰', 'Súc miệng', 'Rinse']] },
  { name: ['Trồng cây', 'Planting a tree'], steps: [['⛏️', 'Đào hố', 'Dig a hole'], ['🌱', 'Đặt cây con', 'Put in the seedling'], ['🟫', 'Lấp đất', 'Fill with soil'], ['💧', 'Tưới nước', 'Water it'], ['🌳', 'Cây lớn lên', 'It grows']] },
  { name: ['Rửa tay', 'Washing hands'], steps: [['🚰', 'Mở vòi nước', 'Turn on the tap'], ['🧼', 'Xoa xà phòng', 'Use soap'], ['👐', 'Kỳ tay thật kỹ', 'Scrub well'], ['💦', 'Rửa sạch', 'Rinse'], ['🧻', 'Lau khô', 'Dry']] },
  { name: ['Làm nước cam', 'Making orange juice'], steps: [['🍊', 'Lấy quả cam', 'Take an orange'], ['🔪', 'Cắt đôi (nhờ người lớn)', 'Cut it (ask a grown-up)'], ['🫗', 'Vắt lấy nước', 'Squeeze it'], ['🥤', 'Rót vào cốc', 'Pour into a cup'], ['😋', 'Uống', 'Drink']] },
  { name: ['Qua đường', 'Crossing the road'], steps: [['🛑', 'Dừng ở mép đường', 'Stop at the kerb'], ['👀', 'Nhìn trái, nhìn phải', 'Look left and right'], ['🚦', 'Chờ đèn xanh', 'Wait for green'], ['🚶', 'Đi sang đường', 'Walk across']] },
  { name: ['Gói quà', 'Wrapping a gift'], steps: [['🧸', 'Bỏ quà vào hộp', 'Put the gift in a box'], ['📦', 'Đóng hộp', 'Close the box'], ['🎁', 'Bọc giấy màu', 'Wrap it'], ['🎀', 'Thắt nơ', 'Tie a bow'], ['💌', 'Gắn thiệp', 'Add a card']] },
  { name: ['Làm bánh', 'Baking a cake'], steps: [['🥚', 'Đập trứng', 'Crack the eggs'], ['🥣', 'Trộn bột', 'Mix the batter'], ['🔥', 'Nướng bánh', 'Bake'], ['🎂', 'Cắm nến', 'Add candles'], ['🥳', 'Thổi nến', 'Blow them out']] },
  { name: ['Cây đậu lớn lên', 'A bean grows'], steps: [['🫘', 'Hạt đậu', 'A bean'], ['🌱', 'Nảy mầm', 'It sprouts'], ['🌿', 'Ra lá', 'Leaves grow'], ['🌼', 'Ra hoa', 'It flowers'], ['🫛', 'Ra quả đậu', 'Bean pods']] },
];

// ───────── order ─────────
function genOrder(def, r) {
  const g = def.gen;
  if (g.what === 'numbers') {
    const n = g.n || 5;
    const nums = new Set();
    const step = g.step || 1;
    while (nums.size < n) nums.add(r.int(Math.ceil((g.min || 1) / step), Math.floor((g.max || 100) / step)) * step);
    const asc = g.dir !== 'down';
    const sorted = [...nums].sort((a, b) => (asc ? a - b : b - a));
    const cards = sorted.map((v, i) => ({ id: i, big: String(v), vi: '', en: '' }));
    const start = g.fix ? swapsFrom(r, cards.map(c => c.id), g.swaps || 1) : null;
    const v = { dir: asc ? 'bé đến lớn' : 'lớn đến bé', dirEn: asc ? 'smallest to biggest' : 'biggest to smallest', first: sorted[0] };
    return {
      kind: 'order', cards, start, numbers: true, expr: `${asc ? '<' : '>'} ${sorted.join(', ')}`,
      say: g.fix ? pair('{Hero} xếp các số từ [dir] nhưng bị nhầm chỗ. Kéo một thẻ đè lên thẻ khác để đổi chỗ, rồi bấm Kiểm tra.',
        '{Hero} tried to put the numbers from [dirEn] but mixed some up. Drag a card onto another to swap them, then press Check.', v)
        : pair('Kéo các thẻ số vào ô, xếp từ [dir].', 'Drag the number cards into the boxes, from [dirEn].', v),
      hints: [pair('So sánh hàng chục trước, rồi mới tới hàng đơn vị.', 'Compare the tens first, then the ones.', v),
        pair('Thẻ đầu tiên là [first].', 'The first card is [first].', v)],
    };
  }
  if (g.what === 'sentence') {
    const [lo, hi] = g.len || (g.pool > 0 ? [2, 8] : [3, 4]);
    const pool = (g.pool === 'num' ? NUM_SENTENCES : g.pool > 0 ? UNIT_SENTENCES[g.pool] : SENTENCES).filter(x => { const n = x[0].split(' ').length; return n >= lo && n <= hi; });
    const [text, emoji, vi] = r.pick(pool);
    const words = text.split(' ');
    const cards = words.map((w, i) => ({ id: i, big: w, vi: '', en: '' }));
    const v = { first: words[0], s: text };
    return {
      kind: 'order', cards, start: null, words: true, sentence: text, title2: [`${emoji} ${vi}`, `${emoji} ${vi}`],
      say: pair('Xếp các thẻ thành một câu tiếng Anh có nghĩa như dòng ở trên.', 'Put the cards in order to make the English sentence that means the line above.', v),
      hints: [pair('Câu tiếng Anh thường bắt đầu bằng người hoặc vật (I, We, The …), rồi tới việc làm.', 'An English sentence usually starts with who or what (I, We, The …), then what they do.', v),
        pair('Từ đầu tiên là "[first]".', 'The first word is "[first]".', v)],
    };
  }
  const rt = r.pick(ROUTINES);
  const cards = rt.steps.map(([emoji, vi, en], i) => ({ id: i, big: emoji, vi, en }));
  const start = g.fix ? swapsFrom(r, cards.map(c => c.id), g.swaps || 1) : null;
  const v = { vi: rt.name[0].toLowerCase(), en: rt.name[1].toLowerCase(), s1: rt.steps[0][1].toLowerCase(), s1en: rt.steps[0][2].toLowerCase() };
  return {
    kind: 'order', cards, start, title2: rt.name,
    say: g.fix ? pair('{Hero} viết các bước [vi] nhưng sai thứ tự (một con bọ!). Kéo thẻ đè lên thẻ khác để đổi chỗ, rồi bấm Kiểm tra.',
      '{Hero} wrote the steps for [en] but in the wrong order (a bug!). Drag a card onto another to swap them, then press Check.', v)
      : pair('Một chương trình là các bước làm theo thứ tự. Kéo thẻ vào ô để xếp các bước [vi].', 'A program is steps done in order. Drag the cards to put the steps for [en] in order.', v),
    hints: [pair('Việc nào phải làm trước thì việc sau mới làm được?', 'Which step must happen before the next one can?', v),
      pair('Bước đầu tiên là: [s1].', 'The first step is: [s1en].', v)],
  };
}
// A wrong starting order made of `k` swaps of the right one (never right by chance).
function swapsFrom(r, ids, k) {
  for (;;) {
    const a = [...ids];
    for (let i = 0; i < k; i++) {
      const x = r.int(0, a.length - 1); let y = r.int(0, a.length - 2); if (y >= x) y++;
      [a[x], a[y]] = [a[y], a[x]];
    }
    if (minSwaps(a) === k) return a;
  }
}
export function minSwaps(order) { // fewest swaps to sort a permutation of 0..n-1
  const seen = new Set(); let s = 0;
  for (let i = 0; i < order.length; i++) {
    if (seen.has(i)) continue;
    let j = i, len = 0;
    while (!seen.has(j)) { seen.add(j); j = order[j]; len++; }
    s += len - 1;
  }
  return s;
}

// ───────── English sentences for the order cards (our own) ─────────
export const SENTENCES = [
  ['I like apples', '🍎', 'Tôi thích táo.'], ['The cat is big', '🐱', 'Con mèo thì to.'], ['I can swim', '🏊', 'Tôi biết bơi.'],
  ['This is my dog', '🐶', 'Đây là con chó của tôi.'], ['We play football', '⚽', 'Chúng tôi chơi bóng đá.'], ['It is sunny today', '☀️', 'Hôm nay trời nắng.'],
  ['I have two pens', '✏️', 'Tôi có hai cây bút.'], ['The bird can fly', '🐦', 'Con chim biết bay.'], ['She has a red bag', '👜', 'Bạn ấy có một cái túi màu đỏ.'],
  ['My mum is a teacher', '👩‍🏫', 'Mẹ tôi là cô giáo.'], ['Look at the fish', '🐟', 'Nhìn con cá kìa.'], ['I am seven years old', '🎂', 'Tôi bảy tuổi.'],
  ['The duck is in the pond', '🦆', 'Con vịt ở trong ao.'], ['Can you see the moon', '🌙', 'Bạn có thấy mặt trăng không?'], ['We go to school by bus', '🚌', 'Chúng tôi đi học bằng xe buýt.'],
  ['There are three frogs', '🐸', 'Có ba con ếch.'], ['I brush my teeth every day', '🪥', 'Tôi đánh răng mỗi ngày.'], ['The kite is in the sky', '🪁', 'Con diều ở trên trời.'],
];


// Sentences on each English unit's sentence pattern (grade-2 book map), our own examples: [sentence, picture, Vietnamese]
export const UNIT_SENTENCES = {
  1: [['The popcorn is yummy', '🍿', 'Bỏng ngô ngon quá.'], ['The pizza is yummy', '🍕', 'Bánh pizza ngon quá.'], ['The pasta is yummy', '🍝', 'Mì Ý ngon quá.'], ['Happy birthday to you', '🎂', 'Chúc mừng sinh nhật bạn.'], ['I have a gift', '🎁', 'Tớ có một món quà.'], ['The cake is big', '🎂', 'Cái bánh kem to quá.']],
  2: [['Is she flying a kite', '🪁', 'Bạn ấy có đang thả diều không?'], ['Yes, she is', '👍', 'Có, bạn ấy đang thả.'], ["No, she isn't", '🙅', 'Không, bạn ấy không thả.'], ['Is he riding a bike', '🚲', 'Bạn ấy có đang đạp xe không?'], ['She is flying a kite', '🪁', 'Bạn ấy đang thả diều.'], ['The kitten is under the tree', '🐱', 'Mèo con ở dưới gốc cây.']],
  3: [["Let's look at the sea", '🌊', 'Cùng ngắm biển nào!'], ["Let's look at the sail", '⛵', 'Cùng ngắm cánh buồm nào!'], ["Let's play on the sand", '🏖️', 'Cùng chơi trên cát nào!'], ['I like the sea', '🐚', 'Tớ thích biển.'], ['I can see a crab', '🦀', 'Tớ nhìn thấy một con cua.'], ['I have a shell', '🐚', 'Tớ có một vỏ sò.']],
  4: [['What can you see', '👀', 'Bạn nhìn thấy gì?'], ['I can see a rainbow', '🌈', 'Tớ nhìn thấy cầu vồng.'], ['I can see a river', '🏞️', 'Tớ nhìn thấy dòng sông.'], ['I can see a road', '🛣️', 'Tớ nhìn thấy con đường.'], ['I can see a hen', '🐔', 'Tớ nhìn thấy một con gà mái.'], ['The sheep is in the field', '🐑', 'Con cừu ở trên cánh đồng.']],
  5: [["What's he doing", '🤔', 'Bạn ấy đang làm gì?'], ["He's doing a quiz", '🧩', 'Bạn ấy đang giải câu đố.'], ["She's drawing a square", '🟥', 'Bạn ấy đang vẽ hình vuông.'], ["He's asking a question", '❓', 'Bạn ấy đang hỏi một câu.'], ['I have a ruler', '📏', 'Tớ có một cây thước.'], ["He's reading a book", '📘', 'Bạn ấy đang đọc sách.']],
  6: [['Is there a fox', '🦊', 'Có con cáo không?'], ['Yes, there is', '👍', 'Có.'], ["No, there isn't", '🙅', 'Không có.'], ['Is there an ox', '🐂', 'Có con bò đực không?'], ['There is a cow', '🐄', 'Có một con bò.'], ['There is a duck', '🦆', 'Có một con vịt.']],
  7: [['Pass me the jam, please', '🫙', 'Đưa cho tớ lọ mứt với.'], ['Pass me the juice, please', '🧃', 'Đưa cho tớ cốc nước ép với.'], ['Pass me the milk, please', '🥛', 'Đưa cho tớ cốc sữa với.'], ['Here you are', '🤲', 'Của bạn đây.'], ['I like honey', '🍯', 'Tớ thích mật ong.'], ['I want an egg', '🥚', 'Tớ muốn một quả trứng.']],
  8: [['Can you draw a van', '🚐', 'Bạn có vẽ được xe tải nhỏ không?'], ['Can you play volleyball', '🏐', 'Bạn có chơi được bóng chuyền không?'], ['Yes, I can', '👍', 'Có, tớ làm được.'], ["No, I can't", '🙅', 'Không, tớ không làm được.'], ['I can ride a bike', '🚴', 'Tớ đạp xe được.'], ['I can play the violin', '🎻', 'Tớ chơi được đàn vi-ô-lông.']],
  9: [['What do you want', '🛒', 'Bạn muốn gì?'], ['I want some yams', '🍠', 'Tớ muốn ít khoai mỡ.'], ['I want some yogurt', '🥣', 'Tớ muốn ít sữa chua.'], ['I want a yoyo', '🪀', 'Tớ muốn một con quay yo-yo.'], ['I want some bananas', '🍌', 'Tớ muốn ít chuối.'], ['I want a carrot', '🥕', 'Tớ muốn một củ cà rốt.']],
  10: [['Do you like the zoo', '🏞️', 'Bạn có thích sở thú không?'], ['Do you like zebras', '🦓', 'Bạn có thích ngựa vằn không?'], ['Yes, I do', '😊', 'Có, tớ thích.'], ["No, I don't", '🙁', 'Không, tớ không thích.'], ['I like the lion', '🦁', 'Tớ thích con sư tử.'], ['The monkey is funny', '🐒', 'Con khỉ thật buồn cười.']],
  11: [["They're driving cars", '🏎️', 'Họ đang lái ô tô.'], ["They're riding bikes", '🚲', 'Họ đang đạp xe.'], ["They're sliding", '🛝', 'Họ đang chơi cầu trượt.'], ["They're skipping", '🪢', 'Họ đang nhảy dây.'], ["They're running", '🏃', 'Họ đang chạy.'], ["They're climbing", '🧗', 'Họ đang leo trèo.']],
  12: [['The cake is on the table', '🍰', 'Cái bánh ở trên bàn.'], ['The grapes are on the table', '🍇', 'Chùm nho ở trên bàn.'], ['The cup is on the plate', '☕', 'Cái cốc ở trên đĩa.'], ['The cookies are on the plate', '🍪', 'Bánh quy ở trên đĩa.'], ['The tea is on the table', '🍵', 'Trà ở trên bàn.'], ['The spoon is on the plate', '🥄', 'Cái thìa ở trên đĩa.']],
  13: [['What number is it', '🔢', 'Đó là số mấy?'], ["It's eleven", '11', 'Đó là số mười một.'], ["It's fourteen", '14', 'Đó là số mười bốn.'], ["It's fifteen", '15', 'Đó là số mười lăm.'], ['I have twelve pens', '12', 'Tớ có mười hai cây bút.'], ['I can count to fifteen', '15', 'Tớ đếm được đến mười lăm.']],
  14: [['How old is your brother', '👦', 'Anh của bạn bao nhiêu tuổi?'], ["He's nineteen", '👦', 'Anh ấy mười chín tuổi.'], ['How old is your sister', '👧', 'Chị của bạn bao nhiêu tuổi?'], ["She's twelve", '👧', 'Chị ấy mười hai tuổi.'], ['This is my father', '👨', 'Đây là bố tớ.'], ['This is my grandmother', '👵', 'Đây là bà tớ.']],
  15: [['Where are the shoes', '👟', 'Đôi giày ở đâu?'], ['Over there', '👉', 'Ở đằng kia.'], ['Where are the shorts', '🩳', 'Cái quần soóc ở đâu?'], ['Where are the socks', '🧦', 'Đôi tất ở đâu?'], ['I like the dress', '👗', 'Tớ thích cái váy.'], ['The hat is red', '👒', 'Cái mũ màu đỏ.']],
  16: [['Is the blanket near the tent', '🛏️', 'Cái chăn có ở gần cái lều không?'], ["No, it isn't", '🙅', 'Không phải.'], ["It's in the tent", '⛺', 'Nó ở trong lều.'], ['Is the teapot near the fire', '🫖', 'Ấm trà có ở gần lửa trại không?'], ['The tent is big', '⛺', 'Cái lều to quá.'], ['I have a torch', '🔦', 'Tớ có một cái đèn pin.']],
  // Grade-3 book (Global Success): unit n = 100 + n, Starter = 100
  100: [['I can count to ten', '🔟', 'Tớ đếm được đến mười.'], ['One, two, three', '🔢', 'Một, hai, ba.'], ['I have five pens', '🖊️', 'Tớ có năm cây bút.'], ['There are seven stars', '⭐', 'Có bảy ngôi sao.']],
  101: [["Hello, I'm Lan", '🙋', 'Xin chào, tớ là Lan.'], ['Hi, Tom', '🤗', 'Chào Tom.'], ['How are you', '🤔', 'Bạn có khỏe không?'], ['Fine, thank you', '👌', 'Tớ khỏe, cảm ơn bạn.'], ['Goodbye, Lan', '👋', 'Tạm biệt Lan.']],
  102: [["What's your name", '📛', 'Bạn tên là gì?'], ["My name's Tom", '📛', 'Tớ tên là Tom.'], ['How old are you', '🎂', 'Bạn bao nhiêu tuổi?'], ["I'm eight years old", '8️⃣', 'Tớ tám tuổi.'], ["I'm nine years old", '9️⃣', 'Tớ chín tuổi.']],
  103: [['This is my friend Lan', '🧑‍🤝‍🧑', 'Đây là bạn tớ, Lan.'], ["That's my teacher", '👩‍🏫', 'Kia là cô giáo của tớ.'], ['Is that your friend', '👉', 'Kia có phải bạn của bạn không?'], ['Yes, it is', '✅', 'Vâng, đúng vậy.'], ["No, it isn't", '❌', 'Không, không phải.']],
  104: [["What's this", '❔', 'Đây là cái gì?'], ["It's a nose", '👃', 'Đó là cái mũi.'], ['Touch your ears', '👂', 'Hãy chạm vào tai của bạn.'], ['Open your mouth', '👄', 'Hãy mở miệng ra.'], ["It's my hand", '✋', 'Đó là bàn tay của tớ.']],
  105: [["What's your hobby", '⭐', 'Sở thích của bạn là gì?'], ["It's swimming", '🏊', 'Đó là bơi lội.'], ['I like painting', '🎨', 'Tớ thích vẽ tranh.'], ['I like singing and dancing', '🎤', 'Tớ thích hát và nhảy múa.']],
  106: [['Is this our library', '📚', 'Đây có phải thư viện của chúng mình không?'], ['Yes, it is', '✅', 'Vâng, đúng vậy.'], ["Let's go to the gym", '🏋️', 'Chúng mình đến phòng thể chất đi.'], ["OK, let's go", '👍', 'Được, đi thôi.'], ["Let's go to the playground", '🛝', 'Chúng mình ra sân chơi đi.']],
  107: [['Stand up, please', '🧍', 'Mời các em đứng lên.'], ['Sit down, please', '💺', 'Mời các em ngồi xuống.'], ['May I come in', '🚪', 'Em vào lớp được không ạ?'], ['Yes, you can', '👍', 'Được, em vào đi.'], ['May I go out', '🚶', 'Em ra ngoài được không ạ?'], ["No, you can't", '🙅', 'Không, em chưa được ra.']],
  108: [['I have a ruler', '📏', 'Tớ có một cái thước kẻ.'], ['Do you have a pencil', '✏️', 'Bạn có bút chì không?'], ['Yes, I do', '👍', 'Có, tớ có.'], ["No, I don't", '🙅', 'Không, tớ không có.'], ['I have a new notebook', '📓', 'Tớ có một quyển vở mới.']],
  109: [['What colour is it', '🎨', 'Nó màu gì?'], ["It's green", '🟢', 'Nó màu xanh lá.'], ['What colour are they', '🖍️', 'Chúng màu gì?'], ["They're blue", '🔵', 'Chúng màu xanh dương.'], ['My bag is red', '🎒', 'Cặp của tớ màu đỏ.']],
  110: [['What do you do at break time', '🔔', 'Giờ ra chơi bạn làm gì?'], ['I play chess', '♟️', 'Tớ chơi cờ vua.'], ['I chat with my friends', '💬', 'Tớ trò chuyện với các bạn.'], ['We play football at break time', '⚽', 'Giờ ra chơi chúng tớ đá bóng.']],
  111: [["Who's this", '🤔', 'Đây là ai?'], ["It's my father", '👨', 'Đó là bố tớ.'], ["Who's that", '👉', 'Kia là ai?'], ["It's my sister", '👧', 'Đó là chị gái tớ.'], ['How old is he', '👦', 'Anh ấy bao nhiêu tuổi?'], ["He's fifteen", '15', 'Anh ấy mười lăm tuổi.']],
  112: [["What's her job", '💼', 'Cô ấy làm nghề gì?'], ["She's a nurse", '👩‍⚕️', 'Cô ấy là y tá.'], ['Is he a farmer', '🧑‍🌾', 'Chú ấy có phải là nông dân không?'], ['Yes, he is', '👍', 'Vâng, đúng vậy.'], ["No, he isn't", '🙅', 'Không, không phải.'], ["He's a driver", '🚕', 'Chú ấy là tài xế.']],
  113: [["Where's the lamp", '💡', 'Cái đèn ở đâu?'], ["It's here", '👇', 'Nó ở đây.'], ["It's there", '👉', 'Nó ở đằng kia.'], ['Where are the chairs', '🪑', 'Những cái ghế ở đâu?'], ["They're in the kitchen", '🥘', 'Chúng ở trong bếp.']],
  114: [["There's a bed in the room", '🛏️', 'Có một cái giường trong phòng.'], ['There are two windows', '🪟', 'Có hai cái cửa sổ.'], ['The door is new', '🚪', 'Cái cửa thì mới.'], ['The chairs are small', '🤏', 'Những cái ghế thì nhỏ.']],
  115: [['Would you like some milk', '🥛', 'Bạn có muốn uống chút sữa không?'], ['Yes, please', '👍', 'Vâng, cho tớ xin.'], ['No, thanks', '🙅', 'Không, cảm ơn.'], ['What would you like to eat', '🍽️', 'Bạn muốn ăn gì?'], ["I'd like some rice, please", '🍚', 'Cho tớ xin ít cơm.']],
  116: [['Do you have any pets', '🐾', 'Bạn có nuôi thú cưng không?'], ['Yes, I do', '👍', 'Có, tớ có.'], ['How many cats do you have', '🐈', 'Bạn có mấy con mèo?'], ['I have two rabbits', '🐰', 'Tớ có hai con thỏ.']],
  117: [['He has a kite', '🪁', 'Bạn ấy có một con diều.'], ['She has a teddy bear', '🧸', 'Bạn ấy có một con gấu bông.'], ['They have three trucks', '🚚', 'Các bạn ấy có ba chiếc xe tải.'], ['I have a toy train', '🚂', 'Tớ có một đoàn tàu đồ chơi.']],
  118: [['What are you doing', '🤔', 'Bạn đang làm gì thế?'], ["I'm reading", '📖', 'Tớ đang đọc sách.'], ["I'm listening to music", '🎧', 'Tớ đang nghe nhạc.'], ["I'm watching TV", '📺', 'Tớ đang xem ti vi.'], ["I'm drawing a picture", '🖍️', 'Tớ đang vẽ một bức tranh.']],
  119: [["What's she doing", '🤔', 'Bạn ấy đang làm gì?'], ["She's skating", '⛸️', 'Bạn ấy đang trượt pa-tanh.'], ["He's flying a kite", '🪁', 'Bạn ấy đang thả diều.'], ["He's cycling in the park", '🚴', 'Bạn ấy đang đạp xe trong công viên.'], ["She's playing badminton", '🏸', 'Bạn ấy đang chơi cầu lông.']],
  120: [['What can you see', '👀', 'Bạn nhìn thấy gì?'], ['I can see a peacock', '🦚', 'Tớ nhìn thấy một con công.'], ["What's the monkey doing", '🐒', 'Con khỉ đang làm gì?'], ["It's swinging", '🐒', 'Nó đang đu cây.'], ["It's climbing", '🧗', 'Nó đang leo trèo.']],
};

// English sentences with numbers, for the order cards (zone 9)
export const NUM_SENTENCES = [
  ['There are twelve apples', '🍎', 'Có mười hai quả táo.'], ['I have twenty stickers', '⭐', 'Tôi có hai mươi hình dán.'], ['There are fifteen birds in the tree', '🐦', 'Có mười lăm con chim trên cây.'],
  ['My sister is eleven', '👧', 'Chị tôi mười một tuổi.'], ['We need thirty cups', '🥤', 'Chúng tôi cần ba mươi cái cốc.'], ['The bus has forty seats', '🚌', 'Xe buýt có bốn mươi chỗ ngồi.'],
  ['I can count to one hundred', '💯', 'Tôi đếm được tới một trăm.'], ['There are fifty eggs in the box', '🥚', 'Có năm mươi quả trứng trong hộp.'],
];

// ───────── Order cards ─────────
function order(def, lv, H) {
  const n = lv.cards.length;
  const fix = !!lv.start;
  const slots = fix ? [...lv.start] : Array(n).fill(null);
  let tray = fix ? [] : H.shuffle(lv.cards.map(c => c.id));
  let wrongChecks = 0, swaps = 0;
  // long steps (a dialogue, a teacher's sentences): one card per line instead of small tiles
  const long = lv.steps && lv.cards.some(c => String(c.big).replace(/<[^>]*>|&\w+;/g, ' ').length > 24) ? ' olong' : '';
  const card = id => {
    const c = lv.cards[id];
    return `<div class="ocard ${lv.numbers ? 'numcard' : ''} ${lv.words ? 'wordcard' : ''} ${lv.steps ? 'stepcard' : ''}" data-drag="${id}" data-drop="c${id}"><b>${c.big}</b>${c.vi ? `<small>${H.tr([c.vi, c.en])}</small>` : ''}</div>`;
  };
  const { game, say, nope } = frame(def, lv, H, `
    ${lv.title2 ? `<h2 class="center">${H.tr(lv.title2)}</h2>` : ''}
    <div class="oslots${long}"></div>
    ${fix ? '' : `<div class="tray${long}" data-drop="tray"></div>`}
    <div class="row center"><button class="btn primary big" data-act="check">✓ ${H.t('check')}</button></div>`);
  const draw = () => {
    $('.oslots', game).innerHTML = slots.map((id, i) => `<div class="oslot" data-drop="s${i}"><span class="onum">${i + 1}</span>${id == null ? '' : card(id)}</div>`).join(`<span class="oarrow">→</span>`);
    const t = $('.tray', game); if (t) t.innerHTML = tray.map(card).join('') || `<span class="muted">${H.t('trayEmpty')}</span>`;
  };
  draw();
  const where = id => { const i = slots.indexOf(id); return i >= 0 ? ['s', i] : ['t', tray.indexOf(id)]; };
  const stop = dragDrop(game, (el, tgt) => {
    const id = +el.dataset.drag;
    let key = tgt.dataset.drop;
    if (key.startsWith('c')) { const other = +key.slice(1); const [k2, i2] = where(other); key = k2 === 's' ? `s${i2}` : 'tray'; }
    const [from, fi] = where(id);
    $$('.wrong', game).forEach(e => e.classList.remove('wrong'));
    if (key === 'tray') { if (from === 's') { slots[fi] = null; tray.push(id); } }
    else {
      const si = +key.slice(1);
      const there = slots[si];
      if (there === id) return;
      if (from === 's') { slots[fi] = there; slots[si] = id; swaps++; }
      else { tray.splice(fi, 1); if (there != null) tray.push(there); slots[si] = id; }
    }
    H.sfx.drop(); draw();
  });
  $('[data-act="check"]', game).onclick = () => {
    if (slots.some(s => s == null)) { say(H.t('fillAll'), 'warn'); H.sfx.oops(); return; }
    const built = slots.map(id => lv.cards[id].big).join(' ');
    const bad = lv.words && [lv.sentence, ...(lv.alts || [])].includes(built) ? slots.map(() => false) : slots.map((id, i) => lv.cards[id].big !== lv.cards[i].big);
    if (bad.some(Boolean)) {
      wrongChecks++;
      $$('.oslot', game).forEach((s, i) => bad[i] && s.classList.add('wrong'));
      nope(null);
      say(H.t('orderWrong', { n: bad.filter(Boolean).length }));
      if (lv.numbers) H.logResult('m', lv.expr, false);
      if (lv.words) H.logResult(lv.vi ? 'v' : 'w', lv.sentence, false);
      return;
    }
    if (lv.numbers) H.logResult('m', lv.expr, true);
    let stars = starsFrom(wrongChecks);
    if (fix && swaps > minSwaps(lv.start) + 1) stars = Math.min(stars, 2);
    if (lv.words) { // read the finished sentence aloud in English
      H.logResult(lv.vi ? 'v' : 'w', lv.sentence, true);
      const mark = lv.mark || '.';
      H.later(() => (lv.vi ? H.speakVi(built + mark, { force: true }) : H.speakEn(lv.sentence + mark, { force: true })), 1500);
      H.win(def, stars, wrongChecks, `<p class="equation">${built}${mark}</p><p>${H.tr(lv.title2)}</p>`, lv.winText ? H.tr(lv.winText) : H.t('orderRight'));
      return;
    }
    const right = lv.winText ? H.tr(lv.winText) : H.t('orderRight');
    H.win(def, stars, wrongChecks, `<p>${right}</p>`, right);
  };
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (lv.cards.some((c, i) => c.id !== i)) return bad(id, 'thẻ sai số thứ tự');
  if (lv.numbers) { const v = lv.cards.map(c => +c.big); if (new Set(v).size !== v.length) return bad(id, 'số trùng'); }
  if (lv.words) { if (lv.cards.map(c => c.big).join(' ') !== lv.sentence) return bad(id, 'câu sai'); }
  if (lv.start && (minSwaps(lv.start) !== lv.gen.swaps || lv.start.every((x, i) => x === i))) return bad(id, 'thứ tự sai ban đầu không đúng số lần đổi');
  return `xếp thẻ: ${lv.cards.map(c => c.big).join(' ')}${lv.start ? `  (bắt đầu ${lv.start.join('')})` : ''}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  trayEmpty: ['Đã xếp hết thẻ', 'All cards placed'],
  fillAll: ['Hãy đặt thẻ vào hết các ô trước nhé.', 'Fill every box first.'],
  orderWrong: ['Còn {n} thẻ chưa đúng chỗ (viền đỏ). Thử đổi chỗ xem!', '{n} card(s) are in the wrong place (red border). Try swapping!'],
  orderRight: ['Đúng thứ tự rồi! Máy tính cũng làm từng bước theo đúng thứ tự như vậy.', 'Right order! A computer also follows steps in order like this.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* order */
.oslots { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: .3rem; }
.oslot { position: relative; width: 6.4rem; min-height: 7rem; border: 3px dashed var(--line); border-radius: var(--radius); display: grid; place-items: center; padding: .2rem; }
.oslot.wrong { border-color: var(--bad); border-style: solid; background: color-mix(in srgb, var(--bad) 12%, transparent); }
.onum { position: absolute; top: -.7rem; left: -.5rem; width: 1.6rem; height: 1.6rem; border-radius: 50%; background: var(--primary); color: var(--primary-ink); display: grid; place-items: center; font-weight: 900; font-size: .85rem; z-index: 1; }
.ocard { width: 5.8rem; min-height: 6.4rem; border: var(--bw) solid var(--line); border-radius: var(--radius); background: var(--card); display: grid; place-items: center; align-content: center; gap: .2rem; padding: .3rem; text-align: center; box-shadow: 0 3px 0 var(--line); }
.ocard b { font-size: 2.4rem; line-height: 1; }
.ocard.numcard b { font-size: 2rem; }
.ocard small { font-size: .72rem; font-weight: 700; line-height: 1.15; }
@media (max-width: 520px) {
  .oslot { width: 4.9rem; min-height: 6rem; }
  .ocard { width: 4.5rem; min-height: 5.4rem; }
  .ocard b { font-size: 1.9rem; }
}
/* English sentence cards */
.olong.oslots { flex-direction: column; align-items: stretch; width: 100%; max-width: 40rem; margin-inline: auto; gap: .55rem; }
.olong .oarrow { display: none; }
.olong .oslot { width: auto; min-height: 3.4rem; padding: .3rem .3rem .3rem 1.2rem; }
.tray.olong { flex-direction: column; align-items: stretch; max-width: 40rem; margin-inline: auto; }
.olong .ocard.stepcard { width: 100%; max-width: none; min-height: 2.8rem; justify-items: start; text-align: start; padding: .45rem .7rem; }
.olong .ocard.stepcard b { font-size: 1rem; }
.ocard.wordcard { width: auto; min-width: 4.2rem; min-height: 3.6rem; padding: .3rem .7rem; }
.ocard.wordcard b { font-size: 1.4rem; }
.game-order:has(.wordcard) .oarrow { display: none; }
`;

export default { kind: 'order', icon: '🗂️', gen: genOrder, screen: order, check, text, css };
