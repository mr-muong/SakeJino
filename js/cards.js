// Collectible cards (THIET-KE-SUU-TAP.md): the sets, who gets which card and when, and how a card is drawn.
// A card is earned once per source ('chest:<day>', 'topic:<topic>', 'exam:<test>', 'game:<kind>' …) and never twice:
//   state.cards    = { '<set>.<card>': { at, src, old? } }   old = given for work done before the book existed
//   state.gameWins = { '<game kind>': [lesson / level ids won with it] }   (bronze 1, silver 5, gold 15)
//   state.chests   = ['YYYY-MM-DD', …]                                     days the daily chest was opened
// The UI (app.js, home.js) listens with onCard() and shows the new card.
import { SETS as BASE } from './cards-data.js';
import { state, save, onWin } from './store.js';
import { lessonById, topicById, allTopics } from './school/index.js';
import { levelById, levelsOfZone, ZONES } from './levels.js';
import { tr } from './i18n.js';
import { CUBE_LEVELS, BELTS } from './talent/cube-levels.js';

// ───── the 🎮 explorer set: one card per kind of game (its kind = the game's `kind`) ─────
// [kind, emoji, vi, en, what the game is (vi), (en)]
const GAME_CARDS = [
  ['code', '🤖', 'Ra lệnh cho robot', 'Robot commands', 'Xếp mũi tên, vòng lặp để dẫn bạn đi đúng đường.', 'Line up arrows and loops to lead the way.'],
  ['order', '🗂️', 'Xếp thứ tự', 'Put in order', 'Xếp các thẻ theo đúng thứ tự.', 'Put the cards in the right order.'],
  ['guess', '🔤', 'Đoán chữ', 'Guess the word', 'Ghép chữ cái thành từ đúng.', 'Put letters together into a word.'],
  ['jigsaw', '🧩', 'Ghép phép tính', 'Sum jigsaw', 'Ghép phép tính với kết quả của nó.', 'Match each sum with its answer.'],
  ['fixsum', '🧮', 'Sửa phép tính', 'Fix the sum', 'Tìm và sửa phép tính sai.', 'Find and fix the wrong sum.'],
  ['sort', '🧺', 'Phân loại', 'Sort it', 'Xếp đồ vật vào đúng nhóm theo luật.', 'Sort things into groups by a rule.'],
  ['rules', '🚦', 'Băng chuyền nếu – thì', 'If-then belt', 'Đặt luật nếu – thì cho băng chuyền.', 'Set if-then rules for the belt.'],
  ['pay', '💵', 'Trả tiền', 'Pay the shop', 'Chọn tờ tiền để trả và nhận tiền thừa.', 'Pick notes to pay and get the change.'],
  ['listen', '🎧', 'Nghe và chọn', 'Listen and pick', 'Nghe rồi chọn đúng hình, đúng từ.', 'Listen, then pick the right one.'],
  ['pattern', '📿', 'Quy luật', 'Patterns', 'Tìm quy luật và điền tiếp.', 'Find the pattern and go on.'],
  ['machine', '⚙️', 'Máy biến số', 'Number machine', 'Đoán xem máy làm gì với các số.', 'Work out what the machine does.'],
  ['group', '📦', 'Chia nhóm đều', 'Equal groups', 'Chia đồ vật thành các nhóm bằng nhau.', 'Share things into equal groups.'],
  ['compound', '🧱', 'Ghép từ', 'Word builder', 'Ghép hai tiếng thành một từ.', 'Join two parts into one word.'],
  ['pyramid', '🔺', 'Kim tự tháp số', 'Number pyramid', 'Mỗi ô là tổng hai ô bên dưới.', 'Each box is the sum of the two below.'],
  ['sudoku', '🔲', 'Sudoku hình', 'Picture sudoku', 'Mỗi hàng, mỗi cột chỉ có một hình.', 'Each row and column has each picture once.'],
  ['balance', '⚖️', 'Cái cân', 'Balance', 'Làm cho hai bên cân bằng.', 'Make both sides weigh the same.'],
  ['crossword', '✏️', 'Ô chữ', 'Crossword', 'Điền từ vào ô chữ.', 'Fill in the crossword.'],
  ['cipher', '🔐', 'Mật mã', 'Secret code', 'Giải mã thông điệp bí mật.', 'Crack the secret message.'],
  ['builder', '🛠️', 'Tự làm màn chơi', 'Level builder', 'Tự thiết kế một màn chơi.', 'Design your own level.'],
  ['place', '💯', 'Trăm, chục, đơn vị', 'Hundreds, tens, ones', 'Tách số thành trăm, chục, đơn vị.', 'Split a number into hundreds, tens and ones.'],
  ['clock', '🕒', 'Đồng hồ', 'Clock', 'Xem giờ và quay kim đồng hồ.', 'Read and set the clock.'],
  ['jugs', '🍶', 'Đong nước', 'Water jugs', 'Đong nước bằng các bình.', 'Measure water with jugs.'],
  ['weigh', '🌾', 'Cân gạo', 'Weigh the rice', 'Cân cho đúng số ki-lô-gam.', 'Weigh just the right kilograms.'],
  ['lab', '🧪', 'Phòng thí nghiệm', 'Lab', 'Pha, đổ, thử theo từng bước.', 'Mix and test step by step.'],
  ['box', '🎒', 'Chiếc hộp số', 'Number box', 'Cất số vào hộp rồi dùng lại.', 'Keep a number in a box and use it.'],
  ['piggy', '🐷', 'Heo đất', 'Piggy bank', 'Bỏ tiền vào heo và đếm tiền.', 'Save coins and count them.'],
  ['secret', '🕵️', 'Số bí mật', 'Secret number', 'Đoán số bí mật bằng gợi ý.', 'Find the secret number from clues.'],
  ['signs', '🚸', 'Biển báo', 'Signs', 'Đọc biển báo để đi đúng.', 'Read the signs to find the way.'],
  ['cashier', '🧾', 'Thu ngân', 'Cashier', 'Tính tiền cho khách.', 'Add up what the customer pays.'],
  ['bars', '📊', 'Biểu đồ cột', 'Bar chart', 'Đọc và vẽ biểu đồ cột.', 'Read and make a bar chart.'],
  ['numword', '🔢', 'Đọc viết số', 'Numbers in words', 'Đọc số thành chữ và ngược lại.', 'Turn numbers into words and back.'],
  ['vspell', '✍️', 'Chính tả', 'Spelling', 'Chọn vần, dấu cho đúng chính tả.', 'Pick the right spelling.'],
  ['vsort', '🧺', 'Xếp loại từ', 'Word kinds', 'Xếp từ vào nhóm: sự vật, hoạt động, đặc điểm.', 'Sort words into kinds.'],
  ['punct', '❓', 'Dấu câu', 'Punctuation', 'Đặt dấu chấm, dấu phẩy, dấu hỏi.', 'Put in full stops, commas and question marks.'],
  ['pairs', '↔️', 'Nối cặp', 'Pairs', 'Nối hai thứ đi với nhau.', 'Match things that go together.'],
  ['vorder', '🧷', 'Xếp từ thành câu', 'Word order', 'Xếp các thẻ từ thành câu tiếng Việt.', 'Put word cards into a Vietnamese sentence.'],
  ['abc', '🔤', 'Bảng chữ cái', 'The alphabet', 'Xếp 29 chữ cái theo đúng thứ tự.', 'Put the 29 letters in order.'],
  ['vread', '📖', 'Đọc hiểu', 'Reading', 'Đọc bài và trả lời câu hỏi.', 'Read and answer the questions.'],
  ['coord', '📍', 'Tọa độ', 'Coordinates', 'Tìm điểm theo hàng và cột.', 'Find a point by its row and column.'],
  ['gridword', '🔠', 'Tìm chữ', 'Word grid', 'Tìm từ ẩn trong bảng chữ.', 'Find words hidden in a grid.'],
  ['fence', '🏡', 'Rào vườn', 'Garden fence', 'Tính chu vi, diện tích mảnh vườn.', 'Work out the fence and the garden.'],
  ['compass', '🧭', 'La bàn', 'Compass', 'Đi theo hướng Đông, Tây, Nam, Bắc.', 'Go north, south, east and west.'],
  ['polyline', '📏', 'Đường gấp khúc', 'Broken lines', 'Đo và vẽ đường gấp khúc.', 'Measure and draw broken lines.'],
  ['measure', '📐', 'Đo độ dài', 'Measuring', 'Đo đồ vật bằng thước.', 'Measure things with a ruler.'],
  ['calendar', '📅', 'Lịch', 'Calendar', 'Xem ngày, tháng, thứ trên lịch.', 'Find days and dates on a calendar.'],
  ['chart', '📊', 'Biểu đồ tranh', 'Picture graph', 'Đếm và so sánh bằng biểu đồ tranh.', 'Count and compare with a picture graph.'],
  ['chance', '🎲', 'Có thể, chắc chắn', 'Chance', 'Chắc chắn, có thể hay không thể?', 'Certain, possible or impossible?'],
  ['shapes', '🔷', 'Hình học', 'Shapes', 'Nhận ra hình và đếm hình.', 'Find and count shapes.'],
  ['wordprob', '📝', 'Bài toán có lời', 'Word problems', 'Đọc đề, chọn phép tính, giải bài toán.', 'Read, pick the sum and solve.'],
  ['lines', '〰️', 'Điểm và đoạn thẳng', 'Points and lines', 'Nối điểm thành đoạn thẳng.', 'Join points with lines.'],
  ['dayhours', '🕰️', 'Giờ trong ngày', 'Hours of the day', 'Sáng, trưa, chiều, tối là mấy giờ?', 'Which hour is morning or night?'],
  ['mtable', '✖️', 'Bảng nhân', 'Times tables', 'Luyện bảng nhân, bảng chia.', 'Practise times tables.'],
  ['speak', '🎤', 'Nói tiếng Anh', 'Speaking', 'Nói to câu tiếng Anh.', 'Say English sentences out loud.'],
  ['read', '📚', 'Đọc to', 'Reading aloud', 'Đọc to từng câu.', 'Read each sentence aloud.'],
  ['write', '🖊️', 'Viết', 'Writing', 'Viết từ và câu cho đúng.', 'Write words and sentences.'],
  ['num100', '💯', 'Bảng trăm', 'Hundred board', 'Tìm số trên bảng trăm, tia số.', 'Find numbers on the hundred board.'],
  ['sum3', '➕', 'Đặt tính rồi tính', 'Column sums', 'Đặt tính theo cột rồi tính.', 'Add and take away in columns.'],
  ['solids', '🎲', 'Khối hình', 'Solids', 'Khối lập phương, khối trụ, khối cầu.', 'Cubes, cylinders and spheres.'],
  ['findx', '🔎', 'Tìm số chưa biết', 'Find the number', 'Tìm số còn thiếu trong phép tính.', 'Find the missing number.'],
  ['part', '🍰', 'Một phần mấy', 'Fractions', 'Chia đều và tô một phần.', 'Share equally and colour a part.'],
  ['math3', '🧮', 'Toán lớp 3', 'Grade 3 maths', 'Nhân, chia, tính nhẩm số lớn.', 'Times, sharing and big numbers.'],
  ['art-num', '🔢', 'Tô màu theo số', 'Colour by number', 'Mỗi số là một màu.', 'Each number is a colour.'],
  ['art-mirror', '🦋', 'Vẽ đối xứng', 'Mirror drawing', 'Vẽ nửa bên phải như soi gương.', 'Draw the other half like a mirror.'],
  ['art-copy', '🖼️', 'Chép tranh', 'Copy the picture', 'Nhìn mẫu, đếm ô rồi tô lại.', 'Look, count squares and draw it.'],
];
const GAME_KINDS = new Set(GAME_CARDS.map(c => c[0]));
const GAME_SET = { id: 'game', src: 'game', icon: '🎮', color: '#0f9d8a', name: ['Nhà thám hiểm trò chơi', 'Game Explorer'],
  cards: GAME_CARDS.map(([kind, e, vi, en, fv, fe]) => [kind, e, 0, vi, en, fv, fe]) };
