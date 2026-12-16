// The maths behind the 'Bài giải' frame (THIET-KE-BAI-GIAI.md, bản 2). No DOM, no imports: the generator (exam-gen.js),
// the page (solve.js) and the node checks all use it.
//   checkLine('(5+3)×4=8×4=32')  → every part between the '=' signs is worked out with exact fractions
//   keyFromText(prompt, answer)   → the structured key of a word problem, read from the generator's model answer
//   gradeSolve(q, a, mark, P)     → points, line by line: calculations and answers by the page, lời giải by a grown-up
// Numbers are kept as text keys ('24', '3/4', '5r2' for 17 : 3 = 5 dư 2) so fractions and decimals fit later.
// (Old-iPad rule: no look-behind, no newer syntax.)

// ───── numbers as exact fractions ─────
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
const frac = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
const fkey = f => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
// '2,5' → 5/2; '59 243' → 59243
export function numOf(s) {
  const t = String(s ?? '').replace(/[\s .]/g, '');
  const m = /^(\d+)(?:,(\d+))?$/.exec(t);
  if (!m) return null;
  return m[2] ? frac(+(m[1] + m[2]), Math.pow(10, m[2].length)) : frac(+m[1]);
}
export const numKey = s => { const f = numOf(s); return f ? fkey(f) : ''; };
// the numbers written in a text (a problem), as keys
export const numsIn = s => (String(s ?? '').match(/\d+(?:[  ]\d{3})*(?:,\d+)?/g) || []).map(numKey).filter(Boolean);

// ───── one calculation line ─────
const OPMAP = { '-': '−', '*': '×', x: '×', '/': ':', '÷': ':' };
export function tokens(x) {
  const out = [], s = String(x ?? '').replace(/ /g, ' ');
  const re = /\s+|\d+(?:,\d+)?|dư|[+−×:()=\-*x/÷]|./g;
  let m;
  while ((m = re.exec(s))) {
    const v = m[0];
    if (/^\s+$/.test(v)) continue;
    if (/^\d/.test(v)) out.push({ n: v });
    else if (v === 'dư') out.push({ o: 'dư' });
    else if (/^[+−×:()=]$/.test(v) || OPMAP[v]) out.push({ o: OPMAP[v] || v });
    else return null;
  }
  return out;
}
// the line as the child sees it: 32 − 8 = 24
export const pretty = x => { const t = tokens(x); return t ? t.map(k => k.n || k.o).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')') : String(x ?? ''); };

// One part between '=' signs. vals: every result of an operation (keys); leaves: the numbers written
function evalPart(tk, opts) {
  let i = 0;
  const vals = [], leaves = [];
  const fail = () => { throw new Error('bad'); };
  const op = (a, o, b) => {
    let r;
    if (o === '+') r = frac(a.n * b.d + b.n * a.d, a.d * b.d);
    else if (o === '−') r = frac(a.n * b.d - b.n * a.d, a.d * b.d);
    else if (o === '×') r = frac(a.n * b.n, a.d * b.d);
    else { if (!b.n) fail(); r = frac(a.n * b.d, a.d * b.n); if (opts.intDiv && a.d === 1 && b.d === 1 && r.d !== 1) fail(); }
    if (r.n < 0 && !opts.neg) fail();
    vals.push(fkey(r)); return r;
  };
  const factor = () => {
    const t = tk[i];
    if (!t) fail();
    if (t.n) { i++; const f = numOf(t.n); leaves.push(fkey(f)); return f; }
    if (t.o === '(') { i++; const v = expr(); if (!tk[i] || tk[i].o !== ')') fail(); i++; return v; }
    return fail();
  };
  const term = () => { let v = factor(); while (tk[i] && (tk[i].o === '×' || tk[i].o === ':')) { const o = tk[i++].o; v = op(v, o, factor()); } return v; };
  const expr = () => { let v = term(); while (tk[i] && (tk[i].o === '+' || tk[i].o === '−')) { const o = tk[i++].o; v = op(v, o, term()); } return v; };
  const v = expr();
  if (i !== tk.length) fail();
  return { v: fkey(v), f: v, vals, leaves };
}

