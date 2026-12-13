// Mini-game 'balance'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── balance: make both pans weigh the same ─────────
function genBalance(def, r) {
  const g = def.gen;
  const rounds = [];
  for (let k = 0; k < (g.rounds || 3); k++) {
    for (let tries = 0; tries < 50; tries++) {
      const left = Array.from({ length: r.int(2, g.maxLeft || 3) }, () => r.int(3, 35));
      const sum = left.reduce((a, b) => a + b, 0);
      if (sum > 90) continue;
      const known = r.int(2, sum - 2);
      const ans = sum - known;
      const choices = r.shuffle([...new Set([ans, ans + 1, ans - 1, ans + 10, ans - 10].filter(x => x > 0))]).slice(0, 4);
      if (!choices.includes(ans)) choices[0] = ans;
      rounds.push({ left, known, answer: ans, sum, choices: r.shuffle(choices), expr: `${left.join(' + ')} = ${known} + ${ans}` });
      break;
    }
  }
  if (rounds.length < (g.rounds || 3)) return null;
  return {
    kind: 'balance', rounds,
    say: pair('Cân thăng bằng: kéo quả cân đúng sang đĩa bên phải để hai bên nặng BẰNG nhau.',
      'Balance the scales: drag the right weight onto the right pan so both sides weigh the SAME.'),
    hints: [pair('Cộng hết bên trái trước. Bên phải còn thiếu bao nhiêu nữa?', 'Add up the left side first. How much is the right side still missing?'),
      pair('Lấy tổng bên trái trừ đi quả cân đã có bên phải.', 'Take the left total minus the weight already on the right.')],
  };
}

// ───────── Balance scales ─────────
function balance(def, lv, H) {
  let mistakes = 0, round = 0;
  const { game, say, nope } = frame(def, lv, H, `<div class="scale-wrap"></div><div class="tray"></div><p class="center muted round-n"></p>`);
  const draw = (tilt = 1) => {
    const r = lv.rounds[round];
    $('.scale-wrap', game).innerHTML = `
      <div class="scale" style="--tilt:${tilt}">
        <div class="beam"><div class="pan l">${r.left.map(w => `<span class="wt">${w}</span>`).join('')}</div>
          <div class="pan r" data-drop="pan"><span class="wt">${r.known}</span><span class="wt q">?</span></div></div>
        <div class="post"></div>
      </div>`;
    $('.tray', game).innerHTML = r.choices.map(n => `<span class="chip-num wt-chip" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'pan') return;
    const r = lv.rounds[round], n = +el.dataset.drag;
    if (n !== r.answer) {
      mistakes++; nope(tgt); H.logResult('m', r.expr, false);
      const total = r.known + n;
      $('.scale', game).style.setProperty('--tilt', total > r.sum ? -1 : 1);
      say(H.t(total > r.sum ? 'balHeavy' : 'balLight', { l: r.sum, r: total }));
      return;
    }
    H.logResult('m', r.expr, true);
    $('.wt.q', game).textContent = n; $('.wt.q', game).classList.add('right');
    $('.scale', game).style.setProperty('--tilt', 0); H.sfx.collect();
    say(`${r.left.join(' + ')} = ${r.known} + ${n} = ${r.sum} ⚖️`, 'good', false);
    el.remove();
    round++;
    if (round === lv.rounds.length) { H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${r.expr}</p><p>${H.t('balDone')}</p>`, H.t('balDone')); return; }
    setTimeout(() => { if (game.isConnected) draw(); }, 1300);
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) {
    const sum = r.left.reduce((a, b) => a + b, 0);
    if (sum !== r.known + r.answer || r.answer <= 0 || sum > 100 || !r.choices.includes(r.answer) || new Set(r.choices).size !== r.choices.length) return bad(id, `cân sai ${r.expr}`);
  }
  return `cân: ${lv.rounds.map(r => r.expr).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  balHeavy: ['Bên phải nặng quá: trái {l}, phải {r}.', 'The right side is too heavy: left {l}, right {r}.'],
  balLight: ['Bên phải còn nhẹ: trái {l}, phải mới {r}.', 'The right side is still too light: left {l}, right only {r}.'],
  balDone: ['Cân nào cũng thăng bằng!', 'Every scale is balanced!'],
};

export default { kind: 'balance', icon: '⚖️', gen: genBalance, screen: balance, check, text };
