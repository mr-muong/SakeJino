// Shared templates (khung chung) on the page: a teacher proposes her own frame / course, sees what came of it;
// the admin approves, rejects, hides, renames or makes a teacher's one shared (#/quan-tri/duyet, #/quan-tri/thu-vien). Server: server/shared.mjs.
import { shared } from './account.js';
import { t, tr, addText } from './i18n.js';
import { icon } from './parents.js';
import { ask, askText } from './dialog.js';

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
  // the admin's template library filters
  shSrcBuiltin: ['Có sẵn', 'Built in'], shSrcShared: ['Của cô, đã duyệt', 'Approved'], shSrcOwn: ['Khung riêng của cô', 'Teachers\' own'], shSrcOff: ['Đang ẩn', 'Hidden'],
  shAll: ['Tất cả', 'All'], shSearch: ['Tìm', 'Search'], shSearchPh: ['Tên, ghi chú, giáo viên', 'Name, note, teacher'],
  shFSrc: ['Nguồn', 'Source'], shFGrade: ['Khối', 'Grade'], shFWho: ['Giáo viên', 'Teacher'], shFGroup: ['Gom theo', 'Group by'], shGNone: ['Không gom', 'No groups'],
  shFSort: ['Xếp theo', 'Sort by'], shSortName: ['Tên', 'Name'], shSortNew: ['Mới sửa', 'Recently changed'], shSortSize: ['Nhiều nội dung nhất', 'Largest'],
  shUni: ['Sinh viên', 'University'], shPre: ['Mầm non', 'Preschool'], shGradeN: ['Lớp {g}', 'Grade {g}'], shNoGrade: ['Chưa ghi khối', 'No grade'], shNoWho: ['Có sẵn (không có tác giả)', 'Built in (no author)'],
  shShown: ['Đang hiện {n} / {m}.', 'Showing {n} of {m}.'], shClear: ['Bỏ lọc', 'Clear filters'], shNoMatch: ['Không có khung nào khớp bộ lọc.', 'No template matches.'],
  shRename: ['Đổi tên', 'Rename'],
  shDel: ['Xoá', 'Delete'],
  shDelAsk: ['Xoá khung chung "{n}"? Các sổ và môn đã tạo từ khung này không đổi.', 'Delete the shared template "{n}"? Books and courses made from it stay.'],
  shTheirs: ['Khung của các cô', 'Teachers\' own'],
  shTheirsSub: ['Đặt một khung của cô làm khung chung ngay (ghi tên cô)', 'Make one shared at once (with the teacher\'s name)'],
  shPromote: ['Đặt làm khung chung', 'Make shared'],
  shPromoted: ['Đã thêm vào khung chung.', 'Added to the shared templates.'],
  shDetail: ['Xem', 'View'],
  shCols: ['{n} cột điểm', '{n} columns'],
  shView: ['Xem', 'View'],
  shReview: ['Xem để duyệt', 'Review'],
  shReply: ['Trả lời của quản trị', 'The admin\'s answer'],
  shWhyNo: ['Lý do không nhận (cô sẽ thấy)', 'Why it is not taken (the teacher sees it)'],
  shOkNote: ['Ghi chú cho cô (không bắt buộc)', 'A note for the teacher (optional)'],
  shNeedWhy: ['Hãy ghi lý do để cô biết cần sửa gì.', 'Write why, so the teacher knows what to change.'],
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
    <span class="prow-t"><b>${esc(x.name)}</b><small>${t(`shSt_${x.status}`)} · ${shSize(x)}${x.reply ? `<br>${t('shReply')}: “${esc(x.reply)}”` : ''}</small></span></div>`).join('')}</div></section>`;
}

