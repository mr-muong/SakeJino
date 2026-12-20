// Real gifts the parents promise (THIET-KE-SUU-TAP.md section 3): a name, a picture and a goal built on the
// collectible cards (js/cards.js). Only what the child does after the gift is made counts.
//   state.gifts = [{ id, name, photo, goal: { type, n, set }, from, until, status, reachedAt, givenAt, cheer, deleted, at }]
//   type: cards (N new cards) | set (N new cards of one set) | full (a whole set) | chests (chest N days) | medals (N tests)
//   status: open -> reached (the child got there) -> given (a parent pressed 'Given')
// `at` changes with every change: the sync keeps the copy changed last (server/merge.mjs).
import { state, save } from './store.js';
import { t, tr, addText } from './i18n.js';
import { acct } from './account.js';
import { SETS, setById, owned, ownedIn } from './cards.js';
import { shrink, newPhotoId, addPhoto, removePhoto, photoSrc } from './school/photos.js';
import { ask } from './dialog.js';
import { sfx, speak } from './sound.js';

addText({
  gfTitle: ['Quà của con', "Your child's gifts"],
  gfSub: ['Ba mẹ đặt quà thật, con gom thẻ để nhận quà', 'Promise a real gift; the child collects cards to earn it'],
  gfRowSub: ['{a} quà đang chờ · {b} chờ trao', '{a} waiting · {b} to give'],
  gfRowNone: ['Đặt một món quà để con cố gắng', 'Set a gift to work towards'],
  gfAdd: ['Thêm quà', 'Add a gift'],
  gfMax: ['Mỗi bé tối đa {n} quà đang chờ. Trao hoặc xóa bớt một quà trước nhé.', 'At most {n} gifts waiting per child. Give or delete one first.'],
  gfName: ['Tên quà', 'Gift'],
  gfNamePh: ['Ví dụ: Đi sở thú cuối tuần', 'E.g. A trip to the zoo'],
  gfPhoto: ['Ảnh quà', 'Picture'],
  gfPhotoBtn: ['📷 Chụp hoặc chọn ảnh', '📷 Take or pick a picture'],
  gfPhotoChange: ['📷 Đổi ảnh', '📷 Change picture'],
  gfGoal: ['Điều kiện', 'Goal'],
  gfN: ['Số lượng', 'How many'],
  gfSet: ['Bộ thẻ', 'Card set'],
  gfUntil: ['Hạn (không bắt buộc)', 'By (optional)'],
  gfSave: ['Lưu quà', 'Save gift'],
  gfCancel: ['Hủy', 'Cancel'],
  gfEdit: ['Sửa', 'Edit'],
  gfDel: ['Xóa', 'Delete'],
  gfDelAsk: ['Xóa quà "{name}"?', 'Delete the gift "{name}"?'],
  gfGive: ['✔ Đã trao quà', '✔ Given'],
  gfGiveAsk: ['Ba mẹ đã trao quà "{name}" cho con rồi?', 'Have you given "{name}" to your child?'],
  gfNeedName: ['Nhập tên quà nhé.', 'Type the gift first.'],
  gfPhotoErr: ['Chưa gửi được ảnh ({e}). Quà vẫn được lưu.', 'The picture was not sent ({e}). The gift is saved.'],
  gfOpen: ['Đang chờ', 'Waiting'],
  gfReached: ['Con đã đạt – chờ trao', 'Reached – to give'],
  gfGiven: ['Đã trao', 'Given'],
  gfNone: ['Chưa có quà nào. Bấm "Thêm quà" để đặt món quà đầu tiên.', 'No gifts yet. Press "Add a gift" to set the first one.'],
  gfLate: ['Đã quá hạn', 'Past the date'],
  gfFrom: ['Tính từ {d}', 'Counting from {d}'],
  gfBy: ['hạn {d}', 'by {d}'],
  gfT_cards: ['Gom {n} thẻ mới', 'Collect {n} new cards'],
  gfT_set: ['Gom {n} thẻ mới bộ {set}', 'Collect {n} new {set} cards'],
  gfT_full: ['Gom đủ bộ {set}', 'Complete the {set} set'],
  gfT_chests: ['Mở rương báu {n} ngày', 'Open the chest on {n} days'],
  gfT_medals: ['Được huy chương ở {n} đề thi', 'Win a medal in {n} tests'],
  gfKidHead: ['🎁 Quà ba mẹ hứa', '🎁 Gifts from your parents'],
  gfKidReached: ['🎉 Con đã đạt! Nhờ ba mẹ trao quà nhé.', '🎉 You did it! Ask your parents for it.'],
  gfCheer: ['Con đã đạt quà!', 'You earned a gift!'],
  gfCheerSub: ['Giỏi quá! Nhờ ba mẹ trao quà "{name}" cho con nhé.', 'Great job! Ask your parents for "{name}".'],
  gfShelf: ['Quà đã nhận', 'Gifts received'],
  gfOk: ['Tuyệt vời!', 'Great!'],
});

