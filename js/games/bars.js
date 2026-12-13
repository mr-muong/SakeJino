// Mini-game 'bars'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── bars: a bar model for "more than / fewer than" word problems ─────────
const BAR_THINGS = [['🌸', 'bông hoa', 'flowers'], ['🍬', 'viên kẹo', 'sweets'], ['📒', 'quyển vở', 'notebooks'], ['🐟', 'con cá', 'fish'], ['🎈', 'quả bóng bay', 'balloons'], ['🍊', 'quả cam', 'oranges']];
const BAR_NAMES = [['Lan', 'Minh'], ['An', 'Hoa'], ['Nam', 'Mai'], ['Bình', 'Thu']];
function genBars(def, r) {
  const g = def.gen;
  const rounds = [];
  for (const mode of (g.modes || ['more', 'less']).slice(0, g.rounds || 2)) {
    const [p1, p2] = r.pick(BAR_NAMES);
    const [emoji, vi, en] = r.pick(BAR_THINGS);
    const a = r.int(g.min || 12, g.max || 40), d = r.int(3, Math.min(15, a - 3));
    const b = mode === 'more' ? a + d : a - d;
    const text = mode === 'more'
      ? [`${p1} có ${a} ${vi}. ${p2} có nhiều hơn ${p1} ${d} ${vi}. Hỏi ${p2} có bao nhiêu ${vi}?`, `${p1} has ${a} ${en}. ${p2} has ${d} more than ${p1}. How many ${en} does ${p2} have?`]
      : [`${p1} có ${a} ${vi}. ${p2} có ít hơn ${p1} ${d} ${vi}. Hỏi ${p2} có bao nhiêu ${vi}?`, `${p1} has ${a} ${en}. ${p2} has ${d} fewer than ${p1}. How many ${en} does ${p2} have?`];
    const nums = r.shuffle([...new Set([b, mode === 'more' ? a - d : a + d, b + 1, b - 1, b + 10].filter(x => x > 0 && x !== b))]).slice(0, 2);
    rounds.push({ mode, p1, p2, emoji, a, d, b, text, op: mode === 'more' ? '+' : '−', nums: r.shuffle([b, ...nums]) });
  }
  return {
    kind: 'bars', rounds, expr: rounds.map(x => `${x.a} ${x.op} ${x.d} = ${x.b}`).join('; '),
    say: pair('Sơ đồ đoạn thẳng: kéo các số vào đúng chỗ trên sơ đồ, chọn phép tính, rồi chọn đáp án.', 'Bar model: drag the numbers onto the right places in the picture, choose + or −, then pick the answer.'),
    hints: [pair('"Nhiều hơn" thì đoạn của bạn thứ hai dài hơn: làm phép cộng. "Ít hơn" thì ngắn hơn: làm phép trừ.', '"More" makes the second bar longer: add. "Fewer" makes it shorter: subtract.'),
      pair('Phần chênh lệch là đoạn có màu khác ở cuối thanh dài hơn.', 'The difference is the part in another colour at the end of the longer bar.')],
  };
}

