// Checks of the Bài giải frame (THIET-KE-BAI-GIAI.md bản 2): expressions, keys read from model answers, marking,
// and every generated word problem: it has a key and its model solution gets full points. Run: node tools/kiem-tra-bai-giai.mjs
const E = await import(new URL("../js/school/expr.js", import.meta.url));
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } };
ok(E.checkLine('32−8=24').ok, 'simple'); ok(E.checkLine('(5+3)×4=8×4=32').ok, 'chain');
ok(E.checkLine('(5+3)×4=8×4=32').vals.join() === '8,32', 'vals ' + E.checkLine('(5+3)×4=8×4=32').vals);
ok(!E.checkLine('5+3×4=32').ok, 'precedence'); ok(E.checkLine('5+3×4=17').ok, 'prec2');
ok(E.checkLine('17:5=3dư2').ok && E.checkLine('17:5=3dư2').v === '3r2', 'rem'); ok(!E.checkLine('17:5=3dư7').ok, 'rem bad');
ok(!E.checkLine('7:2=3', { intDiv: true }).ok, 'intdiv'); ok(!E.checkLine('32-8').ok, 'noeq'); ok(!E.checkLine('3+=4').ok, 'bad');
const P = 'Năm nay bố 32 tuổi, con 8 tuổi. Hỏi: a) Bố hơn con bao nhiêu tuổi? b) Sau 3 năm nữa, bố hơn con bao nhiêu tuổi?';
const A = 'a) Bố hơn con số tuổi là: 32 − 8 = 24 (tuổi). b) Sau 3 năm nữa, bố vẫn hơn con 24 tuổi (vì mỗi năm ai cũng thêm 1 tuổi). Đáp số: a) 24 tuổi; b) 24 tuổi. (Mỗi phần 0,5 điểm)';
const key = E.keyFromText(P, A); 
const q = { prompt: P, key, grade: 2 };
let g = E.gradeSolve(q, { v: 2, ln: [{ p: 'a', k: 'say', t: 'Bố hơn con số tuổi là:' }, { p: 'a', k: 'calc', x: '32−8=24' }, { p: 'b', k: 'say', t: 'vẫn 24' }], f: { a: '24', b: '24' } }, '11', 1);
ok(Math.abs(g.pts - 1) < 1e-9, 'full pts');
g = E.gradeSolve(q, { v: 2, ln: [{ p: 'a', k: 'calc', x: '32−8=24' }], f: { a: '25', b: '24' } }, '', 1); ok(Math.abs(g.pts - 0.5) < 1e-9 && !g.waits, 'part');
g = E.gradeSolve(q, { v: 2, ln: [{ p: 'a', k: 'calc', x: '24=24' }], f: {} }, '', 1); ok(g.lines[0].st === 'bad', 'guess');
const P2 = 'Huy có 19 ngôi sao, Minh có nhiều hơn Huy 26 ngôi sao. Hỏi cả hai bạn có tất cả bao nhiêu ngôi sao?';
const A2 = 'Số ngôi sao của Minh là: 19 + 26 = 45 (ngôi sao). Cả hai bạn có số ngôi sao là: 19 + 45 = 64 (ngôi sao). Đáp số: 64 ngôi sao. (Mỗi bước 0,5 điểm)';
const k2 = E.keyFromText(P2, A2), q2 = { prompt: P2, key: k2 };
g = E.gradeSolve(q2, { v: 2, ln: [{ p: '', k: 'calc', x: '19+(19+26)=19+45=64' }], f: { '': '64' } }, '', 1); ok(Math.abs(g.pts - 0.75) < 1e-9, 'combined');
g = E.gradeSolve(q2, { st: [{ w: ['a'], a: '19', op: '+', b: '26', r: '45' }, { w: ['b'], a: '45', op: '+', b: '19', r: '64' }], f: '64' }, '11', 1); ok(Math.abs(g.pts - 1) < 1e-9, 'old answer');
const k3 = E.keyFromText('Có 37 học sinh, mỗi thuyền chở được 5 học sinh. Hỏi cần ít nhất bao nhiêu chiếc thuyền?', '37 : 5 = 7 (dư 2). 7 thuyền chở được 35 bạn, còn 2 bạn cần thêm 1 thuyền nữa. Cần ít nhất 8 chiếc thuyền. Đáp số: 8 chiếc thuyền. (Phép chia 0,5đ; lập luận và đáp số 0,5đ)');
ok(k3 && k3.rem, "rem key");
const k4 = E.keyFromText('Tìm một số, biết rằng lấy số đó cộng với 20 rồi trừ đi 5 thì được 40.', 'Số trước khi trừ 5 là: 40 + 5 = 45. Số cần tìm là: 45 − 20 = 25. Đáp số: 25. (Mỗi bước 0,5 điểm)'); ok(k4 && k4.parts[0].lines.length === 4, "find x");
const k5 = E.keyFromText('Chiều dài 12 m, chiều rộng 5 m.', 'Chu vi mảnh vườn là: (12 + 5) × 2 = 34 (m). Đáp số: 34 m. (Lời giải 0,25đ; phép tính 0,5đ; đáp số 0,25đ)'); ok(k5 && k5.given.indexOf("2") >= 0, "given 2");
const G = await import(new URL("../js/school/exam-gen.js", import.meta.url));

let solve = 0, man = 0; const bad = new Set();
for (const grade of [2, 3]) for (const term of [1, 2]) for (const end of [false, true]) for (let seed = 1; seed < 400; seed++) {
  const t = G.makeTest({ grade, subject: 'toan', term, end }, seed); if (!t) continue;
  for (const q of t.questions) if (q.tag === 'Toán có lời văn') {
    if (q.type === 'solve') { solve++;
      // the key's own model solution gets full points
      const ln = []; q.key.parts.forEach(p => p.lines.forEach(l => ln.push(l.say ? { p: p.id, k: 'say', t: l.say } : { p: p.id, k: 'calc', x: l.calc })));
      const f = {}; q.key.parts.forEach(p => f[p.id] = p.ans);
      const g = E.gradeSolve(q, { v: 2, ln, f }, '1'.repeat(40), 1);
      if (Math.abs(g.pts - 1) > 1e-9) bad.add(g.pts + ' ' + q.answer.slice(0, 90));
    } else { man++; bad.add('MANUAL ' + q.answer.slice(0, 80)); }
  }
}
[...bad].slice(0, 10).forEach(x => { console.log('FAIL', x); process.exitCode = 1; });
console.log(process.exitCode ? 'Có lỗi.' : `Bài giải ổn: ${solve} bài toán có lời văn sinh thử, bài mẫu đủ điểm.`);
