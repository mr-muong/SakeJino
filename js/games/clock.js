// Mini-game 'clock'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── clock: read the time, or the time after a while ─────────
// gen: { mins: [0, 30] | [0, 15, 30, 45], add: [30, 60] (elapsed mode), rounds }
export const clockText = (h, m) => [`${h} giờ${m ? ` ${m} phút` : ''}`, `${h}:${String(m).padStart(2, '0')}`];
function genClock(def, r) {
  const g = def.gen;
  const mins = g.mins || [0, 30];
  const rounds = [];
  const seen = new Set();
  const wrap = h => ((h - 1 + 12) % 12) + 1;
  while (rounds.length < (g.rounds || 3)) {
    const h = r.int(1, 12), m = r.pick(mins);
    if (seen.has(h * 60 + m)) continue;
    seen.add(h * 60 + m);
    const add = g.add ? r.pick(g.add) : 0;
    const tot = h * 60 + m + add;
    const ah = wrap(Math.floor(tot / 60)), am = tot % 60;
    const key = (x, y) => `${x}:${y}`;
    const opts = new Map([[key(ah, am), [ah, am]]]);
    for (const [x, y] of r.shuffle([[wrap(ah + 1), am], [wrap(ah - 1), am], [ah, (am + 30) % 60], [am / 5 || 12, ah * 5 % 60], [h, m]])) {
      if (opts.size >= 4) break;
      if (Number.isInteger(x) && !opts.has(key(x, y)) && mins.concat(g.add ? [0, 15, 30, 45] : []).includes(y)) opts.set(key(x, y), [x, y]);
    }
    rounds.push({ h, m, add, answer: key(ah, am), choices: r.shuffle([...opts.entries()].map(([k, [x, y]]) => ({ k, vi: clockText(x, y)[0], en: clockText(x, y)[1] }))) });
  }
  const v = { a: g.add ? g.add.join(' / ') : '' };
  return {
    kind: 'clock', rounds, expr: rounds.map(x => `${x.h}:${String(x.m).padStart(2, '0')}${x.add ? ` + ${x.add}′` : ''} → ${x.answer}`).join(', '),
    say: g.add
      ? pair('Nhìn đồng hồ rồi tính: thêm một khoảng thời gian nữa thì là mấy giờ? Kéo giờ đúng vào ô.', 'Read the clock, then work out the time after a while. Drag the right time into the box.', v)
      : pair('Kim ngắn chỉ giờ, kim dài chỉ phút. Đồng hồ chỉ mấy giờ? Kéo giờ đúng vào ô.', 'The short hand shows the hour, the long hand the minutes. What time is it? Drag the right time into the box.', v),
    hints: [pair('Kim dài chỉ số 12 là giờ đúng, chỉ số 6 là 30 phút, số 3 là 15 phút, số 9 là 45 phút.', 'Long hand on 12: o\'clock; on 6: 30 minutes; on 3: 15; on 9: 45.', v),
      g.add ? pair('60 phút là 1 giờ. Thêm 30 phút thì kim dài đi nửa vòng.', '60 minutes is 1 hour. 30 more minutes: the long hand goes half way round.', v)
        : pair('Khi kim dài chỉ số 6, kim ngắn nằm giữa hai số: đọc số nhỏ hơn.', 'When the long hand is on 6, the short hand is between two numbers: read the smaller one.', v)],
  };
}

