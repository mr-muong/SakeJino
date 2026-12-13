// Mini-game 'cipher'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { dragDrop, frame, starsFrom, pair } from './kit.js';
import { evalSum } from './shared.js';
import { wordPool } from '../words.js';

// ───────── cipher: work out each sum, look up the letter, read the secret word ─────────
function genCipher(def, r, opts) {
  const pool = [...new Map(wordPool(opts.unit || 0).filter(w => /^[a-z]{3,5}$/.test(w.en) && new Set(w.en).size === w.en.length).map(w => [w.en, w])).values()];
  if (!pool.length) return null;
  const w = r.pick(pool);
  const letters = [...w.en];
  const extra = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !letters.includes(c))).slice(0, 8 - letters.length);
  const keyLetters = r.shuffle([...letters, ...extra]);
  const nums = r.shuffle(Array.from({ length: 80 }, (_, i) => i + 12)).slice(0, keyLetters.length);
  const key = keyLetters.map((c, i) => ({ c, n: nums[i] }));
  const code = letters.map(c => {
    const n = key.find(k => k.c === c).n;
    if (r() < 0.5) { const b = r.int(2, n - 5); return { c, n, sum: `${n - b} + ${b}` }; }
    const b = r.int(2, 100 - n); return { c, n, sum: `${n + b} − ${b}` };
  });
  return {
    kind: 'cipher', word: w.en, wordInfo: w, key: [...key].sort((a, b) => a.n - b.n), code, tray: r.shuffle(keyLetters),
    expr: code.map(x => `${x.sum} = ${x.n}`).join(', '),
    say: pair('Mật thư! Tính từng phép tính, tìm số đó trong bảng mật mã để biết chữ cái, rồi kéo chữ vào ô. Ghép lại thành một từ tiếng Anh.',
      'Secret message! Work out each sum, find that number in the code table to get the letter, then drag it into the box. Together they spell an English word.'),
    hints: [pair('Phép đầu tiên: [s] = [n], trong bảng [n] là chữ [C].', 'First one: [s] = [n], and [n] in the table is [C].', { s: code[0].sum, n: code[0].n, C: code[0].c.toUpperCase() }),
      pair('Từ bí mật có nghĩa là "[vi]".', 'The secret word means "[vi]" in Vietnamese.', { vi: w.vi })],
  };
}

// ───────── Secret message ─────────
function cipher(def, lv, H) {
  let mistakes = 0, left = lv.code.length;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="ckey">${lv.key.map(k => `<span class="ck"><b>${k.n}</b><i>${k.c.toUpperCase()}</i></span>`).join('')}</div>
    <div class="ccode">${lv.code.map((c, i) => `<div class="cc"><small>${c.sum}</small><span class="cslot" data-drop="${i}">?</span></div>`).join('')}</div>
    <div class="tray">${lv.tray.map((c, k) => `<span class="tile" data-drag="${k}">${c.toUpperCase()}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const i = +tgt.dataset.drop, ch = lv.tray[+el.dataset.drag], want = lv.code[i];
    if (ch !== want.c) {
      mistakes++; nope(tgt); H.logResult('m', `${want.sum} = ${want.n}`, false);
      const k = lv.key.find(x => x.c === ch);
      say(H.t('cipNo', { c: ch.toUpperCase(), n: k.n, s: want.sum }));
      return;
    }
    H.logResult('m', `${want.sum} = ${want.n}`, true);
    tgt.textContent = ch.toUpperCase(); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) {
      H.speakEn(lv.word); H.logResult('w', lv.word, mistakes === 0);
      H.win(def, starsFrom(mistakes), mistakes, `<p class="big-emoji">${lv.wordInfo.emoji}</p><p><b>${lv.word.toUpperCase()}</b> = ${lv.wordInfo.vi}</p>`, H.t('cipDone'));
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const c of lv.code) {
    if (evalSum(c.sum) !== c.n || lv.key.find(k => k.n === c.n)?.c !== c.c) return bad(id, `mật mã sai ${c.sum}`);
  }
  if (new Set(lv.key.map(k => k.n)).size !== lv.key.length || new Set(lv.key.map(k => k.c)).size !== lv.key.length) return bad(id, 'bảng mã trùng');
  if (lv.code.map(c => c.c).join('') !== lv.word) return bad(id, 'từ sai');
  return `mật thư: ${lv.word} (${lv.code.map(c => c.sum).join(', ')})`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  cipNo: ['{c} là số {n}, mà {s} không bằng {n}.', '{c} is {n}, but {s} is not {n}.'],
  cipDone: ['Giải được mật thư!', 'You cracked the secret message!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* cipher */
.ckey { display: flex; flex-wrap: wrap; gap: .35rem; justify-content: center; padding: .6rem; border-radius: .8rem; background: #1e1b3a; }
.ccode { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; margin: .9rem 0; }
.cc { display: grid; gap: .3rem; justify-items: center; }
.cc small { font-weight: 700; color: var(--muted); }
`;

export default { kind: 'cipher', icon: '🔐', gen: genCipher, screen: cipher, check, text, css };
