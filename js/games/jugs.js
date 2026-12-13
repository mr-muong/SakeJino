// Mini-game 'jugs'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, wait, dragDrop, frame, pair } from './kit.js';

// ───────── jugs: measure water with cans (fill from the tap, pour, empty) ─────────
// gen: { caps: [[3, 5], …] pairs to pick from, steps: [lo, hi] fewest moves, tap: false + start: [...] = no tap / no sink }
// A move: { a: 'fill' | 'empty' | 'pour', i, j }. Win: some can holds exactly `target` litres.
export function jugMoves(caps, st, tap = true) {
  const out = [];
  caps.forEach((c, i) => {
    if (tap && st[i] < c) { const n = [...st]; n[i] = c; out.push([{ a: 'fill', i }, n]); }
    if (tap && st[i] > 0) { const n = [...st]; n[i] = 0; out.push([{ a: 'empty', i }, n]); }
    caps.forEach((cj, j) => {
      if (i === j || st[i] === 0 || st[j] === cj) return;
      const k = Math.min(st[i], cj - st[j]); const n = [...st]; n[i] -= k; n[j] += k; out.push([{ a: 'pour', i, j }, n]);
    });
  });
  return out;
}
// fewest moves from `start` to a state with `target` in some can (null if impossible), with the moves
export function jugSolve(caps, start, target, tap = true) {
  const seen = new Map([[start.join(), null]]);
  let q = [start];
  while (q.length) {
    const next = [];
    for (const st of q) {
      if (st.includes(target)) {
        const plan = []; let k = st.join();
        while (seen.get(k)) { const [prev, mv] = seen.get(k); plan.unshift(mv); k = prev; }
        return plan;
      }
      for (const [mv, n] of jugMoves(caps, st, tap)) { const k = n.join(); if (!seen.has(k)) { seen.set(k, [st.join(), mv]); next.push(n); } }
    }
    q = next;
  }
  return null;
}
export const jugWords = (mv, caps) => mv.a === 'fill' ? [`đổ đầy can ${caps[mv.i]} lít`, `fill the ${caps[mv.i]} L can`]
  : mv.a === 'empty' ? [`đổ bỏ can ${caps[mv.i]} lít`, `empty the ${caps[mv.i]} L can`]
    : [`rót can ${caps[mv.i]} lít sang can ${caps[mv.j]} lít`, `pour the ${caps[mv.i]} L can into the ${caps[mv.j]} L can`];
function genJugs(def, r) {
  const g = def.gen;
  const tap = g.tap !== false;
  for (let tries = 0; tries < 200; tries++) {
    const caps = [...r.pick(g.caps)];
    const start = g.start ? [...g.start] : caps.map(() => 0);
    const targets = r.shuffle(Array.from({ length: Math.max(...caps) }, (_, i) => i + 1).filter(t => !caps.includes(t) && !start.includes(t)));
    for (const target of targets) {
      const plan = jugSolve(caps, start, target, tap);
      if (!plan || plan.length < g.steps[0] || plan.length > g.steps[1]) continue;
      const v = { t: target, a: caps[0], b: caps[1], c: caps[2] ?? '', n: plan.length };
      const steps = plan.map(m => jugWords(m, caps));
      const list = i => steps.map(x => x[i]).join(' → ');
      return {
        kind: 'jugs', caps, start, tap, target, min: plan.length, plan,
        expr: `${caps.join(' L, ')} L → ${target} L`,
        say: tap
          ? pair(`Có ${caps.map(c => `can ${c} lít`).join(' và ')}. Hãy lấy đúng [t] lít nước! Kéo vòi 🚰 vào can để đổ đầy, kéo can này sang can kia để rót, kéo can vào chậu để đổ bỏ.`,
            `You have ${caps.map(c => `a ${c} L can`).join(' and ')}. Get exactly [t] litres! Drag the tap 🚰 onto a can to fill it, a can onto another to pour, a can onto the basin to empty it.`, v)
          : pair(`Chia nước: can to đang đầy. Chỉ được rót qua lại giữa các can (không có vòi, không đổ bỏ). Hãy làm cho một can có đúng [t] lít!`,
            `Share the water: the big can is full. You may only pour between cans (no tap, no emptying). Make one can hold exactly [t] litres!`, v),
        hints: [pair('Rót sang can nhỏ cho tới khi can nhỏ đầy: phần còn lại trong can to là số lít bằng hiệu hai can.', 'Pour into the small can until it is full: what is left in the big can is the difference.', v),
          [`Cách nhanh nhất ([n] bước): ${list(0)}.`.replace('[n]', plan.length), `Fastest way (${plan.length} moves): ${list(1)}.`]],
      };
    }
  }
  throw new Error('jugs: no puzzle');
}

