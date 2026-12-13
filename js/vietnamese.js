// Vietnamese language mini-games (grade 2-3 topics): spelling, word kinds, sentence patterns,
// punctuation, same / opposite meaning, reading, and word order. Our own word lists and passages.
// Pure functions: same seed -> same puzzle. Checked by tools/kiem-tra-man.mjs.
//
//   vspell : fill a missing syllable; two or three spellings to choose from.
//            sets: ngngh, ggh, ck (rule: ngh / gh / k before i, e, ê), chtr, sx, rdgi, hoinga (tone hỏi / ngã)
//   vsort  : drag words (sets: 'kind2' | 'kind3') or sentences ('pattern') into baskets.
//   punct  : put . ? ! (or a comma) where the sentence needs it.
//   pairs  : match words with the same ('same') or opposite ('opp') meaning.
//   vread  : read a short passage, answer three questions.
//   vorder : put word cards in order to make a Vietnamese sentence (shown with the 'order' screen).

const sub = (s, v) => s.replace(/\[(\w+)\]/g, (m, k) => (k in v ? v[k] : m));
const pair = (vi, en, v = {}) => [sub(vi, v), sub(en, v)];

// ───────── Spelling ─────────
// [phrase with ~ for the missing syllable, answer, picture]
export const SPELL = {
  ngngh: [['con ~', 'nghé', '🐃'], ['~ hè', 'nghỉ', '🏖️'], ['lắng ~', 'nghe', '👂'], ['suy ~', 'nghĩ', '🤔'], ['~ thuật', 'nghệ', '🎨'],
    ['buồn ~', 'ngủ', '😴'], ['con ~', 'ngựa', '🐴'], ['bắp ~', 'ngô', '🌽'], ['con ~', 'ngỗng', '🪿'], ['bé ~', 'ngoan', '😊'], ['~ xuống', 'ngồi', '🪑']],
  ggh: [['cái ~', 'ghế', '🪑'], ['~ chép', 'ghi', '📝'], ['~ thăm', 'ghé', '🏠'], ['~ hình', 'ghép', '🧩'], ['con ~', 'ghẹ', '🦀'],
    ['con ~', 'gà', '🐔'], ['con ~', 'gấu', '🐻'], ['tủ ~', 'gỗ', '🪵'], ['~ quà', 'gói', '🎁'], ['~ cửa', 'gõ', '🚪'], ['nhà ~', 'ga', '🚉']],
  ck: [['cái ~', 'kéo', '✂️'], ['con ~', 'kiến', '🐜'], ['viên ~', 'kẹo', '🍬'], ['~ chuyện', 'kể', '📖'], ['cây ~', 'kim', '🪡'], ['thước ~', 'kẻ', '📏'], ['~ lạ', 'kì', '✨'],
    ['con ~', 'cá', '🐟'], ['con ~', 'cò', '🦩'], ['~ xanh', 'cây', '🌳'], ['lá ~', 'cờ', '🚩'], ['con ~', 'cua', '🦀'], ['~ hát', 'ca', '🎤']],
  chtr: [['cây ~', 'tre', '🎋'], ['quả ~', 'trứng', '🥚'], ['~ học', 'trường', '🏫'], ['bức ~', 'tranh', '🖼️'], ['con ~', 'trâu', '🐃'], ['~ cây', 'trồng', '🌱'], ['mặt ~', 'trăng', '🌙'],
    ['quả ~', 'chanh', '🍋'], ['con ~', 'chó', '🐶'], ['cái ~', 'chổi', '🧹'], ['đôi ~', 'chân', '🦶'], ['~ thuyền', 'chèo', '🚣'], ['quả ~', 'chuối', '🍌'], ['~ bóng', 'chơi', '⚽']],
  sx: [['quả ~', 'xoài', '🥭'], ['màu ~', 'xanh', '🟢'], ['cái ~', 'xẻng', '🪏'], ['~ đạp', 'xe', '🚲'], ['~ áo', 'xếp', '👕'], ['bánh ~', 'xèo', '🥞'],
    ['ngôi ~', 'sao', '⭐'], ['dòng ~', 'sông', '🏞️'], ['quyển ~', 'sách', '📕'], ['hoa ~', 'sen', '🪷'], ['cốc ~', 'sữa', '🥛'], ['con ~', 'sói', '🐺'], ['buổi ~', 'sáng', '🌅']],
  rdgi: [['con ~', 'rùa', '🐢'], ['con ~', 'rắn', '🐍'], ['~ rau', 'rửa', '🥬'], ['cá ~', 'rô', '🐟'],
    ['cây ~', 'dừa', '🥥'], ['con ~', 'dê', '🐐'], ['đôi ~', 'dép', '🩴'], ['quả ~', 'dưa', '🍉'],
    ['cái ~', 'giường', '🛏️'], ['cơn ~', 'gió', '🌬️'], ['cô ~', 'giáo', '👩‍🏫'], ['đôi ~', 'giày', '👟'], ['tờ ~', 'giấy', '📄'], ['~ mưa', 'giọt', '💧']],
  hoinga: [['~ tranh', 'vẽ', '🎨'], ['cái ~', 'mũ', '🧢'], ['~ cửa', 'gõ', '🚪'], ['mạnh ~', 'mẽ', '💪'], ['cốc ~', 'sữa', '🥛'], ['~ ràng', 'rõ', '👀'], ['con ~', 'muỗi', '🦟'], ['suy ~', 'nghĩ', '🤔'],
    ['~ ngơi', 'nghỉ', '🛌'], ['~ chuyện', 'kể', '📖'], ['màu ~', 'đỏ', '🔴'], ['con ~', 'thỏ', '🐰'], ['bãi ~', 'cỏ', '🌿'], ['dũng ~', 'cảm', '🦸'], ['quả ~', 'vải', '🍒'], ['~ xe', 'sửa', '🔧'], ['~ bé', 'nhỏ', '🐣']],
};
export const SPELL_SETS = {
  ngngh: { name: ['ng hay ngh', 'ng or ngh'], rule: ['Viết ngh trước i, e, ê. Còn lại viết ng.', 'Write ngh before i, e, ê. Otherwise write ng.'] },
  ggh: { name: ['g hay gh', 'g or gh'], rule: ['Viết gh trước i, e, ê. Còn lại viết g.', 'Write gh before i, e, ê. Otherwise write g.'] },
  ck: { name: ['c hay k', 'c or k'], rule: ['Viết k trước i, e, ê. Còn lại viết c.', 'Write k before i, e, ê. Otherwise write c.'] },
  chtr: { name: ['ch hay tr', 'ch or tr'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen.', 'No rule here: read the whole phrase and remember how the word looks.'] },
  sx: { name: ['s hay x', 's or x'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen.', 'No rule here: read the whole phrase and remember how the word looks.'] },
  rdgi: { name: ['r, d hay gi', 'r, d or gi'], rule: ['Đọc cả cụm từ và nghĩ xem từ đó em đã gặp trong sách viết thế nào.', 'Read the whole phrase and think how the word looks in your books.'] },
  hoinga: { name: ['dấu hỏi hay dấu ngã', 'hỏi or ngã tone'], rule: ['Dấu hỏi giống cái móc câu ( ̉ ), dấu ngã giống làn sóng ( ̃ ). Nghe kỹ giọng đọc: dấu ngã đọc lên cao và ngắt.', 'The hỏi mark is a hook ( ̉ ), the ngã mark is a wave ( ̃ ). Listen: ngã rises with a break.'] },
};
const INITIALS = { ngngh: ['ngh', 'ng'], ggh: ['gh', 'g'], ck: ['k', 'c'], chtr: ['ch', 'tr'], sx: ['s', 'x'], rdgi: ['gi', 'r', 'd'] };
// Swap the tone mark hỏi (U+0309) <-> ngã (U+0303).
export function swapTone(w) {
  const d = w.normalize('NFD');
  if (d.includes('̉')) return d.replace('̉', '̃').normalize('NFC');
  if (d.includes('̃')) return d.replace('̃', '̉').normalize('NFC');
  return null;
}
// Wrong spellings of a word for a set: the other initials, or the other tone.
export function spellOptions(set, w) {
  if (set === 'hoinga') { const o = swapTone(w); return o ? [o] : []; }
  const ins = INITIALS[set];
  const head = ins.find(i => w.startsWith(i) && !(i === 'g' && w.startsWith('gi')) && !(i === 'c' && w.startsWith('ch')));
  if (!head) return [];
  return ins.filter(i => i !== head).map(i => i + w.slice(head.length));
}

function genVspell(def, r) {
  const g = def.gen;
  const sets = g.sets || ['ngngh'];
  const n = g.rounds || 5;
  const pool = sets.flatMap(s => SPELL[s].map(e => ({ set: s, phrase: e[0], answer: e[1], emoji: e[2] })));
  const picked = [];
  const seen = new Set();
  for (const e of r.shuffle(pool)) {
    if (picked.length >= n) break;
    if (seen.has(e.answer)) continue;
    seen.add(e.answer);
    picked.push(e);
  }
  // mix rounds so each set shows up
  if (sets.some(s => !picked.some(p => p.set === s))) return null;
  const rounds = picked.map(e => ({ ...e, options: r.shuffle([e.answer, ...spellOptions(e.set, e.answer)]), full: e.phrase.replace('~', e.answer) }));
  const names = sets.map(s => SPELL_SETS[s].name);
  const v = { what: names.map(x => x[0]).join(', '), whatEn: names.map(x => x[1]).join(', ') };
  return {
    kind: 'vspell', rounds, sets, expr: rounds.map(x => x.full).join(', '),
    say: pair('Chính tả: [what]. Đọc (hoặc nghe 🔊) cụm từ, rồi kéo chữ viết đúng vào chỗ trống.', 'Vietnamese spelling: [whatEn]. Read (or listen 🔊 to) the phrase, then drag the right spelling into the gap.', v),
    hints: [sets.map(s => SPELL_SETS[s].rule).reduce((a, b) => [`${a[0]} ${b[0]}`, `${a[1]} ${b[1]}`]),
      pair('Nhìn hình nhỏ bên cạnh để biết đó là từ gì, rồi đọc to cả cụm.', 'Look at the small picture to know which word it is, then read the phrase aloud.', v)],
  };
}

// ───────── Word kinds and sentence patterns ─────────
export const WORD_KINDS = {
  vat: { name: ['Từ chỉ sự vật', 'Things'], ask: ['người, con vật, đồ vật, cây cối…', 'people, animals, objects, plants…'],
    words: ['cái bàn', 'quyển vở', 'con mèo', 'bông hoa', 'cây bút', 'dòng sông', 'ngôi nhà', 'cô giáo', 'bác sĩ', 'chiếc lá', 'con đường', 'mặt trời', 'quả bóng', 'chú bộ đội', 'cái cặp', 'con trâu'] },
  hd: { name: ['Từ chỉ hoạt động', 'Actions'], ask: ['việc làm, hoạt động', 'things we do'],
    words: ['chạy', 'nhảy dây', 'đọc sách', 'viết bài', 'hát', 'bơi', 'quét nhà', 'tưới cây', 'nấu cơm', 'vẽ tranh', 'đá bóng', 'ngủ', 'múa', 'học bài', 'leo cây', 'gấp quần áo'] },
  dd: { name: ['Từ chỉ đặc điểm', 'Qualities'], ask: ['màu sắc, hình dáng, tính nết…', 'colour, shape, character…'],
    words: ['xanh biếc', 'cao', 'thấp', 'đỏ thắm', 'chăm chỉ', 'ngọt', 'nhanh nhẹn', 'tròn', 'xinh xắn', 'hiền lành', 'thơm', 'mềm mại', 'dài', 'nhỏ xíu', 'vàng óng', 'thông minh'] },
};
export const PATTERNS = {
  la: { name: ['Ai là gì?', 'Who is what?'], ask: ['câu giới thiệu', 'introduces someone'],
    sentences: ['Mẹ em là bác sĩ.', 'Bạn Lan là lớp trưởng.', 'Hà Nội là thủ đô của nước ta.', 'Bố em là kĩ sư.', 'Em là học sinh lớp Hai.', 'Cây bàng là cây to nhất sân trường.', 'Chú Tư là bác nông dân.'] },
  lam: { name: ['Ai làm gì?', 'Who does what?'], ask: ['câu nêu hoạt động', 'tells what someone does'],
    sentences: ['Em đang làm bài tập.', 'Mẹ tưới cây ngoài vườn.', 'Các bạn chơi đá cầu.', 'Ông đọc báo.', 'Chú mèo bắt chuột.', 'Đàn cá bơi lội tung tăng.', 'Bà kể chuyện cổ tích.'] },
  the: { name: ['Ai thế nào?', 'Who is like what?'], ask: ['câu nêu đặc điểm', 'tells what someone or something is like'],
    sentences: ['Bông hoa hồng rất thơm.', 'Bầu trời xanh ngắt.', 'Em bé rất đáng yêu.', 'Cây dừa cao vút.', 'Bạn Nam rất chăm chỉ.', 'Nước suối mát lạnh.', 'Con đường làng rất đẹp.'] },
};

function genVsort(def, r) {
  const g = def.gen;
  const set = g.set || 'kind2';
  const n = g.n || (set === 'pattern' ? 6 : 9);
  let groups;
  if (set === 'pattern') groups = Object.entries(PATTERNS).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.sentences }));
  else groups = (set === 'kind3' ? ['vat', 'hd', 'dd'] : ['vat', 'hd']).map(k => ({ k, name: WORD_KINDS[k].name, ask: WORD_KINDS[k].ask, list: WORD_KINDS[k].words }));
  const per = Math.floor(n / groups.length);
  let items = [];
  groups.forEach((gr, gi) => { for (const w of r.shuffle(gr.list).slice(0, per + (gi < n % groups.length ? 1 : 0))) items.push({ text: w, g: gr.k }); });
  items = r.shuffle(items).map((it, i) => ({ ...it, id: i }));
  const baskets = groups.map(gr => ({ k: gr.k, name: gr.name, ask: gr.ask }));
  const v = { list: baskets.map(b => b.name[0]).join(', '), listEn: baskets.map(b => b.name[1]).join(', ') };
  return {
    kind: 'vsort', set, items, baskets,
    say: set === 'pattern'
      ? pair('Mỗi câu thuộc một kiểu câu: [list]. Kéo từng câu vào đúng giỏ.', 'Each sentence follows one pattern: [listEn]. Drag each sentence into the right basket.', v)
      : pair('Kéo từng từ vào đúng giỏ: [list].', 'Drag each word into the right basket: [listEn].', v),
    hints: set === 'pattern'
      ? [pair('Có chữ "là" ở giữa câu: thường là câu Ai là gì? Câu kể một việc đang làm: Ai làm gì? Câu tả màu sắc, tính nết: Ai thế nào?', 'A sentence with "là" (is) in the middle: Who is what? A sentence about doing: Who does what? About colour or character: Who is like what?', v),
        pair('Thử hỏi: "… làm gì?" Nếu trả lời được bằng phần sau của câu thì đó là câu Ai làm gì?', 'Try asking "… does what?" If the second half answers it, it is Who does what?', v)]
      : [pair(baskets.map(b => `${b.name[0]}: ${b.ask[0]}.`).join(' '), baskets.map(b => `${b.name[1]}: ${b.ask[1]}.`).join(' '), v),
        pair('Thử đặt từ vào câu: "Em thấy … " (sự vật), "Em đang … " (hoạt động), "Nó rất … " (đặc điểm).', 'Try it in a sentence: "I see a …" (thing), "I am …ing" (action), "It is very …" (quality).', v)],
  };
}

// ───────── Punctuation ─────────
// ~ marks the gap. End-of-sentence ones have the gap at the end.
export const PUNCT = {
  '.': ['Em đi học lúc sáu giờ~', 'Mẹ mua cho em một quyển truyện~', 'Đàn gà đang ăn thóc ngoài sân~', 'Bố em làm việc ở nhà máy~', 'Chú mèo nằm ngủ bên bếp lửa~', 'Sáng nay trời mưa rất to~'],
  '?': ['Bạn tên là gì~', 'Nhà bạn ở đâu~', 'Bạn học lớp mấy~', 'Hôm nay ai trực nhật~', 'Bạn có thích đọc truyện không~', 'Quả này giá bao nhiêu tiền~', 'Bao giờ chúng mình đi cắm trại~'],
  '!': ['Ôi, bông hoa đẹp quá~', 'Chà, con diều bay cao quá~', 'A, mẹ về rồi~', 'Hoan hô đội bóng lớp mình~', 'Trời ơi, nóng quá~', 'Ôi, cầu vồng đẹp quá~'],
  ',': ['Vườn nhà em có cam~ bưởi và chuối.', 'Em mang theo bút~ thước và vở.', 'Lan~ Mai và Hoa là bạn thân.', 'Mẹ mua táo~ nho và lê.', 'Trên cành cây~ chim hót líu lo.', 'Buổi sáng~ em dậy tập thể dục.'],
};
const PUNCT_NAME = { '.': ['dấu chấm', 'full stop'], '?': ['dấu chấm hỏi', 'question mark'], '!': ['dấu chấm than', 'exclamation mark'], ',': ['dấu phẩy', 'comma'] };

function genPunct(def, r) {
  const g = def.gen;
  const marks = g.marks || ['.', '?', '!'];
  const n = g.rounds || 5;
  const rounds = [];
  const order = [...marks];
  while (order.length < n) order.push(r.pick(marks));
  const used = new Set();
  for (const m of r.shuffle(order).slice(0, n)) {
    const s = r.pick(PUNCT[m].filter(x => !used.has(x)));
    if (!s) return null;
    used.add(s);
    const [before, after] = s.split('~');
    rounds.push({ mark: m, before, after, full: before + m + after });
  }
  const opts = [...new Set([...marks, '.', '?', '!'])];
  return {
    kind: 'punct', rounds, options: opts.slice(0, 4), expr: rounds.map(x => x.full).join(' '),
    say: pair('Mỗi câu còn thiếu một dấu câu ở chỗ ô trống. Kéo dấu đúng vào ô.', 'Each sentence is missing a punctuation mark in the box. Drag the right mark into it.'),
    hints: [pair('Câu kể dùng dấu chấm ( . ). Câu hỏi (có ai, gì, đâu, mấy, bao nhiêu, không…) dùng dấu chấm hỏi ( ? ). Câu reo vui, ngạc nhiên (Ôi, Chà, A…) dùng dấu chấm than ( ! ).',
      'A telling sentence ends with a full stop ( . ). A question (who, what, where, how many…) ends with ( ? ). A happy or surprised shout (Ôi, Chà, A…) ends with ( ! ).'),
    marks.includes(',') ? pair('Dấu phẩy ( , ) ngăn cách các từ cùng loại đứng liền nhau (cam, bưởi và chuối), hoặc tách phần chỉ thời gian, nơi chốn ở đầu câu.', 'A comma ( , ) separates words in a list (cam, bưởi và chuối), or the time / place part at the start of a sentence.')
      : pair('Đọc to câu lên: giọng đi lên ở cuối là câu hỏi, giọng vui mừng là câu cảm.', 'Read it aloud: a voice going up at the end means a question, an excited voice means ( ! ).')],
  };
}
export { PUNCT_NAME };

// ───────── Same / opposite meaning ─────────
// opposite pairs carry a group so one round never has two pairs about the same thing (to–nhỏ and lớn–bé)
export const OPPOSITES = [['to', 'nhỏ', 'size'], ['cao', 'thấp', 'height'], ['dài', 'ngắn', 'len'], ['nóng', 'lạnh', 'temp'], ['nhanh', 'chậm', 'speed'], ['vui', 'buồn', 'mood'],
  ['sáng', 'tối', 'light'], ['khỏe', 'yếu', 'strong'], ['chăm chỉ', 'lười biếng', 'work'], ['mới', 'cũ', 'age'], ['sạch', 'bẩn', 'clean'], ['xa', 'gần', 'dist'],
  ['nặng', 'nhẹ', 'weight'], ['trên', 'dưới', 'pos'], ['mở', 'đóng', 'open'], ['đầy', 'vơi', 'full'], ['trắng', 'đen', 'colour'], ['ngày', 'đêm', 'time'], ['lớn', 'bé', 'size'], ['ồn ào', 'yên tĩnh', 'noise']];
export const SAMES = [['chăm chỉ', 'siêng năng'], ['to', 'lớn'], ['bé', 'nhỏ'], ['xinh', 'đẹp'], ['nhanh', 'mau'], ['bố', 'ba'], ['mẹ', 'má'], ['thông minh', 'sáng dạ'],
  ['dũng cảm', 'gan dạ'], ['trẻ em', 'thiếu nhi'], ['đất nước', 'tổ quốc'], ['yên lặng', 'im lặng'], ['ngăn nắp', 'gọn gàng'], ['vui vẻ', 'vui tươi'], ['hiền lành', 'hiền hậu']];

function genPairs(def, r) {
  const g = def.gen;
  const modes = g.modes || ['opp'];
  const per = g.per || 4;
  const rounds = [];
  const usedAll = new Set(); // a pair never comes back in a later round
  for (const m of modes) {
    let list;
    if (m === 'opp') {
      list = []; const groups = new Set();
      for (const p of r.shuffle(OPPOSITES)) { if (list.length >= per) break; if (groups.has(p[2]) || usedAll.has(p[0]) || usedAll.has(p[1])) continue; groups.add(p[2]); list.push(p); }
    } else {
      list = []; const words = new Set();
      for (const p of r.shuffle(SAMES)) { if (list.length >= per) break; if (words.has(p[0]) || words.has(p[1]) || usedAll.has(p[0]) || usedAll.has(p[1])) continue; p.forEach(w => words.add(w)); list.push(p); }
    }
    if (list.length < per) return null;
    list.forEach(p => { usedAll.add(p[0]); usedAll.add(p[1]); });
    // either side may be shown on the left
    const pairs = list.map(p => (r.int(0, 1) ? [p[0], p[1]] : [p[1], p[0]]));
    rounds.push({ mode: m, left: pairs.map(p => p[0]), right: r.shuffle(pairs.map(p => p[1])), match: Object.fromEntries(pairs.map(p => [p[0], p[1]])) });
  }
  const opp = modes.includes('opp'), same = modes.includes('same');
  return {
    kind: 'pairs', rounds, expr: rounds.map(x => Object.entries(x.match).map(([a, b]) => `${a}–${b}`).join(', ')).join(' | '),
    say: opp && same ? (modes[0] === 'same' ? pair('Nối từ với bạn của nó: lượt đầu tìm từ CÙNG nghĩa, lượt sau tìm từ TRÁI nghĩa.', 'Match each word with its partner: first the SAME meaning, then OPPOSITE meanings.')
      : pair('Nối từ với bạn của nó: lượt đầu tìm từ TRÁI nghĩa, lượt sau tìm từ CÙNG nghĩa.', 'Match each word with its partner: first OPPOSITE meanings, then the SAME meaning.'))
      : opp ? pair('Kéo mỗi thẻ đến từ có nghĩa TRÁI NGƯỢC với nó (như nóng – lạnh).', 'Drag each card to the word with the OPPOSITE meaning (like hot – cold).')
        : pair('Kéo mỗi thẻ đến từ có nghĩa GIỐNG nó (như to – lớn).', 'Drag each card to the word with the SAME meaning (like big – large).'),
    hints: [pair('Từ trái nghĩa nói về cùng một chuyện nhưng ngược nhau: cao – thấp, mở – đóng. Từ cùng nghĩa thì dùng thay cho nhau được: bé – nhỏ.', 'Opposites talk about the same thing the other way round: tall – short. Same-meaning words can replace each other: little – small.'),
      pair('Thử đặt hai từ vào một câu: "Cái cây này … ". Từ nào đổi nghĩa ngược lại?', 'Put both words in one sentence. Which one turns the meaning around?')],
  };
}

// ───────── Reading ─────────
// Our own short passages. Each question: [question, right answer, wrong, wrong]. level 1 = shorter.
export const PASSAGES = [
  { title: 'Cây cầu tre', emoji: '🌉', level: 1,
    text: 'Làng em có một con sông nhỏ. Ngày trước, muốn sang bên kia sông, mọi người phải đi đò. Mùa hè năm ngoái, các bác trong làng cùng nhau dựng một cây cầu tre. Bây giờ, sáng nào em cũng đi qua cầu để đến trường. Em rất yêu cây cầu nhỏ ấy.',
    qs: [['Làng em có gì?', 'Một con sông nhỏ', 'Một ngọn núi cao', 'Một cái hồ lớn'], ['Ngày trước, mọi người sang sông bằng cách nào?', 'Đi đò', 'Đi xe buýt', 'Bơi qua sông'],
      ['Cây cầu được làm bằng gì?', 'Bằng tre', 'Bằng sắt', 'Bằng đá'], ['Em đi qua cầu để làm gì?', 'Để đến trường', 'Để đi chợ', 'Để câu cá']] },
  { title: 'Chú mèo Mướp', emoji: '🐱', level: 1,
    text: 'Nhà em nuôi một chú mèo tên là Mướp. Bộ lông của Mướp màu vàng, có những vằn đen. Ban ngày, Mướp hay nằm sưởi nắng ở bậu cửa. Ban đêm, Mướp đi rình bắt chuột. Cả nhà ai cũng quý Mướp.',
    qs: [['Chú mèo tên là gì?', 'Mướp', 'Mun', 'Miu'], ['Bộ lông của Mướp thế nào?', 'Màu vàng, có vằn đen', 'Trắng muốt', 'Đen tuyền'],
      ['Ban ngày Mướp hay làm gì?', 'Nằm sưởi nắng', 'Bắt chuột', 'Đi học'], ['Ban đêm Mướp làm gì?', 'Rình bắt chuột', 'Ngủ trong chăn', 'Đi chợ']] },
  { title: 'Vườn rau của bà', emoji: '🥬', level: 1,
    text: 'Sau nhà bà có một mảnh vườn nhỏ. Bà trồng rau cải, rau muống và mấy luống hành. Chiều nào em cũng giúp bà tưới rau. Rau lớn nhanh, xanh mơn mởn. Bữa cơm nhà bà lúc nào cũng có rau tươi.',
    qs: [['Mảnh vườn ở đâu?', 'Sau nhà bà', 'Trước cổng trường', 'Bên bờ sông'], ['Bà trồng rau gì?', 'Rau cải và rau muống', 'Cà chua và bí đỏ', 'Su hào và cà rốt'],
      ['Em giúp bà làm gì?', 'Tưới rau', 'Nhổ cỏ', 'Hái quả'], ['Rau trong vườn thế nào?', 'Xanh mơn mởn', 'Vàng úa', 'Khô héo']] },
  { title: 'Ngày hội thể thao', emoji: '🏅', level: 1,
    text: 'Sáng thứ bảy, trường em tổ chức ngày hội thể thao. Lớp em thi kéo co với lớp bên cạnh. Cả lớp nắm chặt sợi dây và kéo thật đều tay. Cuối cùng, lớp em đã thắng. Ai cũng reo hò vui sướng.',
    qs: [['Ngày hội thể thao vào hôm nào?', 'Sáng thứ bảy', 'Chiều chủ nhật', 'Sáng thứ hai'], ['Lớp em thi môn gì?', 'Kéo co', 'Nhảy dây', 'Đá cầu'],
      ['Kết quả thế nào?', 'Lớp em thắng', 'Lớp em thua', 'Hai lớp hòa'], ['Các bạn cảm thấy thế nào?', 'Vui sướng', 'Buồn bã', 'Sợ hãi']] },
  { title: 'Cơn mưa mùa hạ', emoji: '🌦️', level: 2,
    text: 'Trời đang nắng, bỗng mây đen kéo đến, bầu trời tối sầm lại. Gió thổi mạnh, cây cối nghiêng ngả. Rồi mưa rơi lộp độp trên mái nhà. Đàn gà vội vàng chạy vào chuồng. Một lúc sau, mưa tạnh, cầu vồng hiện ra rực rỡ.',
    qs: [['Trước khi mưa, bầu trời thế nào?', 'Tối sầm lại', 'Sáng rực', 'Có cầu vồng'], ['Tiếng mưa rơi trên mái nhà được tả thế nào?', 'Lộp độp', 'Líu lo', 'Ầm ầm'],
      ['Khi trời mưa, đàn gà làm gì?', 'Chạy vào chuồng', 'Ra sân tắm mưa', 'Bay lên cây'], ['Mưa tạnh thì có gì?', 'Cầu vồng', 'Tuyết rơi', 'Sấm sét']] },
  { title: 'Bạn mới', emoji: '🤝', level: 2,
    text: 'Lớp em vừa có một bạn mới tên là Minh. Minh chuyển từ Huế ra. Hôm đầu tiên, Minh còn rụt rè, ít nói. Cô giáo xếp Minh ngồi cạnh em. Em cho Minh mượn bút và rủ bạn chơi đá cầu. Bây giờ, chúng em đã là đôi bạn thân.',
    qs: [['Bạn mới tên là gì?', 'Minh', 'Nam', 'Huế'], ['Minh chuyển từ đâu đến?', 'Từ Huế', 'Từ Hà Nội', 'Từ Đà Lạt'],
      ['Hôm đầu tiên Minh thế nào?', 'Rụt rè, ít nói', 'Ồn ào, nghịch ngợm', 'Buồn ngủ'], ['Bây giờ hai bạn thế nào?', 'Là đôi bạn thân', 'Không nói chuyện với nhau', 'Ngồi xa nhau']] },
  { title: 'Kiến và ve sầu', emoji: '🐜', level: 2,
    text: 'Suốt mùa hè, đàn kiến chăm chỉ tha từng hạt thóc về tổ. Còn ve sầu chỉ mải ca hát trên cành cây. Mùa đông đến, trời lạnh giá, cánh đồng không còn gì để ăn. Đàn kiến có thức ăn nên sống ấm no. Ve sầu đói rét, lúc ấy mới hiểu ra: phải biết lo xa.',
    qs: [['Mùa hè, đàn kiến làm gì?', 'Tha thóc về tổ', 'Ca hát trên cây', 'Đi ngủ'], ['Ve sầu làm gì vào mùa hè?', 'Mải ca hát', 'Tha thóc về tổ', 'Xây nhà'],
      ['Mùa đông thế nào?', 'Lạnh giá, không còn gì ăn', 'Ấm áp, nhiều hoa quả', 'Mưa rất nhiều'], ['Câu chuyện khuyên em điều gì?', 'Phải biết lo xa', 'Chỉ nên ca hát', 'Nên ngủ thật nhiều']] },
  { title: 'Về quê', emoji: '🪁', level: 2,
    text: 'Chủ nhật, cả nhà em về quê thăm ông bà. Quê em có cánh đồng lúa rộng mênh mông. Ông dẫn em ra đồng thả diều. Bà nấu nồi chè đỗ đen thật ngon. Chiều về, em không muốn rời quê chút nào.',
    qs: [['Cả nhà em về quê vào hôm nào?', 'Chủ nhật', 'Thứ hai', 'Thứ tư'], ['Quê em có gì?', 'Cánh đồng lúa rộng', 'Biển xanh', 'Đồi chè'],
      ['Ông dẫn em đi làm gì?', 'Thả diều', 'Câu cá', 'Cưỡi trâu'], ['Bà nấu món gì?', 'Chè đỗ đen', 'Bánh chưng', 'Cơm rang']] },
];

function genVread(def, r) {
  const g = def.gen;
  const pool = PASSAGES.filter(p => !g.level || p.level <= g.level);
  const p = r.pick(g.level === 2 ? PASSAGES.filter(x => x.level === 2) : pool);
  const qs = r.shuffle(p.qs).slice(0, g.qs || 3).map(q => ({ q: q[0], answer: q[1], options: r.shuffle(q.slice(1)) }));
  return {
    kind: 'vread', title2: p.title, emoji: p.emoji, text: p.text, qs, expr: p.title,
    say: pair('Đọc đoạn văn (bấm 🔊 để nghe), rồi trả lời từng câu hỏi bên dưới.', 'Read the passage (press 🔊 to hear it), then answer each question below.'),
    hints: [pair('Câu trả lời luôn có trong đoạn văn. Tìm câu có từ giống trong câu hỏi.', 'The answer is always in the passage. Find the sentence with the same words as the question.'),
      pair('Đọc lại chậm từng câu, lấy ngón tay dò theo dòng chữ.', 'Read each sentence again slowly, following the line with your finger.')],
  };
}

// ───────── Vietnamese word order ─────────
// [sentence without the full stop, picture, other right orders]
export const VI_SENTENCES = [
  ['Em giúp mẹ quét nhà', '🧹', ['Em quét nhà giúp mẹ']], ['Bà kể chuyện cho em nghe', '👵', []], ['Chúng em trồng cây ở sân trường', '🌳', []],
  ['Mặt trời mọc ở đằng đông', '🌅', []], ['Đàn vịt bơi trên ao', '🦆', []], ['Bố đưa em đến trường', '🏫', []], ['Cô giáo dạy chúng em hát', '🎵', []],
  ['Em tưới nước cho cây hoa', '🌷', []], ['Chú mèo nằm ngủ trên ghế', '🐱', []], ['Ông em đọc báo mỗi sáng', '📰', ['Mỗi sáng ông em đọc báo']],
  ['Mùa thu lá vàng rơi đầy sân', '🍂', []], ['Chú bộ đội canh giữ biển đảo', '🫡', []], ['Đàn chim bay về tổ', '🐦', []], ['Em vừa có chiếc cặp mới', '🎒', []],
];

function genVorder(def, r) {
  const g = def.gen;
  const [lo, hi] = g.len || [4, 6];
  const pool = VI_SENTENCES.filter(x => { const n = x[0].split(' ').length; return n >= lo && n <= hi; });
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

export const VI_GENS = { vspell: genVspell, vsort: genVsort, punct: genPunct, pairs: genPairs, vread: genVread, vorder: genVorder };
