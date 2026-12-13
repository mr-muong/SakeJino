// Mini-game 'lab'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, frame, starsFrom, rounds, pair } from './kit.js';

// ═════════ Variable Valley (zone 9): the number box 🎒 ═════════

// ───────── lab: a spiral program "🎒 = s; Repeat n [Forward 🎒 steps, Turn left, 🎒 + k]" with knobs ─────────
// gen: { rounds }. Round 1 turns only s, round 2 only k, round 3 everything. Win: the path is exactly `target` steps long.
export const labLength = (s, k, n) => n * s + (k * n * (n - 1)) / 2;
export const LAB_RANGE = { s: [1, 6], k: [0, 3], n: [2, 6] };
function genLab(def, r) {
  const g = def.gen;
  const rounds = [];
  const kinds = ['s', 'k', 'all'].slice(0, g.rounds || 3);
  for (const free of kinds) {
    let s = r.int(1, 4), k = r.int(1, 2), n = 4;
    if (free === 'all') { s = r.int(1, 4); k = r.int(0, 3); n = r.int(3, 5); }
    const target = labLength(s, k, n);
    if (s + (n - 1) * k > 12) return null;
    // the knobs start somewhere else, so the kid has to move them
    const start = { s, k, n };
    if (free === 's') start.s = s === 1 ? 3 : 1;
    else if (free === 'k') start.k = k === 1 ? 3 : 1;
    else { start.s = 1; start.k = 1; start.n = 2; }
    if (labLength(start.s, start.k, start.n) === target) return null;
    rounds.push({ free, target, start, answer: { s, k, n } });
  }
  const v = { t: rounds[0].target };
  return {
    kind: 'lab', rounds, expr: rounds.map(x => x.target).join(', '),
    say: pair('Phòng thử nghiệm! Chương trình: 🎒 = số đầu, rồi Lặp [Đi 🎒 bước, Rẽ trái, 🎒 + thêm]. Bấm − và + để đổi số, xem đường vẽ lại. Làm cho đường dài đúng số bước ở dòng 🎯 rồi bấm Kiểm tra.',
      'Test lab! The program: 🎒 = start, then Repeat [Forward 🎒 steps, Turn left, 🎒 + add]. Press − and + to change the numbers and watch the path redraw. Make the path exactly as long as the 🎯 line says, then press Check.', v),
    hints: [pair('Mỗi đoạn dài bằng số trong hộp 🎒 lúc đó. Cộng các đoạn lại là cả đường.', 'Each piece is as long as the number in the box 🎒 at that moment. Add the pieces for the whole path.', v),
      pair('Đường dài quá thì giảm số, ngắn quá thì tăng số. Thử từng chút một.', 'Too long? Make a number smaller. Too short? Make it bigger. Change a little at a time.', v)],
  };
}

// ═════════ Variable Valley (zone 9): the number box 🎒 ═════════