export const LEVEL_AT = [1, 5, 15];   // wins for bronze, silver, gold

export const SETS = [...BASE, GAME_SET];
const CARDS = new Map();   // '<set>.<card>' -> card
for (const s of SETS) {
  s.list = s.cards.map(([id, emoji, rare, nv, ne, fv, fe]) => ({ key: `${s.id}.${id}`, id, set: s, emoji, rare, name: [nv, ne], fact: [fv, fe] }));
  for (const c of s.list) CARDS.set(c.key, c);
}
export const setById = id => SETS.find(s => s.id === id);
export const cardByKey = key => CARDS.get(key);
export const allCards = () => [...CARDS.values()];
export const owned = () => (state.cards && typeof state.cards === 'object' ? state.cards : (state.cards = {}));
export const has = key => !!owned()[key];
export const ownedIn = s => s.list.filter(c => has(c.key)).length;
export const ownedCount = () => Object.keys(owned()).filter(k => CARDS.has(k)).length;
export const gameLevel = kind => { const n = (state.gameWins?.[kind] || []).length; return n >= LEVEL_AT[2] ? 3 : n >= LEVEL_AT[1] ? 2 : n >= LEVEL_AT[0] ? 1 : 0; };

const listeners = [];
export const onCard = fn => listeners.push(fn);
let silent = false;   // the first sorting of old progress: no note per card
const tell = (c, extra) => !silent && listeners.forEach(f => { try { f(c, extra); } catch { /* a broken listener must not stop the game */ } });

