// Mini-game 'vspell': fill a missing syllable; two or three spellings to choose from.
//   sets: ngngh, ggh, ck (rule: ngh / gh / k before i, e, ê), chtr, sx, rdgi, ln, hoinga (tone hỏi / ngã), anang (ending an / ang)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, rounds, pair } from './kit.js';

// ───────── Vietnamese spelling ─────────
export function vspell(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="vs-line"><span class="vs-emoji"></span><span class="vs-phrase"></span><button class="btn icon" data-act="hearvi" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="tray vs-tray"></div>
    <p class="center muted round-n"></p>`);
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
      say(`${H.tr(['Chưa đúng: viết là', 'Not quite: it is spelled'])} <b>${esc(rd.answer)}</b>. ${H.tr(SPELL_SETS[rd.set].rule)}`);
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
  anang: [['~ bè', 'bạn', '👫'], ['cây ~', 'đàn', '🎸'], ['hoa ~', 'lan', '🌸'], ['con ~', 'ngan', '🦆'], ['~ học', 'bàn', '🪑'], ['cái ~', 'thang', '🪜'],
    ['màu ~', 'vàng', '🟡'], ['~ quê', 'làng', '🏡'], ['~ đen', 'bảng', '⬛'], ['~ sách', 'trang', '📖'], ['xếp ~', 'hàng', '🚶'], ['buổi ~', 'sáng', '🌅']],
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
  ln: { name: ['l hay n', 'l or n'], rule: ['Đọc thật rõ: l uốn đầu lưỡi lên, n đặt đầu lưỡi sau răng. Nhớ mặt chữ của từ quen: lá, lúa, nắng, nước.', 'Say it clearly: l curls the tongue up, n puts it behind the teeth. Remember how familiar words look: lá, lúa, nắng, nước.'] },
  anang: { name: ['an hay ang', 'an or ang'], rule: ['Đọc to cả cụm từ: vần an kết thúc khi đầu lưỡi chạm răng, vần ang kết thúc khi miệng còn mở.', 'Read the phrase aloud: "an" ends with the tongue on the teeth, "ang" ends with the mouth still open.'] },
  hoinga: { name: ['dấu hỏi hay dấu ngã', 'hỏi or ngã tone'], rule: ['Dấu hỏi giống cái móc câu ( ̉ ), dấu ngã giống làn sóng ( ̃ ). Nghe kỹ giọng đọc: dấu ngã đọc lên cao và ngắt.', 'The hỏi mark is a hook ( ̉ ), the ngã mark is a wave ( ̃ ). Listen: ngã rises with a break.'] },
};
const INITIALS = { ngngh: ['ngh', 'ng'], ggh: ['gh', 'g'], ck: ['k', 'c'], chtr: ['ch', 'tr'], sx: ['s', 'x'], rdgi: ['gi', 'r', 'd'], ln: ['l', 'n'] };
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
