// Coordinate Bridge (zone 10) mini-games on a lettered grid: columns A, B, C… left to right,
// rows 1, 2, 3… from the BOTTOM up (like a map, and like (x, y) later on).
// Pure functions: same seed -> same puzzle. Checked by tools/kiem-tra-man.mjs.
//
//   coord    : tap the cell called "D2", or name the cell where a picture sits.
//   gridword : tap the cells in the order given (B2, D4 …); their letters make a Vietnamese word.
//   fence    : a garden on squared paper: count its fence (perimeter) or its squares (area).
//   compass  : hear "Go north 2, go east 3" in English and tap where you end up.

const sub = (s, v) => s.replace(/\[(\w+)\]/g, (m, k) => (k in v ? v[k] : m));
const pair = (vi, en, v = {}) => [sub(vi, v), sub(en, v)];

export const COLS = 'ABCDEFGH';
// (x, y) with y counted from the top of the board -> "C4"
export const cellName = (x, y, h) => `${COLS[x]}${h - y}`;
export function cellAt(name, h) {
  const x = COLS.indexOf(name[0]), row = +name.slice(1);
  return { x, y: h - row };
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

export const GRID_GENS = { coord: genCoord, gridword: genGridword, fence: genFence, compass: genCompass };
