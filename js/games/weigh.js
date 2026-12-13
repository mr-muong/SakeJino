// Mini-game 'weigh'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ───────── weigh: measure rice on a pan balance with kilogram weights ─────────
// gen: { sets: [[1, 2, 5], …], both: true = the answer needs weights on both pans, rounds }
// A weight on the rice pan takes away; on the other pan adds: rice = right − left weights.
export function weighWays(weights, target) {
  const ways = [];
  const go = (i, side) => {
    if (i === weights.length) {
      const sum = side.reduce((a, s, k) => a + s * weights[k], 0);
      if (sum === target) ways.push([...side]);
      return;
    }
    for (const s of [0, 1, -1]) { side[i] = s; go(i + 1, side); }
  };
  go(0, []);
  return ways; // each: per weight 1 = other pan, -1 = rice pan, 0 = unused
}
function genWeigh(def, r) {
  const g = def.gen;
  const rounds = [];
  const used = new Set();
  for (let tries = 0; rounds.length < (g.rounds || 2) && tries < 500; tries++) {
    const weights = [...r.pick(g.sets)];
    const total = weights.reduce((a, b) => a + b, 0);
    const target = r.int(1, total);
    if (used.has(`${weights}:${target}`) || weights.includes(target)) continue;
    const ways = weighWays(weights, target);
    const oneSide = ways.filter(w => !w.includes(-1));
    if (g.both ? (oneSide.length || !ways.length) : !oneSide.length) continue;
    used.add(`${weights}:${target}`);
    const way = (g.both ? ways : oneSide).sort((a, b) => a.filter(Boolean).length - b.filter(Boolean).length)[0];
    rounds.push({ weights, target, way });
  }
  const r0 = rounds[0];
  const v = { t: r0.target, w: r0.weights.join(', ') };
  const tell = rd => {
    const on = s => rd.weights.filter((_, k) => rd.way[k] === s);
    const right = on(1), left = on(-1);
    return [`${rd.target} kg: ${right.join(' kg + ')} kg ở đĩa bên kia${left.length ? `, ${left.join(' kg + ')} kg đặt cùng đĩa với gạo` : ''}.`,
      `${rd.target} kg: ${right.join(' kg + ')} kg on the other pan${left.length ? `, ${left.join(' kg + ')} kg on the rice pan` : ''}.`];
  };
  return {
    kind: 'weigh', both: !!g.both, rounds,
    expr: rounds.map(x => `${x.target} kg [${x.weights}]`).join(', '),
    say: pair(`Cân đúng [t] kg gạo! Kéo quả cân lên đĩa cân, kéo bao gạo 🌾 vào đĩa gạo để xúc thêm gạo (chạm vào gạo để bớt). Khi cân thăng bằng là xong.${g.both ? ' Mẹo: quả cân cũng có thể đặt cùng đĩa với gạo!' : ''}`,
      `Weigh exactly [t] kg of rice! Drag weights onto the pans, drag the rice sack 🌾 onto the rice pan to add rice (tap the rice to take some back). When the scale balances, you are done.${g.both ? ' Tip: a weight can also go on the rice pan!' : ''}`, v),
    hints: [g.both ? pair('Quả cân đặt cùng đĩa với gạo thì bị trừ đi: gạo = (quả cân đĩa kia) − (quả cân đĩa gạo).', 'A weight on the rice pan takes away: rice = (weights on the other pan) − (weights on the rice pan).', v)
      : pair('Chọn vài quả cân cộng lại bằng [t] kg, đặt sang đĩa bên kia, rồi đổ gạo tới khi thăng bằng.', 'Pick weights that add up to [t] kg, put them on the other pan, then add rice until it balances.', v),
      tell(r0)],
  };
}