// ───── drawing a card ─────
const WEIGHTS = [75, 22, 3];   // common / rare / precious (daily chest)
const srcTaken = src => Object.values(owned()).some(v => v && v.src === src);
function pickRarity(min) {
  if (min) return min;
  let r = Math.random() * 100;
  for (let k = 0; k < WEIGHTS.length; k++) { if ((r -= WEIGHTS[k]) < 0) return k; }
  return 0;
}
function draw(pool, min) {
  const free = pool.flatMap(s => s.list).filter(c => !has(c.key));
  if (!free.length) return null;
  const want = pickRarity(min);
  // the wanted rarity; if none left, the nearest one above, then below
  for (const r of [want, ...[0, 1, 2].filter(x => x !== want).sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || b - a)]) {
    const c = free.filter(x => x.rare === r);
    if (c.length) return c[Math.floor(Math.random() * c.length)];
  }
  return null;
}
const chestSets = () => SETS.filter(s => s.src === 'chest');

// Give one card for a source (once). `sets`: set ids to draw from; a full set falls back to the chest sets.
// Returns the card, or null (source already paid, or everything collected).
export function award(src, sets, { min = 0, card = null } = {}) {
  if (srcTaken(src)) return null;
  let c = card ? cardByKey(card) : null;
  if (c && has(c.key)) return null;
  if (!c) c = draw(sets.map(setById).filter(Boolean), min) || draw(chestSets(), min);
  if (!c) return null;
  owned()[c.key] = { at: Date.now(), src, ...(silent ? { old: 1 } : {}) };   // old: for work done before the book (gifts, seasons skip it)
  save();
  tell(c, { src });
  return c;
}

