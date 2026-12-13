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
    ['quiz', 'câu đố', '🧩'], ['question', 'câu hỏi', '❓'], ['square', 'hình vuông', '🟥'], ['queen', 'nữ hoàng', '👑'], ['book', 'quyển sách', '📘'],
    ['pen', 'cây bút', '🖊️'], ['ruler', 'cây thước', '📏'], ['chess', 'cờ vua', '♟️'], ['music', 'âm nhạc', '🎵'] ] },
  { n: 6, topic: ['Ở nông trại', 'On the farm'], sound: 'x', words: [
    ['fox', 'con cáo', '🦊'], ['box', 'cái hộp', '📦'], ['ox', 'con bò đực', '🐂'], ['six', 'số sáu', '6️⃣'],
    ['cow', 'con bò', '🐄'], ['pig', 'con lợn', '🐷'], ['goat', 'con dê', '🐐'], ['duck', 'con vịt', '🦆'] ] },
  { n: 7, topic: ['Trong nhà bếp', 'In the kitchen'], sound: 'j', words: [
    ['jam', 'mứt', '🍓'], ['juice', 'nước ép', '🧃'], ['jelly', 'thạch', '🍮'], ['honey', 'mật ong', '🍯'],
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
    ['grapes', 'quả nho', '🍇'], ['cake', 'bánh ngọt', '🍰'], ['table', 'cái bàn', '🪑'], ['plate', 'cái đĩa', '🍽️'],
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

export const allWords = () => UNITS.flatMap(u => u.words.map(([en, vi, emoji]) => ({ en, vi, emoji, unit: u.n })));

// Words for the unit the child studies now (0 = all units). Current unit counts double.
// A negative unit (-7) = only that unit's words (a school lesson on one unit). A word in two units is kept once.
export function wordPool(unit) {
  const once = list => [...new Map(list.map(w => [w.en, w])).values()];
  const all = allWords();
  if (unit < 0) return all.filter(w => w.unit === -unit);
  if (!unit) return once(all);
  const upto = once(all.filter(w => w.unit <= unit));
  return [...upto, ...upto.filter(w => w.unit === unit)];
}
