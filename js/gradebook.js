// A class's grade book (THIET-KE-SO-DIEM.md): #/ba-me/lop-hoc/<room>.<book>
// Two views: the grade grid (students × columns of the frame, group Σ and the total worked out live) and the frame
// (the tree of weighted groups and columns). P: the corner's page parts { head, row, group, icon }.
import { R } from './adult/paths.js';
import { books, frames, acct, shared } from './account.js';
import { proposeModal, mineHtml, shName } from './shared-tpl.js';
import { t, tr, addText } from './i18n.js';
import { walk, cols, findNode, share, total, onScale, weightSum, formula, parseCell, cellText, skills4, letter, FRAMES } from './grade-calc.js';
import { ask, askText } from './dialog.js';

addText({
  gbGrid: ['Bảng điểm', 'Grades'],
  gbFrame: ['Khung điểm', 'Frame'],
  gbFinal: ['Chốt điểm (ô trống tính 0)', 'Final (empty cells count 0)'],
  gbFinalOff: ['Đang xem tạm: ô trống chưa tính', 'Preview: empty cells not counted'],
  gbSearch: ['Tìm học sinh…', 'Find a student…'],
  gbNo: ['#', '#'],
  gbName: ['Học sinh', 'Student'],
  gbTotal: ['Tổng', 'Total'],
  gbSum: ['Σ', 'Σ'],
  gbSaving: ['Đang lưu…', 'Saving…'],
  gbSaved: ['Đã lưu', 'Saved'],
  gbBadCell: ['Điểm từ 0 đến {max}; "v" = vắng (tính 0), "m" = miễn (không tính).', 'A mark from 0 to {max}; "v" = absent (0), "m" = exempt (not counted).'],
  gbHelp: ['Gõ điểm rồi Enter (xuống dòng). "v" = vắng, "m" = miễn. Dán được cả khối từ Excel. Rê chuột vào ô Σ để xem cách tính.',
    'Type a mark, then Enter. "v" = absent, "m" = exempt. Paste a block from Excel. Hover a Σ cell to see the sum.'],
  gbCopy: ['Chép bảng (dán vào Excel)', 'Copy table (paste in Excel)'],
  gbCsv: ['Tải CSV', 'Download CSV'],
  gbCopied: ['Đã chép bảng, mở Excel và dán (Ctrl+V).', 'Copied: open Excel and paste (Ctrl+V).'],
  gbNoStudents: ['Lớp chưa có học sinh. Thêm học sinh ở mục Học sinh của lớp.', 'No students yet. Add them under Students.'],
  gbNoCols: ['Khung chưa có cột điểm. Mở Khung điểm để thêm.', 'The frame has no columns yet. Open Frame to add some.'],
  gbBookName: ['Tên sổ', 'Book name'],
  gbScale: ['Thang điểm tổng', 'Total scale'],
  gbDec: ['Số chữ số thập phân', 'Decimals'],
  gbW: ['Trọng số %', 'Weight %'],
  gbMax: ['Thang', 'Out of'],
  gbLock: ['Khoá', 'Locked'],
  gbAddCol: ['＋ Cột điểm', '＋ Column'],
  gbAddGroup: ['＋ Nhóm', '＋ Group'],
  gbAdd4: ['＋ Bài test 4 kỹ năng', '＋ 4-skill test'],
  gbNewCol: ['Cột mới', 'New column'],
  gbNewGroup: ['Nhóm mới', 'New group'],
  gbNewTest: ['Bài test', 'Test'],
  gbColName: ['Tên', 'Name'],
  gbBadMax: ['Thang của cột phải lớn hơn 0.', 'A column\'s scale must be above 0.'],
  gbFrameLocked: ['🔒 Sổ đang khoá: khung điểm không sửa được. Tắt "Khoá sổ" ở dưới để sửa.', '🔒 The book is locked: the frame cannot change. Turn off "Lock" below to edit.'],
  gbAbsent: ['vắng', 'absent'],
  gbExempt: ['miễn', 'exempt'],
  gbMaxNote: ['Đổi thang của cột không đổi các điểm đã nhập (8 trên thang 10 thành 8 trên thang mới).', 'Changing a column\'s scale keeps the typed marks as they are.'],
  gbColsN: ['{n} cột điểm', '{n} columns'],
  gbWsum: ['Tổng trọng số: {n}%', 'Weights add up to {n}%'],
  gbWwarn: ['nên đủ 100%', 'should be 100%'],
  gbTop: ['Cả học phần', 'Whole course'],
  gbSaveFrame: ['Lưu khung', 'Save the frame'],
  gbAsTpl: ['Lưu làm khung mẫu', 'Save as my frame'],
  gbAsTplAsk: ['Tên khung mẫu (dùng lại khi tạo sổ mới):', 'Name of the frame (to use again for new books):'],
  gbAsTplDone: ['Đã lưu khung mẫu "{name}". Lần sau tạo sổ, chọn nó ở ô Khung điểm.', 'Saved "{name}". Pick it under Frame when you make a new book.'],
  gbTplName: ['Tên khung mẫu', 'Frame name'],
  gbTplSub: ['Khung mẫu · {n} cột điểm · sửa ở đây không đổi các sổ đã tạo', 'My frame · {n} columns · changes here do not touch books already made'],
  gbDelTpl: ['Xoá khung mẫu', 'Delete this frame'],
  gbDelTplAsk: ['Xoá khung mẫu "{name}"? Các sổ đã tạo từ khung này vẫn giữ nguyên.', 'Delete the frame "{name}"? Books made from it stay as they are.'],
  gbTpls: ['Khung điểm mẫu của tôi', 'My grade frames'],
  gbTplsSub: ['{n} khung · lưu, sửa, dùng lại khi tạo sổ', '{n} frames · save, edit, use again for new books'],
  gbTplsLead: ['Khung mẫu chỉ có cột và trọng số, không có điểm. Tạo sổ mới thì chọn khung ở ô "Khung điểm". Sửa khung mẫu không làm đổi các sổ đã tạo.', 'A frame has the columns and weights only, no marks. Pick it under "Frame" when you make a book. Editing a frame does not change books already made.'],
  gbTplsNone: ['Chưa có khung mẫu nào. Tạo từ một khung có sẵn ở dưới, hoặc mở một sổ điểm, tab "Khung điểm", bấm "Lưu làm khung mẫu".', 'No frames yet. Start from a ready frame below, or open a grade book, tab Frame, "Save as my frame".'],
  gbTplNew: ['Tạo khung mẫu mới', 'New frame'],
  gbTplFrom: ['Bắt đầu từ', 'Start from'],
  gbTplMake: ['Tạo và sửa', 'Make and edit'],
  gbFrameSaved: ['Đã lưu khung điểm.', 'Frame saved.'],
  gbFrameDirty: ['Khung có thay đổi chưa lưu', 'Unsaved frame changes'],
  gbDelNode: ['Xoá "{name}"? Điểm đã nhập của cột này sẽ không còn tính.', 'Delete "{name}"? Its marks stop counting.'],
  gbFrameHelp: ['Mỗi nhóm chia điểm cho các phần bên trong theo trọng số (ví dụ Bài test 1: Nghe 30%, Nói 30%, Đọc 10%, Viết 20%, Từ vựng 10%). Mỗi cột có thang riêng (/10, /25…); máy quy ra % trước khi nhân trọng số.',
    'Each group shares its mark among its parts by weight (e.g. Test 1: Listening 30%, Speaking 30%, Reading 10%, Writing 20%, Vocabulary 10%). Each column has its own scale (/10, /25…); it becomes a % before the weight.'],
  gbDelBook: ['Xoá sổ điểm', 'Delete the book'],
  gbDelBookAsk: ['Xoá sổ "{name}" cùng toàn bộ điểm?', 'Delete "{name}" with all its marks?'],
  gbLetter: ['Chữ', 'Letter'],
  gbGpa: ['Hệ 4', '4-pt'],
  gbSrc: ['Lấy từ đề', 'From test'],
  gbSrcNone: ['— cô nhập tay —', '— typed by hand —'],
  gbPick: ['Lần', 'Attempt'],
  gbPickBest: ['tốt nhất', 'best'],
  gbPickLast: ['gần nhất', 'latest'],
  gbPickFirst: ['đầu tiên (trong 3 lần gần nhất)', 'first (of the last 3)'],
  gbPub: ['Công bố', 'Publish'],
  gbSrcNote: ['Cột "Lấy từ đề": điểm đề (thang 10) được quy về thang của cột. Muốn có điểm riêng Nghe / Nói / Đọc / Viết thì ra mỗi kỹ năng một đề và nối từng cột với đề của nó.',
    'A column "From test": the test mark (out of 10) is scaled to the column. For separate Listening / Speaking / Reading / Writing marks, give one test per skill and link each column to its test.'],
  gbFill: ['⤓ Lấy điểm từ đề', '⤓ Fill from tests'],
  gbAutoFilled: ['Đã tự nạp {n} điểm mới từ đề online.', '{n} new marks taken from online tests.'],
  gbSuggest: ['💡 Cột "{col}" có thể lấy điểm từ đề "{exam}".', '💡 Column "{col}" could take its marks from "{exam}".'],
  gbSuggestGo: ['Nối', 'Link'],
  gbSuggestNo: ['Bỏ qua', 'Skip'],
  gbFillOver: ['Ghi đè cả ô đã có điểm?', 'Overwrite cells that already have a mark?'],
  gbFilled: ['Đã điền {n} ô từ bài thi.', '{n} cells filled from tests.'],
  gbFillNone: ['Chưa có điểm bài thi nào để điền.', 'No test results to fill in.'],
  gbImport: ['⇪ Nhập từ Excel', '⇪ Import from Excel'],
  gbImportLead: ['Trong Excel, chọn cả bảng (có dòng tiêu đề), chép (Ctrl+C) rồi dán vào đây. Cột đầu là họ tên hoặc tên đăng nhập; tiêu đề các cột khác trùng tên cột điểm.',
    'In Excel select the table with its header row, copy and paste here. First column: full name or username; other headers: the column names.'],
  gbImportGo: ['Nhập điểm', 'Import'],
  gbImportDone: ['Đã nhập {n} ô. Không khớp: {r} dòng, {c} cột.', '{n} cells imported. Not matched: {r} rows, {c} columns.'],
  gbImportMiss: ['Không khớp: {x}', 'Not matched: {x}'],
  gbBookSet: ['Cài đặt sổ', 'Book settings'],
  gbLetters: ['Hiện điểm chữ (A, B+, …) và thang 4', 'Show letter grades and the 4-point scale'],
  gbPubAll: ['Công bố cả sổ (học sinh và phụ huynh thấy mọi cột và điểm tổng)', 'Publish the whole book (students and parents see every column and the total)'],
  gbPubNote: ['Chỉ công bố một cột: tick "Công bố" ở cột đó. Học sinh / phụ huynh xem ở mục Điểm của con.', 'To publish one column, tick "Publish" on it. Students / parents see it under Parents\' Corner → Marks.'],
  gbLockAll: ['Khoá sổ (không sửa điểm được nữa)', 'Lock the book (marks can no longer change)'],
  gbLockedNote: ['🔒 Sổ đã khoá. Mở khoá ở Khung điểm → Cài đặt sổ.', '🔒 The book is locked. Unlock it under Frame → Book settings.'],
  gbPubOn: ['📢 Đang công bố', '📢 Published'],
  gbMine: ['📒 Điểm của con', '📒 Marks'],
  gbMineSub: ['Điểm thầy cô đã công bố', 'Marks the teacher has published'],
  gbPrelim: ['tạm tính, cô chưa chốt điểm', 'provisional: not final yet'],
  gbMineNone: ['Thầy cô chưa công bố điểm nào.', 'No marks published yet.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const plain = v => String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const nid = () => 'n' + Math.random().toString(36).slice(2, 8);
const num = v => (v == null ? '' : String(v).replace('.', ','));
const closed = new Set();       // groups folded in the grid (this device only)

// tpl: one of the teacher's own frames (#/ba-me/lop-hoc/khung.<id>): the frame editor alone, no marks
export async function renderBook(H, P, roomId, bookId, tpl = false) {
  const base = tpl ? `${R.frames}.${bookId}` : `${R.rooms}/${roomId}.${bookId}`;
  const back = tpl ? R.frames : `${R.rooms}/${roomId}`;
  if (!tpl) try { sessionStorage.setItem('rmTab', 'diem'); } catch { /* ignore */ }
  H.app.innerHTML = `<div class="ppage gb-page">${P.head({ back, title: '…' })}<p class="pempty">…</p></div>`;
  let d;
  try { d = tpl ? { book: (await frames.get(bookId)).frame, students: [], scores: {} } : await books.get(bookId); } catch (e) { return e.code === 'parent' ? H.route() : (H.toast(H.errText(e)), H.go(back)); }
  if (location.hash !== base) return;
  let book = d.book, frame = structuredClone(d.book), dirty = false, view = tpl ? 'frame' : 'grid', query = '', importOpen = false;
  let ex = { exams: [], results: {} };
  // the class's online test results: marks of linked columns come in by themselves (empty cells only), and a column with
  // no test whose name matches a test is suggested
  const skipped = new Set();
  if (!tpl) books.exams(bookId).then(async r => { ex = r; if (await fillFromTests(true)) return; if (location.hash === base && !(view === 'frame' && dirty)) draw(); }).catch(() => {});
  const key2 = v => plain(v).replace(/[^a-z0-9]+/g, ' ').trim();
  const suggestions = () => {
    if (book.locked) return [];
    const used = new Set(cols(book).map(c => c.src?.exam).filter(Boolean)), out = [];
    for (const c of cols(book)) {
      if (c.src || c.locked || skipped.has(c.id)) continue;
      const k = key2(c.name); if (k.length < 4) continue;
      const e = ex.exams.find(x => !used.has(x.id) && (key2(x.name) === k || key2(x.name).includes(k) || k.includes(key2(x.name))));
      if (e) { out.push({ c, e }); used.add(e.id); }
    }
    return out.slice(0, 5);
  };
  const students = d.students.sort((a, b) => (a.fullName || a.name).split(' ').pop().localeCompare((b.fullName || b.name).split(' ').pop(), 'vi')
    || (a.fullName || a.name).localeCompare(b.fullName || b.name, 'vi'));
  const scores = d.scores;          // kid → col → { v, m, n }
  const queue = new Map();          // `${kid}|${col}` → change waiting to be sent
  let timer = null;

  // ── the grid ──
  // the columns as shown: a column, or a group's Σ (a folded group shows only its Σ), then the total
  const leaves = (all = false) => {
    const out = [];
    const go = n => {
      if (n.kind === 'col') return out.push({ t: 'col', n });
      if (closed.has(n.id) && !all) return out.push({ t: 'sum', n, folded: true });
      (n.items || []).forEach(go); out.push({ t: 'sum', n });
    };
    book.items.forEach(go);
    return out;
  };
  const headRows = () => {
    const depthOf = (n, dd) => n.kind === 'col' || closed.has(n.id) ? dd : Math.max(dd + 1, ...(n.items || []).map(c => depthOf(c, dd + 1)));
    const H2 = Math.max(0, ...book.items.map(n => depthOf(n, 0))) + 1;
    const rows = Array.from({ length: H2 }, () => []);
    let pos = 0;
    const span = n => n.kind === 'col' || closed.has(n.id) ? 1 : (n.items || []).reduce((a, c) => a + span(c), 0) + 1;
    const place = (n, dd) => {
      const wtxt = `<small>${num(n.w)}%</small>`;
      if (n.kind === 'col') { rows[dd].push({ pos: pos++, html: `<th rowspan="${H2 - dd}" class="gb-col ${n.locked ? 'locked' : ''}" title="${esc(n.name)}"><span>${esc(n.name)}</span><small>/${num(n.max)} · ${num(n.w)}%${n.locked ? ' 🔒' : ''}${n.src ? ' 🔗' : ''}${n.pub && !book.pub ? ' 📢' : ''}</small></th>` }); return; }
      if (closed.has(n.id)) { rows[dd].push({ pos: pos++, html: `<th rowspan="${H2 - dd}" class="gb-grp folded"><button class="gb-fold" data-fold="${n.id}">▸ ${esc(n.name)}</button>${wtxt}</th>` }); return; }
      const start = pos;
      rows[dd].push({ pos: start, html: `<th colspan="${span(n)}" class="gb-grp"><button class="gb-fold" data-fold="${n.id}">▾ ${esc(n.name)}</button>${wtxt}</th>` });
      (n.items || []).forEach(c => place(c, dd + 1));
      rows[dd + 1].push({ pos: pos++, html: `<th rowspan="${H2 - dd - 1}" class="gb-sumh" title="${esc(n.name)}">Σ</th>` });
    };
    book.items.forEach(n => place(n, 0));
    const lead = `<th rowspan="${H2}" class="gb-no">#</th><th rowspan="${H2}" class="gb-name">${t('gbName')}</th>`;
    const tail = `<th rowspan="${H2}" class="gb-total">${t('gbTotal')}<small>/${num(book.scale)}</small></th>${book.letters ? `<th rowspan="${H2}" class="gb-total">${t('gbLetter')}</th><th rowspan="${H2}" class="gb-total">${t('gbGpa')}</th>` : ''}`;
    return rows.map((r, i) => `<tr>${i === 0 ? lead : ''}${r.sort((a, b) => a.pos - b.pos).map(c => c.html).join('')}${i === 0 ? tail : ''}</tr>`).join('');
  };
  const sumCell = (n, sc) => {
    const p = share(n, sc, !!book.final);
    return `<td class="gb-sum" data-sum="${n.id}" title="${esc(formula(book, n, sc))}">${num(onScale(book, p))}</td>`;
  };
  const totalCells = sc => {
    const m10 = onScale({ ...book, scale: 10, decimals: 1 }, total(book, sc)), tt = onScale(book, total(book, sc)), L = letter(m10);
    return `<td class="gb-tot" data-tot>${num(tt)}</td>${book.letters ? `<td class="gb-tot" data-let>${L ? L.letter : ''}</td><td class="gb-tot" data-gpa>${L ? num(L.gpa) : ''}</td>` : ''}`;
  };
  const rowHtml = (k, i, lv) => {
    const sc = scores[k.id] || {};
    return `<tr data-kid="${k.id}" data-s="${esc(plain(`${k.fullName} ${k.name} ${k.username}`))}">
      <td class="gb-no">${i + 1}</td>
      <td class="gb-name"><b>${esc(k.fullName || k.name)}</b>${k.fullName && k.fullName !== k.name ? `<small>${esc(k.name)}</small>` : ''}</td>
      ${lv.map(l => l.t === 'col'
        ? `<td class="gb-cell ${sc[l.n.id]?.m ? 'mk-' + sc[l.n.id].m : ''}"><input class="gb-in" data-c="${l.n.id}" value="${esc(cellText(sc[l.n.id]))}" ${l.n.locked || book.locked ? 'disabled' : ''} inputmode="decimal" autocomplete="off" aria-label="${esc(`${k.name} · ${l.n.name}`)}"></td>`
        : sumCell(l.n, sc)).join('')}
      ${totalCells(sc)}</tr>`;
  };
  const gridHtml = () => {
    const lv = leaves();
    if (!students.length) return `<p class="pempty">${t('gbNoStudents')}</p>`;
    if (!cols(book).length) return `<p class="pempty">${t('gbNoCols')}</p>`;
    return `<div class="gb-bar">
        <input class="rg-q gb-q" type="search" placeholder="${t('gbSearch')}" value="${esc(query)}">
        <label class="gb-final"><input type="checkbox" data-act="final" aria-label="${t('gbFinal')}" ${book.final ? 'checked' : ''} ${book.locked ? 'disabled' : ''}> ${t('gbFinal')}</label>
        <span class="grow"></span><span class="gb-state rg-hint"></span>
        ${book.locked ? '' : `${cols(book).some(c => c.src) ? `<button class="pbtn sm" data-act="fill">${t('gbFill')}</button>` : ''}<button class="pbtn sm" data-act="import">${t('gbImport')}</button>`}
        <button class="pbtn sm" data-act="copy">${t('gbCopy')}</button><button class="pbtn sm" data-act="csv">${t('gbCsv')}</button></div>
      ${book.locked ? `<p class="pnote-s gb-locked">${t('gbLockedNote')}</p>` : ''}${book.pub ? `<p class="pnote-s">${t('gbPubOn')}</p>` : ''}
      ${suggestions().map(({ c, e }) => `<div class="pnote-s gb-sug"><span>${t('gbSuggest', { col: esc(c.name), exam: esc(e.name) })}</span>
        <button class="pbtn sm primary" data-link="${esc(c.id)}" data-exam="${esc(e.id)}">${t('gbSuggestGo')}</button><button class="pbtn sm" data-skip="${esc(c.id)}">${t('gbSuggestNo')}</button></div>`).join('')}
      ${importOpen && !book.locked ? `<div class="gb-import"><p class="pnote-s">${t('gbImportLead')}</p><textarea id="gb-paste" rows="6" spellcheck="false"></textarea>
        <div class="pw-line"><span class="gb-imiss rg-hint"></span><span class="grow"></span><button class="pbtn" data-act="import">✕</button><button class="pbtn primary" data-act="importgo">${t('gbImportGo')}</button></div></div>` : ''}
      ${book.final ? '' : `<p class="pnote-s">ⓘ ${t('gbFinalOff')}</p>`}
      <div class="gb-wrap"><table class="gb"><thead>${headRows()}</thead><tbody>${students.map((k, i) => rowHtml(k, i, lv)).join('')}</tbody></table></div>
      <p class="pnote-s">${t('gbHelp')}</p>`;
  };

  // ── the frame ──
  const nodeHtml = (n, dd) => {
    const g = n.kind === 'group';
    const ws = g ? weightSum(n.items) : 0;
    return `<div class="gf-node ${g ? 'grp' : ''}" data-id="${n.id}" style="--d:${dd}">
      <div class="gf-line">
        <span class="gf-ico">${g ? '📁' : '✏️'}</span>
        <input class="gf-name" data-f="name" maxlength="60" value="${esc(n.name)}" aria-label="${t('gbColName')}">
        <label class="gf-num"><small>${t('gbW')}</small><input data-f="w" type="number" min="0" max="1000" step="any" value="${n.w}"></label>
        ${g ? '' : `<label class="gf-num"><small>${t('gbMax')}</small><input data-f="max" type="number" min="0.01" max="1000" step="any" value="${n.max}"></label>
          <label class="gf-lock"><input type="checkbox" data-f="locked" ${n.locked ? 'checked' : ''}> ${t('gbLock')}</label>
          <label class="gf-lock"><input type="checkbox" data-f="pub" ${n.pub ? 'checked' : ''}> ${t('gbPub')}</label>
          <label class="gf-num gf-src"><small>${t('gbSrc')}</small><select data-f="src"><option value="">${t('gbSrcNone')}</option>
            ${[...ex.exams, ...(n.src && !ex.exams.some(e => e.id === n.src.exam) ? [{ id: n.src.exam, name: n.src.exam, n: 0 }] : [])].map(e => `<option value="${esc(e.id)}" ${n.src?.exam === e.id ? 'selected' : ''}>${esc(e.name)} (${e.n})</option>`).join('')}</select></label>
          ${n.src ? `<label class="gf-num"><small>${t('gbPick')}</small><select data-f="pick">${[['best', t('gbPickBest')], ['last', t('gbPickLast')], ['first', t('gbPickFirst')]].map(([k, l]) => `<option value="${k}" ${n.src.pick === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}`}
        <span class="gf-tools"><button class="pbtn sm" data-mv="-1" aria-label="↑">↑</button><button class="pbtn sm" data-mv="1" aria-label="↓">↓</button><button class="pbtn sm danger" data-del aria-label="✕">✕</button></span>
      </div>
      ${g ? `<div class="gf-kids">${(n.items || []).map(c => nodeHtml(c, dd + 1)).join('')}
        <div class="gf-add" style="--d:${dd + 1}"><span class="gf-ws ${Math.abs(ws - 100) > 0.001 ? 'warn' : ''}">${t('gbWsum', { n: num(ws) })}${Math.abs(ws - 100) > 0.001 ? ` · ⚠ ${t('gbWwarn')}` : ''}</span>
          <button class="pbtn sm" data-add="col">${t('gbAddCol')}</button><button class="pbtn sm" data-add="group">${t('gbAddGroup')}</button><button class="pbtn sm" data-add="test">${t('gbAdd4')}</button></div></div>` : ''}
    </div>`;
  };
  const frameHtml = () => {
    const ws = weightSum(frame.items);
    return `<p class="pnote-s">${t('gbFrameHelp')} ${t('gbMaxNote')}</p>
    <section class="pgroup"><div class="plist pad gf-book">
      <label class="pset col"><b>${t(tpl ? 'gbTplName' : 'gbBookName')}</b><input data-b="name" maxlength="60" value="${esc(frame.name)}" ${book.locked ? "disabled" : ""}></label>
      <div class="pw-line"><label class="gf-num"><small>${t('gbScale')}</small><input data-b="scale" type="number" min="1" max="100" value="${frame.scale}" ${book.locked ? "disabled" : ""}></label>
        <label class="gf-num"><small>${t('gbDec')}</small><input data-b="decimals" type="number" min="0" max="2" value="${frame.decimals}" ${book.locked ? "disabled" : ""}></label></div>
    </div></section>
    <section class="pgroup"><h2>${t('gbBookSet')}</h2><div class="plist pad">
      ${[['letters', t('gbLetters')], ['pub', t('gbPubAll')], ...(tpl ? [] : [['locked', t('gbLockAll')]])].map(([k, l]) =>
        `<label class="pset"><span class="prow-t"><b>${l}</b></span><input type="checkbox" class="sw" role="switch" data-bk="${k}" ${frame[k] ? 'checked' : ''}></label>`).join('')}
      <small class="muted">${t('gbPubNote')}</small><small class="muted">${t('gbSrcNote')}</small>
    </div></section>
    ${book.locked ? `<p class="pnote-s gb-locked">${t('gbFrameLocked')}</p>` : ''}
    <fieldset class="gf-fs" ${book.locked ? 'disabled' : ''}>
    <section class="pgroup"><h2>${t('gbFrame')}</h2><div class="plist pad gf-tree" data-id="">
      ${frame.items.map(n => nodeHtml(n, 0)).join('')}
      <div class="gf-add" style="--d:0"><span class="gf-ws ${Math.abs(ws - 100) > 0.001 ? 'warn' : ''}">${t('gbTop')} · ${t('gbWsum', { n: num(ws) })}${Math.abs(ws - 100) > 0.001 ? ` · ⚠ ${t('gbWwarn')}` : ''}</span>
        <button class="pbtn sm" data-add="col">${t('gbAddCol')}</button><button class="pbtn sm" data-add="group">${t('gbAddGroup')}</button><button class="pbtn sm" data-add="test">${t('gbAdd4')}</button></div>
    </div></section>
    </fieldset>
    <div class="pw-line sa-go"><span class="rg-hint">${dirty ? t('gbFrameDirty') : ''}</span><span class="grow"></span>${tpl ? '' : `<button class="pbtn" data-act="astpl">${t('gbAsTpl')}</button>`}<button class="pbtn primary" data-act="saveframe" ${dirty ? '' : 'disabled'}>${t('gbSaveFrame')}</button></div>
    <section class="pgroup danger"><h2>${t(tpl ? 'gbDelTpl' : 'gbDelBook')}</h2><div class="plist pad"><button class="pbtn danger" data-act="delbook">${t(tpl ? 'gbDelTpl' : 'gbDelBook')}</button></div></section>`;
  };

  const draw = () => {
    if (location.hash !== base) return;
    if (tpl) {
      H.app.innerHTML = `<div class="ppage gb-page">${P.head({ back, title: `🧩 ${esc(book.name)}`, sub: t('gbTplSub', { n: cols(book).length }) })}${frameHtml()}</div>`;
      return;
    }
    H.app.innerHTML = `<div class="ppage gb-page">
      ${P.head({ back, title: `📒 ${esc(book.name)}`, sub: `${students.length} · ${t('gbColsN', { n: cols(book).length })}` })}
      <div class="rm-tabs" role="tablist">${[['grid', t('gbGrid')], ['frame', t('gbFrame') + (dirty ? ' •' : '')]].map(([k, l]) =>
        `<button class="rm-tab ${view === k ? 'on' : ''}" data-view="${k}" role="tab" aria-selected="${view === k}">${l}</button>`).join('')}</div>
      ${view === 'grid' ? gridHtml() : frameHtml()}</div>`;
    if (view === 'grid') filter();
  };
  const filter = () => { const q = plain(query.trim()); $$('tr[data-s]').forEach(tr => { tr.hidden = !!q && !tr.dataset.s.includes(q); }); };
  const state = txt => { const el = $('.gb-state'); if (el) el.textContent = txt; };

  // one student's line again (sums and total) after a mark changes
  const refreshRow = kid => {
    const tr = $(`tr[data-kid="${kid}"]`); if (!tr) return;
    const sc = scores[kid] || {};
    $$('[data-sum]', tr).forEach(td => { const n = findNode(book, td.dataset.sum); const p = share(n, sc, !!book.final); td.textContent = num(onScale(book, p)); td.title = formula(book, n, sc); });
    const tt = total(book, sc), L = letter(onScale({ ...book, scale: 10, decimals: 1 }, tt));
    $('[data-tot]', tr).textContent = num(onScale(book, tt));
    if ($('[data-let]', tr)) { $('[data-let]', tr).textContent = L ? L.letter : ''; $('[data-gpa]', tr).textContent = L ? num(L.gpa) : ''; }
  };
  const send = async () => {
    timer = null;
    if (!queue.size) return;
    const changes = [...queue.values()]; queue.clear();
    state(t('gbSaving'));
    try {
      const r = await books.scores(bookId, changes);
      if (r.bad?.length) H.toast(H.errText({ code: r.bad[0].error }));
      state(t('gbSaved'));
    } catch (e) { changes.forEach(c => queue.set(`${c.kid}|${c.col}`, c)); state(''); H.toast(H.errText(e)); timer = setTimeout(send, 4000); }
  };
  // a typed cell: check, keep, show, send soon
  const setCell = (input, text, quiet = false) => {
    const kid = +input.closest('tr').dataset.kid, col = findNode(book, input.dataset.c);
    const r = parseCell(text, col.max);
    input.closest('td').classList.toggle('bad', !!r.error);
    if (r.error) { if (!quiet) H.toast(t('gbBadCell', { max: num(col.max) })); return false; }
    const old = scores[kid]?.[col.id];
    const cell = { v: r.v, m: r.m, n: old?.n || '' };
    (scores[kid] ||= {})[col.id] = cell;
    if (cell.v == null && !cell.m) delete scores[kid][col.id];
    input.value = cellText(cell);
    input.closest('td').className = `gb-cell ${cell.m ? 'mk-' + cell.m : ''}`;
    queue.set(`${kid}|${col.id}`, { kid, col: col.id, v: cell.v, m: cell.m, n: cell.n });
    refreshRow(kid);
    clearTimeout(timer); timer = setTimeout(send, 600);
    return true;
  };
  const move = (input, dRow, dCol = 0) => {
    const rows = $$('tbody tr[data-kid]').filter(tr => !tr.hidden);
    const ri = rows.indexOf(input.closest('tr')), ins = $$('.gb-in', rows[ri]), ci = ins.indexOf(input);
    const tr = rows[ri + dRow]; if (!tr) return;
    const target = $$('.gb-in', tr)[ci + dCol]; if (target) { target.focus(); target.select(); }
  };

  draw();
  const onLeave = () => {
    if (location.hash === base) return;
    window.removeEventListener('hashchange', onLeave);
    if (dirty) saveFrame({ ...frame });   // its own toast says it was saved
  };
  window.addEventListener('hashchange', onLeave);
  H.app.oninput = e => {
    const el = e.target;
    if (el.classList.contains('gb-q')) { query = el.value; return filter(); }
    // the frame: typing changes the copy being edited
    if (view === 'frame') {
      if (el.dataset.b) { frame[el.dataset.b] = el.dataset.b === 'name' ? el.value : Number(el.value); }
      else if (el.dataset.f && ['name', 'w', 'max'].includes(el.dataset.f)) { const n = findNode(frame, el.closest('[data-id]').dataset.id); n[el.dataset.f] = el.dataset.f === 'name' ? el.value : Number(el.value); }
      if (!dirty) { dirty = true; $('[data-act="saveframe"]').disabled = false; $('.sa-go .rg-hint').textContent = t('gbFrameDirty'); }
    }
  };
  H.app.onchange = e => {
    const el = e.target;
    if (el.classList.contains('gb-in')) return setCell(el, el.value);
    if (el.dataset.act === 'final') { book.final = el.checked; frame.final = el.checked; saveFrame(book, true); return draw(); }
    if (view === 'frame' && (el.dataset.f === 'locked' || el.dataset.f === 'pub')) { findNode(frame, el.closest('[data-id]').dataset.id)[el.dataset.f] = el.checked; dirty = true; return draw(); }
    if (view === 'frame' && el.dataset.f === 'src') { const n = findNode(frame, el.closest('[data-id]').dataset.id); if (el.value) n.src = { exam: el.value, pick: n.src?.pick || 'best' }; else delete n.src; dirty = true; return draw(); }
    if (view === 'frame' && el.dataset.f === 'pick') { findNode(frame, el.closest('[data-id]').dataset.id).src.pick = el.value; dirty = true; return draw(); }
    if (view === 'frame' && el.dataset.bk) {
      frame[el.dataset.bk] = el.checked; dirty = true;
      if (el.dataset.bk === 'locked') { saveFrame({ ...frame }).then(() => draw()); return; }   // the lock takes effect at once
      return draw();
    }
    if (view === 'frame' && (el.dataset.f === 'w' || el.dataset.b)) draw();   // the weight sums
  };
  H.app.onkeydown = e => {
    const el = e.target;
    if (!el.classList?.contains('gb-in')) return;
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); if (setCell(el, el.value) !== false) move(el, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (setCell(el, el.value) !== false) move(el, -1); }
    else if (e.key === 'Escape') { el.value = cellText(scores[el.closest('tr').dataset.kid]?.[el.dataset.c]); el.closest('td').classList.remove('bad'); el.blur(); }
  };
  // a block pasted from Excel: rows down, columns across, from this cell
  H.app.onpaste = e => {
    const el = e.target;
    if (!el.classList?.contains('gb-in')) return;
    const txt = e.clipboardData?.getData('text') || '';
    if (!/[\t\n]/.test(txt.trim())) return;
    e.preventDefault();
    const grid = txt.replace(/\r/g, '').replace(/\n$/, '').split('\n').map(r => r.split('\t'));
    const rows = $$('tbody tr[data-kid]').filter(tr => !tr.hidden), ri = rows.indexOf(el.closest('tr')), ci = $$('.gb-in', rows[ri]).indexOf(el);
    let bad = 0;
    grid.forEach((line, dr) => line.forEach((cell, dc) => {
      const target = rows[ri + dr] && $$('.gb-in', rows[ri + dr])[ci + dc];
      if (target && !target.disabled && setCell(target, cell, true) === false) bad++;
    }));
    if (bad) H.toast(t('gbBadCell', { max: '…' }));
  };

  // ── the frame: save, add, move, delete ──
  async function saveFrame(b, quiet) {
    if (cols(b).some(c => !(Number(c.max) > 0))) { H.toast(t('gbBadMax')); return false; }
    try {
      const r = tpl ? await frames.save(bookId, b) : await books.save(bookId, b);
      book = tpl ? r.frame : r.book;
      if (!quiet) { frame = structuredClone(book); dirty = false; H.toast(t('gbFrameSaved')); }
      return true;
    } catch (e) { H.toast(H.errText(e)); return false; }
  }
  const parentOf = id => {
    if (!id) return frame;
    let f = null; walk(frame.items, n => { if (n.id === id) f = n; }); return f;
  };
  const listOf = id => { let f = frame.items; walk(frame.items, n => { if (n.kind === 'group' && n.items.some(c => c.id === id)) f = n.items; }); return f; };
  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) {
      if (view === 'frame' && b.dataset.view === 'grid' && dirty && !(await saveFrame({ ...frame }))) return;
      view = b.dataset.view; if (view === 'frame' && !dirty) frame = structuredClone(book); return draw();
    }
    if (b.dataset.skip) { skipped.add(b.dataset.skip); return draw(); }
    if (b.dataset.link) {
      try { book = (await books.link(bookId, b.dataset.link, b.dataset.exam)).book; if (!dirty) frame = structuredClone(book); }
      catch (er) { return H.toast(H.errText(er)); }
      if (!(await fillFromTests(true))) draw();
      return;
    }
    if (b.dataset.fold) { if (closed.has(b.dataset.fold)) closed.delete(b.dataset.fold); else closed.add(b.dataset.fold); return draw(); }
    if (b.dataset.act === 'copy' || b.dataset.act === 'csv') return exportTable(b.dataset.act);
    if (b.dataset.act === 'import') { importOpen = !importOpen; draw(); return $('#gb-paste')?.focus(); }
    if (b.dataset.act === 'importgo') return importTable($('#gb-paste').value);
    if (b.dataset.act === 'fill') return fillFromTests();
    if (b.dataset.act === 'saveframe') { if (await saveFrame({ ...frame })) draw(); return; }
    if (b.dataset.act === 'astpl') {
      if (cols(frame).some(c => !(Number(c.max) > 0))) return H.toast(t('gbBadMax'));
      const name = (await askText(t('gbAsTplAsk'), frame.name || book.name));
      if (!name || !name.trim()) return;
      try { await frames.add(name.trim(), { ...frame }); H.toast(t('gbAsTplDone', { name: name.trim() })); } catch (er) { H.toast(H.errText(er)); }
      return;
    }
    if (b.dataset.act === 'delbook') {
      if (!(await ask(t(tpl ? 'gbDelTplAsk' : 'gbDelBookAsk', { name: book.name })))) return;
      try { await (tpl ? frames.remove(bookId) : books.remove(bookId)); H.go(back); } catch (er) { H.toast(H.errText(er)); }
      return;
    }
    if (b.dataset.add) {
      const host = parentOf(b.closest('[data-id]')?.dataset.id || '');
      const list = host === frame ? frame.items : host.items;
      const kind = b.dataset.add;
      list.push(kind === 'col' ? { id: nid(), name: t('gbNewCol'), w: 10, kind: 'col', max: 10 }
        : kind === 'group' ? { id: nid(), name: t('gbNewGroup'), w: 10, kind: 'group', items: [], open: true }
        : (() => { const p = nid(); const g = skills4(p, `${t('gbNewTest')} ${list.filter(x => x.kind === 'group').length + 1}`); g.w = 10; return g; })());
      dirty = true; return draw();
    }
    const node = b.closest('[data-id]'); if (!node || !node.dataset.id) return;
    const id = node.dataset.id, list = listOf(id), i = list.findIndex(n => n.id === id);
    if (b.dataset.mv) { const j = i + +b.dataset.mv; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; dirty = true; return draw(); }
    if (b.dataset.del != null) { if (!(await ask(t('gbDelNode', { name: list[i].name })))) return; list.splice(i, 1); dirty = true; return draw(); }
  };

  // ── step 2: marks from the class's tests (score /10 → the column's scale) ──
  // auto: on opening the book (no question, empty cells only, quiet when nothing new); true when something was filled
  async function fillFromTests(auto = false) {
    if (book.locked) return false;
    if (!auto) try { ex = await books.exams(bookId); } catch (e) { H.toast(H.errText(e)); return false; }
    const linked = cols(book).filter(c => c.src && !c.locked);
    const has = (kid, c) => { const s2 = scores[kid]?.[c.id]; return s2 && (s2.m || typeof s2.v === 'number'); };
    const over = !auto && linked.some(c => students.some(k => has(k.id, c) && ex.results[k.id]?.[c.src.exam])) && (await ask(t('gbFillOver')));
    let n = 0;
    for (const c of linked) for (const k of students) {
      const r = ex.results[k.id]?.[c.src.exam];
      if (!r || (has(k.id, c) && !over)) continue;
      const v = Math.round(((r[c.src.pick] ?? r.best) / 10) * c.max * 100) / 100;
      (scores[k.id] ||= {})[c.id] = { v, m: '', n: scores[k.id][c.id]?.n || '' };
      queue.set(`${k.id}|${c.id}`, { kid: k.id, col: c.id, v, m: '', n: scores[k.id][c.id].n });
      n++;
    }
    if (!n) { if (!auto) H.toast(t('gbFillNone')); return false; }
    await send(); if (location.hash === base && !(view === 'frame' && dirty)) draw(); H.toast(t(auto ? 'gbAutoFilled' : 'gbFilled', { n }));
    return true;
  }
  // ── step 2: a table pasted from Excel: header row = column names, first column = full name / username / display name ──
  function importTable(txt) {
    const rows = String(txt || '').replace(/\r/g, '').split('\n').filter(r => r.trim()).map(r => r.split('\t'));
    if (rows.length < 2) return;
    const key = v => plain(String(v || '').replace(/\(.*\)\s*$/, '')).replace(/[^a-z0-9]+/g, ' ').trim();
    const all = cols(book);
    const pathKey = c => { let path = ''; walk(book.items, (n, dd, par) => { if (n.id === c.id) path = `${par ? par.name + ' ' : ''}${n.name}`; }); return key(path); };
    // a header names a column by its name, or 'group › name' as the export writes it
    const head = rows[0].map(h => { const k = key(String(h).split('›').slice(-2).join(' ')), k1 = key(String(h).split('›').pop());
      return all.find(c => pathKey(c) === k) || all.find(c => key(c.name) === k1) || null; });
    const who = v => { const k = key(v); return k && students.find(s2 => [s2.fullName, s2.username, s2.name].some(x => x && key(x) === k)); };
    let n = 0, missR = [], missC = rows[0].filter((h, i) => i && !head[i] && String(h).trim() && !/^(#|stt|ho ten|ten|tong|σ)/.test(key(h)) && !/^Σ/.test(h) && ![t('gbLetter'), t('gbGpa'), t('gbTotal'), 'chu', 'he 4', 'letter', '4 pt'].some(x => key(x) === key(h)));
    for (const r of rows.slice(1)) {
      const k = who(r[0]) || who(r[1]) || who(r[2]) || who(r[3]);
      if (!k) { if (r.join('').trim()) missR.push(r.find(x => x && !/^\s*\d+\s*$/.test(x))?.trim() || r[0]); continue; }
      r.forEach((cell, i) => {
        const c = head[i]; if (!c || c.locked) return;
        const pc = parseCell(cell, c.max); if (pc.error || (pc.v == null && !pc.m)) return;
        const cell2 = { v: pc.v, m: pc.m, n: scores[k.id]?.[c.id]?.n || '' };
        (scores[k.id] ||= {})[c.id] = cell2;
        queue.set(`${k.id}|${c.id}`, { kid: k.id, col: c.id, ...cell2 });
        n++;
      });
    }
    send().then(() => {
      importOpen = !!(missR.length || missC.length) && !n;
      draw();
      H.toast(t('gbImportDone', { n, r: missR.length, c: missC.length }));
      if (missR.length || missC.length) { const el = $('.gb-state'); if (el) el.textContent = t('gbImportMiss', { x: [...missR, ...missC].slice(0, 8).join(', ') }); }
    });
  }

  // ── to Excel: a tab-separated copy, or a CSV file (Vietnamese Excel: ';' between cells, ',' for decimals) ──
  function exportTable(how) {
    const lv = leaves(true);
    const pathOf = n => { const names = []; const find = (items, trail) => { for (const x of items) { const t2 = [...trail, x.name]; if (x.id === n.id) { names.push(...t2); return true; } if (x.kind === 'group' && find(x.items, t2)) return true; } return false; }; find(book.items, []); return names.join(' › '); };
    const head = ['#', t('saFull'), t('saNick'), t('saUser'), ...lv.map(l => l.t === 'col' ? `${pathOf(l.n)} (/${num(l.n.max)}, ${num(l.n.w)}%)` : `Σ ${pathOf(l.n)}`), `${t('gbTotal')} /${book.scale}`, ...(book.letters ? [t('gbLetter'), t('gbGpa')] : [])];
    const rows = students.map((k, i) => {
      const sc = scores[k.id] || {}, tt = total(book, sc), L = letter(onScale({ ...book, scale: 10, decimals: 1 }, tt));
      return [i + 1, k.fullName || k.name, k.name, k.username, ...lv.map(l => l.t === 'col' ? cellText(sc[l.n.id]) : num(onScale(book, share(l.n, sc, !!book.final)))), num(onScale(book, tt)), ...(book.letters ? [L?.letter || '', L ? num(L.gpa) : ''] : [])];
    });
    if (how === 'copy') {
      const tsv = [head, ...rows].map(r => r.join('\t')).join('\n');
      navigator.clipboard.writeText(tsv).then(() => H.toast(t('gbCopied')), () => H.toast(t('gbCopied')));
      return;
    }
    const q2 = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = '﻿' + [head, ...rows].map(r => r.map(q2).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `${plain(book.name).replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.append(a); a.click(); a.remove();
  }
}

// ── the teacher's own frames (#/ba-me/lop-hoc/khung): the list, and a new one from a ready frame ──
export async function renderFrames(H, P) {
  const HASH = R.frames;
  H.app.innerHTML = `<div class="ppage">${P.head({ back: R.home, title: t('gbTpls') })}<p class="pempty">…</p></div>`;
  let list, from, props;
  try { [list, from, props] = await Promise.all([frames.list().then(r => r.frames), shared.list('frame').then(r => r.list), shared.mine().then(r => r.list).catch(() => [])]); }
  catch (e) { return e.code === 'parent' ? H.route() : H.toast(H.errText(e)); }
  if (location.hash !== HASH) return;
  H.app.innerHTML = `<div class="ppage">${P.head({ back: R.home, title: t('gbTpls') })}
    <p class="pnote-s">${t('gbTplsLead')}</p>
    ${list.length ? `<section class="pgroup"><div class="plist">${list.map(f => `<div class="prow"><a class="prow-t grow" href="${HASH}.${f.id}"><b>🧩 ${esc(f.name)}</b><small>${t('gbCols', { n: f.cols })}</small></a>
      <button class="pbtn sm" data-propose="${f.id}" data-name="${esc(f.name)}">📤 ${t('shPropose')}</button></div>`).join('')}</div></section>`
      : `<p class="pnote-s">${t('gbTplsNone')}</p>`}
    ${mineHtml(props, 'frame')}
    <form class="gf-new"><section class="pgroup"><h2>${t('gbTplNew')}</h2><div class="plist pad">
      <label class="pset col"><b>${t('gbTplName')}</b><input id="gf-name" maxlength="60" required></label>
      <label class="pset col"><b>${t('gbTplFrom')}</b><select id="gf-from">${from.map(f => `<option value="${esc(f.id)}">${esc(shName(f))}${f.author ? ` · ${esc(f.author)}` : ''}</option>`).join('')}</select></label>
      <div class="pw-line"><span class="grow"></span><button class="pbtn primary">${t('gbTplMake')}</button></div></div></section></form></div>`;
  document.querySelectorAll('[data-propose]').forEach(b => b.onclick = () => proposeModal(H, 'frame', b.dataset.propose, b.dataset.name, () => renderFrames(H, P)));
  $('.gf-new').onsubmit = async e => {
    e.preventDefault();
    const name = $('#gf-name').value.trim(); if (!name) return;
    const btn = $('.gf-new .primary'); btn.disabled = true;
    try { const r = await frames.add(name, null, $('#gf-from').value); H.go(`${HASH}.${r.frame.id}`); }
    catch (er) { btn.disabled = false; H.toast(H.errText(er)); }
  };
}

// ── step 3: a family / a student sees the published marks (#/ba-me/diem) ──
export async function renderMyGrades(H, P) {
  H.app.innerHTML = `<div class="ppage">${P.head({ back: '#/ba-me', title: t('gbMine') })}<p class="pempty">…</p></div>`;
  let d;
  try { d = await books.mine(); } catch (e) { return e.code === 'parent' ? H.route() : H.toast(H.errText(e)); }
  if (location.hash !== '#/ba-me/diem') return;
  const kidName = id => acct.kids.find(k => k.id === id)?.name || '';
  const one = b => {
    const book = b.book, sc = b.scores;
    const lines = [];
    const go = (n, dd) => {
      if (n.kind === 'col') { const c = sc[n.id], v = c?.m === 'absent' ? t('gbAbsent') : c?.m === 'exempt' ? t('gbExempt') : cellText(c) || '—';
        lines.push(`<tr class="d${dd}"><td>${esc(n.name)} <small>(${num(n.w)}%)</small></td><td>${esc(v)}${c?.m ? '' : `<small> /${num(n.max)}</small>`}</td></tr>`); return; }
      lines.push(`<tr class="d${dd} grp"><td><b>${esc(n.name)}</b> <small>(${num(n.w)}%)</small></td><td><b>${num(onScale(book, share(n, sc, !!book.final))) || '—'}</b><small> /${num(book.scale)}</small></td></tr>`);
      (n.items || []).forEach(c => go(c, dd + 1));
    };
    book.items.forEach(n => go(n, 0));
    const tt = b.all ? onScale(book, total(book, sc)) : null, L = b.all && book.letters ? letter(onScale({ ...book, scale: 10, decimals: 1 }, total(book, sc))) : null;
    return P.group(`📒 ${esc(b.name)}`, `<div class="plist pad"><small class="muted">🏫 ${esc(b.room)} · ${esc(b.teacher)}${acct.kids.length > 1 ? ` · ${esc(kidName(b.kid))}` : ''}</small>
      <table class="gb-mine">${lines.join('')}${b.all ? `<tr class="tot"><td><b>${t('gbTotal')}</b></td><td><b>${num(tt) || '—'}</b><small> /${num(book.scale)}</small>${L ? ` · <b>${L.letter}</b> (${num(L.gpa)})` : ''}${book.final ? '' : `<br><small>${t('gbPrelim')}</small>`}</td></tr>` : ''}</table></div>`);
  };
  H.app.innerHTML = `<div class="ppage">${P.head({ back: '#/ba-me', title: t('gbMine') })}
    ${d.books.length ? d.books.map(one).join('') : `<p class="pempty">${t('gbMineNone')}</p>`}</div>`;
}
