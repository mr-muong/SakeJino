// The admin's page of one template (THIET-KE-QUAN-TRI.md): #/quan-tri/mau/<kind>~<id>[~own]
// The whole content (a course: every topic, lesson and activity with its questions and answers; a grade-book frame: its
// groups and columns with their weights), checks to look at before deciding, and what the admin can do with it:
// approve / reject a proposal (with a note the teacher sees), rename, hide, show, delete a shared one, or make a teacher's
// own one shared. A lesson can be played as a kid would (#/quan-tri/choi/<kind>~<id>~<own|x>~<lesson>).
import { shared } from './account.js';
import { t, tr, addText } from './i18n.js';
import { icon } from './parents.js';
import { gradeName } from './school/index.js';
import { topicsHtml, courseSize } from './course-view.js';
import { actReady } from './course-edit.js';
import { playCourseLesson } from './school/course.js';
import { shName, shWho, tplHash, noteModal } from './shared-tpl.js';
import { ask, askText } from './dialog.js';

addText({
  tvBackAsks: ['Chờ duyệt', 'To approve'],
  tvSt_ask: ['Đang chờ duyệt', 'Waiting for you'],
  tvSt_ok: ['Đang dùng chung', 'Shared'],
  tvSt_off: ['Đang ẩn', 'Hidden'],
  tvSt_no: ['Đã từ chối', 'Rejected'],
  tvSt_done: ['Đã gộp vào khung khác', 'Merged into another template'],
  tvSt_own: ['Khung riêng của giáo viên', 'A teacher\'s own'],
  tvBuiltin: ['Khung có sẵn của máy chủ', 'Built into the server'],
  tvFrom: ['Người đề xuất', 'Proposed by'],
  tvOwner: ['Giáo viên', 'Teacher'],
  tvNote: ['Ghi chú của cô', 'The teacher\'s note'],
  tvReplaces: ['Nếu duyệt, nội dung này thay cho', 'If approved, this replaces'],
  tvNew: ['Nếu duyệt: thành một khung chung mới', 'If approved: a new shared template'],
  tvUpdated: ['Cập nhật', 'Updated'],
  tvReply: ['Trả lời của quản trị', 'The admin\'s answer'],
  tvChecks: ['Kiểm tra trước khi duyệt', 'Checks before deciding'],
  tvAllGood: ['Không thấy vấn đề nào.', 'Nothing to worry about.'],
  tvEmptyTopic: ['Chủ đề "{n}" chưa có bài nào', 'Topic "{n}" has no lessons'],
  tvEmptyLesson: ['{n} bài chưa có hoạt động (học sinh không chơi được)', '{n} lessons have no activity (not playable)'],
  tvBadAct: ['{n} hoạt động chưa đủ nội dung', '{n} activities are not complete'],
  tvNoTopics: ['Chưa có chủ đề nào', 'No topics'],
  tvWeights: ['Trọng số của "{n}" cộng lại {w}%, không phải 100%', 'Weights in "{n}" add up to {w}%, not 100%'],
  tvTopWeights: ['Trọng số các mục chính cộng lại {w}%, không phải 100%', 'Top-level weights add up to {w}%, not 100%'],
  tvEmptyGroup: ['Nhóm "{n}" chưa có cột nào', 'Group "{n}" has no columns'],
  tvBadMax: ['Cột "{n}" có điểm tối đa không hợp lệ', 'Column "{n}" has a bad top mark'],
  tvColLesson: ['Bài', 'Lesson'], tvColWhat: ['Nội dung', 'Content'],
  tvShow: ['xem', 'show'],
  tvColName: ['Tên', 'Name'], tvColKind: ['Loại', 'Kind'], tvColW: ['Trọng số', 'Weight'], tvColMax: ['Điểm tối đa', 'Top mark'],
  tvGroup: ['Nhóm', 'Group'], tvCol: ['Cột điểm', 'Column'],
  tvScale: ['Thang điểm {s}, làm tròn {d} chữ số thập phân', 'Out of {s}, {d} decimals'],
  tvApprove: ['Duyệt thành khung chung', 'Approve as shared'],
  tvReject: ['Không nhận', 'Reject'],
  tvApproved: ['Đã duyệt.', 'Approved.'],
  tvRejected: ['Đã trả lời cô.', 'The teacher has your answer.'],
  tvCompare: ['Xem khung đang dùng', 'View the current one'],
  tvGone: ['Không tìm thấy khung này (có thể đã bị xóa).', 'This template is not there (maybe deleted).'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const when = ms => (ms ? new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const kindT = k => t(k === 'frame' ? 'shKFrame' : 'shKCourse');
// '<kind>~<id>[~own]' from the address
export function tplArg(arg) {
  const [kind, id, mark] = String(arg || '').split('~');
  return { kind: kind === 'frame' ? 'frame' : 'course', id: decodeURIComponent(id || ''), own: mark === 'own' };
}

// H: helpers with app = the admin's main column; H0: app.js helpers (schoolH, to play a lesson)
export async function renderTplView(H, arg) {
  const { kind, id, own } = tplArg(arg);
  const here = location.hash;
  H.app.innerHTML = `<div class="ppage admin-page tv-page"><p class="pempty">…</p></div>`;
  let x;
  try { x = await shared.one(kind, id, own); }
  catch (e) {
    if (location.hash !== here) return;
    H.app.innerHTML = `<div class="ppage admin-page">${bar(kind, null)}<div class="plist"><p class="pempty">${e.code === 'not_found' ? t('tvGone') : H.errText(e)}</p></div></div>`;
    return;
  }
  if (location.hash !== here) return;
  const checks = kind === 'course' ? courseChecks(x.data || {}) : frameChecks(x.data || {});
  const status = x.builtin && x.status === 'ok' ? t('tvBuiltin') : t(`tvSt_${x.status}`);
  const info = [
    x.status === 'own' ? [t('tvOwner'), esc(x.who)] : x.author ? [t('tvFrom'), esc(x.author)] : null,
    x.note ? [t('tvNote'), `“${esc(x.note)}”`] : null,
    x.status === 'ask' ? [x.replaces ? t('tvReplaces') : t('tvNew'), x.replaces ? `<a href="${tplHash(kind, x.replaces)}">${esc(x.replacesName)}</a> · <a href="${tplHash(kind, x.replaces)}">${t('tvCompare')}</a>` : ''] : null,
    x.reply ? [t('tvReply'), `“${esc(x.reply)}”`] : null,
    x.updated ? [t('tvUpdated'), when(x.updated)] : null,
  ].filter(Boolean).map(([k, v]) => `<div class="pset"><b class="grow">${k}</b><span>${v}</span></div>`).join('');
  H.app.innerHTML = `<div class="ppage admin-page tv-page">${bar(kind, x)}
    <section class="pgroup"><div class="plist">
      <div class="pset"><b class="grow">${kindT(kind)}</b><span class="tv-st tv-${x.status}">${status}</span></div>${info}</div>
      <div class="a-btns tv-acts">${actions(kind, x, own)}</div></section>
    ${x.status === 'ask' || x.status === 'own' || checks.length ? `<section class="pgroup"><h2 class="split">${t('tvChecks')}<span>${checks.length}</span></h2><div class="plist">
      ${checks.length ? checks.map(c => `<div class="prow"><span class="prow-ico tint-orange">${icon('warn', 18)}</span><span class="prow-t"><b>${c}</b></span></div>`).join('')
        : `<div class="prow"><span class="prow-ico tint-green">${icon('shield', 18)}</span><span class="prow-t"><b>${t('tvAllGood')}</b></span></div>`}</div></section>` : ''}
    ${kind === 'course' ? courseHtml(x, kind, id, own) : frameHtml(x.data || {})}</div>`;
  bind(H, kind, id, x, own);
}

function bar(kind, x) {
  const back = x?.status === 'ask' ? '#/quan-tri/duyet' : `#/quan-tri/thu-vien/${kind === 'frame' ? 'khung-so' : 'khung-mon'}`;
  return `<header class="pbar"><a class="pbtn sq" href="${back}" aria-label="${t('back')}">${icon('back')}</a>
    <div class="pbar-t"><h1>${x ? `${kind === 'course' ? `${esc(x.data?.icon || x.icon || '📘')} ` : ''}${esc(shName(x))}` : kindT(kind)}</h1>
    <small>${kindT(kind)}${x && shWho(x) ? ` · ${shWho(x)}` : ''}</small></div></header>`;
}
function actions(kind, x, own) {
  const b = (a, label, primary = false) => `<button class="pbtn ${primary ? 'primary' : ''}" data-tv="${a}">${label}</button>`;
  if (own) return b('promote', t('shPromote'), true);
  if (x.status === 'ask') return b('ok', t('tvApprove'), true) + b('no', t('tvReject'));
  if (x.status === 'off') return b('on', t('shOn'), true);
  if (x.status === 'ok') return b('rename', t('shRename')) + b('off', t('shOff')) + (x.builtin ? '' : b('delete', t('shDel')));
  return '';
}

// ── a course: checks and the whole content ──
function courseChecks(d) {
  const out = [], topics = d.topics || [];
  if (!topics.length) out.push(t('tvNoTopics'));
  let empty = 0, bad = 0;
  for (const tp of topics) {
    if (!(tp.lessons || []).length) out.push(t('tvEmptyTopic', { n: esc(tp.name) }));
    for (const l of tp.lessons || []) {
      if (!(l.acts || []).length) empty++;
      for (const a of l.acts || []) { let ok = true; try { ok = actReady(a); } catch { ok = false; } if (!ok) bad++; }
    }
  }
  if (empty) out.push(t('tvEmptyLesson', { n: empty }));
  if (bad) out.push(t('tvBadAct', { n: bad }));
  return out;
}
function courseHtml(x, kind, id, own) {
  const d = x.data || {}, topics = d.topics || [];
  const play = l => `#/quan-tri/choi/${kind}~${encodeURIComponent(id)}~${own ? 'own' : x.status === 'ask' ? 'ask' : 'x'}~${l.id}`;
  return `<p class="pnote-s">${d.grade != null ? `${esc(tr(gradeName(+d.grade)))} · ` : ''}${t('tvSize', courseSize(topics))}</p>
    ${topicsHtml(topics, { play })}`;
}

// ── a grade-book frame: checks and its tree of groups and columns ──
function frameChecks(d) {
  const out = [];
  const sum = a => Math.round((a || []).reduce((n, x) => n + (+x.w || 0), 0) * 100) / 100;
  if ((d.items || []).length && sum(d.items) !== 100) out.push(t('tvTopWeights', { w: sum(d.items) }));
  const walk = a => (a || []).forEach(n => {
    if (n.kind === 'group') {
      if (!(n.items || []).length) out.push(t('tvEmptyGroup', { n: esc(n.name) }));
      else if (sum(n.items) !== 100) out.push(t('tvWeights', { n: esc(n.name), w: sum(n.items) }));
      walk(n.items);
    } else if (!(+n.max > 0)) out.push(t('tvBadMax', { n: esc(n.name) }));
  });
  walk(d.items);
  return out;
}
function frameHtml(d) {
  const rows = [];
  const walk = (a, depth) => (a || []).forEach(n => {
    rows.push(`<tr class="${n.kind === 'group' ? 'tv-grp' : ''}"><td style="padding-left:${14 + depth * 22}px">${n.kind === 'group' ? '▸ ' : ''}${esc(n.name)}</td>
      <td>${t(n.kind === 'group' ? 'tvGroup' : 'tvCol')}</td><td>${+n.w || 0}%</td><td>${n.kind === 'col' ? esc(n.max) : ''}</td></tr>`);
    if (n.kind === 'group') walk(n.items, depth + 1);
  });
  walk(d.items, 0);
  return `<p class="pnote-s">${t('tvScale', { s: d.scale || 10, d: d.decimals ?? 1 })}</p>
    <section class="pgroup"><div class="plist ce-tablewrap"><table class="co-table ce-table tv-table"><thead><tr><th>${t('tvColName')}</th><th>${t('tvColKind')}</th><th>${t('tvColW')}</th><th>${t('tvColMax')}</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div></section>`;
}

function bind(H, kind, id, x, own) {
  $$('[data-tv]').forEach(b => b.onclick = async () => {
    const action = b.dataset.tv, extra = {};
    if (action === 'ok') { const r = await noteModal(H, { title: t('tvApprove'), label: t('shOkNote'), ok: t('shOk') }); if (r === null) return; extra.reply = r; }
    if (action === 'no') { const r = await noteModal(H, { title: t('tvReject'), label: t('shWhyNo'), ok: t('tvReject'), need: true }); if (r === null) return; extra.reply = r; }
    if (action === 'delete' && !(await ask(t('shDelAsk', { n: shName(x) })))) return;
    if (action === 'rename' || action === 'promote') {
      const name = (await askText(t('shName'), shName(x))); if (name == null) return;
      extra.name = name.trim();
      if (action === 'rename') { const note = (await askText(t('shNote'), x.note || '')); if (note == null) return; extra.note = note.trim(); }
    }
    b.disabled = true;
    try {
      await shared.act(kind, id, action, extra);
      if (action === 'ok' || action === 'no') { H.toast(t(action === 'ok' ? 'tvApproved' : 'tvRejected')); H.go('#/quan-tri/duyet'); return; }
      if (action === 'promote') { H.toast(t('shPromoted')); H.go(`#/quan-tri/thu-vien/${kind === 'frame' ? 'khung-so' : 'khung-mon'}`); return; }
      if (action === 'delete') { H.go(`#/quan-tri/thu-vien/${kind === 'frame' ? 'khung-so' : 'khung-mon'}`); return; }
      H.route();
    } catch (e) { b.disabled = false; H.toast(H.errText(e)); }
  });
}

// ── play one lesson of a course template as a kid would (nothing is saved) ──
export async function playTplLesson(H0, arg) {
  const [kind, rawId, src, lid] = String(arg || '').split('~'), id = decodeURIComponent(rawId || ''), own = src === 'own';
  const back = tplHash(kind, id, src === 'x' ? '' : src);
  try {
    const x = await shared.one('course', id, own);
    playCourseLesson(H0.schoolH(), { ...x.data, id: 'mau', cls: 'admin' }, lid, { back, preview: true });
  } catch (e) { H0.toast(H0.errText(e)); location.replace(back); }
}
