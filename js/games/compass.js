// Mini-game 'compass': hear "Go north 2, go east 3" in English and tap where you end up.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, frame, starsFrom, rounds, gridHtml, pair } from './kit.js';
import { cellName } from './shared.js';

// ───────── Compass directions (English) ─────────
export function compass(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="cp-top"><span class="cp-rose" aria-hidden="true"><b class="n">N</b><b class="e">E</b><b class="s">S</b><b class="w">W</b>🧭</span>
      <p class="cp-text"></p><button class="btn icon" data-act="hearen" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="cg-wrap"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Bé đi đúng đường rồi!', 'You followed the directions!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  const hear = () => { const rd = lv.rounds[R.i]; if (rd && !H.speakEn(rd.text, { force: true })) H.toast(H.t('noVoice')); };
  function draw(i) {
    const rd = lv.rounds[i];
    $('.cp-text', game).textContent = rd.text;
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => (x === rd.start.x && y === rd.start.y ? '<span class="cg-pic">🧒</span>' : ''));
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
    setTimeout(() => { if (game.isConnected && R.i === i) hear(); }, i ? 300 : 2800);
  }
  $('[data-act="hearen"]', game).onclick = hear;
  draw(0);
  game.addEventListener('click', e => {
    const c = e.target.closest('.cg-cell');
    if (!c || busy) return;
    const rd = lv.rounds[R.i];
    if (+c.dataset.x !== rd.end.x || +c.dataset.y !== rd.end.y) {
      mistakes++; H.logResult('w', rd.text, false); nope(c);
      say(H.tr(['Chưa đúng. Đi từng chặng một từ chỗ 🧒: north lên, south xuống, east sang phải, west sang trái.', 'Not quite. One part at a time from 🧒: north up, south down, east right, west left.']));
      return;
    }
    H.logResult('w', rd.text, true); busy = true; H.sfx.collect();
    // show the path
    let x = rd.start.x, y = rd.start.y;
    const cells = $$('.cg-cell', game);
    const DIR = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    for (const [d, m] of rd.moves) for (let k = 0; k < m; k++) { x += DIR[d][0]; y += DIR[d][1]; cells[y * lv.w + x]?.classList.add('trail'); }
    c.classList.add('hit'); c.textContent = '🏁';
    say(`✅ ${rd.label}`, 'good', false);
    R.next(1600);
  });
  return () => {};
}

// ───────── compass (English directions) ─────────
export const COMPASS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five'];

function genCompass(def, r) {
  const g = def.gen;
  const w = g.w || 6, h = g.h || 6;
  const n = g.rounds || 3;
  const rounds = [];
  for (let i = 0; i < n; i++) {
    const steps = (g.moves || [2, 2, 3])[i] || 2;
    let ok = false, sx, sy, moves, x, y;
    for (let t = 0; t < 100 && !ok; t++) {
      sx = r.int(0, w - 1); sy = r.int(0, h - 1); x = sx; y = sy; moves = []; ok = true;
      let last = null;
      for (let k = 0; k < steps; k++) {
        const dirs = Object.keys(COMPASS).filter(d => d !== last && !(last && COMPASS[d][0] === -COMPASS[last][0] && COMPASS[d][1] === -COMPASS[last][1]));
        const d = r.pick(dirs), m = r.int(1, g.maxStep || 3);
        const nx = x + COMPASS[d][0] * m, ny = y + COMPASS[d][1] * m;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) { ok = false; break; }
        x = nx; y = ny; moves.push([d, m]); last = d;
      }
      if (ok && x === sx && y === sy) ok = false;
    }
    if (!ok) return null;
    const text = moves.map(([d, m], k) => `${k ? 'go' : 'Go'} ${d} ${NUM_EN[m]}`).join(', ') + '.';
    rounds.push({ start: { x: sx, y: sy }, end: { x, y }, moves, text, label: cellName(x, y, h) });
  }
  return {
    kind: 'compass', w, h, rounds, expr: rounds.map(x => x.text).join(' | '),
    say: pair('Nghe (🔊) và đọc lời chỉ đường bằng tiếng Anh, rồi chạm vào ô mà bạn nhỏ sẽ tới. north = lên (bắc), south = xuống (nam), east = sang phải (đông), west = sang trái (tây).',
      'Listen (🔊) and read the English directions, then tap the square the child ends on. north = up, south = down, east = right, west = left.'),
    hints: [pair('Làm từng chặng một: dùng ngón tay đi theo từng bước trên lưới.', 'One part at a time: walk it with your finger on the grid.'),
      pair('Nhìn la bàn ở góc: N (north) chỉ lên trên, E (east) chỉ sang phải.', 'Look at the compass: N (north) points up, E (east) points right.')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    let x = rd.start.x, y = rd.start.y;
    for (const [d, m] of rd.moves) { x += COMPASS[d][0] * m; y += COMPASS[d][1] * m; if (x < 0 || y < 0 || x >= lv.w || y >= lv.h) return bad(id, 'đi ra ngoài lưới'); }
    if (x !== rd.end.x || y !== rd.end.y || (x === rd.start.x && y === rd.start.y)) return bad(id, 'đích sai');
  }
  return `chỉ đường: ${lv.expr}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.cgrid .cg-cell.trail { background: color-mix(in srgb, #facc15 55%, var(--card)); }
.cp-top { display: flex; align-items: center; justify-content: center; gap: .8rem; margin-bottom: .8rem; flex-wrap: wrap; }
.cp-text { font-size: clamp(1.15rem, 4.2vw, 1.6rem); font-weight: 800; margin: 0; }
.cp-rose { position: relative; display: grid; place-items: center; width: 3.6rem; height: 3.6rem; font-size: 1.6rem; }
.cp-rose b { position: absolute; font-size: .75rem; color: var(--primary); }
.cp-rose .n { top: -4px; }
.cp-rose .s { bottom: -4px; }
.cp-rose .e { right: -2px; }
.cp-rose .w { left: -2px; }
`;

export default { kind: 'compass', icon: '🧭', gen: genCompass, screen: compass, check, css };
