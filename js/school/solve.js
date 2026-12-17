// The 'Bài giải' frame of a maths word problem (THIET-KE-BAI-GIAI.md, bản 2). The solution is lines, as in the book:
//   💬 a lời giải line: a sentence of the problem with words crossed out and added (or typed), or reasoning;
//   🔢 a calculation line: one expression, '=' as often as needed: (5 + 3) × 4 = 8 × 4 = 32, written on the frame's own
//      keypad (no phone keyboard), the problem's numbers one tap away;
//   🏁 Đáp số: one box per part a) b).
// The page marks calculations and answers line by line (expr.js gradeSolve); a grown-up marks the lời giải lines of a
// part whose answer is right. Answer: { v: 2, ln: [...], f: { part: '24' } } (expr.js asLines reads bản 1 answers too).
import { t, addText } from '../i18n.js';
import { sfx } from '../sound.js';
import { asLines, sayOf, gradeSolve, pretty, numsIn } from './expr.js';
import { ask, askText } from '../dialog.js';

export { solvePending, solveHasWork, solveDone } from './expr.js';

addText({
  svTitle: ['Bài giải', 'Solution'],
  svHow: ['Viết bài giải từng dòng như trong vở: 💬 dòng lời giải (chọn câu trong đề, chạm chữ để gạch, thêm chữ cho đủ ý), 🔢 dòng phép tính (bàn phím hiện ra ở dưới), rồi ghi đáp số.',
    'Write the solution line by line as in your book: 💬 a sentence (pick one of the problem, tap words to cross them out, add words), 🔢 a calculation (the keypad opens below), then the answer.'],
  svAddSay: ['Dòng lời', 'Sentence'],
  svAddCalc: ['Phép tính', 'Calculation'],
  svPick: ['Chọn câu trong đề để sửa thành lời giải:', 'Pick a sentence of the problem to turn into the answer sentence:'],
  svOwn: ['Viết bằng lời của con', 'Write in my own words'],
  svOwnPh: ['Con viết hoặc nói (chạm 🎤 trên bàn phím) câu của con, ví dụ: … vẫn hơn … tuổi vì … Xong rồi con sửa từng chữ như chép đề.', 'Type or say (tap 🎤 on the keyboard) your sentence, e.g. … is still … because … Then fix it word by word.'],
  svAddWhy: ['Viết bằng lời', 'In words'],
  svDraftDone: ['Xong, sửa từng chữ', 'Done, fix word by word'],
  svReplyAdd: ['Con trả lời', 'My answer'], svReplyMore: ['Thêm câu', 'Another sentence'],
  svReplyPh: ['Con gõ hoặc chạm 🎤 trên bàn phím để nói câu trả lời. Xong rồi con sửa từng chữ.', 'Type, or tap 🎤 on the keyboard and say your answer. Then fix it word by word.'],
  svCancel: ['Thôi', 'Cancel'],
  svUp: ['Đưa dòng này lên', 'Move this line up'],
  svDown: ['Đưa dòng này xuống', 'Move this line down'],
  svDel: ['Xoá dòng này', 'Delete this line'],
  svDelAsk: ['Xoá dòng này?', 'Delete this line?'],
  svOther: ['Chữ khác', 'Other word'],
  svOtherAsk: ['Gõ chữ cần thêm:', 'Type the word to add:'],
  svAns: ['Đáp số', 'Answer'],
  svNone: ['Con chưa viết dòng nào.', 'No lines yet.'],
  svDone: ['Xong', 'Done'],
  svFromQ: ['Số trong đề:', 'Numbers in the problem:'],
  svEmpty: ['chạm để viết phép tính', 'tap to write the calculation'],
  svCalcPt: ['phép tính đúng, được điểm', 'right, counted'],
  svCalcOk: ['phép tính đúng nhưng không dẫn tới đáp số', 'right, but not a step to the answer'],
  svCalcBad: ['phép tính chưa đúng', 'not right'],
  svGuess: ['ghi kết quả mà không có phép tính', 'a result with no calculation'],
  svSayOk: ['Lời giải đúng', 'Sentence right'], svSayBad: ['Lời giải chưa đúng', 'Sentence not right'],
  svSayZero: ['đáp số sai: 0', 'wrong answer: 0'],
});

