// Excel buttons of the course editor (THIET-KE-NHAP-XUAT-EXCEL.md): download a course or the sample form, and import
// a file: every row is checked; with errors the teacher sees them by row and can download her file with the wrong
// cells in red; without errors she sees the topics and lessons and what changes, then saves.
import { t, addText } from './i18n.js';
import { readXlsx, packXlsx, download } from './xlsx.js';
import { courseSheets, sampleSheets, readCourse, diffCourse, markedSheets, mergeTopics } from './course-xlsx.js';
import { topicToCourse } from './course-from-school.js';
import { GRADES } from './school/index.js';

addText({
  xlTitle: ['Soạn bằng Excel', 'Write in Excel'],
  xlNote: ['Tải môn về Excel, sửa (hoặc đưa cho AI điền theo sheet Hướng dẫn) rồi nhập lại. Trang kiểm tra từng dòng trước khi lưu.',
    'Download the subject as Excel, edit it (or let an AI fill it using the Help sheet) and import it again. Every row is checked before saving.'],
  xlNewNote: ['Hoặc soạn cả môn trong Excel: tải file mẫu, điền rồi tạo môn từ file.', 'Or write a whole subject in Excel: download the form, fill it in, then create the subject from it.'],
  xlDown: ['Tải về Excel', 'Download Excel'],
  xlSample: ['Tải file mẫu', 'Download the form'],
  xlImport: ['Nhập Excel', 'Import Excel'],
  xlNew: ['Tạo môn từ Excel', 'New subject from Excel'],
  xlReading: ['Đang đọc file…', 'Reading the file…'],
  xlNotXlsx: ['File này không phải Excel (.xlsx). Trong Excel chọn Lưu thành → Excel Workbook (.xlsx).', 'This is not an Excel file (.xlsx). In Excel use Save as → Excel Workbook (.xlsx).'],
  xlNoUnzip: ['Trình duyệt này chưa đọc được Excel. Hãy mở trang bằng Chrome hoặc Edge.', 'This browser cannot read Excel files. Please use Chrome or Edge.'],
  xlBadT: ['File còn {n} lỗi', '{n} problems in the file'],
  xlBadSub: ['Chưa lưu gì. Sửa các dòng dưới đây trong file rồi nhập lại.', 'Nothing saved. Fix these rows in the file and import it again.'],
  xlMore: ['… và {n} lỗi nữa (xem trong file đánh dấu lỗi)', '… and {n} more (see the marked file)'],
  xlRow: ['Dòng {r}', 'Row {r}'],
  xlMarked: ['Tải file đã đánh dấu lỗi', 'Download the file with the problems marked'],
  xlOther: ['Chọn file khác', 'Choose another file'],
  xlClose: ['Đóng', 'Close'],
  xlOkT: ['File hợp lệ', 'The file is good'],
  xlSum: ['{t} chủ đề · {l} bài · {a} hoạt động', '{t} topics · {l} lessons · {a} activities'],
  xlDiff: ['So với môn hiện tại: thêm {add} bài, sửa {change} bài, giữ nguyên {same} bài.', 'Against the subject now: {add} new, {change} changed, {same} unchanged lessons.'],
  xlDrop: ['Bỏ {n} bài (học sinh đã học sẽ không thấy bài này nữa): {list}', '{n} lessons removed (kids will no longer see them): {list}'],
  xlOtherSrc: ['File này được tải từ một môn khác. Lưu thì nội dung môn này được thay bằng nội dung trong file.', 'This file came from another subject. Saving replaces this subject\'s content with the file.'],
  xlActs: ['{n} hoạt động', '{n} activities'],
  xlSave: ['Lưu vào môn', 'Save to the subject'],
  xlCreate: ['Tạo môn', 'Create the subject'],
  xlCancel: ['Thôi', 'Cancel'],
  xlSaved: ['Đã lưu nội dung từ Excel', 'Saved from Excel'],
  xlAdd: ['Thêm chủ đề từ Excel', 'Add topics from Excel'],
  xlTpDown: ['Tải chủ đề này về Excel', 'Download this topic as Excel'],
  xlTpUp: ['Nhập Excel vào chủ đề này', 'Import Excel into this topic'],
  xlPickT: ['Tải về Excel', 'Download Excel'],
  xlPickSub: ['Chọn chủ đề muốn tải. Sửa ít chủ đề thì tải ít: file ngắn, AI đọc nhanh và ít nhầm hơn.', 'Pick the topics to download. Fewer topics: a shorter file an AI reads faster and with fewer mistakes.'],
  xlPickAll: ['Tất cả chủ đề', 'All topics'],
  xlPickBtn: ['Tải về', 'Download'],
  xlPickNone: ['Chọn ít nhất một chủ đề', 'Pick at least one topic'],
  xlNoMerge: ['Chưa nhập được', 'Cannot import'],
  xlIntoT: ['Thay nội dung chủ đề "{name}"', 'Replace the topic "{name}"'],
  xlAddT: ['Thêm {n} chủ đề vào cuối môn', 'Add {n} topics at the end'],
  xlTake: ['Lấy bài có sẵn', 'Copy built-in lessons'],
  xlTakeSub: ['Chép các bài của trang (theo sách) vào môn này để sửa. Phần chữ (bài đọc, câu, từ) cô sửa được; phần trò máy tự ra đề thành "Trò có sẵn".',
    'Copy the site\'s own lessons (by the textbook) into this subject to edit. Texts (readings, sentences, words) become editable; generated games become ready-made games.'],
  xlGrade: ['Lớp', 'Grade'],
  xlSubj: ['Môn', 'Subject'],
  xlTopics: ['Chủ đề (chọn một hoặc nhiều)', 'Topics (pick one or more)'],
  xlLessons: ['{n} bài', '{n} lessons'],
  xlTakeBtn: ['Chép vào môn này', 'Copy into this subject'],
  xlTakeNone: ['Chọn ít nhất một chủ đề', 'Pick at least one topic'],
  xlTakeMax: ['Môn chỉ có tối đa 30 chủ đề (đang có {n}).', 'A subject has at most 30 topics (now {n}).'],
  xlTaken: ['Đã chép {l} bài vào môn.', 'Copied {l} lessons.'],
  xlTakenSkip: ['{p} phần dùng trò chưa có trong danh mục nên chưa chép được.', '{p} parts use games not in the kit and were left out.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileName = s => `${String(s || 'mon-hoc').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'mon-hoc'}.xlsx`;

export const downloadSample = async () => download(await packXlsx(sampleSheets()), 'mau-chuong-trinh.xlsx');
// one topic, straight away
export const downloadTopic = async (c, tp) => download(await packXlsx(courseSheets(c, [tp.id])), fileName(`${c.name} - ${tp.name}`));
// the whole subject or some of its topics: the teacher ticks them
export function downloadCourse(H, c) {
  const w = H.modal(`<div class="pgate xl-modal"><div class="pg-head"><span class="pg-ico">⬇</span><div><h2>${t('xlPickT')}</h2><small>${esc(c.icon)} ${esc(c.name)}</small></div></div>
    <small class="pg-note">${t('xlPickSub')}</small>
    <label class="xl-tp"><input type="checkbox" data-x="all" checked> <b>${t('xlPickAll')}</b></label>
    <div class="xl-tree xl-topics">${c.topics.map((tp, i) => `<label class="xl-tp"><input type="checkbox" value="${i}" checked> ${esc(tp.icon)} ${esc(tp.name)} <small class="muted">· ${t('xlLessons', { n: tp.lessons.length })}</small></label>`).join('')}</div>
    <p class="feedback bad" data-x="err"></p>
    <div class="pg-btns"><button class="pbtn" data-x="no">${t('xlCancel')}</button><button class="pbtn primary" data-x="ok">⬇ ${t('xlPickBtn')}</button></div></div>`, { cls: 'adult-modal' });
  const boxes = [...w.querySelectorAll('.xl-topics input')], all = w.querySelector('[data-x="all"]');
  all.onchange = () => boxes.forEach(b => { b.checked = all.checked; });
  boxes.forEach(b => b.onchange = () => { all.checked = boxes.every(x => x.checked); });
  w.querySelector('[data-x="no"]').onclick = () => H.closeModal();
  w.querySelector('[data-x="ok"]').onclick = async () => {
    const ids = boxes.filter(b => b.checked).map(b => c.topics[+b.value].id);
    if (!ids.length) { w.querySelector('[data-x="err"]').textContent = t('xlPickNone'); return; }
    const one = ids.length === 1 ? c.topics.find(tp => tp.id === ids[0]) : null;
    download(await packXlsx(courseSheets(c, ids)), fileName(one ? `${c.name} - ${one.name}` : c.name));
    H.closeModal();
  };
}

// the buttons: on the list of subjects ('new') or on a subject's overview ('bar')
export const excelHtml = where => (where === 'bar'
  ? `<div class="xl-bar"><b title="${t('xlNote')}">Excel</b><button class="pbtn sm" data-xl="down">⬇ ${t('xlDown')}</button><button class="pbtn sm" data-xl="import">⬆ ${t('xlImport')}</button>
      <button class="pbtn sm" data-xl="add">⬆ ${t('xlAdd')}</button><button class="pbtn sm" data-xl="sample">📄 ${t('xlSample')}</button><button class="pbtn sm" data-xl="take">📚 ${t('xlTake')}</button></div>`
  : where === 'new'
  ? `<div class="pw-line xl-line"><small class="muted grow">${t('xlNewNote')}</small>
      <button type="button" class="pbtn" data-xl="sample">📄 ${t('xlSample')}</button><button type="button" class="pbtn" data-xl="new">⬆ ${t('xlNew')}</button></div>`
  : `<section class="pgroup"><h2>${t('xlTitle')}</h2><div class="plist pad"><small>${t('xlNote')}</small>
      <div class="xl-btns"><button class="pbtn" data-xl="down">⬇ ${t('xlDown')}</button><button class="pbtn" data-xl="import">⬆ ${t('xlImport')}</button>
      <button class="pbtn" data-xl="add">⬆ ${t('xlAdd')}</button><button class="pbtn" data-xl="sample">📄 ${t('xlSample')}</button><button class="pbtn" data-xl="take">📚 ${t('xlTake')}</button></div></div></section>`);

// "Lấy bài có sẵn": pick grade, subject and topics of the site's own lessons; add(topics, skipped) saves them
export function takeLessons(H, c, add) {
  const grades = GRADES.filter(g => !g.soon && g.subjects.length);
  let g = grades.find(x => x.id === c.grade) || grades[0], s = g.subjects[0];
  const w = H.modal(`<div class="pgate xl-modal"><div class="pg-head"><span class="pg-ico">📚</span><div><h2>${t('xlTake')}</h2><small>${esc(c.icon)} ${esc(c.name)}</small></div></div>
    <small class="pg-note">${t('xlTakeSub')}</small>
    <div class="xl-pick"><label><small>${t('xlGrade')}</small><select data-x="g">${grades.map(x => `<option value="${x.id}">${esc(x.name[0])}</option>`).join('')}</select></label>
      <label><small>${t('xlSubj')}</small><select data-x="s"></select></label></div>
    <small><b>${t('xlTopics')}</b></small><div class="xl-tree xl-topics" data-x="tps"></div>
    <p class="feedback bad" data-x="err"></p>
    <div class="pg-btns"><button class="pbtn" data-x="no">${t('xlCancel')}</button><button class="pbtn primary" data-x="ok">${t('xlTakeBtn')}</button></div></div>`, { cls: 'adult-modal' });
  const q = k => w.querySelector(`[data-x="${k}"]`);
  const subjects = () => { q('s').innerHTML = g.subjects.map(x => `<option value="${x.id}">${esc(x.icon || '')} ${esc(x.name[0])}</option>`).join(''); q('s').value = s.id; };
  const topics = () => { q('tps').innerHTML = s.topics.map((tp, i) => `<label class="xl-tp"><input type="checkbox" value="${i}"> ${esc(tp.icon || '📗')} ${esc(tp.name[0])} <small class="muted">· ${t('xlLessons', { n: tp.lessons.length })}${tp.term ? ` · HK${tp.term}` : ''}</small></label>`).join(''); };
  q('g').value = g.id; subjects(); topics();
  q('g').onchange = () => { g = grades.find(x => x.id === +q('g').value); s = g.subjects[0]; subjects(); topics(); };
  q('s').onchange = () => { s = g.subjects.find(x => x.id === q('s').value); topics(); };
  q('no').onclick = () => H.closeModal();
  q('ok').onclick = async () => {
    const picked = [...w.querySelectorAll('.xl-topics input:checked')].map(x => s.topics[+x.value]);
    if (!picked.length) { q('err').textContent = t('xlTakeNone'); return; }
    if (c.topics.length + picked.length > 30) { q('err').textContent = t('xlTakeMax', { n: c.topics.length }); return; }
    const used = new Set(c.topics.flatMap(tp => [tp.id, ...tp.lessons.map(l => l.id)]));
    const newId = p => { let id; do id = p + Math.random().toString(36).slice(2, 7); while (used.has(id)); used.add(id); return id; };
    const out = picked.map(tp => topicToCourse(tp, newId));
    q('ok').disabled = true;
    try {
      await add(out.map(x => x.topic));
      H.closeModal();
      const l = out.reduce((a, x) => a + x.topic.lessons.length, 0), p = out.reduce((a, x) => a + x.skipped, 0);
      H.toast(`${t('xlTaken', { l })}${p ? ` ${t('xlTakenSkip', { p })}` : ''}`);
    } catch (e) { q('ok').disabled = false; q('err').textContent = H.errText(e); }
  };
}

// Pick a file, check it, show the result. old: the course to change (null: a new course). mode: 'course' the file is the
// whole subject; 'topic' it replaces the topic at index `at`; 'add' its topics go at the end.
// save(course) stores the new course (and throws an API error to show); it runs only for a file without errors.
export function importExcel(H, opts) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  inp.onchange = () => { const f = inp.files[0]; if (f) check(H, f, opts); };
  inp.click();
}
async function check(H, file, opts) {
  const { old = null, save, mode = 'course', at = null } = opts;
  H.toast(t('xlReading'));
  let book;
  try { book = await readXlsx(new Uint8Array(await file.arrayBuffer())); } catch (e) { H.toast(t(e.message === 'no_unzip' ? 'xlNoUnzip' : 'xlNotXlsx')); return; }
  const r = readCourse(book, mode === 'course' ? old : null);
  const again = () => { H.closeModal(); importExcel(H, opts); };
  if (r.errors.length) {
    const show = r.errors.slice(0, 40);
    const w = H.modal(`<div class="pgate xl-modal"><div class="pg-head"><span class="pg-ico">⚠️</span><div><h2>${t('xlBadT', { n: r.errors.length })}</h2><small>${esc(file.name)}</small></div></div>
      <small class="pg-note">${t('xlBadSub')}</small>
      <ol class="xl-errs">${show.map(e => `<li>${e.r ? `<b>${t('xlRow', { r: e.r })}${e.c ? ` · ${e.c}` : ''}</b> ` : ''}${esc(e.msg)}</li>`).join('')}</ol>
      ${r.errors.length > show.length ? `<small class="muted">${t('xlMore', { n: r.errors.length - show.length })}</small>` : ''}
      <div class="pg-btns">${r.errors.some(e => e.r) ? `<button class="pbtn" data-x="marked">⬇ ${t('xlMarked')}</button>` : ''}
        <button class="pbtn" data-x="again">${t('xlOther')}</button><button class="pbtn primary" data-x="close">${t('xlClose')}</button></div></div>`, { cls: 'adult-modal' });
    w.querySelector('[data-x="marked"]')?.addEventListener('click', async () => download(await packXlsx(markedSheets(book, r.errors)), file.name.replace(/(\.xlsx)?$/i, ' - loi.xlsx')));
    w.querySelector('[data-x="again"]').onclick = again;
    w.querySelector('[data-x="close"]').onclick = () => H.closeModal();
    return;
  }
  // a topic file: into one topic, or added at the end
  let c = r.course, shown = c, d = old ? diffCourse(old, c) : null;
  if (mode !== 'course') {
    const m = mergeTopics(old, r.course, mode === 'topic' ? at : null);
    if (m.error) {
      const w = H.modal(`<div class="pgate xl-modal"><div class="pg-head"><span class="pg-ico">⚠️</span><div><h2>${t('xlNoMerge')}</h2><small>${esc(file.name)}</small></div></div>
        <p>${esc(m.error)}</p><div class="pg-btns"><button class="pbtn" data-x="again">${t('xlOther')}</button><button class="pbtn primary" data-x="close">${t('xlClose')}</button></div></div>`, { cls: 'adult-modal' });
      w.querySelector('[data-x="again"]').onclick = again;
      w.querySelector('[data-x="close"]').onclick = () => H.closeModal();
      return;
    }
    c = m.course; shown = m.part.now; d = diffCourse(m.part.old, m.part.now);
  }
  const n = { t: shown.topics.length, l: shown.topics.reduce((a, tp) => a + tp.lessons.length, 0), a: shown.topics.reduce((a, tp) => a + tp.lessons.reduce((b, l) => b + l.acts.length, 0), 0) };
  const what = mode === 'topic' ? t('xlIntoT', { name: esc(old.topics[at].name) }) : mode === 'add' ? t('xlAddT', { n: shown.topics.length }) : `${esc(c.icon)} ${esc(c.name)}`;
  const w = H.modal(`<div class="pgate xl-modal"><div class="pg-head"><span class="pg-ico">✅</span><div><h2>${t('xlOkT')}</h2><small>${esc(file.name)}</small></div></div>
    <p><b>${what}</b><br><small>${t('xlSum', n)}</small></p>
    ${d && mode !== 'add' ? `<small class="pg-note">${t('xlDiff', d)}${d.drop.length ? `<br><b>${t('xlDrop', { n: d.drop.length, list: esc(d.drop.slice(0, 8).join(', ')) + (d.drop.length > 8 ? '…' : '') })}</b>` : ''}</small>` : ''}
    ${mode === 'course' && old && r.src && r.src !== old.id ? `<small class="pg-note warn">${t('xlOtherSrc')}</small>` : ''}
    <div class="xl-tree">${shown.topics.map(tp => `<details><summary>${esc(tp.icon)} ${esc(tp.name)} <small class="muted">· ${tp.lessons.length}</small></summary>
      <ol>${tp.lessons.map(l => `<li>${esc(l.title)} <small class="muted">· ${t('xlActs', { n: l.acts.length })}</small></li>`).join('')}</ol></details>`).join('')}</div>
    <p class="feedback bad" data-x="err"></p>
    <div class="pg-btns"><button class="pbtn" data-x="no">${t('xlCancel')}</button><button class="pbtn primary" data-x="ok">${t(old ? 'xlSave' : 'xlCreate')}</button></div></div>`, { cls: 'adult-modal' });
  w.querySelector('[data-x="no"]').onclick = () => H.closeModal();
  const ok = w.querySelector('[data-x="ok"]');
  ok.onclick = async () => {
    ok.disabled = true;
    try { await save(c); H.closeModal(); H.toast(t('xlSaved')); } catch (e) { ok.disabled = false; w.querySelector('[data-x="err"]').textContent = H.errText(e); }
  };
}