// ───────── Test lab: change the numbers, the spiral redraws ─────────
function lab(def, lv, H) {
  let round = 0, mistakes = 0, cur = null;
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal"></p>
    <div class="lab-prog"></div>
    <div class="lab-draw"></div>
    <p class="center lab-sum"></p>
    <div class="row center"><button class="btn primary big" data-act="check">✓ ${H.t('check')}</button></div>
    <p class="center muted round-n"></p>`);
  const knob = (name, v) => {
    const rd = lv.rounds[round];
    const free = rd.free === 'all' || rd.free === name;
    return free ? `<span class="knob"><button class="btn small" data-k="${name}" data-d="-1" aria-label="−">−</button><b class="count-btn">${v}</b><button class="btn small" data-k="${name}" data-d="1" aria-label="+">+</button></span>`
      : `<b class="count-btn locked">${v}</b>`;
  };
  const draw = () => {
    const rd = lv.rounds[round];
    const { s, k, n } = cur;
    $('.jug-goal', game).innerHTML = `🎯 ${H.t('labGoal', { t: rd.target })}`;
    $('.lab-prog', game).innerHTML = `
      <div class="lp-line"><span class="bag-ico">🎒</span><b>=</b>${knob('s', s)}</div>
      <div class="lp-loop"><div class="lp-line">🔁 ${H.t('repeat')} ${knob('n', n)} ${H.t('times')}</div>
        <div class="lp-body"><span class="lp-blk">⬆🎒 ${H.t('fwdBox')}</span><span class="lp-blk">↺ ${H.tr(['Rẽ trái', 'Turn left'])}</span><span class="lp-blk"><span class="bag-ico">🎒</span><b>+</b>${knob('k', k)}</span></div></div>`;
    // the path: start facing right, turn left after each piece
    const pts = [[0, 0]], lens = [];
    let x = 0, y = 0, d = 0;
    const DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]];
    for (let i = 0; i < n; i++) { const L = s + i * k; lens.push(L); x += DIR[d][0] * L; y += DIR[d][1] * L; pts.push([x, y]); d = (d + 1) % 4; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const minX = Math.min(...xs) - 1, minY = Math.min(...ys) - 1, w = Math.max(...xs) - minX + 1, h = Math.max(...ys) - minY + 1;
    const labels = lens.map((L, i) => { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; return L ? `<text x="${(ax + bx) / 2}" y="${(ay + by) / 2 - 0.35}" class="lab-n">${L}</text>` : ''; }).join('');
    $('.lab-draw', game).innerHTML = `<svg viewBox="${minX} ${minY} ${w} ${h}" class="lab-svg" preserveAspectRatio="xMidYMid meet">
      <polyline points="${pts.map(p => p.join(',')).join(' ')}" class="lab-path"/>
      <circle cx="0" cy="0" r=".35" class="lab-start"/><circle cx="${x}" cy="${y}" r=".35" class="lab-end"/>${labels}</svg>`;
    const total = lens.reduce((a, b) => a + b, 0);
    $('.lab-sum', game).innerHTML = `${H.t('labTotal')}: ${lens.join(' + ')} = <b>${total}</b> ${H.t('steps')}`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    return total;
  };
  const start = () => { cur = { ...lv.rounds[round].start }; draw(); };
  game.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const name = b.dataset.k, [lo, hi] = LAB_RANGE[name];
    const v = cur[name] + +b.dataset.d;
    if (v < lo || v > hi) { H.sfx.oops(); return; }
    cur[name] = v; H.sfx.tap(); draw(); say('', 'info', false);
  });
  $('[data-act="check"]', game).onclick = () => {
    const rd = lv.rounds[round];
    const total = draw();
    if (total !== rd.target) { mistakes++; H.logResult('m', `🎒 ${rd.target}`, false); H.sfx.oops(); say(H.t(total < rd.target ? 'labShort' : 'labLong', { n: total, t: rd.target })); return; }
    H.logResult('m', `🎒 ${rd.target}`, true); H.sfx.collect(); say(`✅ ${H.t('labOk', { t: rd.target })}`, 'good', false);
    round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('labDone')}</p>`, H.t('labDone')), 700); return; }
    setTimeout(() => { if (game.isConnected) start(); }, 1300);
  };
  start();
  return () => {};
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    const { s, k, n } = rd.answer;
    if (labLength(s, k, n) !== rd.target) return bad(id, 'đáp án phòng thử nghiệm sai');
    if (labLength(rd.start.s, rd.start.k, rd.start.n) === rd.target) return bad(id, 'chưa đổi gì đã đúng');
    for (const key of ['s', 'k', 'n']) {
      const [lo, hi] = LAB_RANGE[key];
      if (rd.answer[key] < lo || rd.answer[key] > hi || rd.start[key] < lo || rd.start[key] > hi) return bad(id, `núm ${key} ra ngoài khoảng`);
      if (rd.free !== 'all' && rd.free !== key && rd.answer[key] !== rd.start[key]) return bad(id, `núm ${key} bị khóa mà đáp án cần đổi`);
    }
  }
  return `phòng thử nghiệm: ${lv.rounds.map(x => `${x.free}→${x.target}`).join(', ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  steps: ['bước', 'steps'],
  fwdBox: ['Đi 🎒 bước', 'Forward 🎒 steps'],
  labGoal: ['Làm đường dài đúng {t} bước', 'Make the path exactly {t} steps long'],
  labTotal: ['Cả đường', 'Whole path'],
  labShort: ['Đường dài {n} bước, còn ngắn hơn {t}. Tăng số lên!', 'The path is {n} steps, shorter than {t}. Make a number bigger!'],
  labLong: ['Đường dài {n} bước, dài hơn {t}. Giảm số xuống!', 'The path is {n} steps, longer than {t}. Make a number smaller!'],
  labOk: ['Đúng {t} bước!', 'Exactly {t} steps!'],
  labDone: ['Bé đã hiểu cái hộp 🎒: đổi số trong hộp là cả đường đổi theo!', 'You get the box 🎒: change its number and the whole path changes!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* lab */
.lab-prog { display: grid; gap: .4rem; justify-items: start; margin: 0 auto .6rem; width: fit-content; max-width: 100%; }
.lp-line { display: flex; align-items: center; gap: .35rem; font-weight: 800; }
.lp-loop { border: var(--bw) solid var(--d-loop, #16a34a); border-radius: .7rem; padding: .3rem .5rem; background: color-mix(in srgb, var(--d-loop, #16a34a) 12%, var(--card)); }
.lp-body { display: flex; flex-wrap: wrap; gap: .35rem; padding: .3rem 0 0 1rem; }
.lp-blk { display: inline-flex; align-items: center; gap: .2rem; padding: .3rem .55rem; border-radius: .6rem; background: var(--card); border: 2px solid var(--line); font-weight: 800; }
.knob { display: inline-flex; align-items: center; gap: .2rem; }
.knob .btn.small { min-width: 2.4rem; min-height: 2.4rem; padding: 0; font-size: 1.3rem; }
.lab-draw { display: grid; place-items: center; }
.lab-svg { width: min(100%, 22rem); height: 14rem; background: color-mix(in srgb, var(--good) 8%, var(--card)); border-radius: .8rem; border: 2px solid var(--line); }
.lab-path { fill: none; stroke: #f59e0b; stroke-width: .28; stroke-linecap: round; stroke-linejoin: round; }
.lab-start { fill: #16a34a; }
.lab-end { fill: #e11d48; }
.lab-n { font-size: .7px; font-weight: 900; text-anchor: middle; fill: var(--ink); }
.lab-sum { font-weight: 700; margin: .5rem 0; }
`;

export default { kind: 'lab', icon: '🧪', gen: genLab, screen: lab, check, text, css };