const QUICK = ['số', 'là:', 'có', 'tất cả', 'còn lại', 'vẫn', 'vì', 'hơn', 'kém'];
const MAX_LINES = 14, MAX_X = 40;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The sentences / clauses of a problem, each split into words with the punctuation as words of their own
export function clauses(prompt) {
  return (String(prompt).replace(/ /g, ' ').replace(/(^|\s)[a-e]\)\s+/g, '$1').match(/[^.,?!;:\n]+[.,?!;:]?/g) || []).map(c => c.trim().replace(/,$/, '')).filter(c => /\S/.test(c) && !/^[.,?!;:]$/.test(c));
}
const words = clause => clause.split(/ +/).flatMap(w => { const m = /^(.*?)([.,?!;:]*)$/.exec(w); return [m[1], ...m[2].split('')].filter(Boolean); });
const partsOf = q => q.key?.parts || [{ id: '', unit: '', lines: [] }];
const unitOf = (q, p) => (partsOf(q).find(x => x.id === (p || '')) || {}).unit || '';
const multi = q => partsOf(q).length > 1;
// the problem's numbers as written (59 243 → 59243), each once
const qNums = q => { const out = []; numsIn(q.prompt).forEach(n => { if (out.indexOf(n) < 0 && n.indexOf('/') < 0) out.push(n); }); return out; };

// ───── points ─────
export function solvePoints(q, a, mark, P) { return gradeSolve(q, a, mark, P).pts; }

