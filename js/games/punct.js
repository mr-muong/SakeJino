// Mini-game 'punct': put . ? ! (or a comma) where the sentence needs it.
// Grade 3 adds ':' (dấu hai chấm, before a list) and '–' (dấu gạch ngang: a line someone says, or between two place names).
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, rounds, pair } from './kit.js';

// ───────── Punctuation ─────────
export function punct(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pu-line"></div>
    <div class="tray pu-tray">${lv.options.map(m => `<span class="chip-mark" data-drag="${esc(m)}">${esc(m)}</span>`).join('')}</div>
    <p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Dấu câu nào cũng đúng chỗ!', 'Every mark in the right place!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    $('.pu-line', game).innerHTML = `${esc(rd.before)}<span class="pu-slot" data-drop="slot"></span>${esc(rd.after)}`;
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'slot') return;
    const rd = lv.rounds[R.i], m = el.dataset.drag;
    if (m !== rd.mark) {
      mistakes++; H.logResult('v', rd.full, false); nope(tgt);
      say(H.tr(PUNCT_WHY[rd.mark] || ['Đọc lại câu: đây là câu kể, câu hỏi hay câu reo lên?', 'Read it again: is it telling, asking, or an excited shout?']));
      return;
    }
    H.logResult('v', rd.full, true); H.sfx.collect(); busy = true;
    tgt.textContent = m; tgt.classList.add('ok');
    say(`✅ ${H.tr(PUNCT_NAME[m])}`, 'good', false); H.speakVi(rd.full);
    R.next();
  });
}

// ───────── Punctuation ─────────
// ~ marks the gap. End-of-sentence ones have the gap at the end.
export const PUNCT = {
  '.': ['Em đi học lúc sáu giờ~', 'Mẹ mua cho em một quyển truyện~', 'Đàn gà đang ăn thóc ngoài sân~', 'Bố em làm việc ở nhà máy~', 'Chú mèo nằm ngủ bên bếp lửa~', 'Sáng nay trời mưa rất to~'],
  '?': ['Bạn tên là gì~', 'Nhà bạn ở đâu~', 'Bạn học lớp mấy~', 'Hôm nay ai trực nhật~', 'Bạn có thích đọc truyện không~', 'Quả này giá bao nhiêu tiền~', 'Bao giờ chúng mình đi cắm trại~'],
  '!': ['Ôi, bông hoa đẹp quá~', 'Chà, con diều bay cao quá~', 'A, mẹ về rồi~', 'Hoan hô đội bóng lớp mình~', 'Trời ơi, nóng quá~', 'Ôi, cầu vồng đẹp quá~'],
  ',': ['Vườn nhà em có cam~ bưởi và chuối.', 'Em mang theo bút~ thước và vở.', 'Lan~ Mai và Hoa là bạn thân.', 'Mẹ mua táo~ nho và lê.', 'Trên cành cây~ chim hót líu lo.', 'Buổi sáng~ em dậy tập thể dục.'],
};
const PUNCT_NAME = { '.': ['dấu chấm', 'full stop'], '?': ['dấu chấm hỏi', 'question mark'], '!': ['dấu chấm than', 'exclamation mark'], ',': ['dấu phẩy', 'comma'],
  ':': ['dấu hai chấm', 'colon'], '–': ['dấu gạch ngang', 'dash'] };
// Grade 3 marks (our own sentences). A mark inside the sentence: the text after the gap ends the sentence.
Object.assign(PUNCT, {
  ':': ['Em chuẩn bị đồ đi cắm trại~ lều, đèn pin và nước uống.', 'Trong hộp bút của em có~ bút chì, thước kẻ và tẩy.', 'Bà trồng nhiều loại rau~ rau cải, rau muống, mồng tơi.',
    'Bầu trời lúc hoàng hôn có nhiều màu~ hồng, cam, tím.', 'Mùa hè có bao niềm vui~ tắm biển, thả diều, đọc truyện.', 'Nhà em có bốn người~ bố, mẹ, chị và em.',
    'Rô-bốt giúp con người nhiều việc~ quét nhà, nấu ăn, chở hàng.'],
  '–': ['~ Mẹ ơi, con về rồi!', '~ Bạn có muốn đọc truyện cùng mình không?', '~ Cháu chào ông ạ!', '~ Ngày mai lớp mình đi tham quan nhé.',
    '~ Tớ nghe rõ rồi, cảm ơn cậu!', 'Tàu Thống Nhất chạy tuyến Hà Nội ~ Sài Gòn.', '~ Con đã làm xong bài tập chưa?'],
});
// What to say after a wrong mark (grade 3 marks; the others use the general line)
const PUNCT_WHY = {
  ':': ['Phía sau chỗ trống là một loạt sự vật được kể ra: trước đó cần dấu hai chấm ( : ).', 'A list of things follows the gap: put a colon ( : ) before it.'],
  '–': ['Đây là lời một người nói ra trong cuộc trò chuyện (hoặc chỗ nối hai tên địa danh): dùng dấu gạch ngang ( – ).', 'This is a line someone says (or the link between two place names): use a dash ( – ).'],
};
const MID = [',', ':', '–']; // marks that stand inside a sentence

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
      : pair('Đọc to câu lên: giọng đi lên ở cuối là câu hỏi, giọng vui mừng là câu cảm.', 'Read it aloud: a voice going up at the end means a question, an excited voice means ( ! ).'),
    ...(marks.includes(':') ? [pair('Dấu hai chấm ( : ) đứng trước một loạt sự vật được kể ra: … có: bút, thước, tẩy.', 'A colon ( : ) comes before a list of things: … có: bút, thước, tẩy.')] : []),
    ...(marks.includes('–') ? [pair('Dấu gạch ngang ( – ) đứng đầu lời nói của nhân vật trong cuộc trò chuyện, hoặc nối hai tên địa danh (Hà Nội – Huế).', 'A dash ( – ) starts a line someone says in a conversation, or links two place names (Hà Nội – Huế).')] : [])],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (!lv.options.includes(rd.mark)) return bad(id, 'thiếu dấu để kéo');
    if (MID.includes(rd.mark) ? !/[.?!]$/.test(rd.after) : rd.after !== '') return bad(id, `câu sai: ${rd.full}`);
  }
  if (new Set(lv.rounds.map(r => r.full)).size !== lv.rounds.length) return bad(id, 'câu trùng');
  return `dấu câu: ${lv.rounds.map(r => r.full).join(' ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.pu-slot { min-width: 1.6em; font-size: 1.2em; }
.chip-mark { min-width: 2.4em; font-size: clamp(1.6rem, 6vw, 2.2rem); }
.pu-line { font-size: clamp(1.2rem, 4.4vw, 1.8rem); font-weight: 700; text-align: center; line-height: 2; margin: .4rem 0 1rem; }
`;

export default { kind: 'punct', icon: '❓', gen: genPunct, screen: punct, check, css };