// ── admin (THIET-KE-QUAN-TRI.md): proposals on #/quan-tri/duyet, shared lists on #/quan-tri/thu-vien/khung-mon | khung-so ──
const kindT = k => t(k === 'frame' ? 'shKFrame' : 'shKCourse');
const shSum = x => `${kindT(x.kind)} · ${shSize(x)}${shWho(x) ? ` · ${shWho(x)}` : ''}`;
// the admin's page of one template (js/admin-tpl.js); own: a teacher's own frame / course (not a shared one)
// mark: 'own' a teacher's own frame / course (not a shared one), 'ask' a proposal (the menu shows 'To approve')
export const tplHash = (kind, id, mark = '') => `#/quan-tri/mau/${kind}~${encodeURIComponent(id)}${mark === true ? '~own' : mark ? `~${mark}` : ''}`;
// A short text from the admin (why a proposal or a test is not taken, or a note with an approval). Resolves the text, or
// null when cancelled. need: the text cannot be empty.
export function noteModal(H, { title, label, ok, need = false }) {
  return new Promise(done => {
    const w = H.modal(`<form class="pgate sh-form"><div class="pg-head"><span class="pg-ico">${icon('pen', 22)}</span><div><h2>${title}</h2></div></div>
      <label><small>${label}</small><textarea data-m="note" rows="3" maxlength="300"></textarea></label>
      <p class="feedback bad" data-m="err"></p>
      <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('shCancel')}</button><button class="pbtn primary">${ok}</button></div></form>`, { cls: 'adult-modal' });
    const box = $('[data-m="note"]', w); setTimeout(() => box.focus(), 50);
    $('[data-m="no"]', w).onclick = () => { H.closeModal(); done(null); };
    $('form', w).onsubmit = e => {
      e.preventDefault();
      const v = box.value.trim();
      if (need && !v) { $('[data-m="err"]', w).textContent = t('shNeedWhy'); return; }
      H.closeModal(); done(v);
    };
  });
}
// d: GET /api/shared/admin; what: 'asks' (proposals waiting) or a kind ('frame' | 'course': the shared list and the teachers' own)
export function sharedAdminHtml(d, what) {
  if (what === 'asks') {
    const target = x => (x.replaces ? ` · ${t('shReplaceX', { n: esc(shName(d.shared.find(s => s.kind === x.kind && s.id === x.replaces) || { name: x.replaces })) })}` : ` · ${t('shNew')}`);
    return `<section class="pgroup"><h2 class="split">${t('shAsks')}<span>${d.asks.length}</span></h2><div class="plist">
      ${d.asks.length ? d.asks.map(x => `<a class="prow tpl-row" href="${tplHash(x.kind, x.id, 'ask')}"><span class="prow-t"><b>${esc(x.name)}</b>
        <small>${shSum(x)}${target(x)}${x.note ? `<br>“${esc(x.note)}”` : ''}</small></span>
        <span class="pbtn primary">${t('shReview')}</span></a>`).join('') : `<p class="pempty">${t('shAsksNone')}</p>`}</div></section>`;
  }
  return tplLibHtml(d, what, { group: 'src' });
}

