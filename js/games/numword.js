// Mini-game 'numword'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── numword: English number words (twenty-one …) ─────────
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const numberWord = n => (n === 100 ? 'one hundred' : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
function genNumword(def, r) {
  const g = def.gen;
  const rounds = [];
  const seen = new Set();
  while (rounds.length < (g.rounds || 4)) {
    const n = r.int(g.min || 13, g.max || 99);
    if (seen.has(n) || (n > 20 && n % 10 === 0 && rounds.length < 2)) continue;
    seen.add(n);
    const flip = n >= 10 && n % 10 ? (n % 10) * 10 + Math.floor(n / 10) : n + 10;
    const teen = n >= 13 && n <= 19 ? (n - 10) * 10 : n >= 30 && n % 10 === 0 ? n / 10 + 10 : n + 1; // thirteen / thirty
    const nums = [...new Set([flip, teen, n - 1, n + 10].filter(x => x > 0 && x <= 100 && x !== n))].slice(0, 3);
    rounds.push({ n, word: numberWord(n), nums: r.shuffle([n, ...nums]) });
  }
  return {
    kind: 'numword', rounds, expr: rounds.map(x => `${x.word} = ${x.n}`).join(', '),
    say: pair('Đọc (và nghe 🔊) số viết bằng chữ tiếng Anh, rồi kéo thẻ số đúng vào hộp.', 'Read (and listen 🔊 to) the number written in English words, then drag the right number card into the box.'),
    hints: [pair('Phần đầu là hàng chục: twenty = 20, thirty = 30, forty = 40, fifty = 50… Phần sau là hàng đơn vị.', 'The first part is the tens: twenty, thirty, forty, fifty… The second part is the ones.'),
      pair('"-teen" là số từ 13 đến 19 (thirteen = 13). "-ty" là số tròn chục (thirty = 30).', '"-teen" is 13 to 19 (thirteen = 13). "-ty" is a whole ten (thirty = 30).')],
  };
}

// ───────── English number words ─────────
function numword(def, lv, H) {
  let round = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="nw-top"><span class="nw-word"></span><button class="btn icon" data-act="hearnum" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="row center"><span class="mbox-slot nw-box" data-drop="box">📦</span></div>
    <div class="tray nw-tray"></div>
    <p class="center muted round-n"></p>`);
  const hear = () => { if (game.isConnected && round < lv.rounds.length) H.speakEn(lv.rounds[round].word, { force: true }); };
  const draw = () => {
    const rd = lv.rounds[round];
    $('.nw-word', game).textContent = rd.word;
    $('.nw-box', game).textContent = '📦';
    $('.nw-tray', game).innerHTML = rd.nums.map(n => `<span class="chip-num" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  $('[data-act="hearnum"]', game).onclick = () => { if (!H.speakEn(lv.rounds[round]?.word || '', { force: true })) H.toast(H.t('noVoice')); };
  draw(); setTimeout(hear, 2600);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'box') return;
    const rd = lv.rounds[round], n = +el.dataset.drag;
    if (n !== rd.n) { mistakes++; H.logResult('w', rd.word, false); nope(tgt); say(H.t('nwNo', { n, w: rd.word })); return; }
    H.logResult('w', rd.word, true); H.sfx.collect(); tgt.textContent = n; say(`✅ ${rd.word} = ${n}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('nwDone')}</p>`, H.t('nwDone')), 900); return; }
    setTimeout(() => { busy = false; if (game.isConnected) { say('', 'info', false); draw(); hear(); } }, 1300);
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (numberWord(rd.n) !== rd.word) return bad(id, 'chữ số tiếng Anh sai');
    if (!rd.nums.includes(rd.n) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ số thiếu hoặc trùng');
  }
  return `số bằng chữ: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  nwNo: ['{n} chưa đúng. Đọc lại: {w}.', '{n} is not right. Read again: {w}.'],
  nwDone: ['Bé đọc số tiếng Anh giỏi quá!', 'You read English numbers so well!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* English number words */
.nw-top { display: flex; justify-content: center; align-items: center; gap: .6rem; margin-bottom: .8rem; }
.nw-word { font-size: clamp(1.6rem, 7vw, 2.4rem); font-weight: 900; letter-spacing: .02em; }
.nw-box { min-width: 5rem; height: 4rem; font-size: 2rem; }
`;

export default { kind: 'numword', icon: '🔢', gen: genNumword, screen: numword, check, text, css };
