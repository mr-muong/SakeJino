// English words for the spelling games, grouped like the grade-2 English book units
// (one topic + one focus sound per unit). Our own word lists, not copied exercises.
// Only single lower-case words a-z, so every letter can be a tile on the board.

export const UNITS = [
  { n: 1, topic: ['Bữa tiệc sinh nhật', 'Birthday party'], sound: 'p', words: [
    ['pizza', 'bánh pizza', '🍕'], ['pasta', 'mì Ý', '🍝'], ['popcorn', 'bỏng ngô', '🍿'], ['cake', 'bánh kem', '🎂'],
    ['gift', 'món quà', '🎁'], ['card', 'tấm thiệp', '💌'], ['party', 'bữa tiệc', '🎉'], ['candle', 'cây nến', '🕯️'] ] },
  { n: 2, topic: ['Sân sau nhà', 'In the backyard'], sound: 'k', words: [
    ['kite', 'con diều', '🪁'], ['kitten', 'mèo con', '🐱'], ['bike', 'xe đạp', '🚲'], ['ball', 'quả bóng', '⚽'],
    ['tree', 'cái cây', '🌳'], ['bird', 'con chim', '🐦'], ['dog', 'con chó', '🐶'], ['flower', 'bông hoa', '🌸'] ] },
  { n: 3, topic: ['Ở bãi biển', 'At the seaside'], sound: 's', words: [
    ['sea', 'biển', '🌊'], ['sand', 'cát', '🏖️'], ['sail', 'cánh buồm', '⛵'], ['shell', 'vỏ sò', '🐚'],
    ['crab', 'con cua', '🦀'], ['fish', 'con cá', '🐟'], ['sun', 'mặt trời', '☀️'], ['boat', 'con thuyền', '🚤'] ] },
  { n: 4, topic: ['Ở miền quê', 'In the countryside'], sound: 'r', words: [
    ['river', 'con sông', '🏞️'], ['rainbow', 'cầu vồng', '🌈'], ['road', 'con đường', '🛣️'], ['rain', 'cơn mưa', '🌧️'],
    ['hen', 'gà mái', '🐔'], ['sheep', 'con cừu', '🐑'], ['buffalo', 'con trâu', '🐃'], ['field', 'cánh đồng', '🌾'] ] },
  { n: 5, topic: ['Trong lớp học', 'In the classroom'], sound: 'qu', words: [
    ['quiz', 'câu đố', '📝'], ['question', 'câu hỏi', '❓'], ['square', 'hình vuông', '🟥'], ['queen', 'nữ hoàng', '👑'], ['book', 'quyển sách', '📘'],
    ['pen', 'cây bút', '🖊️'], ['ruler', 'cây thước', '📏'], ['chess', 'cờ vua', '♟️'], ['music', 'âm nhạc', '🎵'] ] },
  { n: 6, topic: ['Ở nông trại', 'On the farm'], sound: 'x', words: [
    ['fox', 'con cáo', '🦊'], ['box', 'cái hộp', '📦'], ['ox', 'con bò đực', '🐂'], ['six', 'số sáu', '6️⃣'],
    ['cow', 'con bò', '🐄'], ['pig', 'con lợn', '🐷'], ['goat', 'con dê', '🐐'], ['duck', 'con vịt', '🦆'] ] },
  { n: 7, topic: ['Trong nhà bếp', 'In the kitchen'], sound: 'j', words: [
    ['jam', 'mứt', '🫙'], ['juice', 'nước ép', '🧃'], ['jelly', 'thạch', '🍮'], ['honey', 'mật ong', '🍯'],
    ['milk', 'sữa', '🥛'], ['bread', 'bánh mì', '🍞'], ['water', 'nước', '💧'], ['egg', 'quả trứng', '🥚'] ] },
  { n: 8, topic: ['Ở ngôi làng', 'In the village'], sound: 'v', words: [
    ['van', 'xe tải nhỏ', '🚐'], ['village', 'ngôi làng', '🏘️'], ['volleyball', 'bóng chuyền', '🏐'], ['vest', 'áo gi-lê', '🦺'], ['violin', 'đàn vi-ô-lông', '🎻'], ['swim', 'bơi', '🏊'],
    ['jump', 'nhảy', '🤸'], ['ride', 'đạp xe', '🚴'], ['car', 'xe ô tô', '🚗'], ['draw', 'vẽ', '🖍️'] ] },
  { n: 9, topic: ['Ở cửa hàng thực phẩm', 'In the grocery store'], sound: 'y', words: [
    ['yogurt', 'sữa chua', '🥣'], ['yam', 'khoai mỡ', '🍠'], ['yoyo', 'con quay yo-yo', '🪀'], ['apple', 'quả táo', '🍎'],
    ['banana', 'quả chuối', '🍌'], ['rice', 'gạo', '🍚'], ['carrot', 'cà rốt', '🥕'], ['bag', 'cái túi', '🛍️'] ] },
  { n: 10, topic: ['Ở sở thú', 'At the zoo'], sound: 'z', words: [
    ['zoo', 'sở thú', '🏞️'], ['zebra', 'ngựa vằn', '🦓'], ['zebu', 'bò u', '🐮'], ['lion', 'sư tử', '🦁'],
    ['monkey', 'con khỉ', '🐒'], ['tiger', 'con hổ', '🐯'], ['bear', 'con gấu', '🐻'], ['elephant', 'con voi', '🐘'] ] },
  { n: 11, topic: ['Ở sân chơi', 'In the playground'], sound: 'i', words: [
    ['sliding', 'trượt cầu trượt', '🛝'], ['riding', 'đạp xe', '🚲'], ['driving', 'lái xe', '🏎️'], ['skipping', 'nhảy dây', '🪢'],
    ['running', 'chạy', '🏃'], ['climbing', 'leo trèo', '🧗'], ['kicking', 'đá bóng', '🥅'], ['singing', 'hát', '🎤'] ] },
  { n: 12, topic: ['Ở quán cà phê', 'At the café'], sound: 'a', words: [
    ['grapes', 'quả nho', '🍇'], ['cake', 'bánh ngọt', '🍰'], ['table', 'cái bàn', '🍽️'], ['plate', 'cái đĩa', '🍽️'],
    ['cup', 'cái cốc', '☕'], ['tea', 'trà', '🍵'], ['cookie', 'bánh quy', '🍪'], ['spoon', 'cái thìa', '🥄'] ] },
  { n: 13, topic: ['Trong giờ học toán', 'In the maths class'], sound: 'n', words: [
    ['eleven', 'mười một', '11'], ['twelve', 'mười hai', '12'], ['thirteen', 'mười ba', '13'], ['fourteen', 'mười bốn', '14'],
    ['fifteen', 'mười lăm', '15'], ['nine', 'chín', '9'], ['ten', 'mười', '10'], ['number', 'con số', '🔢'] ] },
  { n: 14, topic: ['Ở nhà', 'At home'], sound: 'er', words: [
    ['brother', 'anh / em trai', '👦'], ['sister', 'chị / em gái', '👧'], ['grandmother', 'bà', '👵'], ['mother', 'mẹ', '👩'],
    ['father', 'bố', '👨'], ['grandfather', 'ông', '👴'], ['baby', 'em bé', '👶'], ['family', 'gia đình', '👪'] ] },
  { n: 15, topic: ['Ở cửa hàng quần áo', 'In the clothes shop'], sound: 'sh', words: [
    ['shirt', 'áo sơ mi', '👔'], ['shoes', 'đôi giày', '👟'], ['shorts', 'quần soóc', '🩳'], ['dress', 'váy liền', '👗'],
    ['hat', 'cái mũ', '👒'], ['socks', 'đôi tất', '🧦'], ['jacket', 'áo khoác', '🧥'], ['scarf', 'khăn quàng', '🧣'] ] },
  { n: 16, topic: ['Ở khu cắm trại', 'At the campsite'], sound: 't', words: [
    ['tent', 'cái lều', '⛺'], ['teapot', 'ấm trà', '🫖'], ['blanket', 'cái chăn', '🛏️'], ['torch', 'đèn pin', '🔦'],
    ['fire', 'lửa trại', '🔥'], ['map', 'bản đồ', '🗺️'], ['star', 'ngôi sao', '⭐'], ['backpack', 'ba lô', '🎒'] ] },
];

