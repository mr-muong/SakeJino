// Mini-game 'piggy'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, pair } from './kit.js';

// ───────── piggy: a piggy bank through the week (we cannot see inside: keep count in your head) ─────────
// gen: { days: 4..7, double: true (one day doubles the money), start: [lo, hi] }
export const DAYS = [['Thứ Hai', 'Monday'], ['Thứ Ba', 'Tuesday'], ['Thứ Tư', 'Wednesday'], ['Thứ Năm', 'Thursday'], ['Thứ Sáu', 'Friday'], ['Thứ Bảy', 'Saturday'], ['Chủ Nhật', 'Sunday']];
const PIG_IN = [['Bé bỏ tiền ăn sáng còn dư vào heo', 'You put spare breakfast money in'], ['Bà cho tiền, bé bỏ vào heo', 'Grandma gives you money for the pig'], ['Bé giúp mẹ quét nhà, được thưởng', 'You help sweep the house and get a reward'], ['Bé bán lại truyện cũ', 'You sell an old comic']];
const PIG_OUT = [['Bé lấy tiền mua bút chì ✏️', 'You take money out for a pencil ✏️'], ['Bé lấy tiền mua kẹo 🍬', 'You take money out for sweets 🍬'], ['Bé lấy tiền mua quả bóng ⚽', 'You take money out for a ball ⚽'], ['Bé lấy tiền mua sách 📘', 'You take money out for a book 📘']];
function genPiggy(def, r) {
  const g = def.gen;
  const n = g.days || 4;
  let money = r.int(...(g.start || [5, 10]));
  const start = money;
  const days = [];
  const dbl = g.double ? r.int(1, n - 2) : -1;
  for (let i = 0; i < n; i++) {
    if (i === dbl) { if (money > 30) return null; days.push({ op: 'x2', v: 2, text: pair('Bố thưởng: bỏ thêm bằng đúng số tiền đang có trong heo (gấp đôi)!', 'Dad\'s prize: he adds as much as is already in the pig (double)!') }); money *= 2; continue; }
    const out = money > 6 && days.filter(d => d.op === '-').length < Math.floor(n / 2) && r() < 0.5;
    const v = r.pick(out ? [1, 2, 5].filter(x => x < money) : [1, 2, 5, 10]);
    const [vi, en] = r.pick(out ? PIG_OUT : PIG_IN);
    days.push({ op: out ? '-' : '+', v, text: [vi, en] });
    money += out ? -v : v;
  }
  if (!days.some(d => d.op === '-') || money > 99) return null;
  const naive = start + days.filter(d => d.op !== 'x2').reduce((a, d) => a + d.v, 0); // forgot what was taken out
  const nums = r.shuffle([...new Set([money + 1, money - 1, money + 2, naive].filter(x => x > 0 && x !== money))]).slice(0, 2);
  const expr = `${start}${days.map(d => (d.op === 'x2' ? ' ×2' : ` ${d.op === '+' ? '+' : '−'} ${d.v}`)).join('')} = ${money}`;
  return {
    kind: 'piggy', start, days: days.map((d, i) => ({ ...d, day: DAYS[i] })), total: money, nums: r.shuffle([money, ...nums]), expr,
    say: pair('Heo đất là một cái hộp không nhìn thấy bên trong. Mỗi ngày kéo tờ tiền vào heo 🐷 (bỏ vào) hoặc ra cửa hàng 🏪 (lấy ra). Cuối tuần đoán xem heo có bao nhiêu tiền!',
      'A piggy bank is a box you cannot see inside. Each day drag the note into the pig 🐷 (put in) or to the shop 🏪 (take out). At the end of the week, guess how much is in the pig!'),
    hints: [pair('Mỗi ngày nhẩm lại: bỏ vào thì cộng, lấy ra thì trừ, gấp đôi thì nhân 2.', 'Each day, work it out again: put in = add, take out = subtract, double = times 2.'),
      pair('Đầu tuần có [s] nghìn. Viết ra giấy từng ngày nếu cần.', 'The week starts with [s] thousand. Write each day on paper if it helps.', { s: start })],
  };
}