// { ok, err, parts: [{ v, vals, leaves }], vals (every result), v (the last) }
// err: 'empty' | 'noeq' (no '=' or nothing on a side) | 'bad' (cannot be read) | 'ne' (two sides differ) | 'rem' (wrong remainder)
export function checkLine(x, opts = {}) {
  const tk = tokens(x);
  if (!tk) return { ok: false, err: 'bad' };
  if (!tk.length) return { ok: false, err: 'empty' };
  const sides = [[]];
  tk.forEach(t => (t.o === '=' ? sides.push([]) : sides[sides.length - 1].push(t)));
  if (sides.length < 2 || sides.some(s => !s.length)) return { ok: false, err: 'noeq' };
  // 17 : 5 = 3 dư 2
  const last = sides[sides.length - 1], di = last.findIndex(t => t.o === 'dư');
  if (di >= 0) {
    if (sides.length !== 2 || di !== 1 || last.length !== 3 || !last[0].n || !last[2].n) return { ok: false, err: 'bad' };
    const L = sides[0];
    if (L.length !== 3 || !L[0].n || L[1].o !== ':' || !L[2].n) return { ok: false, err: 'bad' };
    const a = +L[0].n, b = +L[2].n, q = +last[0].n, r = +last[2].n;
    if (!b || a !== b * q + r || r >= b) return { ok: false, err: 'rem' };
    const v = `${q}r${r}`;
    return { ok: true, v, vals: [v], parts: [{ v, vals: [v], leaves: [numKey(L[0].n), numKey(L[2].n)] }] };
  }
  let parts;
  try { parts = sides.map(s => evalPart(s, opts)); } catch (e) { return { ok: false, err: 'bad' }; }
  if (parts.some(p => p.v !== parts[0].v)) return { ok: false, err: 'ne', parts };
  // a side that is only a number is not a result worked out (32 − 8 = 24: 24 is the result, not a new value)
  const vals = [];
  parts.forEach(p => p.vals.forEach(v => { if (vals.indexOf(v) < 0) vals.push(v); }));
  return { ok: true, v: parts[0].v, vals, parts };
}
const hasRem = x => /dư/.test(String(x || ''));

