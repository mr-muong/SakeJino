// Door 1: turn a scanned paper test into a draft test (the same question layout as de-co/de.json, see exam.js).
// Input: the result.json of the shared tool doc-scan (contract doc-scan/1: pages -> blocks in reading order, with
// marker "A." .. "D." on answer options, points / difficulty taken from "(M1 – 1 điểm)", picture crops).
// Output: { title, questions: [{ number, type, prompt, options?, correct: null, points, level?, pics: [], doubt }] }.
// The answer key is not on a blank sheet: `correct` stays null until a parent marks it; `doubt` lists what a parent
// should check (low confidence, a number guessed between neighbours, a question without text).
// Pure function: works in the browser and in node (tools/scan-import.mjs).

const QUESTION = /^(?:C[âa]u|Bài)\s*(\d{1,2})\s*[.:)]?\s*/i;
const OPTION = /^[A-D]\.$/;
const DOUBT_CONF = 0.75;
const WRITE_HINT = /Bài giải|Trả lời|Viết (?:câu|đoạn|bài)|Em hãy viết|Giải bài toán/i;
const BLANK = /\.{2,}|…|_{3,}/g;

export function examFromScan(result, { title } = {}) {
  if (result?.schema !== 'doc-scan/1') throw new Error('not a doc-scan/1 result');
  const blocks = result.pages.flatMap((p, k) => p.blocks.map(b => ({ ...b, page: k + 1 })));
  const questions = [];
  let cur = null, head = [];
  const open = (b, number, rest) => {
    cur = { number, prompt: rest, options: [], points: b.points ?? null, level: b.difficulty ?? null, pics: [], conf: [b.confidence], doubt: [] };
    if (b.confidence != null && b.confidence <= 0.5) cur.doubt.push('số câu đọc không rõ');
    questions.push(cur);
  };
  for (const b of blocks) {
    const text = (b.text || '').replace(/\s+/g, ' ').trim();
    const m = b.type !== 'picture' && QUESTION.exec(text);
    if (m) { open(b, +m[1], text.slice(m[0].length)); continue; }
    if (!cur) { if (['title', 'heading', 'header'].includes(b.type) && text) head.push(text); continue; }
    if (b.points != null && cur.points == null) cur.points = b.points;
    if (b.difficulty && !cur.level) cur.level = b.difficulty;
    if (b.type === 'list_item' && OPTION.test(b.marker || '')) {
      cur.options.push({ key: b.marker[0], text, conf: b.confidence, pic: b.image || null });
    } else if (b.type === 'picture') {
      if (b.image) cur.pics.push(b.image);
    } else if (!['footer', 'header'].includes(b.type) && text) {
      cur.prompt += (cur.prompt ? '\n' : '') + text;
    }
    if (b.confidence != null) cur.conf.push(b.confidence);
  }
  for (const q of questions) {
    const low = q.conf.filter(c => c != null && c < DOUBT_CONF).length;
    if (low) q.doubt.push(`${low} dòng đọc chưa chắc`);
    const keys = q.options.map(o => o.key).join('');
    if (q.options.length >= 2) {
      q.type = 'choice';
      // school tests almost always give A–D: fewer (or a gap) is worth a look
      if (keys !== 'ABCD') q.doubt.push(`có ${q.options.length} đáp án (${keys.split('').join(', ')}): đủ chưa?`);
      q.options = q.options.map(o => o.text || (o.pic ? `Hình ${o.key}` : o.key));
    } else {
      delete q.options;
      const blanks = (q.prompt.match(BLANK) || []).length;
      q.type = WRITE_HINT.test(q.prompt) || !blanks ? 'manual' : 'fields';
      if (q.type === 'fields') q.blanks = blanks;
    }
    if (!q.prompt) q.doubt.push('không đọc được đề');
    q.correct = null;
    if (q.points == null) q.points = 1;
    delete q.conf;
  }
  // numbers should run 1, 2, 3 …: flag gaps and repeats
  questions.forEach((q, i) => { if (i && q.number !== questions[i - 1].number + 1) q.doubt.push(`số câu không liền (sau câu ${questions[i - 1].number})`); });
  return { title: title || head[0] || result.source?.file || 'Đề mới', questions };
}
