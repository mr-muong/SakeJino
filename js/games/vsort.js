// Mini-game 'vsort': drag words (sets: 'kind2' | 'kind3' word kinds, 'topic' words by topic) or sentences ('pattern') into baskets.
// Grade 3 sets in SORT3 (kind3b, cau4, hoi4, sosanh, vt3); gen.only picks some baskets of any set.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, pair } from './kit.js';

// ───────── Sort words / sentences into baskets ─────────
export function vsort(def, lv, H) {
  let mistakes = 0, left = lv.items.length;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="tray s-tray vsort-tray">${lv.items.map(it => `<div class="scard vcard ${lv.set === 'pattern' || lv.long ? 'long' : ''}" data-drag="${it.id}">${WORD_PIC[it.text] ? `<i class="vpic" aria-hidden="true">${WORD_PIC[it.text]}</i>` : ''}<b>${esc(it.text)}</b></div>`).join('')}</div>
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
    sentences: ['Mẹ em là bác sĩ.', 'Bạn Lan là lớp trưởng.', 'Hà Nội là thủ đô của nước ta.', 'Bố em là kĩ sư.', 'Em là học sinh lớp Hai.', 'Chị Mai là cô giáo dạy múa.', 'Chú Tư là bác nông dân.'] },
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

// ───────── Grade 3 sorting sets (Tiếng Việt 3), our own words and sentences ─────────
// set -> { long (sentence cards), hint [vi, en], groups: { key: { name, ask, words } } }. Within a set every card belongs to one basket only.
export const SORT3 = {
  // word kinds again, with grade-3 words
  kind3b: { hint: ['Thử đặt từ vào câu: "Em thấy … " (sự vật), "Em đang … " (hoạt động), "Nó rất … " (đặc điểm).', 'Try it in a sentence: "I see a …" (thing), "I am …ing" (action), "It is very …" (quality).'], groups: {
    vat: { name: WORD_KINDS.vat.name, ask: WORD_KINDS.vat.ask, words: ['cánh diều', 'con còng', 'ngọn hải đăng', 'chiếc thuyền', 'bác nông dân', 'cây phượng', 'quyển nhật kí', 'chiếc khăn quàng', 'thư viện', 'con suối', 'người thợ mộc', 'chiếc áo ấm'] },
    hd: { name: WORD_KINDS.hd.name, ask: WORD_KINDS.hd.ask, words: ['thả diều', 'tập bơi', 'nấu ăn', 'kể chuyện', 'gặt lúa', 'đánh răng', 'tưới rau', 'leo núi', 'quét lá', 'chạy thi', 'đạp xe', 'gấp giấy'] },
    dd: { name: WORD_KINDS.dd.name, ask: WORD_KINDS.dd.ask, words: ['rực rỡ', 'mát rượi', 'xanh thẳm', 'thơm ngát', 'cần cù', 'dũng cảm', 'tròn xoe', 'lấp lánh', 'hiền hậu', 'ấm áp', 'cao vút', 'nhanh nhẹn'] },
  } },
  // the four kinds of sentence
  cau4: { long: true, hint: ['Nhìn dấu cuối câu và các từ: câu hỏi có ai, gì, đâu, sao, không…; câu cảm có ôi, chà, quá, thật…; câu khiến có hãy, đừng, nhé, đi, giúp…', 'Look at the end mark and the words: questions ask who, what, where…; exclamations say ôi, chà, quá…; commands say hãy, đừng, nhé…'], groups: {
    ke: { name: ['Câu kể', 'Telling'], ask: ['kể, tả, giới thiệu', 'tells, describes, introduces'],
      words: ['Mẹ em là y tá.', 'Sáng nay lớp em học vẽ.', 'Con mèo nằm sưởi nắng.', 'Cây bàng trước cổng rất cao.', 'Bố đọc truyện cho em nghe.', 'Chiều nay trời không mưa.'] },
    hoi: { name: ['Câu hỏi', 'Question'], ask: ['dùng để hỏi', 'asks something'],
      words: ['Bạn đã làm xong bài chưa?', 'Ai vẽ bức tranh này?', 'Thư viện mở cửa lúc mấy giờ?', 'Vì sao lá cây màu xanh?', 'Em có thích đi biển không?', 'Con đường này dẫn đến đâu?'] },
    cam: { name: ['Câu cảm', 'Exclamation'], ask: ['bộc lộ cảm xúc', 'shows a feeling'],
      words: ['Ôi, cánh đồng rộng quá!', 'Chà, con diều bay cao thật!', 'Ồ, hoa phượng nở đỏ rực rồi!', 'Trời ơi, chú cún đáng yêu quá!', 'A, mẹ đã về!', 'Ôi chao, nước biển xanh thật!'] },
    khien: { name: ['Câu khiến', 'Request'], ask: ['đề nghị, yêu cầu, nhờ', 'asks someone to do something'],
      words: ['Em hãy đóng cửa sổ lại!', 'Các bạn đừng nói chuyện trong thư viện.', 'Con lấy giúp mẹ cái chổi nhé!', 'Chúng mình cùng đi tưới cây đi!', 'Cháu hãy ngồi xuống đây!', 'Đừng bẻ cành cây nhé!'] },
  } },
  // parts that answer Khi nào? Ở đâu? Bằng gì? Để làm gì?
  hoi4: { hint: ['Đặt câu hỏi cho cụm từ: chỉ lúc nào là Khi nào?, chỉ chỗ nào là Ở đâu?, có chữ "bằng" là Bằng gì?, có chữ "để" là Để làm gì?', 'Ask about the phrase: a time is When?, a place is Where?, "bằng" is With what?, "để" is What for?'], groups: {
    khi: { name: ['Khi nào?', 'When?'], ask: ['chỉ thời gian', 'a time'], words: ['sáng sớm hôm nay', 'vào mùa hè', 'lúc tan học', 'tối thứ bảy', 'khi trời vừa sáng', 'đầu năm học mới'] },
    o: { name: ['Ở đâu?', 'Where?'], ask: ['chỉ nơi chốn', 'a place'], words: ['ở bên bờ suối', 'trong vườn nhà bà', 'dưới gốc cây đa', 'trên sân trường', 'ngoài cánh đồng', 'giữa khu rừng'] },
    bang: { name: ['Bằng gì?', 'With what?'], ask: ['chỉ phương tiện, chất liệu', 'a means or a material'], words: ['bằng xe đạp', 'bằng đôi đũa tre', 'bằng giấy màu', 'bằng gỗ thông', 'bằng chiếc bút chì', 'bằng tàu hỏa'] },
    de: { name: ['Để làm gì?', 'What for?'], ask: ['chỉ mục đích', 'a purpose'], words: ['để tặng mẹ', 'để mua sách', 'để giữ ấm', 'để cây mau lớn', 'để chúc mừng sinh nhật bạn', 'để bảo vệ mắt'] },
  } },
  // sentences with or without a comparison (biện pháp so sánh)
  sosanh: { long: true, hint: ['Câu có so sánh nối hai sự vật giống nhau bằng từ "như", "giống như", "tựa như": Mây trắng như bông.', 'A comparison links two alike things with "như" (like): Mây trắng như bông (clouds white like cotton).'], groups: {
    co: { name: ['Có so sánh', 'Has a comparison'], ask: ['có từ như, giống như, tựa như…', 'uses like / as'],
      words: ['Mặt trăng tròn như cái đĩa bạc.', 'Lá cọ xòe ra như bàn tay.', 'Tiếng suối trong như tiếng hát.', 'Hoa gạo đỏ như những ngọn đuốc.', 'Đôi mắt bé sáng như sao.', 'Cánh diều lượn tựa như con chim.', 'Mây trắng như bông.'] },
    khong: { name: ['Không có so sánh', 'No comparison'], ask: ['chỉ kể hoặc tả', 'just tells or describes'],
      words: ['Mặt trăng chiếu sáng cả sân.', 'Lá cọ rất to và xanh.', 'Tiếng suối chảy róc rách.', 'Hoa gạo nở đỏ cả một góc trời.', 'Đôi mắt bé đen láy.', 'Cánh diều bay cao trên trời.', 'Mây trôi lững lờ.'] },
  } },
  // words by topic (grade 3 "mở rộng vốn từ"); a lesson picks two or three topics with gen.only
  vt3: { hint: ['Đọc từng từ và hỏi: từ này nói về chủ đề nào?', 'Read each word and ask: which topic is it about?'], groups: {
    he: { name: ['Mùa hè', 'Summer'], ask: ['cảnh vật, hoạt động mùa hè', 'summer things and fun'], words: ['kì nghỉ hè', 'tắm biển', 'kem mát lạnh', 've sầu', 'hoa phượng', 'nắng chói chang', 'cắm trại', 'quạt mát'] },
    truong: { name: ['Nhà trường', 'School'], ask: ['người, đồ vật, hoạt động ở trường', 'school people, things and doings'], words: ['bục giảng', 'hiệu trưởng', 'sân trường', 'giờ ra chơi', 'bảng lớp', 'học sinh', 'cô giáo', 'lễ khai giảng'] },
    tv: { name: ['Thư viện', 'Library'], ask: ['sách và việc đọc sách', 'books and reading'], words: ['thủ thư', 'giá sách', 'phiếu mượn sách', 'mục lục', 'truyện tranh', 'phòng đọc', 'thẻ thư viện', 'từ điển'] },
    than: { name: ['Người thân', 'Family'], ask: ['người trong gia đình, họ hàng', 'family and relatives'], words: ['ông nội', 'bà ngoại', 'bố mẹ', 'anh trai', 'chị gái', 'em út', 'cậu', 'dì'] },
    nghe: { name: ['Nghề nghiệp', 'Jobs'], ask: ['công việc của người lớn', 'grown-ups\' jobs'], words: ['bác sĩ', 'phi công', 'thợ xây', 'nông dân', 'lái tàu', 'kĩ sư', 'thợ may', 'y tá'] },
    thanh: { name: ['Thành thị', 'Town'], ask: ['cảnh vật ở thành phố', 'things in a city'], words: ['nhà cao tầng', 'đèn giao thông', 'siêu thị', 'xe buýt', 'công viên', 'đường phố', 'rạp chiếu phim', 'vỉa hè'] },
    que: { name: ['Nông thôn', 'Countryside'], ask: ['cảnh vật ở làng quê', 'things in a village'], words: ['lũy tre', 'cánh đồng', 'con trâu', 'mái đình', 'giếng nước', 'đường làng', 'ao cá', 'rơm rạ'] },
    tn: { name: ['Hiện tượng tự nhiên', 'Weather'], ask: ['mưa, nắng, gió, bão…', 'rain, sun, wind, storms…'], words: ['mưa rào', 'sấm chớp', 'cầu vồng', 'gió bão', 'sương mù', 'tuyết', 'nắng hạn', 'lũ lụt'] },
    rung: { name: ['Núi rừng', 'Mountains and forests'], ask: ['cảnh vật, con vật nơi núi rừng', 'forest places and animals'], words: ['thác nước', 'vách đá', 'cây cổ thụ', 'con voi', 'tiếng vượn', 'suối reo', 'đỉnh núi', 'con hươu'] },
    nuoi: { name: ['Vật nuôi trong nhà', 'Pets and farm animals'], ask: ['con vật người ta nuôi', 'animals people keep'], words: ['chó con', 'mèo mướp', 'gà trống', 'thỏ trắng', 'cá vàng', 'vẹt', 'vịt bầu', 'lợn con'] },
    hoang: { name: ['Thú hoang dã', 'Wild animals'], ask: ['con vật sống trong tự nhiên', 'animals living in the wild'], words: ['hổ', 'sư tử', 'gấu', 'chó sói', 'hươu cao cổ', 'khỉ', 'báo', 'tê giác'] },
    gt: { name: ['Giao tiếp', 'Talking with others'], ask: ['cách nói, cách liên lạc', 'ways to talk and keep in touch'], words: ['lời chào', 'cảm ơn', 'xin lỗi', 'gọi điện thoại', 'thư điện tử', 'lắng nghe', 'trò chuyện', 'tin nhắn'] },
    dn: { name: ['Đất nước', 'Our country'], ask: ['Tổ quốc, quê hương', 'homeland'], words: ['Tổ quốc', 'non sông', 'biển đảo', 'quê hương', 'lá cờ đỏ', 'tiếng Việt', 'thủ đô', 'dân tộc'] },
    lh: { name: ['Lễ hội', 'Festivals'], ask: ['hoạt động trong ngày hội', 'festival games and shows'], words: ['rước đèn', 'múa lân', 'đua thuyền', 'kéo co', 'hát quan họ', 'thả đèn hoa đăng', 'ném còn', 'đấu vật'] },
    td: { name: ['Bảo vệ Trái Đất', 'Caring for the Earth'], ask: ['việc làm giữ môi trường xanh, sạch', 'keeping the planet clean'], words: ['trồng cây', 'phân loại rác', 'tiết kiệm nước', 'tắt đèn', 'nhặt rác', 'túi vải', 'không khí sạch', 'tái chế'] },
  } },
};
Object.assign(WORD_PIC, {
  'cánh diều': '🪁', 'con còng': '🦀', 'ngọn hải đăng': '🗼', 'chiếc thuyền': '⛵', 'bác nông dân': '🧑‍🌾', 'cây phượng': '🌳', 'quyển nhật kí': '📔', 'chiếc khăn quàng': '🧣',
  'con suối': '🏞️', 'người thợ mộc': '🪚', 'chiếc áo ấm': '🧥', 'thả diều': '🪁', 'tập bơi': '🏊', 'nấu ăn': '🍳', 'kể chuyện': '📖', 'gặt lúa': '🌾', 'đánh răng': '🪥',
  'tưới rau': '🥬', 'leo núi': '🧗', 'quét lá': '🧹', 'chạy thi': '🏃', 'đạp xe': '🚲', 'gấp giấy': '📄', 'rực rỡ': '🌈', 'mát rượi': '🍃', 'xanh thẳm': '🌊', 'thơm ngát': '🌺',
  'cần cù': '🐜', 'dũng cảm': '🦁', 'tròn xoe': '👀', 'lấp lánh': '✨', 'hiền hậu': '😊', 'ấm áp': '🔥', 'cao vút': '🌴',
});