// ───── the frame on the test page ─────
// ui: { l: the line being written, i: where added words go, pick: the part whose sentence list is open, kp: the keypad
//       ({ l } a calculation line, { f } an answer box), grade }
export function solveHtml(q, a, ui) {
  const A = asLines(a), cl = clauses(q.prompt), many = multi(q);
  const tools = i => (ui.l === i && !ui.kp ? `<span class="sv-tools">
      <button class="btn icon sm" data-sv="up" aria-label="${t('svUp')}">↑</button>
      <button class="btn icon sm" data-sv="down" aria-label="${t('svDown')}">↓</button>
      <button class="btn icon sm" data-sv="del" aria-label="${t('svDel')}">🗑️</button></span>` : '');
  const lineHtml = (l, i) => {
    const cur = ui.l === i;
    if (l.k === 'calc') {
      const on = ui.kp && ui.kp.l === i;
      return `<div class="sv-line sv-lcalc ${cur ? 'cur' : ''}" data-l="${i}"><span class="sv-ic" aria-hidden="true">🔢</span>
        <button class="sv-expr ${on ? 'on' : ''} ${l.x ? '' : 'empty'}" data-kp="l">${l.x ? esc(pretty(l.x)) : t('svEmpty')}</button>
        ${unitOf(q, l.p) && /=/.test(l.x || '') ? `<span class="sv-u">(${esc(unitOf(q, l.p))})</span>` : ''}${tools(i)}</div>`;
    }
    if (l.t != null) return `<div class="sv-line sv-lsay ${cur ? 'cur' : ''}" data-l="${i}"><span class="sv-ic" aria-hidden="true">💬</span>
      ${cur && !ui.kp ? `<textarea class="co-in sv-ta" rows="3" maxlength="200" placeholder="${esc(t(ui.reply ? 'svReplyPh' : 'svOwnPh'))}">${esc(l.t)}</textarea>
        <button class="btn primary sm sv-tdone" data-sv="tdone">✔ ${t('svDraftDone')}</button>`
        : `<button class="sv-text" data-sv="edit">${esc(l.t) || '…'}</button>`}${tools(i)}</div>`;
    const w = l.w || [], here = cur ? (ui.i ?? w.length) : -1;
    const gap = k => `<button class="sv-gap ${here === k ? 'on' : ''}" data-gap="${k}" aria-label="‸"></button>`;
    return `<div class="sv-line sv-lsay ${cur ? 'cur' : ''}" data-l="${i}"><span class="sv-ic" aria-hidden="true">💬</span>
      <div class="sv-say">${gap(0)}${w.map((x, k) => `<button class="sv-w ${x[0] === '~' ? 'x' : x[0] === '+' ? 'add' : ''}" data-w="${k}">${esc(x[0] === '~' || x[0] === '+' ? x.slice(1) : x)}</button>${gap(k + 1)}`).join('')}</div>${tools(i)}
      ${cur && !ui.kp ? `<div class="sv-quick">${(ui.reply ? [] : QUICK).map(x => `<button class="chip sm" data-q="${esc(x)}">＋ ${esc(x)}</button>`).join('')}
        <button class="chip sm" data-q="">✏️ ${t('svOther')}</button></div>` : ''}</div>`;
  };
  const own = `<button class="sv-cl own" data-sv="own">✏️ ${t('svOwn')}</button>`;
  // a part of reasoning only (the key has no calculation there, '… vẫn hơn … vì …'): the line is written in words at once
  const why = P => !(P.lines || []).some(l => l.calc) && (P.lines || []).some(l => l.say);
  const partHtml = P => {
    const mine = A.ln.map((l, i) => ({ l, i })).filter(x => (x.l.p || '') === P.id);
    return `<div class="sv-part" data-p="${esc(P.id)}">${many ? `<div class="sv-ph">${esc(P.id)})</div>` : ''}
      ${mine.map(x => lineHtml(x.l, x.i)).join('')}
      ${ui.pick === P.id ? `<div class="sv-pick">${own}<p class="small">${t('svPick')}</p>
          ${cl.map((c, i) => `<button class="sv-cl" data-cl="${i}">${esc(c)}</button>`).join('')}
          <button class="btn sm" data-sv="nopick">${t('svCancel')}</button></div>`
        : A.ln.length < MAX_LINES ? `<div class="sv-adds"><button class="btn sv-add" data-sv="${why(P) ? 'own' : 'say'}">＋ 💬 ${t(why(P) ? 'svAddWhy' : 'svAddSay')}</button>
          <button class="btn sv-add" data-sv="calc">＋ 🔢 ${t('svAddCalc')}</button></div>` : ''}</div>`;
  };
  if (ui.reply) {   // a short written answer said or typed: lines in words only (no calculation, no answer box)
    return `<div class="sv sv-reply" data-solve>
      ${A.ln.map(lineHtml).join('')}
      ${A.ln.length < 4 ? `<div class="sv-adds"><button class="btn sv-add" data-sv="own">＋ 💬 ${t(A.ln.length ? 'svReplyMore' : 'svReplyAdd')}</button></div>` : ''}
    </div>`;
  }
  const fin = partsOf(q).map(P => `<span class="sv-fpart">${many ? `${esc(P.id)}) ` : ''}<button class="sv-box ${ui.kp && ui.kp.f === P.id ? 'on' : ''}" data-f="${esc(P.id)}">${esc(A.f[P.id] || '') || '&nbsp;'}</button>${P.unit ? ` <span class="sv-u">${esc(P.unit)}</span>` : ''}</span>`).join('');
  return `<div class="sv" data-solve>
    <p class="muted small">✍️ ${t('svHow')}</p>
    <h3 class="sv-title">${t('svTitle')}</h3>
    ${partsOf(q).map(partHtml).join('')}
    <div class="sv-final"><b>🏁 ${t('svAns')}:</b> ${fin}</div>
    ${ui.kp ? `<div class="sv-kpspace"></div>${keypadHtml(q, A, ui)}` : ''}
  </div>`;
}

// The keypad of the frame: the line it writes in, the problem's numbers, the keys of the grade
function keypadHtml(q, A, ui) {
  const isF = ui.kp.f != null, x = isF ? (A.f[ui.kp.f] || '') : (A.ln[ui.kp.l]?.x || '');
  const k = v => `<button class="sv-key ${/^[+−×:=()]$/.test(v) ? 'op' : ''}" data-key="${esc(v)}">${esc(v)}</button>`;
  const rows = isF ? [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['0', '⌫']]
    : [['7', '8', '9', '(', ')'], ['4', '5', '6', '×', ':'], ['1', '2', '3', '+', '−'], ['0', '=', ...(q.key?.rem ? ['dư'] : []), '⌫']];
  return `<div class="sv-kp" role="dialog" aria-label="${t('svAddCalc')}">
    <div class="sv-kpshow"><span class="sv-kpx">${esc(isF ? x : pretty(x))}</span><span class="sv-caret"></span></div>
    <div class="sv-kpnums"><span class="small muted">${t('svFromQ')}</span>${qNums(q).map(n => `<button class="chip sm" data-key="${esc(n)}" data-num="1">${esc(n)}</button>`).join('')}</div>
    <div class="sv-kpkeys ${isF ? 'f' : ''}">${rows.map(r => `<div class="sv-kprow">${r.map(k).join('')}</div>`).join('')}</div>
    <button class="btn primary sv-kpdone" data-sv="kpdone">${t('svDone')}</button>
  </div>`;
}

