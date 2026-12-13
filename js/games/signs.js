// Mini-game 'signs'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';
import { applyRule, ruleName } from './shared.js';

// ───────── signs: a road with number signs; choose one sign at each fork so the box ends on the flag number ─────────
// gen: { stages: 3, ops: ['+1','+2','+3','-1','-2','x2'], rounds }
export function signPaths(start, stages) {
  let out = [{ v: start, pick: [], low: start }];
  for (const st of stages) out = out.flatMap(p => st.map((op, i) => { const v = applyRule(op, p.v); return { v, pick: [...p.pick, i], low: Math.min(p.low, v) }; }));
  return out; // low = smallest number the box held on the way (never below 0 for grade 2)
}
function genSigns(def, r) {
  const g = def.gen;
  const ops = g.ops || ['+1', '+2', '+3', '-1', '-2', 'x2'];
  const rounds = [];
  for (let tries = 0; rounds.length < (g.rounds || 2) && tries < 300; tries++) {
    const start = r.int(1, 6);
    const stages = Array.from({ length: g.stages || 3 }, () => r.shuffle(ops).slice(0, 2));
    const paths = signPaths(start, stages);
    if (paths.some(p => p.low < 0 || p.v > 40)) continue;
    const goal = r.pick(paths).v;
    const ways = paths.filter(p => p.v === goal).length;
    if (ways > 2 || ways === paths.length) continue;
    rounds.push({ start, stages, goal, way: paths.find(p => p.v === goal).pick });
  }
  if (rounds.length < (g.rounds || 2)) return null;
  const rd = rounds[0];
  const v = { s: rd.start, g: rd.goal, w: rd.way.map((i, k) => ruleName(rd.stages[k][i])).join(', ') };
  return {
    kind: 'signs', rounds, expr: rounds.map(x => `${x.start}→${x.goal}`).join(', '),
    say: pair('Hộp 🎒 bắt đầu bằng số ở đầu đường. Mỗi ngã rẽ có hai biển báo: đi qua biển nào thì số trong hộp đổi theo biển đó. Chọn đường để tới cờ 🚩 hộp có đúng số ghi trên cờ.',
      'The box 🎒 starts with the number at the start of the road. Each fork has two signs: the one you pass changes the number in the box. Choose the way so the box holds exactly the flag 🚩 number at the end.', v),
    hints: [pair('Tính từ cờ ngược lại cũng được: số cuối cùng là số trên cờ, trước đó hộp phải có bao nhiêu?', 'You can work back from the flag: the last number is the flag number, what must the box hold before that?', v),
      pair('Ở ván đầu, một đường đúng là: [w].', 'In the first round, one right way is: [w].', v)],
  };
}

// ───────── Road of signs: pick one sign at each fork ─────────
function signs(def, lv, H) {
  let round = 0, mistakes = 0, pick = [], busy = false;
  const { game, say } = frame(def, lv, H, `
    <div class="road"></div>
    <div class="row center"><span class="chip-num bag-chip" data-drag="bag">🎒</span><button class="btn" data-act="again">↺ ${H.t('signsAgain')}</button></div>
    <p class="center muted round-n"></p>`);
  const value = () => pick.reduce((v, i, k) => applyRule(lv.rounds[round].stages[k][i], v), lv.rounds[round].start);
  const draw = () => {
    const rd = lv.rounds[round];
    const at = pick.length;
    $('.road', game).innerHTML = `<div class="r-start"><span class="bag-ico">🎒</span><b>${rd.start}</b></div>`
      + rd.stages.map((st, k) => `<span class="r-arrow">→</span><div class="r-fork ${k === at ? 'now' : ''}">${st.map((op, i) => `<button class="sign ${pick[k] === i ? 'on' : ''} ${pick[k] != null && pick[k] !== i ? 'off' : ''}" ${k === at ? `data-drop="s${i}" data-sign="${i}"` : 'disabled'}>${ruleName(op)}</button>`).join('')}</div>`).join('')
      + `<span class="r-arrow">→</span><div class="r-goal">🚩<b>${rd.goal}</b></div>`;
    $('.bag-chip', game).innerHTML = `🎒 ${value()}`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  const choose = i => {
    const rd = lv.rounds[round];
    if (busy || pick.length >= rd.stages.length) return;
    pick.push(i); H.sfx.tap(); draw();
    if (pick.length < rd.stages.length) return;
    const v = value();
    if (v !== rd.goal) {
      mistakes++; H.logResult('m', `${rd.start}→${rd.goal}`, false); H.sfx.oops();
      say(H.t('signsNo', { v, g: rd.goal }));
      busy = true; setTimeout(() => { busy = false; pick = []; if (game.isConnected) draw(); }, 1600);
      return;
    }
    H.logResult('m', `${rd.start}→${rd.goal}`, true); H.sfx.collect(); say(`🚩 ${H.t('signsOk', { g: rd.goal })}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('signsDone')}</p>`, H.t('signsDone')), 900); return; }
    setTimeout(() => { busy = false; pick = []; if (game.isConnected) { say('', 'info', false); draw(); } }, 1500);
  };
  game.addEventListener('click', e => { const s = e.target.closest('[data-sign]'); if (s && !e.target.closest('.sel')) choose(+s.dataset.sign); });
  $('[data-act="again"]', game).onclick = () => { if (busy) return; pick = []; H.sfx.trash(); draw(); };
  draw();
  return dragDrop(game, (el, tgt) => { if (el.dataset.drag === 'bag' && tgt.dataset.sign != null) choose(+tgt.dataset.sign); });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    const paths = signPaths(rd.start, rd.stages);
    const v = rd.way.reduce((x, i, k) => applyRule(rd.stages[k][i], x), rd.start);
    if (v !== rd.goal) return bad(id, 'đường mẫu không tới đúng số');
    if (paths.every(p => p.v === rd.goal)) return bad(id, 'đường nào cũng đúng');
    if (paths.some(p => p.low < 0)) return bad(id, 'có đường đi qua số âm');
  }
  return `biển báo: ${lv.rounds.map(x => `${x.start} [${x.stages.map(st => st.map(ruleName).join('/')).join(' ')}] → ${x.goal}`).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  signsAgain: ['Đi lại', 'Start again'],
  signsNo: ['Tới cờ hộp có {v}, nhưng cần {g}. Thử đường khác!', 'At the flag the box holds {v}, but it needs {g}. Try another way!'],
  signsOk: ['Tới cờ hộp có đúng {g}!', 'The box holds exactly {g} at the flag!'],
  signsDone: ['Bé chọn đường biển báo rất giỏi!', 'You are great at choosing the road of signs!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.r-start, .r-goal { display: grid; place-items: center; padding: .4rem .7rem; border-radius: .8rem; border: 2px solid var(--line); background: #fde68a; font-size: 1.3rem; font-weight: 900; }
.r-goal { background: #dcfce7; }
.r-arrow { font-weight: 900; color: var(--muted); }
.r-fork { display: grid; gap: .4rem; padding: .3rem; border-radius: .8rem; }
.r-fork.now { background: color-mix(in srgb, var(--primary) 22%, transparent); }
.bag-chip { background: #fde68a; color: #5b4300; }
`;

export default { kind: 'signs', icon: '🪧', gen: genSigns, screen: signs, check, text, css };
