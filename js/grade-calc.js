// Grade book maths (THIET-KE-SO-DIEM.md), shared by the page, the server and the checks: no browser code here.
// A book: { scale, decimals, final, letters, items: [node] }; node: { id, name, w, kind: 'group', items: [node], open }
// or { id, name, w, kind: 'col', max, locked, pub, src }. Scores of one student: { [colId]: { v, m, n } }
// (v = number or null, m = '' | 'absent' | 'exempt', n = note).

export const MAX_ITEMS = 300, MAX_DEPTH = 5;

// every node, depth first, with its depth and parent
export function walk(items, fn, depth = 0, parent = null) {
  for (const n of items || []) { fn(n, depth, parent); if (n.kind === 'group') walk(n.items, fn, depth + 1, n); }
}
export const cols = book => { const out = []; walk(book.items, n => { if (n.kind === 'col') out.push(n); }); return out; };
export const findNode = (book, id) => { let f = null; walk(book.items, n => { if (n.id === id) f = n; }); return f; };

// a node's share (0..1) for one student, or null (nothing to count yet); final: an empty column counts 0
export function share(node, scores, final) {
  if (node.kind === 'col') {
    const s = scores?.[node.id];
    if (s?.m === 'exempt') return null;
    if (s?.m === 'absent') return 0;
    if (typeof s?.v === 'number' && node.max > 0) return Math.max(0, Math.min(1, s.v / node.max));
    return final ? 0 : null;
  }
  let sum = 0, wsum = 0;
  for (const c of node.items || []) {
    const p = share(c, scores, final);
    if (p == null || !(c.w > 0)) continue;
    sum += c.w * p; wsum += c.w;
  }
  return wsum > 0 ? sum / wsum : null;
}
export const total = (book, scores) => share({ kind: 'group', items: book.items }, scores, !!book.final);

// on the book's scale (10), rounded to its decimals (1)
export function onScale(book, p) {
  if (p == null) return null;
  const k = 10 ** (book.decimals ?? 1);
  return Math.round(p * (book.scale || 10) * k + 1e-9) / k;
}

// the weights of a group's children: their sum (100 is what a teacher expects)
export const weightSum = items => (items || []).reduce((a, n) => a + (Number(n.w) || 0), 0);

// how a group's mark is made, for the hover text: 'Nghe 8 × 30% + Nói 7 × 30% … ÷ 90%'
export function formula(book, node, scores) {
  const parts = [], dec = v => String(v).replace('.', ',');
  let wsum = 0;
  for (const c of node.items || []) {
    const p = share(c, scores, !!book.final);
    const shown = c.kind === 'col' ? (p == null ? '—' : `${dec(Math.round(p * c.max * 100) / 100)}/${dec(c.max)}`) : (p == null ? '—' : `${dec(onScale(book, p))}/${dec(book.scale || 10)}`);
    parts.push(`${c.name} ${shown} × ${dec(c.w)}%`);
    if (p != null && c.w > 0) wsum += c.w;
  }
  return `${parts.join(' + ')}  ÷ ${dec(wsum)}%`;
}

// letter grade and the 4-point scale (common credit-system table, Vietnam) from a mark on 10
export const LETTERS = [[8.5, 'A', 4], [8, 'B+', 3.5], [7, 'B', 3], [6.5, 'C+', 2.5], [5.5, 'C', 2], [5, 'D+', 1.5], [4, 'D', 1], [0, 'F', 0]];
export function letter(mark10) {
  if (mark10 == null) return null;
  const r = LETTERS.find(([min]) => mark10 + 1e-9 >= min);
  return { letter: r[1], gpa: r[2] };
}

// a typed cell: '8,5' → 8.5; 'v' / 'vắng' → absent; 'm' / 'miễn' → exempt; '' → empty; otherwise an error
export function parseCell(text, max) {
  const s = String(text ?? '').trim().toLowerCase();
  if (!s) return { v: null, m: '' };
  if (/^(v|vắng|vang|absent|a)$/.test(s)) return { v: null, m: 'absent' };
  if (/^(m|miễn|mien|exempt|e)$/.test(s)) return { v: null, m: 'exempt' };
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > max) return { error: true };
  return { v: Math.round(n * 100) / 100, m: '' };
}
export const cellText = s => (!s ? '' : s.m === 'absent' ? 'v' : s.m === 'exempt' ? 'm' : typeof s.v === 'number' ? String(s.v).replace('.', ',') : '');

// ready-made frames (a teacher picks one when making a book; ids are made unique when it is copied)
const col = (id, name, w, max = 10) => ({ id, name, w, kind: 'col', max });
const grp = (id, name, w, items) => ({ id, name, w, kind: 'group', items, open: true });
export const skills4 = (p, name) => grp(p, name, 100, [col(`${p}n`, 'Nghe', 30), col(`${p}s`, 'Nói', 30), col(`${p}d`, 'Đọc', 10), col(`${p}v`, 'Viết', 20), col(`${p}g`, 'Từ vựng – Ngữ pháp', 10)]);
export const FRAMES = {
  chung: { name: ['Học phần chung (30 – 20 – 50)', 'General (30 – 20 – 50)'], items: () => [
    grp('qt', 'Quá trình', 30, [{ ...skills4('t1', 'Bài test 1'), w: 50 }, { ...skills4('t2', 'Bài test 2'), w: 50 }]),
    grp('gk', 'Giữa kỳ', 20, [col('gk1', 'Điểm giữa kỳ', 100)]),
    grp('ck', 'Cuối kỳ', 50, [col('ck1', 'Điểm cuối kỳ', 100)])] },
  a1: { name: ['Tiếng Anh A1 – Sinh viên (theo sổ tay)', 'English A1 – Students (handbook)'], items: () => [
    col('cc', 'Chuyên cần', 5),
    grp('tx', 'Thường xuyên', 20, [col('tx1', 'Quizlet (sổ tay từ vựng)', 20), col('tx2', 'Bài tập Canvas', 20), col('tx3', 'Bookworm (4 cuốn)', 20),
      col('tx4', 'Video theo cặp (4)', 20), col('tx5', 'Portfolio 12 bài viết', 20)]),
    grp('gk', 'Giữa kỳ', 20, [col('gk1', 'Nghe – Đọc – Viết (60 phút)', 50), col('gk2', 'Nói vấn đáp', 50)]),
    grp('ck', 'Cuối kỳ', 50, [col('ck1', 'Nghe – Đọc – Viết (60 phút)', 50), col('ck2', 'Nói vấn đáp', 50)])] },
  trong: { name: ['Sổ trống', 'Empty'], items: () => [col('c1', 'Cột 1', 100)] },
};
