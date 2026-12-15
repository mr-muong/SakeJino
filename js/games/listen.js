// Mini-game 'listen': hear an English word, drag the right picture into the cart.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';
import { wordPool, hasPic } from '../words.js';

// ───────── listen ─────────
function genListen(def, r, opts) {
  let pool = wordPool(opts.unit || 0).filter(hasPic);   // only words a picture really shows
  // gen.sound: only words with one of these letter groups (sound lessons), if there are at least 2
  const snd = def.gen.sound && pool.filter(w => def.gen.sound.some(s => w.en.includes(s)) && !(def.gen.not || []).includes(w.en));
  if (snd && snd.length >= 2) pool = snd;
  const rounds = Math.min(def.gen.rounds || 3, new Set(pool.map(w => w.en)).size), nChoices = def.gen.choices || 4;
  const targets = r.shuffle([...new Map(pool.map(w => [w.en, w])).values()]).slice(0, rounds);
  const g3 = Math.abs(opts.unit || 0) >= 100;   // grade 3: other words come from book 3 too
  const all = [...new Map(wordPool(g3 ? Math.abs(opts.unit) : 0).filter(hasPic).map(w => [w.emoji, w])).values()];
  const list = targets.map(tg => ({
    word: tg,
    choices: r.shuffle([tg, ...r.shuffle(all.filter(w => w.emoji !== tg.emoji && w.en !== tg.en)).slice(0, nChoices - 1)]),
  }));
  return {
    kind: 'listen', rounds: list,
    say: pair('Nghe từ tiếng Anh (bấm 🔊), rồi kéo đúng hình vào giỏ 🛒. Nếu nghe thấy từ nào thì chọn hình đó!',
      'Listen to the English word (press 🔊), then drag the right picture into the cart 🛒!'),
    hints: [pair('Bấm 🔊 để nghe lại bao nhiêu lần cũng được.', 'Press 🔊 to listen again as many times as you like.'),
      pair('Bấm 👁 để xem từ được viết ra.', 'Press 👁 to see the word written down.')],
  };
}

// ───────── Listen and pick ─────────
function listen(def, lv, H) {
  let round = 0, mistakes = 0, shown = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="listen-top"><button class="btn big primary" data-act="hear">🔊 ${H.t('hear')}</button>
      <span class="listen-word"></span><button class="btn icon" data-act="show" aria-label="${H.t('showWord')}">👁</button></div>
    <div class="tray l-tray"></div>
    <div class="cart" data-drop="cart">🛒<div class="b-in"></div></div>
    <p class="center muted l-count"></p>`);
  const cur = () => lv.rounds[round];
  const hear = () => {
    if (round >= lv.rounds.length || !game.isConnected) return; // finished, or left the page
    if (!H.speakEn(cur().word.en, { force: true })) { shown = true; draw(); }
  };
  const draw = () => {
    const r = cur();
    $('.l-tray', game).innerHTML = r.choices.map((c, i) => `<div class="scard pic" data-drag="${i}"><b>${c.emoji}</b></div>`).join('');
    $('.listen-word', game).textContent = shown || !H.hasVoice() ? r.word.en.toUpperCase() : '? ? ?';
    $('.l-count', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  $('[data-act="hear"]', game).onclick = hear;
  $('[data-act="show"]', game).onclick = () => { shown = true; draw(); };
  const stop = dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'cart') return;
    const r = cur(), c = r.choices[+el.dataset.drag];
    if (c.en !== r.word.en) {
      mistakes++; nope(el); H.logResult('w', r.word.en, false); shown = true; draw();
      say(H.t('listenNo', { x: c.emoji, w: c.en.toUpperCase() }));
      H.speakEn(c.en);
      return;
    }
    H.logResult('w', r.word.en, true);
    $('.b-in', tgt).insertAdjacentHTML('beforeend', `<span>${c.emoji}</span>`);
    H.sfx.collect(); say(`${c.emoji} ${c.en.toUpperCase()} = ${c.vi}`, 'good', false);
    round++; shown = false;
    if (round >= lv.rounds.length) {
      H.win(def, starsFrom(mistakes), mistakes, `<p class="big-emoji">${lv.rounds.map(x => x.word.emoji).join(' ')}</p><p>${lv.rounds.map(x => x.word.en).join(', ')}</p>`, H.t('listenDone'));
      return;
    }
    draw(); setTimeout(hear, 700);
  });
  setTimeout(hear, 2800);
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) {
    if (r.choices.filter(c => c.en === r.word.en).length !== 1) return bad(id, 'đáp án nghe không duy nhất');
    if (new Set(r.choices.map(c => c.emoji)).size !== r.choices.length) return bad(id, 'hình trùng');
  }
  return `nghe: ${lv.rounds.map(r => r.word.en).join(', ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  hear: ['Nghe', 'Listen'],
  showWord: ['Xem chữ', 'Show the word'],
  listenNo: ['{x} là {w}. Nghe lại nhé!', '{x} is {w}. Listen again!'],
  listenDone: ['Nghe giỏi quá!', 'Great listening!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* listen */
.listen-top { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; justify-content: center; }
.listen-word { font-size: 1.6rem; font-weight: 900; letter-spacing: .08em; min-width: 6rem; text-align: center; }
.cart { font-size: 3rem; width: min(100%, 16rem); min-height: 6rem; border: 4px dashed var(--primary); border-radius: var(--radius); display: grid; place-items: center; }
.cart .b-in { font-size: 1.6rem; }
`;

export default { kind: 'listen', icon: '🎧', gen: genListen, screen: listen, check, text, css };
