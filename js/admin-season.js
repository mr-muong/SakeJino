// Admin · 🏆 Competition seasons (#/quan-tri/mua, #/quan-tri/mua/<id>), THIET-KE-SUU-TAP.md section 7.
// Make a season (name, dates, grades, 3 prizes with a picture, how to collect a prize), follow the boards of each grade,
// look at the top children's tests (leave one out when a marking looks wrong), and publish the winners once it has ended.
import { seasonApi, startView } from './account.js';
import { t, addText } from './i18n.js';
import { head as pageHead } from './parents.js';
import { shrink } from './school/photos.js';
import { ask } from './dialog.js';

addText({
  aNavSeason: ['Mùa thi đua', 'Seasons'],
  asSub: ['Bảng thi đua công khai, trao giải 3 bé mỗi lớp', 'Public boards, prizes for the top 3 of each grade'],
  asNew: ['Tạo mùa mới', 'New season'],
  asNone: ['Chưa có mùa thi đua nào.', 'No season yet.'],
  asName: ['Tên mùa', 'Name'], asStart: ['Bắt đầu', 'Starts'], asEnd: ['Kết thúc', 'Ends'],
  asGrades: ['Lớp tham gia', 'Grades'], asGradesSub: ['Mỗi lớp một bảng, mỗi bảng 3 giải', 'One board per grade, 3 prizes each'],
  asPrize: ['Giải {n}', 'Prize {n}'], asPrizePh: ['Ví dụ: Bộ lego', 'E.g. A lego set'],
  asPrizePic: ['📷 Ảnh giải', '📷 Picture'],
  asNote: ['Cách nhận giải (gửi cho gia đình bé đoạt giải)', 'How to collect (sent to the winners\' families)'],
  asNotePh: ['Ví dụ: Ba mẹ nhắn Zalo cho admin để hẹn ngày nhận quà.', 'E.g. Message the admin to arrange the prize.'],
  asSave: ['Lưu mùa', 'Save'], asCancel: ['Hủy', 'Cancel'], asEdit: ['Sửa', 'Edit'], asDel: ['Xóa mùa', 'Delete'],
  asDelAsk: ['Xóa mùa "{name}"? Bảng điểm của mùa này mất theo.', 'Delete the season "{name}"?'],
  asSaved: ['Đã lưu mùa.', 'Season saved.'],
  st_soon: ['Sắp bắt đầu', 'Coming'], st_live: ['Đang diễn ra', 'Running'], st_ended: ['Đã kết thúc – chờ công bố', 'Ended – to publish'], st_done: ['Đã công bố', 'Published'],
  asKids: ['{n} bé có điểm', '{n} children with points'],
  asBoard: ['Bảng lớp {g}', 'Grade {g} board'], asNoBoard: ['Chưa bé nào có điểm.', 'No points yet.'],
  asColPts: ['Điểm', 'Points'], asColTests: ['Đề', 'Tests'], asColCards: ['Thẻ', 'Cards'],
  asTestPts: ['thi {a} · thẻ {b}', 'tests {a} · cards {b}'],
  asBad: ['{n} thẻ không hợp lệ (không tính)', '{n} cards not valid (not counted)'],
  asMarked: ['ba mẹ chấm', 'marked by parents'],
  asOut: ['Bỏ đề này', 'Leave out'], asIn: ['Tính lại', 'Count again'],
  asView: ['👁 Xem như bé', '👁 View as the child'],
  asPublish: ['🏆 Công bố kết quả', '🏆 Publish the results'],
  asPublishAsk: ['Công bố kết quả "{name}"? 3 bé đầu mỗi lớp nhận danh hiệu, gia đình các bé thấy lời chúc mừng và cách nhận giải. Không sửa lại được.',
    'Publish "{name}"? The top 3 of each grade get a trophy and their families see how to collect. This cannot be undone.'],
  asPublished: ['Đã công bố kết quả.', 'Results published.'],
  asWinners: ['Bé đoạt giải', 'Winners'], asPrizes: ['Giải thưởng', 'Prizes'],
  asCheck: ['Trước khi công bố: mở từng bé top, xem các đề do ba mẹ chấm; thấy chấm sai thì bấm "Bỏ đề này".',
    'Before publishing: open each top child and look at the tests marked by parents; leave out one that looks wrong.'],
  asErr_bad_dates: ['Ngày chưa đúng (kết thúc sau bắt đầu, tối đa 120 ngày).', 'Check the dates (end after start, 120 days at most).'],
  asErr_bad_name: ['Nhập tên mùa.', 'Type a name.'],
  asErr_not_ended: ['Mùa chưa kết thúc.', 'The season has not ended.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const dmy = ms => new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const iso = ms => new Date(ms).toLocaleDateString('sv');
const fromIso = (v, end) => { const [y, m, d] = v.split('-').map(Number); return end ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime() : new Date(y, m - 1, d).getTime(); };
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MEDAL = ['', '🥇', '🥈', '🥉'];
const err = (H, e) => { const k = `asErr_${e?.code}`; H.toast(t(k) !== k ? t(k) : H.errText(e)); };

let list = null, editing = null, open = new Set();
export function renderSeasons(H, arg) {
  const id = +arg || 0;
  H.app.innerHTML = `<div class="ppage admin-page as-page">${pageHead({ back: id ? '#/quan-tri/mua' : '', title: `🏆 ${t('aNavSeason')}`, sub: t('asSub') })}<p class="pempty">…</p></div>`;
  if (id) return detail(H, id);
  seasonApi.list().then(r => { list = r.seasons; drawList(H); }).catch(e => err(H, e));
}

function formHtml(s) {
  const t0 = Date.now(), d = new Date();
  const v = s || { name: `Mùa ${(list?.length || 0) + 1} – Tháng ${d.getMonth() + 1}`, start: t0, end: t0 + 30 * 86400000, grades: [2, 3], prizes: [], note: '' };
  return `<section class="pgroup as-form"><h2>${s ? t('asEdit') : t('asNew')}</h2><div class="plist pad">
    <label class="gf-l">${t('asName')}<input class="gf-in" name="name" maxlength="60" value="${esc(v.name)}"></label>
    <div class="as-dates"><label class="gf-l">${t('asStart')}<input class="gf-in" name="start" type="date" value="${iso(v.start)}"></label>
      <label class="gf-l">${t('asEnd')}<input class="gf-in" name="end" type="date" value="${iso(v.end)}"></label></div>
    <div class="gf-l">${t('asGrades')}<small class="muted">${t('asGradesSub')}</small><div class="as-grades">${GRADES.map(g => `<label class="as-g"><input type="checkbox" name="g" value="${g}" ${v.grades.includes(g) ? 'checked' : ''}>${g}</label>`).join('')}</div></div>
    ${[1, 2, 3].map(n => `<label class="gf-l">${MEDAL[n]} ${t('asPrize', { n })}<input class="gf-in" name="p${n}" maxlength="80" value="${esc(v.prizes?.[n - 1]?.name || '')}" placeholder="${t('asPrizePh')}"></label>`).join('')}
    <label class="gf-l">${t('asNote')}<textarea class="gf-in" name="note" rows="3" maxlength="400" placeholder="${t('asNotePh')}">${esc(v.note || '')}</textarea></label>
    <div class="row"><button class="pbtn" data-s="cancel">${t('asCancel')}</button><button class="pbtn primary" data-s="save">${t('asSave')}</button></div></div></section>`;
}
function readForm(root, id) {
  const f = n => $(`[name="${n}"]`, root).value.trim();
  return { ...(id ? { id } : {}), name: f('name'), start: fromIso(f('start')), end: fromIso(f('end'), true),
    grades: [...root.querySelectorAll('[name="g"]:checked')].map(x => +x.value), prizes: [1, 2, 3].map(n => ({ name: f(`p${n}`) })), note: f('note') };
}
const pill = st => `<span class="as-st ${st}">${t(`st_${st}`)}</span>`;

function drawList(H) {
  H.app.innerHTML = `<div class="ppage admin-page as-page">
    ${pageHead({ title: `🏆 ${t('aNavSeason')}`, sub: t('asSub'), right: editing ? '' : `<button class="pbtn primary" data-s="new">＋ ${t('asNew')}</button>` })}
    ${editing === 'new' ? formHtml(null) : ''}
    ${list.length ? `<section class="pgroup"><div class="plist">${list.map(s => `<a class="prow" href="#/quan-tri/mua/${s.id}">
      <span class="prow-t"><b>${esc(s.name)}</b><small>${dmy(s.start)} – ${dmy(s.end)} · ${s.grades.length ? s.grades.map(g => `lớp ${g}`).join(', ') : '—'} · ${t('asKids', { n: s.kids })}</small></span>
      ${pill(s.status)}</a>`).join('')}</div></section>` : `<p class="pempty">${t('asNone')}</p>`}</div>`;
  H.app.onclick = async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    if (b.dataset.s === 'new') { editing = 'new'; drawList(H); return; }
    if (b.dataset.s === 'cancel') { editing = null; drawList(H); return; }
    if (b.dataset.s === 'save') {
      try { list = (await seasonApi.save(readForm(H.app))).seasons; editing = null; H.toast(t('asSaved')); drawList(H); } catch (x) { err(H, x); }
    }
  };
}

async function detail(H, id) {
  let d;
  try { d = await seasonApi.board(id); } catch (e) { err(H, e); return; }
  const s = d.season, ex = d.excluded || {};
  const can = s.status !== 'done';
  const prizes = `<section class="pgroup"><h2>${t('asPrizes')}</h2><div class="plist pad as-prizes">${s.prizes.map(p => `<div class="as-prize">
      ${p.img ? `<img src="${p.img}" alt="">` : '<span class="as-noimg">🎁</span>'}<b>${MEDAL[p.place]} ${esc(p.name || t('asPrize', { n: p.place }))}</b>
      ${can ? `<label class="pbtn">${t('asPrizePic')}<input type="file" accept="image/*" data-img="${p.place}" hidden></label>` : ''}</div>`).join('')}</div></section>`;
  const grades = Object.keys(d.boards).sort((a, b) => a - b);
  const board = g => {
    const rows = d.boards[g], win = d.results?.[g] || [];
    return `<section class="pgroup"><h2 class="split">${t('asBoard', { g })}<span>${rows.length}</span></h2><div class="plist">
      ${rows.map(r => { const w = win.find(x => x.kid === r.kid), key = `${g}-${r.kid}`, out = ex[r.kid] || [];
        return `<details class="as-row" data-key="${key}" ${open.has(key) ? 'open' : ''}><summary><span class="as-rank">${w ? MEDAL[w.place] : r.rank}</span>
          <span class="prow-t"><b>${esc(r.name)}</b><small>${esc(r.user)} · ${t('asTestPts', { a: r.testPts, b: r.cardPts })}${r.bad ? ` · ⚠ ${t('asBad', { n: r.bad })}` : ''}</small></span>
          <span class="as-pts">${r.points}</span></summary>
          <div class="as-detail"><table><tr><th></th><th>${t('asColTests')}</th><th>/10</th><th></th></tr>
            ${r.tests.map(x => `<tr><td>${dmy(x.at)}</td><td>${esc(x.name)}${x.marked ? ` <span class="pill">✍ ${t('asMarked')}</span>` : ''}</td><td><b>${x.score}</b></td>
              <td>${can ? `<button class="pbtn" data-out="${r.kid}" data-exam="${esc(x.id)}">${t('asOut')}</button>` : ''}</td></tr>`).join('')}
            ${out.map(x => `<tr class="as-off"><td></td><td><s>${esc(x)}</s></td><td></td><td>${can ? `<button class="pbtn" data-in="${r.kid}" data-exam="${esc(x)}">${t('asIn')}</button>` : ''}</td></tr>`).join('')}</table>
            <p class="muted small">${t('asColCards')}: ${r.cards}${r.sets ? ` · ${r.sets} bộ đủ` : ''}</p>
            <button class="pbtn" data-view="${r.kid}">${t('asView')}</button></div></details>`; }).join('') || `<p class="pempty">${t('asNoBoard')}</p>`}</div></section>`;
  };
  H.app.innerHTML = `<div class="ppage admin-page as-page">
    ${pageHead({ back: '#/quan-tri/mua', title: `🏆 ${esc(s.name)}`, sub: `${dmy(s.start)} – ${dmy(s.end)} · ${s.grades.map(g => `lớp ${g}`).join(', ')}`, right: pill(s.status) })}
    ${editing === id ? formHtml(s) : can ? `<div class="as-acts"><button class="pbtn" data-s="edit">${t('asEdit')}</button><button class="pbtn danger" data-s="del">${t('asDel')}</button>
      ${s.status === 'ended' ? `<button class="pbtn primary" data-s="pub">${t('asPublish')}</button>` : ''}</div>` : ''}
    ${s.status === 'ended' ? `<p class="pnote-s">${t('asCheck')}</p>` : ''}
    ${s.note ? `<p class="pnote-s">📨 ${esc(s.note)}</p>` : ''}
    ${prizes}
    ${grades.map(board).join('') || `<p class="pempty">${t('asNoBoard')}</p>`}</div>`;
  const redraw = () => detail(H, id);
  H.app.querySelectorAll('details.as-row').forEach(el => el.addEventListener('toggle', () => { if (el.open) open.add(el.dataset.key); else open.delete(el.dataset.key); }));
  H.app.querySelectorAll('[data-img]').forEach(inp => inp.onchange = async () => {
    const f = inp.files?.[0]; if (!f) return;
    try { await seasonApi.image(id, +inp.dataset.img, await shrink(f, { color: true })); redraw(); } catch (e) { err(H, e); }
  });
  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.s === 'edit') { editing = id; redraw(); return; }
      if (b.dataset.s === 'cancel') { editing = null; redraw(); return; }
      if (b.dataset.s === 'save') { await seasonApi.save(readForm(H.app, id)); editing = null; H.toast(t('asSaved')); redraw(); return; }
      if (b.dataset.s === 'del') {
        if (!(await ask(t('asDelAsk', { name: s.name }), { danger: true }))) return;
        await seasonApi.remove(id); location.hash = '#/quan-tri/mua'; return;
      }
      if (b.dataset.s === 'pub') {
        if (!(await ask(t('asPublishAsk', { name: s.name })))) return;
        await seasonApi.publish(id); H.toast(t('asPublished')); redraw(); return;
      }
      if (b.dataset.out || b.dataset.in) { await seasonApi.exclude(id, +(b.dataset.out || b.dataset.in), b.dataset.exam, !!b.dataset.out); redraw(); return; }
      if (b.dataset.view) { await startView(+b.dataset.view); return; }
    } catch (x) { err(H, x); }
  };
}