// ───── the structured key, read from a model answer ─────
// "a) Bố hơn con số tuổi là: 32 − 8 = 24 (tuổi). b) … Đáp số: a) 24 tuổi; b) 24 tuổi. (Mỗi phần 0,5 điểm)"
// → { parts: [{ id, ask, unit, ans, lines: [{ say } | { calc }] }], given: [numbers allowed beside the problem's] }
// null when it cannot be read (the question then stays on paper).
const CALC = /[(\d][\d\s ()+−×:,]*=[\s \d()+−×:=,]*\d\)?(?:\s*\(dư\s*\d+\))?/;
export function keyFromText(prompt, answer) {
  const txt = String(answer || '').replace(/ /g, ' ').replace(/\s*\((?:Lời giải|Mỗi|Phép|Lập)[^)]*\)\s*$/, '');
  const at = txt.lastIndexOf('Đáp số:');
  if (at < 0) return null;
  const body = txt.slice(0, at).trim(), ansTxt = txt.slice(at + 7).trim().replace(/\.$/, '');
  const split = s => { const m = s.split(/(?:^|\s)([a-e])\)\s+/); return m.length > 1 ? m.slice(1).reduce((o, v, i, arr) => (i % 2 ? o : o.concat([{ id: v, text: (arr[i + 1] || '').trim() }])), []) : [{ id: '', text: s.trim() }]; };
  const bodies = split(body), answers = split(ansTxt), asks = split(String(prompt || '').replace(/ /g, ' '));
  if (bodies.length !== answers.length || bodies.some((b, i) => b.id !== answers[i].id)) return null;
  const parts = [];
  for (let i = 0; i < bodies.length; i++) {
    const m = /^(\d[\d ]*(?:,\d+)?)\s*([^;]*?)\s*;?$/.exec(answers[i].text);
    if (!m) return null;
    const lines = [];
    for (const sen of bodies[i].text.match(/[^.]+\.?/g) || []) {
      const c = CALC.exec(sen);
      if (!c) { const s = sen.trim().replace(/\s*\(([^)]*)\)/, ', $1'); if (/[A-Za-zÀ-ỹ]/.test(s)) lines.push({ say: s }); continue; }
      const before = sen.slice(0, c.index).trim();
      if (/[A-Za-zÀ-ỹ]/.test(before)) lines.push({ say: before });
      const x = c[0].replace(/\s*\(dư\s*(\d+)\)/, 'dư$1').replace(/\s+/g, '');
      if (!checkLine(x, { intDiv: true }).ok) return null;
      lines.push({ calc: x });
    }
    const ask = asks.find(a => a.id === bodies[i].id);
    parts.push({ id: bodies[i].id, ask: bodies[i].id && ask ? ask.text : '', unit: m[2].trim().replace(/\.$/, ''), ans: numKey(m[1]), lines });
  }
  // numbers the key's calculations use beside the problem's and their own results (2 in (a + b) × 2), and 1
  const have = numsIn(prompt), given = ['1'];
  parts.forEach(p => p.lines.forEach(l => {
    if (!l.calc) return;
    const r = checkLine(l.calc, { intDiv: true });
    (r.parts || []).slice(0, 1).forEach(s => s.leaves.forEach(n => { if (have.indexOf(n) < 0 && given.indexOf(n) < 0) given.push(n); }));
    r.vals.forEach(v => have.push(v));
  }));
  return { parts, given, rem: parts.some(p => p.lines.some(l => hasRem(l.calc))) };
}
// the model answer as text again (the parents' key)
export const keyText = key => {
  const multi = key.parts.length > 1;
  const body = key.parts.map(p => `${multi ? p.id + ') ' : ''}${p.lines.map(l => (l.say ? l.say : pretty(l.calc).replace(/ dư (\d+)$/, ' (dư $1)'))).join(' ')}`).join(' ');
  return `${body} Đáp số: ${key.parts.map(p => `${multi ? p.id + ') ' : ''}${p.ans}${p.unit ? ' ' + p.unit : ''}`).join('; ')}.`;
};

// ───── the child's answer ─────
// bản 2: { v: 2, ln: [{ p, k: 'say', w: [words] } | { p, k: 'say', t } | { p, k: 'calc', x }], f: { [part]: '24' } }
// bản 1 (older attempts): { st: [{ w, a, op, b, r }], f } — read as one lời giải and one calculation per step
export function asLines(a) {
  if (!a || typeof a !== 'object') return { v: 2, ln: [], f: {} };
  if (a.v === 2) return { v: 2, ln: Array.isArray(a.ln) ? a.ln : [], f: a.f && typeof a.f === 'object' ? a.f : {} };
  const ln = [];
  (a.st || []).forEach(s => {
    if (s.w && s.w.length) ln.push({ p: '', k: 'say', w: s.w });
    ln.push({ p: '', k: 'calc', x: `${s.a || ''}${s.op || '?'}${s.b || ''}=${s.r || ''}` });
  });
  return { v: 2, ln, f: { '': a.f || '' }, old: true };
}
export const sayOf = l => (l.t != null ? String(l.t) : (l.w || []).filter(w => w[0] !== '~').map(w => (w[0] === '+' ? w.slice(1) : w)).join(' ').replace(/ ([.,?!;:])/g, '$1'));

// ───── marking ─────
// Points of each part: P / parts. A part with calculations: lời giải 25 %, calculations 50 %, answer 25 % (no lời giải
// in the key: its share goes to the calculations); a part of reasoning only: lời giải 50 %, answer 50 %.
// Older attempts (bản 1) keep their old split: one step 25 / 50 / 25; more steps half lời giải, half sums, no answer share.
function shares(part, old) {
  const nC = part.lines.filter(l => l.calc).length, nS = part.lines.filter(l => l.say).length;
  if (old && nC > 1) return { S: 0.5, C: 0.5, A: 0, nC, nS };
  if (!nC) return nS ? { S: 0.5, C: 0, A: 0.5, nC, nS } : { S: 0, C: 0, A: 1, nC, nS };
  return nS ? { S: 0.25, C: 0.5, A: 0.25, nC, nS } : { S: 0, C: 0.75, A: 0.25, nC, nS };
}

