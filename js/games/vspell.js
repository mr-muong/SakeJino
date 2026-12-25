// Mini-game 'vspell': fill a missing syllable; two or three spellings to choose from.
//   sets: ngngh, ggh, ck (rule: ngh / gh / k before i, e, ê), chtr, sx, rdgi, ln, hoinga (tone hỏi / ngã), anang (ending an / ang)
//   grade 3: chtr3, sx3, rdgi3, ln3, hoinga3, aanaang3 (new word lists), vhoa (capitals in place names), vhoann (foreign names)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, rounds, pair } from './kit.js';

// ───────── Vietnamese spelling ─────────
export function vspell(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="vs-line"><span class="vs-emoji"></span><span class="vs-phrase"></span><button class="btn icon" data-act="hearvi" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="tray vs-tray"></div>
    <p class="center muted round-n"></p>`, { hintCount: lv.hints.length });
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.rounds.map(x => esc(x.full)).join(' · ')}</p>`, H.tr(['Viết đúng chính tả rồi!', 'All spelled right!'])));
  const hear = () => { const rd = lv.rounds[R.i]; if (rd && !H.speakVi(rd.full, { force: true })) H.toast(H.t('noVoice')); };
  function draw(i) {
    const rd = lv.rounds[i];
    $('.vs-emoji', game).textContent = rd.emoji;
    $('.vs-phrase', game).innerHTML = esc(rd.phrase).replace('~', '<span class="vs-slot" data-drop="slot">?</span>');
    $('.vs-tray', game).innerHTML = rd.options.map((o, k) => `<span class="chip-word" data-drag="${k}">${esc(o)}</span>`).join('');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  $('[data-act="hearvi"]', game).onclick = hear;
  draw(0); setTimeout(() => { if (game.isConnected) H.speakVi(lv.rounds[0].full); }, 2800);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'slot') return;
    const rd = lv.rounds[R.i], pick = rd.options[+el.dataset.drag];
    if (pick !== rd.answer) {
      mistakes++; H.logResult('v', rd.full, false); nope(tgt);
      say(`${H.tr(['Chưa đúng: viết là', 'Not quite: it is spelled'])} <b>${esc(rd.answer)}</b>. ${H.tr(SPELL_SETS[rd.set].rule)}`, 'bad', [`${H.tr(['Chưa đúng: viết là', 'Not quite: it is spelled'])} ${rd.answer}.`, H.tr(SPELL_SETS[rd.set].rule)]);
      return;
    }
    H.logResult('v', rd.full, true); H.sfx.collect(); busy = true;
    tgt.textContent = rd.answer; tgt.classList.add('ok');
    say(`✅ ${esc(rd.full)}`, 'good', false); H.speakVi(rd.full);
    R.next();
  });
}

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
  ln: [['nón ~', 'lá', '👒'], ['con ~', 'nai', '🦌'], ['ngọn ~', 'lửa', '🔥'], ['~ cơm', 'nồi', '🍚'], ['trời ~', 'nắng', '☀️'], ['~ học', 'lớp', '🏫'],
    ['cây ~', 'lúa', '🌾'], ['quả ~', 'lê', '🍐'], ['~ xe', 'lái', '🚗'], ['con ~', 'lợn', '🐷'], ['cái ~', 'nơ', '🎀'], ['~ biển', 'nước', '🌊']],
  anang: [['~ bè', 'bạn', '👫'], ['cây ~', 'đàn', '🎸'], ['hoa ~', 'lan', '🌸'], ['con ~', 'ngan', '🦆'], ['~ tay', 'bàn', '✋'], ['cái ~', 'thang', '🪜'],
    ['màu ~', 'vàng', '🟡'], ['~ quê', 'làng', '🏡'], ['~ đen', 'bảng', '⬛'], ['~ sách', 'trang', '📖'], ['xếp ~', 'hàng', '🚶'], ['buổi ~', 'sáng', '🌅']],
  hoinga: [['~ tranh', 'vẽ', '🎨'], ['cái ~', 'mũ', '🧢'], ['~ cửa', 'gõ', '🚪'], ['mạnh ~', 'mẽ', '💪'], ['cốc ~', 'sữa', '🥛'], ['~ ràng', 'rõ', '👀'], ['con ~', 'muỗi', '🦟'], ['suy ~', 'nghĩ', '🤔'],
    ['~ ngơi', 'nghỉ', '🛌'], ['~ chuyện', 'kể', '📖'], ['màu ~', 'đỏ', '🔴'], ['con ~', 'thỏ', '🐰'], ['bãi ~', 'cỏ', '🌿'], ['dũng ~', 'cảm', '🦸'], ['quả ~', 'vải', '🍒'], ['~ xe', 'sửa', '🔧'], ['~ bé', 'nhỏ', '🐣']],
};
// Rhyme sets: [phrase, answer, picture, [wrong spellings]] (our own word lists)
Object.assign(SPELL, {
  ienyen: [['chim ~', 'yến', '🐦', ['iến']], ['bình ~', 'yên', '😌', ['iên']], ['con ~', 'kiến', '🐜', ['kyến']], ['đồng ~', 'tiền', '🪙', ['tyền']],
    ['con ~', 'thuyền', '⛵', ['thuiền']], ['lời ~', 'khuyên', '🗣️', ['khuiên']], ['bà ~', 'tiên', '🧚', ['tyên']], ['bóng ~', 'chuyền', '🏐', ['chuiền']]],
  aiay: [['bàn ~', 'tay', '✋', ['tai']], ['cái ~', 'tai', '👂', ['tay']], ['máy ~', 'bay', '✈️', ['bai']], ['con ~', 'nai', '🦌', ['nay']],
    ['~ bạn', 'hai', '👫', ['hay']], ['cái ~', 'chai', '🍾', ['chay']], ['~ áo', 'may', '🧵', ['mai']], ['hoa ~', 'mai', '🌼', ['may']]],
  aoau: [['ngôi ~', 'sao', '⭐', ['sau']], ['phía ~', 'sau', '🔙', ['sao']], ['con ~', 'dao', '🔪', ['dau']], ['~ lớn', 'cao', '📏', ['cau']],
    ['~ muống', 'rau', '🥬', ['rao']], ['con ~', 'báo', '🐆', ['báu']], ['chim ~', 'sáo', '🐦', ['sáu']], ['số ~', 'sáu', '6️⃣', ['sáo']]],
  acat: [['bản ~', 'nhạc', '🎵', ['nhạt']], ['cái ~', 'bát', '🥣', ['bác']], ['~ sĩ', 'bác', '👨‍⚕️', ['bát']], ['bãi ~', 'cát', '🏖️', ['các']],
    ['~ gạo', 'hạt', '🌾', ['hạc']], ['ca ~', 'hát', '🎤', ['hác']], ['gió ~', 'mát', '🌬️', ['mác']]],
  iuuu: [['~ điện', 'bưu', '📮', ['biu']], ['cái ~', 'rìu', '🪓', ['rừu']], ['con ~', 'cừu', '🐑', ['cìu']], ['nặng ~', 'trĩu', '🍇', ['trữu']],
    ['nhỏ ~', 'xíu', '🐜', ['xứu']], ['bạn ~', 'hữu', '🤝', ['hĩu']], ['quả ~', 'lựu', '🔴', ['lịu']]],
  atac: [['~ đèn', 'tắt', '💡', ['tắc']], ['màu ~', 'sắc', '🎨', ['sắt']], ['~ thang', 'bậc', '🪜', ['bật']], ['~ lửa', 'bật', '🔥', ['bậc']],
    ['quả ~', 'gấc', '🔴', ['gất']], ['mặt ~', 'đất', '🌍', ['đấc']], ['~ tay', 'bắt', '🤝', ['bắc']], ['phía ~', 'bắc', '🧭', ['bắt']]],
});