// Grade-3 English book (Global Success): unit n of the book has id 100 + n (Starter = 100), so it never mixes
// with the grade-2 units above. Same shape as UNITS; topics, word lists and focus sounds follow the book map.
export const UNITS3 = [
  { n: 100, topic: ['Bắt đầu: số đếm', 'Starter: numbers'], sound: '', words: [
    ['one', 'số một', '1️⃣'], ['two', 'số hai', '2️⃣'], ['three', 'số ba', '3️⃣'], ['four', 'số bốn', '4️⃣'], ['five', 'số năm', '5️⃣'],
    ['six', 'số sáu', '6️⃣'], ['seven', 'số bảy', '7️⃣'], ['eight', 'số tám', '8️⃣'], ['nine', 'số chín', '9️⃣'], ['ten', 'số mười', '🔟'] ] },
  { n: 101, topic: ['Xin chào', 'Hello'], sound: 'h, b', words: [
    ['hello', 'xin chào', '🙋'], ['hi', 'chào', '🤗'], ['bye', 'tạm biệt', '👋'], ['fine', 'khỏe', '👌'], ['thanks', 'cảm ơn', '🙏'],
    ['you', 'bạn', '🫵'], ['how', 'thế nào', '🤔'], ['bee', 'con ong', '🐝'], ['hat', 'cái mũ', '👒'] ] },
  { n: 102, topic: ['Tên của chúng mình', 'Our names'], sound: 'm, n', words: [
    ['name', 'tên', '📛'], ['what', 'cái gì', '❔'], ['old', 'tuổi, già', '🎂'], ['years', 'năm (tuổi)', '📅'],
    ['boy', 'bạn trai', '👦'], ['girl', 'bạn gái', '👧'], ['eight', 'số tám', '8️⃣'], ['nine', 'số chín', '9️⃣'] ] },
  { n: 103, topic: ['Bạn bè của chúng mình', 'Our friends'], sound: 'th', words: [
    ['friend', 'người bạn', '🧑‍🤝‍🧑'], ['teacher', 'giáo viên', '👩‍🏫'], ['this', 'đây, cái này', '👇'], ['that', 'kia, cái kia', '👉'],
    ['yes', 'vâng, có', '✅'], ['no', 'không', '❌'], ['thumb', 'ngón tay cái', '👍'], ['three', 'số ba', '3️⃣'] ] },
  { n: 104, topic: ['Cơ thể của chúng mình', 'Our bodies'], sound: 'h, ear', words: [
    ['ear', 'cái tai', '👂'], ['eye', 'con mắt', '👁️'], ['face', 'khuôn mặt', '😊'], ['hair', 'mái tóc', '💇'], ['hand', 'bàn tay', '✋'],
    ['mouth', 'cái miệng', '👄'], ['nose', 'cái mũi', '👃'], ['open', 'mở ra', '👐'], ['touch', 'chạm vào', '👆'] ] },
  { n: 105, topic: ['Sở thích của tớ', 'My hobbies'], sound: 'p, r', words: [
    ['cooking', 'nấu ăn', '🍳'], ['dancing', 'nhảy múa', '💃'], ['drawing', 'vẽ', '🖍️'], ['painting', 'tô màu, vẽ tranh', '🎨'],
    ['running', 'chạy', '🏃'], ['singing', 'hát', '🎤'], ['swimming', 'bơi', '🏊'], ['walking', 'đi bộ', '🚶'] ] },
  { n: 106, topic: ['Trường của chúng mình', 'Our school'], sound: 'pl, cl', words: [
    ['school', 'trường học', '🏫'], ['classroom', 'phòng học', '🧑‍🏫'], ['playground', 'sân chơi', '🛝'], ['library', 'thư viện', '📚'],
    ['gym', 'phòng thể chất', '🏋️'], ['computer', 'máy tính', '💻'], ['music', 'âm nhạc', '🎵'], ['art', 'mĩ thuật', '🖌️'], ['clock', 'đồng hồ', '🕐'] ] },
  { n: 107, topic: ['Lệnh trong lớp học', 'Classroom instructions'], sound: 'sp, st', words: [
    ['stand', 'đứng', '🧍'], ['sit', 'ngồi', '💺'], ['speak', 'nói', '🗣️'], ['close', 'đóng lại', '📕'],
    ['quiet', 'im lặng', '🤫'], ['stop', 'dừng lại', '🛑'], ['star', 'ngôi sao', '⭐'], ['spider', 'con nhện', '🕷️'] ] },
  { n: 108, topic: ['Đồ dùng học tập', 'My school things'], sound: 'oo, e', words: [
    ['book', 'quyển sách', '📘'], ['notebook', 'quyển vở', '📓'], ['pen', 'cây bút', '🖊️'], ['pencil', 'bút chì', '✏️'],
    ['ruler', 'cây thước', '📏'], ['bag', 'cặp sách', '🎒'], ['scissors', 'cái kéo', '✂️'], ['foot', 'bàn chân', '🦶'] ] },
  { n: 109, topic: ['Màu sắc', 'Colours'], sound: 'bl, br', words: [
    ['black', 'màu đen', '⚫'], ['blue', 'màu xanh dương', '🔵'], ['brown', 'màu nâu', '🟤'], ['green', 'màu xanh lá', '🟢'], ['orange', 'màu cam', '🟠'],
    ['red', 'màu đỏ', '🔴'], ['white', 'màu trắng', '⚪'], ['yellow', 'màu vàng', '🟡'], ['purple', 'màu tím', '🟣'] ] },
  { n: 110, topic: ['Giờ ra chơi', 'Break time activities'], sound: 'f, v', words: [
    ['chat', 'trò chuyện', '💬'], ['badminton', 'cầu lông', '🏸'], ['basketball', 'bóng rổ', '🏀'], ['chess', 'cờ vua', '♟️'],
    ['football', 'bóng đá', '⚽'], ['volleyball', 'bóng chuyền', '🏐'], ['tennis', 'quần vợt', '🎾'], ['puzzle', 'trò ghép hình', '🧩'] ] },
  { n: 111, topic: ['Gia đình của tớ', 'My family'], sound: 'o, ure', words: [
    ['father', 'bố', '👨'], ['mother', 'mẹ', '👩'], ['brother', 'anh / em trai', '👦'], ['sister', 'chị / em gái', '👧'],
    ['family', 'gia đình', '👪'], ['eleven', 'mười một', '11'], ['fifteen', 'mười lăm', '15'], ['twenty', 'hai mươi', '20'] ] },
  { n: 112, topic: ['Nghề nghiệp', 'Jobs'], sound: 'er, or', words: [
    ['cook', 'đầu bếp', '🧑‍🍳'], ['doctor', 'bác sĩ', '🩺'], ['driver', 'tài xế', '🚕'], ['farmer', 'nông dân', '🧑‍🌾'], ['nurse', 'y tá', '👩‍⚕️'],
    ['singer', 'ca sĩ', '🧑‍🎤'], ['teacher', 'giáo viên', '👩‍🏫'], ['worker', 'công nhân', '👷'], ['job', 'nghề nghiệp', '💼'] ] },
  { n: 113, topic: ['Ngôi nhà của tớ', 'My house'], sound: 'ou, ow', words: [
    ['house', 'ngôi nhà', '🏠'], ['bathroom', 'phòng tắm', '🛁'], ['bedroom', 'phòng ngủ', '🛌'], ['kitchen', 'nhà bếp', '🥘'],
    ['chair', 'cái ghế', '🪑'], ['lamp', 'cái đèn', '💡'], ['sofa', 'ghế sofa', '🛋️'], ['mouse', 'con chuột', '🐭'], ['cow', 'con bò', '🐄'] ] },
  { n: 114, topic: ['Phòng ngủ của tớ', 'My bedroom'], sound: 'oo, oor', words: [
    ['bed', 'cái giường', '🛏️'], ['door', 'cái cửa', '🚪'], ['window', 'cửa sổ', '🪟'], ['mirror', 'cái gương', '🪞'],
    ['picture', 'bức tranh', '🖼️'], ['new', 'mới', '🆕'], ['small', 'nhỏ', '🤏'], ['moon', 'mặt trăng', '🌙'] ] },
  { n: 115, topic: ['Bên bàn ăn', 'At the dining table'], sound: 'ea', words: [
    ['bean', 'hạt đậu', '🫘'], ['bread', 'bánh mì', '🍞'], ['chicken', 'thịt gà', '🍗'], ['egg', 'quả trứng', '🥚'], ['fish', 'con cá', '🐟'],
    ['juice', 'nước ép', '🧃'], ['meat', 'thịt', '🥩'], ['milk', 'sữa', '🥛'], ['rice', 'cơm, gạo', '🍚'], ['water', 'nước', '💧'] ] },
  { n: 116, topic: ['Thú cưng của tớ', 'My pets'], sound: 'o', words: [
    ['bird', 'con chim', '🐦'], ['cat', 'con mèo', '🐈'], ['dog', 'con chó', '🐶'], ['goldfish', 'cá vàng', '🐠'],
    ['parrot', 'con vẹt', '🦜'], ['rabbit', 'con thỏ', '🐰'], ['hamster', 'chuột hamster', '🐹'], ['pet', 'thú cưng', '🐾'] ] },
  { n: 117, topic: ['Đồ chơi của chúng mình', 'Our toys'], sound: 'i, oy', words: [
    ['bus', 'xe buýt', '🚌'], ['car', 'xe ô tô', '🚗'], ['kite', 'con diều', '🪁'], ['plane', 'máy bay', '✈️'], ['ship', 'con tàu thủy', '🚢'],
    ['teddy', 'gấu bông', '🧸'], ['toy', 'đồ chơi', '🪀'], ['train', 'tàu hỏa', '🚂'], ['truck', 'xe tải', '🚚'] ] },
  { n: 118, topic: ['Vui chơi và làm việc', 'Playing and doing'], sound: 'n, ng', words: [
    ['listen', 'nghe', '🎧'], ['reading', 'đọc', '📖'], ['writing', 'viết', '✍️'], ['watching', 'xem', '📺'],
    ['singing', 'hát', '🎤'], ['dancing', 'nhảy múa', '💃'], ['drawing', 'vẽ', '🖍️'], ['music', 'âm nhạc', '🎵'] ] },
  { n: 119, topic: ['Hoạt động ngoài trời', 'Outdoor activities'], sound: 'pl, fl', words: [
    ['cycling', 'đạp xe', '🚴'], ['flying', 'thả (diều), bay', '🪁'], ['skating', 'trượt pa-tanh', '⛸️'], ['skipping', 'nhảy dây', '🪢'],
    ['walking', 'đi bộ', '🚶'], ['running', 'chạy', '🏃'], ['painting', 'vẽ tranh', '🎨'], ['park', 'công viên', '⛲'], ['flower', 'bông hoa', '🌸'] ] },
  { n: 120, topic: ['Ở sở thú', 'At the zoo'], sound: 'a', words: [
    ['elephant', 'con voi', '🐘'], ['horse', 'con ngựa', '🐴'], ['monkey', 'con khỉ', '🐒'], ['peacock', 'con công', '🦚'], ['tiger', 'con hổ', '🐯'],
    ['lion', 'sư tử', '🦁'], ['parrot', 'con vẹt', '🦜'], ['climbing', 'leo trèo', '🧗'], ['counting', 'đếm', '🔢'] ] },
];

