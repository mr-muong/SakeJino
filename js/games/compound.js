// Mini-game 'compound'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── compound: two small English words make a big one ─────────
export const COMPOUNDS = [['sun', 'flower', '🌻', 'hoa hướng dương'], ['rain', 'bow', '🌈', 'cầu vồng'], ['pop', 'corn', '🍿', 'bỏng ngô'], ['cup', 'cake', '🧁', 'bánh nướng nhỏ'],
  ['butter', 'fly', '🦋', 'con bướm'], ['pan', 'cake', '🥞', 'bánh kếp'], ['snow', 'man', '⛄', 'người tuyết'], ['tooth', 'brush', '🪥', 'bàn chải đánh răng'],
  ['jelly', 'fish', '🪼', 'con sứa'], ['water', 'melon', '🍉', 'dưa hấu'], ['pine', 'apple', '🍍', 'quả dứa'], ['straw', 'berry', '🍓', 'quả dâu'],
  ['lady', 'bug', '🐞', 'con bọ rùa'], ['foot', 'ball', '⚽', 'bóng đá'], ['bed', 'room', '🛏️', 'phòng ngủ'], ['sun', 'glasses', '🕶️', 'kính râm']];
function genCompound(def, r) {
  const rounds = r.shuffle(COMPOUNDS).slice(0, def.gen.rounds || 3).map(([a, b, emoji, vi]) => ({ a, b, emoji, vi, word: a + b }));
  const halves = rounds.flatMap(x => [x.a, x.b]);
  if (new Set(halves).size !== halves.length) return null; // no two rounds share a half (e.g. sun)
  return {
    kind: 'compound', rounds, tray: r.shuffle(halves),
    say: pair('Ghép hai từ tiếng Anh nhỏ thành một từ lớn đúng với hình. Ví dụ: sun + flower = sunflower 🌻.',
      'Put two small English words together to make the big word for the picture. For example: sun + flower = sunflower 🌻.'),
    hints: [pair('Nhìn hình rồi nghĩ: hình có những phần nào? Ví dụ 🌈 = rain (mưa) + bow (cái cung).', 'Look at the picture: what parts does it have? 🌈 = rain + bow.'),
      pair('Từ đầu tiên là: [w].', 'The first word is: [w].', { w: `${rounds[0].a} + ${rounds[0].b}` })],
  };
}

// ───────── Compound words: sun + flower = sunflower ─────────
function compound(def, lv, H) {
  let mistakes = 0, done = 0;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="crows">${lv.rounds.map((r, i) => `<div class="crow"><span class="cpic">${r.emoji}</span>
      <span class="cslot" data-drop="${i}a">?</span><b>+</b><span class="cslot" data-drop="${i}b">?</span><span class="cword"></span></div>`).join('')}</div>
    <div class="tray">${lv.tray.map(w => `<span class="tile word" data-drag="${w}">${w}</span>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const key = tgt.dataset.drop; if (!key) return;
    const r = lv.rounds[+key[0]], part = key[1];
    const w = el.dataset.drag;
    if (w !== r[part]) { mistakes++; nope(tgt); H.logResult('w', r.word, false); say(H.t('compNo', { w, e: r.emoji })); return; }
    tgt.textContent = w; tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    const row = tgt.closest('.crow');
    if (!$$('.cslot[data-drop]', row).length) {
      $('.cword', row).textContent = `= ${r.word.toUpperCase()}`; H.speakEn(r.word); H.logResult('w', r.word, true);
      say(`${r.emoji} ${r.word} = ${r.vi}`, 'good', false);
      if (++done === lv.rounds.length) {
        H.win(def, starsFrom(mistakes), mistakes, lv.rounds.map(x => `<p>${x.emoji} ${x.a} + ${x.b} = <b>${x.word}</b></p>`).join(''), H.t('compDone'));
      }
    }
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) if (r.a + r.b !== r.word || !lv.tray.includes(r.a) || !lv.tray.includes(r.b)) return bad(id, `ghép từ sai ${r.word}`);
  if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'nửa từ trùng');
  return `ghép từ: ${lv.rounds.map(r => `${r.a}+${r.b}`).join(', ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  compNo: ['"{w}" không ghép vào chỗ này của {e}.', '"{w}" does not go here for {e}.'],
  compDone: ['Ghép từ giỏi quá!', 'Great word building!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.crows { display: grid; gap: .6rem; }
.crow { display: flex; align-items: center; gap: .4rem; flex-wrap: wrap; justify-content: center; font-size: 1.2rem; }
.cpic { font-size: 2.6rem; }
.cword { font-weight: 900; color: #15803d; }
`;

export default { kind: 'compound', icon: '🧱', gen: genCompound, screen: compound, check, text, css };