// ───── the daily chest ─────
const today = () => new Date().toLocaleDateString('sv');
export const chestDays = () => (Array.isArray(state.chests) ? state.chests : (state.chests = []));
export const chestOpenedToday = () => chestDays().includes(today());
export function openChest() {
  if (chestOpenedToday()) return null;
  const d = today();
  chestDays().push(d);
  state.chests = chestDays().sort().slice(-60);
  if (srcTaken(`chest:${d}`)) { save(); return { again: true }; }   // opened on another device today (synced)
  return award(`chest:${d}`, chestSets().map(s => s.id)) || { full: true };
}

// ───── cards earned by playing ─────
const SUBJ = { toan: 'toan', tv: 'tv', ta: 'ta' };
const won = id => (state.stars[id] || 0) > 0;
// the kinds of game in a lesson / level that was won
function kindsOf(id) {
  if (/^art-/.test(id)) return [`art-${id.split('-')[1]}`];
  const l = lessonById(id);
  if (l) return [...new Set(l.parts.map(g => g.kind))];
  const lv = levelById(id);
  if (lv) { const k = lv.gen?.kind; return [k && GAME_KINDS.has(k) && k !== 'code' ? k : 'code']; }
  return [];
}
function onGameWin(id) {
  const gw = state.gameWins && typeof state.gameWins === 'object' ? state.gameWins : (state.gameWins = {});
  for (const kind of kindsOf(id)) {
    if (!GAME_KINDS.has(kind)) continue;
    const ids = gw[kind] || (gw[kind] = []);
    if (ids.includes(id)) continue;
    const before = gameLevel(kind);
    ids.push(id);
    if (ids.length > LEVEL_AT[2]) ids.splice(0, ids.length - LEVEL_AT[2]);
    save();
    if (!before) award(`game:${kind}`, [], { card: `game.${kind}` });
    else if (gameLevel(kind) > before) tell(cardByKey(`game.${kind}`), { up: gameLevel(kind) });
  }
}
function onSchoolWin(id) {
  const rv = /^(.*)-on$/.exec(id);
  if (rv && topicById(rv[1])) { const tp = topicById(rv[1]); if (SUBJ[tp.subject]) award(`review:${tp.id}`, [SUBJ[tp.subject]]); return; }
  const l = lessonById(id); if (!l) return;
  const tp = topicById(l.topic), set = SUBJ[l.subject];
  if (!tp || !set) return;
  if (tp.lessons.every(x => won(x.id))) award(`topic:${tp.id}`, [set]);
  if (tp.lessons.every(x => (state.stars[x.id] || 0) >= 3)) award(`topic3:${tp.id}`, [set], { min: 1 });
}
function onLevelWin(id) {
  const lv = levelById(id); if (!lv) return;
  const zl = levelsOfZone(lv.zone);
  if (zl.length && zl.every(x => won(x.id))) award(`zone:${lv.zone}`, ['code']);
  if (zl.length && zl.every(x => (state.stars[x.id] || 0) >= 3)) award(`zone3:${lv.zone}`, ['code'], { min: 1 });
}
function onArtWin() {
  const n = Object.keys(state.stars).filter(k => /^art-/.test(k) && won(k)).length;
  for (let k = 3; k <= n; k += 3) award(`art:${k}`, ['art']);
}
// The turning cube: a card for each belt, one for 3 stars in all of it, and for races on the screen (server/seasons.mjs knows these sources)
export function settleCube() {
  for (const b of BELTS) {
    const ls = CUBE_LEVELS.filter(l => l.belt === b.id);
    if (ls.length && ls.every(l => won(l.id))) award(`cube:belt${b.id}`, ['rubik']);
    if (ls.length && ls.every(l => state.stars[l.id] >= 3)) award(`cube:star${b.id}`, ['rubik'], { min: 1 });
  }
}
export function cubeCard(N, secs) {
  award(`cube:time${N}`, ['rubik']);
  if (N === 3 && secs <= 300) award('cube:fast5', ['rubik'], { min: 1 });
  if (N === 3 && secs <= 180) award('cube:fast3', ['rubik'], { min: 2 });
}
onWin((id, stars, before) => {
  if (!(stars > 0)) return;
  if (!before) onGameWin(id);   // only a first win counts for the game cards (replays do not)
  if (/^rb-/.test(id)) settleCube();
  else if (/^art-/.test(id)) onArtWin();
  else if (/^h\d+-/.test(id)) onSchoolWin(id);
  else onLevelWin(id);
});