function genVsort(def, r) {
  const g = def.gen;
  const set = g.set || 'kind2';
  const n = g.n || (set === 'pattern' ? 6 : 9);
  let groups;
  if (set === 'pattern') groups = Object.entries(PATTERNS).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.sentences }));
  else if (set === 'topic') groups = Object.entries(TOPICS).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.words }));
  else if (SORT3[set]) groups = Object.entries(SORT3[set].groups).map(([k, p]) => ({ k, name: p.name, ask: p.ask, list: p.words }));
  else groups = (set === 'kind3' ? ['vat', 'hd', 'dd'] : ['vat', 'hd']).map(k => ({ k, name: WORD_KINDS[k].name, ask: WORD_KINDS[k].ask, list: WORD_KINDS[k].words }));
  if (g.only) groups = groups.filter(gr => g.only.includes(gr.k));
  const per = Math.floor(n / groups.length);
  let items = [];
  groups.forEach((gr, gi) => { for (const w of r.shuffle(gr.list).slice(0, per + (gi < n % groups.length ? 1 : 0))) items.push({ text: w, g: gr.k }); });
  items = r.shuffle(items).map((it, i) => ({ ...it, id: i }));
  const baskets = groups.map(gr => ({ k: gr.k, name: gr.name, ask: gr.ask }));
  const v = { list: baskets.map(b => b.name[0]).join(', '), listEn: baskets.map(b => b.name[1]).join(', ') };
  const s3 = SORT3[set];
  if (s3) return {
    kind: 'vsort', set, items, baskets, long: !!s3.long,
    say: s3.long ? pair('Kéo từng câu vào đúng giỏ: [list].', 'Drag each sentence into the right basket: [listEn].', v) : pair('Kéo từng thẻ vào đúng giỏ: [list].', 'Drag each card into the right basket: [listEn].', v),
    hints: [pair(baskets.map(b => `${b.name[0]}: ${b.ask[0]}.`).join(' '), baskets.map(b => `${b.name[1]}: ${b.ask[1]}.`).join(' '), v), s3.hint],
  };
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
  if (lv.set === 'own') return `nhóm của cô: ${lv.items.map(i => `${i.text}→${i.g}`).join(', ')}`;   // a teacher's groups (own.js)
  const lists = SORT3[lv.set] ? Object.entries(SORT3[lv.set].groups).map(([k, p]) => [k, p.words]) : lv.set === 'pattern' ? Object.entries(PATTERNS).map(([k, p]) => [k, p.sentences]) : lv.set === 'topic' ? Object.entries(TOPICS).map(([k, p]) => [k, p.words]) : Object.entries(WORD_KINDS).map(([k, p]) => [k, p.words]);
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
