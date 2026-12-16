// The 'Bài giải' frame of a maths word problem (THIET-KE-BAI-GIAI.md). The child works as at school:
//   ＋ Thêm bước giải → picks a sentence of the problem → taps words to cross them out and adds words, so the
//   sentence becomes the step's lời giải; then the calculation [a] [op] [b] = [r] (unit); at the end Đáp số.
// The child decides how many steps. The page marks the calculations and the answer (q.sol, read from the key by
// exam-gen.js solOf); a parent marks each step's lời giải (marks[k] = one '1' / '0' per step, 'skip' = waiting).
// Answer of a question: { st: [{ w: [words], a, op, b, r }], f }  — a word '~x' is crossed out, '+x' was added.
import { t, addText } from '../i18n.js';
import { sfx } from '../sound.js';

addText({
  svTitle: ['Bài giải', 'Solution'],
  svHow: ['Bấm "Thêm bước giải", chọn câu trong đề, chạm vào chữ để gạch bỏ, thêm chữ để thành lời giải, rồi viết phép tính (chạm ô ? để chọn dấu + − × :).',
    'Press "Add a step", pick a sentence of the problem, tap words to cross them out, add words to make the answer sentence, then write the sum (tap ? to choose + − × :).'],
  svAdd: ['Thêm bước giải', 'Add a step'],
  svPick: ['Chọn câu trong đề để làm lời giải:', 'Pick a sentence of the problem for the answer sentence:'],
  svStep: ['Bước {n}', 'Step {n}'],
  svUp: ['Đưa bước này lên trên', 'Move this step up'],
  svDel: ['Xoá bước này', 'Delete this step'],
  svDelAsk: ['Xoá bước {n}?', 'Delete step {n}?'],
  svOther: ['Chữ khác', 'Other word'],
  svOtherAsk: ['Gõ chữ cần thêm:', 'Type the word to add:'],
  svOp: ['Đổi dấu phép tính', 'Change the sign'],
  svNum: ['Số', 'Number'],
  svRes: ['Kết quả', 'Result'],
  svAns: ['Đáp số', 'Answer'],
  svNone: ['Con chưa làm bước nào.', 'No steps yet.'],
  svCalcOk: ['phép tính đúng', 'sum right'], svCalcBad: ['phép tính chưa đúng', 'sum not right'],
  svSay: ['Lời giải', 'Answer sentence'],
  svSayOk: ['Lời giải đúng', 'Sentence right'], svSayBad: ['Lời giải chưa đúng', 'Sentence not right'],
  svKey: ['Bài giải mẫu', 'Model solution'],
});

