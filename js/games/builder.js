// Mini-game 'builder'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, frame, pair } from './kit.js';
import { shortestPath } from '../engine.js';

// ───────── builder: the kid designs a level ─────────
function genBuilder(def, r) {
  const g = def.gen;
  return {
    kind: 'builder', w: g.w || 6, h: g.h || 5, items: g.items || 3, minPath: g.minPath || 8, mode: g.mode || 'design',
    say: g.mode === 'challenge'
      ? pair('Đố Ba Mẹ! Thiết kế một màn thật khó: đặt điểm xuất phát 🚩, ít nhất [n] món cần nhặt và chướng ngại. Rồi bé phải tự giải được màn đó trước khi đố Ba Mẹ.',
        'Challenge your parents! Design a tricky level: a start 🚩, at least [n] things to collect and obstacles. You must solve it yourself before you can challenge them.', { n: g.items || 3 })
      : pair('Bé là người thiết kế! Chọn một loại ô ở dưới rồi chạm vào lưới để đặt: điểm xuất phát 🚩, ít nhất [n] món cần nhặt, đá và nước để chắn đường.',
        'You are the designer! Pick a tile below, then tap the grid to place it: a start 🚩, at least [n] things to collect, and rocks and water in the way.', { n: g.items || 3 }),
    hints: [pair('Đường đi phải dài ít nhất [m] bước, và phải đi tới được mọi món.', 'The path must be at least [m] steps long, and every item must be reachable.', { m: g.minPath || 8 }),
      pair('Đặt đá thành bức tường để đường đi phải vòng qua.', 'Put rocks in a wall so the path has to go around.')],
  };
}


