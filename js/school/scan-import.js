// Door 1: turn a scanned paper test into a draft test (the same question layout as de-co/de.json, see exam.js).
// Input: the result.json of the shared tool doc-scan (contract doc-scan/1: pages -> blocks in reading order, with
// marker "A." .. "D." on answer options, points / difficulty taken from "(M1 – 1 điểm)", picture crops).
// Output: { title, questions: [{ number, type, prompt, options?, correct: null, points, level?, pics: [], doubt }] }.
// The answer key is not on a blank sheet: `correct` stays null until a parent marks it; `doubt` lists what a parent
// should check (low confidence, a number guessed between neighbours, a question without text).
// Pure function: works in the browser and in node (tools/scan-import.mjs).

const QUESTION = /^(?:C[âa]u|Bài)\s*(\d{1,2})\s*[.:)]?\s*/i;
const OPTION = /^[A-D]\.$/;
const SUB = /^([a-h])\s*[.)]\s*/;                       // "a. …" / "b) …": a part of one question, typed by hand
const PART = /^[a-h][.)]$/;                              // newer doc-scan: Word's own list a. b. c. kept as written
const SECTION = /^(?:[IVX]{1,4}\s*[.\-:]\s*)?PHẦN\b|^[IVX]{1,4}\s*[.\-:]/i;   // "II. PHẦN TỰ LUẬN": a new part of the test
const POINTS_HOLE = /^[.…\s]*đ(?:iểm)?(?=\s|$)[\s:.]*/i; // "Câu 1: .. đ": the points were left blank
const DOUBT_CONF = 0.75;
const WRITE_HINT = /Bài giải|Trả lời|Viết (?:câu|đoạn|bài)|Em hãy viết|Giải bài toán/i;
const BLANK = /\.{2,}|…|_{3,}/g;
const ASKS = /[:?]\s*$|\.{3,}|…|_{3,}/;                 // reads like a question (ends with ':' or '?', or has a blank)
const MATCH = /^\s*(?:[a-d]\)\s*)?nối\b/i;                 // "Nối …": a matching, the child joins the cards
const COLUMN = /đặt tính/i;                              // "Đặt tính rồi tính": sums done in columns, as on paper
const SUM = /(\d{1,4})\s*([+\-–−])\s*(\d{1,4})(?![\d,])/g;

// the sums of a "Đặt tính rồi tính" question, each with its result (null when there is none)
export function columnSums(text) {
  const seen = new Set(), out = [];
  for (const m of String(text).matchAll(SUM)) {
    const a = +m[1], b = +m[3], plus = m[2] === '+', c = plus ? a + b : a - b;
    const label = `${a} ${plus ? '+' : '-'} ${b}`;
    if (c < 0 || seen.has(label)) continue;
    seen.add(label); out.push({ label, answer: String(c) });
  }
  return out;
}

// "45;37  B.25;37  C.72;45" (answer A numbered by Word, B and C typed on the same line) -> three options; null if not a row
export function splitOptionRow(text) {
  const re = /(?:^|\s)([B-F])\.\s*/g, cuts = [];
  let m;
  while ((m = re.exec(text))) if (m[1] === String.fromCharCode(66 + cuts.length)) cuts.push({ at: m.index, end: m.index + m[0].length });
  if (!cuts.length) return null;
  const out = [text.slice(0, cuts[0].at)];
  cuts.forEach((c, i) => out.push(text.slice(c.end, cuts[i + 1] ? cuts[i + 1].at : text.length)));
  return out.map(x => x.replace(/^A\.\s*/, '').trim());
}

