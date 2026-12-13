// Mini-game 'gridword': tap the cells in the order given (B2, D4 …); their letters make a Vietnamese word.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, frame, starsFrom, rounds, gridHtml, pair } from './kit.js';
import { cellName } from './shared.js';

// ───────── Coordinate word hunt ─────────
export function gridword(def, lv, H) {
  let mistakes = 0, k = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<div class="gw-clues"></div><div class="gw-slots"></div><div class="cg-wrap"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.rounds.map(x => `${x.emoji} ${x.word}`).join(' · ')}</p>`, H.tr(['Tìm ra hết các từ rồi!', 'You found every word!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    k = 0;
    $('.gw-clues', game).innerHTML = rd.path.map((p, j) => `<span class="gw-clue ${j === 0 ? 'now' : ''}">${p.label}</span>`).join('<span class="oarrow">→</span>');
    $('.gw-slots', game).innerHTML = rd.path.map(() => '<i></i>').join('');
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => `<b>${rd.grid[y][x]}</b>`, 'letters');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    const c = e.target.closest('.cg-cell');
    if (!c || busy) return;
    const rd = lv.rounds[R.i], want = rd.path[k];
    const x = +c.dataset.x, y = +c.dataset.y;
    if (x !== want.x || y !== want.y) { mistakes++; nope(c); say(H.tr([`Đó là ô ${cellName(x, y, lv.h)}. Cần tìm ô ${want.label}.`, `That is ${cellName(x, y, lv.h)}. Look for ${want.label}.`])); return; }
    H.sfx.collect(); c.classList.add('hit');
    $$('.gw-slots i', game)[k].textContent = rd.grid[y][x];
    $$('.gw-clue', game)[k].classList.replace('now', 'done');
    k++;
    $$('.gw-clue', game)[k]?.classList.add('now');
    if (k === rd.path.length) {
      busy = true; H.logResult('v', rd.word, true);
      say(`✅ ${rd.emoji} <b>${rd.word}</b>`, 'good', false); H.speakVi(rd.word.toLowerCase());
      R.next(1600);
    }
  });
  return () => {};
}

// ───────── gridword ─────────
export const GRID_WORDS = [['CẦU', '🌉'], ['SÔNG', '🏞️'], ['TRĂNG', '🌙'], ['HOA', '🌸'], ['MÈO', '🐱'], ['GIÓ', '🌬️'], ['BIỂN', '🌊'], ['NÚI', '⛰️'],
  ['MƯA', '🌧️'], ['ĐƯỜNG', '🛣️'], ['THUYỀN', '⛵'], ['CÂY', '🌳'], ['SAO', '⭐'], ['LÚA', '🌾'], ['CÁ', '🐟'], ['ĐÈN', '💡'], ['VỞ', '📒'], ['BÚT', '🖊️']];
const FILL = 'ABCDEGHIKLMNOPQRSTUVXYĂÂĐÊÔƠƯ';

function genGridword(def, r) {
  const g = def.gen;
  const w = g.w || 5, h = g.h || 5;
  const words = r.shuffle(GRID_WORDS.filter(([wd]) => [...wd].length <= (g.maxLen || 5) && [...wd].length >= (g.minLen || 3))).slice(0, g.rounds || 3);
  if (words.length < (g.rounds || 3)) return null;
  const rounds = words.map(([word, emoji]) => {
    const letters = [...word];
    const cells = r.shuffle(Array.from({ length: w * h }, (_, i) => i)).slice(0, letters.length);
    const grid = Array.from({ length: h }, () => Array.from({ length: w }, () => r.pick([...FILL])));
    const path = cells.map((c, i) => { const x = c % w, y = Math.floor(c / w); grid[y][x] = letters[i]; return { x, y, label: cellName(x, y, h) }; });
    return { word, emoji, grid, path };
  });
  return {
    kind: 'gridword', w, h, rounds, expr: rounds.map(x => x.word).join(', '),
    say: pair('Chạm lần lượt vào các ô theo tên ô ở trên. Các chữ cái ghép lại thành một từ tiếng Việt. Đó là từ gì?',
      'Tap the squares in the order of the names above. Their letters make a Vietnamese word. What is it?'),
    hints: [pair('Chữ của cột trước (đọc trên đầu cột), số của hàng sau (đếm từ dưới lên).', 'Column letter first (on top), then the row number (counted from the bottom).'),
      pair('Nếu chạm nhầm, không sao: tìm lại cột rồi đến hàng.', 'Tapped the wrong one? No problem: find the column, then the row.')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (rd.path.map(p => rd.grid[p.y][p.x]).join('') !== rd.word) return bad(id, `chữ không khớp ${rd.word}`);
    if (new Set(rd.path.map(p => p.label)).size !== rd.path.length) return bad(id, 'ô trùng');
    if (rd.path.some(p => p.label !== cellName(p.x, p.y, lv.h))) return bad(id, 'tên ô sai');
  }
  return `ô chữ: ${lv.rounds.map(r => `${r.word}=${r.path.map(p => p.label).join('-')}`).join(', ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.gw-clues { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: .3rem; margin-bottom: .6rem; }
.gw-clue { padding: .2em .6em; border-radius: 10px; border: 2px solid var(--line); font-weight: 800; font-size: clamp(1rem, 3.6vw, 1.3rem); }
.gw-clue.now { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 15%, transparent); }
.gw-clue.done { opacity: .5; text-decoration: line-through; }
.gw-slots { display: flex; justify-content: center; gap: .35rem; margin-bottom: .8rem; }
.gw-slots i { width: 2.2em; height: 2.4em; border-bottom: 4px solid var(--primary); display: grid; place-items: center; font-style: normal; font-weight: 800; font-size: clamp(1.1rem, 4vw, 1.6rem); }
`;

export default { kind: 'gridword', icon: '🔠', gen: genGridword, screen: gridword, check, css };