// A test handed in (or marked later): a medal gives a castle card, a 10 a precious one
export function examCard(id, score) {
  if (!(score >= 5)) return null;
  return award(`exam:${id}`, ['exam'], { min: score >= 10 ? 2 : score >= 9 ? 1 : 0 });
}

// How a missing card is earned (album page)
export const hintOf = s => tr({
  chest: ['Mở rương báu mỗi ngày (thắng 3 bài mới) để có thẻ này.', 'Open the daily chest (win 3 new lessons) to get it.'],
  toan: ['Mỗi chủ đề Toán có 3 thẻ: học xong, mở rương ôn tập, đủ 3 sao mọi bài.', 'Each topic has 3 cards: finish it, open its review chest, 3 stars in every lesson.'],
  tv: ['Mỗi chủ đề Tiếng Việt có 3 thẻ: học xong, mở rương ôn tập, đủ 3 sao mọi bài.', 'Each topic has 3 cards: finish it, open its review chest, 3 stars in every lesson.'],
  ta: ['Mỗi chủ đề Tiếng Anh có 3 thẻ: học xong, mở rương ôn tập, đủ 3 sao mọi bài.', 'Each topic has 3 cards: finish it, open its review chest, 3 stars in every lesson.'],
  exam: ['Được huy chương ở một đề thi trong Lâu đài (10 điểm: thẻ quý).', 'Win a medal in a castle test (10 points: a precious card).'],
  code: ['Qua hết một vùng lập trình.', 'Finish a coding zone.'],
  art: ['Vẽ xong 3 bức tranh trong Năng khiếu Vẽ.', 'Finish 3 pictures in Drawing.'],
  rubik: ['Học xong một cấp Rubik, đủ 3 sao cả cấp, hoặc giải xong một khối trong Đua thời gian.', 'Finish a cube belt, get 3 stars in all of it, or solve a cube against the clock.'],
  game: ['Thắng một bài có trò chơi này.', 'Win a lesson with this game.'],
}[s.src] || ['', '']);

