// Mini-game 'pairs': match words with the same ('same') or opposite ('opp') meaning. gen.book: 3 uses the grade-3 word lists.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, esc, rounds, pair } from './kit.js';
import { speakEach, mainLang } from '../sound.js';

// ───────── Same / opposite meaning ─────────
export function pairs(def, lv, H) {
  let mistakes = 0, left = 0;
  // a teacher's pairs: each side in its own language (English words on one side, Vietnamese meanings on the other)
  const own = lv.rounds.some(x => x.mode === 'own');
  const side = own ? [mainLang(lv.rounds.flatMap(x => x.left).join(' ')), mainLang(lv.rounds.flatMap(x => x.right).join(' '))] : ['vi', 'vi'];
  const vi = H.tr(['vi', 'en']) === 'vi';
  const { game, say, nope } = frame(def, lv, H, `<h2 class="center pr-title"></h2><div class="pr-board"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${esc(lv.expr)}</p>`, H.tr(['Nối đúng hết rồi!', 'All matched!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    left = rd.left.length;
    $('.pr-title', game).textContent = rd.title ? H.tr(rd.title) : rd.mode === 'opp' ? H.tr(['↔️ Trái nghĩa', '↔️ Opposites']) : H.tr(['🟰 Cùng nghĩa', '🟰 Same meaning']);
    // long words (a teacher's own pairs): one pair a line, the word and a wide slot side by side
    $('.pr-board', game).classList.toggle('long', [...rd.left, ...rd.right].some(w => String(w).length > 6));
    $('.pr-board', game).innerHTML = `<div class="pr-left">${rd.left.map((w, k) => `<div class="pr-word" data-drop="${k}"><b>${esc(w)}</b><span class="pr-slot"></span></div>`).join('')}</div>
      <div class="tray pr-tray">${rd.right.map((w, k) => `<span class="chip-word" data-drag="${k}">${esc(w)}</span>`).join('')}</div>`;
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
  }
  draw(0);
  return dragDrop(game, (el, tgt) => {
    const rd = lv.rounds[R.i];
    const word = rd.right[+el.dataset.drag], host = rd.left[+tgt.dataset.drop];
    if (host == null || $('.pr-slot', tgt).textContent) return;
    if (rd.match[host] !== word) {
      mistakes++; nope(el); H.logResult('v', `${host} – ${rd.match[host]}`, false);
      if (rd.mode === 'own' && vi) {
        say(`"${esc(word)}" chưa hợp với "${esc(host)}", thử thẻ khác nhé.`, 'bad', false);
        speakEach([{ text: word, lang: side[1] }, { text: 'chưa hợp với', lang: 'vi' }, { text: host, lang: side[0] }, { text: 'thử thẻ khác nhé.', lang: 'vi' }]);
        return;
      }
      say(H.tr(rd.mode === 'own' ? [`"${word}" chưa hợp với "${host}", thử thẻ khác nhé.`, `"${word}" does not go with "${host}". Try another card.`] : rd.mode === 'opp' ? [`"${word}" không trái nghĩa với "${host}".`, `"${word}" is not the opposite of "${host}".`] : [`"${word}" không cùng nghĩa với "${host}".`, `"${word}" does not mean the same as "${host}".`]));
      return;
    }
    H.logResult('v', `${host} – ${word}`, true); H.sfx.collect(); say('', 'good', false);
    $('.pr-slot', tgt).textContent = word; tgt.classList.add('ok'); el.remove();
    if (own) speakEach([{ text: host, lang: side[0] }, { text: word, lang: side[1] }]); else H.speakVi(`${host}, ${word}`);
    if (--left === 0) R.next(900);
  });
}

// ───────── Same / opposite meaning ─────────
// opposite pairs carry a group so one round never has two pairs about the same thing (to–nhỏ and lớn–bé)
export const OPPOSITES = [['to', 'nhỏ', 'size'], ['cao', 'thấp', 'height'], ['dài', 'ngắn', 'len'], ['nóng', 'lạnh', 'temp'], ['nhanh', 'chậm', 'speed'], ['vui', 'buồn', 'mood'],
  ['sáng', 'tối', 'light'], ['khỏe', 'yếu', 'strong'], ['chăm chỉ', 'lười biếng', 'work'], ['mới', 'cũ', 'age'], ['sạch', 'bẩn', 'clean'], ['xa', 'gần', 'dist'],
  ['nặng', 'nhẹ', 'weight'], ['trên', 'dưới', 'pos'], ['mở', 'đóng', 'open'], ['đầy', 'vơi', 'full'], ['trắng', 'đen', 'colour'], ['ngày', 'đêm', 'time'], ['lớn', 'bé', 'size'], ['ồn ào', 'yên tĩnh', 'noise']];
export const SAMES = [['chăm chỉ', 'siêng năng'], ['to', 'lớn'], ['bé', 'nhỏ'], ['xinh', 'đẹp'], ['nhanh', 'mau'], ['bố', 'ba'], ['mẹ', 'má'], ['thông minh', 'sáng dạ'],
  ['dũng cảm', 'gan dạ'], ['trẻ em', 'thiếu nhi'], ['đất nước', 'tổ quốc'], ['yên lặng', 'im lặng'], ['ngăn nắp', 'gọn gàng'], ['vui vẻ', 'vui tươi'], ['hiền lành', 'hiền hậu']];

// Grade 3 lists (Tiếng Việt 3), our own pairs; every word appears once.
export const OPPOSITES3 = [['rộng', 'hẹp', 'width'], ['dày', 'mỏng', 'thick'], ['sớm', 'muộn', 'time'], ['ngọt', 'đắng', 'taste'], ['khô', 'ướt', 'wet'], ['giàu', 'nghèo', 'rich'],
  ['thật thà', 'gian dối', 'honest'], ['dũng cảm', 'hèn nhát', 'brave'], ['trước', 'sau', 'order'], ['vào', 'ra', 'in'], ['lên', 'xuống', 'up'], ['đông vui', 'vắng vẻ', 'crowd'],
  ['ấm áp', 'lạnh lẽo', 'warm'], ['sâu', 'nông', 'deep'], ['cứng', 'mềm', 'hard'], ['thắng', 'thua', 'win'], ['khen', 'chê', 'praise'], ['nhớ', 'quên', 'mem'],
  ['bắt đầu', 'kết thúc', 'start'], ['hiền', 'dữ', 'kind']];
export const SAMES3 = [['bao la', 'mênh mông'], ['siêng năng', 'cần cù'], ['chăm sóc', 'săn sóc'], ['xinh đẹp', 'xinh xắn'], ['to lớn', 'khổng lồ'], ['thông minh', 'nhanh trí'],
  ['đất nước', 'non sông'], ['quê hương', 'quê nhà'], ['vui mừng', 'vui sướng'], ['giúp đỡ', 'hỗ trợ'], ['hiền hậu', 'hiền từ'], ['kiên trì', 'bền bỉ'],
  ['trò chuyện', 'nói chuyện'], ['cố gắng', 'gắng sức'], ['yên tĩnh', 'tĩnh lặng']];

function genPairs(def, r) {
  const g = def.gen;
  const modes = g.modes || ['opp'];
  const per = g.per || 4;
  const rounds = [];
  const usedAll = new Set(); // a pair never comes back in a later round
  const OPP = g.book === 3 ? OPPOSITES3 : OPPOSITES, SAME = g.book === 3 ? SAMES3 : SAMES;
  for (const m of modes) {
    let list;
    if (m === 'opp') {
      list = []; const groups = new Set();
      for (const p of r.shuffle(OPP)) { if (list.length >= per) break; if (groups.has(p[2]) || usedAll.has(p[0]) || usedAll.has(p[1])) continue; groups.add(p[2]); list.push(p); }
    } else {
      list = []; const words = new Set();
      for (const p of r.shuffle(SAME)) { if (list.length >= per) break; if (words.has(p[0]) || words.has(p[1]) || usedAll.has(p[0]) || usedAll.has(p[1])) continue; p.forEach(w => words.add(w)); list.push(p); }
    }
    if (list.length < per) return null;
    list.forEach(p => { usedAll.add(p[0]); usedAll.add(p[1]); });
    // either side may be shown on the left
    const pairs = list.map(p => (r.int(0, 1) ? [p[0], p[1]] : [p[1], p[0]]));
    rounds.push({ mode: m, left: pairs.map(p => p[0]), right: r.shuffle(pairs.map(p => p[1])), match: Object.fromEntries(pairs.map(p => [p[0], p[1]])) });
  }
  const opp = modes.includes('opp'), same = modes.includes('same');
  return {
    kind: 'pairs', rounds, book: g.book === 3 ? 3 : 2, expr: rounds.map(x => Object.entries(x.match).map(([a, b]) => `${a}–${b}`).join(', ')).join(' | '),
    say: opp && same ? (modes[0] === 'same' ? pair('Nối từ với bạn của nó: lượt đầu tìm từ CÙNG nghĩa, lượt sau tìm từ TRÁI nghĩa.', 'Match each word with its partner: first the SAME meaning, then OPPOSITE meanings.')
      : pair('Nối từ với bạn của nó: lượt đầu tìm từ TRÁI nghĩa, lượt sau tìm từ CÙNG nghĩa.', 'Match each word with its partner: first OPPOSITE meanings, then the SAME meaning.'))
      : opp ? pair('Kéo mỗi thẻ đến từ có nghĩa TRÁI NGƯỢC với nó (như nóng – lạnh).', 'Drag each card to the word with the OPPOSITE meaning (like hot – cold).')
        : pair('Kéo mỗi thẻ đến từ có nghĩa GIỐNG nó (như to – lớn).', 'Drag each card to the word with the SAME meaning (like big – large).'),
    hints: [pair('Từ trái nghĩa nói về cùng một chuyện nhưng ngược nhau: cao – thấp, mở – đóng. Từ cùng nghĩa thì dùng thay cho nhau được: bé – nhỏ.', 'Opposites talk about the same thing the other way round: tall – short. Same-meaning words can replace each other: little – small.'),
      pair('Thử đặt hai từ vào một câu: "Cái cây này … ". Từ nào đổi nghĩa ngược lại?', 'Put both words in one sentence. Which one turns the meaning around?')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    const vals = Object.values(rd.match);
    if ([...vals].sort().join() !== [...rd.right].sort().join() || new Set(vals).size !== vals.length) return bad(id, 'thẻ nối không khớp');
    if (rd.left.some(w => rd.right.includes(w))) return bad(id, 'một từ nằm cả hai bên');
    if (rd.mode === 'own') continue;   // a teacher's pairs (own.js): no word list to check against
    const book = lv.book === 3 ? (rd.mode === 'opp' ? OPPOSITES3 : SAMES3) : rd.mode === 'opp' ? OPPOSITES : SAMES;
    for (const [a, b] of Object.entries(rd.match)) if (!book.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return bad(id, `cặp lạ ${a}–${b}`);
    // no left word may also fit another card (e.g. to–nhỏ and lớn–bé in one opposite round)
    for (const a of rd.left) for (const b of rd.right) if (b !== rd.match[a] && book.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return bad(id, `hai cách nối: ${a}–${b}`);
  }
  return `nối từ: ${lv.expr}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.pr-board { display: grid; gap: 1rem; }
.pr-left { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: .6rem; }
.pr-word { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .5rem .7rem; border-radius: 14px; border: 3px solid var(--line); background: var(--card); font-size: clamp(1.05rem, 3.8vw, 1.3rem); }
.pr-word .pr-slot { min-width: 4.5em; min-height: 1.8em; border: 3px dashed var(--line); border-radius: 10px; display: grid; place-items: center; font-weight: 800; }
.pr-word.ok { border-color: #16a34a; background: color-mix(in srgb, #22c55e 14%, var(--card)); }
.pr-word.ok .pr-slot { border-style: solid; border-color: #16a34a; }
.pr-board.long .pr-left { grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); }
.pr-board.long .pr-word b { flex: 1 1 40%; min-width: 0; overflow-wrap: anywhere; }
.pr-board.long .pr-word .pr-slot { flex: 1 1 55%; min-width: 0; padding: .1em .4em; text-align: center; font-size: .9em; overflow-wrap: anywhere; }
`;

export default { kind: 'pairs', icon: '↔️', gen: genPairs, screen: pairs, check, css };
