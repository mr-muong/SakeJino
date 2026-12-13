// Mini-game 'vsort': drag words (sets: 'kind2' | 'kind3' word kinds, 'topic' words by topic) or sentences ('pattern') into baskets.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, pair } from './kit.js';

// ───────── Sort words / sentences into baskets ─────────
export function vsort(def, lv, H) {
  let mistakes = 0, left = lv.items.length;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="tray s-tray vsort-tray">${lv.items.map(it => `<div class="scard vcard ${lv.set === 'pattern' ? 'long' : ''}" data-drag="${it.id}">${WORD_PIC[it.text] ? `<i class="vpic" aria-hidden="true">${WORD_PIC[it.text]}</i>` : ''}<b>${esc(it.text)}</b></div>`).join('')}</div>
    <div class="baskets n${lv.baskets.length}">
      ${lv.baskets.map(b => `<div class="basket" data-drop="${b.k}"><span class="b-head">${H.tr(b.name)}</span><small class="b-ask">${H.tr(b.ask)}</small><div class="b-in"></div></div>`).join('')}
    </div>`);
  return dragDrop(game, (el, tgt) => {
    const it = lv.items[+el.dataset.drag];
    if (tgt.dataset.drop !== it.g) {
      mistakes++; nope(el); H.logResult('v', it.text, false);
      const right = lv.baskets.find(b => b.k === it.g);
      say(`"${esc(it.text)}" → ${H.tr(right.name)}`);
      return;
    }
    H.logResult('v', it.text, true);
    el.removeAttribute('data-drag'); el.classList.add('in');
    $('.b-in', tgt).append(el); H.sfx.collect(); say('', 'good', false); H.speakVi(it.text);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sortDone')}</p>`, H.t('sortDone'));
  });
}

// A picture for each word card (sorting games), so the kid sees the word as well as reads it
export const WORD_PIC = {
  'cái bàn': '🪑', 'quyển vở': '📒', 'con mèo': '🐱', 'bông hoa': '🌸', 'cây bút': '🖊️', 'dòng sông': '🏞️', 'ngôi nhà': '🏠', 'cô giáo': '👩‍🏫',
  'bác sĩ': '🧑‍⚕️', 'chiếc lá': '🍃', 'con đường': '🛣️', 'mặt trời': '☀️', 'quả bóng': '⚽', 'chú bộ đội': '💂', 'cái cặp': '🎒', 'con trâu': '🐃',
  'chạy': '🏃', 'nhảy dây': '🤸', 'đọc sách': '📖', 'viết bài': '✍️', 'hát': '🎤', 'bơi': '🏊', 'quét nhà': '🧹', 'tưới cây': '🪴',
  'nấu cơm': '🍚', 'vẽ tranh': '🎨', 'đá bóng': '⚽', 'ngủ': '😴', 'múa': '💃', 'học bài': '📚', 'leo cây': '🧗', 'gấp quần áo': '👕',
  'xanh biếc': '💙', 'cao': '🦒', 'thấp': '🐢', 'đỏ thắm': '🌹', 'chăm chỉ': '🐝', 'ngọt': '🍬', 'nhanh nhẹn': '🐇', 'tròn': '🔵',
  'xinh xắn': '🎀', 'hiền lành': '🐑', 'thơm': '🌺', 'mềm mại': '🧸', 'dài': '🐍', 'nhỏ xíu': '🐜', 'vàng óng': '🌾', 'thông minh': '🦉',
  'bảng đen': '⬛', 'phấn trắng': '🖍️', 'thước kẻ': '📏', 'cặp sách': '🎒', 'sân trường': '🏫', 'bút chì': '✏️', 'lớp học': '🧑‍🎓', 'thầy giáo': '👨‍🏫',
  'bạn cùng lớp': '🧒', 'giờ ra chơi': '⛹️', 'thư viện': '📚', 'trống trường': '🥁',
  'ông bà': '👴', 'bố mẹ': '👨‍👩‍👧', 'anh chị': '👫', 'em bé': '👶', 'bữa cơm': '🍲', 'phòng khách': '🛋️', 'gian bếp': '🍳', 'mái nhà': '🏠',
  'cái giường': '🛏️', 'tủ lạnh': '🧊', 'ảnh gia đình': '🖼️', 'cô chú': '👩',
};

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
// Words by topic (grade 2 "mở rộng vốn từ"): every word belongs to exactly one topic.
export const TOPICS = {
  truong: { name: ['Trường học', 'School'], ask: ['đồ dùng, người, nơi ở trường', 'school things, people and places'],
    words: ['bảng đen', 'phấn trắng', 'thước kẻ', 'cặp sách', 'sân trường', 'bút chì', 'lớp học', 'thầy giáo', 'bạn cùng lớp', 'giờ ra chơi', 'thư viện', 'trống trường'] },
  nha: { name: ['Gia đình', 'Family and home'], ask: ['người thân, đồ vật trong nhà', 'family and things at home'],
    words: ['ông bà', 'bố mẹ', 'anh chị', 'em bé', 'bữa cơm', 'phòng khách', 'gian bếp', 'mái nhà', 'cái giường', 'tủ lạnh', 'ảnh gia đình', 'cô chú'] },
  tunhien: { name: ['Thiên nhiên', 'Nature'], ask: ['trời, đất, cây cỏ, sông núi', 'sky, land, water and plants'],
    words: ['bầu trời', 'dòng suối', 'ngọn núi', 'cánh rừng', 'đám mây', 'mặt trăng', 'biển cả', 'cầu vồng', 'hoa dại', 'cơn mưa', 'thác nước', 'đồi cỏ'] },
};