Object.assign(SPELL, {
  ucut: [['bông ~', 'cúc', '🌼', ['cút']], ['máy ~', 'xúc', '🚜', ['xút']], ['~ bóng', 'sút', '⚽', ['súc']], ['cây ~', 'bút', '🖊️', ['búc']],
    ['~ Tết', 'chúc', '🧧', ['chút']], ['một ~', 'chút', '🤏', ['chúc']], ['~ gỗ', 'khúc', '🪵', ['khút']]],
  ietiec: [['~ học', 'tiết', '📚', ['tiếc']], ['bữa ~', 'tiệc', '🎉', ['tiệt']], ['~ chữ', 'viết', '✏️', ['viếc']], ['công ~', 'việc', '🧹', ['việt']],
    ['hiểu ~', 'biết', '💡', ['biếc']], ['xanh ~', 'biếc', '🌊', ['biết']]],
  uotuoc: [['~ chạy', 'cuộc', '🏃', ['cuột']], ['con ~', 'chuột', '🐭', ['chuộc']], ['~ lúa', 'tuốt', '🌾', ['tuốc']], ['~ dây', 'buộc', '🎀', ['buột']],
    ['trơn ~', 'tuột', '🛝', ['tuộc']], ['bạch ~', 'tuộc', '🐙', ['tuột']], ['viên ~', 'thuốc', '💊', ['thuốt']]],
  uocuot: [['~ mơ', 'ước', '🌠', ['ướt']], ['~ sũng', 'ướt', '💦', ['ước']], ['~ chân', 'bước', '👣', ['bướt']], ['cái ~', 'lược', '🪮', ['lượt']],
    ['đến ~', 'lượt', '🔁', ['lược']], ['~ khó', 'vượt', '🧗', ['vược']], ['~ kẻ', 'thước', '📏', ['thướt']]],
  etech: [['con ~', 'ếch', '🐸', ['ết']], ['~ vải', 'dệt', '🧵', ['dệch']], ['~ tóc', 'tết', '💇', ['tếch']], ['chênh ~', 'lệch', '⚖️', ['lệt']], ['~ mỏi', 'mệt', '😩', ['mệch']]],
  eooe: [['con ~', 'mèo', '🐱', ['mòe']], ['sức ~', 'khỏe', '💪', ['khẻo']], ['~ cây', 'leo', '🧗', ['loe']], ['tròn ~', 'xoe', '👀', ['xeo']],
    ['chích ~', 'chòe', '🐦', ['chèo']], ['~ thuyền', 'chèo', '🚣', ['chòe']], ['viên ~', 'kẹo', '🍬', ['kọe']]],
  enenh: [['~ cao', 'lên', '⬆️', ['lênh']], ['bồng ~', 'bềnh', '🛟', ['bền']], ['~ xe', 'bến', '🚏', ['bếnh']], ['ra ~', 'lệnh', '📢', ['lện']],
    ['gọi ~', 'tên', '📛', ['tênh']], ['nhẹ ~', 'tênh', '🪶', ['tên']]],
  ipiep: [['~ trống', 'nhịp', '🥁', ['nhiệp']], ['đến ~ giờ', 'kịp', '⏱️', ['kiệp']], ['~ khách', 'tiếp', '🤝', ['típ']], ['tấm ~', 'thiệp', '💌', ['thịp']], ['nghề ~', 'nghiệp', '👷', ['nghịp']]],
  imiem: [['trái ~', 'tim', '❤️', ['tiêm']], ['~ thuốc', 'tiêm', '💉', ['tim']], ['~ kiếm', 'tìm', '🔍', ['tiềm']], ['~ khâu', 'kim', '🪡', ['kiêm']],
    ['con ~', 'chim', '🐦', ['chiêm']], ['~ tốn', 'khiêm', '🙇', ['khim']]],
  iuieu: [['~ khó', 'chịu', '💪', ['chiệu']], ['canh ~ cua', 'riêu', '🦀', ['rìu']], ['rất ~', 'nhiều', '🔢', ['nhìu']], ['thả ~', 'diều', '🪁', ['dìu']],
    ['~ dắt', 'dìu', '🤝', ['diều']], ['buổi ~', 'chiều', '🌇', ['chìu']]],
  ininh: [['~ đẹp', 'xinh', '🌸', ['xin']], ['~ lỗi', 'xin', '🙏', ['xinh']], ['số ~', 'chín', '9️⃣', ['chính']], ['học ~', 'sinh', '🧒', ['sin']],
    ['~ tức', 'tin', '📰', ['tinh']], ['~ khôn', 'tinh', '🧠', ['tin']]],
});

