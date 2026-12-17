// Door 2 · 🎨 Drawing talent: colour by number, finish the mirror half, copy a picture, and a free drawing board.
// Pictures are small pixel grids (our own), so every level is checked cell by cell and gives stars like the other levels.
// Stars are kept as state.stars['art-<level>'].
import { state, recordWin } from '../store.js';
import { t, tr, addText } from '../i18n.js';
import { sfx, speak } from '../sound.js';
import * as art from '../art.js';
import { ask } from '../dialog.js';

addText({
  artTitle: ['Vẽ', 'Drawing'],
  artAsk: ['Hôm nay bé muốn vẽ gì?', 'What do you want to draw today?'],
  artNum: ['Tô màu theo số', 'Colour by number'],
  artNumSub: ['Mỗi số là một màu', 'Each number is a colour'],
  artNumSay: ['Chọn màu có số giống trong ô, rồi tô vào ô đó.', 'Pick the colour with the number in the square, then colour it.'],
  artMirror: ['Vẽ đối xứng', 'Mirror drawing'],
  artMirrorSub: ['Vẽ nốt nửa bên phải', 'Finish the right half'],
  artMirrorSay: ['Vẽ nửa bên phải giống hệt nửa bên trái, như soi gương.', 'Draw the right half just like the left half, like a mirror.'],
  artCopy: ['Chép tranh', 'Copy the picture'],
  artCopySub: ['Nhìn mẫu, vẽ lại', 'Look and draw it again'],
  artCopySay: ['Nhìn tranh mẫu, đếm ô rồi tô lại cho giống.', 'Look at the picture, count the squares and draw it the same.'],
  artFree: ['Bảng vẽ tự do', 'Free drawing board'],
  artFreeSub: ['Vẽ gì cũng được', 'Draw anything'],
  artModel: ['Tranh mẫu', 'The picture'],
  artErase: ['Tẩy', 'Eraser'],
  artClear: ['Xoá hết', 'Clear all'],
  artClearAsk: ['Xoá hết tranh để vẽ lại?', 'Clear the picture and start again?'],
  artSlips: ['Tô nhầm: {n} ô', 'Wrong squares: {n}'],
  artLeft: ['Còn {n} ô', '{n} squares left'],
  artDone: ['Đẹp quá!', 'Beautiful!'],
  artAgain: ['Vẽ lại', 'Draw again'],
  artBack: ['Về bảng chọn', 'Back to the list'],
  artNext: ['Tranh tiếp', 'Next picture'],
  artSize: ['Cỡ bút', 'Brush size'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ───── colours and pictures ('.' = leave white) ─────
const COLORS = {
  R: ['#e53935', ['đỏ', 'red']], O: ['#fb8c00', ['cam', 'orange']], Y: ['#fdd835', ['vàng', 'yellow']], G: ['#43a047', ['xanh lá', 'green']],
  L: ['#4fc3f7', ['xanh da trời', 'light blue']], B: ['#1e66d0', ['xanh dương', 'blue']], V: ['#8e24aa', ['tím', 'purple']], P: ['#f06292', ['hồng', 'pink']],
  N: ['#8d5524', ['nâu', 'brown']], K: ['#263238', ['đen', 'black']],
};
const PICS = {
  heart: { name: ['Trái tim', 'Heart'], rows: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'] },
  sun: { name: ['Ông mặt trời', 'Sun'], rows: ['Y..Y..Y', '.Y.Y.Y.', '..OOO..', 'YYOOOYY', '..OOO..', '.Y.Y.Y.', 'Y..Y..Y'] },
  tree: { name: ['Cái cây', 'Tree'], rows: ['..GGG..', '.GGGGG.', 'GRGGGRG', 'GGGGGGG', '.GGRGG.', '...N...', '...N...', '..NNN..'] },
  house: { name: ['Ngôi nhà', 'House'], rows: ['...RR...', '..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.NNNNNN.', '.NLNNLN.', '.NNKKNN.', '.NNKKNN.'] },
  fish: { name: ['Con cá', 'Fish'], rows: ['...OOO...', '.OOOOOO.O', 'OKOOOOOOO', 'OOOOOOOOO', '.OOOOOO.O', '...OOO...'] },
  flower: { name: ['Bông hoa', 'Flower'], rows: ['.P.P.P.', 'PPPPPPP', '.PPYPP.', 'PPPPPPP', '.P.G.P.', '...G...', '.G.G.G.', '..GGG..'] },
  car: { name: ['Xe ô tô', 'Car'], rows: ['...BBBB...', '..BLLBLB..', 'BBBBBBBBBB', 'BBBBBBBBBB', '.KK....KK.', '.KK....KK.'] },
  rainbow: { name: ['Cầu vồng', 'Rainbow'], rows: ['..RRRRR..', '.ROOOOOR.', 'ROYYYYYOR', 'OYG...GYO', 'YG.....GY'] },
  cat: { name: ['Mèo con', 'Kitten'], rows: ['N......N', 'NN....NN', 'NNNNNNNN', 'NGNNNNGN', 'NNNPPNNN', '.NNNNNN.', '..NNNN..'] },
  star: { name: ['Ngôi sao', 'Star'], rows: ['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '..YYY..', '.YY.YY.', 'YY...YY'] },
  butterfly: { name: ['Con bướm', 'Butterfly'], rows: ['VV...VV', 'VPV.VPV', 'VVVKVVV', '.VVKVV.', 'VPVKVPV', 'VV...VV'] },
  robot: { name: ['Rô-bốt', 'Robot'], rows: ['...Y...', '.BBBBB.', '.BKBKB.', '.BBBBB.', 'LLLLLLL', 'L.LRL.L', '..L.L..', '.KK.KK.'] },
};
// kind: num = colour by number, mirror = finish the right half, copy = draw it again from the model
const LEVELS = [
  ['num', 'heart'], ['num', 'sun'], ['num', 'tree'], ['num', 'house'], ['num', 'fish'], ['num', 'butterfly'],
  ['mirror', 'heart'], ['mirror', 'star'], ['mirror', 'tree'], ['mirror', 'cat'], ['mirror', 'rainbow'], ['mirror', 'robot'],
  ['copy', 'sun'], ['copy', 'flower'], ['copy', 'car'], ['copy', 'house'], ['copy', 'fish'], ['copy', 'butterfly'],
].map(([kind, pic]) => ({ id: `art-${kind}-${pic}`, kind, pic }));
const KINDS = [
  { id: 'num', icon: '🔢', name: 'artNum', sub: 'artNumSub', say: 'artNumSay' },
  { id: 'mirror', icon: '🪞', name: 'artMirror', sub: 'artMirrorSub', say: 'artMirrorSay' },
  { id: 'copy', icon: '🖼️', name: 'artCopy', sub: 'artCopySub', say: 'artCopySay' },
];
export const isArtLevel = id => LEVELS.some(l => l.id === id);
export const artStars = () => LEVELS.reduce((a, l) => a + (state.stars[l.id] || 0), 0);
export const artMax = () => LEVELS.length * 3;

const grid = pic => PICS[pic].rows.map(r => r.split(''));
const usedColors = pic => [...new Set(PICS[pic].rows.join('').replace(/\./g, ''))];

// a small picture (the model, and the level cards)
function mini(pic, { cell = 12, half = false } = {}) {
  const g = grid(pic), w = g[0].length;
  return `<span class="art-mini" style="--w:${w};--c:${cell}px">${g.map(row => row.map((ch, x) => {
    const hide = half && x >= Math.ceil(w / 2);
    return `<i style="background:${ch === '.' || hide ? '#fff' : COLORS[ch][0]}"></i>`;
  }).join('')).join('')}</span>`;
}

// ───── the menu ─────
export function renderArt(H, arg) {
  if (arg === 'tu-do') return freeBoard(H);
  if (arg) { const lv = LEVELS.find(l => l.id === `art-${arg}`); if (lv) return play(H, lv); }
  H.app.innerHTML = `${H.topbar({ back: '#/nang-khieu', title: `🎨 ${t('artTitle')}` })}
  <main class="menu-page art-page">
    <p class="menu-ask">${t('artAsk')}</p>
    ${KINDS.map(k => `<section class="art-kind"><h2>${k.icon} ${t(k.name)} <small>${t(k.sub)}</small></h2>
      <div class="art-levels">${LEVELS.filter(l => l.kind === k.id).map(l => {
        const st = state.stars[l.id] || 0;
        return `<a class="art-card ${st ? 'done' : ''}" href="#/ve/${l.id.slice(4)}">${mini(l.pic, { cell: 7, half: k.id === 'mirror' })}
          <b>${tr(PICS[l.pic].name)}</b>${H.starRow(st)}</a>`;
      }).join('')}</div></section>`).join('')}
    <section class="art-kind"><h2>🖌️ ${t('artFree')} <small>${t('artFreeSub')}</small></h2>
      <a class="art-card free" href="#/ve/tu-do"><span class="art-free-ico">🖌️</span><b>${t('artFree')}</b></a></section>
  </main>`;
}

// ───── one level ─────
function play(H, lv) {
  const target = grid(lv.pic), h = target.length, w = target[0].length, mid = Math.ceil(w / 2);
  const kind = KINDS.find(k => k.id === lv.kind), cols = usedColors(lv.pic);
  const num = ch => cols.indexOf(ch) + 1;
  // what the child has painted; the mirror's left half comes painted and locked
  const paint = target.map(row => row.map(() => '.'));
  const locked = (x) => lv.kind === 'mirror' && x < mid;
  if (lv.kind === 'mirror') target.forEach((row, y) => row.forEach((ch, x) => { if (locked(x)) paint[y][x] = ch; }));
  let pen = cols[0], slips = 0, done = false;
  const todo = () => target.reduce((a, row, y) => a + row.filter((ch, x) => !locked(x) && paint[y][x] !== ch).length, 0);

  const cellHtml = (y, x) => {
    const ch = paint[y][x], tg = target[y][x];
    const label = lv.kind === 'num' && tg !== '.' && ch !== tg ? num(tg) : '';
    return `<button class="art-cell ${locked(x) ? 'lock' : ''} ${lv.kind === 'mirror' && x === mid - 1 ? 'edge' : ''}" data-y="${y}" data-x="${x}"
      style="background:${ch === '.' ? '#fff' : COLORS[ch][0]}" aria-label="${y + 1}-${x + 1}">${label}</button>`;
  };
  const draw = () => {
    H.app.innerHTML = `${H.topbar({ back: '#/ve', title: `${kind.icon} ${t(kind.name)} · ${esc(tr(PICS[lv.pic].name))}` })}
    <main class="menu-page art-play">
      <p class="art-say">${t(kind.say)}</p>
      <div class="art-stage">
        ${lv.kind === 'copy' ? `<div class="art-model"><small>${t('artModel')}</small>${mini(lv.pic, { cell: 18 })}</div>` : ''}
        <div class="art-board" style="--w:${w}" role="grid">${target.map((row, y) => row.map((_, x) => cellHtml(y, x)).join('')).join('')}</div>
      </div>
      <div class="art-pal">${cols.map((c, i) => `<button class="art-pen ${pen === c ? 'on' : ''}" data-pen="${c}" style="--pc:${COLORS[c][0]}" aria-label="${tr(COLORS[c][1])}">
          ${lv.kind === 'num' ? `<b>${i + 1}</b>` : ''}</button>`).join('')}
        <button class="art-pen erase ${pen === '.' ? 'on' : ''}" data-pen="." aria-label="${t('artErase')}">🧽</button></div>
      <p class="art-info muted"><span data-left>${t('artLeft', { n: todo() })}</span> · <span data-slips>${t('artSlips', { n: slips })}</span></p>
    </main>`;
  };
  draw();
  speak(t(kind.say));
  const board = $('.art-board');
  const info = () => { $('[data-left]').textContent = t('artLeft', { n: todo() }); $('[data-slips]').textContent = t('artSlips', { n: slips }); };
  const put = el => {
    if (done || !el?.matches?.('.art-cell')) return;
    const y = +el.dataset.y, x = +el.dataset.x;
    if (locked(x) || paint[y][x] === pen) return;
    paint[y][x] = pen;
    if (pen !== '.' && pen !== target[y][x]) { slips++; sfx.oops(); } else sfx.tap();
    el.outerHTML = cellHtml(y, x);
    info();
    if (!todo()) win();
  };
  // paint by tapping or by dragging a finger over the squares
  let down = false;
  board.addEventListener('pointerdown', e => { down = true; board.setPointerCapture?.(e.pointerId); put(e.target.closest('.art-cell')); e.preventDefault(); });
  board.addEventListener('pointermove', e => { if (down) put(document.elementFromPoint(e.clientX, e.clientY)?.closest('.art-cell')); });
  const up = () => { down = false; };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  $('.art-pal').onclick = e => {
    const b = e.target.closest('[data-pen]'); if (!b) return;
    pen = b.dataset.pen; sfx.tap();
    $$('.art-pen').forEach(x => x.classList.toggle('on', x === b));
  };
  function win() {
    done = true;
    const st = slips === 0 ? 3 : slips <= 3 ? 2 : 1;
    recordWin(lv.id, st, 0);
    sfx.win(); speak(t('artDone'));
    const i = LEVELS.indexOf(lv), next = LEVELS[i + 1];
    setTimeout(() => {
      const m = H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('artDone')}</h2>
        <div class="big-stars">${H.starRow(st)}</div>${mini(lv.pic, { cell: 16 })}
        <div class="row"><button class="btn" data-m="again">🔄 ${t('artAgain')}</button>
          <a class="btn" href="#/ve">${t('artBack')}</a>
          ${next ? `<a class="btn primary" href="#/ve/${next.id.slice(4)}">${t('artNext')} →</a>` : ''}</div></div>`, { cls: 'win-modal' });
      $('[data-m="again"]', m).onclick = () => { H.closeModal(); H.route(); };
      $$('a', m).forEach(a => a.addEventListener('click', () => H.closeModal()));
    }, 500);
  }
}

// ───── free drawing board ─────
function freeBoard(H) {
  const pens = ['K', 'R', 'O', 'Y', 'G', 'L', 'B', 'V', 'P', 'N'];
  let color = COLORS.K[0], size = 8, erase = false;
  H.app.innerHTML = `${H.topbar({ back: '#/ve', title: `🖌️ ${t('artFree')}` })}
  <main class="menu-page art-play free">
    <div class="art-pal">${pens.map(c => `<button class="art-pen ${c === 'K' ? 'on' : ''}" data-c="${COLORS[c][0]}" style="--pc:${COLORS[c][0]}" aria-label="${tr(COLORS[c][1])}"></button>`).join('')}
      <button class="art-pen erase" data-erase aria-label="${t('artErase')}">🧽</button></div>
    <div class="art-tools"><label>${t('artSize')} <input type="range" min="3" max="30" value="${size}" data-size></label>
      <button class="btn" data-clear>🗑️ ${t('artClear')}</button></div>
    <canvas class="art-canvas" aria-label="${t('artFree')}"></canvas>
  </main>`;
  const cv = $('.art-canvas'), ctx = cv.getContext('2d');
  const boardH = () => { cv.style.height = `${Math.round(Math.max(220, Math.min(560, window.innerHeight - 90)))}px`; };
  boardH();
  let screenW = window.innerWidth;
  let shownW = 0, shownH = 0;
  // The whole drawing is kept in a paper as big as the largest board so far: a smaller board after turning the device
  // only hides a part, which comes back when the board grows again. Nothing is stretched.
  let paper = null;
  const keep = () => {
    if (!cv.width) return;
    const n = document.createElement('canvas');
    n.width = Math.max(paper ? paper.width : 0, cv.width); n.height = Math.max(paper ? paper.height : 0, cv.height);
    const c = n.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, n.width, n.height);
    if (paper) c.drawImage(paper, 0, 0);
    c.drawImage(cv, 0, 0);
    paper = n;
  };
  const fit = () => {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (Math.round(r.width) === shownW && Math.round(r.height) === shownH) return;
    keep();
    shownW = Math.round(r.width); shownH = Math.round(r.height);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (paper) ctx.drawImage(paper, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  let last = null;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const line = (a, b) => {
    ctx.strokeStyle = erase ? '#fff' : color; ctx.lineWidth = erase ? size * 2 : size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); last = at(e); line(last, last); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!last) return; const p = at(e); line(last, p); last = p; });
  const stop = () => { last = null; };
  cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
  $('.art-pal').onclick = e => {
    const b = e.target.closest('.art-pen'); if (!b) return;
    erase = b.hasAttribute('data-erase'); if (!erase) color = b.dataset.c; sfx.tap();
    $$('.art-pen').forEach(x => x.classList.toggle('on', x === b));
  };
  $('[data-size]').oninput = e => { size = +e.target.value; };
  $('[data-clear]').onclick = async () => { if ((await ask(t('artClearAsk')))) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore(); paper = null; } };
  const onResize = () => {
    if (window.innerWidth !== screenW) { screenW = window.innerWidth; boardH(); fit(); cv.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
    else fit();
  };
  window.addEventListener('resize', onResize);
  H.setCleanup(() => window.removeEventListener('resize', onResize));
}