const MAX_ACTIVE = 3;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const day = ms => new Date(ms).toLocaleDateString('sv');
const dmy = d => (d ? d.split('-').reverse().slice(0, 2).join('/') : '');
const pct = (a, b) => (b ? Math.min(100, Math.round(a / b * 100)) : 0);

export const gifts = () => (Array.isArray(state.gifts) ? state.gifts : (state.gifts = [])).filter(g => g && !g.deleted);
const active = () => gifts().filter(g => g.status !== 'given');
const setName = id => tr(setById(id)?.name || ['?', '?']);

// what the goal says, and how far the child is
export const goalText = g => t(`gfT_${g.goal.type}`, { n: g.goal.n, set: setName(g.goal.set) });
export function progress(g) {
  const { type, n, set } = g.goal, from = g.from || 0;
  const newCards = () => Object.entries(owned()).filter(([, v]) => v && !v.old && v.at >= from);
  if (type === 'cards') return [newCards().length, n];
  if (type === 'set') return [newCards().filter(([k]) => k.startsWith(`${set}.`)).length, n];
  if (type === 'full') { const s = setById(set); return s ? [ownedIn(s), s.list.length] : [0, 1]; }
  if (type === 'chests') return [(state.chests || []).filter(d => d >= day(from)).length, n];
  if (type === 'medals') {
    return [Object.values(state.exams || {}).filter(r => r && (Array.isArray(r.runs) ? r.runs : []).some(([at, s]) => at >= from && s >= 5)).length, n];
  }
  return [0, 1];
}
const late = g => g.until && g.status === 'open' && day(Date.now()) > g.until;

// Open gifts the child has reached become 'reached' (home page, rewards page, after a new card). Returns the new ones.
export function checkGifts() {
  const fresh = [];
  for (const g of gifts()) {
    if (g.status !== 'open') continue;
    const [a, b] = progress(g);
    if (a >= b) { Object.assign(g, { status: 'reached', reachedAt: Date.now(), at: Date.now() }); fresh.push(g); }
  }
  if (fresh.length) save();
  return fresh;
}

const pic = (g, cls = '') => (g.photo ? `<img class="gf-pic ${cls}" src="${photoSrc(g.photo)}" alt="">` : `<span class="gf-pic none ${cls}">🎁</span>`);
const bar = g => { const [a, b] = progress(g); return `<span class="gf-bar"><i style="width:${pct(a, b)}%"></i></span><small class="gf-n">${Math.min(a, b)} / ${b}</small>`; };

// ───── the child's side ─────
// under today's mission on the home page
export function giftStripHtml() {
  checkGifts();
  const list = active();
  if (!list.length) return '';
  return `<section class="gf-strip" aria-label="${t('gfKidHead')}"><h2 class="hm-h">${t('gfKidHead')}</h2>
    ${list.map(g => `<a class="gf-kid ${g.status}" href="#/thuong">${pic(g)}
      <span class="gf-main"><b>${esc(g.name)}</b><small>${g.status === 'reached' ? t('gfKidReached') : esc(goalText(g))}</small>
      ${g.status === 'reached' ? '' : `<span class="gf-prog">${bar(g)}</span>`}</span></a>`).join('')}</section>`;
}
// a gift the child just reached: once, with the picture
export function cheerGifts(H) {
  const g = gifts().find(x => x.status === 'reached' && !x.cheer);
  if (!g || $('.modal-wrap')) return;
  Object.assign(g, { cheer: 1, at: Date.now() }); save();
  sfx.win(); speak(`${t('gfCheer')} ${t('gfCheerSub', { name: g.name })}`);
  const w = H.modal(`<div class="win gf-cheer"><h2>🎉 ${t('gfCheer')}</h2>${pic(g, 'big')}
    <p><b>${esc(g.name)}</b></p><p>${t('gfCheerSub', { name: esc(g.name) })}</p>
    <div class="row"><button class="btn primary" data-m="ok">${t('gfOk')}</button></div></div>`, { cls: 'win-modal' });
  $('[data-m="ok"]', w).onclick = () => H.closeModal();
}
// the rewards page: gifts waiting and the shelf of gifts received
export function giftRewardsHtml() {
  checkGifts();
  const list = active(), given = gifts().filter(g => g.status === 'given').sort((a, b) => (b.givenAt || 0) - (a.givenAt || 0));
  if (!list.length && !given.length) return '';
  return `<section class="rw-gifts card"><h2>${t('gfKidHead')}</h2>
    ${list.map(g => `<div class="gf-kid ${g.status}">${pic(g)}<span class="gf-main"><b>${esc(g.name)}</b>
      <small>${g.status === 'reached' ? t('gfKidReached') : esc(goalText(g))}</small>${g.status === 'reached' ? '' : `<span class="gf-prog">${bar(g)}</span>`}</span></div>`).join('')}
    ${given.length ? `<h3>🏅 ${t('gfShelf')}</h3><div class="gf-shelf">${given.slice(0, 12).map(g => `<figure>${pic(g)}<figcaption>${esc(g.name)}<small>${dmy(day(g.givenAt || g.at))}</small></figcaption></figure>`).join('')}</div>` : ''}
  </section>`;
}

