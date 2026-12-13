// Mini-game 'pay': pay a price (or give change) with Vietnamese money notes.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, pair } from './kit.js';
import { NOTES, fewestNotes } from './shared.js';

// ───────── pay ─────────
const PAY_GOODS = [['🍦', 'cây kem', 'an ice cream'], ['🥖', 'ổ bánh mì', 'a loaf of bread'], ['🧃', 'hộp nước ép', 'a juice box'], ['✏️', 'hộp bút chì', 'a box of pencils'],
  ['🎈', 'quả bóng bay', 'a balloon'], ['🪁', 'con diều', 'a kite'], ['📘', 'quyển truyện', 'a storybook'], ['🧸', 'gấu bông', 'a teddy bear'], ['🍉', 'quả dưa hấu', 'a watermelon']];
function genPay(def, r) {
  const g = def.gen;
  const [emoji, vi, en] = r.pick(PAY_GOODS);
  if (g.mode === 'change') {
    const given = r.pick(g.given || [20, 50, 100]);
    const price = r.int(Math.ceil(given * 0.3), given - 3);
    const target = given - price;
    const v = { p: price, g: given, c: target, vi, en, emoji };
    return {
      kind: 'pay', mode: 'change', price, given, target, buy: { emoji, vi, en }, minNotes: fewestNotes(target), expr: `${given} − ${price} = ${target}`,
      say: pair('Bé bán hàng! Khách mua [vi] [emoji] giá [p] nghìn và đưa [g] nghìn. Kéo tiền vào khay để thối lại cho đúng.',
        'You run the shop! A customer buys [en] [emoji] for [p] thousand and pays [g] thousand. Drag money to the tray to give the right change.', v),
      hints: [pair('Tiền thối = [g] − [p].', 'Change = [g] − [p].', v), pair('Cần thối [c] nghìn.', 'The change is [c] thousand.', v)],
    };
  }
  const price = r.int(g.min || 7, g.max || 49);
  const v = { p: price, vi, en, emoji, n: fewestNotes(price) };
  return {
    kind: 'pay', mode: 'exact', price, target: price, buy: { emoji, vi, en }, minNotes: fewestNotes(price), expr: `= ${price}`,
    say: pair('Mua [vi] [emoji] giá [p] nghìn đồng. Kéo tiền vào khay cho vừa đủ [p] nghìn, rồi bấm Trả tiền. Dùng ít tờ nhất thì được 3 sao!',
      'Buy [en] [emoji] for [p] thousand dong. Drag money into the tray to make exactly [p], then press Pay. Fewest notes gets 3 stars!', v),
    hints: [pair('Bắt đầu bằng tờ lớn nhất không quá [p].', 'Start with the biggest note that is not more than [p].', v),
      pair('Có thể trả [p] nghìn bằng [n] tờ.', '[p] thousand can be paid with [n] notes.', v)],
  };
}

// ───────── Pay with money ─────────
function pay(def, lv, H) {
  const tray = [];
  let mistakes = 0;
  const note = (v, extra = '') => `<span class="note n${v}" ${extra}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const head = lv.mode === 'change'
    ? `<p class="pay-head">${lv.buy.emoji} ${H.t('priceTag', { p: lv.price })} · ${H.t('customerGave', { g: lv.given })}</p>`
    : `<p class="pay-head">${lv.buy.emoji} ${H.t('priceTag', { p: lv.price })}</p>`;
  const { game, say, nope } = frame(def, lv, H, `${head}
    <div class="wallet">${NOTES.map(v => note(v, `data-drag="w${v}"`)).join('')}</div>
    <div class="pay-tray" data-drop="tray"><span class="muted pay-empty">${H.t(lv.mode === 'change' ? 'changeHere' : 'payHere')}</span></div>
    <div class="row center"><button class="btn" data-act="clear">↺ ${H.t('takeBack')}</button><button class="btn primary big" data-act="pay">${H.t(lv.mode === 'change' ? 'giveChange' : 'payNow')}</button></div>`);
  const draw = () => {
    $('.pay-tray', game).innerHTML = tray.length ? tray.map((v, i) => note(v, `data-drag="t${i}"`)).join('') : `<span class="muted pay-empty">${H.t(lv.mode === 'change' ? 'changeHere' : 'payHere')}</span>`;
  };
  const stop = dragDrop(game, (el, tgt) => {
    const k = el.dataset.drag;
    if (tgt.dataset.drop === 'tray' && k[0] === 'w') { tray.push(+k.slice(1)); tray.sort((a, b) => b - a); H.sfx.drop(); draw(); }
  });
  // drag a note out of the tray (or tap it) to take it back
  game.addEventListener('click', e => {
    const n = e.target.closest('.pay-tray .note'); if (!n) return;
    tray.splice(+n.dataset.drag.slice(1), 1); H.sfx.trash(); draw();
  });
  $('[data-act="clear"]', game).onclick = () => { tray.length = 0; H.sfx.trash(); draw(); };
  $('[data-act="pay"]', game).onclick = () => {
    const sum = tray.reduce((a, b) => a + b, 0);
    if (sum !== lv.target) {
      mistakes++; nope($('.pay-tray', game)); H.logResult('m', lv.expr.startsWith('=') ? `${tray.join(' + ') || 0} = ${lv.price}` : lv.expr, false);
      say(H.t(sum < lv.target ? 'payLess' : 'payMore', { s: sum, p: lv.target }));
      return;
    }
    const eq = `${tray.join(' + ')} = ${lv.target}`;
    H.logResult('m', lv.mode === 'change' ? lv.expr : eq, true);
    let stars = starsFrom(mistakes);
    if (tray.length > lv.minNotes) stars = Math.min(stars, 2);
    const extra = tray.length > lv.minNotes ? `<p class="muted">${H.t('fewerNotes', { n: lv.minNotes })}</p>` : '';
    H.win(def, stars, tray.length, `<p class="equation">${lv.mode === 'change' ? lv.expr : `${lv.buy.emoji} ${eq}`}</p>${extra}`, H.t('paidOk'));
  };
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (!(lv.target > 0 && lv.target <= 100) || lv.minNotes !== fewestNotes(lv.target)) return bad(id, 'số tiền sai');
  if (lv.mode === 'change' && lv.given - lv.price !== lv.target) return bad(id, 'tiền thối sai');
  return `${lv.mode === 'change' ? `thối ${lv.given} − ${lv.price} = ${lv.target}` : `trả ${lv.price}`} nghìn, ít nhất ${lv.minNotes} tờ`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  priceTag: ['Giá {p} nghìn', 'Price {p} thousand'],
  payHere: ['Kéo tiền vào đây', 'Drag money here'],
  takeBack: ['Lấy lại hết', 'Take it all back'],
  payNow: ['Trả tiền', 'Pay'],
  fewerNotes: ['Có cách chỉ dùng {n} tờ tiền.', 'It can be done with just {n} notes.'],
  paidOk: ['Trả đúng tiền rồi!', 'Exactly right!'],
};

export default { kind: 'pay', icon: '💵', gen: genPay, screen: pay, check, text };