// Where the missing cards of a school-subject set still are: every topic of the child's grade with a card left.
// Each topic gives up to 3: all lessons done, the review chest, 3 stars in every lesson.
export function cardSources(set) {
  if (!SUBJ[set.id]) return [];
  const pre = `h${state.grade ?? 2}-${set.id}-`;
  return allTopics().filter(tp => tp.id.startsWith(pre) && tp.lessons.length).map(tp => {
    const todo = tp.lessons.filter(l => !won(l.id)), low = tp.lessons.filter(l => (state.stars[l.id] || 0) < 3);
    const left = [];
    if (todo.length) left.push({ kind: 'topic', n: todo.length, href: `#/bai/${todo[0].id}` });
    if (tp.review && !won(tp.review.id)) left.push({ kind: 'review', href: `#/on-tap/${tp.id}` });
    if (low.length) left.push({ kind: 'topic3', n: low.length, href: `#/bai/${low[0].id}` });
    return { tp, left };
  }).filter(x => x.left.length);
}
// A finished topic / review whose card never came (two devices drew the same card before a sync): it comes now
export function settleCards(set) {
  if (!SUBJ[set.id] || !state.cardsInit) return;
  for (const tp of allTopics().filter(x => x.subject === set.id && x.lessons.length)) {
    if (tp.lessons.every(x => won(x.id))) award(`topic:${tp.id}`, [set.id]);
    if (tp.review && won(tp.review.id)) award(`review:${tp.id}`, [set.id]);
    if (tp.lessons.every(x => (state.stars[x.id] || 0) >= 3)) award(`topic3:${tp.id}`, [set.id], { min: 1 });
  }
}

// Once per child: the lessons, topics, zones and tests done before the book existed give their cards now.
// Returns how many cards came (0 when already done).
export function backfillCards() {
  if (state.cardsInit || !state.setup) return 0;
  const before = ownedCount();
  silent = true;
  try {
    for (const id of Object.keys(state.stars)) if (won(id)) onGameWin(id);
    for (const tp of allTopics()) {
      const set = SUBJ[tp.subject]; if (!set || !tp.lessons.length) continue;
      if (tp.lessons.every(x => won(x.id))) award(`topic:${tp.id}`, [set]);
      if (tp.lessons.every(x => (state.stars[x.id] || 0) >= 3)) award(`topic3:${tp.id}`, [set], { min: 1 });
      if (tp.review && won(tp.review.id)) award(`review:${tp.id}`, [set]);
    }
    for (const z of ZONES) {
      const zl = levelsOfZone(z.id);
      if (zl.length && zl.every(x => won(x.id))) award(`zone:${z.id}`, ['code']);
      if (zl.length && zl.every(x => (state.stars[x.id] || 0) >= 3)) award(`zone3:${z.id}`, ['code'], { min: 1 });
    }
    onArtWin();
    for (const [id, r] of Object.entries(state.exams || {})) if (r && r.name) examCard(id, r.best || 0);
  } finally { silent = false; }
  state.cardsInit = 1;
  save();
  return ownedCount() - before;
}
