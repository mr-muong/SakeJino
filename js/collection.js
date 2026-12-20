// The collection book (THIET-KE-SUU-TAP.md section 4): the cards on the rewards page, one set's page
// (#/thuong/so/<set>), a card opened big, the daily chest opening, and the 'new card' note after a win.
import { t, tr, addText } from './i18n.js';
import { SETS, setById, cardByKey, ownedIn, ownedCount, allCards, has, hintOf, cardSources, settleCards, gameLevel, LEVEL_AT, openChest, onCard } from './cards.js';
import { checkGifts } from './gifts.js';
import { state } from './store.js';
import { sfx, speak } from './sound.js';

addText({
  cdBook: ['Sổ sưu tập', 'Collection book'],
  cdCount: ['{a} / {b} thẻ', '{a} / {b} cards'],
  cdNew: ['🎴 Thẻ mới: {e} {name}', '🎴 New card: {e} {name}'],
  cdUp: ['{m} {name} lên cấp!', '{m} {name} levelled up!'],
  cdWhere: ['Còn lấy thẻ ở đâu?', 'Where are the missing cards?'],
  cdWhereSub: ['Còn thiếu {a} thẻ · còn {b} chỗ lấy thẻ. Chạm vào để tới đó.', '{a} cards missing · {b} places to get one. Tap to go there.'],
  cdTopic: ['📖 Học xong: còn {n} bài', '📖 Finish: {n} lessons left'], cdReview: ['🧰 Mở rương ôn tập', '🧰 Open the review chest'],
  cdStars: ['⭐ Đủ 3 sao: còn {n} bài', '⭐ 3 stars: {n} lessons left'], cdTerm: ['Học kì {n}', 'Term {n}'],
  cdHow: ['Cách có thẻ này', 'How to get it'],
  cdRare: ['Thẻ hiếm', 'Rare card'], cdPrecious: ['Thẻ quý', 'Precious card'],
  cdChestTitle: ['Rương báu hôm nay!', "Today's treasure chest!"],
  cdKeep: ['📒 Cất vào sổ', '📒 Put it in the book'],
  cdSee: ['Xem sổ', 'See the book'],
  cdFull: ['Con đã có hết thẻ trong rương rồi! Giỏi quá!', 'You have every chest card already! Amazing!'],
  cdListen: ['Nghe', 'Listen'],
  cdWins: ['Đã thắng {n} bài', 'Won {n} lessons'],
  cdNext: ['Thêm {n} bài nữa để lên cấp', '{n} more to level up'],
  cdLocked: ['Chưa có', 'Not yet'],
  cdBackfill: ['📒 Sổ sưu tập mới! Con đã có {n} thẻ nhờ những bài đã học. Xem ở tab Phần thưởng nhé.', '📒 New collection book! You already have {n} cards from your lessons. See the Rewards tab.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const pct = (a, b) => (b ? Math.min(100, Math.round(a / b * 100)) : 0);
const MEDAL = ['', '🥉', '🥈', '🥇'];
const RARE = ['', '⭐', '💎'];

// one card (owned or a grey shadow)
export function cardHtml(c, { big = false } = {}) {
  const got = has(c.key), game = c.set.id === 'game', lv = game ? gameLevel(c.id) : 0;
  return `<button class="cd ${got ? 'got' : 'no'} r${c.rare} ${big ? 'big' : ''} ${lv ? `lv${lv}` : ''}" style="--cc:${c.set.color}" data-card="${c.key}" aria-label="${esc(got || game ? tr(c.name) : t('cdLocked'))}">
    <span class="cd-e">${c.emoji}</span>
    <span class="cd-n">${got || game ? esc(tr(c.name)) : '?'}</span>
    ${got && c.rare ? `<span class="cd-r">${RARE[c.rare]}</span>` : ''}${lv ? `<span class="cd-m">${MEDAL[lv]}</span>` : ''}</button>`;
}

// the rewards page section: every set's cover with how many cards
export function bookHtml() {
  return `<section class="rw-book card"><h2>📒 ${t('cdBook')} <small>${t('cdCount', { a: ownedCount(), b: allCards().length })}</small></h2>
    <div class="cd-sets">${SETS.map(s => { const a = ownedIn(s), b = s.list.length;
      return `<a class="cd-set ${a === b ? 'full' : ''}" href="#/thuong/so/${s.id}" style="--cc:${s.color}"><span class="cd-set-i">${s.icon}</span>
        <b>${esc(tr(s.name))}</b><span class="cd-set-bar"><i style="width:${pct(a, b)}%"></i></span><small>${a} / ${b}${a === b ? ' 🏅' : ''}</small></a>`; }).join('')}</div></section>`;
}

// a school-subject set: the topics that still have a card to give, each a link to the lesson / chest
function whereHtml(s) {
  const miss = s.list.length - ownedIn(s), src = miss ? cardSources(s) : [];
  if (!src.length) return '';
  const label = { topic: 'cdTopic', review: 'cdReview', topic3: 'cdStars' };
  return `<section class="card cd-where"><h2>🧭 ${t('cdWhere')}</h2>
    <p class="muted small">${t('cdWhereSub', { a: miss, b: src.reduce((n, x) => n + x.left.length, 0) })}</p>
    ${[1, 2].map(n => { const rows = src.filter(x => x.tp.term === n);
      return rows.length ? `<h3>${t('cdTerm', { n })}</h3>${rows.map(({ tp, left }) => `<div class="cd-src"><b>${tp.icon} ${esc(tr(tp.name))}</b>
        <div class="cd-src-l">${left.map(x => `<a class="chip" href="${x.href}">${t(label[x.kind], { n: x.n })}</a>`).join('')}</div></div>`).join('')}` : ''; }).join('')}</section>`;
}

// #/thuong/so/<set>
export function renderSet(H, id) {
  const s = setById(id);
  if (!s) { location.replace('#/thuong'); return; }
  settleCards(s);
  const a = ownedIn(s), b = s.list.length;
  H.app.innerHTML = `${H.topbar({ back: '#/thuong', title: `${s.icon} ${esc(tr(s.name))}` })}
  <main class="menu-page cd-page" style="--cc:${s.color}">
    <section class="card cd-head"><b>${t('cdCount', { a, b })}</b><span class="cd-set-bar big"><i style="width:${pct(a, b)}%"></i></span>
      <small class="muted">${esc(hintOf(s))}</small></section>
    <div class="cd-grid">${s.list.map(c => cardHtml(c)).join('')}</div>
    ${whereHtml(s)}
  </main>`;
  H.app.querySelector('.cd-grid').onclick = e => {
    const el = e.target.closest('[data-card]'); if (!el) return;
    showCard(H, cardByKey(el.dataset.card));
  };
}

// a card opened big: its sentence, read aloud
export function showCard(H, c, { chest = false } = {}) {
  const got = has(c.key), game = c.set.id === 'game';
  sfx.tap?.();
  if (!got && !game) { H.toast(`${t('cdHow')}: ${hintOf(c.set)}`); return; }
  const n = game ? ((state.gameWins || {})[c.id] || []).length : 0;
  const lv = game ? gameLevel(c.id) : 0, next = LEVEL_AT.find(x => x > n);
  const w = H.modal(`<div class="cd-show ${chest ? 'chest' : ''}">
    ${chest ? `<h2>🧰 ${t('cdChestTitle')}</h2>` : ''}
    <div class="cd-flip">${cardHtml(c, { big: true })}</div>
    ${c.rare ? `<p class="cd-rare r${c.rare}">${RARE[c.rare]} ${t(c.rare === 2 ? 'cdPrecious' : 'cdRare')}</p>` : ''}
    <p class="cd-fact">${esc(tr(c.fact))}</p>
    ${game ? `<p class="muted small">${MEDAL[lv] || ''} ${t('cdWins', { n })}${next ? ` · ${t('cdNext', { n: next - n })}` : ''}</p>` : ''}
    <div class="row"><button class="btn" data-c="say">🔊 ${t('cdListen')}</button>
      ${chest ? `<a class="btn" href="#/thuong/so/${c.set.id}">${t('cdSee')}</a>` : ''}
      <button class="btn primary" data-c="ok">${chest ? t('cdKeep') : t('close')}</button></div></div>`, { cls: 'cd-modal' });
  const say = () => speak(`${tr(c.name)}. ${tr(c.fact)}`);
  $('[data-c="say"]', w).onclick = say;
  $('[data-c="ok"]', w).onclick = () => H.closeModal();
  if (chest) { sfx.win?.(); setTimeout(say, 700); }
}

// The daily chest on the home page: open it, show the card
export function chestTap(H, after) {
  quiet = true;   // the chest shows the card itself, no note
  let c;
  try { c = openChest(); } finally { quiet = false; }
  if (!c) return;
  if (c.again) { after?.(); return; }
  if (c.full) { sfx.win?.(); H.toast(t('cdFull')); after?.(); return; }
  showCard(H, c, { chest: true });
  checkGifts();
  after?.();
}

// A card got while playing (a topic, a test, a game): a short note, one after another
let quiet = false, queue = [], busy = false;
export function cardNotes(toast) {
  onCard((c, extra) => {
    if (quiet || !c) return;
    queue.push(extra?.up ? t('cdUp', { m: MEDAL[extra.up], name: tr(c.name) }) : t('cdNew', { e: c.emoji, name: tr(c.name) }));
    checkGifts();
    if (!busy) next();
  });
  function next() {
    const msg = queue.shift();
    if (!msg) { busy = false; return; }
    busy = true;
    setTimeout(() => { toast(msg); sfx.collect?.(); setTimeout(next, 2400); }, 900);
  }
}
