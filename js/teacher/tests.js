// The teacher's tests, in three tabs (THIET-KE-BAI-THI.md):
//   Khung đề  #/co/kho/khung-de  test frames: parts (kind, how many questions, points each); a new test starts from one
//   Kho đề    #/co/kho/de        the tests she wrote or imported; one can be saved back as a frame, or made into an exam
//   Bài thi   #/co/kho/thi       what she gives: an exam made from one test, or a mix of tests of the same frame
// Tests and exams are both library tests (server/library.mjs); an exam has kind 'exam' and keeps its own copy of the
// questions (a later change to a test does not change an exam already given). Mixing: js/school/mix.js.
import { adminLib, assign, acct } from '../account.js';
import { t, tr, addText } from '../i18n.js';
import { frameKey, frameText } from '../school/mix.js';
import { head, group, row, icon } from '../parents.js';
import { libraryHtml, bindLibrary, assignedHtml, startDraft, blankQ } from '../admin-import.js';
import { R } from '../adult/paths.js';
import { ask } from '../dialog.js';

addText({
  tbBank: ['Kho đề', 'Test bank'],
  tbBankSub: ['Đề cô soạn hoặc nhập từ giấy. Từ đây tạo bài thi để giao, hoặc đưa đề vào khung đề.', 'Tests you wrote or imported. Make exams from them, or save one as a frame.'],
  tbNewBlank: ['Soạn đề mới', 'Write a new test'],
  tbNewBlankSub: ['Bắt đầu từ trang trống', 'Start from an empty page'],
  tbNewScan: ['Nhập đề từ giấy', 'Import from paper'],
  tbNewScanSub: ['Ảnh, PDF hoặc Word: máy đọc thành đề, cô kiểm tra lại', 'A picture, PDF or Word file: read into a draft you check'],
  tbFromFrame: ['Tạo đề từ khung đề', 'New test from a frame'],
  tbFromFrameSub: ['Đề mới có sẵn các phần và số câu của khung; cô chỉ việc điền nội dung.', 'The new test has the frame’s parts and questions; you fill them in.'],
  tbPickFrame: ['Chọn khung đề…', 'Pick a frame…'],
  tbMake: ['Tạo đề', 'Create'],
  tbNoFrames: ['Chưa có khung đề. Tạo ở tab Khung đề, hoặc bấm "Đưa vào khung đề" trên một đề.', 'No frames yet. Make one in Test frames, or press "Save as a frame" on a test.'],
  tbToFrameTitle: ['Đưa "{t}" vào khung đề', 'Save "{t}" as a frame'],
  tbToFrameNote: ['Khung lấy các phần của đề: loại câu, số câu và điểm. Nội dung câu hỏi không vào khung.', 'The frame keeps the test’s parts: kinds, counts and points, not the questions.'],
  tbFrameNew: ['Khung mới', 'A new frame'],
  tbFrameOver: ['Thay khung có sẵn', 'Replace a frame'],
  tbFrameName: ['Tên khung', 'Frame name'],
  tbSaved: ['Đã lưu khung đề.', 'Frame saved.'],
  tbExams: ['Bài thi', 'Exams'],
  tbExamsSub: ['Bài thi lấy từ kho đề: từ một đề, hoặc trộn nhiều đề cùng khung. Giao bài thi cho lớp ở danh sách bên dưới.', 'Exams come from the bank: one test, or a mix of tests of one frame. Give them from the list below.'],
  tbMakeExam: ['Tạo bài thi', 'Make an exam'],
  tbFromOne: ['Từ 1 đề', 'From one test'],
  tbMix: ['Trộn nhiều đề', 'Mix several tests'],
  tbPickTest: ['Chọn đề trong kho…', 'Pick a test…'],
  tbFrame: ['Khung đề', 'Test frame'],
  tbAutoFrame: ['Đề cùng cấu trúc (chưa có khung)', 'Same layout (no saved frame)'],
  tbTests: ['Các đề cùng khung', 'Tests of this frame'],
  tbName: ['Tên bài thi', 'Exam name'],
  tbNamePh: ['Ví dụ: Kiểm tra giữa kì 1 – Toán', 'e.g. Mid-term 1 – Maths'],
  tbShuffle: ['Đảo thứ tự đáp án trắc nghiệm', 'Shuffle the choices'],
  tbMixNote: ['Mỗi lần làm bài, học sinh nhận một đề khác: mỗi câu lấy ngẫu nhiên từ một trong các đề đã tick.', 'Each attempt is a new mix: every question comes from one of the ticked tests.'],
  tbNeedName: ['Nhập tên bài thi trước.', 'Type the exam name first.'],
  tbNeedTest: ['Chọn đề trước.', 'Pick a test first.'],
  tbNeedTwo: ['Tick ít nhất 2 đề để trộn.', 'Tick at least 2 tests to mix.'],
  tbExamMade: ['Đã tạo bài thi. Bấm Giao bài để giao cho lớp.', 'Exam made. Press Assign to give it to a class.'],
  tbNoBank: ['Kho đề chưa có đề nào. Soạn hoặc nhập đề ở tab Kho đề trước.', 'The bank has no tests yet. Write or import one first.'],
  tfTitle: ['Khung đề', 'Test frames'],
  tfSub: ['Khung là cấu trúc của đề: các phần, loại câu, số câu và điểm. Đề tạo từ cùng khung thì trộn được với nhau.', 'A frame is a test’s layout: parts, kinds, counts and points. Tests of one frame can be mixed.'],
  tfNew: ['Khung đề mới', 'New test frame'],
  tfEdit: ['Sửa khung đề', 'Edit the frame'],
  tfGrade: ['Lớp', 'Grade'], tfSubject: ['Môn', 'Subject'], tfTerm: ['Học kì', 'Term'],
  tfParts: ['Các phần', 'Parts'],
  tfPartTitle: ['Tên phần (không bắt buộc)', 'Part name (optional)'],
  tfCount: ['Số câu', 'Questions'], tfPoints: ['Điểm mỗi câu', 'Points each'],
  tfAddPart: ['Thêm phần', 'Add a part'],
  tfTotal: ['Tổng: {n} câu · {p} điểm', 'Total: {n} questions · {p} points'],
  tfSave: ['Lưu khung', 'Save'],
  tfDelAsk: ['Xoá khung "{n}"? Các đề đã tạo từ khung vẫn còn.', 'Delete the frame "{n}"? Tests made from it stay.'],
  tfUse: ['Tạo đề từ khung', 'New test'],
  tfTests: ['{n} đề trong kho cùng khung', '{n} tests of this frame in the bank'],
  tfNone: ['Chưa có khung đề nào.', 'No test frames yet.'],
  tfEditBtn: ['Sửa', 'Edit'], tfDelBtn: ['Xoá', 'Delete'],
});
const SUBJ = { toan: ['Toán', 'Maths'], tv: ['Tiếng Việt', 'Vietnamese'], ta: ['Tiếng Anh', 'English'] };
const KIND = { choice: ['Trắc nghiệm', 'Choice'], fields: ['Điền', 'Fill-in'], manual: ['Tự luận', 'Written'] };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fail = H => e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));
const isExam = x => x.kind === 'exam' || !!x.mix;

