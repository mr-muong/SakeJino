// Mini-game 'fixsum': a list of sums, one answer is wrong; drop the right answer on it.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, pair } from './kit.js';
import { signed, makeSum, evalSum, inRange } from './shared.js';

// ───────── fixsum ─────────
function genFixSum(def, r) {
  const g = def.gen;
  const n = g.n || 4;
  const ops = g.op === 'mix' ? ['+', '-'] : [g.op || '+'];
  const rows = Array.from({ length: n }, () => makeSum(r, r.pick(ops), { carry: g.carry !== false, max: g.max || 0, over10: !!g.over10 }));
  const bug = r.int(0, n - 1);
  const right = rows[bug].c;
  const off = r.pick([-10, 10, -1, 1, -2, 2]);
  const wrong = right + off;
  if (wrong < 0 || wrong > 100) return null;
  const near = [right + 10, right - 10, right + 1, right - 1].filter(x => x >= 0 && x <= 100 && x !== wrong);
  const choices = r.shuffle([right, ...r.shuffle(near).slice(0, 2)]);
  if (choices.length < 3) return null;
  const show = rows.map((s, i) => ({ text: signed(s.a, s.op, s.b), c: i === bug ? wrong : s.c }));
  return {
    kind: 'fixsum', rows: show, bug, right, choices, expr: `${show[bug].text} = ${right}`,
    say: pair('{Hero} làm bài tập nhưng có MỘT phép tính sai đáp số. Tìm phép sai rồi kéo đáp số đúng đè lên.',
      '{Hero} did the homework, but ONE answer is wrong. Find it and drag the right answer onto it.'),
    hints: [pair('Tính lại từng phép, so với đáp số {hero} viết.', 'Work out each sum again and compare with {hero}\'s answer.'),
      pair('Phép sai là: [t].', 'The wrong one is: [t].', { t: show[bug].text })],
  };
}

// ───────── Fix the wrong sum ─────────
function fixsum(def, lv, H) {
  let mistakes = 0;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="sum-list">${lv.rows.map((r, i) => `<div class="sum-row" data-drop="${i}"><span>${r.text} =</span><b class="sum-ans">${r.c}</b></div>`).join('')}</div>
    <p class="center muted">${H.t('dragAnswer')}</p>
    <div class="tray">${lv.choices.map(c => `<span class="chip-num" data-drag="${c}">${c}</span>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const v = +el.dataset.drag, ri = +tgt.dataset.drop;
    if (ri !== lv.bug) { mistakes++; nope(tgt); say(H.t('sumFine', { e: `${lv.rows[ri].text} = ${lv.rows[ri].c}` })); return; }
    if (v !== lv.right) { mistakes++; nope(tgt); say(H.t('sumStillWrong', { e: lv.rows[ri].text, v })); return; }
    H.logResult('m', lv.expr, mistakes === 0);
    $('.sum-ans', tgt).textContent = v; tgt.classList.add('right'); H.sfx.collect();
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.expr}</p><p>${H.t('sumFixed')}</p>`, H.t('sumFixed'));
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const wrong = lv.rows.map((r, i) => (evalSum(r.text) !== r.c ? i : -1)).filter(i => i >= 0);
  if (wrong.length !== 1 || wrong[0] !== lv.bug) return bad(id, 'phải có đúng một phép sai');
  if (evalSum(lv.rows[lv.bug].text) !== lv.right || lv.choices.filter(c => c === lv.right).length !== 1) return bad(id, 'đáp án đúng không có trong thẻ');
  if (lv.rows.some(r => !inRange(r.c))) return bad(id, 'số ngoài 0–100');
  return `sửa phép tính: ${lv.rows.map(r => `${r.text}=${r.c}`).join(', ')}  thẻ ${lv.choices}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  dragAnswer: ['Kéo đáp số đúng đè lên đáp số sai.', 'Drag the right answer onto the wrong one.'],
  sumFine: ['{e} đúng rồi. Phép sai ở chỗ khác.', '{e} is right. The mistake is somewhere else.'],
  sumStillWrong: ['{e} không bằng {v}. Tính lại nhé!', '{e} is not {v}. Work it out again!'],
  sumFixed: ['Bắt được con bọ trong bài toán!', 'You caught the bug in the sums!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* fix the sum */
.sum-list { display: grid; gap: .5rem; width: min(100%, 22rem); }
.sum-row { display: flex; justify-content: space-between; align-items: center; gap: .6rem; padding: .5rem .9rem; border: var(--bw) solid var(--line); border-radius: var(--radius); font-size: 1.5rem; font-weight: 800; background: var(--card); }
.sum-row .sum-ans { min-width: 3.2rem; text-align: center; border-radius: .5rem; background: color-mix(in srgb, var(--ink) 7%, transparent); }
.sum-row.right { border-color: #22c55e; }
.sum-row.right .sum-ans { background: #22c55e; color: #fff; }
@media (max-width: 520px) {
  .sum-row { font-size: 1.25rem; }
}
`;

export default { kind: 'fixsum', icon: '🧮', gen: genFixSum, screen: fixsum, check, text, css };