const QUICK = ['số', 'là:', 'có', 'tất cả', 'còn lại'];
const OPS = ['+', '−', '×', ':'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanNum = v => String(v ?? '').replace(/[\s. ]/g, '');

// The sentences / clauses of a problem, each split into words with the punctuation as words of their own
export function clauses(prompt) {
  return (String(prompt).replace(/ /g, ' ').match(/[^.,?!;:\n]+[.,?!;:]?/g) || []).map(c => c.trim().replace(/,$/, '')).filter(c => /\S/.test(c) && !/^[.,?!;:]$/.test(c));
}
const words = clause => clause.split(/ +/).flatMap(w => { const m = /^(.*?)([.,?!;:]*)$/.exec(w); return [m[1], ...m[2].split('')].filter(Boolean); });
// the step's sentence as it reads in the exercise book (crossed-out words left out)
export const sayText = st => (st.w || []).filter(w => w[0] !== '~').map(w => (w[0] === '+' ? w.slice(1) : w)).join(' ').replace(/ ([.,?!;:])/g, '$1');
const unitOf = (q, i) => q.sol?.steps[i]?.u || q.sol?.u || '';

// ───── marking ─────
// The points of a solved problem: calculations and the answer by the page, lời giải by a parent ('1' per right step)
// One step: lời giải 25 %, calculation 50 %, answer 25 %. More steps: each step an equal part, half lời giải, half sum.
export function solvePoints(q, a, mark, P) {
  const exp = q.sol?.steps || [], n = exp.length || 1, mine = a?.st || [];
  const L = n === 1 ? 0.25 * P : P / (2 * n), C = n === 1 ? 0.5 * P : P / (2 * n), D = n === 1 ? 0.25 * P : 0;
  const right = matchSteps(q, mine);
  const sayOk = typeof mark === 'string' && mark !== 'skip' ? [...mark].filter(c => c === '1').length : 0;
  const ansOk = D && cleanNum(a?.f) !== '' && +cleanNum(a?.f) === q.sol?.r;
  return Math.min(right.filter(Boolean).length, n) * C + Math.min(sayOk, n) * L + (ansOk ? D : 0);
}
// which of the child's steps match a step of the key (each key step used once; a + b and a × b either way round)
export function matchSteps(q, mine) {
  const used = new Set();
  return mine.map(s => {
    const a = +cleanNum(s.a), b = +cleanNum(s.b), r = +cleanNum(s.r);
    if ([s.a, s.b, s.r].some(v => cleanNum(v) === '')) return false;
    const i = (q.sol?.steps || []).findIndex((x, j) => !used.has(j) && x.op === s.op && x.r === r
      && ((x.a === a && x.b === b) || ((x.op === '+' || x.op === '×') && x.a === b && x.b === a)));
    if (i < 0) return false;
    used.add(i); return true;
  });
}
export const solveDone = a => !!a?.st?.some(s => cleanNum(s.r) !== '') || cleanNum(a?.f) !== '';
// the child's final answer (the answer line, else the last step's result) is the key's
export const solveRight = (q, a) => {
  const f = cleanNum(a?.f) !== '' ? a.f : a?.st?.[a.st.length - 1]?.r;
  return cleanNum(f) !== '' && +cleanNum(f) === q.sol?.r;
};
// what waits for a parent: the lời giải of each step, only when the answer is right; a wrong or empty answer is
// marked by the page alone (its right calculations keep their points, the lời giải none) ('' = nothing to mark)
export const solvePending = (q, a) => (a?.st?.length && solveRight(q, a) ? 'skip' : '');

// ───── the frame on the test page ─────
// ui: { pick: show the sentence list, s / i: the step and the place where added words go }
export function solveHtml(q, a, ui) {
  const st = a?.st || [];
  const cl = clauses(q.prompt);
  const stepHtml = (s, si) => {
    const w = s.w || [], here = ui.s === si ? (ui.i ?? w.length) : -1;
    const gap = i => `<button class="sv-gap ${here === i ? 'on' : ''}" data-gap="${i}" aria-label="‸"></button>`;
    return `<div class="sv-step ${ui.s === si ? 'cur' : ''}" data-s="${si}">
      <div class="sv-head"><b>${t('svStep', { n: si + 1 })}</b>
        ${si ? `<button class="btn icon sm" data-sv="up" aria-label="${t('svUp')}">↑</button>` : ''}
        <button class="btn icon sm" data-sv="del" aria-label="${t('svDel')}">🗑️</button></div>
      <div class="sv-say" aria-label="${t('svSay')}">${gap(0)}${w.map((x, i) => `<button class="sv-w ${x[0] === '~' ? 'x' : x[0] === '+' ? 'add' : ''}" data-w="${i}">${esc(x[0] === '~' || x[0] === '+' ? x.slice(1) : x)}</button>${gap(i + 1)}`).join('')}</div>
      ${ui.s === si ? `<div class="sv-quick">${QUICK.map(x => `<button class="chip sm" data-q="${esc(x)}">＋ ${esc(x)}</button>`).join('')}
        <button class="chip sm" data-q="">✏️ ${t('svOther')}</button></div>` : ''}
      <div class="sv-calc">
        <input class="co-in sv-n" data-k="a" value="${esc(s.a ?? '')}" inputmode="numeric" autocomplete="off" aria-label="${t('svNum')}">
        <button class="btn sv-op ${s.op ? '' : 'empty'}" data-sv="op" aria-label="${t('svOp')}">${esc(s.op || '?')}</button>
        <input class="co-in sv-n" data-k="b" value="${esc(s.b ?? '')}" inputmode="numeric" autocomplete="off" aria-label="${t('svNum')}">
        <span>=</span>
        <input class="co-in sv-n" data-k="r" value="${esc(s.r ?? '')}" inputmode="numeric" autocomplete="off" aria-label="${t('svRes')}">
        ${unitOf(q, si) ? `<span class="sv-u">(${esc(unitOf(q, si))})</span>` : ''}
      </div></div>`;
  };
  return `<div class="sv" data-solve>
    <p class="muted small">✍️ ${t('svHow')}</p>
    <h3 class="sv-title">${t('svTitle')}</h3>
    ${st.map(stepHtml).join('')}
    ${ui.pick ? `<div class="sv-pick"><p class="small">${t('svPick')}</p>${cl.map((c, i) => `<button class="sv-cl" data-cl="${i}">${esc(c)}</button>`).join('')}</div>`
      : `<button class="btn sv-add" data-sv="add">＋ ${t('svAdd')}</button>`}
    <div class="sv-calc sv-final"><b>${t('svAns')}:</b>
      <input class="co-in sv-n" data-k="f" value="${esc(a?.f ?? '')}" inputmode="numeric" autocomplete="off" aria-label="${t('svAns')}">
      ${q.sol?.u ? `<span class="sv-u">${esc(q.sol.u)}</span>` : ''}</div>
  </div>`;
}

// Wire the frame. get() / set(a) read and keep the answer; redraw() draws the question again (ui is kept by the caller)
export function bindSolve(root, q, ui, get, set, redraw) {
  const cur = () => { const a = get() || { st: [], f: '' }; if (!a.st) a.st = []; return a; };
  const stepOf = el => +el.closest('.sv-step')?.dataset.s;
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    const a = cur();
    if (b.dataset.sv === 'add') { ui.pick = true; sfx.tap(); redraw(); return; }
    if (b.dataset.cl != null) {   // a sentence becomes a new step
      const c = clauses(q.prompt)[+b.dataset.cl];
      a.st.push({ w: words(c), a: '', op: '', b: '', r: '' });   // no sign yet: the child chooses it (+ − × :)
      ui.pick = false; ui.s = a.st.length - 1; ui.i = null; set(a); sfx.pick(); redraw(); return;
    }
    const si = stepOf(b);
    if (Number.isNaN(si)) return;
    const s = a.st[si];
    if (b.dataset.w != null) {   // cross out / bring back a word; an added word is taken away
      const i = +b.dataset.w, w = s.w[i];
      if (w[0] === '+') { s.w.splice(i, 1); if (ui.s === si && ui.i != null && ui.i > i) ui.i--; }
      else s.w[i] = w[0] === '~' ? w.slice(1) : '~' + w;
      ui.s = si; set(a); sfx.tap(); redraw(); return;
    }
    if (b.dataset.gap != null) { ui.s = si; ui.i = +b.dataset.gap; sfx.tap(); redraw(); return; }
    if (b.dataset.q != null) {
      let word = b.dataset.q;
      if (!word) word = (window.prompt(t('svOtherAsk')) || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!word) return;
      const at = ui.s === si && ui.i != null ? ui.i : s.w.length;
      const add = word.split(' ').map(x => '+' + x);
      s.w.splice(at, 0, ...add); ui.s = si; ui.i = at + add.length;
      set(a); sfx.pick(); redraw(); return;
    }
    if (b.dataset.sv === 'op') { s.op = OPS[(OPS.indexOf(s.op || '') + 1) % OPS.length]; b.textContent = s.op; b.classList.remove('empty'); set(a); sfx.tap(); return; }
    if (b.dataset.sv === 'up' && si > 0) { a.st.splice(si - 1, 0, a.st.splice(si, 1)[0]); ui.s = si - 1; set(a); sfx.tap(); redraw(); return; }
    if (b.dataset.sv === 'del') {
      if (!confirm(t('svDelAsk', { n: si + 1 }))) return;
      a.st.splice(si, 1); ui.s = Math.min(si, a.st.length - 1); ui.i = null; set(a); redraw();
    }
  });
  root.addEventListener('input', ev => {
    const inp = ev.target.closest('.sv-n');
    if (!inp) return;
    const a = cur(), v = inp.value.replace(/[^\d.\s]/g, '').slice(0, 9);
    if (v !== inp.value) inp.value = v;
    if (inp.dataset.k === 'f') a.f = v;
    else { const si = stepOf(inp); if (a.st[si]) a.st[si][inp.dataset.k] = v; }
    set(a);
  });
  root.addEventListener('focusin', ev => {   // the step being written in is the one the quick words go to
    const si = stepOf(ev.target);
    if (!Number.isNaN(si) && ui.s !== si && ev.target.closest('.sv-n')) { ui.s = si; ui.i = null; }
  });
}