// a frame's questions in order (what frameKey compares)
const expand = f => f.parts.flatMap(p => Array.from({ length: p.count }, () => ({ type: p.type, points: p.points })));
const asTest = f => ({ grade: f.grade, subject: f.subject, questions: expand(f) });
// a test's parts: questions next to each other of the same kind and points make one part
function partsOf(x) {
  const parts = [];
  for (const q of x.questions) {
    const last = parts[parts.length - 1];
    if (last && last.type === q.type && last.points === q.points) last.count++;
    else parts.push({ title: '', type: q.type, count: 1, points: q.points });
  }
  return parts;
}
const where = (frames, mode) => ({ get list() { return mode === 'exam' ? R.exams : R.tests; }, get add() { return `${R.tests}/nhap`; },
  edit: id => `${R.tests}/${id}`, admin: false, mode, frameName: x => frames.find(f => f.id === x.frame || frameKey(asTest(f)) === frameKey(x))?.name });

let cache = null;   // { user, tests, frames, assigned, used, quota }
async function loadAll() {
  const [l, f, a] = await Promise.all([adminLib.list(true), adminLib.frames.list(), assign.list()]);
  cache = { user: acct.user.username, tests: l.tests, frames: f.frames, assigned: a.assigned, used: l.used, quota: l.quota };
  return cache;
}
const fresh = () => (cache && cache.user === acct.user.username ? cache : null);

