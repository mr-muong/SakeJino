// Mixed tests ("bài thi trộn", THIET-KE-BAI-THI.md). A library test with test.mix = { pool, options, from }:
// pool[k] lists other questions of the same kind and points for question k (taken, when the teacher made it, from tests
// of the same frame). Each attempt draws one version from a seed: one question per place, and with 'options' the
// choices in a new order. The attempt keeps its seed, so the same version is shown again when the answers are looked at.

// a small seeded random (mulberry32)
function rand(seed) {
  // spread the seed first: seeds close together (1, 2, 3…) would start alike
  let a = Math.imul((seed >>> 0) ^ 0x9E3779B9, 0x85EBCA6B) >>> 0;
  a = Math.imul(a ^ (a >>> 13), 0xC2B2AE35) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export const newSeed = () => Math.floor(Math.random() * 2147483647) + 1;

// the version of a mixed test for a seed (a test without mix: itself)
export function mixTest(src, seed) {
  if (!src?.mix) return src;
  const s = seed || newSeed(), r = rand(s);
  const questions = src.questions.map((q0, k) => {
    const alts = [q0, ...(src.mix.pool[k] || [])];
    const q = { ...alts[Math.floor(r() * alts.length)], number: q0.number };
    if (src.mix.options && q.type === 'choice') {
      const order = q.options.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      q.options = order.map(i => q.options[i]);
      q.correct = order.indexOf(q.correct);
      q.answer = `${'ABCDEF'[q.correct]}. ${q.options[q.correct]}`;
    }
    return q;
  });
  return { ...src, questions, seed: s };
}

// a test's frame: grade, subject, and the kind and points of each question in order (a reading passage makes it its own)
export const frameKey = x => [x.grade, x.subject, x.passage ? `p:${x.id}` : '', ...x.questions.map(q => `${q.type}:${q.points}`)].join('|');
const KIND = { choice: ['trắc nghiệm', 'choice'], fields: ['điền', 'fill-in'], manual: ['tự luận', 'written'] };
// "10 câu: 6 trắc nghiệm, 2 điền, 2 tự luận · 10 điểm"
export function frameText(x, tr) {
  const n = {};
  for (const q of x.questions) n[q.type] = (n[q.type] || 0) + 1;
  const pts = Math.round(x.questions.reduce((a, q) => a + q.points, 0) * 100) / 100;
  return `${x.questions.length} ${tr(['câu', 'questions'])}: ${Object.keys(KIND).filter(k => n[k]).map(k => `${n[k]} ${tr(KIND[k])}`).join(', ')} · ${pts} ${tr(['điểm', 'pt'])}`;
}
