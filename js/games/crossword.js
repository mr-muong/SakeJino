// Mini-game 'crossword'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, pair } from './kit.js';
import { wordPool } from '../words.js';

// ───────── crossword: two English words that share a letter ─────────
function genCrossword(def, r, opts) {
  const pool = [...new Map(wordPool(opts.unit || 0).filter(w => /^[a-z]{3,6}$/.test(w.en)).map(w => [w.en, w])).values()];
const g3 = Math.abs(opts.unit || 0) >= 100;   // grade 3: other words come from book 3 too
  const pool2 = [...new Map(wordPool(g3 && opts.unit > 0 ? opts.unit : g3 ? 120 : 0).filter(w => /^[a-z]{3,6}$/.test(w.en)).map(w => [w.en, w])).values()];
  const a = r.pick(pool);
  const cands = r.shuffle(pool2.filter(b => b.emoji !== a.emoji && !a.en.includes(b.en) && !b.en.includes(a.en)));
  for (const b of cands) {
    const pairs = [];
    [...a.en].forEach((c, i) => [...b.en].forEach((d, j) => { if (c === d) pairs.push([i, j]); }));
    if (!pairs.length) continue;
    const [i, j] = r.pick(pairs);
    // a across at row j, starting col 0; b down at col i, starting row 0
    const w = Math.max(a.en.length, i + 1), h = b.en.length;
    const cells = {};
    [...a.en].forEach((c, x) => { cells[`${x},${j}`] = c; });
    [...b.en].forEach((c, y) => { cells[`${i},${y}`] = c; });
    const keys = Object.keys(cells);
    const shown = [`${i},${j}`]; // the shared letter is given
    const need = keys.filter(k => !shown.includes(k)).map(k => cells[k]);
    const decoys = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !need.includes(c))).slice(0, 2);
    return {
      kind: 'crossword', w, h, cells, shown, across: { ...a, x: 0, y: j }, down: { ...b, x: i, y: 0 },
      tray: r.shuffle([...need, ...decoys]),
      say: pair('Ô chữ tiếng Anh: một từ đi NGANG, một từ đi DỌC, hai từ chung một chữ cái. Nhìn hình gợi ý rồi kéo chữ vào ô.',
        'English crossword: one word goes ACROSS, one goes DOWN, and they share one letter. Look at the picture clues and drag letters into the boxes.'),
      hints: [pair('Ngang: [a] = [av]. Dọc: [b] = [bv].', 'Across: [a] = [av]. Down: [b] = [bv].', { a: a.emoji, av: a.vi, b: b.emoji, bv: b.vi }),
        pair('Hai từ là [A] và [B].', 'The words are [A] and [B].', { A: a.en.toUpperCase(), B: b.en.toUpperCase() })],
    };
  }
  return null;
}

// ───────── Crossword ─────────
function crossword(def, lv, H) {
  let mistakes = 0;
  const cell = (x, y) => { const k = `${x},${y}`; const c = lv.cells[k]; if (!c) return '<span class="xc void"></span>';
    if (lv.shown.includes(k)) return `<span class="xc given">${c.toUpperCase()}</span>`;
    const clue = k === `${lv.across.x},${lv.across.y}` ? `<i class="clue">1</i>` : k === `${lv.down.x},${lv.down.y}` ? `<i class="clue">2</i>` : '';
    return `<span class="xc" data-drop="${k}">${clue}</span>`; };
  const { game, say, nope } = frame(def, lv, H, `
    <div class="xclues"><button class="btn small" data-w="a">1 ➡️ ${lv.across.emoji}</button><button class="btn small" data-w="d">2 ⬇️ ${lv.down.emoji}</button></div>
    <div class="xgrid" style="--w:${lv.w}">${Array.from({ length: lv.h }, (_, y) => Array.from({ length: lv.w }, (_, x) => cell(x, y)).join('')).join('')}</div>
    <div class="tray">${lv.tray.map((c, k) => `<span class="tile" data-drag="${k}">${c.toUpperCase()}</span>`).join('')}</div>`);
  $$('[data-w]', game).forEach(b => b.onclick = () => { const w = b.dataset.w === 'a' ? lv.across : lv.down; if (!H.speakEn(w.en, { force: true })) H.toast(w.vi); });
  let left = $$('[data-drop]', game).length;
  const wordDone = w => [...w.en].every((_, i) => { const k = w === lv.across ? `${w.x + i},${w.y}` : `${w.x},${w.y + i}`; return lv.shown.includes(k) || $(`[data-k="${k}"]`, game); });
  return dragDrop(game, (el, tgt) => {
    const k = tgt.dataset.drop, ch = lv.tray[+el.dataset.drag];
    if (lv.cells[k] !== ch) { mistakes++; nope(tgt); say(H.t('xNo', { c: ch.toUpperCase() })); return; }
    tgt.innerHTML = ch.toUpperCase(); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); tgt.dataset.k = k; el.remove(); H.sfx.collect(); say('', 'good', false);
    for (const w of [lv.across, lv.down]) if (!w.done && wordDone(w)) { w.done = true; H.speakEn(w.en); H.logResult('w', w.en, mistakes === 0); say(`${w.emoji} ${w.en.toUpperCase()} = ${w.vi}`, 'good', false); }
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${lv.across.emoji} <b>${lv.across.en}</b> · ${lv.down.emoji} <b>${lv.down.en}</b></p>`, H.t('xDone'));
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const { across: a, down: d, cells } = lv;
  if ([...a.en].some((c, i) => cells[`${a.x + i},${a.y}`] !== c) || [...d.en].some((c, i) => cells[`${d.x},${d.y + i}`] !== c)) return bad(id, 'ô chữ lệch');
  const need = Object.keys(cells).filter(k => !lv.shown.includes(k)).map(k => cells[k]);
  const tray = [...lv.tray];
  for (const c of need) { const i = tray.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ'); tray.splice(i, 1); }
  return `ô chữ: ${a.en} / ${d.en}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  xNo: ['Chữ {c} không nằm ở ô này.', 'The letter {c} does not go in this box.'],
  xDone: ['Giải xong ô chữ!', 'Crossword done!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* crossword */
.xclues { display: flex; gap: .5rem; justify-content: center; }
.xgrid { display: grid; grid-template-columns: repeat(var(--w), 3rem); gap: 4px; justify-content: center; margin: .8rem 0; }
.xc { position: relative; height: 3rem; display: grid; place-items: center; font-weight: 900; font-size: 1.4rem; border-radius: .4rem; background: var(--card); border: 2px solid var(--ink); }
.xc.void { background: transparent; border: 0; }
.xc.given { background: color-mix(in srgb, var(--primary) 35%, var(--card)); }
.xc.right { background: color-mix(in srgb, var(--good) 22%, var(--card)); }
.xc .clue { position: absolute; top: 1px; left: 4px; font-size: .6rem; font-style: normal; color: var(--muted); }
@media (max-width: 520px) {
  .xgrid { grid-template-columns: repeat(var(--w), 2.5rem); }
  .xc { height: 2.5rem; }
}
`;

export default { kind: 'crossword', icon: '✏️', gen: genCrossword, screen: crossword, check, text, css };
