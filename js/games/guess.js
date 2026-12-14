// Mini-game 'guess': English word. mode 'fill' (some letters missing), 'scramble' (all letters mixed), 'fix' (one letter is wrong).
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, pair } from './kit.js';
import { wordPool } from '../words.js';

// ───────── guess (English word) ─────────
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
function genGuess(def, r, opts) {
  const g = def.gen;
  const [lo, hi] = g.len || [3, 5];
  let pool = wordPool(opts.unit || 0).filter(w => w.en.length >= lo && w.en.length <= hi && /^[a-z]+$/.test(w.en));
  // gen.sound: sound lessons pick a word with the sound and hide those letters
  const snd = g.sound && pool.filter(w => g.sound.some(s => w.en.includes(s)) && !(g.not || []).includes(w.en));
  if (snd && snd.length) pool = snd;
  const w = r.pick(pool);
  const word = w.en;
  const decoys = () => r.shuffle([...LETTERS].filter(c => !word.includes(c))).slice(0, g.decoys ?? 2);
  const v = { W: word.toUpperCase(), vi: w.vi, L: word[0].toUpperCase(), n: word.length };
  const base = { kind: 'guess', mode: g.mode, word, wordInfo: w };
  if (g.mode === 'fix') {
    const i = r.int(0, word.length - 1);
    const wrongCh = r.pick([...LETTERS].filter(c => c !== word[i]));
    const shown = word.slice(0, i) + wrongCh + word.slice(i + 1);
    const tiles = r.shuffle([word[i], ...r.shuffle([...LETTERS].filter(c => c !== word[i] && c !== wrongCh)).slice(0, 2)]);
    return {
      ...base, shown, bad: i, tiles,
      say: pair('Từ tiếng Anh này có MỘT chữ bị sai. Kéo chữ đúng đè lên chữ sai nhé!', 'ONE letter of this English word is wrong. Drag the right letter onto the wrong one!', v),
      hints: [pair('Bấm 🔊 nghe đọc từ đúng. Từ này nghĩa là "[vi]".', 'Press 🔊 to hear the right word. It means "[vi]" in Vietnamese.', v),
        pair('Từ đúng là [W].', 'The right word is [W].', v)],
    };
  }
  const hide = g.mode === 'scramble' ? word.length : Math.min(g.hide || 1, word.length - 1);
  const sAt = g.sound && g.mode === 'fill' ? g.sound.filter(s => word.includes(s) && s.length < word.length).sort((a, b) => b.length - a.length)[0] : null;
  const holes = g.mode === 'scramble' ? [...word].map((_, i) => i) : sAt ? [...sAt].map((_, k) => word.indexOf(sAt) + k) : r.shuffle([...word].map((_, i) => i)).slice(0, hide).sort((a, b) => a - b);
  const tiles = r.shuffle([...holes.map(i => word[i]), ...(g.mode === 'scramble' ? [] : decoys())]);
  if (g.mode === 'scramble' && tiles.join('') === word) return null;
  return {
    ...base, holes, tiles,
    say: g.mode === 'scramble'
      ? pair('Các chữ cái bị xáo trộn! Kéo chữ vào ô cho đúng thứ tự để ghép thành từ tiếng Anh.', 'The letters are mixed up! Drag them into the boxes to spell the English word.', v)
      : pair('Đoán chữ: từ tiếng Anh này bị mất [h] chữ cái. Kéo chữ đúng vào ô trống.', 'Guess the letters: this English word is missing [h] letter[s]. Drag the right letters into the gaps.', { ...v, h: holes.length, s: holes.length > 1 ? 's' : '' }),
    hints: [pair('Bấm 🔊 nghe đọc từ. Từ này nghĩa là "[vi]".', 'Press 🔊 to hear the word. It means "[vi]" in Vietnamese.', v),
      pair('Từ đúng là [W].', 'The word is [W].', v)],
  };
}