// ── Kho đề ──
export function renderBank(H) {
  const draw = () => {
    const c = fresh();
    const tests = c ? c.tests.filter(x => !isExam(x)) : [];
    H.app.innerHTML = `<div class="ppage admin-page tb-page">
      ${head({ back: '', title: t('tbBank'), sub: t('tbBankSub') })}
      ${group('', `${row({ href: '#', ico: 'pen', tint: 'blue', title: t('tbNewBlank'), sub: t('tbNewBlankSub') }).replace('href="#"', 'href="#" data-act="blank"')}
        ${row({ href: '#', ico: 'test', tint: 'orange', title: t('tbNewScan'), sub: t('tbNewScanSub') }).replace('href="#"', 'href="#" data-act="scan"')}`)}
      ${c ? group(t('tbFromFrame'), c.frames.length ? `<form class="plist pad tb-fromframe"><small class="muted">${t('tbFromFrameSub')}</small>
        <div class="pw-line"><select id="tb-frame"><option value="">${t('tbPickFrame')}</option>${c.frames.map(f => `<option value="${f.id}">${esc(f.name)} · ${esc(frameText(asTest(f), tr))}</option>`).join('')}</select>
        <button class="pbtn primary">${t('tbMake')}</button></div></form>` : `<p class="pempty">${t('tbNoFrames')}</p>`) : ''}
      ${c ? libraryHtml(tests, where(c.frames, 'bank'), c) : '<p class="pempty">…</p>'}
    </div>`;
    $('[data-act="blank"]').onclick = e => { e.preventDefault(); startDraft({ grade: 2, subject: 'toan', term: 1, questions: [blankQ(1)] }); H.go(`${R.tests}/nhap`); };
    $('[data-act="scan"]').onclick = e => { e.preventDefault(); startDraft({ grade: 2, subject: 'toan', term: 1 }); H.go(`${R.tests}/nhap`); };
    const ff = $('.tb-fromframe');
    if (ff) ff.onsubmit = e => { e.preventDefault(); const f = c.frames.find(x => x.id === $('#tb-frame').value); if (f) newFromFrame(H, f); };
    if (!c) return;
    bindLibrary(H, reload, tests);
    $$('[data-to-frame]').forEach(b => b.onclick = () => toFrame(H, tests.find(x => x.id === b.dataset.toFrame), reload));
    $$('[data-to-exam]').forEach(b => b.onclick = () => { pending = { mode: 'one', test: b.dataset.toExam }; H.go(R.exams); });
  };
  const reload = () => loadAll().then(() => { if (location.hash === R.tests) draw(); }, fail(H));
  draw(); reload();
}
// a new test from a frame: the editor opens with the frame's empty questions
function newFromFrame(H, f) {
  let n = 0;
  const questions = f.parts.flatMap(p => Array.from({ length: p.count }, () => {
    const q = { ...blankQ(++n), type: p.type, points: p.points };
    if (p.type === 'fields') q.fields = [{ label: '', answer: '' }];
    return q;
  }));
  startDraft({ grade: f.grade, subject: f.subject, term: f.term || 1, frame: f.id, questions });
  H.go(`${R.tests}/nhap`);
}
// a test → a frame (new, or in place of one she has)
function toFrame(H, x, done) {
  if (!x) return;
  const frames = fresh()?.frames || [];
  const w = H.modal(`<form class="pgate sh-form"><div class="pg-head"><span class="pg-ico">📐</span><div><h2>${t('tbToFrameTitle', { t: esc(x.title) })}</h2>
      <small>${esc(frameText(x, tr))}</small></div></div>
    <small class="pg-note">${t('tbToFrameNote')}</small>
    <label class="pset"><input type="radio" name="tb-how" value="new" checked> <b>${t('tbFrameNew')}</b></label>
    <label>${t('tbFrameName')}<input id="tb-fname" maxlength="60" value="${esc(x.title)}"></label>
    ${frames.length ? `<label class="pset"><input type="radio" name="tb-how" value="over"> <b>${t('tbFrameOver')}</b></label>
      <select id="tb-over">${frames.map(f => `<option value="${f.id}" ${f.id === x.frame ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>` : ''}
    <p class="feedback bad" data-m="err"></p>
    <div class="pg-btns"><button type="button" class="pbtn" data-m="no">${t('iCancel')}</button><button class="pbtn primary">${t('tfSave')}</button></div></form>`, { cls: 'adult-modal' });
  $('[data-m="no"]', w).onclick = () => H.closeModal();
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    const over = $('[name="tb-how"]:checked', w).value === 'over';
    const old = over && frames.find(f => f.id === $('#tb-over', w).value);
    const frame = { name: old ? old.name : $('#tb-fname', w).value.trim(), grade: x.grade, subject: x.subject, term: x.term, note: old?.note || '', parts: partsOf(x) };
    try {
      if (old) await adminLib.frames.save(old.id, frame); else await adminLib.frames.add(frame);
      H.closeModal(); H.toast(t('tbSaved')); done();
    } catch (er) { if (er.code === 'parent') { H.closeModal(); H.route(); } else $('[data-m="err"]', w).textContent = H.errText(er); }
  };
}

// ── Bài thi ──
let pending = null;   // { mode: 'one' | 'mix', test, frame } kept while the page redraws, or sent from the bank
export function renderExams(H) {
  let mode = pending?.mode || 'one', test = pending?.test || '', frame = pending?.frame || '';
  pending = null;
  const draw = () => {
    const c = fresh();
    const bank = c ? c.tests.filter(x => !isExam(x) && !x.hidden) : [], exams = c ? c.tests.filter(isExam) : [];
    // the frames to mix from: saved frames with tests of their layout, then layouts with no saved frame
    const groups = [];
    if (c) {
      const byKey = new Map();
      for (const x of bank) { const k = frameKey(x); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(x); }
      for (const f of c.frames) { const k = frameKey(asTest(f)); if (byKey.has(k)) groups.push({ id: `f:${f.id}`, name: f.name, tests: byKey.get(k), key: k }); }
      for (const [k, xs] of byKey) if (!groups.some(g => g.key === k) && xs.length > 1) groups.push({ id: `k:${k}`, name: `${tr(SUBJ[xs[0].subject])} · ${t('tfGrade')} ${xs[0].grade}`, auto: true, tests: xs, key: k });
    }
    const g = groups.find(x => x.id === frame);
    const one = bank.find(x => x.id === test);
    H.app.innerHTML = `<div class="ppage admin-page tb-page">
      ${head({ back: '', title: t('tbExams'), sub: t('tbExamsSub') })}
      ${!c ? '<p class="pempty">…</p>' : !bank.length ? `<p class="pempty">${t('tbNoBank')}</p>` : group(t('tbMakeExam'), `<form class="plist pad tb-exam">
        <div class="ptabs tb-mode" role="tablist">${[['one', 'tbFromOne'], ['mix', 'tbMix']].map(([k, l]) => `<button type="button" role="tab" class="${k === mode ? 'on' : ''}" aria-selected="${k === mode}" data-mode="${k}">${t(l)}</button>`).join('')}</div>
        ${mode === 'one' ? `<select id="tb-test"><option value="">${t('tbPickTest')}</option>${bank.map(x => `<option value="${x.id}" ${x.id === test ? 'selected' : ''}>${esc(x.title)} · ${tr(SUBJ[x.subject])} ${t('tfGrade')} ${x.grade} · ${t('iQs', { n: x.questions.length })}</option>`).join('')}</select>
          ${one ? `<small class="muted">${esc(frameText(one, tr))}</small>` : ''}`
        : `<label for="tb-group"><b>${t('tbFrame')}</b></label><select id="tb-group"><option value="">${t('tbPickFrame')}</option>
            ${groups.filter(x => !x.auto).map(x => `<option value="${esc(x.id)}" ${x.id === frame ? 'selected' : ''}>📐 ${esc(x.name)} · ${esc(frameText(x.tests[0], tr))} (${x.tests.length})</option>`).join('')}
            ${groups.some(x => x.auto) ? `<optgroup label="${t('tbAutoFrame')}">${groups.filter(x => x.auto).map(x => `<option value="${esc(x.id)}" ${x.id === frame ? 'selected' : ''}>${esc(x.name)} · ${esc(frameText(x.tests[0], tr))} (${x.tests.length})</option>`).join('')}</optgroup>` : ''}</select>
          ${g ? `<b>${t('tbTests')}</b><div class="mx-tests">${g.tests.map(x => `<label class="pset"><input type="checkbox" data-mx="${x.id}" checked><span class="prow-t"><b>${esc(x.title)}</b><small>${esc(x.level || '')}</small></span></label>`).join('')}</div>
            <small class="muted">${t('tbMixNote')}</small>` : ''}`}
        <label for="tb-name"><b>${t('tbName')}</b></label>
        <div class="pw-line"><input id="tb-name" maxlength="80" placeholder="${t('tbNamePh')}" autocomplete="off" value="${esc(one && mode === 'one' ? one.title : '')}"></div>
        <label class="pset"><input type="checkbox" id="tb-opt" checked><span class="prow-t"><b>${t('tbShuffle')}</b></span></label>
        <div class="pw-line"><span class="grow"></span><button class="pbtn primary">${t('tbMakeExam')}</button></div></form>`)}
      ${c ? libraryHtml(exams, where(c.frames, 'exam')) : ''}
      ${c ? assignedHtml(c.assigned) : ''}
    </div>`;
    if (!c) return;
    $$('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(); });
    const ts = $('#tb-test'); if (ts) ts.onchange = () => { test = ts.value; draw(); };
    const gs = $('#tb-group'); if (gs) gs.onchange = () => { frame = gs.value; draw(); };
    const form = $('.tb-exam');
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      const name = $('#tb-name').value.trim(), options = $('#tb-opt').checked;
      let chosen = [];
      if (mode === 'one') chosen = one ? [one] : [];
      else if (g) chosen = g.tests.filter(x => $$('[data-mx]:checked').some(b => b.dataset.mx === x.id));
      if (!chosen.length) { H.toast(t('tbNeedTest')); return; }
      if (mode === 'mix' && chosen.length < 2) { H.toast(t('tbNeedTwo')); return; }
      if (!name) { H.toast(t('tbNeedName')); $('#tb-name').focus(); return; }
      const [base, ...rest] = chosen;
      const exam = { kind: 'exam', grade: base.grade, subject: base.subject, term: base.term, title: name, level: base.level || '',
        ...(base.frame ? { frame: base.frame } : {}), ...(base.passage ? { passage: base.passage, passageTitle: base.passageTitle } : {}), questions: base.questions,
        ...(rest.length || options ? { mix: { pool: base.questions.map((_, k) => rest.map(x => x.questions[k])), options, from: chosen.map(x => x.id) } } : {}) };
      const btn = form.querySelector('button.pbtn.primary'); btn.disabled = true;
      try { await adminLib.add(exam); H.toast(t('tbExamMade')); test = ''; frame = ''; await loadAll(); draw(); }
      catch (er) { btn.disabled = false; fail(H)(er); }
    };
    bindLibrary(H, reload, exams);
  };
  const reload = () => loadAll().then(() => { if (location.hash === R.exams) draw(); }, fail(H));
  draw(); reload();
}

// ── Khung đề ──
let editing = null;   // the frame being edited ({} = a new one)
export function renderTestFrames(H) {
  const draw = () => {
    const c = fresh();
    const bank = c ? c.tests.filter(x => !isExam(x)) : [];
    const count = f => bank.filter(x => x.frame === f.id || frameKey(x) === frameKey(asTest(f))).length;
    H.app.innerHTML = `<div class="ppage admin-page tb-page">
      ${head({ back: '', title: t('tfTitle'), sub: t('tfSub') })}
      ${editing ? editorHtml(editing) : `<button class="pbtn primary tf-newbtn" data-act="new">${icon('plus', 16)} ${t('tfNew')}</button>`}
      ${c ? group('', c.frames.length ? c.frames.map(f => `<div class="pset tf-row"><span class="prow-t grow"><b>📐 ${esc(f.name)}</b>
          <small>${tr(SUBJ[f.subject])} · ${t('tfGrade')} ${f.grade} · ${t('tfTerm')} ${f.term || 1} · ${esc(frameText(asTest(f), tr))} · ${t('tfTests', { n: count(f) })}</small>
          <small class="muted">${f.parts.map(p => `${p.title ? `${esc(p.title)}: ` : ''}${p.count} ${tr(KIND[p.type]).toLowerCase()} × ${p.points}`).join(' · ')}</small></span>
          <span class="a-btns"><button class="pbtn primary" data-use="${f.id}">${t('tfUse')}</button><button class="pbtn" data-edit="${f.id}">${t('tfEditBtn')}</button><button class="pbtn" data-del="${f.id}">${t('tfDelBtn')}</button></span></div>`).join('')
        : `<p class="pempty">${t('tfNone')}</p>`) : '<p class="pempty">…</p>'}
    </div>`;
    const nb = $('[data-act="new"]'); if (nb) nb.onclick = () => { editing = { name: '', grade: 2, subject: 'toan', term: 1, parts: [{ title: '', type: 'choice', count: 5, points: 1 }] }; draw(); };
    if (!c) return;
    $$('[data-use]').forEach(b => b.onclick = () => newFromFrame(H, c.frames.find(f => f.id === b.dataset.use)));
    $$('[data-edit]').forEach(b => b.onclick = () => { editing = structuredClone(c.frames.find(f => f.id === b.dataset.edit)); draw(); window.scrollTo(0, 0); });
    $$('[data-del]').forEach(b => b.onclick = async () => {
      const f = c.frames.find(x => x.id === b.dataset.del);
      if (!(await ask(t('tfDelAsk', { n: f.name })))) return;
      try { await adminLib.frames.remove(f.id); await loadAll(); draw(); } catch (e) { fail(H)(e); }
    });
    if (editing) bindEditor();
  };
  const editorHtml = f => {
    const n = f.parts.reduce((a, p) => a + (+p.count || 0), 0), pts = f.parts.reduce((a, p) => a + (+p.count || 0) * (+p.points || 0), 0);
    return group(f.id ? t('tfEdit') : t('tfNew'), `<form class="plist pad tf-form">
      <label><b>${t('tbFrameName')}</b><input data-k="name" maxlength="60" value="${esc(f.name)}"></label>
      <div class="a-grid3"><label><small>${t('tfGrade')}</small><select data-k="grade">${[1, 2, 3, 4, 5].map(g => `<option ${g === f.grade ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label><small>${t('tfSubject')}</small><select data-k="subject">${Object.entries(SUBJ).map(([k, v]) => `<option value="${k}" ${k === f.subject ? 'selected' : ''}>${tr(v)}</option>`).join('')}</select></label>
        <label><small>${t('tfTerm')}</small><select data-k="term">${[1, 2].map(g => `<option ${g === (f.term || 1) ? 'selected' : ''}>${g}</option>`).join('')}</select></label></div>
      <b>${t('tfParts')}</b>
      <div class="tf-parts">${f.parts.map((p, i) => `<div class="tf-part" data-i="${i}">
        <input data-p="title" maxlength="80" placeholder="${t('tfPartTitle')}" value="${esc(p.title)}">
        <select data-p="type">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${k === p.type ? 'selected' : ''}>${tr(v)}</option>`).join('')}</select>
        <label><small>${t('tfCount')}</small><input data-p="count" type="number" min="1" max="30" value="${p.count}"></label>
        <label><small>${t('tfPoints')}</small><input data-p="points" type="number" min="0.25" max="10" step="0.25" value="${p.points}"></label>
        <button type="button" class="pbtn sq" data-delpart="${i}" aria-label="−" ${f.parts.length < 2 ? 'disabled' : ''}>${icon('close', 14)}</button></div>`).join('')}</div>
      <button type="button" class="pbtn" data-act="addpart">${icon('plus', 14)} ${t('tfAddPart')}</button>
      <div class="pw-line"><b class="grow">${t('tfTotal', { n, p: Math.round(pts * 100) / 100 })}</b><button type="button" class="pbtn" data-act="cancel">${t('iCancel')}</button><button class="pbtn primary">${t('tfSave')}</button></div></form>`);
  };
  const bindEditor = () => {
    const f = editing, form = $('.tf-form');
    $$('[data-k]', form).forEach(el => el.onchange = el.oninput = () => { f[el.dataset.k] = ['grade', 'term'].includes(el.dataset.k) ? +el.value : el.value; });
    $$('.tf-part', form).forEach(r => $$('[data-p]', r).forEach(el => el.onchange = () => {
      const p = f.parts[+r.dataset.i], k = el.dataset.p;
      p[k] = ['count', 'points'].includes(k) ? +el.value : el.value;
      if (k !== 'title') draw();   // the total
    }));
    $$('[data-delpart]', form).forEach(b => b.onclick = () => { f.parts.splice(+b.dataset.delpart, 1); draw(); });
    $('[data-act="addpart"]', form).onclick = () => { const l = f.parts[f.parts.length - 1]; f.parts.push({ title: '', type: l?.type || 'choice', count: 1, points: l?.points || 1 }); draw(); };
    $('[data-act="cancel"]', form).onclick = () => { editing = null; draw(); };
    form.onsubmit = async e => {
      e.preventDefault();
      try {
        const body = { name: f.name.trim(), grade: f.grade, subject: f.subject, term: f.term || 1, note: f.note || '', parts: f.parts };
        if (f.id) await adminLib.frames.save(f.id, body); else await adminLib.frames.add(body);
        editing = null; H.toast(t('tbSaved')); await loadAll(); draw();
      } catch (er) { fail(H)(er); }
    };
  };
  draw();
  loadAll().then(() => { if (location.hash.startsWith(R.testFrames)) draw(); }, fail(H));
}
