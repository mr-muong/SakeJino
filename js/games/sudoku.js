// Mini-game 'sudoku'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $$, dragDrop, frame, starsFrom, pair } from './kit.js';

// ───────── sudoku 4×4 with pictures ─────────
const SUDO_SETS = [['🍎', '🍌', '🍇', '🍊'], ['🐶', '🐱', '🐰', '🐻'], ['🔴', '🔵', '🟡', '🟢'], ['🚗', '🚲', '✈️', '🚀'], ['☀️', '🌙', '⭐', '☁️']];
export function sudokuCount(grid, limit = 2) { // number of solutions (stops at limit); grid cells 0..3 or null
  const g = grid.map(r => [...r]);
  let count = 0;
  const ok = (y, x, v) => {
    for (let i = 0; i < 4; i++) if (g[y][i] === v || g[i][x] === v) return false;
    const by = y - (y % 2), bx = x - (x % 2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (g[by + i][bx + j] === v) return false;
    return true;
  };
  const go = () => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      if (g[y][x] != null) continue;
      for (let v = 0; v < 4; v++) if (ok(y, x, v)) { g[y][x] = v; go(); g[y][x] = null; if (count >= limit) return; }
      return;
    }
    count++;
  };
  go();
  return count;
}
function genSudoku(def, r) {
  const g = def.gen;
  const base = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
  const sym = r.shuffle([0, 1, 2, 3]);
  const band = r.shuffle([0, 1]), stack = r.shuffle([0, 1]);
  const rowOrder = band.flatMap(b => r.shuffle([b * 2, b * 2 + 1])), colOrder = stack.flatMap(b => r.shuffle([b * 2, b * 2 + 1]));
  const sol = rowOrder.map(y => colOrder.map(x => sym[base[y][x]]));
  const puzzle = sol.map(row => [...row]);
  let blanks = 0;
  for (const [y, x] of r.shuffle(sol.flatMap((row, y) => row.map((_, x) => [y, x])))) {
    if (blanks >= (g.blanks || 6)) break;
    const keep = puzzle[y][x];
    puzzle[y][x] = null;
    if (sudokuCount(puzzle) === 1) blanks++; else puzzle[y][x] = keep;
  }
  if (blanks < (g.blanks || 6)) return null;
  const set = r.pick(SUDO_SETS);
  return {
    kind: 'sudoku', sol, puzzle, set, blanks,
    say: pair('Ô số bí ẩn 4×4: mỗi HÀNG, mỗi CỘT và mỗi Ô VUÔNG 2×2 phải có đủ 4 hình, không hình nào lặp lại. Kéo hình vào ô trống.',
      'Mystery square 4×4: every ROW, every COLUMN and every 2×2 BOX must have all 4 pictures, none repeated. Drag pictures into the empty cells.'),
    hints: [pair('Tìm hàng hoặc cột chỉ còn thiếu MỘT hình: đó là hình chưa có mặt.', 'Find a row or column missing just ONE picture: it is the one not there yet.'),
      pair('Một ô phải khác mọi hình trong hàng, cột và ô vuông 2×2 của nó.', 'A cell must differ from everything in its row, column and 2×2 box.')],
  };
}

// ───────── Sudoku 4×4 ─────────
function sudoku(def, lv, H) {
  let mistakes = 0, left = lv.blanks;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="sudo">${lv.puzzle.map((row, y) => row.map((v, x) => `<span class="scell ${x % 2 ? 'r' : ''} ${y % 2 ? 'b' : ''} ${v == null ? 'empty' : 'given'}" ${v == null ? `data-drop="${y},${x}"` : ''}>${v == null ? '' : lv.set[v]}</span>`).join('')).join('')}</div>
    <div class="tray">${lv.set.map((e, k) => `<span class="tile pic" data-drag="${k}">${e}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const [y, x] = tgt.dataset.drop.split(',').map(Number), v = +el.dataset.drag;
    if (lv.sol[y][x] !== v) {
      mistakes++; nope(tgt);
      const row = lv.puzzle[y].includes(v) || $$('.scell', game).slice(y * 4, y * 4 + 4).some(c => c.textContent === lv.set[v]);
      say(H.t(row ? 'sudoRow' : 'sudoNo', { e: lv.set[v] }));
      return;
    }
    tgt.textContent = lv.set[v]; tgt.classList.remove('empty'); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sudoDone')}</p>`, H.t('sudoDone'));
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const ok = g => g.every(r => new Set(r).size === 4) && [0, 1, 2, 3].every(x => new Set(g.map(r => r[x])).size === 4)
    && [0, 2].every(by => [0, 2].every(bx => new Set([g[by][bx], g[by][bx + 1], g[by + 1][bx], g[by + 1][bx + 1]]).size === 4));
  if (!ok(lv.sol)) return bad(id, 'lời giải sai luật');
  if (sudokuCount(lv.puzzle) !== 1) return bad(id, 'không duy nhất một lời giải');
  return `ô số 4×4: ${lv.blanks} ô trống`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  sudoNo: ['{e} không hợp ở đây: kiểm tra lại cột và ô vuông 2×2.', '{e} does not fit here: check the column and the 2×2 box.'],
  sudoRow: ['Hàng này đã có {e} rồi!', 'This row already has {e}!'],
  sudoDone: ['Giải xong ô số bí ẩn! Mỗi hàng, cột và ô vuông đều đủ 4 hình.', 'Mystery square solved! Every row, column and box has all 4 pictures.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* sudoku */
.sudo { display: grid; grid-template-columns: repeat(4, 1fr); width: min(100%, 20rem); margin: 0 auto; border: 3px solid var(--ink); border-radius: .8rem; overflow: hidden; }
.scell { aspect-ratio: 1; display: grid; place-items: center; font-size: 2rem; background: var(--card); border: 1px solid var(--line); }
.scell.r { border-right: 3px solid var(--ink); }
.scell:nth-child(4n) { border-right: 0; }
.scell.b { border-bottom: 3px solid var(--ink); }
.scell:nth-child(n+13) { border-bottom: 0; }
.scell.given { background: color-mix(in srgb, var(--accent) 10%, var(--card)); }
.scell.empty { background: repeating-linear-gradient(45deg, transparent 0 6px, color-mix(in srgb, var(--accent) 7%, transparent) 6px 12px); }
.scell.right { animation: paint-in .3s ease-out; }
`;

export default { kind: 'sudoku', icon: '🔲', gen: genSudoku, screen: sudoku, check, text, css };
