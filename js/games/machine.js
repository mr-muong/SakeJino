// Mini-game 'machine'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, dragDrop, frame, starsFrom, pair } from './kit.js';
import { inRange } from './shared.js';

// ───────── machine: a ⭐ number machine. 'out' = work out the outputs, 'rule' = find the rule ─────────
function genMachine(def, r) {
  const g = def.gen;
  const rules = g.rules || [1, 2, 5, 10, -1, -10, 11, 9, 20];
  const k = r.pick(rules);
  const name = n => (n > 0 ? `+${n}` : `−${-n}`);
  const ins = new Set();
  while (ins.size < 4) { const x = r.int(Math.max(1, -k + 1), Math.min(99, 99 - k)); ins.add(x); }
  const inputs = [...ins];
  const outs = inputs.map(x => x + k);
  if (outs.some(o => o < 0 || o > 100)) return null;
  const v = { k: name(k) };
  if (g.mode === 'rule') {
    const decoys = r.shuffle(rules.filter(x => x !== k)).slice(0, 3);
    const shown = inputs.slice(0, 3);
    const ask = inputs[3];
    const nums = r.shuffle([...new Set([ask + k, ask + k + 1, ask + k - 10, ask - k].filter(x => x >= 0 && x <= 100))]).slice(0, 3);
    if (!nums.includes(ask + k)) nums[0] = ask + k;
    return {
      kind: 'machine', mode: 'rule', k, rule: name(k), pairs: shown.map(x => [x, x + k]), ask, answer: ask + k,
      ruleCards: r.shuffle([k, ...decoys]).map(name), nums: r.shuffle(nums), expr: `${ask} ${name(k)} = ${ask + k}`,
      say: pair('Máy ⭐ biến số này thành số khác bằng một luật bí mật. Nhìn các cặp số, kéo luật đúng vào máy, rồi tính số cuối cùng.',
        'The ⭐ machine turns each number into another with a secret rule. Look at the pairs, drag the right rule into the machine, then work out the last number.', v),
      hints: [pair('Số ra lớn hơn hay nhỏ hơn số vào? Hơn bao nhiêu?', 'Is the output bigger or smaller than the input? By how much?', v), pair('Luật là [k].', 'The rule is [k].', v)],
    };
  }
  const use = inputs.slice(0, 3);
  const answers = use.map(x => x + k);
  const decoys = [answers[0] + (k === 10 ? 1 : 10), answers[1] - 1, answers[2] + 1].filter(x => x >= 0 && x <= 100 && !answers.includes(x));
  return {
    kind: 'machine', mode: 'out', k, rule: name(k), inputs: use, answers, nums: r.shuffle([...new Set([...answers, ...decoys])]), expr: `${name(k)}: ${use.map((x, i) => `${x}→${answers[i]}`).join(', ')}`,
    say: pair('Đây là máy ⭐ = [k]. Số nào đi vào máy cũng được [k]. Kéo số đi ra đúng vào từng ô.',
      'This is the ⭐ machine = [k]. Every number that goes in gets [k]. Drag the right output into each box.', v),
    hints: [pair('Máy ⭐ giống khối ⭐: viết một lần, dùng cho mọi số.', 'The ⭐ machine is like a ⭐ block: made once, used for every number.', v),
      pair('Lấy từng số vào rồi tính [k].', 'Take each input and do [k].', v)],
  };
}

