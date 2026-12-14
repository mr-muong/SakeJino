// Admin: put a paper test into the shared library (#/quan-tri/nhap, #/quan-tri/de/<id> to edit one).
// 1. upload a photo / PDF / Word file -> the server sends it to doc-scan, the page shows the progress (or: start empty);
// 2. the draft (js/school/scan-import.js): lines the reader was unsure of are yellow; the admin fixes the text, marks the
//    right answers, removes names of children / schools, picks the pictures;
// 3. publish: every kid of that grade sees it in the test castle (term and subject chosen here).
import { examFromScan } from './school/scan-import.js';
import { adminLib } from './account.js';
import { t } from './i18n.js';
import { icon } from './parents.js';

export const IMPORT_TEXT = {
  iLib: ['Thư viện đề', 'Test library'],
  iLibSub: ['Đề nhập từ giấy, hiện cho mọi bé của lớp đó trong Lâu đài thi.', 'Tests imported from paper, shown to every kid of that grade in the test castle.'],
  iNone: ['Chưa có đề nào.', 'No tests yet.'],
  iNew: ['Nhập đề mới', 'Import a test'],
  iEdit: ['Sửa', 'Edit'],
  iHide: ['Ẩn', 'Hide'], iShow: ['Hiện lại', 'Show'], iHidden: ['đang ẩn', 'hidden'],
  iQs: ['{n} câu', '{n} questions'],
  iTitleNew: ['Nhập đề vào thư viện', 'Import a test'],
  iTitleEdit: ['Sửa đề', 'Edit test'],
  iWhere: ['Đề cho', 'Test for'],
  iGrade: ['Lớp', 'Grade'], iSubject: ['Môn', 'Subject'], iTerm: ['Học kì', 'Term'],
  iLevel: ['Mức (ví dụ: Cơ bản, Nâng cao)', 'Level (e.g. Basic, Advanced)'],
  iFile: ['Ảnh chụp, PDF hoặc Word của đề', 'Photo, PDF or Word file of the test'],
  iRead: ['Đọc đề', 'Read the test'],
  iBlank: ['Soạn tay (không đọc file)', 'Type it in (no file)'],
  iScanOff: ['Máy đọc đề (doc-scan) chưa chạy trên máy chủ: vẫn soạn tay được.', 'The test reader (doc-scan) is not running on the server: you can still type the test in.'],
  iQueued: ['Đang chờ đọc, vị trí {n}…', 'Waiting, place {n}…'],
  iReading: ['Đang đọc… trang {a}/{b}', 'Reading… page {a}/{b}'],
  iReadingAny: ['Đang đọc…', 'Reading…'],
  iFailed: ['Không đọc được file ({e}). Thử ảnh rõ hơn hoặc soạn tay.', 'Could not read the file ({e}). Try a clearer photo or type it in.'],
  iCheck: ['Soát lại trước khi phát hành: sửa chữ đọc sai, chọn đáp án đúng, xóa tên bé / tên trường nếu có. Dòng vàng là chỗ máy đọc chưa chắc.',
    'Check before publishing: fix misread text, mark the right answers, remove children\'s or school names. Yellow = the reader was unsure.'],
  iTestTitle: ['Tên đề', 'Test name'],
  iPassageT: ['Tên bài đọc (nếu có)', 'Reading title (if any)'],
  iPassage: ['Bài đọc (nếu có)', 'Reading passage (if any)'],
  iQ: ['Câu', 'Q'],
  iPoints: ['Điểm', 'Points'],
  iPrompt: ['Đề bài', 'Question'],
  iOpt: ['Đáp án {k}', 'Option {k}'],
  iRight: ['Đúng', 'Right'],
  iAddOpt: ['Thêm đáp án', 'Add option'],
  iLabel: ['Chữ trước ô (ví dụ: 27 + 4 =)', 'Text before the box (e.g. 27 + 4 =)'],
  iAns: ['Đáp số', 'Answer'],
  iAddField: ['Thêm ô', 'Add box'],
  iKey: ['Đáp án để Ba Mẹ chấm', 'Answer key for parents'],
  iPic: ['Hình', 'Picture'], iNoPic: ['Không hình', 'No picture'],
  iDel: ['Xóa câu', 'Delete question'],
  iAddQ: ['Thêm câu', 'Add question'],
  iPublish: ['Phát hành', 'Publish'],
  iSaveEdit: ['Lưu thay đổi', 'Save changes'],
  iDone: ['Đã đưa đề vào thư viện.', 'The test is in the library.'],
  iNeed: ['Câu {n}: {what}', 'Q{n}: {what}'],
  iNeedRight: ['chưa chọn đáp án đúng', 'no right answer chosen'],
  iNeedOpts: ['cần ít nhất 2 đáp án', 'needs at least 2 options'],
  iNeedField: ['ô nào cũng cần đáp số', 'every box needs an answer'],
  iNeedPrompt: ['chưa có đề bài', 'no question text'],
  iNeedTitle: ['Hãy đặt tên đề.', 'Give the test a name.'],
  iLeave: ['Bỏ bản nháp này?', 'Drop this draft?'],
};
const TYPES = { choice: ['Chọn đáp án', 'Pick one'], fields: ['Điền vào ô', 'Fill in'], manual: ['Tự luận (Ba Mẹ chấm)', 'Written (parent marks)'] };
const SUBJ = { toan: ['Toán', 'Maths'], tv: ['Tiếng Việt', 'Vietnamese'], ta: ['Tiếng Anh', 'English'] };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tt = pair => (document.documentElement.lang === 'en' ? pair[1] : pair[0]);