// ───────── Jugs: fill, pour, empty ─────────
function jugs(def, lv, H) {
  let amt = [...lv.start], moves = 0, busy = false, done = false;
  const big = Math.max(...lv.caps);
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal">🎯 ${H.t('jugGoal', { t: lv.target })}</p>
    <div class="jug-row">
      ${lv.tap ? `<div class="tap" data-drag="tap"><span>🚰</span><small>${H.t('jugTap')}</small></div>` : ''}
      ${lv.caps.map((c, i) => `<div class="jug-cell"><div class="jug" data-drag="j${i}" data-drop="j${i}" style="--cap:${c};--h:${(c / big) * 100}%">
          <div class="jug-body"><div class="water"></div><div class="marks"></div><b class="jug-now"></b></div>
          <span class="jug-handle"></span></div><small class="jug-cap">${H.t('jugCan', { c })}</small></div>`).join('')}
      ${lv.tap ? `<div class="sink" data-drop="sink"><span>🪣</span><small>${H.t('jugSink')}</small></div>` : ''}
    </div>
    <div class="row center"><span class="pill jug-moves"></span><button class="btn small" data-act="redo">↺ ${H.t('jugRedo')}</button></div>`);
  const draw = () => {
    $$('.jug', game).forEach((j, i) => {
      $('.water', j).style.height = `${(amt[i] / lv.caps[i]) * 100}%`;
      $('.jug-now', j).textContent = `${amt[i]} L`;
      j.classList.toggle('goal', amt[i] === lv.target);
    });
    $('.jug-moves', game).textContent = H.t('jugMoves', { n: moves });
  };
  draw();
  const finish = () => {
    done = true; H.sfx.collect(); say('🎉 ' + H.t('jugDoneShort', { t: lv.target }), 'good', false);
    H.logResult('m', lv.expr, true);
    const stars = moves <= lv.min ? 3 : moves <= lv.min + 2 ? 2 : 1;
    setTimeout(() => H.win(def, stars, moves - lv.min, `<p class="equation">${lv.target} L ✓</p><p>${H.t('jugDone', { n: moves, m: lv.min })}</p>`, H.t('jugDoneShort', { t: lv.target })), 700);
  };
  const act = async mv => {
    busy = true; moves++;
    const j = i => $$('.jug', game)[i];
    if (mv.a === 'fill') {
      j(mv.i).classList.add('filling'); H.sfx.tap(); amt[mv.i] = lv.caps[mv.i]; draw(); await wait(700); j(mv.i).classList.remove('filling');
    } else if (mv.a === 'empty') {
      j(mv.i).classList.add('emptying'); H.sfx.trash(); await wait(350); amt[mv.i] = 0; draw(); await wait(500); j(mv.i).classList.remove('emptying');
    } else {
      const k = Math.min(amt[mv.i], lv.caps[mv.j] - amt[mv.j]);
      const a = j(mv.i), b = j(mv.j);
      const dir = a.getBoundingClientRect().left < b.getBoundingClientRect().left ? 1 : -1;
      a.style.setProperty('--tilt-dir', dir); a.classList.add('pouring'); b.classList.add('getting'); H.sfx.tap();
      await wait(350); amt[mv.i] -= k; amt[mv.j] += k; draw(); await wait(700);
      a.classList.remove('pouring'); b.classList.remove('getting');
    }
    busy = false;
    if (amt.includes(lv.target)) finish();
    else say(H.t('jugNow', { s: amt.map((x, i) => `${x}/${lv.caps[i]} L`).join(' · ') }), 'info', false);
  };
  $('[data-act="redo"]', game).onclick = () => {
    if (busy || done) return;
    amt = [...lv.start]; moves = 0; H.sfx.trash(); say('', 'info', false); draw();
  };
  return dragDrop(game, (el, tgt) => {
    if (busy || done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    const i = src === 'tap' ? -1 : +src.slice(1);
    if (src === 'tap' && to.startsWith('j')) {
      const k = +to.slice(1);
      if (amt[k] === lv.caps[k]) { say(H.t('jugFull')); return; }
      act({ a: 'fill', i: k }); return;
    }
    if (to === 'sink' && i >= 0) {
      if (!amt[i]) { say(H.t('jugEmptyAlready')); return; }
      act({ a: 'empty', i }); return;
    }
    if (i >= 0 && to.startsWith('j') && +to.slice(1) !== i) {
      const k = +to.slice(1);
      if (!amt[i]) { say(H.t('jugEmptyAlready')); return; }
      if (amt[k] === lv.caps[k]) { say(H.t('jugFull')); return; }
      act({ a: 'pour', i, j: k });
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const plan = jugSolve(lv.caps, lv.start, lv.target, lv.tap);
  if (!plan || plan.length !== lv.min) return bad(id, 'số bước ít nhất sai');
  // replay the model answer move by move
  let st = [...lv.start];
  for (const mv of lv.plan) {
    const next = jugMoves(lv.caps, st, lv.tap).find(([m]) => m.a === mv.a && m.i === mv.i && m.j === mv.j);
    if (!next) return bad(id, 'bước mẫu không làm được');
    st = next[1];
  }
  if (!st.includes(lv.target) || lv.caps.includes(lv.target) || lv.start.includes(lv.target)) return bad(id, 'đích sai');
  return `đong nước: can ${lv.caps.join(', ')} L${lv.tap ? '' : ' (không vòi)'} → ${lv.target} L, ít nhất ${lv.min} bước`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  jugGoal: ['Lấy đúng {t} lít nước', 'Get exactly {t} litres'],
  jugTap: ['Vòi nước', 'Tap'], jugSink: ['Đổ bỏ', 'Empty'], jugCan: ['Can {c} lít', '{c} L can'],
  jugRedo: ['Làm lại', 'Start again'], jugMoves: ['{n} bước', '{n} moves'],
  jugFull: ['Can này đầy rồi!', 'That can is already full!'], jugEmptyAlready: ['Can này đang rỗng!', 'That can is empty!'],
  jugNow: ['Bây giờ: {s}', 'Now: {s}'],
  jugDone: ['Bé làm trong {n} bước (ít nhất là {m} bước).', 'You did it in {n} moves (the fewest is {m}).'],
  jugDoneShort: ['Đúng {t} lít rồi!', 'Exactly {t} litres!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.jug-row { display: flex; align-items: flex-end; justify-content: center; gap: clamp(.5rem, 3vw, 1.6rem); flex-wrap: wrap; min-height: 15rem; padding: .5rem 0 1rem; }
.jug-cell { display: grid; justify-items: center; gap: .3rem; }
.jug-cap { font-weight: 800; }
.jug { position: relative; width: clamp(4.2rem, 17vw, 6.2rem); height: calc(1.55rem * var(--cap)); min-height: 4.2rem; max-height: 14rem;
  cursor: grab; touch-action: none; transform-origin: 50% 100%; transition: transform .35s ease; }
.jug-body { position: absolute; inset: 0; border: 3px solid #475569; border-top-width: 2px; border-radius: .5rem .5rem .9rem .9rem; overflow: hidden;
  background: rgba(255, 255, 255, .75); }
.jug .water { position: absolute; left: 0; right: 0; bottom: 0; height: 0; background: linear-gradient(180deg, #7dd3fc, #0284c7);
  transition: height .6s ease-in-out; }
.jug .water::before { content: ''; position: absolute; left: -10%; right: -10%; top: -4px; height: 8px; border-radius: 50%; background: #bae6fd; opacity: .9; }
.jug .marks { position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(to top, transparent 0 calc(100% / var(--cap) - 2px), rgba(71, 85, 105, .55) calc(100% / var(--cap) - 2px) calc(100% / var(--cap)));
  -webkit-mask: linear-gradient(90deg, #000 0 22%, transparent 22%); mask: linear-gradient(90deg, #000 0 22%, transparent 22%); }
.jug-now { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); text-align: center; font-size: 1.2rem; font-weight: 900; color: #0f172a;
  text-shadow: 0 0 4px #fff, 0 0 4px #fff; }
.jug-handle { position: absolute; right: -.9rem; top: 18%; width: .9rem; height: 40%; border: 3px solid #475569; border-left: 0; border-radius: 0 .6rem .6rem 0; }
.jug.goal .jug-body { border-color: #16a34a; box-shadow: 0 0 0 4px rgba(34, 197, 94, .35); }
.jug.sel .jug-body, .jug.drop-hot .jug-body { border-color: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 35%, transparent); }
.jug.dragging { opacity: .35; }
/* pouring: the can leans toward the other can and a stream falls */
.jug.pouring { transform: translateY(-1.2rem) rotate(calc(var(--tilt-dir, 1) * 38deg)); z-index: 3; }
.jug.pouring::after { content: ''; position: absolute; top: 0; left: calc(50% + var(--tilt-dir, 1) * 60%); width: 7px; height: 70%; border-radius: 4px;
  background: linear-gradient(180deg, #38bdf8, #0284c7); transform: rotate(calc(var(--tilt-dir, 1) * -38deg)); transform-origin: top; animation: stream .9s ease-in-out; }
.jug.getting .water::after, .jug.filling .water::after { content: ''; position: absolute; inset: 0; background: rgba(255, 255, 255, .35); animation: ripple .6s ease-in-out 2; }
.jug.filling::before { content: ''; position: absolute; left: 45%; bottom: 100%; width: 8px; height: 1.6rem; border-radius: 4px; background: #38bdf8; animation: stream .7s; }
.jug.emptying { transform: rotate(-100deg) translateX(-.5rem); }
.sink.drop-hot { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, var(--card)); }
@media (prefers-reduced-motion: reduce) {
  .jug, .jug .water { transition: none; }
}
`;

export default { kind: 'jugs', icon: '🫗', gen: genJugs, screen: jugs, check, text, css };