// ───── Parents' Corner: #/ba-me/qua ─────
export const giftRowSub = () => {
  const a = gifts().filter(g => g.status === 'open').length, b = gifts().filter(g => g.status === 'reached').length;
  return a || b ? t('gfRowSub', { a, b }) : t('gfRowNone');
};
export const giftsToGive = () => gifts().filter(g => g.status === 'reached').length;

let editing = null;   // null | 'new' | gift id
const TYPES = ['cards', 'set', 'full', 'chests', 'medals'];
const TYPE_LABEL = { cards: ['N thẻ mới (bất kỳ)', 'N new cards (any)'], set: ['N thẻ mới của một bộ', 'N new cards of one set'],
  full: ['Đủ một bộ thẻ', 'A whole set'], chests: ['Mở rương N ngày', 'Chest on N days'], medals: ['Huy chương ở N đề thi', 'A medal in N tests'] };

function formHtml(g) {
  const goal = g?.goal || { type: 'cards', n: 10, set: 'tv' };
  return `<section class="pgroup gf-form"><h2>${g ? t('gfEdit') : t('gfAdd')}</h2><div class="plist pad">
    <label class="gf-l">${t('gfName')}<input class="gf-in" name="name" maxlength="60" value="${esc(g?.name || '')}" placeholder="${t('gfNamePh')}"></label>
    <div class="gf-l">${t('gfPhoto')}<div class="gf-photo">${g?.photo ? `<img class="gf-pic" src="${photoSrc(g.photo)}" alt="">` : '<span class="gf-pic none">🎁</span>'}
      <label class="pbtn">${g?.photo ? t('gfPhotoChange') : t('gfPhotoBtn')}<input type="file" accept="image/*" name="photo" hidden></label></div></div>
    <label class="gf-l">${t('gfGoal')}<select class="gf-in" name="type">${TYPES.map(k => `<option value="${k}" ${goal.type === k ? 'selected' : ''}>${tr(TYPE_LABEL[k])}</option>`).join('')}</select></label>
    <label class="gf-l gf-n-l">${t('gfN')}<input class="gf-in" name="n" type="number" min="1" max="200" value="${goal.n || 10}"></label>
    <label class="gf-l gf-set-l">${t('gfSet')}<select class="gf-in" name="set">${SETS.map(s => `<option value="${s.id}" ${goal.set === s.id ? 'selected' : ''}>${s.icon} ${esc(tr(s.name))} (${s.list.length})</option>`).join('')}</select></label>
    <label class="gf-l">${t('gfUntil')}<input class="gf-in" name="until" type="date" value="${g?.until || ''}"></label>
    <div class="row"><button class="pbtn" data-g="cancel">${t('gfCancel')}</button><button class="pbtn primary" data-g="save">${t('gfSave')}</button></div>
  </div></section>`;
}
const giftCard = g => `<div class="gf-row ${g.status}">${pic(g)}
  <span class="gf-main"><b>${esc(g.name)}</b><small>${esc(goalText(g))}${g.until ? ` · ${t('gfBy', { d: dmy(g.until) })}` : ''}${late(g) ? ` · <b class="gf-late">${t('gfLate')}</b>` : ''}</small>
    ${g.status === 'open' ? `<span class="gf-prog">${bar(g)}</span><small class="muted">${t('gfFrom', { d: dmy(day(g.from)) })}</small>` : ''}
    ${g.status === 'given' ? `<small class="muted">${t('gfGiven')} ${dmy(day(g.givenAt || g.at))}</small>` : ''}</span>
  <span class="gf-acts">${g.status === 'reached' ? `<button class="pbtn primary" data-give="${g.id}">${t('gfGive')}</button>` : ''}
    ${g.status === 'open' ? `<button class="pbtn" data-edit="${g.id}">${t('gfEdit')}</button>` : ''}
    <button class="pbtn" data-del="${g.id}">${t('gfDel')}</button></span></div>`;

