// Mini-game 'group'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, pair } from './kit.js';

// ───────── group: equal groups (multiplication) and sharing (division) ─────────
const GROUP_THINGS = ['🍎', '🍓', '🥚', '🍪', '🐟', '🌸', '⚽', '🍬'];
function genGroup(def, r) {
  const g = def.gen;
  const boxes = r.int(...(g.boxes || [2, 4])), per = r.pick(g.per || [2, 3, 5]);
  const total = boxes * per;
  const thing = r.pick(GROUP_THINGS);
  const right = g.mode === 'divide' ? per : total;
  const nums = r.shuffle([...new Set([right, right + 1, right - 1, g.mode === 'divide' ? boxes : boxes + per].filter(x => x > 0))]).slice(0, 3);
  if (!nums.includes(right)) nums[0] = right;
  const v = { n: boxes, k: per, t: total, e: thing, adds: Array(boxes).fill(per).join(' + ') };
  return {
    kind: 'group', mode: g.mode || 'mult', boxes, per, total, thing, answer: right, nums: r.shuffle(nums),
    expr: g.mode === 'divide' ? `${total} : ${boxes} = ${per}` : `${per} × ${boxes} = ${total}`,
    say: g.mode === 'divide'
      ? pair('Chia đều [t] [e] vào [n] hộp: hộp nào cũng có số [e] bằng nhau. Kéo từng cái vào hộp, rồi cho biết mỗi hộp có mấy cái.',
        'Share [t] [e] equally into [n] boxes, the same number in each. Drag them in one by one, then say how many are in each box.', v)
      : pair('Có [n] hộp, mỗi hộp cần [k] [e]. Kéo [e] vào cho đủ mỗi hộp, rồi cho biết tất cả có bao nhiêu.',
        '[n] boxes, each needs [k] [e]. Fill every box, then say how many there are in all.', v),
    hints: g.mode === 'divide'
      ? [pair('Bỏ lần lượt mỗi hộp một cái, cứ vòng như vậy (giống khối Lặp).', 'Put one in each box in turn, round and round (like a Repeat).', v), pair('[t] : [n] = [k].', '[t] ÷ [n] = [k].', v)]
      : [pair('Đếm thêm từng hộp: [adds].', 'Add box by box: [adds].', v), pair('[k] × [n] = [t].', '[k] × [n] = [t].', v)],
  };
}