// ── the admin's template library: every shared and every teacher's own frame / course, with filters and groups ──
// src: builtin (ships with the app) · shared (a teacher's, approved) · off (hidden) · own (a teacher's own, not shared)
const tplSrc = x => (x.src ? x.src : x.status === 'off' ? 'off' : x.builtin ? 'builtin' : 'shared');
export function tplItems(d, kind) {
  return [...d.shared.filter(x => x.kind === kind).map(x => ({ ...x, src: tplSrc(x), who: x.author || '' })),
    ...d.teachers.filter(x => x.kind === kind).map(x => ({ ...x, src: 'own' }))];
}
const SRC = [['builtin', 'shSrcBuiltin'], ['shared', 'shSrcShared'], ['own', 'shSrcOwn'], ['off', 'shSrcOff']];
const gradeT = g => (g === 13 ? t('shUni') : g === 0 ? t('shPre') : t('shGradeN', { g }));
// f: { q, src, grade, who, group, sort }
export function tplFilterHtml(d, kind, f) {
  const all = tplItems(d, kind);
  const uniq = a => [...new Set(a.filter(v => v !== '' && v != null))].sort((x, y) => (x > y ? 1 : x < y ? -1 : 0));
  const sel = (k, label, vals, any = t('shAll')) => `<label><small>${label}</small><select data-tf="${k}">${any === null ? '' : `<option value="">${any}</option>`}${vals.map(([v, l]) =>
    `<option value="${esc(v)}" ${String(f[k] ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const n = s => all.filter(x => x.src === s).length;
  return `<div class="a-filters a-accf">
    <label class="a-fq"><small>${t('shSearch')}</small><input type="search" data-tf="q" value="${esc(f.q || '')}" placeholder="${t('shSearchPh')}"></label>
    ${sel('src', t('shFSrc'), SRC.map(([v, k]) => [v, `${t(k)} (${n(v)})`]))}
    ${kind === 'course' ? sel('grade', t('shFGrade'), uniq(all.map(x => x.grade)).map(g => [g, gradeT(g)])) : ''}
    ${sel('who', t('shFWho'), uniq(all.map(x => x.who)).map(w => [w, w]))}
    ${sel('group', t('shFGroup'), [['src', t('shFSrc')], ...(kind === 'course' ? [['grade', t('shFGrade')]] : []), ['who', t('shFWho')], ['', t('shGNone')]], null)}
    ${sel('sort', t('shFSort'), [['name', t('shSortName')], ['updated', t('shSortNew')], ['size', t('shSortSize')]], null)}</div>`;
}
export function tplLibHtml(d, kind, f) {
  const all = tplItems(d, kind), q = (f.q || '').trim().toLowerCase();
  const list = all.filter(x => (!f.src || x.src === f.src) && (!f.grade || String(x.grade) === String(f.grade)) && (!f.who || x.who === f.who)
    && (!q || `${shName(x)} ${x.note || ''} ${x.who || ''}`.toLowerCase().includes(q)));
  const big = x => (kind === 'frame' ? x.cols || 0 : x.lessons || 0);
  list.sort({ name: (a, b) => shName(a).localeCompare(shName(b), 'vi'), updated: (a, b) => (b.updated || 0) - (a.updated || 0), size: (a, b) => big(b) - big(a) }[f.sort || 'name']);
  const row = x => {
    const own = x.src === 'own', href = tplHash(kind, x.id, own);
    const tags = [x.src === 'off' ? t('shHidden') : '', own ? '' : shWho(x)].filter(Boolean).join(' · ');
    const acts = own
      ? `<button class="pbtn" data-sh="promote" data-k="${kind}" data-id="${esc(x.id)}" data-name="${esc(x.name)}">${t('shPromote')}</button>`
      : `<button class="pbtn" data-sh="rename" data-k="${kind}" data-id="${esc(x.id)}" data-name="${esc(shName(x))}" data-note="${esc(x.note)}">${t('shRename')}</button>
        <button class="pbtn" data-sh="${x.src === 'off' ? 'on' : 'off'}" data-k="${kind}" data-id="${esc(x.id)}">${t(x.src === 'off' ? 'shOn' : 'shOff')}</button>
        ${x.builtin ? '' : `<button class="pbtn" data-sh="delete" data-k="${kind}" data-id="${esc(x.id)}" data-name="${esc(x.name)}">${t('shDel')}</button>`}`;
    return `<div class="prow tpl-row ${x.src === 'off' ? 'sh-off' : ''}"><span class="prow-t"><b><a href="${href}">${x.icon && kind === 'course' ? `${esc(x.icon)} ` : ''}${esc(shName(x))}</a></b>
      <small>${shSize(x)}${kind === 'course' && x.grade != null ? ` · ${gradeT(x.grade)}` : ''}${own ? ` · ${esc(x.who)}` : tags ? ` · ${tags}` : ''}${x.note ? ` · ${esc(x.note)}` : ''}</small></span>
      <a class="pbtn" href="${href}">${t('shView')}</a>${acts}</div>`;
  };
  const shown = list.length < all.length ? `<p class="pnote-s">${t('shShown', { n: list.length, m: all.length })} <button class="pbtn a-mini" data-tf-clear>${t('shClear')}</button></p>` : '';
  if (!list.length) return `${shown}<div class="plist"><p class="pempty">${all.length ? t('shNoMatch') : '—'}</p></div>`;
  if (!f.group) return `${shown}<section class="pgroup"><div class="plist">${list.map(row).join('')}</div></section>`;
  const keyOf = x => (f.group === 'src' ? x.src : f.group === 'grade' ? (x.grade ?? '') : (x.who || ''));
  const label = k => (f.group === 'src' ? t(SRC.find(([v]) => v === k)[1]) : f.group === 'grade' ? (k === '' ? t('shNoGrade') : gradeT(k)) : (k || t('shNoWho')));
  const groups = new Map();
  for (const x of list) { const k = keyOf(x); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  const order = f.group === 'src' ? SRC.map(([v]) => v).filter(v => groups.has(v)) : [...groups.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a > b ? 1 : a < b ? -1 : 0));
  return shown + order.map(k => `<section class="pgroup"><h2 class="split">${esc(label(k))}<span>${groups.get(k).length}</span></h2>
    ${f.group === 'src' && k === 'own' ? `<p class="pnote-s">${t('shTheirsSub')}</p>` : ''}<div class="plist">${groups.get(k).map(row).join('')}</div></section>`).join('');
}
// H: { toast, errText, route }; reload: fetch and draw again after a change
export function bindSharedAdmin(H, reload) {
  $$('[data-sh]').forEach(b => b.onclick = async () => {
    const { sh: action, k, id } = b.dataset, extra = {};
    if (action === 'delete' && !(await ask(t('shDelAsk', { n: b.dataset.name })))) return;
    if (action === 'rename' || action === 'promote') {
      const name = (await askText(t('shName'), b.dataset.name || '')); if (name == null) return;
      extra.name = name.trim();
      if (action === 'rename') { const note = (await askText(t('shNote'), b.dataset.note || '')); if (note == null) return; extra.note = note.trim(); }
    }
    b.disabled = true;
    try { await shared.act(k, id, action, extra); if (action === 'promote') H.toast(t('shPromoted')); reload(); }
    catch (e) { b.disabled = false; e.code === 'parent' ? H.route() : H.toast(H.errText(e)); }
  });
}
