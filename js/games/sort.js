// Mini-game 'sort': drag each card into the YES or NO basket of an if-rule (fruit? > 50? = 20? starts with B?).
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, pair } from './kit.js';
import { THINGS, CATS, signed, calc, evalSum, inRange } from './shared.js';

// ───────── sort ─────────
function genSort(def, r) {
  const g = def.gen;
  const n = g.n || 8;
  let items, yesLabel, noLabel, rule, explain;
  if (g.rule === 'category') {
    const cat = r.pick(g.cats || ['fruit', 'animal', 'vehicle']);
    const yes = r.shuffle(THINGS.filter(t => t.cat === cat)).slice(0, Math.ceil(n / 2));
    const no = r.shuffle(THINGS.filter(t => t.cat !== cat)).slice(0, n - yes.length);
    items = [...yes, ...no].map(t => ({ big: t.emoji, small: t.en, yes: t.cat === cat, why: [t.vi, t.en] }));
    rule = [`Nếu là ${CATS[cat][0].toLowerCase()}`, `If it is ${CATS[cat][1].toLowerCase()}`];
  } else if (g.rule === 'compare') {
    const k = r.pick([30, 40, 50, 60, 70]);
    const nums = new Set();
    while (nums.size < n) { const x = r.int(Math.max(1, k - 35), Math.min(99, k + 35)); if (x !== k) nums.add(x); }
    items = [...nums].map(x => ({ big: String(x), yes: x > k, expr: `${x} ${x > k ? '>' : '<'} ${k}` }));
    if (items.filter(i => i.yes).length < 2 || items.filter(i => !i.yes).length < 2) return null;
    rule = pair('Nếu lớn hơn [k]', 'If it is bigger than [k]', { k });
  } else if (g.rule === 'equals') {
    const k = r.pick([10, 20, 30, 50, 100].filter(x => x <= (g.max || 100)));
    const seen = new Set();
    items = [];
    while (items.length < n) {
      const want = items.length % 2 === 0;
      const op = r.pick(g.op === 'mix' ? ['+', '-'] : ['+']);
      let a, b;
      if (op === '+') { a = r.int(1, k - 1); b = want ? k - a : r.int(1, k + 5 - a); }
      else { a = r.int(k + 1, Math.min(99, k + 40)); b = want ? a - k : r.int(1, a - 1); }
      const c = calc(a, op, b);
      const text = signed(a, op, b);
      if ((!want && c === k) || c > 100 || c < 0) continue;
      if (seen.has(text)) continue;
      seen.add(text);
      items.push({ big: text, yes: c === k, expr: `${text} = ${c}` });
    }
    rule = pair('Nếu bằng [k]', 'If it equals [k]', { k });
  } else { // english: starts with a letter
    const byLetter = {};
    for (const t of THINGS) (byLetter[t.en[0]] ||= []).push(t);
    const letter = r.pick(Object.keys(byLetter).filter(l => byLetter[l].length >= 2));
    const yes = r.shuffle(byLetter[letter]).slice(0, 3);
    const no = r.shuffle(THINGS.filter(t => t.en[0] !== letter)).slice(0, n - yes.length);
    items = [...yes, ...no].map(t => ({ big: t.emoji, small: t.en, yes: t.en[0] === letter, why: [t.vi, t.en] }));
    rule = pair('Nếu tên tiếng Anh bắt đầu bằng chữ [L]', 'If its English name starts with [L]', { L: letter.toUpperCase() });
  }
  items = r.shuffle(items).map((it, i) => ({ ...it, id: i }));
  const v = { rule: rule[0], ruleEn: rule[1] };
  return {
    kind: 'sort', items, rule,
    say: pair('Luật phân loại: [rule] thì bỏ vào giỏ ✅, còn lại bỏ vào giỏ ❌. Kéo từng thẻ vào đúng giỏ!',
      'Sorting rule: [ruleEn], put it in the ✅ basket, otherwise in the ❌ basket. Drag each card into the right basket!', v),
    hints: [pair('Đọc lại luật: [rule]. Đúng thì ✅, sai thì ❌.', 'Read the rule again: [ruleEn]. True means ✅, false means ❌.', v),
      pair('Làm từng thẻ một, không cần vội.', 'One card at a time, no hurry.', v)],
  };
}

// ───────── Sort into baskets ─────────
function sort(def, lv, H) {
  let mistakes = 0, left = lv.items.length;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="rule-line">🚦 ${H.tr(lv.rule)} → ✅ · ${H.t('otherwise')} → ❌</p>
    <div class="tray s-tray">${lv.items.map(it => `<div class="scard" data-drag="${it.id}"><b>${it.big}</b>${it.small ? `<small>${it.small}</small>` : ''}</div>`).join('')}</div>
    <div class="baskets">
      <div class="basket yes" data-drop="yes"><span class="b-head">✅</span><div class="b-in"></div></div>
      <div class="basket no" data-drop="no"><span class="b-head">❌</span><div class="b-in"></div></div>
    </div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const it = lv.items[+el.dataset.drag];
    const yes = tgt.dataset.drop === 'yes';
    if (it.small) H.speakEn(it.small);
    if (yes !== it.yes) {
      mistakes++; nope(el);
      if (it.expr) H.logResult('m', it.expr, false);
      say(`${H.t(it.yes ? 'sortIsYes' : 'sortIsNo', { x: it.big })}${it.expr ? ` (${it.expr})` : ''}`);
      return;
    }
    if (it.expr) H.logResult('m', it.expr, true);
    el.removeAttribute('data-drag'); el.classList.add('in');
    $('.b-in', tgt).append(el); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sortDone')}</p>`, H.t('sortDone'));
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const y = lv.items.filter(i => i.yes).length, n = lv.items.length - y;
  if (y < 2 || n < 2) return bad(id, 'mỗi giỏ cần ít nhất 2 thẻ');
  if (lv.gen.rule === 'equals') for (const it of lv.items) { const c = evalSum(it.big); if ((c === +lv.rule[0].match(/\d+/)[0]) !== it.yes || !inRange(c)) return bad(id, `sai: ${it.big}`); }
  if (lv.gen.rule === 'compare') for (const it of lv.items) if ((+it.big > +lv.rule[0].match(/\d+/)[0]) !== it.yes) return bad(id, `sai: ${it.big}`);
  return `phân loại "${lv.rule[0]}": ✅ ${lv.items.filter(i => i.yes).map(i => i.big).join(' ')} | ❌ ${lv.items.filter(i => !i.yes).map(i => i.big).join(' ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  sortIsYes: ['{x} hợp với luật, phải vào giỏ ✅.', '{x} matches the rule, so it goes in ✅.'],
  sortIsNo: ['{x} không hợp với luật, phải vào giỏ ❌.', '{x} does not match the rule, so it goes in ❌.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* sort */
.rule-line { font-weight: 800; font-size: 1.1rem; text-align: center; margin: 0; }
`;

export default { kind: 'sort', icon: '🧺', gen: genSort, screen: sort, check, text, css };