export function examFromScan(result, { title } = {}) {
  if (result?.schema !== 'doc-scan/1') throw new Error('not a doc-scan/1 result');
  const blocks = result.pages.flatMap((p, k) => p.blocks.map(b => ({ ...b, page: k + 1 })));
  const questions = [];
  let cur = null, head = [], group = null, newPart = false;
  const clean = b => (b.text || '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
  const open = (b, number, rest) => {
    cur = { number, prompt: rest, options: [], points: b.points ?? null, level: b.difficulty ?? null, pics: [], conf: [b.confidence], doubt: [], newPart };
    newPart = false;
    if (b.confidence != null && b.confidence <= 0.5) cur.doubt.push('số câu đọc không rõ');
    questions.push(cur);
  };
  // a part (a, b, c …) of question `group`: the question's own first part reuses it, the next ones are new questions
  const openPart = (b, text, given) => {
    const letter = given || String.fromCharCode(97 + group.parts);   // the letter the test shows, when known
    group.parts++;
    if (cur === group.q && !cur.options.length && !cur.pics.length && group.parts === 1) {
      cur.prompt = (cur.prompt ? `${cur.prompt}\n` : '') + `${letter}) ${text}`;
    } else open(b, group.number, `${letter}) ${text}`);
    cur.part = letter;
  };
  // a row of options (inline "A. … B. … C. …") or the first single option "A." comes next
  const rowOf = b => (b.type === 'list_item' && OPTION.test(b.marker || '')) || (b.type !== 'picture' && /^A\.\s*\S/.test(clean(b))) ? splitOptionRow(clean(b)) : null;
  const nextOf = i => { let j = i + 1; while (blocks[j]?.type === 'picture') j++; return blocks[j]; };
  const rowNext = i => { const n = nextOf(i); return !!n && (rowOf(n)?.length || 0) >= 2; };
  const optionsNext = i => { const n = nextOf(i); return rowNext(i) || (!!n && n.type === 'list_item' && n.marker === 'A.'); };
  blocks.forEach((b, i) => {
    let text = clean(b);
    const m = b.type !== 'picture' && QUESTION.exec(text);
    if (m) {
      text = text.slice(m[0].length).replace(POINTS_HOLE, '');
      const sub = SUB.exec(text);
      open(b, +m[1], sub ? '' : text);
      cur.head = true;
      group = { q: cur, number: +m[1], parts: 0 };
      if (sub) openPart(b, text.slice(sub[0].length), sub[1]);
      return;
    }
    if (b.type !== 'picture' && b.type !== 'list_item' && SECTION.test(text)) { cur = null; group = null; newPart = true; return; }
    if (!cur) { if (['title', 'heading', 'header'].includes(b.type) && text) head.push(text); return; }
    if (b.points != null && cur.points == null) cur.points = b.points;
    if (b.difficulty && !cur.level) cur.level = b.difficulty;
    if (b.type === 'picture') { if (b.image) cur.pics.push(b.image); return; }
    const row = rowOf(b);
    if (row && row.length >= 2) {
      row.forEach((t, k) => cur.options.push({ key: String.fromCharCode(65 + cur.options.length), text: t, conf: b.confidence, pic: null }));
    } else if (b.type === 'list_item' && PART.test(b.marker || '') && group) {
      openPart(b, text, b.marker[0]);                             // a part of the question (Word list a., b., c.)
    } else if (b.type !== 'list_item' && SUB.test(text) && group && optionsNext(i)) {
      openPart(b, text.slice(SUB.exec(text)[0].length), SUB.exec(text)[1]);   // "e. Trong phép tính …" typed by hand
    } else if (b.type === 'list_item' && OPTION.test(b.marker || '') && group && (ASKS.test(text) || rowNext(i)) && optionsNext(i)) {
      openPart(b, text);                                          // a numbered part (Word list a, b, c read as A., B., C.)
    } else if (b.type === 'list_item' && OPTION.test(b.marker || '')) {
      cur.options.push({ key: b.marker[0], text, conf: b.confidence, pic: b.image || null });
    } else if (!['footer', 'header'].includes(b.type) && text) {
      cur.prompt += (cur.prompt ? '\n' : '') + text;
    }
    if (b.confidence != null) cur.conf.push(b.confidence);
  });
  // how many options this test usually gives (grade 2 sheets often have three): fewer than that is worth a look
  const counts = questions.filter(q => q.options.length >= 2).map(q => q.options.length);
  const usual = counts.length ? Math.max(...counts.filter(n => counts.filter(x => x === n).length * 2 >= counts.length), 0) || 4 : 4;
  for (const q of questions) {
    const low = q.conf.filter(c => c != null && c < DOUBT_CONF).length;
    if (low) q.doubt.push(`${low} dòng đọc chưa chắc`);
    const keys = q.options.map(o => o.key).join('');
    if (q.options.length >= 2) {
      q.type = 'choice';
      // options should run A, B, C … without a gap, and as many as the test usually gives
      const run = 'ABCDEF'.slice(0, q.options.length);
      if (keys !== run || q.options.length < usual || q.options.length > 4) q.doubt.push(`có ${q.options.length} đáp án (${keys.split('').join(', ')}): đủ chưa?`);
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
  // "Đặt tính rồi tính" (and its parts b, c …): one column sum per box, the result worked out for the parent to check
  let colNum = null, parts = 0;
  questions.forEach((q, i) => {
    if (q.head) {
      colNum = COLUMN.test(q.prompt) ? q.number : null;
      // how many parts this question has: up to the next question's head
      parts = 1; while (questions[i + parts] && !questions[i + parts].head) parts++;
    }
    if (colNum == null || q.number !== colNum || q.type === 'choice') return;
    // a question split in parts a, b, c …: each part is one sum (the reader may repeat the neighbours' text)
    const sums = columnSums(q.prompt).slice(0, parts > 1 ? 1 : 12);
    if (!sums.length) return;
    const first = q.prompt.split('\n')[0].replace(SUM, '').replace(BLANK, '').replace(/[=\s]+$/, '').trim();
    q.prompt = COLUMN.test(first) ? first : `${first} Đặt tính rồi tính`.trim();
    q.type = 'fields'; q.column = true; q.fields = sums; delete q.blanks;
    q.doubt.push('đáp số do máy tính sẵn: soát lại phép tính');
  });
  // ... then the parts come back together: one question with every sum in columns, as on the paper
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    // (a part "a)" again starts another set of sums: the "Câu …" before it was not read)
    if (!q.column || !(q.head || q.part === 'a')) continue;
    let j = i + 1;
    while (questions[j] && !questions[j].head && questions[j].column && questions[j].part !== 'a') j++;
    if (j === i + 1 || (questions[j] && !questions[j].head && !questions[j].column)) continue;   // no parts, or a part of another kind
    const parts = questions.splice(i + 1, j - i - 1);
    for (const x of parts) for (const f of x.fields) if (!q.fields.some(g => g.label === f.label)) q.fields.push(f);
    for (const x of parts) q.pics.push(...x.pics);
    q.prompt = q.prompt.replace(/^[a-h]\)\s*/, '');
    if (!COLUMN.test(q.prompt)) q.prompt = 'Đặt tính rồi tính:';
  }
  // "Nối …": a matching; the reader cannot tell which card joins which, so the parent types the pairs
  for (const q of questions) if (q.type !== 'choice' && !q.column && MATCH.test(q.prompt)) {
    q.type = 'fields'; q.match = true; q.blanks = Math.max(3, q.blanks || 0);
    q.doubt.push('câu nối: ghi từng cặp (ô trái, ô phải nối với nó)');
  }
  // numbers should run 1, 2, 3 …: flag gaps and repeats
  // (a part a, b … keeps its question's number; a new part of the test "II. …" may start again from 1)
  const heads = questions.filter(q => q.head);
  heads.forEach((q, i) => {
    const prev = heads[i - 1];
    if (!prev || (q.newPart && q.number === 1)) return;
    if (q.number !== prev.number + 1) q.doubt.push(`số câu không liền (sau câu ${prev.number})`);
  });
  // the test numbers its questions 1, 2, 3 …: the parts become questions of their own, the prompt keeps "a)"
  questions.forEach((q, i) => { q.number = i + 1; delete q.part; delete q.newPart; delete q.head; });
  return { title: title || head[0] || result.source?.file || 'Đề mới', questions };
}