const G3 = 100; // unit ids from 100 up are grade 3
// Words with no picture of their own (no emoji shows the thing; the one they carry is only a hint next to the written
// word): never a picture to pick from, where the kid only hears the word.
export const NO_PIC = new Set(['table', 'blanket', 'classroom', 'zoo']);
export const hasPic = w => !NO_PIC.has(w.en);
export const allWords = () => [...UNITS, ...UNITS3].flatMap(u => u.words.map(([en, vi, emoji]) => ({ en, vi, emoji, unit: u.n })));

// Words for the unit the child studies now (0 = all grade-2 units). Current unit counts double.
// A negative unit (-7) = only that unit's words (a school lesson on one unit). A word in two units is kept once.
// Grade 3: -103 = only book-3 unit 3; 105 = book-3 Starter and units 1..5 (never grade-2 units).
export function wordPool(unit) {
  const once = list => [...new Map(list.map(w => [w.en, w])).values()];
  const all = allWords();
  if (unit < 0) return all.filter(w => w.unit === -unit);
  if (!unit) return once(all.filter(w => w.unit < G3));
  const g3 = unit >= G3;
  const upto = once(all.filter(w => w.unit <= unit && (w.unit >= G3) === g3));
  return [...upto, ...upto.filter(w => w.unit === unit)];
}
