// Draft a test from a doc-scan result: node tools/scan-import.mjs <result.json> [--truth de.json --exam math-1]
// Prints the draft (JSON) and a short summary; with --truth it compares question types and options with a known test.
import { readFileSync } from 'node:fs';
import { examFromScan } from '../js/school/scan-import.js';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const res = JSON.parse(readFileSync(args[0], 'utf8'));
const draft = examFromScan(res);
const truthFile = opt('--truth'), examId = opt('--exam');
if (!truthFile) { console.log(JSON.stringify(draft, null, 1)); process.exit(0); }

const exam = JSON.parse(readFileSync(truthFile, 'utf8')).exams.find(e => e.id === examId);
const norm = s => String(s).normalize('NFC').replace(/[−–—]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
let typeOk = 0, optOk = 0, optAll = 0, doubts = 0;
const notes = [];
for (const t of exam.questions) {
  const q = draft.questions.find(x => x.number === t.number);
  if (!q) { notes.push(`câu ${t.number}: không có`); continue; }
  doubts += q.doubt.length ? 1 : 0;
  // the class tests mark written answers 'manual' and fill-ins 'fields'; a fill-in with no dots on the sheet reads as manual
  if (q.type === t.type || (t.type !== 'choice' && q.type !== 'choice')) typeOk++; else notes.push(`câu ${t.number}: dạng ${q.type} / ${t.type}`);
  if (t.type === 'choice') t.options.forEach((o, k) => { optAll++; if (q.options && norm(q.options[k]) === norm(o)) optOk++; else notes.push(`câu ${t.number} ${'ABCD'[k]}: ${q.options?.[k]} / ${o}`); });
}
console.log(`${examId}: ${draft.questions.length} câu, dạng đúng ${typeOk}/${exam.questions.length}, đáp án đúng nguyên văn ${optOk}/${optAll}, câu cần ba mẹ xem lại ${doubts}`);
for (const n of notes.slice(0, 8)) console.log('  ' + n);
