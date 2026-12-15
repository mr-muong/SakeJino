// Shared templates (khung chung) on the page: a teacher proposes her own frame / course, sees what came of it;
// the admin approves, rejects, hides, renames or makes a teacher's one shared (#/quan-tri/khung). Server: server/shared.mjs.
import { shared } from './account.js';
import { t, tr, addText } from './i18n.js';
import { icon } from './parents.js';

addText({
  shKFrame: ['Khung sổ điểm', 'Grade-book frame'],
  shKCourse: ['Khung môn học', 'Course template'],
  shBuiltin: ['có sẵn', 'built-in'],
  shBy: ['của {a}', 'by {a}'],
  shPropose: ['Gửi đề xuất làm khung chung', 'Propose as a shared template'],
  shProposeT: ['Đề xuất khung chung', 'Propose a shared template'],
  shProposeNote: ['Quản trị xem và duyệt. Khi được duyệt, mọi cô đều chọn được khung này; lớp nào dùng thì có bản chép riêng. Đề kiểm tra cô gắn vào chủ đề không được gửi kèm.',
    'The admin reviews it. Once approved every teacher can pick it; each class that uses it gets its own copy. Tests pinned to topics are not sent.'],
  shName: ['Tên khung chung', 'Shared name'],
  shNote: ['Ghi chú cho quản trị (đã sửa gì, dùng cho lớp nào)', 'Note for the admin (what changed, for which classes)'],
  shReplace: ['Đề xuất này', 'This proposal'],
  shNew: ['là một khung chung mới', 'is a new shared template'],
  shReplaceX: ['thay cho "{n}"', 'replaces "{n}"'],
  shSend: ['Gửi', 'Send'],
  shCancel: ['Thôi', 'Cancel'],
  shSent: ['Đã gửi đề xuất. Quản trị sẽ xem và duyệt.', 'Sent. The admin will review it.'],
  shMine: ['Đề xuất của tôi', 'My proposals'],
  shSt_ask: ['đang chờ duyệt', 'waiting'],
  shSt_ok: ['đã thành khung chung', 'shared'],
  shSt_done: ['đã cập nhật vào khung chung', 'merged into a shared template'],
  shSt_no: ['chưa được nhận', 'not taken'],
  shShared: ['Khung chung', 'Shared'],
  // admin page
  shAdmin: ['Khung mẫu chung', 'Shared templates'],
  shAdminSub: ['Khung sổ điểm và khung môn học mọi cô dùng chung', 'Frames and courses every teacher can use'],
  shAdminRow: ['{n} đề xuất chờ duyệt', '{n} proposals waiting'],
  shAsks: ['Đề xuất chờ duyệt', 'Waiting proposals'],
  shAsksNone: ['Không có đề xuất nào.', 'No proposals.'],
  shOk: ['Duyệt', 'Approve'],
  shNo: ['Từ chối', 'Reject'],
  shOff: ['Ẩn', 'Hide'],
  shOn: ['Hiện lại', 'Show'],
  shHidden: ['đang ẩn', 'hidden'],
  shRename: ['Đổi tên', 'Rename'],
  shDel: ['Xoá', 'Delete'],
  shDelAsk: ['Xoá khung chung "{n}"? Các sổ và môn đã tạo từ khung này không đổi.', 'Delete the shared template "{n}"? Books and courses made from it stay.'],
  shTheirs: ['Khung của các cô', 'Teachers\' own'],
  shTheirsSub: ['Đặt một khung của cô làm khung chung ngay (ghi tên cô)', 'Make one shared at once (with the teacher\'s name)'],
  shPromote: ['Đặt làm khung chung', 'Make shared'],
  shPromoted: ['Đã thêm vào khung chung.', 'Added to the shared templates.'],
  shDetail: ['Xem', 'View'],
  shCols: ['{n} cột điểm', '{n} columns'],
  shTopics: ['{t} chủ đề, {l} bài', '{t} topics, {l} lessons'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// a shared template's name (built-ins have an English one)
export const shName = x => tr([x.name, x.nameEn || x.name]);
export const shSize = x => (x.kind === 'frame' || x.cols != null ? t('shCols', { n: x.cols }) : t('shTopics', { t: x.topics, l: x.lessons }));
export const shWho = x => (x.builtin ? t('shBuiltin') : x.author ? t('shBy', { a: esc(x.author) }) : '');

// H: { modal, closeModal, toast, errText }; kind 'frame' | 'course'; source: the teacher's frame / course id
export async function proposeModal(H, kind, source, name, done) {
  let list = [];
  try { list = (await shared.list(kind)).list; } catch { /* only 'new' */ }
  const w = H.modal(`<form class="pgate sh-form"><div class="pg-head"><span class="pg-ico">${icon('kids', 22)}</span><div><h2>${t('shProposeT')}</h2><small>${t(kind === 'frame' ? 'shKFrame' : 'shKCourse')}</small></div></div>
    <small class="pg-note">${t('shProposeNote')}</small>
    <label><small>${t('shName')}</small><input data-m="name" maxlength="60" value="${esc(name)}"></label>
    <label><small>${t('shReplace')}</small><select data-m="rep"><option value="">${t('shNew')}</option>
      ${list.map(x => `<option value="${esc(x.id)}">${t('shReplaceX', { n: esc(shName(x)) })}</option>`).join('')}</select></label>
    <label><small>${t('shNote')}</small><textarea data-m="note" rows="3" maxlength="300"></textarea></label>
    <p class="feedback bad" data-m="err"></p>
    <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('shCancel')}</button><button class="pbtn primary">${t('shSend')}</button></div></form>`, { cls: 'adult-modal' });
  $('[data-m="no"]', w).onclick = () => H.closeModal();
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    try {
      await shared.propose({ kind, source, name: $('[data-m="name"]', w).value.trim(), note: $('[data-m="note"]', w).value.trim(), replaces: $('[data-m="rep"]', w).value });
      H.closeModal(); H.toast(t('shSent')); done?.();
    } catch (er) { $('[data-m="err"]', w).textContent = H.errText(er); }
  };
}

// the teacher's proposals of one kind, newest first (empty: nothing drawn)
export function mineHtml(list, kind) {
  const mine = (list || []).filter(x => x.kind === kind).slice(0, 8);
  if (!mine.length) return '';
  const tint = { ask: 'orange', ok: 'green', done: 'green', no: 'grey' };
  return `<section class="pgroup"><h2>${t('shMine')}</h2><div class="plist">${mine.map(x => `<div class="prow"><span class="prow-ico tint-${tint[x.status]}">${icon('kids', 18)}</span>
    <span class="prow-t"><b>${esc(x.name)}</b><small>${t(`shSt_${x.status}`)} · ${shSize(x)}</small></span></div>`).join('')}</div></section>`;
}

// ── admin: #/quan-tri/khung ──
export async function renderSharedAdmin(H) {
  const draw = d => {
    const kindT = k => t(k === 'frame' ? 'shKFrame' : 'shKCourse');
    const sum = x => `${kindT(x.kind)} · ${shSize(x)}${shWho(x) ? ` · ${shWho(x)}` : ''}`;
    // what a proposal holds: the groups / columns of a frame, the topics of a course
    const detail = x => {
      if (!x.data) return '';
      if (x.kind === 'frame') {
        const lines = []; const go = (a, dd) => (a || []).forEach(n => { lines.push(`${'— '.repeat(dd)}${esc(n.name)} (${n.w}%${n.kind === 'col' ? `, /${n.max}` : ''})`); if (n.kind === 'group') go(n.items, dd + 1); });
        go(x.data.items, 0); return `<details><summary>${t('shDetail')}</summary><small class="sh-detail">${lines.join('<br>')}</small></details>`;
      }
      return `<details><summary>${t('shDetail')}</summary><small class="sh-detail">${(x.data.topics || []).map(tp => `${esc(tp.icon)} ${esc(tp.name)} (${(tp.lessons || []).length})`).join('<br>')}</small></details>`;
    };
    const target = x => (x.replaces ? ` · ${t('shReplaceX', { n: esc(shName(d.shared.find(s => s.kind === x.kind && s.id === x.replaces) || { name: x.replaces })) })}` : ` · ${t('shNew')}`);
    H.app.innerHTML = `<div class="ppage admin-page">
      <header class="pbar"><a class="pbtn sq" href="#/quan-tri/noi-dung" aria-label="${t('back')}">${icon('back')}</a><div class="pbar-t"><h1>${t('shAdmin')}</h1><small>${t('shAdminSub')}</small></div></header>
      <section class="pgroup"><h2 class="split">${t('shAsks')}<span>${d.asks.length}</span></h2><div class="plist">
        ${d.asks.length ? d.asks.map(x => `<div class="prow sh-row"><span class="prow-t"><b>${esc(x.name)}</b>
          <small>${sum(x)}${target(x)}${x.note ? `<br>“${esc(x.note)}”` : ''}</small>${detail(x)}</span>
          <button class="pbtn primary" data-sh="ok" data-k="${x.kind}" data-id="${esc(x.id)}">${t('shOk')}</button>
          <button class="pbtn" data-sh="no" data-k="${x.kind}" data-id="${esc(x.id)}">${t('shNo')}</button></div>`).join('') : `<p class="pempty">${t('shAsksNone')}</p>`}</div></section>
      ${['frame', 'course'].map(k => `<section class="pgroup"><h2>${t('shShared')} · ${kindT(k)}</h2><div class="plist">
        ${d.shared.filter(x => x.kind === k).map(x => `<div class="prow sh-row ${x.status === 'off' ? 'sh-off' : ''}"><span class="prow-t"><b>${esc(shName(x))}${x.status === 'off' ? ` · ${t('shHidden')}` : ''}</b>
          <small>${sum(x)}${x.note ? ` · ${esc(x.note)}` : ''}</small></span>
          <button class="pbtn" data-sh="rename" data-k="${k}" data-id="${esc(x.id)}" data-name="${esc(shName(x))}" data-note="${esc(x.note)}">${t('shRename')}</button>
          <button class="pbtn" data-sh="${x.status === 'off' ? 'on' : 'off'}" data-k="${k}" data-id="${esc(x.id)}">${t(x.status === 'off' ? 'shOn' : 'shOff')}</button>
          ${x.builtin ? '' : `<button class="pbtn" data-sh="delete" data-k="${k}" data-id="${esc(x.id)}" data-name="${esc(x.name)}">${t('shDel')}</button>`}</div>`).join('')}</div></section>`).join('')}
      <section class="pgroup"><h2>${t('shTheirs')}</h2><p class="pnote-s">${t('shTheirsSub')}</p><div class="plist">
        ${d.teachers.map(x => `<div class="prow sh-row"><span class="prow-t"><b>${esc(x.name)}</b><small>${kindT(x.kind)} · ${shSize(x)} · ${esc(x.who)}</small></span>
          <button class="pbtn" data-sh="promote" data-k="${x.kind}" data-id="${esc(x.id)}" data-name="${esc(x.name)}">${t('shPromote')}</button></div>`).join('') || `<p class="pempty">—</p>`}</div></section></div>`;
    $$('[data-sh]').forEach(b => b.onclick = async () => {
      const { sh: action, k, id } = b.dataset, extra = {};
      if (action === 'delete' && !confirm(t('shDelAsk', { n: b.dataset.name }))) return;
      if (action === 'rename' || action === 'promote') {
        const name = prompt(t('shName'), b.dataset.name || ''); if (name == null) return;
        extra.name = name.trim();
        if (action === 'rename') { const note = prompt(t('shNote'), b.dataset.note || ''); if (note == null) return; extra.note = note.trim(); }
      }
      b.disabled = true;
      try { await shared.act(k, id, action, extra); if (action === 'promote') H.toast(t('shPromoted')); load(); }
      catch (e) { b.disabled = false; e.code === 'parent' ? H.route() : H.toast(H.errText(e)); }
    });
  };
  const load = async () => {
    try { const d = await shared.admin(); if (location.hash === '#/quan-tri/khung') draw(d); }
    catch (e) { e.code === 'parent' ? H.route() : H.toast(H.errText(e)); }
  };
  H.app.innerHTML = `<div class="ppage admin-page"><p class="pempty">…</p></div>`;
  load();
}
