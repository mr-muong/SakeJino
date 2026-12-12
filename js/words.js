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
    ['quiz', 'câu đố', '❓'], ['square', 'hình vuông', '🟥'], ['queen', 'nữ hoàng', '👑'], ['book', 'quyển sách', '📘'],
    ['pen', 'cây bút', '🖊️'], ['ruler', 'cây thước', '📏'], ['chess', 'cờ vua', '♟️'], ['music', 'âm nhạc', '🎵'] ] },
  { n: 6, topic: ['Ở nông trại', 'On the farm'], sound: 'x', words: [
    ['fox', 'con cáo', '🦊'], ['box', 'cái hộp', '📦'], ['ox', 'con bò đực', '🐂'], ['six', 'số sáu', '6️⃣'],
    ['cow', 'con bò', '🐄'], ['pig', 'con lợn', '🐷'], ['goat', 'con dê', '🐐'], ['duck', 'con vịt', '🦆'] ] },
  { n: 7, topic: ['Trong nhà bếp', 'In the kitchen'], sound: 'j', words: [
    ['jam', 'mứt', '🍓'], ['juice', 'nước ép', '🧃'], ['jelly', 'thạch', '🍮'], ['honey', 'mật ong', '🍯'],
    ['milk', 'sữa', '🥛'], ['bread', 'bánh mì', '🍞'], ['water', 'nước', '💧'], ['egg', 'quả trứng', '🥚'] ] },
  { n: 8, topic: ['Ở ngôi làng', 'In the village'], sound: 'v', words: [
    ['van', 'xe tải nhỏ', '🚐'], ['vest', 'áo gi-lê', '🦺'], ['violin', 'đàn vi-ô-lông', '🎻'], ['swim', 'bơi', '🏊'],
    ['jump', 'nhảy', '🤸'], ['ride', 'đạp xe', '🚴'], ['car', 'xe ô tô', '🚗'], ['draw', 'vẽ', '🖍️'] ] },
];

export const allWords = () => UNITS.flatMap(u => u.words.map(([en, vi, emoji]) => ({ en, vi, emoji, unit: u.n })));

// Words for the unit the child studies now (0 = all units). Current unit counts double.
export function wordPool(unit) {
  const all = allWords();
  if (!unit) return all;
  const upto = all.filter(w => w.unit <= unit);
  return [...upto, ...upto.filter(w => w.unit === unit)];
}
