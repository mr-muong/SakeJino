// Mini-game 'rules': conveyor belt; build "If 🍎 then ⬅️ … otherwise ➡️" so every item reaches its basket.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, wait, dragDrop, frame, starsFrom, pair } from './kit.js';
import { THINGS } from './shared.js';

// ───────── rules (conveyor belt) ─────────
// gen.groups: how many kinds go to each basket, e.g. [1, 1] or [2, 1, 1]. Baskets: left, down, right.
function genRules(def, r) {
  const groups = def.gen.groups || [1, 1];
  const nKinds = groups.reduce((a, b) => a + b, 0);
  const cat = r.pick(['fruit', 'animal', 'vehicle', 'veg']);
  const pool = THINGS.filter(t => t.cat === cat);
  if (pool.length < nKinds) return null;
  const kinds = r.shuffle(pool).slice(0, nKinds);
  const exits = r.shuffle(['left', 'down', 'right']).slice(0, groups.length);
  const want = { left: [], down: [], right: [] };
  let k = 0;
  groups.forEach((size, i) => { for (let j = 0; j < size; j++) want[exits[i]].push(kinds[k++].emoji); });
  const queue = [];
  for (const t of kinds) queue.push(t.emoji, t.emoji);
  for (let i = queue.length; i < (def.gen.items || 8); i++) queue.push(r.pick(kinds).emoji);
  const q = r.shuffle(queue);
  // Fewest rules: every kind except the ones of the biggest basket, which "otherwise" can take.
  const minRules = nKinds - Math.max(...groups);
  return {
    kind: 'rules', kinds: kinds.map(t => ({ emoji: t.emoji, en: t.en, vi: t.vi })), want, queue: q, rows: nKinds, minRules,
    say: pair('Băng chuyền chở đồ tới ngã ba. Hãy viết luật "Nếu … thì …" để mỗi món đi đúng vào giỏ của nó. Dòng "Còn lại thì" dùng cho mọi món khác.',
      'The belt carries things to a junction. Write "If … then …" rules so each thing goes into its basket. "Otherwise" is for everything else.'),
    hints: [pair('Kéo hình món đồ vào ô "Nếu", kéo mũi tên vào ô "thì".', 'Drag a picture into the "If" box and an arrow into the "then" box.'),
      pair('Giỏ có nhiều món nhất có thể dùng dòng "Còn lại thì", như vậy chỉ cần [n] luật Nếu.', 'The basket with the most things can use "Otherwise", so you need just [n] If rule[s].', { n: minRules, s: minRules > 1 ? 's' : '' })],
  };
}

