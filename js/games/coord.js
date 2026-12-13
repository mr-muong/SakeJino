// Mini-game 'coord': tap the cell called "D2", or name the cell where a picture sits.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, frame, starsFrom, rounds, gridHtml, pair } from './kit.js';
import { COLS, cellName } from './shared.js';

// ───────── Coordinates ─────────
export function coord(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<p class="cg-ask"></p><div class="cg-wrap"></div><div class="row center cg-opts"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Bé đọc tọa độ giỏi quá!', 'You read coordinates like a map maker!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => (rd.mode === 'name' && x === rd.x && y === rd.y ? `<span class="cg-pic">${rd.emoji}</span>` : ''));
    $('.cg-ask', game).innerHTML = rd.mode === 'find' ? H.tr([`Chạm vào ô <b class="cg-name">${rd.label}</b>`, `Tap square <b class="cg-name">${rd.label}</b>`])
      : H.tr([`${rd.emoji} đang ở ô nào?`, `Which square is ${rd.emoji} on?`]);
    $('.cg-opts', game).innerHTML = rd.mode === 'name' ? rd.options.map(o => `<button class="btn big cg-opt" data-o="${o}">${o}</button>`).join('') : '';
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    if (busy) return;
    const rd = lv.rounds[R.i];
    const c = e.target.closest('.cg-cell'), o = e.target.closest('.cg-opt');
    if (rd.mode === 'find' && c) {
      const x = +c.dataset.x, y = +c.dataset.y;
      if (x !== rd.x || y !== rd.y) { mistakes++; H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, false); nope(c); say(H.tr([`Đó là ô ${cellName(x, y, lv.h)}. Tìm cột ${rd.label[0]} trước nhé.`, `That is ${cellName(x, y, lv.h)}. Find column ${rd.label[0]} first.`])); return; }
      c.classList.add('hit'); c.textContent = '⭐';
    } else if (rd.mode === 'name' && o) {
      if (o.dataset.o !== rd.label) { mistakes++; H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, false); nope(o); o.disabled = true; say(H.tr(['Chưa đúng. Chữ của cột trước, số của hàng (đếm từ dưới lên) sau.', 'Not quite. Column letter first, then the row number (from the bottom).'])); return; }
      o.classList.add('ok');
    } else return;
    H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, true);
    busy = true; H.sfx.collect(); say(`✅ ${rd.label}`, 'good', false);
    R.next();
  });
  return () => {};
}

const PICS = ['🐸', '🦋', '🍄', '🐞', '🌼', '🐢', '🍓', '🐝', '🦆', '🐌', '🍎', '🐿️'];

// ───────── coord ─────────
function genCoord(def, r) {
  const g = def.gen;
  const w = g.w || 6, h = g.h || 6;
  const n = g.rounds || 4;
  const rounds = [];
  const used = new Set();
  for (let i = 0; i < n; i++) {
    let x, y;
    do { x = r.int(0, w - 1); y = r.int(0, h - 1); } while (used.has(`${x},${y}`));
    used.add(`${x},${y}`);
    const label = cellName(x, y, h);
    const mode = (g.modes || ['find', 'name'])[i % (g.modes || ['find', 'name']).length];
    const rd = { mode, x, y, label, emoji: r.pick(PICS) };
    if (mode === 'name') {
      // the usual mix-ups: row counted from the top, letter and number swapped, a neighbour
      const wrong = new Set();
      const flipRow = cellName(x, h - 1 - y, h);
      if (flipRow !== label) wrong.add(flipRow);
      const row = h - y; // letter and number swapped: C4 -> D3
      if (row - 1 < w && x + 1 <= h) { const t = `${COLS[row - 1]}${x + 1}`; if (t !== label) wrong.add(t); }
      for (const [dx, dy] of r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) {
        if (wrong.size >= 3) break;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) wrong.add(cellName(nx, ny, h));
      }
      rd.options = r.shuffle([label, ...[...wrong].filter(t => t !== label).slice(0, 3)]);
    }
    rounds.push(rd);
  }
  return {
    kind: 'coord', w, h, rounds, expr: rounds.map(x => x.label).join(', '),
    say: pair('Mỗi ô có tên: chữ của CỘT (A, B, C… từ trái sang) rồi số của HÀNG (1, 2, 3… từ dưới lên). Làm theo yêu cầu ở mỗi lượt.',
      'Every square has a name: the COLUMN letter (A, B, C… left to right), then the ROW number (1, 2, 3… bottom to top). Do what each turn asks.'),
    hints: [pair('Đọc chữ trước: dò theo cột từ trên chữ đó xuống. Rồi đọc số: dò theo hàng từ số đó sang ngang. Chỗ hai đường gặp nhau là ô cần tìm.',
      'Letter first: follow that column. Then the number: follow that row across. Where they meet is the square.'),
    pair('Hàng 1 nằm DƯỚI CÙNG, không phải trên cùng.', 'Row 1 is at the BOTTOM, not the top.')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (rd.label !== cellName(rd.x, rd.y, lv.h) || rd.x < 0 || rd.x >= lv.w || rd.y < 0 || rd.y >= lv.h) return bad(id, 'tên ô sai');
    if (rd.mode === 'name' && (rd.options.filter(o => o === rd.label).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.length < 3)) return bad(id, `lựa chọn sai ${rd.options}`);
  }
  return `tọa độ: ${lv.rounds.map(r => `${r.mode} ${r.label}${r.options ? ` [${r.options}]` : ''}`).join(', ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.cg-ask { text-align: center; font-size: clamp(1.2rem, 4.4vw, 1.6rem); font-weight: 800; margin: .3rem 0 .8rem; }
.cg-name { color: var(--primary); font-size: 1.2em; }
.cg-opts { gap: .6rem; margin-top: .8rem; flex-wrap: wrap; }
`;

export default { kind: 'coord', icon: '📍', gen: genCoord, screen: coord, check, css };
