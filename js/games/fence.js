// Mini-game 'fence': a garden on squared paper: count its fence (perimeter) or its squares (area).
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, frame, starsFrom, esc, rounds, pair } from './kit.js';

// ───────── Fence: perimeter and area ─────────
export function fence(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<p class="fe-ask"></p><div class="fe-pic"></div><div class="row center fe-opts"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${esc(lv.expr.replace(/P=/g, H.tr(['chu vi ', 'perimeter '])).replace(/S=/g, H.tr(['diện tích ', 'area '])))}</p>`, H.tr(['Rào vườn xong rồi!', 'The gardens are fenced!'])));
  function svg(rd) {
    const u = 34, pad = 10, W = 7, Hh = 5;
    const set = new Set(rd.cells.map(([x, y]) => `${x},${y}`));
    let s = `<svg viewBox="0 0 ${W * u + pad * 2} ${Hh * u + pad * 2}" class="fe-svg" role="img">`;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) s += `<rect x="${pad + x * u}" y="${pad + y * u}" width="${u}" height="${u}" class="fe-sq ${set.has(`${x},${y}`) ? 'in' : ''}"/>`;
    for (const [x, y] of rd.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (set.has(`${x + dx},${y + dy}`)) continue;
      const x1 = pad + (dx === 1 ? x + 1 : x) * u, y1 = pad + (dy === 1 ? y + 1 : y) * u;
      const x2 = dx ? x1 : x1 + u, y2 = dy ? y1 : y1 + u;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="fe-edge"/>`;
    }
    return s + '</svg>';
  }
  function draw(i) {
    const rd = lv.rounds[i];
    $('.fe-ask', game).innerHTML = rd.mode === 'perim' ? H.tr(['🪵 Cần bao nhiêu <b>đoạn rào</b> để rào quanh vườn? (chu vi)', '🪵 How many <b>fence pieces</b> go around the garden? (perimeter)'])
      : H.tr(['🌱 Mảnh vườn có bao nhiêu <b>ô vuông</b>? (diện tích)', '🌱 How many <b>squares</b> is the garden? (area)']);
    $('.fe-pic', game).innerHTML = svg(rd);
    $('.fe-pic', game).classList.toggle('perim', rd.mode === 'perim');
    $('.fe-opts', game).innerHTML = rd.options.map(o => `<button class="btn big fe-opt" data-o="${o}">${o}</button>`).join('');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    const o = e.target.closest('.fe-opt');
    if (!o || busy) return;
    const rd = lv.rounds[R.i], key = `${rd.mode === 'perim' ? H.tr(['chu vi', 'perimeter']) : H.tr(['diện tích', 'area'])} ${rd.w}×${rd.h}${rd.cut ? ' L' : ''} = ${rd.answer}`;
    if (+o.dataset.o !== rd.answer) {
      mistakes++; H.logResult('m', key, false); nope(o); o.disabled = true;
      say(rd.mode === 'perim' ? H.tr(['Chưa đúng. Đếm từng đoạn rào nâu quanh mép vườn, đánh dấu chỗ bắt đầu.', 'Not quite. Count each brown fence piece around the edge; remember where you started.'])
        : H.tr(['Chưa đúng. Đếm các ô xanh, từng hàng một.', 'Not quite. Count the green squares, one row at a time.']));
      return;
    }
    H.logResult('m', key, true); busy = true; H.sfx.collect(); o.classList.add('ok');
    say(`✅ ${rd.answer}`, 'good', false);
    R.next();
  });
  return () => {};
}

// ───────── fence (perimeter and area) ─────────
// A garden made of whole squares: a rectangle, or an L shape (a rectangle with a corner cut off).
export function shapeCells(s) {
  const cells = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const cut = s.cut && x >= s.w - s.cut.w && y < s.cut.h;
    if (!cut) cells.push([x, y]);
  }
  return cells;
}
export function perimeter(cells) {
  const set = new Set(cells.map(([x, y]) => `${x},${y}`));
  let p = 0;
  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!set.has(`${x + dx},${y + dy}`)) p++;
  return p;
}