// ───────── Clock ─────────
const clockSvg = (h, m) => {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${50 + 37 * Math.sin(a)}" y="${50 - 37 * Math.cos(a) + 4}">${i + 1}</text>`; }).join('');
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, r1 = i % 5 ? 45 : 43; return `<line x1="${50 + r1 * Math.sin(a)}" y1="${50 - r1 * Math.cos(a)}" x2="${50 + 47 * Math.sin(a)}" y2="${50 - 47 * Math.cos(a)}"/>`; }).join('');
  return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" class="face"/><g class="ticks">${ticks}</g><g class="nums">${nums}</g>
    <line class="hand h" x1="50" y1="50" x2="50" y2="27" transform="rotate(${ha} 50 50)"/>
    <line class="hand m" x1="50" y1="50" x2="50" y2="12" transform="rotate(${ma} 50 50)"/><circle cx="50" cy="50" r="3" class="pin"/></svg>`;
};
function clock(def, lv, H) {
  let mistakes = 0, round = 0;
  const { game, say, nope } = frame(def, lv, H, `<div class="clock-q"></div><div class="tray"></div><p class="center muted round-n"></p>`);
  const label = c => H.tr([c.vi, c.en]);
  const draw = () => {
    const r = lv.rounds[round];
    $('.clock-q', game).innerHTML = `${clockSvg(r.h, r.m)}
      <p class="center clock-ask">${r.add ? H.t('clockAfter', { n: r.add }) : H.t('clockWhat')} <span class="mslot wide" data-drop="ans">?</span></p>`;
    $('.tray', game).innerHTML = r.choices.map(c => `<span class="chip-num wide" data-drag="${c.k}">${label(c)}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'ans') return;
    const r = lv.rounds[round], k = el.dataset.drag;
    const expr = `${r.h}:${String(r.m).padStart(2, '0')}${r.add ? ` + ${r.add}′` : ''} = ${r.answer}`;
    if (k !== r.answer) { mistakes++; nope(tgt); H.logResult('m', expr, false); say(H.t(r.add ? 'clockNoAdd' : 'clockNo')); return; }
    H.logResult('m', expr, true);
    const c = r.choices.find(x => x.k === k);
    tgt.textContent = label(c); tgt.classList.add('right'); el.remove(); H.sfx.collect();
    say(`🕒 ${label(c)} ✓`, 'good', false);
    round++;
    if (round === lv.rounds.length) { H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('clockDone')}</p>`, H.t('clockDone')); return; }
    setTimeout(() => { if (game.isConnected) draw(); }, 1200);
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) {
    const tot = r.h * 60 + r.m + r.add, ah = ((Math.floor(tot / 60) - 1) % 12) + 1, am = tot % 60;
    if (r.answer !== `${ah}:${am}`) return bad(id, `giờ sai ${r.h}:${r.m}+${r.add}`);
    if (r.choices.filter(c => c.k === r.answer).length !== 1 || new Set(r.choices.map(c => c.k)).size !== r.choices.length || r.choices.length < 3) return bad(id, 'đáp án đồng hồ không duy nhất');
    if (r.choices.some(c => { const [x, y] = c.k.split(':').map(Number); return x < 1 || x > 12 || y % 15; })) return bad(id, 'giờ lựa chọn sai');
  }
  return `đồng hồ: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  clockWhat: ['Đồng hồ chỉ', 'The time is'],
  clockAfter: ['Thêm {n} phút nữa là', '{n} minutes later it is'],
  clockNo: ['Chưa đúng. Nhìn kim ngắn để biết giờ, kim dài để biết phút.', 'Not yet. The short hand gives the hour, the long hand the minutes.'],
  clockNoAdd: ['Chưa đúng. Đọc giờ trên đồng hồ trước, rồi cộng thêm số phút.', 'Not yet. Read the clock first, then add the minutes.'],
  clockDone: ['Bé xem đồng hồ giỏi lắm!', 'You read the clock really well!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.clock .ticks line { stroke: var(--ink); stroke-width: .8; }
.clock-ask { font-size: 1.2rem; font-weight: 800; display: flex; gap: .5rem; align-items: center; justify-content: center; flex-wrap: wrap; }
.mslot.wide, .chip-num.wide { min-width: 6.5rem; font-size: 1.15rem; }
`;

export default { kind: 'clock', icon: '🕒', gen: genClock, screen: clock, check, text, css };