// Wire the frame. get() / set(a) read and keep the answer; redraw() draws the question again (ui is kept by the caller)
export function bindSolve(root, q, ui, get, set, redraw) {
  const cur = () => asLines(get());
  const keep = A => { const out = { v: 2, ln: A.ln, f: A.f }; set(out); return out; };
  // a new line goes after the part's last line (the lines stay grouped by part, in the parts' order)
  const insertAt = (A, p) => {
    const order = partsOf(q).map(x => x.id), pi = order.indexOf(p);
    for (let i = A.ln.length - 1; i >= 0; i--) if (order.indexOf(A.ln[i].p || '') <= pi) return i + 1;
    return 0;
  };
  const lineOf = el => { const d = el.closest('.sv-line'); return d ? +d.dataset.l : -1; };
  const partOf = el => { const d = el.closest('.sv-part'); return d ? d.dataset.p : ''; };
  const showKp = () => { const el = root.querySelector('.sv-expr.on, .sv-box.on'); if (el) el.scrollIntoView({ block: 'center' }); };
  // What was typed or said is only a draft: once done it becomes words to cross out and add to, like a sentence of
  // the problem (speech to text adds or drops words). An empty draft goes.
  const settle = (A, keepIdx) => {
    let moved = false;
    for (let i = A.ln.length - 1; i >= 0; i--) {
      const l = A.ln[i];
      if (l.k !== 'say' || l.t == null || i === keepIdx) continue;
      const w = words(String(l.t).trim());
      if (w.length) { A.ln[i] = { p: l.p, k: 'say', w }; } else { A.ln.splice(i, 1); if (ui.l > i) ui.l--; else if (ui.l === i) ui.l = -1; }
      moved = true;
    }
    if (moved) keep(A);
    return moved;
  };
  root.addEventListener('click', async ev => {
    const b = ev.target.closest('button');
    const inText = ev.target.closest('.sv-line') && ev.target.closest('.sv-line').querySelector('.sv-ta');
    if (!inText && (!b || b.dataset.sv !== 'tdone')) {   // tapping anywhere else finishes a draft being typed
      const A0 = cur();
      const n0 = A0.ln.length;   // (a line taken away moves the others: draw again before acting on a line's button)
      if (A0.ln.some(l => l.k === 'say' && l.t != null) && settle(A0, -1) && (!b || !root.contains(b) || A0.ln.length !== n0)) { ui.i = null; redraw(); return; }
    }
    if (!b || !root.contains(b)) {   // a tap on a line makes it the one being written
      const li = ev.target.closest('.sv-line');
      if (li && root.contains(li) && ui.l !== +li.dataset.l && !ui.kp) { ui.l = +li.dataset.l; ui.i = null; redraw(); }
      return;
    }
    const A = cur();
    if (b.dataset.sv === 'tdone') { const li = lineOf(b); settle(A, -1); ui.l = A.ln[li] ? li : -1; ui.i = null; sfx.pick(); redraw(); return; }
    const sv = b.dataset.sv;
    // the keypad
    if (b.dataset.key != null) { typeKey(A, b.dataset.key, !!b.dataset.num); return; }
    if (sv === 'kpdone') { ui.kp = null; sfx.tap(); redraw(); return; }
    if (b.dataset.f != null) { ui.kp = { f: b.dataset.f }; ui.pick = null; sfx.tap(); redraw(); showKp(); return; }
    if (b.dataset.kp === 'l') { const i = lineOf(b); ui.l = i; ui.kp = { l: i }; ui.pick = null; sfx.tap(); redraw(); showKp(); return; }
    if (ui.kp) { ui.kp = null; redraw(); return; }
    // new lines
    if (sv === 'say') { ui.pick = partOf(b); sfx.tap(); redraw(); return; }
    if (sv === 'nopick') { ui.pick = null; sfx.tap(); redraw(); return; }
    if (sv === 'calc') {
      const p = partOf(b), at = insertAt(A, p);
      A.ln.splice(at, 0, { p, k: 'calc', x: '' });
      ui.l = at; ui.kp = { l: at }; keep(A); sfx.pick(); redraw(); showKp(); return;
    }
    if (b.dataset.cl != null || sv === 'own') {
      const p = ui.pick != null ? ui.pick : partOf(b), at = insertAt(A, p);
      A.ln.splice(at, 0, sv === 'own' ? { p, k: 'say', t: '' } : { p, k: 'say', w: words(clauses(q.prompt)[+b.dataset.cl]) });
      ui.pick = null; ui.l = at; ui.i = null; keep(A); sfx.pick(); redraw();
      if (sv === 'own') focusText();
      return;
    }
    const li = lineOf(b);
    if (li < 0 || !A.ln[li]) return;
    const l = A.ln[li];
    if (sv === 'edit') { ui.l = li; redraw(); focusText(); return; }
    if (b.dataset.w != null) {   // cross out / bring back a word; an added word is taken away
      const i = +b.dataset.w, w = l.w[i];
      if (ui.l !== li) ui.i = null;
      if (w[0] === '+') { l.w.splice(i, 1); if (ui.i != null && ui.i > i) ui.i--; }
      else l.w[i] = w[0] === '~' ? w.slice(1) : '~' + w;
      ui.l = li; keep(A); sfx.tap(); redraw(); return;
    }
    if (b.dataset.gap != null) { ui.l = li; ui.i = +b.dataset.gap; sfx.tap(); redraw(); return; }
    if (b.dataset.q != null) {
      let word = b.dataset.q;
      if (!word) word = ((await askText(t('svOtherAsk'))) || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!word) return;
      const at = ui.l === li && ui.i != null ? ui.i : l.w.length;
      const add = word.split(' ').map(x => '+' + x);
      l.w.splice(at, 0, ...add); ui.l = li; ui.i = at + add.length;
      keep(A); sfx.pick(); redraw(); return;
    }
    if (sv === 'up' || sv === 'down') {   // within its own part
      const j = li + (sv === 'up' ? -1 : 1);
      if (!A.ln[j] || (A.ln[j].p || '') !== (l.p || '')) return;
      A.ln[li] = A.ln[j]; A.ln[j] = l; ui.l = j; keep(A); sfx.tap(); redraw(); return;
    }
    if (sv === 'del') {
      if (!(await ask(t('svDelAsk')))) return;
      A.ln.splice(li, 1); ui.l = -1; ui.i = null; keep(A); redraw();
    }
  });
  // a typed line keeps what is written as it is written (the page is not drawn again, the phone keyboard stays up)
  const focusText = () => { const ta = root.querySelector('.sv-ta'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollIntoView({ block: 'center' }); } };
  root.addEventListener('input', ev => {
    const ta = ev.target.closest('.sv-ta');
    if (!ta) return;
    const A = cur(), li = lineOf(ta);
    if (A.ln[li]) { A.ln[li].t = ta.value.replace(/\s+/g, ' ').slice(0, 200); keep(A); }
  });
  // a key of the keypad: the line (or answer box) changes in place, without drawing the page again
  function typeKey(A, k, whole) {
    const isF = ui.kp.f != null;
    let x = isF ? String(A.f[ui.kp.f] || '') : String(A.ln[ui.kp.l]?.x || '');
    if (k === '⌫') x = /dư$/.test(x) ? x.slice(0, -2) : x.slice(0, -1);
    else if (isF) { if (/^\d+$/.test(k) && (x + k).length <= 9) x = whole ? k : x + k; }
    else if (x.length + k.length <= MAX_X) x += k;
    if (isF) A.f[ui.kp.f] = x; else if (A.ln[ui.kp.l]) A.ln[ui.kp.l].x = x;
    keep(A); sfx.tap();
    const show = root.querySelector('.sv-kpx');
    if (show) show.textContent = isF ? x : pretty(x);
    const el = root.querySelector(isF ? '.sv-box.on' : '.sv-expr.on');
    if (el) { if (isF) el.innerHTML = esc(x) || '&nbsp;'; else { el.textContent = x ? pretty(x) : t('svEmpty'); el.classList.toggle('empty', !x); } }
  }
}