function genVsort(def, r) {
  const g = def.gen;
  const set = g.set || 'kind2';
  const n = g.n || (set === 'pattern' ? 6 : 9);
  let groups;
  if (set === 'pattern') groups = Object.entries(PATTERNS).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.sentences }));
  else if (set === 'topic') groups = Object.entries(TOPICS).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.words }));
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
      : set === 'topic'
        ? [pair(baskets.map(b => `${b.name[0]}: ${b.ask[0]}.`).join(' '), baskets.map(b => `${b.name[1]}: ${b.ask[1]}.`).join(' '), v),
          pair('Hỏi: "Em gặp thứ này ở đâu?" Ở lớp, ở nhà hay ngoài trời?', 'Ask: "Where do I find this?" At school, at home or outdoors?', v)]
        : [pair(baskets.map(b => `${b.name[0]}: ${b.ask[0]}.`).join(' '), baskets.map(b => `${b.name[1]}: ${b.ask[1]}.`).join(' '), v),
        pair('Thử đặt từ vào câu: "Em thấy … " (sự vật), "Em đang … " (hoạt động), "Nó rất … " (đặc điểm).', 'Try it in a sentence: "I see a …" (thing), "I am …ing" (action), "It is very …" (quality).', v)],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const keys = lv.baskets.map(b => b.k);
  if (keys.some(k => !lv.items.some(i => i.g === k))) return bad(id, 'có giỏ không có thẻ nào');
  if (new Set(lv.items.map(i => i.text)).size !== lv.items.length) return bad(id, 'thẻ trùng');
  const lists = lv.set === 'pattern' ? Object.entries(PATTERNS).map(([k, p]) => [k, p.sentences]) : lv.set === 'topic' ? Object.entries(TOPICS).map(([k, p]) => [k, p.words]) : Object.entries(WORD_KINDS).map(([k, p]) => [k, p.words]);
  for (const it of lv.items) { const owners = lists.filter(([, l]) => l.includes(it.text)).map(([k]) => k); if (owners.length !== 1 || owners[0] !== it.g) return bad(id, `"${it.text}" thuộc ${owners}`); }
  return `phân loại ${lv.set}: ${lv.items.map(i => `${i.text}→${i.g}`).join(', ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.vcard b { font-size: clamp(1rem, 3.6vw, 1.3rem); }
.vcard { display: inline-flex; align-items: center; gap: .35rem; }
.vpic { font-style: normal; font-size: 1.6rem; line-height: 1; animation: vpic-bob 2s ease-in-out infinite; }
@keyframes vpic-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
.vcard.long { max-width: 100%; }
.vcard.long b { font-size: clamp(.95rem, 3.4vw, 1.15rem); font-weight: 700; }
.basket .b-ask { display: block; font-size: .78rem; color: var(--muted); margin-bottom: .3rem; }
`;

export default { kind: 'vsort', icon: '🧺', gen: genVsort, screen: vsort, check, css };