// ───────── Equal groups: fill boxes (×) or share out (÷) ─────────
function group(def, lv, H) {
  const counts = Array(lv.boxes).fill(0);
  let pile = lv.mode === 'divide' ? lv.total : Infinity, mistakes = 0, asking = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pile"><span class="gsrc" data-drag="src">${lv.thing}</span><span class="pile-n"></span></div>
    <div class="gboxes">${counts.map((_, i) => `<div class="gbox" data-drop="b${i}"><div class="gin"></div><span class="gcount">0</span></div>`).join('')}</div>
    <div class="gask" hidden><p class="center"><b class="gq"></b> <span class="mslot" data-drop="ans">?</span></p>
      <div class="tray">${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div></div>`);
  const draw = () => {
    $$('.gbox', game).forEach((b, i) => {
      $('.gin', b).innerHTML = Array.from({ length: counts[i] }, () => `<span class="gitem">${lv.thing}</span>`).join('');
      $('.gcount', b).textContent = lv.mode === 'divide' ? counts[i] : `${counts[i]} / ${lv.per}`;
      b.classList.toggle('full', lv.mode !== 'divide' && counts[i] === lv.per);
    });
    $('.pile-n', game).textContent = lv.mode === 'divide' ? `× ${pile}` : '';
    $('.gsrc', game).classList.toggle('locked', pile === 0 || asking);
  };
  const ask = () => {
    asking = true; draw();
    $('.gask', game).hidden = false;
    $('.gq', game).textContent = H.t(lv.mode === 'divide' ? 'groupAskEach' : 'groupAskAll', { e: lv.thing });
    H.speak($('.gq', game).textContent);
  };
  const check = () => {
    if (lv.mode === 'divide') {
      if (pile > 0) return;
      if (counts.some(c => c !== counts[0])) { mistakes++; H.sfx.oops(); say(H.t('groupUneven')); return; }
      return ask();
    }
    if (counts.every(c => c === lv.per)) ask();
  };
  draw();
  // tap a thing in a box to take it back
  game.addEventListener('click', e => {
    const b = e.target.closest('.gbox'); if (!b || asking || !e.target.closest('.gitem')) return;
    const i = $$('.gbox', game).indexOf(b);
    if (counts[i] > 0) { counts[i]--; if (lv.mode === 'divide') pile++; H.sfx.trash(); draw(); }
  });
  const stop = dragDrop(game, (el, tgt) => {
    const key = tgt.dataset.drop;
    if (el.dataset.drag === 'src' && key?.startsWith('b') && !asking) {
      const i = +key.slice(1);
      if (lv.mode !== 'divide' && counts[i] >= lv.per) { nope(tgt); say(H.t('groupFull', { k: lv.per })); return; }
      if (pile <= 0) return;
      counts[i]++; if (lv.mode === 'divide') pile--;
      H.sfx.drop(); draw(); say('', 'good', false); check();
      return;
    }
    if (key === 'ans' && el.dataset.drag[0] === 'n') {
      const n = +el.dataset.drag.slice(1);
      if (n !== lv.answer) { mistakes++; nope(tgt); H.logResult('m', lv.expr, false); say(H.t('groupCount')); return; }
      tgt.textContent = n; H.logResult('m', lv.expr, mistakes === 0);
      const eq = lv.mode === 'divide' ? lv.expr : `${Array(lv.boxes).fill(lv.per).join(' + ')} = ${lv.expr}`;
      H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${eq}</p>`, lv.expr.replace('×', 'nhân').replace(':', 'chia'));
    }
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (lv.boxes * lv.per !== lv.total || !lv.nums.includes(lv.answer) || new Set(lv.nums).size !== lv.nums.length) return bad(id, 'phép nhân / chia sai');
  if (lv.answer !== (lv.mode === 'divide' ? lv.per : lv.total)) return bad(id, 'đáp án sai');
  return `nhóm ${lv.expr}  thẻ ${lv.nums}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  groupFull: ['Hộp này đủ {k} cái rồi, bỏ sang hộp khác.', 'This box already has {k}. Use another box.'],
  groupUneven: ['Các hộp chưa bằng nhau. Chạm vào đồ trong hộp nhiều để lấy ra.', 'The boxes are not equal. Tap a thing in a full box to take it out.'],
  groupAskAll: ['Tất cả có bao nhiêu {e}?', 'How many {e} in all?'],
  groupAskEach: ['Mỗi hộp có mấy {e}?', 'How many {e} in each box?'],
  groupCount: ['Chưa đúng, đếm lại nhé.', 'Not quite, count again.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.pile { display: flex; align-items: center; gap: .5rem; font-size: 1.4rem; font-weight: 900; }
.gsrc { font-size: 2.6rem; width: 4rem; height: 4rem; display: grid; place-items: center; border-radius: 50%; border: 3px solid var(--line); background: var(--card); box-shadow: 0 3px 0 var(--line); }
.gsrc.locked { opacity: .35; }
.gboxes { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; width: 100%; }
.gbox { width: 7.4rem; min-height: 6.4rem; border: 4px solid #b45309; border-top-width: 8px; border-radius: .5rem .5rem 1rem 1rem; background: color-mix(in srgb, #f59e0b 14%, var(--card)); display: grid; grid-template-rows: 1fr auto; padding: .3rem; }
.gbox.full { border-color: #16a34a; }
.gin { display: flex; flex-wrap: wrap; gap: .1rem; justify-content: center; align-content: flex-start; font-size: 1.3rem; }
.gitem { cursor: pointer; }
.gcount { text-align: center; font-weight: 900; }
.gask { width: 100%; }
@media (max-width: 520px) {
  .gbox { width: 5.6rem; min-height: 5.4rem; }
}
`;

export default { kind: 'group', icon: '📦', gen: genGroup, screen: group, check, text, css };
