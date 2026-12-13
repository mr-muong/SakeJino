// Mini-game 'box'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';
import { inRange } from './shared.js';

// ───────── box: mystery box sums ? + 7 = 15, 20 − ? = 12 ─────────
// gen: { max, rounds, forms: ['a?', '?a', 's?', '?s'] }  (a = add, s = subtract; ? = where the box is)
function genBox(def, r) {
  const g = def.gen, max = g.max || 50;
  const forms = g.forms || ['?a', 'a?', 's?', '?s'];
  const rounds = [];
  const seen = new Set();
  for (let tries = 0; rounds.length < (g.rounds || 4) && tries < 200; tries++) {
    const form = forms[rounds.length % forms.length];
    const c = r.int(Math.min(10, max - 2), max), a = r.int(2, c - 2), b = c - a; // a + b = c
    let left, right, ans;
    if (form === '?a') { left = ['?', '+', a]; right = c; ans = b; }
    else if (form === 'a?') { left = [a, '+', '?']; right = c; ans = b; }
    else if (form === 's?') { left = [c, '−', '?']; right = a; ans = b; }
    else { left = ['?', '−', a]; right = b; ans = c; }
    const key = left.join(' ') + right;
    if (seen.has(key)) continue;
    seen.add(key);
    const wrongOp = form === '?s' ? Math.abs(b - a) : c + a; // a common slip: the wrong operation
    const nums = r.shuffle([...new Set([ans, ans + 1, ans - 1, ans + 10, wrongOp].filter(x => x > 0 && x <= 100 && x !== ans))]).slice(0, 3);
    rounds.push({ left, right, ans, nums: r.shuffle([ans, ...nums]), expr: `${left.join(' ').replace('?', ans)} = ${right}` });
  }
  if (rounds.length < (g.rounds || 4)) return null;
  const v = { e: `${rounds[0].left.join(' ')} = ${rounds[0].right}` };
  return {
    kind: 'box', rounds, expr: rounds.map(x => x.expr).join('; '),
    say: pair('Hộp bí ẩn 📦 giấu một số. Kéo số đúng vào hộp để hai bên cân bằng nhau.', 'The mystery box 📦 hides a number. Drag the right number into the box so both sides balance.', v),
    hints: [pair('Hộp + số kia = kết quả: lấy kết quả trừ số kia. Số lớn − hộp = số nhỏ: lấy số lớn trừ số nhỏ.', 'Box + number = result: take the number away from the result. Big − box = small: big minus small.', v),
      pair('Thử thay từng số vào hộp rồi tính xem có đúng không.', 'Try each number in the box and work it out.', v)],
  };
}

// ───────── Mystery box: ? + 7 = 15 on a balance ─────────
function box(def, lv, H) {
  let round = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="box-eq"></div>
    <div class="scale-wrap"></div>
    <div class="tray box-tray"></div>
    <p class="center muted round-n"></p>`);
  const val = (rd, x) => { const [p, op, q] = rd.left.map(v => (v === '?' ? x : v)); return op === '+' ? p + q : p - q; };
  const draw = (put = null) => {
    const rd = lv.rounds[round];
    const side = rd.left.map(v => (v === '?' ? `<span class="mbox-slot ${put != null ? 'filled' : ''}" data-drop="box">${put ?? '📦'}</span>` : `<b>${v}</b>`)).join(' ');
    $('.box-eq', game).innerHTML = `${side} <b>=</b> <b>${rd.right}</b>`;
    const l = put == null ? null : val(rd, put);
    const tilt = l == null ? 0 : Math.max(-1, Math.min(1, (l - rd.right) / 5));
    $('.scale-wrap', game).innerHTML = `<div class="scale" style="--tilt:${tilt}"><div class="beam">
        <div class="pan l"><span class="pan-v">${l == null ? '?' : l}</span></div><div class="pan r"><span class="pan-v">${rd.right}</span></div></div><div class="post"></div></div>`;
    $('.box-tray', game).innerHTML = rd.nums.map(n => `<span class="chip-num" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'box') return;
    const rd = lv.rounds[round], n = +el.dataset.drag;
    draw(n);
    if (n !== rd.ans) {
      mistakes++; H.logResult('m', rd.expr, false); nope($('.mbox-slot', game));
      say(H.t('boxNo', { n, v: val(rd, n), r: rd.right }));
      busy = true; setTimeout(() => { busy = false; if (game.isConnected) draw(); }, 1300);
      return;
    }
    H.logResult('m', rd.expr, true); H.sfx.collect(); say(`⚖️ ${H.t('boxOk', { e: rd.expr })}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('boxDone')}</p>`, H.t('boxDone')), 800); return; }
    setTimeout(() => { busy = false; if (game.isConnected) { say('', 'info', false); draw(); } }, 1300);
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    const val = x => { const [p, op, q] = rd.left.map(v => (v === '?' ? x : v)); return op === '+' ? p + q : p - q; };
    if (val(rd.ans) !== rd.right) return bad(id, `hộp bí ẩn sai: ${rd.expr}`);
    if (!rd.nums.includes(rd.ans) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ số thiếu hoặc trùng');
    if (rd.nums.filter(x => val(x) === rd.right).length !== 1) return bad(id, 'nhiều thẻ cùng đúng');
    if (rd.nums.some(x => !inRange(x))) return bad(id, 'số ngoài 0–100');
  }
  return `hộp bí ẩn: ${lv.rounds.map(x => `${x.left.join(' ')} = ${x.right}`).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  boxNo: ['Bỏ {n} vào hộp thì bên trái bằng {v}, bên phải là {r}. Chưa cân bằng!', 'With {n} in the box the left side is {v}, the right side is {r}. Not balanced!'],
  boxOk: ['Cân bằng: {e}', 'Balanced: {e}'],
  boxDone: ['Bé tìm ra mọi số trong hộp bí ẩn!', 'You found every number in the mystery boxes!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.pan-v { font-size: 1.5rem; font-weight: 900; padding: .2rem .7rem; border-radius: .6rem; background: var(--card); border: 2px solid var(--line); }
`;

export default { kind: 'box', icon: '📦', gen: genBox, screen: box, check, text, css };