// Tiếng Việt 2 tập một, Bài 10–24: the book's pairs (our own word lists)
Object.assign(SPELL, {
  vd: [['con ~', 'voi', '🐘'], ['cái ~', 'võng', '🛏️'], ['vui ~', 'vẻ', '😄'], ['~ tranh', 'vẽ', '🎨'], ['quả ~', 'vải', '🍒'], ['~ tay', 'vỗ', '👏'],
    ['con ~', 'dê', '🐐'], ['~ dàng', 'dễ', '👌'], ['cái ~', 'dù', '☂️'], ['~ học', 'dạy', '👩‍🏫'], ['quả ~', 'dừa', '🥥'], ['đôi ~', 'dép', '🩴']],
  ieuuou: [['cánh ~', 'diều', '🪁', ['dươu']], ['buổi ~', 'chiều', '🌇', ['chươu']], ['con ~', 'hươu', '🦌', ['hiêu']], ['chim ~', 'khướu', '🐦', ['khiếu']],
    ['bé ~', 'xíu', '🤏', ['xươu']], ['~ thương', 'yêu', '❤️', ['ươu']]],
  eneng: [['cái ~', 'kẻng', '🔔', ['kẻn']], ['xà ~', 'beng', '🔧', ['ben']], ['bóng ~', 'đèn', '💡', ['đèng']], ['cái ~', 'xẻng', '🪏', ['xẻn']],
    ['hoa ~', 'sen', '🪷', ['seng']], ['cuộn ~', 'len', '🧶', ['leng']], ['leng ~', 'keng', '🛎️', ['ken']], ['cái ~', 'chén', '🍵', ['chéng']]],
  ieniieng: [['~ nói', 'tiếng', '🗣️', ['tiến']], ['~ lên', 'tiến', '⬆️', ['tiếng']], ['cái ~', 'kiềng', '🍳', ['kiền']], ['bà ~', 'tiên', '🧚', ['tiêng']],
    ['~ năng', 'siêng', '💪', ['siên']], ['cái ~', 'miệng', '👄', ['miện']], ['đồng ~', 'tiền', '🪙', ['tiềng']]],
  uonuong: [['con ~ chuồn', 'chuồn', '🪰', ['chuồng']], ['~ gà', 'chuồng', '🐔', ['chuồn']], ['cái ~', 'chuông', '🔔', ['chuôn']], ['~ dây', 'cuộn', '🧶', ['cuộng']],
    ['~ ăn bánh', 'muốn', '🍰', ['muống']], ['rau ~', 'muống', '🥬', ['muốn']], ['~ tóc', 'uốn', '💇', ['uống']], ['~ nước', 'uống', '🥤', ['uốn']]],
  uonuong2: [['khu ~', 'vườn', '🏡', ['vường']], ['con ~', 'lươn', '🐍', ['lương']], ['~ vai', 'vươn', '🙆', ['vương']],
    ['quê ~', 'hương', '🏡', ['hươn']], ['con ~', 'đường', '🛣️', ['đườn']], ['khúc ~', 'xương', '🦴', ['xươn']]],
  aanaang: [['~ cơm', 'ăn', '🍚', ['ăng']], ['ánh ~', 'trăng', '🌕', ['trăn']], ['con ~', 'trăn', '🐍', ['trăng']], ['~ bông', 'chăn', '🛏️', ['chăng']],
    ['nhà ba ~', 'tầng', '🏢', ['tần']], ['~ niu', 'nâng', '🤲', ['nân']], ['bàn ~', 'chân', '🦶', ['châng']]],
  // hard rhymes (vần khó) with o / u in the middle
  oaioay: [['củ ~', 'khoai', '🍠', ['khoay']], ['quả ~', 'xoài', '🥭', ['xoày']], ['điện ~', 'thoại', '📱', ['thoạy']], ['bên ~', 'ngoài', '🚪', ['ngoày']],
    ['~ tròn', 'xoay', '🌀', ['xoai']], ['loay ~', 'hoay', '🤹', ['hoai']], ['~ bột', 'khuấy', '🥣', ['khoáy']]],
  oanoang: [['bé ~', 'ngoan', '😇', ['ngoang']], ['bài ~', 'toán', '➗', ['toáng']], ['tóc ~', 'xoăn', '💇', ['xoăng']],
    ['vết dầu ~', 'loang', '🛢️', ['loan']], ['~ trống', 'khoảng', '↔️', ['khoản']], ['an ~', 'toàn', '🦺', ['toàng']]],
  oacoach: [['áo ~', 'khoác', '🧥', ['khoách']], ['kế ~', 'hoạch', '📋', ['hoạc']], ['há ~ miệng', 'ngoác', '😮', ['ngoách']],
    ['dấu ~ đơn', 'ngoặc', '🔣', ['ngoạch']], ['xé ~', 'toạc', '📄', ['toạch']]],
  uynhuych: [['phụ ~', 'huynh', '👪', ['huych']], ['hoa ~', 'quỳnh', '🌸', ['quỳch']], ['đèn ~ quang', 'huỳnh', '💡', ['huỳch']],
    ['~ vai', 'huých', '🫸', ['huýnh']], ['đêm ~', 'khuya', '🌙', ['khuia']]],
});

