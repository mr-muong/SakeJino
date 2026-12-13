// Mini-game 'cashier'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';
import { NOTES, fewestNotes } from './shared.js';

// ───────── cashier: scan the shopping (the total grows), then give change ─────────
const SHOP = [['🍞', 'bánh mì', 'bread'], ['🥛', 'sữa', 'milk'], ['🍎', 'táo', 'apples'], ['🧃', 'nước ép', 'juice'], ['🍪', 'bánh quy', 'biscuits'], ['🥚', 'trứng', 'eggs'], ['🍌', 'chuối', 'bananas'], ['🧀', 'phô mai', 'cheese'], ['✏️', 'bút chì', 'pencils'], ['📒', 'vở', 'notebook']];
function genCashier(def, r) {
  const g = def.gen;
  const rounds = [];
  for (let k = 0; k < (g.rounds || 2); k++) {
    const n = g.items || 3;
    const goods = r.shuffle(SHOP).slice(0, n).map(([emoji, vi, en]) => ({ emoji, vi, en, price: r.int(2, g.maxPrice || 15) }));
    const total = goods.reduce((a, x) => a + x.price, 0);
    const given = [20, 50, 100].find(x => x > total);
    if (!given || given - total > 50) return null;
    rounds.push({ goods, total, given, change: given - total, minNotes: fewestNotes(given - total) });
  }
  return {
    kind: 'cashier', rounds, expr: rounds.map(x => `${x.given} − ${x.total} = ${x.change}`).join('; '),
    say: pair('Bé làm thu ngân! Kéo từng món qua máy quét 📟: ô "Tổng tiền" tự cộng thêm. Khách trả tiền, bé thối lại đúng số tiền thừa.',
      'You are the cashier! Drag each item over the scanner 📟: the "Total" box adds it up. The customer pays, then give back the right change.'),
    hints: [pair('Tiền thối = tiền khách đưa − tổng tiền.', 'Change = money given − total.'),
      pair('Đếm thêm từ tổng tiền tới số tiền khách đưa, ví dụ 17 → 20 là 3.', 'Count up from the total to the money given, for example 17 → 20 is 3.')],
  };
}

// ───────── Cashier: scan, then give change ─────────
function cashier(def, lv, H) {
  let round = 0, mistakes = 0, scanned = [], tray = [];
  const note = (v, attrs = '') => `<span class="note n${v}" ${attrs}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="till">
      <div class="basket"></div>
      <div class="scanner" data-drop="scan"><span>📟</span><div class="till-total"></div><ul class="till-list"></ul></div>
    </div>
    <div class="change-part"></div>
    <p class="center muted round-n"></p>`);
  const drawChange = () => {
    const rd = lv.rounds[round];
    $('.change-part', game).innerHTML = scanned.length < rd.goods.length ? `<p class="muted center">${H.t('scanAll')}</p>`
      : `<p class="pay-head">🧑 ${H.t('customerGave', { g: rd.given })} · ${H.t('tillTotal')} ${rd.total} ${H.t('thousandShort')}</p>
        <div class="wallet">${NOTES.filter(v => v < rd.given).map(v => note(v, `data-drag="w${v}"`)).join('')}</div>
        <div class="pay-tray" data-drop="tray">${tray.length ? tray.map((v, i) => note(v, `data-t="${i}"`)).join('') : `<span class="muted pay-empty">${H.t('changeHere')}</span>`}</div>
        <div class="row center"><button class="btn primary big" data-act="give">${H.t('giveChange')}</button></div>`;
  };
  const draw = () => {
    const rd = lv.rounds[round];
    const sum = scanned.reduce((a, i) => a + rd.goods[i].price, 0);
    $('.basket', game).innerHTML = rd.goods.map((g, i) => (scanned.includes(i) ? '' : `<div class="good" data-drag="g${i}"><span>${g.emoji}</span><small>${g.price} ${H.t('thousandShort')}</small></div>`)).join('') || `<span class="muted">✓</span>`;
    $('.till-total', game).innerHTML = `${H.t('tillTotal')} <b class="bag-val">${sum}</b> ${H.t('thousandShort')}`;
    $('.till-list', game).innerHTML = scanned.map(i => `<li>${rd.goods[i].emoji} +${rd.goods[i].price}</li>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    drawChange();
  };
  game.addEventListener('click', e => {
    const n = e.target.closest('.pay-tray .note');
    if (n) { tray.splice(+n.dataset.t, 1); H.sfx.trash(); drawChange(); return; }
    if (!e.target.closest('[data-act="give"]')) return;
    const rd = lv.rounds[round];
    const sum = tray.reduce((a, b) => a + b, 0);
    const expr = `${rd.given} − ${rd.total} = ${rd.change}`;
    if (sum !== rd.change) { mistakes++; H.logResult('m', expr, false); nope($('.pay-tray', game)); say(H.t(sum < rd.change ? 'payLess' : 'payMore', { s: sum, p: rd.change })); return; }
    H.logResult('m', expr, true); H.sfx.collect(); say(`✅ ${expr}`, 'good', false);
    round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('tillDone')}</p>`, H.t('tillDone')), 900); return; }
    setTimeout(() => { scanned = []; tray = []; if (game.isConnected) { say('', 'info', false); draw(); } }, 1400);
  });
  draw();
  return dragDrop(game, (el, tgt) => {
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src[0] === 'g' && to === 'scan') {
      scanned.push(+src.slice(1)); H.sfx.collect(); draw();
      const v = $('.bag-val', game); v.classList.remove('pulse'); void v.offsetWidth; v.classList.add('pulse');
      return;
    }
    if (src[0] === 'w' && to === 'tray') { tray.push(+src.slice(1)); tray.sort((a, b) => b - a); H.sfx.drop(); drawChange(); }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
// change can be given with notes smaller than the note the customer gave
const NOTES_OK = (change, given) => [1, 2, 5, 10, 20, 50].filter(v => v < given).length > 0 && change > 0;
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (rd.goods.reduce((a, g) => a + g.price, 0) !== rd.total) return bad(id, 'tổng tiền sai');
    if (rd.given - rd.total !== rd.change || rd.change <= 0) return bad(id, 'tiền thối sai');
    if (!NOTES_OK(rd.change, rd.given)) return bad(id, 'không thối được bằng tờ tiền nhỏ hơn tiền khách đưa');
  }
  return `thu ngân: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  scanAll: ['Kéo hết hàng qua máy quét trước đã.', 'Scan every item first.'],
  tillTotal: ['Tổng tiền', 'Total'],
  tillDone: ['Bé làm thu ngân rất giỏi!', 'You are a great cashier!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* cashier */
.till { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; align-items: start; }
.scanner { padding: .6rem; border-radius: .8rem; background: #1f2937; color: #e5e7eb; border: 3px solid var(--line); min-height: 6rem; text-align: center; }
.scanner > span { font-size: 1.6rem; }
.scanner.drop-hot { outline: 3px solid var(--accent); }
.till-total { font-weight: 800; margin: .3rem 0; }
.till-list { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; font-size: .9rem; }
@media (max-width: 560px) {
  .till { grid-template-columns: 1fr; }
}
`;

export default { kind: 'cashier', icon: '🧾', gen: genCashier, screen: cashier, check, text, css };