// ───── the child's solution as in the exercise book (results, marking, the answer key) ─────
// marks: show the page's ✓ / ✗; say: the grown-up's ✅ / ❌ on the lời giải lines that wait (the mark string so far)
export function workHtml(q, a, { marks = false, say = null } = {}) {
  const A = asLines(a);
  if (!A.ln.length && !Object.keys(A.f).some(k => A.f[k])) return `<p class="muted small">${t('svNone')}</p>`;
  const g = gradeSolve(q, a, typeof say === 'string' ? say : 'skip', 1), many = multi(q);
  const icon = st => (st === 'pt' ? `<span class="sv-ok" title="${t('svCalcPt')}" aria-label="${t('svCalcPt')}">✔️</span>`
    : st === 'ok' ? `<span class="sv-ok" title="${t('svCalcOk')}" aria-label="${t('svCalcOk')}">➖</span>`
      : `<span class="sv-ok" title="${t('svCalcBad')}" aria-label="${t('svCalcBad')}">✖️</span>`);
  const line = (l, i) => {
    const G = g.lines[i];
    if (l.k === 'calc') return `<div class="sv-wl">${esc(pretty(l.x)) || '…'}${unitOf(q, l.p) ? ` (${esc(unitOf(q, l.p))})` : ''}${marks ? icon(G.st) : ''}${marks && G.err === 'guess' ? ` <small class="muted">${t('svGuess')}</small>` : ''}</div>`;
    const btns = say != null && G.waits ? `<span class="co-pick sv-saymark">
        <button class="co-opt sm ${say[G.si] === '1' ? 'on' : ''}" data-say="1" aria-label="${t('svSayOk')}">✅</button>
        <button class="co-opt sm ${say[G.si] === '0' ? 'on' : ''}" data-say="0" aria-label="${t('svSayBad')}">❌</button></span>` : '';
    return `<div class="sv-wl sv-wsay" data-si="${G.si}">💬 ${esc(sayOf(l)) || '—'}${btns}${marks && !G.waits && !(g.parts.find(x => x.id === (l.p || '')) || {}).ansOk ? ` <small class="muted">(${t('svSayZero')})</small>` : ''}</div>`;
  };
  return `<div class="sv-work"><b>${t('svTitle')}</b>
    ${partsOf(q).map(P => `${many ? `<div class="sv-ph">${esc(P.id)})</div>` : ''}${A.ln.map((l, i) => ((l.p || '') === P.id ? line(l, i) : '')).join('')}`).join('')}
    <div>🏁 ${t('svAns')}: ${partsOf(q).map((P, j) => `${many ? `${esc(P.id)}) ` : ''}${esc(A.f[P.id] || '…')} ${esc(P.unit)}${marks ? ` <span class="sv-ok">${g.parts[j].ansOk ? '✔️' : '✖️'}</span>` : ''}`).join('; ')}</div></div>`;
}
// The ✅ / ❌ of a work block: the mark string as the grown-up taps (null while a waiting line is not marked yet);
// a line of a part with a wrong answer is '-' (the page's 0)
export function bindSayMarks(box, q, a, mark, onChange) {
  const g = gradeSolve(q, a, 'skip', 1), n = g.sayCount;
  const waits = [];
  g.lines.forEach(L => { if (L.si != null) waits[L.si] = !!L.waits; });
  const m = Array.from({ length: n }, (_, i) => (waits[i] ? (typeof mark === 'string' && mark !== 'skip' && /^[01]$/.test(mark[i] || '') ? mark[i] : '') : '-'));
  const out = () => (m.every(Boolean) ? m.join('') : null);
  box.querySelectorAll('.sv-wl.sv-wsay').forEach(row => row.querySelectorAll('[data-say]').forEach(x => x.onclick = () => {
    m[+row.dataset.si] = x.dataset.say; sfx.pick();
    row.querySelectorAll('[data-say]').forEach(y => y.classList.toggle('on', y === x));
    onChange(out());
  }));
  return out();
}

// ───── a short written answer said or typed (a 'manual' question answered in words) ─────
export const replyText = a => (a && typeof a === 'object' && Array.isArray(a.ln) ? a.ln.map(sayOf).map(x => x.trim()).filter(Boolean).join(' ') : '');
export const replyHtml = a => { const x = replyText(a); return x ? `<p class="co-reply">💬 ${esc(x)}</p>` : ''; };