// Tiếng Việt 3: new word lists for the pairs the grade-3 book repeats (ch/tr, s/x, r/d/gi, l/n, hỏi/ngã, ăn/ăng/ân/âng),
// and capital letters in place names and foreign names (our own word lists; wrong spellings given).
Object.assign(SPELL, {
  chtr3: [['~ chuyện', 'trò', '💬', ['chò']], ['bầu ~', 'trời', '🌤️', ['chời']], ['đèn ~ thu', 'trung', '🏮', ['chung']], ['~ nhà', 'chủ', '🏠', ['trủ']],
    ['~ đợi', 'chờ', '⏳', ['trờ']], ['~ hàng', 'chở', '🚚', ['trở']], ['~ lời', 'trả', '🗨️', ['chả']], ['đi ~', 'chợ', '🛒', ['trợ']], ['lớp ~', 'trưởng', '🧑‍🎓', ['chưởng']], ['đánh ~', 'trống', '🥁', ['chống']]],
  sx3: [['hòn ~', 'sỏi', '🪨', ['xỏi']], ['~ trường', 'sân', '🏫', ['xân']], ['~ quê', 'xóm', '🏘️', ['sóm']], ['~ chỉ', 'sợi', '🧵', ['xợi']], ['~ xắn', 'xinh', '🎀', ['sinh']],
    ['tiếng ~', 'sáo', '🪈', ['xáo']], ['đi ~', 'xuống', '⬇️', ['suống']], ['cái ~', 'sọt', '🧺', ['xọt']], ['đĩa ~', 'xôi', '🍙', ['sôi']], ['~ mù', 'sương', '🌫️', ['xương']]],
  rdgi3: [['~ đình', 'gia', '👨‍👩‍👧', ['da', 'ra']], ['con ~', 'dơi', '🦇', ['rơi', 'giơi']], ['~ tay', 'giơ', '🙋', ['dơ', 'rơ']], ['rực ~', 'rỡ', '✨', ['dỡ', 'giỡ']],
    ['~ áo', 'giặt', '🧺', ['dặt', 'rặt']], ['dịu ~', 'dàng', '🤗', ['ràng', 'giàng']], ['cánh ~', 'rừng', '🌲', ['dừng', 'giừng']], ['~ chơi', 'dạo', '🚶', ['rạo', 'giạo']], ['~ ngủ', 'giấc', '😴', ['dấc', 'rấc']]],
  ln3: [['~ nhà', 'nóc', '🏠', ['lóc']], ['~ lánh', 'lấp', '✨', ['nấp']], ['~ đùa', 'nô', '🤸', ['lô']], ['~ lực', 'nỗ', '💪', ['lỗ']], ['~ sóng', 'làn', '🌊', ['nàn']],
    ['~ đường', 'lề', '🛣️', ['nề']], ['nắng ~', 'nóng', '🥵', ['lóng']], ['~ lớp', 'lên', '⬆️', ['nên']], ['thợ ~', 'lặn', '🤿', ['nặn']]],
  hoinga3: [['cơn ~', 'bão', '🌀', ['bảo']], ['~ chim', 'tổ', '🪺', ['tỗ']], ['~ đàn', 'gảy', '🎸', ['gãy']], ['cành cây ~', 'gãy', '🌿', ['gảy']], ['~ nước', 'đổ', '🫗', ['đỗ']],
    ['hạt ~', 'đỗ', '🫘', ['đổ']], ['~ chuối', 'nải', '🍌', ['nãi']], ['~ tối', 'buổi', '🌙', ['buỗi']], ['~ dàng', 'dễ', '👌', ['dể']]],
  aanaang3: [['~ nắp', 'ngăn', '🗂️', ['ngăng']], ['siêng ~', 'năng', '💪', ['năn']], ['~ lời', 'vâng', '🙇', ['vân']], ['cái ~', 'cân', '⚖️', ['câng']],
    ['~ trăng', 'vầng', '🌕', ['vần']], ['~ nót', 'nắn', '✍️', ['nắng']], ['bạn ~', 'thân', '🤝', ['thâng']], ['~ quà', 'tặng', '🎁', ['tặn']], ['cái ~', 'khăn', '🧣', ['khăng']]],
  vhoa: [['sông ~', 'Hồng', '🏞️', ['hồng']], ['thành phố ~', 'Đà Nẵng', '🌉', ['đà nẵng', 'Đà nẵng']], ['vịnh ~', 'Hạ Long', '🏝️', ['hạ long', 'Hạ long']],
    ['núi ~', 'Bà Đen', '⛰️', ['bà đen', 'Bà đen']], ['tỉnh ~', 'Lào Cai', '🏔️', ['lào cai', 'Lào cai']], ['chợ ~', 'Bến Thành', '🏪', ['bến thành', 'Bến thành']],
    ['thủ đô ~', 'Hà Nội', '🏛️', ['hà nội', 'Hà nội']], ['cố đô ~', 'Huế', '🏯', ['huế']], ['đảo ~', 'Phú Quốc', '🏖️', ['phú quốc', 'Phú quốc']], ['hồ ~', 'Ba Bể', '🛶', ['ba bể', 'Ba bể']]],
  vhoann: [['thủ đô ~', 'Pa-ri', '🗼', ['pa-ri', 'Pa ri']], ['nước ~', 'Nhật Bản', '🗾', ['nhật bản', 'Nhật bản']], ['nước ~', 'Ca-na-đa', '🍁', ['Ca-Na-Đa', 'ca-na-đa']],
    ['nước ~', 'Ô-xtrây-li-a', '🦘', ['Ô xtrây li a', 'ô-xtrây-li-a']], ['sông ~', 'Nin', '🐊', ['nin']], ['nước ~', 'Ai Cập', '🏜️', ['ai cập', 'Ai cập']],
    ['thành phố ~', 'Mát-xcơ-va', '🏙️', ['Mát xcơ va', 'Mát-Xcơ-Va']], ['nước ~', 'Ác-hen-ti-na', '⚽', ['Ác-Hen-Ti-Na', 'Ác hen ti na']], ['thủ đô ~', 'Luân Đôn', '💂', ['luân đôn', 'Luân đôn']],
    ['bác sĩ ~', 'Y-éc-xanh', '🧑‍⚕️', ['Y-Éc-Xanh', 'Y éc xanh']]],
});