let draft = null;   // { id?, job?, pics: [], grade, subject, term, title, level, passageTitle, passage, questions: [...] }
let poll = null;

// ── the library list on the admin page ──
export function libraryHtml(tests) {
  const rows = tests.map(x => `<div class="prow alib ${x.hidden ? 'off' : ''}">
    <span class="prow-t"><b>${esc(x.title)}${x.level ? ` · ${esc(x.level)}` : ''}</b>
      <small>${t('iGrade')} ${x.grade} · ${tt(SUBJ[x.subject])} · ${t('iTerm')} ${x.term} · ${t('iQs', { n: x.questions.length })}${x.hidden ? ` · ${t('iHidden')}` : ''}</small></span>
    <a class="pbtn" href="#/quan-tri/de/${esc(x.id)}">${t('iEdit')}</a>
    <button class="pbtn" data-lib-hide="${esc(x.id)}" data-hidden="${x.hidden ? 1 : 0}">${x.hidden ? t('iShow') : t('iHide')}</button></div>`).join('');
  return `<section class="pgroup"><h2 class="split">${t('iLib')}<span>${tests.length}</span></h2>
    <div class="plist">${rows || `<p class="pempty">${t('iNone')}</p>`}
      <a class="prow plain accent" href="#/quan-tri/nhap">${icon('plus', 18)}<b>${t('iNew')}</b></a></div>
    <p class="pnote-s">${t('iLibSub')}</p></section>`;
}
export function bindLibrary(H, reload) {
  $$('[data-lib-hide]').forEach(b => b.onclick = async () => {
    try { await adminLib.hide(b.dataset.libHide, b.dataset.hidden !== '1'); reload(); } catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); }
  });
}

// ── the import / edit page ──
export async function renderImport(H, id) {
  clearTimeout(poll);
  if (id) {
    if (!draft || draft.id !== id) {
      try { const x = (await adminLib.list()).tests.find(z => z.id === id); if (!x) { H.go('#/quan-tri'); return; } draft = fromTest(x); }
      catch (e) { H.toast(H.errText(e)); return; }
    }
    return drawEditor(H);
  }
  if (draft && !draft.id && draft.questions) return drawEditor(H);
  drawUpload(H);
}