// ───── the child's solution as in the exercise book (results, marking, the answer key) ─────
// marks: show the page's ✓ / ✗ for each calculation; say: per-step lời giải buttons for the parent (mark string)
export function workHtml(q, a, { marks = false, say = null } = {}) {
  const st = a?.st || [];
  if (!st.length && !a?.f) return `<p class="muted small">${t('svNone')}</p>`;
  const ok = marks ? matchSteps(q, st) : [];
  return `<div class="sv-work"><b>${t('svTitle')}</b>
    ${st.map((s, i) => `<div class="sv-wstep" data-s="${i}">
      <div>${esc(sayText(s)) || '—'}${say != null ? `<span class="co-pick sv-saymark">
        <button class="co-opt sm ${say[i] === '1' ? 'on' : ''}" data-say="1" aria-label="${t('svSayOk')}">✅</button>
        <button class="co-opt sm ${say[i] === '0' ? 'on' : ''}" data-say="0" aria-label="${t('svSayBad')}">❌</button></span>` : ''}</div>
      <div>${esc(s.a || '…')} ${esc(s.op || '?')} ${esc(s.b || '…')} = ${esc(s.r || '…')}${unitOf(q, i) ? ` (${esc(unitOf(q, i))})` : ''}
        ${marks ? `<span class="sv-ok" aria-label="${ok[i] ? t('svCalcOk') : t('svCalcBad')}">${ok[i] ? '✔️' : '✖️'}</span>` : ''}</div></div>`).join('')}
    <div>${t('svAns')}: ${esc(a?.f || '…')} ${esc(q.sol?.u || '')}${marks && q.sol?.steps.length === 1 ? ` <span class="sv-ok">${+cleanNum(a?.f) === q.sol.r && cleanNum(a?.f) !== '' ? '✔️' : '✖️'}</span>` : ''}</div></div>`;
}
// the per-step lời giải buttons of a work block: returns the mark string as the parent taps
export function bindSayMarks(box, n, mark, onChange) {
  const m = (typeof mark === 'string' && mark !== 'skip' && mark.length === n ? mark : '').split('');
  box.querySelectorAll('.sv-wstep').forEach(row => row.querySelectorAll('[data-say]').forEach(x => x.onclick = () => {
    m[+row.dataset.s] = x.dataset.say; sfx.pick();
    row.querySelectorAll('[data-say]').forEach(y => y.classList.toggle('on', y === x));
    onChange(Array.from({ length: n }, (_, i) => m[i] || '').every(Boolean) ? Array.from({ length: n }, (_, i) => m[i]).join('') : null);
  }));
}