// ───────── Weigh rice on a pan balance ─────────
function weigh(def, lv, H) {
  let round = 0, mistakes = 0, rice = 0, where = [], done = false, lastBal = false;
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal"></p>
    <div class="scale-wrap"></div>
    <div class="weigh-shelf">
      <div class="sack" data-drag="rice"><span>🌾</span><small>${H.t('riceSack')}</small></div>
      <div class="wshelf" data-drop="shelf"></div>
    </div>
    <p class="center muted round-n"></p>`);
  const wt = (w, k) => `<span class="kg" data-drag="w${k}" style="--s:${0.8 + w * 0.05}">${w}<small>kg</small></span>`;
  const draw = () => {
    const rd = lv.rounds[round];
    const left = rd.weights.reduce((a, w, k) => a + (where[k] === 'l' ? w : 0), rice);
    const right = rd.weights.reduce((a, w, k) => a + (where[k] === 'r' ? w : 0), 0);
    const tilt = Math.max(-1, Math.min(1, (left - right) / 3));
    $('.jug-goal', game).innerHTML = `🎯 ${H.t('riceGoal', { t: rd.target })}`;
    $('.scale-wrap', game).innerHTML = `
      <div class="scale" style="--tilt:${tilt}">
        <div class="beam"><div class="pan l" data-drop="l">${rice ? `<span class="rice" style="--n:${rice}"></span>` : `<small class="muted">${H.t('ricePan')}</small>`}${rd.weights.map((w, k) => (where[k] === 'l' ? wt(w, k) : '')).join('')}</div>
          <div class="pan r" data-drop="r">${rd.weights.map((w, k) => (where[k] === 'r' ? wt(w, k) : '')).join('')}</div></div>
        <div class="post"></div>
      </div>`;
    $('.wshelf', game).innerHTML = rd.weights.map((w, k) => (where[k] ? '' : wt(w, k))).join('') || `<span class="muted small">${H.t('shelfEmpty')}</span>`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    return { left, right };
  };
  const start = () => { rice = 0; where = lv.rounds[round].weights.map(() => null); lastBal = false; draw(); };
  const check = () => {
    const rd = lv.rounds[round];
    const { left, right } = draw();
    if (left !== right || !rice || !where.some(Boolean)) { lastBal = false; return; }
    if (rice === rd.target) {
      H.logResult('m', `${rd.target} kg [${rd.weights}]`, true); H.sfx.collect();
      say(`⚖️ ${H.t('riceOk', { t: rd.target })}`, 'good', false);
      round++; done = true;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('riceDone')}</p>`, H.t('riceDone')), 900); return; }
      setTimeout(() => { if (!game.isConnected) return; done = false; start(); }, 1600);
      return;
    }
    if (!lastBal) { mistakes++; H.logResult('m', `${rd.target} kg [${rd.weights}]`, false); H.sfx.oops(); say(H.t('riceWrong', { t: rd.target })); }
    lastBal = true;
  };
  // tap the rice to take one scoop back
  game.addEventListener('click', e => {
    if (done || !e.target.closest('.rice')) return;
    rice = Math.max(0, rice - 1); H.sfx.trash(); check();
  });
  start();
  return dragDrop(game, (el, tgt) => {
    if (done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src === 'rice') {
      if (to !== 'l') { say(H.t('riceWhere')); return; }
      if (rice < 30) { rice++; H.sfx.tap(); check(); }
      return;
    }
    if (src.startsWith('w')) {
      const k = +src.slice(1);
      where[k] = to === 'l' ? 'l' : to === 'r' ? 'r' : null; H.sfx.drop(); check();
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) {
    const ways = weighWays(r.weights, r.target);
    const one = ways.some(w => !w.includes(-1));
    if (!ways.length || (lv.both && one) || (!lv.both && !one)) return bad(id, `cân ${r.target} kg không đúng kiểu`);
    if (r.weights.includes(r.target)) return bad(id, 'một quả cân đã bằng đích');
    if (r.way.reduce((a, s, k) => a + s * r.weights[k], 0) !== r.target) return bad(id, 'cách mẫu sai');
  }
  return `cân gạo${lv.both ? ' (hai đĩa)' : ''}: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  riceGoal: ['Cân đúng {t} kg gạo', 'Weigh exactly {t} kg of rice'], riceSack: ['Bao gạo', 'Rice sack'],
  ricePan: ['đĩa gạo', 'rice pan'], shelfEmpty: ['Hết quả cân', 'No weights left'],
  riceOk: ['Thăng bằng! Đúng {t} kg gạo.', 'Balanced! Exactly {t} kg of rice.'],
  riceWrong: ['Cân thăng bằng rồi, nhưng gạo chưa phải {t} kg. Xem lại quả cân nhé!', 'It balances, but that is not {t} kg of rice. Check the weights!'],
  riceWhere: ['Đổ gạo vào đĩa gạo (bên trái) nhé.', 'Pour the rice onto the rice pan (left).'],
  riceDone: ['Bé cân gạo giỏi quá!', 'You are great at weighing rice!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.kg { display: inline-grid; place-items: center; width: calc(2.4rem * var(--s)); height: calc(2.6rem * var(--s)); border-radius: 40% 40% .4rem .4rem;
  background: linear-gradient(180deg, #64748b, #334155); color: #fff; font-weight: 900; font-size: 1rem; line-height: .9; cursor: grab; touch-action: none;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, .25); }
.kg small { font-size: .6rem; font-weight: 700; }
.kg.sel { outline: 3px solid var(--accent); }
.weigh-shelf { display: flex; gap: 1rem; align-items: center; justify-content: center; flex-wrap: wrap; margin-top: 1rem; }
.wshelf { display: flex; gap: .5rem; align-items: flex-end; min-height: 3.6rem; min-width: 10rem; padding: .4rem .8rem; border-radius: var(--radius);
  background: color-mix(in srgb, var(--ink) 8%, var(--card)); border-bottom: 5px solid #92400e; justify-content: center; }
`;

export default { kind: 'weigh', icon: '🌾', gen: genWeigh, screen: weigh, check, text, css };