// ───────── Number machine (a ⭐ that works on numbers) ─────────
function machine(def, lv, H) {
  let mistakes = 0, ruleOk = lv.mode !== 'rule', outsLeft = lv.mode === 'rule' ? 1 : lv.inputs.length;
  const box = rule => `<span class="mbox" ${lv.mode === 'rule' ? 'data-drop="rule"' : ''}>⭐ ${rule}</span>`;
  const rows = lv.mode === 'rule'
    ? lv.pairs.map(([a, b]) => `<div class="mrow"><b>${a}</b><span class="marr">→</span>${box('?').replace(' data-drop="rule"', '')}<span class="marr">→</span><b>${b}</b></div>`).join('')
      + `<div class="mrow ask"><b>${lv.ask}</b><span class="marr">→</span><span class="mbox">⭐ ?</span><span class="marr">→</span><span class="mslot" data-drop="o0">?</span></div>`
    : lv.inputs.map((a, i) => `<div class="mrow"><b>${a}</b><span class="marr">→</span>${box(lv.rule)}<span class="marr">→</span><span class="mslot" data-drop="o${i}">?</span></div>`).join('');
  const { game, say, nope } = frame(def, lv, H, `
    ${lv.mode === 'rule' ? `<div class="machine-big" data-drop="rule">⚙️ ⭐ = <span class="mrule">?</span></div>` : `<div class="machine-big">⚙️ ⭐ = ${lv.rule}</div>`}
    <div class="mrows">${rows}</div>
    <div class="tray">${lv.mode === 'rule' ? lv.ruleCards.map(c => `<span class="chip-num rule" data-drag="r${c}">${c}</span>`).join('') : ''}${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`);
  const finish = () => {
    H.logResult('m', lv.expr, mistakes === 0);
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">⭐ = ${lv.rule}</p><p>${H.t('machineDone')}</p>`, H.t('machineDone'));
  };
  const stop = dragDrop(game, (el, tgt) => {
    const v = el.dataset.drag, key = tgt.dataset.drop;
    if (key === 'rule') {
      if (v[0] !== 'r') return;
      if (v.slice(1) !== lv.rule) { mistakes++; nope(tgt); say(H.t('ruleNo', { r: v.slice(1), a: lv.pairs[0][0], b: lv.pairs[0][1] })); return; }
      ruleOk = true; $('.mrule', game).textContent = lv.rule; $$('.mbox', game).forEach(b => (b.textContent = `⭐ ${lv.rule}`));
      $$('.chip-num.rule', game).forEach(c => c.remove()); H.sfx.collect(); say(H.t('ruleYes', { r: lv.rule }), 'good', false);
      if (!outsLeft) finish();
      return;
    }
    if (!key?.startsWith('o') || v[0] !== 'n') return;
    if (!ruleOk) { H.sfx.oops(); say(H.t('ruleFirst'), 'warn'); return; }
    const i = +key.slice(1), n = +v.slice(1);
    const want = lv.mode === 'rule' ? lv.answer : lv.answers[i];
    const from = lv.mode === 'rule' ? lv.ask : lv.inputs[i];
    if (n !== want) { mistakes++; nope(tgt); say(H.t('machineNo', { a: from, r: lv.rule, n })); return; }
    tgt.textContent = n; tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    if (--outsLeft === 0 && ruleOk) finish();
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (lv.mode === 'rule') {
    if (lv.pairs.some(([a, b]) => b - a !== lv.k)) return bad(id, 'cặp số sai');
    if (lv.ruleCards.filter(c => c === lv.rule).length !== 1) return bad(id, 'luật đúng không duy nhất');
    // no other rule card fits all the pairs
    const val = c => (c[0] === '+' ? +c.slice(1) : -c.slice(1));
    if (lv.ruleCards.some(c => c !== lv.rule && lv.pairs.every(([a, b]) => a + val(c) === b))) return bad(id, 'hai luật cùng đúng');
    if (!lv.nums.includes(lv.answer) || lv.answer !== lv.ask + lv.k || !inRange(lv.answer)) return bad(id, 'đáp số sai');
    return `máy đoán luật ${lv.rule}: ${lv.pairs.map(p => p.join('→')).join(', ')}, ${lv.ask}→${lv.answer}`;
  }
  if (lv.answers.some((a, i) => a !== lv.inputs[i] + lv.k || !inRange(a) || !lv.nums.includes(a))) return bad(id, 'đáp số máy sai');
  if (new Set(lv.nums).size !== lv.nums.length) return bad(id, 'thẻ trùng');
  return `máy ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  ruleNo: ['{a} {r} không ra {b}. Thử luật khác nhé.', '{a} {r} does not give {b}. Try another rule.'],
  ruleYes: ['Đúng, luật của máy là {r}! Giờ tính số cuối cùng.', 'Yes, the rule is {r}! Now work out the last number.'],
  ruleFirst: ['Tìm luật của máy trước đã.', 'Find the machine rule first.'],
  machineNo: ['{a} {r} không bằng {n}. Tính lại nhé!', '{a} {r} is not {n}. Work it out again!'],
  machineDone: ['Máy ⭐ chạy đúng với mọi số!', 'The ⭐ machine works for every number!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.machine-big { font-size: 1.6rem; font-weight: 900; padding: .5rem 1rem; border: 4px solid #f59e0b; border-radius: var(--radius); background: color-mix(in srgb, #facc15 22%, var(--card)); }
.mrule { display: inline-block; min-width: 3rem; text-align: center; border-bottom: 3px dashed var(--line); }
.mrows { display: grid; gap: .45rem; }
.mrow { display: flex; align-items: center; justify-content: center; gap: .4rem; font-size: 1.4rem; }
.mrow > b { min-width: 2.6rem; text-align: center; font-weight: 900; }
.mrow.ask { margin-top: .3rem; padding-top: .5rem; border-top: 2px dashed var(--line); }
.marr { color: var(--muted); }
.mbox { padding: .25rem .6rem; border-radius: .6rem; background: #facc15; color: #5b4300; font-weight: 900; font-size: 1.1rem; }
@media (max-width: 520px) {
  .mrow { font-size: 1.15rem; gap: .25rem; }
}
`;

export default { kind: 'machine', icon: '⚙️', gen: genMachine, screen: machine, check, text, css };