// Everything the page knows about one solved problem. mark: '' / 'skip' / one char per lời giải line of the child
// ('1' right, '0' wrong, '-' set by the page: that part's answer is wrong).
// → { pts, waits (a part waits for a grown-up), lines: [{ part, st: 'pt' | 'ok' | 'bad' | 'say', si }], parts: [{ id, ansOk, waits }] }
export function gradeSolve(q, ans, mark, P) {
  const key = q.key, A = asLines(ans), opts = { intDiv: (q.grade || 2) <= 4 };
  const avail = numsIn(q.prompt).concat(key.given || []);
  const lines = A.ln.map(() => ({}));
  let si = 0;
  A.ln.forEach((l, i) => { lines[i].part = l.p || ''; if (l.k === 'say') lines[i].si = si++; });
  // calculations: right in themselves, from numbers already there (no guessed results), then leading somewhere
  const valsOf = [];
  A.ln.forEach((l, i) => {
    if (l.k !== 'calc') return;
    const r = checkLine(l.x, opts);
    if (!r.ok) { lines[i].st = 'bad'; lines[i].err = r.err; return; }
    const here = avail.slice();
    // a side with an operation uses numbers already there; a side that is only a number is a result (15 = 70 − 55 too)
    let fair = r.vals.length > 0;
    r.parts.forEach(s => { if (s.vals.length) s.leaves.forEach(n => { if (here.indexOf(n) < 0) fair = false; }); s.vals.forEach(v => here.push(v)); });
    if (!fair) { lines[i].st = 'bad'; lines[i].err = 'guess'; return; }
    r.vals.forEach(v => avail.push(v));
    valsOf[i] = r.vals; lines[i].st = 'ok';
  });
  let pts = 0, waits = false;
  const parts = key.parts.map(part => {
    const sh = shares(part, A.old), Pp = P / key.parts.length;
    // each calculation of the key is met once, by any right line of the part whose results include it
    const need = part.lines.filter(l => l.calc).map(l => checkLine(l.calc, { intDiv: true }).v);
    let met = 0;
    need.forEach(v => {
      const i = A.ln.findIndex((l, k) => (l.p || '') === part.id && valsOf[k] && valsOf[k].indexOf(v) >= 0);
      if (i >= 0) { met++; lines[i].st = 'pt'; }
    });
    const f = (A.f || {})[part.id];
    const ansOk = numKey(f) !== '' && (numKey(f) === part.ans || (part.ans.indexOf('r') > 0 && numKey(f) === part.ans.split('r')[0]));
    const says = A.ln.map((l, k) => ({ l, k })).filter(x => x.l.k === 'say' && (x.l.p || '') === part.id);
    const partWaits = ansOk && says.length > 0 && sh.S > 0;
    const m = typeof mark === 'string' && mark !== 'skip' ? mark : '';
    const okSays = partWaits ? says.filter(x => m[lines[x.k].si] === '1').length : 0;
    if (partWaits && (mark === 'skip' || mark == null || says.some(x => !m[lines[x.k].si] || m[lines[x.k].si] === '-'))) waits = true;
    says.forEach(x => { lines[x.k].st = 'say'; lines[x.k].waits = partWaits; });
    const p = Pp * ((sh.nC ? sh.C * Math.min(met, sh.nC) / sh.nC : 0) + (sh.nS ? sh.S * Math.min(okSays, sh.nS) / sh.nS : 0) + (ansOk ? sh.A : 0));
    pts += p;
    return { id: part.id, ansOk, waits: partWaits, pts: p };
  });
  return { pts, waits, lines, parts, sayCount: si };
}
// a grown-up has something to mark: a part with a right answer and lời giải lines ('skip'), else the page marks it ('')
export const solvePending = (q, a) => (gradeSolve(q, a, 'skip', 1).parts.some(p => p.waits) ? 'skip' : '');
export const solveHasWork = a => asLines(a).ln.length > 0;
export const solveDone = a => { const A = asLines(a); return A.ln.some(l => l.k === 'calc' && /=/.test(l.x || '')) || Object.keys(A.f).some(k => String(A.f[k]).trim() !== ''); };