// ───────── Bar model: more than / fewer than ─────────
function bars(def, lv, H) {
  let round = 0, mistakes = 0, stage = 0, placed = {}, op = null;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="bar-text card"></p>
    <div class="bar-model"></div>
    <div class="bar-step"></div>
    <p class="center muted round-n"></p>`);
  const slot = (k, cls = '') => `<span class="bslot ${cls} ${placed[k] != null ? 'filled' : ''}" data-drop="${k}">${placed[k] ?? '…'}</span>`;
  const draw = () => {
    const rd = lv.rounds[round];
    const big = Math.max(rd.a, rd.b), pc = v => `${(v / big) * 100}%`;
    const small = Math.min(rd.a, rd.b);
    $('.bar-text', game).innerHTML = `${rd.emoji} ${H.tr(rd.text)}`;
    // the longer bar carries the difference part at its end; a brace under a row labels the whole row
    const row = (name, parts, braceKey) => `<div class="brow"><span class="bname">${name}</span><div class="bwrap"><div class="btrack">
        ${parts.map(p => `<div class="bbar ${p.diff ? 'diff' : ''}" style="width:${pc(p.len)}">${p.key ? slot(p.key) : ''}</div>`).join('')}</div>
        ${braceKey ? `<div class="bbrace" style="width:${pc(big)}">${slot(braceKey)}</div>` : ''}</div></div>`;
    $('.bar-model', game).innerHTML = rd.mode === 'more'
      ? row(rd.p1, [{ len: rd.a, key: 'a' }]) + row(rd.p2, [{ len: small }, { len: rd.d, key: 'd', diff: true }], 'q')
      : row(rd.p1, [{ len: small }, { len: rd.d, key: 'd', diff: true }], 'a') + row(rd.p2, [{ len: rd.b, key: 'q' }]);
    const step = $('.bar-step', game);
    if (stage === 0) step.innerHTML = `<p class="muted center">${H.t('barPlace')}</p><div class="tray">${[['a', rd.a], ['d', rd.d], ['q', '?']].filter(([k]) => placed[k] == null).map(([k, v]) => `<span class="chip-num" data-drag="${k}">${v}</span>`).join('')}</div>`;
    else if (stage === 1) step.innerHTML = `<p class="center box-eq"><b>${rd.a}</b> <span class="mbox-slot" data-drop="op">?</span> <b>${rd.d}</b> = ?</p><div class="tray"><span class="chip-num rule" data-drag="o+">+</span><span class="chip-num rule" data-drag="o−">−</span></div>`;
    else step.innerHTML = `<p class="center box-eq"><b>${rd.a}</b> <b>${op}</b> <b>${rd.d}</b> = <span class="mbox-slot" data-drop="ans">?</span></p><div class="tray">${rd.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    const rd = lv.rounds[round], src = el.dataset.drag, to = tgt.dataset.drop;
    if (stage === 0 && ['a', 'd', 'q'].includes(src)) {
      if (src !== to) { mistakes++; nope(tgt); say(H.t(src === 'd' ? 'barDiff' : src === 'q' ? 'barAsk' : 'barA', { p: rd.p1, q: rd.p2 })); return; }
      placed[src] = src === 'q' ? '?' : rd[src]; H.sfx.drop(); say('', 'info', false);
      if (Object.keys(placed).length === 3) stage = 1;
      draw(); return;
    }
    if (stage === 1 && src[0] === 'o' && to === 'op') {
      const o = src.slice(1);
      if (o !== rd.op) { mistakes++; nope(tgt); say(H.t(rd.mode === 'more' ? 'barMore' : 'barLess', { q: rd.p2 })); return; }
      op = o; stage = 2; H.sfx.drop(); say('', 'info', false); draw(); return;
    }
    if (stage === 2 && src[0] === 'n' && to === 'ans') {
      const n = +src.slice(1), expr = `${rd.a} ${rd.op} ${rd.d} = ${rd.b}`;
      if (n !== rd.b) { mistakes++; H.logResult('m', expr, false); nope(tgt); say(H.t('barNo', { n })); return; }
      H.logResult('m', expr, true); H.sfx.collect(); tgt.textContent = n;
      say(`✅ ${expr}. ${H.t('barOk', { q: rd.p2, n: rd.b })}`, 'good', false);
      round++;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('barDone')}</p>`, H.t('barDone')), 1100); return; }
      setTimeout(() => { stage = 0; placed = {}; op = null; if (game.isConnected) { say('', 'info', false); draw(); } }, 1700);
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (rd.b !== (rd.mode === 'more' ? rd.a + rd.d : rd.a - rd.d) || rd.b <= 0) return bad(id, 'sơ đồ sai');
    if (!rd.nums.includes(rd.b) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ đáp án thiếu hoặc trùng');
  }
  return `sơ đồ: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  barPlace: ['Kéo từng thẻ số vào chỗ đúng trên sơ đồ.', 'Drag each number card onto the right place in the picture.'],
  barA: ['Số này là của {p}: đặt vào thanh của {p}.', 'This number is {p}\'s: put it on {p}\'s bar.'],
  barDiff: ['Số này là phần hơn kém: đặt vào đoạn có màu khác.', 'This number is the difference: put it on the part in another colour.'],
  barAsk: ['Dấu ? là điều phải tìm: số của {q}.', 'The ? is what we must find: how many {q} has.'],
  barMore: ['{q} có nhiều hơn: thanh dài hơn, ta làm phép cộng.', '{q} has more: the bar is longer, so we add.'],
  barLess: ['{q} có ít hơn: thanh ngắn hơn, ta làm phép trừ.', '{q} has fewer: the bar is shorter, so we subtract.'],
  barNo: ['{n} chưa đúng. Tính lại phép tính nhé.', '{n} is not right. Work the sum out again.'],
  barOk: ['{q} có {n}.', '{q} has {n}.'],
  barDone: ['Bé dùng sơ đồ đoạn thẳng giỏi lắm!', 'You are great with bar models!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* bar model */
.bar-text { font-size: 1.1rem; font-weight: 700; padding: .7rem; margin: 0 0 .8rem; }
.bar-model { display: grid; gap: .9rem; margin-bottom: .8rem; width: 100%; max-width: 34rem; justify-self: center; }
.bwrap, .btrack { width: 100%; }
.brow { display: grid; grid-template-columns: 4.5rem 1fr; gap: .5rem; align-items: start; }
.bname { font-weight: 800; padding-top: .5rem; }
.btrack { display: flex; }
.bbar { height: 2.6rem; background: #93c5fd; border: 2px solid var(--line); display: grid; place-items: center; }
.bbar + .bbar { border-left: none; }
.bbar.diff { background: repeating-linear-gradient(45deg, #fdba74 0 8px, #fed7aa 8px 16px); }
.bbrace { margin-top: .2rem; border: 2px solid var(--line); border-top: none; height: .7rem; border-radius: 0 0 .6rem .6rem; display: flex; justify-content: center; }
.bbrace .bslot { transform: translateY(.5rem); }
.bslot { display: inline-grid; place-items: center; min-width: 2.6rem; height: 2rem; padding: 0 .3rem; border-radius: .5rem; border: 2px dashed var(--line); background: #fff; font-weight: 900; }
.bslot.filled { border-style: solid; background: #fef9c3; }
.bslot.drop-hot { outline: 3px solid var(--accent); }
.bar-step { margin-top: 1rem; }
.bwrap:has(.bbrace) { padding-bottom: 1.5rem; }
`;

export default { kind: 'bars', icon: '📊', gen: genBars, screen: bars, check, text, css };