// ───────── Level builder ─────────
const TOOLS = [['S', '🚩'], ['B', null], ['#', '🪨'], ['~', '💧'], ['.', '🧽']];
function builder(def, lv, H) {
  const grid = Array.from({ length: lv.h }, () => Array(lv.w).fill('.'));
  let tool = 'S';
  const face = c => (c === 'S' ? '🚩' : c === 'B' ? H.itemArt() : c === '#' ? '🪨' : c === '~' ? '💧' : '');
  const { game, say } = frame(def, lv, H, `
    <div class="bgrid" style="--w:${lv.w};--h:${lv.h}">${grid.map((row, y) => row.map((_, x) => `<button class="bc" data-x="${x}" data-y="${y}"></button>`).join('')).join('')}</div>
    <div class="tools">${TOOLS.map(([c, e]) => `<button class="tool ${c === tool ? 'on' : ''}" data-tool="${c}">${e || H.itemArt()}<small>${H.t('tool_' + ({ S: 'start', B: 'item', '#': 'rock', '~': 'water', '.': 'erase' })[c])}</small></button>`).join('')}</div>
    <div class="bstatus"></div>
    <div class="row center"><button class="btn" data-b="clear">🗑 ${H.t('clearAll')}</button><button class="btn primary" data-b="check">✅ ${H.t(lv.mode === 'challenge' ? 'tryMine' : 'checkMine')}</button></div>`, { hintCount: 2 });
  const cells = $$('.bc', game);
  const rows = () => grid.map(r => r.join(''));
  const stats = () => {
    const flat = grid.flat();
    const starts = flat.filter(c => c === 'S').length, items = flat.filter(c => c === 'B').length;
    const walls = flat.filter(c => c === '#' || c === '~').length;
    const path = starts === 1 && items ? shortestPath({ grid: rows(), tokens: {} }) : null;
    return { starts, items, walls, path };
  };
  const draw = () => {
    cells.forEach(b => { const c = grid[b.dataset.y][b.dataset.x]; b.innerHTML = face(c); b.className = `bc t-${c === '#' ? 'rock' : c === '~' ? 'water' : c === '.' ? 'empty' : c}`; });
    const s = stats();
    $('.bstatus', game).innerHTML = [
      `<span class="${s.starts === 1 ? 'ok' : ''}">🚩 ${s.starts}/1</span>`,
      `<span class="${s.items >= lv.items ? 'ok' : ''}">${H.itemArt()} ${s.items}/${lv.items}+</span>`,
      `<span class="${s.path && s.path.length >= lv.minPath ? 'ok' : ''}">👣 ${s.path ? s.path.length : '–'}/${lv.minPath}+</span>`,
    ].join('');
  };
  $$('.tool', game).forEach(b => b.onclick = () => { tool = b.dataset.tool; $$('.tool', game).forEach(x => x.classList.toggle('on', x === b)); H.sfx.tap(); });
  let painting = false;
  const paint = b => {
    if (!b) return;
    const x = +b.dataset.x, y = +b.dataset.y;
    if (grid[y][x] === tool) return;
    if (tool === 'S') grid.forEach(r => r.forEach((c, i) => { if (c === 'S') r[i] = '.'; }));
    if (tool === 'B' && grid.flat().filter(c => c === 'B').length >= 6) { say(H.t('tooManyItems'), 'warn'); return; }
    grid[y][x] = tool; H.sfx.drop(); draw();
  };
  const bg = $('.bgrid', game);
  bg.addEventListener('pointerdown', e => { const b = e.target.closest('.bc'); if (!b) return; painting = true; paint(b); });
  bg.addEventListener('pointermove', e => { if (!painting || tool === 'S') return; e.preventDefault(); paint(document.elementFromPoint(e.clientX, e.clientY)?.closest('.bc')); });
  const stopPaint = () => { painting = false; };
  window.addEventListener('pointerup', stopPaint);
  $('[data-b="clear"]', game).onclick = () => { grid.forEach(r => r.fill('.')); draw(); say('', 'good', false); };
  $('[data-b="check"]', game).onclick = () => {
    const s = stats();
    if (s.starts !== 1) return say(H.t('needStart'), 'warn');
    if (s.items < lv.items) return say(H.t('needItems', { n: lv.items }), 'warn');
    if (!s.path) return say(H.t('cantReach'), 'warn');
    if (s.path.length < lv.minPath) return say(H.t('tooShort', { n: s.path.length, m: lv.minPath }), 'warn');
    const turns = s.path.filter((m, i) => i && m !== s.path[i - 1]).length;
    const stars = s.path.length >= lv.minPath + 4 && s.walls >= 4 && turns >= 4 ? 3 : s.walls >= 2 ? 2 : 1;
    const id = H.saveCustom({ grid: rows(), from: lv.mode === 'challenge' ? def.id : null, stars });
    if (lv.mode === 'challenge') {
      H.toast(H.t('nowSolve'));
      location.hash = `#/tu-lam/${id}`;
      return;
    }
    H.win(def, stars, 0, `<p>${H.t('designDone', { n: s.path.length })}</p><a class="btn" href="#/tu-lam/${id}">▶ ${H.t('playMine')}</a>`, H.t('designDone', { n: s.path.length }));
  };
  draw();
  return () => window.removeEventListener('pointerup', stopPaint);
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  return `tự thiết kế ${lv.w}×${lv.h}, cần ${lv.items} món, đường ≥ ${lv.minPath}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  start: ['Bắt đầu phiêu lưu', 'Start the adventure'],
  clearAll: ['Xóa hết', 'Clear all'], checkMine: ['Kiểm tra màn', 'Check my level'], tryMine: ['Lưu và tự giải thử', 'Save and solve it'],
  needStart: ['Cần đặt đúng một điểm xuất phát 🚩.', 'Place exactly one start 🚩.'],
  needItems: ['Cần ít nhất {n} món để nhặt.', 'You need at least {n} things to collect.'],
  tooManyItems: ['Tối đa 6 món thôi nhé.', 'At most 6 items.'],
  cantReach: ['Có món bị chắn kín, không tới được. Mở một lối đi nhé!', 'Some item is walled in and cannot be reached. Open a path!'],
  tooShort: ['Đường đi mới {n} bước, cần ít nhất {m} bước. Thêm chướng ngại hoặc đặt món xa hơn.', 'The path is only {n} steps; it needs at least {m}. Add obstacles or put items further away.'],
  designDone: ['Màn của bé đã được lưu! Đường ngắn nhất dài {n} bước.', 'Your level is saved! The shortest path is {n} steps.'],
  playMine: ['Chơi thử màn này', 'Play my level'], nowSolve: ['Đã lưu! Giờ bé tự giải màn của mình nhé.', 'Saved! Now solve your own level.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* builder */
.bgrid { display: grid; grid-template-columns: repeat(var(--w), 1fr); width: min(100%, calc(var(--w) * 64px)); margin: 0 auto; gap: 3px; touch-action: none;
  padding: 3px; border-radius: 12px; background: color-mix(in srgb, var(--ink) 18%, transparent); }
.bc { aspect-ratio: 1; border: 0; border-radius: 8px; background: var(--ground-peak); font-size: 1.6rem; display: grid; place-items: center; padding: 0; cursor: pointer; }
.bc:nth-child(odd) { background: var(--ground-peak2); }
.bc .tile-art, .bc svg { width: 80%; height: 80%; }
.bc.t-rock { background: #94a3b8; }
.bc.t-water { background: #93c5fd; }
.bc.t-S { background: #fde68a; }
.tool { display: grid; justify-items: center; gap: .1rem; min-width: 4.2rem; padding: .35rem .4rem; border-radius: .8rem; border: 2px solid var(--line); background: var(--card); font-size: 1.5rem; cursor: pointer; font-family: inherit; color: inherit; }
.tool svg { width: 1.8rem; height: 1.8rem; }
.tool small { font-size: .7rem; font-weight: 700; }
.tool.on { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent); }
.bstatus { display: flex; gap: .8rem; justify-content: center; margin-top: .7rem; font-weight: 800; }
.bstatus span { padding: .15rem .6rem; border-radius: 99px; background: color-mix(in srgb, var(--bad) 14%, transparent); display: inline-flex; align-items: center; gap: .2rem; }
.bstatus span svg { width: 1.2rem; height: 1.2rem; }
.bstatus span.ok { background: color-mix(in srgb, var(--good) 22%, transparent); }
@media (max-width: 520px) {
  .tool { min-width: 3.4rem; }
}
.bc .tile-art, .tool .tile-art, .bstatus .tile-art { position: static; inset: auto; width: 80%; height: 80%; animation: none; }
.tool .tile-art { width: 1.8rem; height: 1.8rem; }
.bstatus .tile-art { width: 1.2rem; height: 1.2rem; }
`;

export default { kind: 'builder', icon: '🛠️', gen: genBuilder, screen: builder, check, text, css };