// ───────── Guess the word ─────────
function guess(def, lv, H) {
  const w = lv.word, info = lv.wordInfo;
  let mistakes = 0;
  const fix = lv.mode === 'fix';
  const filled = fix ? [...lv.shown] : [...w].map((c, i) => (lv.holes.includes(i) ? null : c));
  let tray = lv.tiles.map((c, i) => ({ c, i }));
  const placed = {}; // slot index -> tile index
  const { game, say, nope } = frame(def, lv, H, `
    <div class="g-pic"><span class="w-emoji">${info.emoji}</span><button class="btn icon" data-act="sayword" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="g-slots"></div>
    <div class="tray g-tray" data-drop="tray"></div>`);
  const draw = () => {
    $('.g-slots', game).innerHTML = filled.map((c, i) => {
      const fixed = fix || !lv.holes.includes(i);
      const tile = placed[i];
      return `<div class="gslot ${fixed ? 'fixed' : ''}" data-drop="s${i}">${tile != null ? `<span class="tile" data-drag="${tile}">${lv.tiles[tile].toUpperCase()}</span>` : c ? c.toUpperCase() : ''}</div>`;
    }).join('');
    $('.g-tray', game).innerHTML = tray.map(t => `<span class="tile" data-drag="${t.i}">${t.c.toUpperCase()}</span>`).join('');
  };
  draw();
  $('[data-act="sayword"]', game).onclick = () => { if (!H.speakEn(w, { force: true })) H.toast(H.t('noVoice')); };
  const done = () => {
    H.logResult('w', w, mistakes === 0);
    setTimeout(() => H.speakEn(w, { force: true }), 900);
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${info.emoji} ${w.toUpperCase()}</p><p class="muted">${w} = ${info.vi}</p>`, `${w}`);
  };
  const stop = dragDrop(game, (el, tgt) => {
    const ti = +el.dataset.drag;
    const key = tgt.dataset.drop;
    const fromSlot = Object.keys(placed).find(k => placed[k] === ti);
    if (key === 'tray') {
      if (fromSlot != null) { delete placed[fromSlot]; tray.push({ c: lv.tiles[ti], i: ti }); H.sfx.drop(); draw(); }
      return;
    }
    const si = +key.slice(1);
    if (fix) {
      if (si !== lv.bad) { mistakes++; nope(tgt); say(H.t('letterFine')); return; }
      if (lv.tiles[ti] !== w[si]) { mistakes++; nope(tgt); say(H.t('letterNo')); return; }
      filled[si] = w[si]; tray = tray.filter(t => t.i !== ti); H.sfx.collect(); draw();
      $$('.gslot', game)[si].classList.add('right');
      return done();
    }
    if (!lv.holes.includes(si)) return;
    if (placed[si] != null) tray.push({ c: lv.tiles[placed[si]], i: placed[si] });
    if (fromSlot != null) delete placed[fromSlot]; else tray = tray.filter(t => t.i !== ti);
    placed[si] = ti; H.sfx.drop(); draw();
    if (lv.holes.every(h => placed[h] != null)) {
      const bad = lv.holes.filter(h => lv.tiles[placed[h]] !== w[h]);
      if (!bad.length) { lv.holes.forEach(h => $$('.gslot', game)[h].classList.add('right')); return done(); }
      mistakes++;
      bad.forEach(h => { tray.push({ c: lv.tiles[placed[h]], i: placed[h] }); delete placed[h]; });
      draw(); bad.forEach(h => $$('.gslot', game)[h].classList.add('wrong'));
      H.sfx.oops(); say(H.t('lettersWrong', { n: bad.length }));
    }
  });
  setTimeout(() => H.speakEn(w), 2600);
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const w = lv.word;
  if (lv.mode === 'fix') {
    const diff = [...w].filter((c, i) => lv.shown[i] !== c).length;
    if (diff !== 1 || lv.shown[lv.bad] === w[lv.bad] || !lv.tiles.includes(w[lv.bad])) return bad(id, 'chữ sai không đúng');
    return `sửa chữ: ${lv.shown} → ${w}`;
  }
  const need = lv.holes.map(i => w[i]).sort().join('');
  const have = [...lv.tiles];
  for (const c of need) { const i = have.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ để điền'); have.splice(i, 1); }
  return `đoán chữ (${lv.mode}): ${[...w].map((c, i) => (lv.holes.includes(i) ? '_' : c)).join('')} = ${w}  thẻ ${lv.tiles.join('')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  letterFine: ['Chữ đó đúng rồi, tìm chữ khác nhé.', 'That letter is fine, look for another one.'],
  letterNo: ['Chưa phải chữ này. Bấm 🔊 nghe lại.', 'Not that letter. Press 🔊 to listen again.'],
  lettersWrong: ['Có {n} chữ chưa đúng, thử lại nhé.', '{n} letter(s) are not right, try again.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* guess */
.g-pic { display: flex; align-items: center; gap: .6rem; }
.g-pic .w-emoji { font-size: 4rem; }
.g-slots { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; }
.gslot { width: 3.3rem; height: 3.8rem; border-bottom: 5px solid var(--primary); display: grid; place-items: center; font-size: 2rem; font-weight: 900; background: color-mix(in srgb, var(--primary) 8%, transparent); border-radius: .5rem .5rem 0 0; }
.gslot.fixed { border-bottom-color: var(--line); background: transparent; }
.gslot.right { border-bottom-color: #22c55e; color: #15803d; }
.gslot.wrong { border-bottom-color: var(--bad); }
@media (max-width: 520px) {
  .gslot { width: 2.7rem; height: 3.3rem; font-size: 1.7rem; }
}
`;

export default { kind: 'guess', icon: '🔤', gen: genGuess, screen: guess, check, text, css };