// Runs a conveyor program: rules [{ c: emoji, d: dir }], otherwise dir (or null). Returns where each item goes.
export function runBelt(queue, rules, otherwise) {
  return queue.map(e => {
    const hit = rules.find(rl => rl.c === e && rl.d);
    return hit ? hit.d : otherwise || null;
  });
}
export const beltOk = (lv, rules, otherwise) => runBelt(lv.queue, rules, otherwise).every((d, i) => d && lv.want[d].includes(lv.queue[i]));
// ───────── Conveyor rules ─────────
const ARROW = { left: '⬅️', down: '⬇️', right: '➡️' };
function rules(def, lv, H) {
  const rows = Array.from({ length: lv.rows }, () => ({ c: null, d: null }));
  let otherwise = null, fails = 0, running = false;
  const basket = d => `<div class="belt-basket b-${d}"><span class="b-arrow">${ARROW[d]}</span><span class="b-want">${lv.want[d].join('') || '✖'}</span><div class="b-in"></div></div>`;
  const { game, say } = frame(def, lv, H, `
    <div class="belt-wrap">
      <div class="belt"><div class="belt-queue">${lv.queue.map((e, i) => `<span class="belt-item" data-i="${i}">${e}</span>`).join('')}</div></div>
      <div class="belt-baskets">${basket('left')}${basket('down')}${basket('right')}</div>
    </div>
    <div class="rule-box"></div>
    <div class="chips-row tray">${lv.kinds.map(k => `<span class="rchip thing" data-drag="c:${k.emoji}">${k.emoji}</span>`).join('')}
      ${Object.entries(ARROW).map(([d, a]) => `<span class="rchip dir" data-drag="d:${d}">${a}</span>`).join('')}</div>
    <div class="row center"><button class="btn primary big" data-act="run">▶ ${H.t('run')}</button></div>`);
  const slot = (v, key, kind) => `<span class="rslot ${kind}" data-drop="${key}">${v ? (kind === 'dir' ? ARROW[v] : v) : '?'}</span>`;
  const draw = () => {
    $('.rule-box', game).innerHTML = rows.map((r, i) => `<div class="rule-row"><b>${H.t('ifWord')}</b>${slot(r.c, `c${i}`, 'thing')}<b>${H.t('thenWord')}</b>${slot(r.d, `d${i}`, 'dir')}</div>`).join('')
      + `<div class="rule-row else"><b>${H.t('otherwise')}</b>${slot(otherwise, 'else', 'dir')}</div>`;
  };
  draw();
  const stop = dragDrop(game, (el, tgt) => {
    if (running) return;
    const [kind, val] = el.dataset.drag.split(':');
    const key = tgt.dataset.drop;
    if (key === 'else') { if (kind !== 'd') return H.sfx.oops(); otherwise = val; }
    else if (key[0] === 'c' && kind === 'c') rows[+key.slice(1)].c = val;
    else if (key[0] === 'd' && kind === 'd') rows[+key.slice(1)].d = val;
    else return H.sfx.oops();
    H.sfx.drop(); draw();
  });
  game.addEventListener('dblclick', e => { // double-tap a slot to empty it
    const s = e.target.closest('.rslot'); if (!s || running) return;
    const key = s.dataset.drop;
    if (key === 'else') otherwise = null; else rows[+key.slice(1)][key[0]] = null;
    draw();
  });
  $('[data-act="run"]', game).onclick = async () => {
    if (running) return;
    running = true; say('', 'good', false);
    $$('.b-in', game).forEach(b => (b.innerHTML = ''));
    $$('.belt-item', game).forEach(it => it.classList.remove('gone', 'stuck'));
    const used = rows.filter(r => r.c && r.d);
    const dest = runBelt(lv.queue, used, otherwise);
    let ok = true;
    for (let i = 0; i < dest.length; i++) {
      const it = $(`.belt-item[data-i="${i}"]`, game);
      await wait(H.speedMs());
      if (!dest[i]) { it.classList.add('stuck'); ok = false; H.sfx.crash(); say(H.t('beltStuck', { x: lv.queue[i] })); break; }
      it.classList.add('gone');
      const b = $(`.b-${dest[i]}`, game);
      $('.b-in', b).insertAdjacentHTML('beforeend', `<span>${lv.queue[i]}</span>`);
      if (!lv.want[dest[i]].includes(lv.queue[i])) { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 900); ok = false; H.sfx.crash(); say(H.t('beltWrong', { x: lv.queue[i] })); break; }
      H.sfx.move();
    }
    running = false;
    if (!ok) { fails++; return; }
    let stars = starsFrom(fails);
    if (used.length > lv.minRules) stars = Math.min(stars, 2);
    const extra = used.length > lv.minRules ? `<p class="muted">${H.t('beltFewer', { n: lv.minRules })}</p>` : '';
    H.win(def, stars, used.length, `<p>${H.t('beltDone')}</p>${extra}`, H.t('beltDone'));
  };
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const exits = Object.keys(lv.want).filter(d => lv.want[d].length);
  const biggest = exits.reduce((a, d) => (lv.want[d].length > lv.want[a].length ? d : a), exits[0]);
  const rules = exits.filter(d => d !== biggest).flatMap(d => lv.want[d].map(c => ({ c, d })));
  if (rules.length !== lv.minRules || !beltOk(lv, rules, biggest)) return bad(id, 'lời giải mẫu không đúng');
  if (lv.rows < lv.minRules) return bad(id, 'thiếu dòng luật');
  for (const k of lv.kinds) if (!lv.queue.includes(k.emoji)) return bad(id, `băng chuyền thiếu ${k.emoji}`);
  return `băng chuyền ${lv.queue.join('')}: ${rules.map(r => `Nếu ${r.c} thì ${r.d}`).join(', ')}, còn lại ${biggest}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  beltStuck: ['{x} không có luật nào, nên bị kẹt trên băng chuyền!', 'No rule for {x}, so it got stuck on the belt!'],
  beltWrong: ['{x} đi vào nhầm giỏ!', '{x} went into the wrong basket!'],
  beltFewer: ['Có thể làm chỉ với {n} luật Nếu, nhờ dòng "Còn lại thì".', 'It can be done with just {n} If rule(s) and "Otherwise".'],
  beltDone: ['Mọi món đều vào đúng giỏ!', 'Every thing reached its basket!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* conveyor rules */
.belt-wrap { width: 100%; display: grid; gap: .6rem; }
.belt-queue { display: flex; gap: .35rem; }
.belt-item { font-size: 1.8rem; line-height: 1; transition: opacity .25s, transform .25s; }
.belt-item.gone { opacity: .15; transform: translateY(40%) scale(.7); }
.belt-item.stuck { animation: shake .4s 2; filter: drop-shadow(0 0 4px red); }
.belt-baskets { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem; }
.belt-basket { border: 3px solid var(--line); border-radius: var(--radius); padding: .3rem; text-align: center; min-height: 5.5rem; display: grid; align-content: start; gap: .15rem; }
.belt-basket.wrong { border-color: var(--bad); animation: shake .4s 2; }
.b-arrow { font-size: 1.4rem; }
.b-want { font-size: 1.5rem; letter-spacing: .1em; }
.belt-basket .b-in { font-size: 1.1rem; }
.rule-box { display: grid; gap: .4rem; width: min(100%, 26rem); }
.rule-row { display: flex; align-items: center; gap: .5rem; justify-content: center; padding: .35rem; border-radius: var(--radius); background: color-mix(in srgb, #0ea5e9 10%, var(--card)); border: var(--bw) solid #0ea5e9; font-size: 1.1rem; }
.rule-row.else { background: color-mix(in srgb, var(--ink) 6%, var(--card)); border-color: var(--line); }
.rslot { min-width: 3.2rem; height: 3.2rem; display: grid; place-items: center; font-size: 1.7rem; border: 3px dashed var(--line); border-radius: .7rem; background: var(--card); color: var(--muted); }
.rchip { width: 3.4rem; height: 3.4rem; display: grid; place-items: center; font-size: 1.8rem; border: var(--bw) solid var(--line); border-radius: .7rem; background: var(--card); box-shadow: 0 3px 0 var(--line); }
.rchip.dir { background: color-mix(in srgb, #0ea5e9 18%, var(--card)); }
/* the chips you drag stay in view while the rules scroll */
.game-rules .chips-row { position: sticky; bottom: .4rem; z-index: 5; background: var(--card); border-style: solid; box-shadow: 0 -2px 0 var(--line); }
@media (max-width: 520px) {
  .rule-row { padding: .2rem; gap: .35rem; font-size: 1rem; }
  .rslot { min-width: 2.7rem; height: 2.7rem; font-size: 1.4rem; }
  .rchip { width: 2.9rem; height: 2.9rem; font-size: 1.5rem; }
  .game-rules .chips-row { gap: .35rem; padding: .4rem; min-height: 0; }
  .belt-basket { min-height: 4.5rem; }
  .b-want { font-size: 1.2rem; letter-spacing: 0; }
}
`;

export default { kind: 'rules', icon: '🚦', gen: genRules, screen: rules, check, text, css };