export const SPELL_SETS = {
  chtr3: { name: ['ch hay tr', 'ch or tr'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen (trò chuyện, chờ đợi).', 'No rule here: read the whole phrase and remember how the word looks.'] },
  sx3: { name: ['s hay x', 's or x'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen (sân trường, xóm quê).', 'No rule here: read the whole phrase and remember how the word looks.'] },
  rdgi3: { name: ['r, d hay gi', 'r, d or gi'], rule: ['Đọc cả cụm từ và nghĩ xem từ đó em đã gặp trong sách viết thế nào (gia đình, rực rỡ, dịu dàng).', 'Read the whole phrase and think how the word looks in your books.'] },
  ln3: { name: ['l hay n', 'l or n'], rule: ['Đọc thật rõ: l uốn đầu lưỡi lên, n đặt đầu lưỡi sau răng. Nhớ mặt chữ: nóc nhà, lấp lánh, nắng nóng.', 'Say it clearly: l curls the tongue up, n puts it behind the teeth.'] },
  hoinga3: { name: ['dấu hỏi hay dấu ngã', 'hỏi or ngã tone'], rule: ['Dấu hỏi giống cái móc câu, dấu ngã giống làn sóng. Có cặp từ chỉ khác dấu mà khác nghĩa: gảy đàn – cành gãy, đổ nước – hạt đỗ.', 'The hỏi mark is a hook, the ngã mark a wave. Some words differ only in the mark: gảy (pluck) – gãy (broken).'] },
  aanaang3: { name: ['ăn / ăng, ân / âng', 'ăn / ăng, ân / âng'], rule: ['Vần có n ở cuối kết thúc khi đầu lưỡi chạm răng (khăn, thân), vần có ng ở cuối kết thúc ở cuống họng (năng, vầng).', 'n endings use the tongue tip, ng endings the throat.'] },
  vhoa: { name: ['viết hoa tên riêng địa lí', 'capitals in place names'], rule: ['Tên riêng địa lí Việt Nam: viết hoa chữ cái đầu của mỗi tiếng (Hà Nội, Đà Nẵng, Hạ Long).', 'Vietnamese place names: a capital letter at the start of every syllable (Hà Nội).'] },
  vhoann: { name: ['viết hoa tên riêng nước ngoài', 'capitals in foreign names'], rule: ['Tên nước ngoài phiên âm: viết hoa chữ cái đầu, các tiếng nối bằng dấu gạch nối (Pa-ri, Ca-na-đa). Tên đọc theo âm Hán Việt viết như tên Việt Nam (Nhật Bản, Luân Đôn).', 'Spelled-out foreign names: capital first letter, syllables joined by hyphens (Pa-ri). Names read the Sino-Vietnamese way are written like Vietnamese ones (Nhật Bản).'] },
  oaioay: { name: ['oai, oay hay uây', 'oai, oay or uây'], rule: ['Vần khó: oai miệng mở rộng (khoai, xoài), oay ngắn và gọn (xoay, hoay), uây có â (khuấy). Đọc cả cụm từ để chọn.', 'Hard rhymes: "oai" is long and open (khoai), "oay" short (xoay), "uây" has â (khuấy).'] },
  oanoang: { name: ['oan / oăn hay oang / oăng', 'oan / oăn or oang / oăng'], rule: ['Vần có n ở cuối kết thúc khi đầu lưỡi chạm răng (ngoan, xoăn), vần có ng ở cuối kết thúc ở cuống họng (khoảng, loang).', 'n endings use the tongue tip (ngoan), ng endings the throat (khoảng).'] },
  uynhuych: { name: ['uynh, uych hay uya', 'uynh, uych or uya'], rule: ['Vần rất khó, nhớ mặt chữ: uynh (huynh, quỳnh, huỳnh), uych (huých), uya (khuya). Đọc to cả cụm từ.', 'Very hard rhymes, remember how they look: uynh (huynh), uych (huých), uya (khuya).'] },
  oacoach: { name: ['oac / oăc hay oach', 'oac / oăc or oach'], rule: ['oac, oăc kết thúc ở cuống họng, miệng còn tròn (khoác, ngoặc); oach có h, miệng kéo ngang ra (hoạch).', '"oac" / "oăc" end round in the throat (khoác); "oach" ends with flat lips (hoạch).'] },
  vd: { name: ['v hay d', 'v or d'], rule: ['Đọc rõ: v hơi bặm môi dưới (voi, vẽ), d đặt lưỡi lên (dê, dù). Nhớ mặt chữ của từ quen.', 'Say it: v touches the lower lip (voi), d uses the tongue (dê).'] },
  ieuuou: { name: ['iêu hay ươu', 'iêu or ươu'], rule: ['iêu môi kéo ngang (diều, chiều), ươu môi tròn lại (hươu, khướu).', '"iêu" has flat lips (diều), "ươu" rounds the lips (hươu).'] },
  eneng: { name: ['en hay eng', 'en or eng'], rule: ['en kết thúc khi đầu lưỡi chạm răng (sen, đèn), eng kết thúc ở cuống họng (kẻng, xẻng).', '"en" ends with the tongue tip (sen), "eng" in the throat (kẻng).'] },
  ieniieng: { name: ['iên hay iêng', 'iên or iêng'], rule: ['iên kết thúc khi đầu lưỡi chạm răng (tiên, tiền), iêng kết thúc ở cuống họng (tiếng, siêng).', '"iên" ends with the tongue tip, "iêng" in the throat.'] },
  uonuong: { name: ['uôn hay uông', 'uôn or uông'], rule: ['uôn kết thúc khi đầu lưỡi chạm răng (muốn, cuộn), uông kết thúc ở cuống họng (chuông, muống).', '"uôn" ends with the tongue tip, "uông" in the throat.'] },
  uonuong2: { name: ['ươn hay ương', 'ươn or ương'], rule: ['ươn kết thúc khi đầu lưỡi chạm răng (vườn, lươn), ương kết thúc ở cuống họng (hương, đường).', '"ươn" ends with the tongue tip, "ương" in the throat.'] },
  aanaang: { name: ['ăn / ăng, ân / âng', 'ăn / ăng, ân / âng'], rule: ['Vần có n ở cuối kết thúc khi đầu lưỡi chạm răng (ăn, chân), vần có ng ở cuối kết thúc ở cuống họng (trăng, tầng).', 'n endings use the tongue tip, ng endings the throat.'] },
  ucut: { name: ['uc hay ut', 'uc or ut'], rule: ['Vần uc kết thúc ở cuống họng (cúc, xúc), vần ut kết thúc ở đầu lưỡi (bút, sút).', '"uc" ends in the throat (cúc), "ut" at the tongue tip (bút).'] },
  ietiec: { name: ['iêt hay iêc', 'iêt or iêc'], rule: ['iêt kết thúc ở đầu lưỡi (viết, biết), iêc kết thúc ở cuống họng (việc, tiệc).', '"iêt" ends at the tongue tip (viết), "iêc" in the throat (việc).'] },
  uotuoc: { name: ['uôt hay uôc', 'uôt or uôc'], rule: ['uôt kết thúc ở đầu lưỡi (chuột, tuột), uôc kết thúc ở cuống họng (cuộc, thuốc).', '"uôt" ends at the tongue tip (chuột), "uôc" in the throat (thuốc).'] },
  uocuot: { name: ['ươc hay ươt', 'ươc or ươt'], rule: ['ươc kết thúc ở cuống họng (ước, bước), ươt kết thúc ở đầu lưỡi (ướt, lượt).', '"ươc" ends in the throat (bước), "ươt" at the tongue tip (ướt).'] },
  etech: { name: ['êt hay êch', 'êt or êch'], rule: ['êt kết thúc ở đầu lưỡi (mệt, tết), êch kết thúc ở cuống họng (ếch, lệch).', '"êt" ends at the tongue tip (mệt), "êch" in the throat (ếch).'] },
  eooe: { name: ['eo hay oe', 'eo or oe'], rule: ['eo: môi kéo ngang rồi tròn lại (mèo, leo). oe: môi tròn trước rồi mở ra (khỏe, xoe).', '"eo" starts flat then rounds (mèo); "oe" starts round then opens (khỏe).'] },
  enenh: { name: ['ên hay ênh', 'ên or ênh'], rule: ['ên kết thúc khi đầu lưỡi chạm răng (lên, tên), ênh kết thúc khi miệng còn mở (bềnh, tênh).', '"ên" ends with the tongue on the teeth (lên); "ênh" ends open (bềnh).'] },
  ipiep: { name: ['ip hay iêp', 'ip or iêp'], rule: ['ip ngắn và gọn (nhịp, kịp), iêp dài hơn (tiếp, thiệp). Đọc to cả cụm từ để chọn.', '"ip" is short (kịp), "iêp" longer (thiệp). Read the phrase aloud.'] },
  imiem: { name: ['im hay iêm', 'im or iêm'], rule: ['im ngắn (tim, kim), iêm dài hơn (tiêm, khiêm). Nhớ nghĩa của cả cụm từ.', '"im" is short (tim), "iêm" longer (tiêm). Think of the whole phrase.'] },
  iuieu: { name: ['iu hay iêu', 'iu or iêu'], rule: ['iu ngắn (dìu, chịu), iêu dài hơn (diều, chiều). Đọc to cả cụm từ để chọn.', '"iu" is short (dìu), "iêu" longer (diều). Read the phrase aloud.'] },
  ininh: { name: ['in hay inh', 'in or inh'], rule: ['in kết thúc khi đầu lưỡi chạm răng (xin, tin), inh kết thúc khi miệng còn mở (xinh, sinh).', '"in" ends with the tongue on the teeth (xin); "inh" ends open (xinh).'] },
  ienyen: { name: ['iên, yên hay uyên', 'iên, yên or uyên'], rule: ['Viết yê khi không có âm đầu (yên, yến) hoặc đứng sau u (khuyên, thuyền). Có âm đầu thì viết iê (kiến, tiền).', 'Write yê with no first consonant (yên) or after u (khuyên); after a consonant write iê (kiến).'] },
  aiay: { name: ['ai hay ay', 'ai or ay'], rule: ['Đọc kỹ: vần ai miệng mở rộng (tai, hai), vần ay ngắn và gọn (tay, bay). Nhớ nghĩa của cả cụm từ.', 'Listen: "ai" is long and open (tai), "ay" is short (tay). Think of the whole phrase.'] },
  aoau: { name: ['ao hay au', 'ao or au'], rule: ['Vần ao miệng tròn dần (sao, cao), vần au ngắn hơn (sau, rau). Đọc cả cụm từ để chọn.', '"ao" ends round (sao), "au" is shorter (sau). Read the whole phrase.'] },
  acat: { name: ['ac hay at', 'ac or at'], rule: ['Vần ac kết thúc ở cuống họng (nhạc, bác), vần at kết thúc ở đầu lưỡi (hát, mát).', '"ac" ends in the throat (nhạc), "at" ends with the tongue tip (hát).'] },
  iuuu: { name: ['iu hay ưu', 'iu or ưu'], rule: ['Đọc to: iu môi kéo ngang (xíu, rìu), ưu môi hơi tròn (cừu, bưu).', 'Say it: "iu" with flat lips (xíu), "ưu" with rounder lips (cừu).'] },
  atac: { name: ['ăt / ăc, ât / âc', 'ăt / ăc, ât / âc'], rule: ['Vần có c ở cuối kết thúc ở cuống họng (sắc, bậc), vần có t ở cuối kết thúc ở đầu lưỡi (tắt, đất).', 'Endings with c close in the throat (sắc), with t at the tongue tip (tắt).'] },
  ngngh: { name: ['ng hay ngh', 'ng or ngh'], rule: ['Viết ngh trước i, e, ê. Còn lại viết ng.', 'Write ngh before i, e, ê. Otherwise write ng.'] },
  ggh: { name: ['g hay gh', 'g or gh'], rule: ['Viết gh trước i, e, ê. Còn lại viết g.', 'Write gh before i, e, ê. Otherwise write g.'] },
  ck: { name: ['c hay k', 'c or k'], rule: ['Viết k trước i, e, ê. Còn lại viết c.', 'Write k before i, e, ê. Otherwise write c.'] },
  chtr: { name: ['ch hay tr', 'ch or tr'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen.', 'No rule here: read the whole phrase and remember how the word looks.'] },
  sx: { name: ['s hay x', 's or x'], rule: ['Không có luật: đọc cả cụm từ, nhớ mặt chữ của từ quen.', 'No rule here: read the whole phrase and remember how the word looks.'] },
  rdgi: { name: ['r, d hay gi', 'r, d or gi'], rule: ['Đọc cả cụm từ và nghĩ xem từ đó em đã gặp trong sách viết thế nào.', 'Read the whole phrase and think how the word looks in your books.'] },
  ln: { name: ['l hay n', 'l or n'], rule: ['Đọc thật rõ: l uốn đầu lưỡi lên, n đặt đầu lưỡi sau răng. Nhớ mặt chữ của từ quen: lá, lúa, nắng, nước.', 'Say it clearly: l curls the tongue up, n puts it behind the teeth. Remember how familiar words look: lá, lúa, nắng, nước.'] },
  anang: { name: ['an hay ang', 'an or ang'], rule: ['Đọc to cả cụm từ: vần an kết thúc khi đầu lưỡi chạm răng, vần ang kết thúc khi miệng còn mở.', 'Read the phrase aloud: "an" ends with the tongue on the teeth, "ang" ends with the mouth still open.'] },
  hoinga: { name: ['dấu hỏi hay dấu ngã', 'hỏi or ngã tone'], rule: ['Dấu hỏi giống cái móc câu ( ̉ ), dấu ngã giống làn sóng ( ̃ ). Nghe kỹ giọng đọc: dấu ngã đọc lên cao và ngắt.', 'The hỏi mark is a hook ( ̉ ), the ngã mark is a wave ( ̃ ). Listen: ngã rises with a break.'] },
};
const INITIALS = { vd: ['v', 'd'], ngngh: ['ngh', 'ng'], ggh: ['gh', 'g'], ck: ['k', 'c'], chtr: ['ch', 'tr'], sx: ['s', 'x'], rdgi: ['gi', 'r', 'd'], ln: ['l', 'n'] };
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
  if (set === 'anang') return [w.endsWith('ng') ? w.slice(0, -1) : w + 'g']; // the other ending: bàn <-> bàng
  const ins = INITIALS[set];
  const head = ins.find(i => w.startsWith(i) && !(i === 'g' && w.startsWith('gi')) && !(i === 'c' && w.startsWith('ch')) && !(i === 'n' && /^n[gh]/.test(w)));
  if (!head) return [];
  return ins.filter(i => i !== head).map(i => i + w.slice(head.length));
}

function genVspell(def, r) {
  const g = def.gen;
  const sets = g.sets || ['ngngh'];
  const n = g.rounds || 5;
  const pool = sets.flatMap(s => SPELL[s].map(e => ({ set: s, phrase: e[0], answer: e[1], emoji: e[2], wrong: e[3] })));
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
  const rounds = picked.map(({ wrong, ...e }) => ({ ...e, options: r.shuffle([e.answer, ...(wrong || spellOptions(e.set, e.answer))]), full: e.phrase.replace('~', e.answer) }));
  const names = sets.map(s => SPELL_SETS[s].name);
  const v = { what: names.map(x => x[0]).join(', '), whatEn: names.map(x => x[1]).join(', ') };
  return {
    kind: 'vspell', rounds, sets, expr: rounds.map(x => x.full).join(', '),
    say: pair('Chính tả: [what]. Đọc (hoặc nghe 🔊) cụm từ, rồi kéo chữ viết đúng vào chỗ trống.', 'Vietnamese spelling: [whatEn]. Read (or listen 🔊 to) the phrase, then drag the right spelling into the gap.', v),
    hints: [...sets.map(s => SPELL_SETS[s].rule), // one short hint per spelling rule, not one long paragraph
      pair('Nhìn hình nhỏ bên cạnh để biết đó là từ gì, rồi đọc to cả cụm.', 'Look at the small picture to know which word it is, then read the phrase aloud.', v)],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
// Vietnamese: the letter right after the initial, without tone marks (for the ngh / gh / k rule)
const baseAfter = (w, head) => w.slice(head.length).normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0];
const RULE_SETS = { ngngh: ['ngh', 'ng'], ggh: ['gh', 'g'], ck: ['k', 'c'] };
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (rd.options.filter(o => o === rd.answer).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.length < 2) return bad(id, `lựa chọn sai: ${rd.full}`);
    if (!rd.phrase.includes('~') || rd.full !== rd.phrase.replace('~', rd.answer)) return bad(id, `cụm từ sai: ${rd.phrase}`);
    const rule = RULE_SETS[rd.set];
    if (rule) {
      const long = rd.answer.startsWith(rule[0]);
      const front = 'iee'.includes(baseAfter(rd.answer, long ? rule[0] : rule[1]));
      if (long !== front) return bad(id, `từ "${rd.answer}" trái luật ${rule.join('/')}`);
    }
  }
  return `chính tả ${lv.sets.join('+')}: ${lv.rounds.map(x => `${x.full} [${x.options.join('|')}]`).join(', ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.vs-line { display: flex; align-items: center; justify-content: center; gap: .6rem; font-size: clamp(1.4rem, 5vw, 2.2rem); font-weight: 800; margin: .6rem 0 1rem; flex-wrap: wrap; }
.vs-emoji { font-size: 1.4em; }
`;

export default { kind: 'vspell', icon: '✍️', gen: genVspell, screen: vspell, check, css };