// ───────── Piggy bank through the week ─────────
function piggy(def, lv, H) {
  let day = 0, mistakes = 0, done = false;
  const note = (v, attrs = '') => `<span class="note n${v}" ${attrs}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="center pig-start">${H.t('pigStart', { s: lv.start })}</p>
    <div class="pig-row">
      <div class="pig" data-drop="pig"><span class="pig-face">🐷</span><b class="pig-v">?</b></div>
      <div class="pig-day card"></div>
      <div class="shop" data-drop="shop"><span>🏪</span><small>${H.t('pigShop')}</small></div>
    </div>
    <ol class="pig-log"></ol>
    <div class="pig-ask"></div>`);
  const draw = () => {
    const card = $('.pig-day', game);
    if (day < lv.days.length) {
      const d = lv.days[day];
      card.innerHTML = `<b>${H.tr(d.day)}</b><p>${H.tr(d.text)}</p>${d.op === 'x2' ? `<span class="chip-num rule" data-drag="c">×2</span>` : note(d.v, 'data-drag="c"')}`;
    } else {
      card.innerHTML = `<b>${H.tr(['Chủ Nhật', 'Sunday'])}</b><p>${H.t('pigAsk')}</p>`;
      $('.pig-ask', game).innerHTML = `<div class="tray">${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`;
    }
    $('.pig-log', game).innerHTML = lv.days.slice(0, day).map(d => `<li><b>${H.tr(d.day)}</b> ${d.op === 'x2' ? '×2' : `${d.op === '+' ? '+' : '−'} ${d.v} ${H.t('thousandShort')}`}</li>`).join('');
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src === 'c') {
      const d = lv.days[day];
      const want = d.op === '-' ? 'shop' : 'pig';
      if (to !== want) { mistakes++; nope(tgt); say(H.t(d.op === '-' ? 'pigOut' : 'pigIn')); return; }
      H.sfx.drop(); tgt.classList.remove('gulp'); void tgt.offsetWidth; tgt.classList.add('gulp');
      say('', 'info', false); day++; draw();
      return;
    }
    if (src[0] === 'n' && to === 'pig') {
      const n = +src.slice(1);
      if (n !== lv.total) { mistakes++; H.logResult('m', lv.expr, false); nope(tgt); say(H.t('pigNo', { n })); return; }
      done = true; H.logResult('m', lv.expr, true); H.sfx.collect();
      $('.pig-v', game).textContent = `${lv.total}`; $('.pig', game).classList.add('open');
      say(`💰 ${H.t('pigOk', { n })}`, 'good', false);
      setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.expr}</p><p>${H.t('pigDone')}</p>`, H.t('pigDone')), 1000);
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  let m = lv.start;
  for (const d of lv.days) {
    if (d.op === '-' && d.v >= m) return bad(id, 'heo đất bị âm hoặc hết tiền');
    m = d.op === 'x2' ? m * 2 : d.op === '+' ? m + d.v : m - d.v;
  }
  if (m !== lv.total) return bad(id, `tổng heo đất sai ${m} ≠ ${lv.total}`);
  if (!lv.nums.includes(m) || new Set(lv.nums).size !== lv.nums.length) return bad(id, 'thẻ đáp án thiếu hoặc trùng');
  return `heo đất: ${lv.expr}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  pigStart: ['Đầu tuần heo đất có {s} nghìn.', 'The pig starts the week with {s} thousand.'],
  pigShop: ['Cửa hàng', 'Shop'],
  pigAsk: ['Cuối tuần rồi! Heo đất có bao nhiêu nghìn? Kéo số đúng vào heo.', 'The week is over! How many thousand are in the pig? Drag the right number onto the pig.'],
  pigIn: ['Hôm nay tiền được bỏ vào heo 🐷 mà!', 'Today the money goes into the pig 🐷!'],
  pigOut: ['Hôm nay lấy tiền ra mua đồ: kéo sang cửa hàng 🏪.', 'Today money comes out to buy something: drag it to the shop 🏪.'],
  pigNo: ['Không phải {n} nghìn. Tính lại từng ngày trong danh sách nhé.', 'Not {n} thousand. Work through each day in the list again.'],
  pigOk: ['Đập heo ra: đúng {n} nghìn!', 'Open the pig: exactly {n} thousand!'],
  pigDone: ['Bé giữ số trong đầu giỏi như một cái hộp biến số!', 'You keep the number in your head just like a variable box!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* piggy bank */
.pig-start { font-weight: 800; }
.pig-row { display: grid; grid-template-columns: auto 1fr auto; gap: .8rem; align-items: center; }
.pig-face { font-size: 3.2rem; line-height: 1; }
.pig-v { font-size: 1.3rem; }
.pig.gulp, .shop.gulp { animation: pop .45s; }
.pig-day { text-align: center; padding: .7rem; }
.pig-day p { margin: .3rem 0 .6rem; }
.pig-day .note, .pig-day .chip-num { margin: 0 auto; }
.pig-log { display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; padding: 0; list-style: none; margin: .7rem 0; }
.pig-log li { padding: .2rem .6rem; border-radius: 99px; background: var(--card); border: 2px solid var(--line); font-size: .9rem; }
@media (max-width: 560px) {
  .pig-row { grid-template-columns: 1fr 1fr; }
  .pig-day { grid-column: 1 / -1; grid-row: 1; }
}
`;

export default { kind: 'piggy', icon: '🐷', gen: genPiggy, screen: piggy, check, text, css };
