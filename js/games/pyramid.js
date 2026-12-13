// Mini-game 'pyramid'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { dragDrop, frame, starsFrom, pair } from './kit.js';
import { inRange } from './shared.js';

// ═════════ Zone 6 (Creator Peak) ═════════

// ───────── pyramid: each brick is the sum of the two under it ─────────
// rows[0] is the bottom row. `holes` are [row, col] to fill. Always solvable step by step (unique).
export function pyramidSolve(rows, holes) {
  const known = rows.map((r, i) => r.map((_, j) => !holes.some(([a, b]) => a === i && b === j)));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i + 1].length; j++) {
      const k = [known[i][j], known[i][j + 1], known[i + 1][j]];
      if (k.filter(Boolean).length === 2) { known[i][j] = known[i][j + 1] = known[i + 1][j] = true; changed = true; }
    }
  }
  return known.every(r => r.every(Boolean));
}
function genPyramid(def, r) {
  const g = def.gen, n = g.rows || 3;
  const bottom = Array.from({ length: n }, () => r.int(g.lo || 2, g.hi || 15));
  const rows = [bottom];
  while (rows.at(-1).length > 1) { const p = rows.at(-1); rows.push(p.slice(1).map((v, i) => p[i] + v)); }
  if (rows.at(-1)[0] > 100) return null;
  const cells = rows.flatMap((row, i) => row.map((_, j) => [i, j]));
  const holes = r.shuffle(cells.filter(([i]) => g.bottomHoles || i > 0)).slice(0, g.holes || 3);
  if (!pyramidSolve(rows, holes)) return null;
  const vals = holes.map(([i, j]) => rows[i][j]);
  const decoys = r.shuffle([vals[0] + 1, vals[0] - 1, vals.at(-1) + 10, vals.at(-1) - 2].filter(v => v > 0 && !vals.includes(v))).slice(0, 2);
  const v = { a: rows[0][0], b: rows[0][1], c: rows[0][0] + rows[0][1] };
  return {
    kind: 'pyramid', rows, holes, tray: r.shuffle([...vals, ...decoys]), expr: `pyramid ${rows.map(x => x.join(' ')).join(' / ')}`,
    say: pair('Tháp số: mỗi viên gạch bằng TỔNG hai viên ngay dưới nó. Kéo số đúng vào các viên còn trống.',
      'Number pyramid: each brick is the SUM of the two bricks under it. Drag the right numbers into the empty bricks.', v),
    hints: [pair('Ví dụ: hai viên dưới là [a] và [b] thì viên trên là [a] + [b] = [c].', 'For example: [a] and [b] under it make [a] + [b] = [c].', v),
      pair('Nếu biết viên trên và một viên dưới, lấy viên trên trừ đi viên dưới.', 'If you know the top brick and one under it, take the top minus the one you know.', v)],
  };
}

// ═════════ Zone 6 ═════════

// ───────── Number pyramid ─────────
function pyramid(def, lv, H) {
  let mistakes = 0, left = lv.holes.length;
  const isHole = (i, j) => lv.holes.some(([a, b]) => a === i && b === j);
  const rowsTop = [...lv.rows.keys()].reverse();
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pyr">${rowsTop.map(i => `<div class="pyr-row">${lv.rows[i].map((v, j) => (isHole(i, j)
      ? `<span class="brick hole" data-drop="${i},${j}">?</span>` : `<span class="brick">${v}</span>`)).join('')}</div>`).join('')}</div>
    <div class="tray">${lv.tray.map((n, k) => `<span class="chip-num" data-drag="${k}">${n}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const [i, j] = tgt.dataset.drop.split(',').map(Number), n = lv.tray[+el.dataset.drag];
    const want = lv.rows[i][j];
    if (n !== want) {
      mistakes++; nope(tgt);
      const below = i > 0 ? `${lv.rows[i - 1][j]} + ${lv.rows[i - 1][j + 1]}` : null;
      say(H.t('pyrNo', { n }) + (below && !isHole(i - 1, j) && !isHole(i - 1, j + 1) ? ` ${below} = ?` : ''));
      H.logResult('m', below ? `${below} = ${want}` : lv.expr, false);
      return;
    }
    tgt.textContent = n; tgt.classList.remove('hole'); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) {
      H.logResult('m', lv.expr, mistakes === 0);
      H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('pyrDone', { top: lv.rows.at(-1)[0] })}</p>`, H.t('pyrDone', { top: lv.rows.at(-1)[0] }));
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (let i = 1; i < lv.rows.length; i++) lv.rows[i].forEach((v, j) => { if (v !== lv.rows[i - 1][j] + lv.rows[i - 1][j + 1]) throw new Error('tháp cộng sai'); });
  if (lv.rows.flat().some(v => !inRange(v) || v <= 0)) return bad(id, 'số ngoài 1–100');
  if (!pyramidSolve(lv.rows, lv.holes)) return bad(id, 'tháp không suy ra được');
  if (lv.holes.some(([i, j]) => !lv.tray.includes(lv.rows[i][j]))) return bad(id, 'thiếu thẻ');
  return `tháp: ${[...lv.rows].reverse().map(r => r.join(' ')).join(' / ')}  trống ${lv.holes.length}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  pyrNo: ['{n} chưa đúng ở viên này.', '{n} is not right for this brick.'],
  pyrDone: ['Xây xong tháp số! Đỉnh tháp là {top}.', 'Pyramid built! The top is {top}.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* pyramid */
.pyr { display: grid; gap: .3rem; justify-items: center; }
.pyr-row { display: flex; gap: .3rem; }
.brick { min-width: 3.6rem; height: 2.8rem; display: grid; place-items: center; font-weight: 800; font-size: 1.3rem; border-radius: .6rem;
  background: linear-gradient(180deg, #fde68a, #f59e0b); color: #3b2300; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, .15); }
.brick.hole { background: transparent; border: 2px dashed var(--accent); color: var(--muted); box-shadow: none; }
.brick.right { background: linear-gradient(180deg, #a7f3d0, #10b981); color: #053b2a; }
@media (max-width: 520px) {
  .brick { min-width: 2.8rem; height: 2.4rem; font-size: 1.1rem; }
}
`;

export default { kind: 'pyramid', icon: '🔺', gen: genPyramid, screen: pyramid, check, text, css };