export function renderGiftsPage(H, { head }) {
  checkGifts();
  const all = gifts(), cur = editing === 'new' ? null : all.find(g => g.id === editing);
  const part = (title, list) => (list.length ? `<section class="pgroup"><h2>${title}</h2><div class="plist">${list.map(giftCard).join('')}</div></section>` : '');
  H.app.innerHTML = `<div class="ppage gf-page">
  ${head({ back: '#/ba-me', title: `🎁 ${t('gfTitle')}`, sub: t('gfSub'), right: editing ? '' : `<button class="pbtn primary" data-g="add">＋ ${t('gfAdd')}</button>` })}
  ${editing ? formHtml(cur) : ''}
  ${part(t('gfReached'), all.filter(g => g.status === 'reached'))}
  ${part(t('gfOpen'), all.filter(g => g.status === 'open'))}
  ${part(t('gfGiven'), all.filter(g => g.status === 'given').sort((a, b) => (b.givenAt || 0) - (a.givenAt || 0)).slice(0, 20))}
  ${all.length || editing ? '' : `<p class="pempty">${t('gfNone')}</p>`}
  </div>`;
  const redraw = () => renderGiftsPage(H, { head });
  const root = H.app;
  let blob = null;   // a new picture waiting to be saved
  const form = $('.gf-form', root);
  if (form) {
    const showFields = () => {
      const ty = $('[name="type"]', form).value;
      $('.gf-n-l', form).hidden = ty === 'full';
      $('.gf-set-l', form).hidden = !['set', 'full'].includes(ty);
    };
    $('[name="type"]', form).onchange = showFields; showFields();
    $('[name="photo"]', form).onchange = async e => {
      const f = e.target.files?.[0]; if (!f) return;
      try { blob = await shrink(f, { color: true }); } catch { blob = null; return; }
      const box = $('.gf-photo .gf-pic', form);
      box.outerHTML = `<img class="gf-pic" src="${URL.createObjectURL(blob)}" alt="">`;
    };
    $('[name="name"]', form).focus();
  }
  root.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const g = b.dataset.g;
    if (g === 'add') {
      if (active().length >= MAX_ACTIVE) { H.toast(t('gfMax', { n: MAX_ACTIVE })); return; }
      editing = 'new'; redraw(); return;
    }
    if (g === 'cancel') { editing = null; redraw(); return; }
    if (g === 'save') {
      const name = $('[name="name"]', form).value.trim().slice(0, 60);
      if (!name) { H.toast(t('gfNeedName')); return; }
      const type = $('[name="type"]', form).value;
      const n = Math.max(1, Math.min(200, Math.round(+$('[name="n"]', form).value || 1)));
      const set = $('[name="set"]', form).value, until = $('[name="until"]', form).value || '';
      const goal = { type, ...(type === 'full' ? {} : { n }), ...(['set', 'full'].includes(type) ? { set } : {}) };
      const now = Date.now();
      let it = cur && gifts().find(x => x.id === cur.id);   // as it is now: a sync may have replaced state.gifts
      if (!it) { it = { id: now, from: now, status: 'open' }; state.gifts = [...(state.gifts || []), it]; }
      Object.assign(it, { name, goal, until, at: now });
      save();
      b.disabled = true;
      if (blob) {
        const id = newPhotoId(), old = it.photo;
        const err = await addPhoto({ id, kid: acct.kidId, exam: 'gift', att: it.id, q: 0, blob, replace: old || undefined });
        if (err) H.toast(t('gfPhotoErr', { e: err }));
        else { const now2 = gifts().find(x => x.id === it.id) || it; Object.assign(now2, { photo: id, at: Date.now() }); }
      }
      save(); editing = null; sfx.collect?.(); redraw(); return;
    }
    const pick = k => gifts().find(x => x.id === +b.dataset[k]);   // asked again after a dialog: a sync may have replaced the list
    if (b.dataset.edit) { editing = +b.dataset.edit; redraw(); return; }
    if (b.dataset.give) {
      const it = pick('give'); if (!it) return;
      if (!(await ask(t('gfGiveAsk', { name: it.name })))) return;
      Object.assign(pick('give') || it, { status: 'given', givenAt: Date.now(), at: Date.now() }); save(); sfx.collect?.(); redraw(); return;
    }
    if (b.dataset.del) {
      const it = pick('del'); if (!it) return;
      if (!(await ask(t('gfDelAsk', { name: it.name }), { danger: true }))) return;
      if (it.photo) removePhoto(it.photo).catch(() => {});
      Object.assign(pick('del') || it, { deleted: true, photo: '', at: Date.now() }); save(); redraw();
    }
  };
}