function head(title) {
  return `<header class="pbar"><a class="pbtn sq" href="#/quan-tri" data-a="back" aria-label="${t('back')}">${icon('back')}</a>
    <div class="pbar-t"><h1>${title}</h1></div></header>`;
}
const sel = (name, opts, cur) => `<select data-f="${name}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
const whereHtml = d => `<div class="a-grid3">
  <label><small>${t('iGrade')}</small>${sel('grade', [1, 2, 3, 4, 5].map(g => [g, g]), d.grade)}</label>
  <label><small>${t('iSubject')}</small>${sel('subject', Object.entries(SUBJ).map(([k, v]) => [k, tt(v)]), d.subject)}</label>
  <label><small>${t('iTerm')}</small>${sel('term', [[1, 1], [2, 2]], d.term)}</label></div>`;

function drawUpload(H) {
  const d = draft = draft && !draft.questions ? draft : { grade: 2, subject: 'toan', term: 1, level: '', pics: [] };
  H.app.innerHTML = `<div class="ppage admin-page">${head(t('iTitleNew'))}
    <section class="pgroup"><form class="plist pad ainv-form aimp-up">
      <b>${t('iWhere')}</b>${whereHtml(d)}
      <label><small>${t('iLevel')}</small><input data-f="level" maxlength="40" value="${esc(d.level)}"></label>
      <label><small>${t('iFile')}</small><input id="imp-file" type="file" accept="image/*,.pdf,.docx,.heic"></label>
      <p class="aimp-msg" aria-live="polite"></p>
      <div class="a-btns"><button class="pbtn primary" data-a="read">${icon('test', 16)} ${t('iRead')}</button>
        <button type="button" class="pbtn" data-a="blank">${icon('pen', 16)} ${t('iBlank')}</button></div>
    </form></section></div>`;
  bindWhere(d);
  const msg = $('.aimp-msg');
  adminLib.scanOk().then(r => { if (!r.ok) msg.textContent = t('iScanOff'); }).catch(() => {});
  $('[data-a="blank"]').onclick = () => {
    Object.assign(d, { title: '', questions: [blankQ(1)] });
    drawEditor(H);
  };
  $('.aimp-up').onsubmit = async e => {
    e.preventDefault();
    const f = $('#imp-file').files[0];
    if (!f) { $('#imp-file').focus(); return; }
    $('[data-a="read"]').disabled = true;
    try {
      let j = await adminLib.scan(f);
      d.file = f.name;
      const step = async () => {
        if (!$('.aimp-up')) return;   // left the page
        if (j.status === 'failed') { msg.textContent = t('iFailed', { e: j.error || '?' }); $('[data-a="read"]').disabled = false; return; }
        if (j.result) {
          const x = examFromScan(j.result);
          Object.assign(d, { job: j.id, title: x.title === j.result.source?.file ? f.name.replace(/\.\w+$/, '') : x.title,
            questions: x.questions.length ? x.questions.map(q => fromScanQ(q, j.id)) : [blankQ(1)] });
          d.pics = [...new Set(d.questions.flatMap(q => q.pics))];
          drawEditor(H); return;
        }
        msg.textContent = j.status === 'queued' ? t('iQueued', { n: j.position || 1 })
          : j.pagesTotal ? t('iReading', { a: j.pagesDone || 0, b: j.pagesTotal }) : t('iReadingAny');
        poll = setTimeout(async () => { try { j = await adminLib.job(j.id); step(); } catch (er) { if (er.code === 'parent') { H.route(); return; } msg.textContent = H.errText(er); $('[data-a="read"]').disabled = false; } }, 3000);
      };
      step();
    } catch (er) { if (er.code === 'parent') { H.route(); return; } msg.textContent = H.errText(er); $('[data-a="read"]').disabled = false; }
  };
}
function bindWhere(d) {
  $$('[data-f]').forEach(el => el.addEventListener('input', () => {
    const k = el.dataset.f;
    d[k] = ['grade', 'term'].includes(k) ? +el.value : el.value;
  }));
}

const blankQ = number => ({ number, type: 'choice', prompt: '', options: ['', '', '', ''], correct: null, fields: [], answer: '', points: 1, img: '', pics: [], doubt: [] });
// a draft question from the scan: the picture crops become 'scan:<job>/<file>'
function fromScanQ(q, job) {
  const pics = (q.pics || []).map(p => `scan:${job}/${String(p).replace(/^pictures\//, '')}`);
  return { number: q.number, type: q.type, prompt: q.prompt || '', options: q.options ? [...q.options] : ['', '', '', ''], correct: null,
    fields: q.type === 'fields' ? Array.from({ length: Math.max(1, Math.min(12, q.blanks || 1)) }, () => ({ label: '', answer: '' })) : [],
    answer: '', points: q.points || 1, img: pics[0] || '', pics, doubt: q.doubt || [] };
}
function fromTest(x) {
  return { id: x.id, grade: x.grade, subject: x.subject, term: x.term, title: x.title, level: x.level || '', passageTitle: x.passageTitle || '', passage: x.passage || '',
    pics: [], questions: x.questions.map(q => ({ ...blankQ(q.number), ...q, options: q.options || ['', '', '', ''], correct: q.correct ?? null,
      fields: q.fields || [], answer: q.type === 'choice' ? '' : q.answer || '', img: q.img || '', pics: q.img ? [q.img] : [], doubt: [] })) };
}
const picUrl = p => (p.startsWith('scan:') ? `/api/admin/scan/${p.slice(5).replace('/', '/pic/')}` : encodeURI(p));

function qHtml(q, k) {
  const types = Object.entries(TYPES).map(([v, l]) => [v, tt(l)]);
  const opts = q.type !== 'choice' ? '' : `<div class="aq-opts">${q.options.map((o, i) => `<div class="aq-opt">
      <label class="aq-right"><input type="radio" name="right-${k}" data-q="${k}" data-right="${i}" ${q.correct === i ? 'checked' : ''}> ${String.fromCharCode(65 + i)}</label>
      <input data-q="${k}" data-opt="${i}" value="${esc(o)}" maxlength="300" aria-label="${t('iOpt', { k: String.fromCharCode(65 + i) })}">
      <button type="button" class="pbtn sq" data-q="${k}" data-delopt="${i}" aria-label="−">${icon('close', 14)}</button></div>`).join('')}
      ${q.options.length < 6 ? `<button type="button" class="pbtn" data-q="${k}" data-a="addopt">${icon('plus', 14)} ${t('iAddOpt')}</button>` : ''}</div>`;
  const fields = q.type !== 'fields' ? '' : `<div class="aq-opts">${q.fields.map((f, i) => `<div class="aq-opt">
      <input data-q="${k}" data-flabel="${i}" value="${esc(f.label)}" maxlength="200" placeholder="${t('iLabel')}">
      <input class="aq-short" data-q="${k}" data-fans="${i}" value="${esc(f.answer)}" maxlength="100" placeholder="${t('iAns')}">
      <button type="button" class="pbtn sq" data-q="${k}" data-delfield="${i}" aria-label="−">${icon('close', 14)}</button></div>`).join('')}
      ${q.fields.length < 12 ? `<button type="button" class="pbtn" data-q="${k}" data-a="addfield">${icon('plus', 14)} ${t('iAddField')}</button>` : ''}</div>`;
  const key = q.type === 'choice' ? '' : `<label><small>${t('iKey')}</small><textarea data-q="${k}" data-k="answer" rows="2" maxlength="1000">${esc(q.answer)}</textarea></label>`;
  const pics = q.pics.length ? `<div class="aq-pics"><small>${t('iPic')}</small>
      <label class="aq-pic"><input type="radio" name="pic-${k}" data-q="${k}" data-pic="" ${!q.img ? 'checked' : ''}> ${t('iNoPic')}</label>
      ${q.pics.map(p => `<label class="aq-pic"><input type="radio" name="pic-${k}" data-q="${k}" data-pic="${esc(p)}" ${q.img === p ? 'checked' : ''}><img src="${picUrl(p)}" alt=""></label>`).join('')}</div>` : '';
  return `<div class="plist pad aq ${q.doubt.length ? 'doubt' : ''}" data-qi="${k}">
    <div class="aq-head"><b>${t('iQ')}</b><input class="aq-num" type="number" min="1" max="99" data-q="${k}" data-k="number" value="${q.number}">
      ${`<select data-q="${k}" data-k="type">${types.map(([v, l]) => `<option value="${v}" ${q.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`}
      <label class="aq-pts"><small>${t('iPoints')}</small><input type="number" min="0.25" max="10" step="0.25" data-q="${k}" data-k="points" value="${q.points}"></label>
      <button type="button" class="pbtn sq" data-q="${k}" data-a="delq" aria-label="${t('iDel')}">${icon('close', 16)}</button></div>
    ${q.doubt.length ? `<p class="aq-doubt">⚠ ${q.doubt.map(esc).join(' · ')}</p>` : ''}
    <label><small>${t('iPrompt')}</small><textarea data-q="${k}" data-k="prompt" rows="${Math.min(8, 2 + Math.floor(q.prompt.length / 70))}" maxlength="2000">${esc(q.prompt)}</textarea></label>
    ${opts}${fields}${key}${pics}</div>`;
}

function drawEditor(H) {
  const d = draft;
  H.app.innerHTML = `<div class="ppage admin-page aimp">${head(d.id ? t('iTitleEdit') : t('iTitleNew'))}
    <section class="pgroup"><p class="aq-doubt">${t('iCheck')}</p>
      <div class="plist pad ainv-form">
        <label><small>${t('iTestTitle')}</small><input data-f="title" maxlength="80" value="${esc(d.title)}"></label>
        ${whereHtml(d)}
        <label><small>${t('iLevel')}</small><input data-f="level" maxlength="40" value="${esc(d.level)}"></label>
        <label><small>${t('iPassageT')}</small><input data-f="passageTitle" maxlength="80" value="${esc(d.passageTitle || '')}"></label>
        <label><small>${t('iPassage')}</small><textarea data-f="passage" rows="3" maxlength="6000">${esc(d.passage || '')}</textarea></label>
      </div></section>
    <section class="pgroup aqs">${d.questions.map(qHtml).join('')}
      <button type="button" class="pbtn" data-a="addq">${icon('plus', 16)} ${t('iAddQ')}</button></section>
    <section class="pgroup"><p class="feedback bad aimp-err" aria-live="polite"></p>
      <button class="pbtn primary" data-a="publish">${d.id ? t('iSaveEdit') : t('iPublish')}</button></section></div>`;
  bindWhere(d);
  const redraw = () => { const y = scrollY; drawEditor(H); scrollTo(0, y); };
  const Q = el => d.questions[+el.dataset.q];
  // typing changes the draft without drawing again (the cursor stays)
  $$('[data-q][data-k]').forEach(el => el.addEventListener('input', () => {
    const q = Q(el), k = el.dataset.k;
    if (k === 'type') return;
    q[k] = ['number', 'points'].includes(k) ? Number(el.value) : el.value;
  }));
  $$('[data-q][data-k="type"]').forEach(el => el.onchange = () => {
    const q = Q(el); q.type = el.value;
    if (q.type === 'fields' && !q.fields.length) q.fields = [{ label: '', answer: '' }];
    redraw();
  });
  $$('[data-opt]').forEach(el => el.addEventListener('input', () => { Q(el).options[+el.dataset.opt] = el.value; }));
  $$('[data-right]').forEach(el => el.onchange = () => { Q(el).correct = +el.dataset.right; });
  $$('[data-flabel]').forEach(el => el.addEventListener('input', () => { Q(el).fields[+el.dataset.flabel].label = el.value; }));
  $$('[data-fans]').forEach(el => el.addEventListener('input', () => { Q(el).fields[+el.dataset.fans].answer = el.value; }));
  $$('[data-pic]').forEach(el => el.onchange = () => { Q(el).img = el.dataset.pic; });
  $$('[data-delopt]').forEach(el => el.onclick = () => {
    const q = Q(el), i = +el.dataset.delopt; q.options.splice(i, 1);
    if (q.correct === i) q.correct = null; else if (q.correct > i) q.correct--;
    redraw();
  });
  $$('[data-delfield]').forEach(el => el.onclick = () => { Q(el).fields.splice(+el.dataset.delfield, 1); redraw(); });
  $$('[data-a="addopt"]').forEach(el => el.onclick = () => { Q(el).options.push(''); redraw(); });
  $$('[data-a="addfield"]').forEach(el => el.onclick = () => { Q(el).fields.push({ label: '', answer: '' }); redraw(); });
  $$('[data-a="delq"]').forEach(el => el.onclick = () => { d.questions.splice(+el.dataset.q, 1); redraw(); });
  $('[data-a="addq"]').onclick = () => { d.questions.push(blankQ((d.questions.at(-1)?.number || 0) + 1)); redraw(); };
  $('[data-a="back"]').onclick = e => { if (!confirm(t('iLeave'))) { e.preventDefault(); return; } draft = null; };
  $('[data-a="publish"]').onclick = async () => {
    const err = $('.aimp-err');
    const problem = check(d);
    if (problem) { err.textContent = problem; return; }
    try {
      const test = toTest(d);
      if (d.id) await adminLib.save(d.id, test); else await adminLib.add(test);
      draft = null; H.toast(t('iDone')); H.go('#/quan-tri');
    } catch (e) { if (e.code === 'parent') H.route(); else err.textContent = H.errText(e); }   // the draft stays after the password
  };
}

function check(d) {
  if (!String(d.title || '').trim()) return t('iNeedTitle');
  for (const q of d.questions) {
    const need = what => t('iNeed', { n: q.number, what: t(what) });
    if (!q.prompt.trim()) return need('iNeedPrompt');
    if (q.type === 'choice') {
      const filled = q.options.filter(o => o.trim());
      if (filled.length < 2) return need('iNeedOpts');
      if (q.correct == null || !q.options[q.correct]?.trim()) return need('iNeedRight');
    }
    if (q.type === 'fields' && (!q.fields.length || q.fields.some(f => !f.answer.trim()))) return need('iNeedField');
  }
  return '';
}
function toTest(d) {
  return {
    grade: d.grade, subject: d.subject, term: d.term, title: d.title.trim(), level: (d.level || '').trim(),
    ...(d.passage?.trim() ? { passage: d.passage.trim(), passageTitle: (d.passageTitle || '').trim() } : {}),
    questions: d.questions.map(q => {
      const out = { number: q.number, type: q.type, prompt: q.prompt.trim(), points: q.points || 1 };
      if (q.img) out.img = q.img;
      if (q.type === 'choice') {
        // empty options are dropped; the right answer moves with them
        const keep = q.options.map((o, i) => [o.trim(), i]).filter(([o]) => o);
        out.options = keep.map(([o]) => o); out.correct = keep.findIndex(([, i]) => i === q.correct);
      }
      if (q.type === 'fields') out.fields = q.fields.map(f => ({ label: f.label.trim(), answer: f.answer.trim() }));
      if (q.type !== 'choice' && q.answer.trim()) out.answer = q.answer.trim();
      return out;
    }),
  };
}