function genFence(def, r) {
  const g = def.gen;
  const modes = g.modes || ['perim'];
  const n = g.rounds || 3;
  const rounds = [];
  const seen = new Set();
  for (let i = 0; i < n; i++) {
    const mode = modes[i % modes.length];
    let s, cells, ans, tries = 0;
    do {
      const w = r.int(2, g.maxW || 5), h = r.int(2, g.maxH || 4);
      s = { w, h };
      if ((g.lshape && i >= 1 && w >= 3 && h >= 3) || (g.lshape === 'all' && w >= 3 && h >= 3)) s.cut = { w: r.int(1, w - 2), h: r.int(1, h - 2) };
      cells = shapeCells(s);
      ans = mode === 'perim' ? perimeter(cells) : cells.length;
    } while ((seen.has(`${mode}${ans}`) || ans < 4) && ++tries < 30);
    seen.add(`${mode}${ans}`);
    const other = mode === 'perim' ? cells.length : perimeter(cells);
    const wrong = new Set([other, ans + 2, ans - 2, ans + 1].filter(x => x > 0 && x !== ans));
    rounds.push({ mode, w: s.w, h: s.h, cut: s.cut || null, cells, answer: ans, options: r.shuffle([ans, ...r.shuffle([...wrong]).slice(0, 3)]) });
  }
  const hasP = modes.includes('perim'), hasA = modes.includes('area');
  return {
    kind: 'fence', rounds, expr: rounds.map(x => `${x.mode === 'perim' ? 'P' : 'S'}=${x.answer}`).join(', '),
    say: hasP && hasA ? pair('Mảnh vườn trên giấy ô vuông. Đọc câu hỏi: đếm đoạn rào bao quanh (chu vi) hay đếm ô vuông bên trong (diện tích)?',
      'A garden on squared paper. Read the question: count the fence pieces around it (perimeter) or the squares inside (area)?')
      : hasP ? pair('Mỗi cạnh ô vuông là một đoạn rào. Cần bao nhiêu đoạn rào để rào kín mảnh vườn? (Đó là CHU VI.)', 'Each side of a square is one fence piece. How many pieces go all the way round the garden? (That is the PERIMETER.)')
        : pair('Mảnh vườn có bao nhiêu ô vuông? (Đó là DIỆN TÍCH.)', 'How many squares does the garden cover? (That is the AREA.)'),
    hints: [pair('Chu vi: đi một vòng quanh mép vườn, đếm từng đoạn rào. Diện tích: đếm các ô màu xanh bên trong.', 'Perimeter: go once around the edge and count each piece. Area: count the green squares inside.'),
      pair('Hình chữ nhật: chu vi = (dài + rộng) × 2, diện tích = dài × rộng. Đếm số ô của một hàng và số hàng.', 'A rectangle: perimeter = (length + width) × 2, area = length × width.')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    const cells = shapeCells(rd);
    const ans = rd.mode === 'perim' ? perimeter(cells) : cells.length;
    if (ans !== rd.answer || rd.options.filter(o => o === ans).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.some(o => o <= 0)) return bad(id, `đáp án sai ${rd.mode} ${rd.w}×${rd.h}`);
    if (rd.mode === 'perim' && !rd.cut && ans !== 2 * (rd.w + rd.h)) return bad(id, 'chu vi hình chữ nhật sai');
  }
  return `rào vườn: ${lv.rounds.map(r => `${r.mode} ${r.w}×${r.h}${r.cut ? `-${r.cut.w}×${r.cut.h}` : ''}=${r.answer} [${r.options}]`).join(', ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.fe-ask { text-align: center; font-size: clamp(1.1rem, 4vw, 1.4rem); font-weight: 700; }
.fe-pic { display: flex; justify-content: center; width: 100%; justify-self: stretch; }
.fe-svg { width: min(100%, 420px); }
.fe-sq { fill: #fff; stroke: #cbd5e1; stroke-width: 1; }
.fe-sq.in { fill: #86efac; }
.fe-edge { stroke: #92400e; stroke-width: 5; stroke-linecap: round; }
.fe-pic:not(.perim) .fe-edge { stroke-width: 2.5; stroke: #15803d; }
.fe-opts { gap: .6rem; margin-top: .6rem; flex-wrap: wrap; }
`;

export default { kind: 'fence', icon: '🪵', gen: genFence, screen: fence, check, css };
