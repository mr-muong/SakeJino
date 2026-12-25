// Door 1 tests ("Thi", THIET-KE-2-CUA.md part 3b). Every test has the same layout and plays the same way:
//   - the class 2C6 practice tests (de-co/de.json: made by the class parents' board from the homeroom teacher's material,
//     used with the user's OK, family use only), kept exactly as they are;
//   - generated mid-term and end-of-term tests for each subject and term (exam-gen.js), new every time, built on the
//     same layout as the class tests.
// Three kinds of question:
//   choice - pick one option            fields - fill boxes (pick, or type); the points are shared between the boxes
//            (column: true = "Đặt tính rồi tính": each box is a sum "a + b" set out in columns, the child types the
//            result digit by digit under the line, ones first, as on paper)
//            (match: true = "Nối": the labels on the left, the answers on the right; the child drags (or taps) one to
//            the other and a line joins them; q.right lists the right-hand cards when there are more than the answers)
//   speak  - read sentences aloud (🎤, THIET-KE-BAI-NOI.md step 4): each line is kept as 'p:<id>' (the machine heard it),
//            'w:<id>' / 'w' (a grown-up listens), 's' (no microphone: said to a parent); all heard -> full points, else a
//            parent marks it like a written answer (the recordings play in the marking screens)
//   manual - written answers (word problems, sentences, a paragraph, dictation): done on paper, a parent marks them with
//            the answer key after the test is handed in (full / half / not yet / skip). The child may photograph the
//            paper answer (photos.js): the parent, or the teacher of a linked class, looks at it while marking
// Score = points scaled to 10 (to the half point). 5 or more passes: 🥉 5–6, 🥈 7–8, 🥇 9–10. Kept in state.exams[id]
// (best, last, time, tries, missed questions), synced like stars. A countdown runs; parents choose in the Parents' Corner
// whether time-up hands the test in (state.examStop).
import { gradeById, subjectOf, topicsOf } from './index.js';
import { state, save } from '../store.js';
import { examCard } from '../cards.js';
import { t, tr, addText } from '../i18n.js';
import * as art from '../art.js';
import { sfx, speak, speakEn, speakVi, warmSpeech, toggleRead } from '../sound.js';
import { makeTest, topicTestable } from './exam-gen.js';
import { mixTest } from './mix.js';
import { acct, getBoard, isClass, isAdmin, syncNow } from '../account.js';
import { R } from '../adult/paths.js';
import { dragDrop } from '../games/kit.js';
import { shrink, addPhoto, removePhoto, newPhotoId, thumbsHtml } from './photos.js';
import { solveHtml, bindSolve, workHtml, bindSayMarks, solvePoints, solveDone, solvePending, solveHasWork, replyText, replyHtml } from './solve.js';
import { withGroups, wgHtml, wgTextHtml, wgDrop, wgRemove, wgDone, wgPending, wgPoints, wgWorkHtml, wgBindMarks } from './wgroup.js';
import { canRecord, canSend, recordTake, sendTake, takeId, micClose } from '../mic.js';
import { ask } from '../dialog.js';

addText({
  examTitle: ['Lâu đài thi', 'Test castle'],
  examSubAny: ['Đề thi giữa kì, cuối kì: mở khi đã soạn xong cả học kì. Toán có lời văn con làm trong khung Bài giải, câu viết Tiếng Việt làm ra giấy; Ba Mẹ chấm phần lời. Từ 5 điểm là đạt.', 'Mid-term and end-of-term tests: they open once the whole term is ready. Word problems go in the solution frame, Vietnamese writing on paper; a parent marks the words. 5 points or more is a pass.'],
  examNotYet: ['Đề mở khi soạn xong các bài của học kì này.', 'Tests open once this term\'s lessons are ready.'],
  examSub: ['Đề thi giữa kì, cuối kì và đề ôn của lớp 2C6. Toán có lời văn con làm trong khung Bài giải, câu viết Tiếng Việt làm ra giấy; Ba Mẹ chấm phần lời. Từ 5 điểm là đạt.', 'Mid-term, end-of-term and class 2C6 practice tests. Word problems go in the solution frame, Vietnamese writing on paper; a parent marks the words. 5 points or more is a pass.'],
  examMid: ['Thi giữa kì {n}', 'Mid-term test {n}'],
  examEnd: ['Thi cuối kì {n}', 'End-of-term test {n}'],
  examNew: ['Đề mới mỗi lần', 'A new test every time'],
  examBest: ['Điểm cao nhất: {s}/10', 'Best: {s}/10'],
  examNone: ['Chưa thi', 'Not taken yet'],
  examGo: ['Vào thi', 'Start the test'],
  examAgain: ['Thi lại', 'Try again'],
  examTopic: ['Kiểm tra {name}', 'Test: {name}'],
  examIntro: ['{n} câu · {p} điểm · {m} phút', '{n} questions · {p} points · {m} minutes'],
  examManualN: ['{n} câu tự luận: câu ngắn con nói hoặc gõ ngay trên máy, bài viết dài con làm ra giấy rồi chụp ảnh; nộp bài xong Ba Mẹ chấm theo đáp án.', '{n} written questions: say or type the short ones here, write the long ones on paper and take a photo; a parent marks them at the end.'],
  examCovers: ['Bài thi gồm các chủ đề:', 'The test covers:'],
  examAdvice: ['Nên học xong các chủ đề này trước khi thi: {list}.', 'Better finish these topics first: {list}.'],
  examStopOn: ['Hết giờ thì nộp bài.', 'When time is up, the test is handed in.'],
  examStopOff: ['Hết giờ vẫn làm tiếp được, chỉ ghi lại thời gian.', 'When time is up you can keep going; the time is noted.'],
  examQ: ['Câu {i}/{n}', 'Question {i}/{n}'],
  examTimeUp: ['Hết giờ rồi! Bài làm được nộp.', 'Time is up! The test is handed in.'],
  examTimeUpGo: ['Hết giờ rồi, bé làm tiếp cho xong nhé.', 'Time is up; finish the test anyway.'],
  examDone: ['Nộp bài!', 'Test handed in!'],
  examScore: ['{s}/10 điểm', '{s}/10 points'],
  examPass: ['Đạt rồi! Huy chương đã treo lên bảng vàng.', 'Passed! The medal is on your gold board.'],
  examFail: ['Chưa đạt. Xem lại các câu sai bên dưới rồi thi lại nhé!', 'Not passed yet. Look at the missed questions below and try again!'],
  examTime: ['Thời gian: {t}', 'Time: {t}'],
  examPoints: ['{a}/{b} điểm của đề', '{a}/{b} points of the test'],
  examBoard: ['Bảng vàng', 'Gold board'],
  examDigit: ['ô chữ số thứ {n} từ phải sang', 'digit {n} from the right'],
  examGiven: ['Bài được giao', 'Tests to do'],
  examGivenBy: ['Ba Mẹ / thầy cô giao cho con', 'Given by your parents / teacher'],
  examDue: ['hạn {d}', 'due {d}'],
  examLate: ['quá hạn', 'late'],
  examDone: ['đã làm', 'done'],
  examMedals: ['{n} huy chương', '{n} medals'],
  examMedal1: ['1 huy chương', '1 medal'],
  examQuit: ['Dừng thi? Bài đang làm sẽ không được tính.', 'Stop the test? This attempt will not count.'],
  examView: ['Ba Mẹ xem đề', 'Parents: view the test'],
  examViewAdult: ['Xem đề', 'View the test'],
  examViewMix: ['Bài thi trộn: mỗi lần làm, mỗi câu được lấy từ một trong các đề gốc. Đây là một đề mẫu.', 'A mixed test: each attempt takes every question from one of the tests it mixes. This is one sample.'],
  examViewTitle: ['Ba Mẹ xem đề và đáp án', 'The test and its answers'],
  examViewNote: ['Chỉ để xem: không tính giờ, không chấm điểm, thoát ra lúc nào cũng được.', 'Viewing only: no clock, no score, leave at any time.'],
  examViewMade: ['Đề tự sinh: mỗi lần bé thi các số sẽ khác, dạng câu thì giống đề này.', 'A generated test: the numbers change each time, the kinds of questions stay.'],
  examViewOther: ['Đề khác', 'Another one'],
  examViewPrint: ['In đề', 'Print'],
  examParents: ['Kết quả thi theo đề', 'Test results, test by test'],
  examParentsSub: ['{n} đề đã thi', '{n} tests taken'],
  examSeeWork: ['Xem bài làm', 'See the work'],
  examMarkNow: ['Chấm {n} câu', 'Mark {n}'],
  examStopSet: ['Thi: hết giờ thì nộp bài', 'Tests: hand in when time is up'],
  examTries: ['{n} lần thi', 'Tries: {n}'],
  examReading: ['Bài đọc', 'Reading'],
  examPrev: ['Câu trước', 'Back'],
  examNext: ['Câu sau', 'Next'],
  examSubmit: ['Nộp bài', 'Hand in'],
  examLeft: ['Còn {n} câu chưa làm. Vẫn nộp bài?', '{n} questions are not answered. Hand in anyway?'],
  examSpkTap: ['Nhấn giữ 🎤 trong lúc đọc', 'Hold 🎤 while you read'], examSpkListen: ['Đang nghe… đọc xong thì thả tay', 'Listening… let go when you finish'],
  examSpkCheck: ['Máy đang nghe lại…', 'Checking…'], examSpkOk: ['⭐ Máy nghe rõ rồi!', '⭐ Heard it!'], examSpkLeft: ['Đọc lại cho rõ hơn (còn {n} lần)', 'Read it again, more clearly ({n} left)'],
  examSpkWait: ['👂 Ba Mẹ sẽ nghe lại câu này', '👂 A parent will listen to this one'], examSpkSkip: ['Không nói được ở đây', 'Cannot speak here'],
  examSpkSaid: ['👪 Con đọc cho Ba Mẹ nghe nhé', '👪 Read it to a parent'], examSpkNoMic: ['Máy chưa dùng được micro.', 'The microphone does not work here.'],
  examSpkShort: ['Chưa nghe thấy gì. Con nhấn giữ 🎤 trong lúc đọc, đọc xong mới thả tay nhé', 'Nothing heard. Hold 🎤 while you read, then let go'],
  examSpkRedo: ['Đọc lại', 'Read again'], examSpkRaw: ['🎧 Máy nghe thành:', '🎧 The machine heard:'], examSpkHeard: ['máy nghe rõ', 'heard'], examSpkNot: ['chờ nghe', 'to listen'], examSpkNone: ['chưa đọc', 'not read'], examSpkLive: ['đọc trực tiếp cho Ba Mẹ', 'read to a parent'],
  examTalk: ['Con nói hoặc gõ câu trả lời như khi nói với Ba Mẹ, xong rồi sửa từng chữ (hoặc làm ra giấy rồi chụp ảnh).', 'Say or type your answer, then fix it word by word (or write it on paper and take a photo).'],
  examPaper: ['Con làm câu này ra giấy (hoặc nói cho Ba Mẹ nghe), rồi bấm "Câu sau".', 'Do this one on paper (or say it to a parent), then tap "Next".'],
  examParentKey: ['Dành cho Ba Mẹ: đáp án', 'For parents: the answer'],
  examMatchHelp: ['Kéo từ ô bên trái sang ô bên phải để nối (hoặc chạm ô trái rồi chạm ô phải). Nối lại để đổi, chạm ✕ để bỏ.', 'Drag from a card on the left to one on the right (or tap one, then the other). Join again to change, tap ✕ to undo.'],
  examKeyLocked: ['Ba Mẹ nhập mật khẩu để xem đáp án.', 'A parent enters the password to see the answer.'],
  examMarkGate: ['Phần tự luận do Ba Mẹ chấm. Ba Mẹ nhập mật khẩu để xem đáp án và chấm.', 'A parent marks the written answers: enter the password to see the key and mark.'],
  examMarkOpen: ['Ba Mẹ chấm bài', 'Parent marks now'],
  examMark: ['Ba Mẹ chấm phần tự luận', 'Parents: mark the written answers'],
  examWrongAns: ['Đáp số chưa đúng: máy đã chấm, phần lời giải không có điểm.', 'The answer is wrong: marked by the page, no points for the lời giải.'],
  examNoWork: ['Không có bước nào để chấm: câu này 0 điểm.', 'No steps to mark: 0 points for this question.'],
  examMarkHint: ['Xem bài con làm, so với đáp án rồi chọn điểm cho từng câu.', "Check the child's answer against the key and choose a mark for each."],
  examFull: ['Đủ điểm', 'Full'],
  examHalf: ['Nửa điểm', 'Half'],
  examZero: ['Chưa được', 'Not yet'],
  examSkip: ['Chấm sau', 'Later'],
  examWaitQ: ['⏳ Chờ Ba Mẹ chấm (đang tính 0 điểm)', '⏳ Waiting for a grown-up (0 for now)'],
  examWaitN: ['⏳ Còn {n} câu chờ Ba Mẹ chấm, điểm sẽ tăng khi chấm xong.', '⏳ {n} answers wait for a grown-up; the score goes up once they are marked.'],
  examMarkDone: ['Xem điểm', 'See the score'],
  examMarkSave: ['Lưu điểm', 'Save the marks'], examMarkSaved: ['Đã lưu điểm: {s}/10', 'Marks saved: {s}/10'],
  examMarkLater: ['Chấm sau', 'Mark later'],
  examSnap: ['Chụp bài làm', 'Photo of my answer'],
  examSnapNote: ['Chụp rõ phần con viết trên giấy để Ba Mẹ (hoặc cô) xem và chấm.', 'Take a clear photo of what you wrote, for your parents (or teacher) to mark.'],
  examSnapBusy: ['Đang thu nhỏ ảnh…', 'Making the photo small…'],
  examNoPhoto: ['Chưa có ảnh bài làm.', 'No photo of the answer.'],
  examUnmarked: ['Còn {n} câu chưa chấm.', '{n} not marked yet.'],
  examReview: ['Xem lại bài', 'Review'],
  examYour: ['Con chọn', 'Your answer'],
  examKey: ['Đáp án', 'Answer'],
  examMissed: ['Câu sai: ', 'Missed: '],
  boardTitle: ['Bảng thi đua', 'Leaderboard'],
  boardSub: ['Các bạn nhỏ của mọi gia đình cùng thi. Thi tốt các đề để lên hạng nhé!', 'Kids from every family take the tests. Do well to climb the board!'],
  boardAll: ['Bảng tổng', 'Overall'],
  boardByTest: ['Theo đề', 'By test'],
  boardRule: ['Xếp theo số huy chương vàng, bạc, đồng, rồi tổng điểm các đề.', 'Ranked by gold, silver and bronze medals, then the total of all test scores.'],
  boardTestRule: ['Xếp theo điểm cao nhất; bằng điểm thì ai làm nhanh hơn đứng trước.', 'Ranked by best score; on a tie the faster time wins.'],
  boardPoints: ['{n} điểm · {m} đề', '{n} points · {m} tests'],
  boardNone: ['Chưa có bạn nào thi. Con hãy là người đầu tiên!', 'Nobody has taken a test yet. Be the first!'],
  boardPick: ['Chọn một đề để xem ai đứng đầu:', 'Pick a test to see who leads:'],
  boardPeople: ['{n} bạn đã thi', '{n} kids took it'],
  boardOffline: ['Cần mạng và tài khoản gia đình để xem bảng thi đua.', 'The leaderboard needs the network and a family account.'],
  boardYou: ['Con', 'You'],
  boardSet: ['Đưa bé lên bảng thi đua chung (các gia đình cùng xem tên và điểm thi)', 'Show this child on the shared leaderboard (other families see the name and test scores)'],
  examTabTodo: ['Cần chấm ({n})', 'To mark ({n})'], examTabAll: ['Tất cả ({n})', 'All ({n})'],
  examTodoNone: ['Không còn bài nào chờ chấm.', 'Nothing left to mark.'], examNow: ['đang tính {s}/10', '{s}/10 for now'],
  examMarkGone: ['Bài này không còn trong 3 lần làm gần nhất nên không lưu được điểm.', 'This attempt is no longer among the last 3, so the marks cannot be saved.'],
  examMine: ['Bài con đã làm', 'My attempts'], examMineSub: ['Xem lại câu đúng, câu sai và điểm đã chấm (3 lần gần nhất).', 'See what was right and wrong and the marks (last 3 attempts).'],
  examSeeMine: ['Xem lại bài', 'See my work'],
  examWaitShort: ['⏳ Còn {n} câu chờ chấm', '⏳ {n} to be marked'], examMarkedShort: ['✅ Đã chấm xong', '✅ Marked'],
  examNewMark: ['Mới', 'New'], examNews: ['Bài thi đã chấm xong!', 'Your test is marked!'],
  examLoad: ['Không tải được đề. Bé kiểm tra mạng rồi thử lại nhé.', 'Could not load the test. Check the network and try again.'],
});

const MINUTES = { toan: 40, tv: 60, ta: 35 };     // like the school tests
const CLASS_SUBJ = { math: 'toan', vi: 'tv', en: 'ta' };
const IMG = new URL('../../de-co/img/', import.meta.url).href;
// a picture of a class test (file name in de-co/img) or of a library test (server path /api/library/img/…)
const imgSrc = f => (String(f).startsWith('/api/') ? encodeURI(f) : IMG + encodeURIComponent(f));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const br = s => esc(s).replace(/\n/g, '<br>');
const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const num = x => (Math.round(x * 100) / 100).toLocaleString(state.lang === 'vi' ? 'vi-VN' : 'en-GB');
const pts = q => q.points || 1;
// a written answer or a spoken one: a parent marks it (full / half / not yet) unless the machine heard every line
const isMan = q => q.type === 'manual' || q.type === 'speak';
// questions the page marks with words a grown-up may have to look at (lời giải lines, words found in the reading)
const waitQ = q => q.type === 'solve' || q.type === 'wgroup';
// a short written answer (a sentence or two): the child may say or type it; a paragraph, a dictation, reading aloud stay on paper
const longQ = q => pts(q) >= 3 || /Viết đoạn|đoạn văn|Nghe\s*[–-]\s*viết|Đọc thành tiếng|Write a (short )?(paragraph|text)/i.test(`${q.tag || ''} ${q.prompt || ''}`);
const shortQ = q => q.type === 'manual' && !longQ(q);
const spk = v => { const m = /^([pws])(?::([a-f0-9]{16,32}))?$/.exec(String(v || '')); return m ? { st: m[1], id: m[2] || '' } : null; };
// the lines of a spoken answer: sentence, state, ▶ to hear the take
const spkLines = (q, a) => `<ul class="co-spkl">${q.lines.map((l, j) => { const v = spk(a?.[j]);
  return `<li>${l.emoji || ''} <b lang="en">${esc(l.s)}</b> <small class="muted">${!v ? t('examSpkNone') : v.st === 'p' ? '✅ ' + t('examSpkHeard') : v.st === 's' ? t('examSpkLive') : '👂 ' + t('examSpkNot')}</small>
    ${v?.id ? `<button class="btn sm" data-rec="${v.id}" aria-label="▶">▶</button>` : ''}</li>`; }).join('')}</ul>`;
// ▶ of a take, anywhere (test, marking screen, the marking window)
let recAudio = null;
if (typeof document !== 'undefined') document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-rec]');
  if (!b) return;
  ev.preventDefault(); recAudio = recAudio || new Audio(); recAudio.src = `/api/audio/${b.dataset.rec}`; recAudio.play().catch(() => {});
});

// ───── the class tests and the shared test library (loaded once per page) ─────
// Library: tests the admin imported from paper (js/admin-import.js), from the server; none without the network.
// Assigned: tests a parent or a teacher gave (GET /api/assign), kept with the library.
let classData = null, loading = null, library = [], assigned = [];
let libAt = 0;
const getJson = (url, key) => fetch(url, { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).then(j => j?.[key] || null).catch(() => null);
async function refreshLibrary() {
  if (Date.now() - libAt < 20000) return false;
  libAt = Date.now();
  const [tests, given] = await Promise.all([getJson('/api/library', 'tests'), getJson('/api/assign', 'assigned')]);
  const before = JSON.stringify([library, assigned]);
  if (tests) library = tests;
  if (given) assigned = given;
  return JSON.stringify([library, assigned]) !== before;
}
export function loadClassTests() {
  if (classData) return Promise.resolve(classData);
  const extra = Promise.all([getJson('/api/library', 'tests'), getJson('/api/assign', 'assigned')]);
  return loading || (loading = fetch(new URL('../../de-co/de.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(async d => { const [tests, given] = await extra; library = tests || []; assigned = given || []; libAt = Date.now(); return (classData = d); }).finally(() => { loading = null; }));
}
// the tests given to the kid on this device, for one grade (no kids listed = every kid of that grade)
export const givenTests = gid => assigned.filter(a => a.grade === gid && (!a.kids.length || a.kids.includes(acct.kidId)));

// ───── which tests there are ─────
// grade.mid = { subject: [last topic of the term-1 mid test, last topic of the term-2 mid test] }
export function examsOf(gid, sid, term) {
  const g = gradeById(gid), all = topicsOf(gid, sid, term), tps = all.filter(tp => tp.lessons.length);
  // Tests open once every topic of the term is built (a grade being built topic by topic has none yet)
  if (!g || !tps.length || all.some(tp => tp.soon)) return [];
  const last = g.mid?.[sid]?.[term - 1] ?? tps[Math.ceil(tps.length / 2) - 1].n;
  const made = [false, true].map(end => ({ id: `h${gid}-${sid}-k${term}-${end ? 'ck' : 'gk'}`, grade: gid, subject: sid, term, end, made: true,
    title: t(end ? 'examEnd' : 'examMid', { n: term }), level: t('examNew'), topics: end ? tps : tps.filter(tp => tp.n <= last) }));
  // one short test per topic (English, grade-2 maths), new questions each time
  made.push(...tps.filter(tp => topicTestable(gid, sid, tp)).map(tp => ({ id: `h${gid}-${sid}-k${term}-c${tp.n}`, grade: gid, subject: sid, term, end: false, topic: tp.n, made: true,
    title: t('examTopic', { name: tr(tp.name) }), level: t('examNew'), topics: [tp] })));
  const cls = gid === 2 && term === 1 && classData ? classData.exams.filter(e => CLASS_SUBJ[e.subject] === sid).map(e => ({
    id: `2c6-${e.id}`, grade: gid, subject: sid, term, src: e, title: e.title + (e.subtitle && !/cập nhật/.test(e.subtitle) ? ` · ${e.subtitle}` : ''), level: e.level })) : [];
  const lib = library.filter(e => e.grade === gid && e.subject === sid && e.term === term).map(e => ({
    id: e.id, grade: gid, subject: sid, term, src: e, title: e.title, level: e.level || '' }));
  return [...made, ...cls, ...lib];
}
function examById(gid, id) {
  for (const s of gradeById(gid)?.subjects || []) for (const tm of [1, 2]) { const e = examsOf(gid, s.id, tm).find(x => x.id === id); if (e) return e; }
  // a library test of another grade: a test a teacher pinned to a topic of the class's own course
  const x = library.find(e => e.id === id);
  return x ? { id: x.id, grade: x.grade, subject: x.subject, term: x.term, src: x, title: x.title, level: x.level || '' } : null;
}
// a test's subject (a grade still 'coming soon' has none of its own: the grade-2 subject of that id)
const subjOf = e => subjectOf(e.grade, e.subject) || subjectOf(2, e.subject) || { id: e.subject, icon: '📝', name: ['Đề', 'Test'], color: '#5b7cfa' };
export const medalOf = s => (s >= 9 ? '🥇' : s >= 7 ? '🥈' : s >= 5 ? '🥉' : '');
export const examRec = id => state.exams?.[id];
// a test is under way (or its score is on screen): the daily play-time lock waits until the kid leaves it
export const examRunning = () => !!(run && location.hash.startsWith(`#/thi/${run.id}`));
// A test's grade from its id: h3-… is grade 3, the class tests (2c6-…) are grade 2
export const examGrade = id => Number((/^h?(\d)/.exec(id) || [])[1]) || 2;
export const allMedals = gid => Object.entries(state.exams || {}).filter(([id]) => !gid || examGrade(id) === gid).map(([, r]) => medalOf(r.best || 0)).filter(Boolean);
const fullName = e => `${tr(subjOf(e).name)} · ${e.title}`;

// ───── checking answers ─────
const norm = s => String(s ?? '').toLowerCase().normalize('NFC').replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/[.,;]$/, '');
const fieldOk = (f, v) => v != null && v !== '' && norm(v) === norm(f.answer);
export function autoPoints(q, a) {
  if (q.type === 'choice') return a === q.correct ? pts(q) : 0;
  if (q.type === 'fields') return pts(q) * q.fields.filter((f, i) => fieldOk(f, a?.[i])).length / q.fields.length;
  return 0;
}
const answeredQ = (q, a) => q.type === 'wgroup' ? wgDone(q, a) : q.type === 'manual' ? !!a && (typeof a !== 'object' || !!replyText(a)) : q.type === 'speak' ? q.lines.every((_, j) => !!spk(a?.[j])) : q.type === 'solve' ? solveDone(a) : q.type === 'choice' ? a != null : q.fields.every((_, i) => a?.[i] != null && a[i] !== '');

// ───── screens ─────
let run = null;   // { id, e, test, i, ans: [], marks: {}, start, min, over, done, sec }
let ticker = null;
const stopTicker = () => { clearInterval(ticker); ticker = null; };

// Load the class tests first (cached after the first time); without the network the generated tests still show
function withClassTests(H, fn) {
  if (classData) {
    fn();
    // the library may have changed (a new test, a hidden one): look again, draw again when it did
    const hash = location.hash;
    refreshLibrary().then(changed => { if (changed && location.hash === hash) fn(); });
    return;
  }
  const hash = location.hash;
  H.app.innerHTML = `${H.topbar({ back: '#/hoc', title: `🏰 ${t('examTitle')}` })}<main class="menu-page"><p class="center muted">…</p></main>`;
  loadClassTests().catch(() => null).then(() => { if (location.hash === hash) fn(); });
}

// The subject the castle shows: the one picked last on this device (opening a test picks its subject too),
// so a kid back from an English test lands on the English tests again
const CASTLE_SUBJ = 'dkp-castle-subj';
const keepSubj = id => { try { localStorage.setItem(CASTLE_SUBJ, id); } catch (e) { /* private mode */ } };
function castleSubj(g) {
  let id = null;
  try { id = localStorage.getItem(CASTLE_SUBJ); } catch (e) { /* private mode */ }
  return g.subjects.find(s => s.id === id) || g.subjects[0];
}

// ───── the kid sees the marks ─────
// Attempts a grown-up finished marking that the kid has not looked at yet (seenMark: the newest marking seen, synced)
const isNewMark = (r, h) => !!h?.ans && h.markedAt > (r.seenMark || 0) && !skipsOf(h) && Date.now() - h.markedAt < 14 * 86400000;
const markNews = () => Object.entries(state.exams || {}).filter(([, r]) => r && r.name)
  .flatMap(([id, r]) => (r.hist || []).filter(h => isNewMark(r, h)).slice(0, 1).map(h => ({ id, r, h }))).sort((a, b) => b.h.markedAt - a.h.markedAt);
// the line(s) on the home page and the castle: which test, its score, a tap opens it
export const markNewsHtml = (max = 1) => markNews().slice(0, max).map(({ id, r, h }) => `<a class="ss-strip won" href="#/thi/${esc(id)}"><span class="ss-ico">📬</span>
  <span class="ss-t"><b>${t('examNews')}</b><small>${esc(r.name)}</small></span><b class="ss-score">${medalOf(h.score)} ${num(h.score)}/10</b></a>`).join('');
// the kid's last attempts on the test's first page, each one opens again (bindExamParents: the same window as the parents')
function attemptsHtml(id, r) {
  const list = (r?.hist || []).filter(h => h.ans);
  if (!list.length) return '';
  return `<section class="card exam-mine"><h3>📄 ${t('examMine')}</h3><p class="muted small">${t('examMineSub')}</p>
    ${list.map(h => { const n = skipsOf(h), written = Object.keys(h.marks || {}).length;
      return `<div class="exam-try"><span class="exam-try-s">${medalOf(h.score) || '📝'} <b>${num(h.score)}</b>/10</span>
        <span class="exam-try-t">${when(h.at)}${isNewMark(r, h) ? ` <span class="pill you">${t('examNewMark')}</span>` : ''}<small class="muted">${n ? t('examWaitShort', { n }) : written && h.markedAt ? t('examMarkedShort') : ''}</small></span>
        <button class="btn" data-exam-review="${esc(id)}" data-at="${h.at}">🔎 ${t('examSeeMine')}</button></div>`; }).join('')}</section>`;
}
function seenMarks(id) {
  const r = examRec(id), top = Math.max(0, ...(r?.hist || []).filter(h => !skipsOf(h)).map(h => h.markedAt || 0));
  if (top > (r?.seenMark || 0)) { r.seenMark = top; save(); }
}

// The castle: the gold board of medals, the tests given, then one subject's tests for one term (subject and term tabs)
export function renderCastle(H, gid, term) {
  stopTicker(); run = null;
  withClassTests(H, () => {
    const g = gradeById(gid), medals = allMedals(gid), cur = castleSubj(g), list = cur ? examsOf(gid, cur.id, term) : [];
    H.app.innerHTML = `${H.topbar({ back: '#/', title: `🏰 ${t('examTitle')}<span class="t-name"> · ${tr(g.name)}</span>` })}
    <main class="menu-page castle-page">
      ${markNewsHtml(3)}
      <section class="card gold-board"><h2>🏆 ${t('examBoard')}</h2>
        <p class="gold-medals">${medals.length ? medals.join(' ') : '<span class="muted">—</span>'}</p>
        <p class="muted small">${medals.length === 1 ? t('examMedal1') : t('examMedals', { n: medals.length })} · ${t(gid === 2 ? 'examSub' : 'examSubAny')}</p>
        <a class="btn primary" href="#/thi/bang">🏅 ${t('boardTitle')} →</a></section>
      ${givenHtml(gid)}
      <div class="term-tabs castle-subj" role="tablist">${g.subjects.map(s => `<button class="chip ${s === cur ? 'on' : ''}" data-subj="${s.id}" role="tab" aria-selected="${s === cur}" style="--sc:${s.color}">${s.icon} ${tr(s.name)}</button>`).join('')}</div>
      <div class="term-tabs" role="tablist">${[1, 2].map(n => `<a class="chip ${term === n ? 'on' : ''}" href="#/thi/k${n}" role="tab" aria-selected="${term === n}">${t('term' + n)}</a>`).join('')}</div>
      <div class="exam-list">${[cur].filter(Boolean).map(s => `<section class="exam-subj card" style="--sc:${s.color}">
        <h3>${s.icon} ${tr(s.name)} · ${t('term' + term)}</h3>
        <div class="exam-row">${list.length ? '' : `<p class="muted small">${t('examNotYet')}</p>`}${list.map(e => {
          const best = examRec(e.id)?.best;
          return `<a class="exam-btn ${best >= 5 ? 'passed' : ''}" href="#/thi/${e.id}">
            <span class="exam-medal">${best != null ? (medalOf(best) || '📝') : e.made ? (e.end ? '🏆' : '🏰') : '📝'}</span>
            <b>${esc(e.title)}</b><small class="muted">${esc(e.level)}</small>
            <small>${best != null ? t('examBest', { s: num(best) }) : t('examNone')}</small>${skipsOf(examRec(e.id)?.hist?.[0]) ? `<small>${t('examWaitShort', { n: skipsOf(examRec(e.id).hist[0]) })}</small>` : ''}</a>`;
        }).join('')}</div></section>`).join('')}</div>
    </main>`;
    H.app.querySelectorAll('[data-subj]').forEach(b => b.onclick = () => { keepSubj(b.dataset.subj); renderCastle(H, gid, term); });
  });
}

// The tests given to this kid: on top of the castle, not done first
function givenHtml(gid) {
  const list = givenTests(gid).filter(a => examById(gid, a.examId))
    .map(a => ({ a, done: examRec(a.examId)?.best != null })).sort((x, y) => x.done - y.done);
  if (!list.length) return '';
  const day = ms => new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  return `<section class="card exam-given"><h2>📌 ${t('examGiven')}</h2><p class="muted small">${t('examGivenBy')}</p>
    <div class="exam-row">${list.map(({ a, done }) => `<a class="exam-btn ${done ? 'passed' : ''}" href="#/thi/${esc(a.examId)}">
      <span class="exam-medal">${done ? (medalOf(examRec(a.examId).best) || '✅') : '📌'}</span>
      <b>${esc(a.title)}</b><small class="muted">${tr(subjectOf(gid, a.subject)?.name || '')}</small>
      <small>${done ? t('examDone') : a.due ? (a.due < Date.now() ? t('examLate') : t('examDue', { d: day(a.due) })) : ''}</small></a>`).join('')}</div></section>`;
}

// One test: the intro card, then the questions, then (if any) the parents' marking, then the result
export function renderExam(H, id, view) {
  const gid = +(state.grade ?? 2);
  if (view) return viewTest(H, id);
  if (run && run.id === id && !run.done) return question(H);
  stopTicker(); run = null;
  withClassTests(H, () => {
    const e = examById(gid, id);
    if (!e) { seenMarks(id); H.app.innerHTML = `${H.topbar({ back: '#/thi', title: `🏰 ${t('examTitle')}` })}<main class="menu-page"><p class="center">${t('examLoad')}</p></main>`; return; }
    const s = subjOf(e), rec = examRec(id), min = MINUTES[e.subject] || 40;
    keepSubj(e.subject);
    const test = e.made ? makeTest({ grade: e.grade, subject: e.subject, term: e.term, end: e.end, topic: e.topic }) : withGroups(mixTest(e.src));
    const total = test.questions.reduce((a, q) => a + pts(q), 0), manual = test.questions.filter(q => q.type === 'manual').length;
    const todo = e.made ? e.topics.filter(tp => tp.lessons.some(l => !state.stars[l.id])) : [];
    H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `${s.icon} ${tr(s.name)}<span class="t-name"> · ${esc(e.title)}</span>` })}
    <main class="menu-page exam-intro" style="--sc:${s.color}">
      <section class="card center">
        <div class="exam-castle" aria-hidden="true">${e.made ? (e.end ? '🏆' : '🏰') : '📝'}</div>
        <h2>${esc(fullName(e))}</h2>
        <p class="muted">${esc(e.level)}</p>
        <p>${t('examIntro', { n: test.questions.length, p: num(total), m: min })}</p>
        ${manual ? `<p class="exam-advice">✍️ ${t('examManualN', { n: manual })}</p>` : ''}
        <p class="muted small">⏱ ${state.examStop === false ? t('examStopOff') : t('examStopOn')}</p>
        ${e.src?.note ? `<p class="muted small">${esc(e.src.note)}</p>` : ''}
        ${rec ? `<p class="pill">${medalOf(rec.best) || '📝'} ${t('examBest', { s: num(rec.best) })} · ${t('examTries', { n: rec.tries })}</p>` : ''}
        ${e.made ? `<div class="exam-topics"><small class="muted">${t('examCovers')}</small>
          <ul>${e.topics.map(tp => `<li>${tp.icon} ${tr(tp.name)} <small class="muted">${tp.lessons.filter(l => state.stars[l.id]).length}/${tp.lessons.length}</small></li>`).join('')}</ul></div>` : ''}
        ${todo.length ? `<p class="exam-advice">💡 ${t('examAdvice', { list: todo.map(tp => tr(tp.name)).join(', ') })}</p>` : ''}
        <button class="btn primary big" data-act="start">${rec ? t('examAgain') : t('examGo')} →</button>
        <p><a class="btn" href="#/thi/${esc(id)}/xem">👪 ${t('examView')}</a></p>
      </section>
      ${attemptsHtml(id, rec)}
    </main>`;
    bindExamParents(H, H.app);
    seenMarks(id);
    $('[data-act="start"]').onclick = () => {
      warmSpeech([...test.questions.filter(q => q.speak).map(q => [q.speak, 'en', null]), ...test.questions.filter(q => q.passage).map(q => [q.passage, 'read', q.passageLang === 'en' ? 'en' : 'vi']), ...(test.passage ? [[test.passage, 'read', test.passageLang === 'en' ? 'en' : 'vi']] : [])]);
      run = { id, e, test, i: 0, ans: [], marks: {}, ph: {}, start: Date.now(), min, over: false, done: false };
      sfx.tap(); question(H);
    };
  });
}

// Parents look through a whole test with its answers: no clock, no score, the back button just leaves
function viewTest(H, id) {
  stopTicker(); run = null;
  // (drawn right here after the password: a new route would lock the parents' corner again, kid pages do that)
  if (H.parentOk && !H.parentOk()) { H.askParent(() => viewTest(H, id), () => { location.hash = `#/thi/${id}`; }); return; }
  withClassTests(H, () => {
    const e = examById(+(state.grade ?? 2), id);
    if (!e) { location.replace('#/thi'); return; }
    const s = subjOf(e);
    const test = e.made ? makeTest({ grade: e.grade, subject: e.subject, term: e.term, end: e.end, topic: e.topic }) : withGroups(mixTest(e.src));
    const rnd = e.made || !!e.src?.mix;   // a new version each time: a button shows another one
    const ro = html => html.replace(/<input /g, '<input readonly tabindex="-1" ');
    const qHtml = (q, k) => {
      const pic = noPic(q) ? '' : q.img ? `<img class="co-img" src="${imgSrc(q.img)}" alt="${esc(q.pictureAlt || '')}" loading="lazy">` : q.pic ? `<div class="co-pic" aria-hidden="true">${q.pic}</div>` : '';
      let body = '';
      if (q.type === 'choice') body = `<div class="co-opts">${q.options.map((o, j) => `<div class="co-opt ${j === q.correct ? 'on' : ''}"><b>${'ABCDEF'[j]}</b> ${esc(o)}${j === q.correct ? ' ✅' : ''}</div>`).join('')}</div>`;
      else if (q.type === 'fields') {
        const ans = q.fields.map(f => f.answer);
        body = q.match ? matchHtml(q, ans, true) : q.grid ? ro(gridHtml(q, ans)) : inlineBoxes(q) ? ro(inlineHtml(q, ans)) : `<div class="co-fields ${q.column ? 'cols' : ''}">${q.fields.map((f, j) => {
          const col = q.column && columnHtml(f, j, f.answer);
          return col ? ro(col) : `<p class="co-field"><span>${esc(f.label)}</span> <b class="co-keytext">${esc(f.answer)}</b></p>`;
        }).join('')}</div>`;
      }
      if (q.type === 'speak') body = spkLines(q, []);
      const key = (q.type === 'manual' || q.type === 'solve' || q.type === 'wgroup') && q.answer ? `<p class="co-keytext small">✅ ${br(q.answer)}</p>` : '';
      return `<section class="card co-q co-view">
        <p class="co-meta muted small">${tr(['Câu', 'Question'])} ${k + 1} · ${q.tag ? esc(q.tag) + ' · ' : ''}${num(pts(q))} ${tr(['điểm', 'pt'])}</p>
        <h2 class="co-prompt">${br(inlineBoxes(q) ? q.prompt.split('\n').filter(ln => !/[☐□]/.test(ln)).join('\n') : promptOf(q))}</h2>${q.passage ? `<p class="co-passage-in" lang="en">📖 ${br(q.passage)}</p>` : ''}${pic}${body}${key}</section>`;
    };
    // a teacher or the admin opens it from the tests list: back to that list
    const back = isClass() ? (e.src?.kind === 'exam' || e.src?.mix ? R.exams : R.tests) : isAdmin() ? '#/quan-tri/thu-vien' : `#/thi/${id}`;
    H.app.innerHTML = `${H.topbar({ back, title: `${isClass() || isAdmin() ? `👁 ${t('examViewAdult')}` : `👪 ${t('examView')}`}<span class="t-name"> · ${esc(e.title)}</span>` })}
    <main class="menu-page co-test co-viewpage" style="--sc:${s.color}">
      <section class="card"><h2>${s.icon} ${esc(fullName(e))}</h2>
        <p class="muted small">${t('examViewNote')}</p>${rnd ? `<p class="muted small">🎲 ${t(e.made ? 'examViewMade' : 'examViewMix')}</p>` : ''}
        <div class="row">${rnd ? `<button class="btn" data-act="other">🎲 ${t('examViewOther')}</button>` : ''}<button class="btn" data-act="print">🖨️ ${t('examViewPrint')}</button></div></section>
      ${test.passage ? `<section class="card co-passage"><h3>📖 ${esc(test.passageTitle || '')}</h3><p>${br(test.passage)}</p></section>` : ''}
      ${test.questions.map(qHtml).join('')}
    </main>`;
    test.questions.forEach((q, k) => { const box = $$('.co-view')[k]?.querySelector('.co-match'); if (box) { const a = q.fields.map(f => f.answer); new ResizeObserver(() => matchLines(box, q, a)).observe(box); } });
    $('[data-act="print"]').onclick = () => window.print();
    const other = $('[data-act="other"]');
    if (other) other.onclick = () => { viewTest(H, id); window.scrollTo(0, 0); };
  });
}

// A column sum: the two numbers right-aligned, the sign, the line, one box per digit of the result
// (+, − and ×; a division keeps a plain box: it is set out differently)
const SUMQ = /^\s*(\d{1,6})\s*([+\-−×xX*])\s*(\d{1,6})\s*=?\s*$/;
function columnHtml(f, k, v) {
  const m = SUMQ.exec(f.label);
  if (!m) return null;
  const [a, b] = [m[1], m[3]], plus = m[2] === '+', times = /[×xX*]/.test(m[2]);
  const w = Math.max(a.length, b.length, String(f.answer).length);   // as many boxes as the widest number (the carry is kept in mind, not written)
  const row = s => Array.from({ length: w }, (_, i) => { const d = s[s.length - w + i]; return `<span>${d ?? ''}</span>`; }).join('');
  const got = String(v || '').padStart(w, ' ');
  const cells = Array.from({ length: w }, (_, i) => `<input class="co-dg" data-f="${k}" data-c="${i}" inputmode="numeric" autocomplete="off"
      value="${got[i] === ' ' ? '' : esc(got[i])}" aria-label="${t('examDigit', { n: w - i })}">`).join('');
  return `<div class="co-col" style="--w:${w}" role="group" aria-label="${esc(f.label)}">
    <span class="co-sign">${plus ? '+' : times ? '×' : '−'}</span><div class="co-row">${row(a)}</div>
    <div class="co-row">${row(b)}</div><div class="co-row co-res">${cells}</div></div>`;
}

// A table or a number pyramid with the boxes in their places: q.grid = rows of cells, a cell is a given text or the
// number of a field; q.gridKind 'pyramid' centres the rows (each box sits on the two below it), otherwise a table
// whose first column is the header
function gridHtml(q, a) {
  const cell = (c, tag) => typeof c === 'number'
    ? `<${tag} class="co-gc"><input class="co-in co-inl" data-f="${c}" value="${esc(a?.[c] ?? '')}" autocomplete="off" inputmode="numeric" aria-label="${esc(q.fields[c]?.label || '')}"></${tag}>`
    : `<${tag} class="co-gc ${c ? 'given' : 'empty'}">${esc(c ?? '')}</${tag}>`;
  if (q.gridKind === 'pyramid') return `<div class="co-pyr">${q.grid.map(row => `<div class="co-pyr-row">${row.map(c => cell(c, 'div')).join('')}</div>`).join('')}</div>`;
  return `<div class="co-gridwrap"><table class="co-grid">${q.grid.map(row => `<tr>${row.map((c, i) => i ? cell(c, 'td') : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
}

// The paper's picture is left out when the page draws the question itself, or when it only repeats the words (noImg)
const noPic = q => !!(q.noImg || q.grid || q.column || q.match || inlineBoxes(q));

// Boxes drawn in the text ("20 → + 28 → ☐ → − 9 → ☐"): as many ☐ as boxes = the boxes go right there, in the line
const BOX = /[☐□]/g;
const inlineBoxes = q => q.type === 'fields' && !q.column && !q.grid && !q.match && !q.fields.some(f => f.choices?.length) && (q.prompt.match(BOX) || []).length === q.fields.length;
function inlineHtml(q, a) {
  let k = 0;
  return q.prompt.split('\n').filter(ln => /[☐□]/.test(ln)).map(ln => `<p class="co-chain">${ln.split(BOX).map((part, i) => {
    if (!i) return esc(part);
    const f = q.fields[k], v = a?.[k] ?? '';
    return `<input class="co-in co-inl" data-f="${k++}" value="${esc(v)}" autocomplete="off" ${/^[\d\s.,:/-]+$/.test(f.answer) ? 'inputmode="numeric"' : ''} aria-label="${esc(f.label)}">${esc(part)}`;
  }).join('')}</p>`).join('');
}

// "Nối": the cards on the right are q.right, or the choices, or the answers in a mixed order (the same every time)
const hashOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function matchRight(q) {
  if (q.right?.length) return q.right;
  if (q.fields[0].choices?.length) return q.fields[0].choices;
  const r = [...new Set(q.fields.map(f => f.answer))], h = hashOf(q.prompt);
  const mixed = r.map((v, i) => [hashOf(v + h), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  return mixed.length > 1 && mixed.every((v, i) => v === r[i]) ? [...mixed.slice(1), mixed[0]] : mixed;   // never in the left's order
}
function matchHtml(q, a, ro = false) {
  const right = matchRight(q), has = k => a?.[k] != null && a[k] !== '';
  const dd = (side, k) => (ro ? '' : `data-drag="${side}${k}" data-drop="${side}${k}"`);
  return `<div class="co-match ${ro ? 'ro' : ''} ${q.big ? 'big' : ''}">
    <svg class="co-mlines" aria-hidden="true"></svg>
    <div class="co-mcol">${q.fields.map((f, k) => `<div class="co-mrow">${ro ? '' : `<button class="co-mx" data-unl="${k}" aria-label="✕" ${has(k) ? '' : 'hidden'}>✕</button>`}
      <div class="co-mi l ${has(k) ? 'on' : ''}" ${dd('l', k)}><span>${esc(f.label)}</span><i class="co-mdot"></i></div></div>`).join('')}</div>
    <div class="co-mcol">${right.map((v, j) => `<div class="co-mi r ${q.fields.some((_, k) => a?.[k] === v) ? 'on' : ''}" ${dd('r', j)}>
      <i class="co-mdot"></i><span>${esc(v)}</span></div>`).join('')}</div>
  </div>${ro ? '' : `<p class="muted small co-mhelp">👆 ${t('examMatchHelp')}</p>`}`;
}
// The lines between the joined dots (drawn again when the page changes size); tmp = a line being dragged to the finger
function matchLines(box, q, a, tmp) {
  const svg = $('.co-mlines', box);
  if (!svg) return;
  const o = box.getBoundingClientRect(), right = matchRight(q), ls = $$('.co-mi.l', box), rs = $$('.co-mi.r', box);
  const dot = el => { const r = $('.co-mdot', el).getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; };
  svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
  const line = ([x1, y1], [x2, y2], cls = '') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  svg.innerHTML = q.fields.map((_, k) => { const j = right.indexOf(a?.[k]); return j < 0 || !ls[k] || !rs[j] ? '' : line(dot(ls[k]), dot(rs[j])); }).join('')
    + (tmp ? line(dot(tmp.el), [tmp.x - o.left, tmp.y - o.top], 'tmp') : '');
}
// Joins in a live question: drag (or tap) a card on one side onto a card on the other; the answer of left card k is the
// right card's text, so the marking is the same as for any box
function bindMatch(box, q, getA, onChange) {
  const right = matchRight(q), draw = tmp => matchLines(box, q, getA(), tmp);
  const off = dragDrop(box, (el, tgt) => {
    const [s1, i1] = [el.dataset.drag[0], +el.dataset.drag.slice(1)], [s2, i2] = [tgt.dataset.drop[0], +tgt.dataset.drop.slice(1)];
    if (s1 === s2) return;
    const [k, j] = s1 === 'l' ? [i1, i2] : [i2, i1];
    onChange(k, right[j]); sfx.pick();
  });
  const move = e => { const g = $('.co-mi.dragging', box); if (g) draw({ el: g, x: e.clientX, y: e.clientY }); };
  const end = () => setTimeout(() => draw(), 0);
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', end);
  box.addEventListener('click', e => { const x = e.target.closest('[data-unl]'); if (x) { e.stopPropagation(); onChange(+x.dataset.unl, ''); } });
  const ro = new ResizeObserver(() => draw()); ro.observe(box);
  draw();
  return () => { off(); ro.disconnect(); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); };
}
let matchOff = null;
let solveUi = { k: -1 };   // the 'Bài giải' frame: which step / place new words go to (kept while the question is redrawn)

// A fill-in prompt often lists its boxes line by line; the boxes show them, so drop those lines
const promptOf = q => q.type === 'wgroup' ? q.show : q.type !== 'fields' ? q.prompt
  : inlineBoxes(q) ? q.prompt.split('\n').filter(ln => !/[☐□]/.test(ln)).join('\n')
  : q.prompt.split('\n').filter((ln, i) => !i || !q.fields.some(f => norm(f.label) && norm(ln) === norm(f.label))).join('\n');

const maxPhotos = q => (pts(q) >= 3 ? 3 : 2);

// Which questions of a test go with its reading (the text is shown above those only, not above a spelling or writing task).
// Tagged questions (generated tests): the 'Đọc hiểu' ones. Untagged ones (class tests, imported): the first questions up to
// the last that names the text ('trong bài', its title, a name or number of the text), before spelling and writing start.
const NOT_READ = /^(Chính tả|Viết đoạn|Nghe\s*[–-]\s*viết|Đọc thành tiếng)/i;
function readsOf(test) {
  if (test._reads) return test._reads;
  const text = String(test.passage || ''), toks = text.split(/\s+/), names = [];
  toks.forEach((w, i) => {   // names and numbers of the text: a capital not starting a sentence, or a digit
    const c = w.replace(/^[“"'(«]+|[.,;:!?…”"')»]+$/g, '');
    const start = i === 0 || /[.!?:…"”]$/.test(toks[i - 1]);
    if (c.length > 1 && (/\d/.test(c) || (!start && c[0] !== c[0].toLowerCase())) && names.indexOf(c) < 0) names.push(c);
  });
  const lower = s => String(s || '').toLowerCase();
  const hits = q => q.type === 'wgroup' ? q.src === 'text'
    : /trong bài|bài đọc|câu chuyện|theo bài|đoạn văn trên/i.test(q.prompt) || (test.passageTitle && lower(q.prompt).indexOf(lower(test.passageTitle)) >= 0)
      || names.some(n => (' ' + q.prompt + ' ').replace(/[.,;:!?…“”"'()]/g, ' ').indexOf(' ' + n + ' ') >= 0);
  let last = -1;
  for (let k = 0; k < test.questions.length; k++) {
    const q = test.questions[k];
    if (NOT_READ.test(q.prompt) || (q.tag && !/Đọc hiểu/i.test(q.tag))) break;   // spelling, writing: the reading part is over
    if (hits(q) || q.tag) last = k;
  }
  const out = test.questions.map((q, k) => (q.tag ? /Đọc hiểu/i.test(q.tag) || (q.type === 'wgroup' && q.src === 'text') : k <= last && !NOT_READ.test(q.prompt)));
  Object.defineProperty(test, '_reads', { value: out });
  return out;
}   // a paragraph may take more than one page

function question(H) {
  const { e, test } = run, q = test.questions[run.i], n = test.questions.length, s = subjOf(e);
  const a = run.ans[run.i];
  const pic = noPic(q) ? '' : q.img ? `<img class="co-img" src="${imgSrc(q.img)}" alt="${esc(q.pictureAlt || '')}" loading="lazy">`
    : q.pic ? `<div class="co-pic" aria-hidden="true">${q.pic}</div>` : '';
  let body = '';
  if (q.type === 'choice') {
    body = `<div class="co-opts ${q.big ? 'big' : ''}">${q.options.map((o, k) => `<button class="co-opt ${a === k ? 'on' : ''}" data-k="${k}"><b>${'ABCDEF'[k]}</b> ${esc(o)}</button>`).join('')}</div>`;
  } else if (q.type === 'fields') {
    body = q.match ? matchHtml(q, a) : q.grid ? gridHtml(q, a) : inlineBoxes(q) ? inlineHtml(q, a) : `<div class="co-fields ${q.column ? 'cols' : ''} ${q.big ? 'big' : ''}">${q.fields.map((f, k) => {
      const v = a?.[k] ?? '';
      const col = q.column && columnHtml(f, k, v);
      if (col) return col;
      const ctl = f.choices?.length
        ? `<span class="co-pick">${f.choices.map(c => `<button class="co-opt sm ${v === c ? 'on' : ''}" data-f="${k}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</span>`
        : `<input class="co-in" data-f="${k}" value="${esc(v)}" autocomplete="off" ${q.big && f.answer.length === 1 ? 'maxlength="1" autocapitalize="off" autocorrect="off" spellcheck="false"' : ''} ${/^[\d\s.,:/-]+$/.test(f.answer) ? 'inputmode="numeric"' : ''} aria-label="${esc(f.label)}">`;
      return `<label class="co-field"><span>${esc(f.label)}</span>${ctl}</label>`;
    }).join('')}</div>`;
  } else if (q.type === 'speak') {
    const tries = run.spk || (run.spk = {});
    body = `<div class="co-spk">${q.lines.map((l, j) => { const v = spk(a?.[j]), n = tries[`${run.i}.${j}`] || 0;
      return `<div class="co-spkrow ${v ? 'done' : ''}" data-line="${j}"><p class="co-spks"><span aria-hidden="true">${l.emoji || ''}</span> <b lang="en">${esc(l.s)}</b>
        <button class="btn icon sm" data-spk="hear" aria-label="🔊">🔊</button></p>
        ${v ? `<p class="co-spkst">${v.st === 'p' ? t('examSpkOk') : v.st === 's' ? t('examSpkSaid') : t('examSpkWait')}${v.id ? ` <button class="btn sm" data-rec="${v.id}">▶</button>` : ''}
          ${v.st !== 'p' ? ` <button class="btn sm" data-spk="redo">🎤 ${t('examSpkRedo')}</button>` : ''}</p>`
          : `<div class="co-spkmic"><button class="sp-mic sm" data-spk="mic" aria-label="🎤">🎤</button><span class="co-spkst">${canRecord() ? (n ? t('examSpkLeft', { n: 3 - n }) : t('examSpkTap')) : t('examSpkNoMic')}</span>
            <span class="co-spklv"><i></i></span><button class="btn sm" data-spk="skip">${t('examSpkSkip')}</button></div>`}
        <p class="co-spkw"></p></div>`; }).join('')}</div>`;
  } else if (q.type === 'wgroup') {
    body = wgHtml(q, a);
  } else if (q.type === 'solve') {
    if (solveUi.k !== run.i) solveUi = { k: run.i, l: -1, i: null, pick: null, kp: null, grade: e.grade };
    body = solveHtml(q, a, solveUi);
  } else {
    // photos only for a kid on a signed-in account (they go to the server)
    const snap = acct.user && acct.kidId != null, own = run.ph[run.i] || [], n = own.length, sh = shortQ(q);
    if (sh && (solveUi.k !== run.i || !solveUi.reply)) solveUi = { k: run.i, l: -1, i: null, pick: null, kp: null, grade: e.grade, reply: true };
    body = sh ? `<p class="co-paper">💬 ${t('examTalk')}</p>${solveHtml(q, a && typeof a === 'object' ? a : null, solveUi)}` : `<p class="co-paper">✍️ ${t('examPaper')}</p>`;
    body += `
      ${snap ? `<div class="co-photos">${thumbsHtml(own, { edit: true })}
        ${n < maxPhotos(q) ? `<label class="btn co-snap">📷 ${t('examSnap')}<input type="file" accept="image/*" capture="environment" data-snap hidden></label>` : ''}</div>
        <p class="muted small">${t('examSnapNote')}</p>` : ''}
      ${q.answer ? `<button class="btn co-keybtn" data-act="key">🔒 👪 ${t('examParentKey')}</button><p class="co-keytext" hidden>${br(q.answer)}</p>` : ''}`;
  }
  // the reading text: the test's own (Tiếng Việt), or an English question's own text (shown with that question only)
  const P = q.passage ? { title: q.passageTitle, text: q.passage, en: q.passageLang === 'en' } : test.passage && readsOf(test)[run.i] ? { title: test.passageTitle, text: test.passage } : null;
  const say = e.subject === 'ta' && q.speak ? `<button class="btn icon" data-act="say" aria-label="🔊">🔊</button>` : '';
  // (back leads out to the castle: the question page has the test's own address, a link to it would not move)
  H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `🏰 ${t('examQ', { i: run.i + 1, n })}<span class="t-name"> · ${esc(e.title)}</span>` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <nav class="co-dots">${test.questions.map((qq, k) => `<button class="co-dot ${k === run.i ? 'cur' : ''} ${answeredQ(qq, run.ans[k]) ? 'done' : ''}" data-go="${k}">${k + 1}</button>`).join('')}</nav>
    ${P ? `<details class="card co-passage" open><summary>📖 ${t('examReading')}: <b>${esc(P.title || '')}</b>
      <button class="btn icon sm" data-act="read" aria-label="🔊">🔊</button></summary><p ${P.en ? 'lang="en" class="co-en"' : ''}>${q.type === 'wgroup' && q.src === 'text' ? wgTextHtml(q, a, P.text) : br(P.text)}</p></details>` : ''}
    <section class="card co-q">
      <p class="co-meta muted small">${q.tag ? esc(q.tag) + ' · ' : ''}${num(pts(q))} ${tr(['điểm', 'pt'])}</p>
      <h2 class="co-prompt">${br(promptOf(q))} ${say}</h2>
      ${pic}${body}
    </section>
    <div class="row exam-nav">
      <button class="btn" data-act="prev" ${run.i ? '' : 'disabled'}>← ${t('examPrev')}</button>
      ${run.i < n - 1 ? `<button class="btn primary" data-act="next">${t('examNext')} →</button>` : `<button class="btn primary" data-act="submit">📝 ${t('examSubmit')}</button>`}
    </div>
  </main>`;
  const back = $('.topbar > a.btn');
  if (back) back.addEventListener('click', ev => {   // the site's own question: the link waits for the answer
    ev.preventDefault(); ev.stopPropagation();
    const href = back.getAttribute('href');
    ask(t('examQuit')).then(ok => { if (!ok) return; run = null; stopTicker(); if (spkRec) { spkRec.take.stop(); spkRec = null; } micClose(); location.hash = href; });
  }, { capture: true });
  const box = $('.top-right');
  if (box) box.insertAdjacentHTML('afterbegin', `<span class="pill exam-clock" aria-live="off">⏱ --:--</span>`);
  tick(H); stopTicker(); ticker = setInterval(() => tick(H), 1000);

  const main = $('main');
  matchOff?.(); matchOff = null;
  if (q.type === 'wgroup') {   // words dragged (or tapped, then the group tapped) into the groups
    const textOf = q.src === 'text' ? P?.text : q.text;
    const redraw = () => { const y = window.scrollY; question(H); window.scrollTo(0, y); };
    matchOff = dragDrop(main, (el, tgt) => {
      const r = wgDrop(q, run.ans[run.i], el.dataset.drag, tgt.dataset.drop, textOf);
      if (!r) return;
      run.ans[run.i] = r; sfx.pick(); redraw();
    });
    // a tap (no drag) on a word already in a group takes it out (the whole card is the target: small fingers)
    let down = null;
    main.addEventListener('pointerdown', ev => { const c = ev.target.closest('.wg-card.in'); down = c ? { c, x: ev.clientX, y: ev.clientY } : null; });
    main.addEventListener('pointerup', ev => {
      const d = down; down = null;
      if (!d || ev.target.closest('.wg-card.in') !== d.c || Math.hypot(ev.clientX - d.x, ev.clientY - d.y) >= 8) return;
      const id = d.c.dataset.drag.slice(1);
      setTimeout(() => { run.ans[run.i] = wgRemove(q, run.ans[run.i], id); sfx.tap(); redraw(); }, 0);
    });
  }
  const sbox = $('[data-solve]', main);
  if (sbox) bindSolve(sbox, q, solveUi, () => run.ans[run.i], v => { run.ans[run.i] = v; markDot(); },
    () => { const y = window.scrollY; question(H); window.scrollTo(0, y); });
  const mbox = $('.co-match', main);
  if (mbox) {   // the answer is rebuilt on each join, then the cards and lines show it
    matchOff = bindMatch(mbox, q, () => run?.ans[run.i], (k, v) => {
      const cur = run.ans[run.i] || (run.ans[run.i] = []);
      cur[k] = cur[k] === v ? '' : v;
      const right = matchRight(q);
      $$('.co-mi.l', mbox).forEach((el, i) => { const on = !!cur[i]; el.classList.toggle('on', on); el.previousElementSibling.hidden = !on; });
      $$('.co-mi.r', mbox).forEach((el, j) => el.classList.toggle('on', cur.includes(right[j])));
      matchLines(mbox, q, cur); markDot();
    });
  }
  // 🎤 of a spoken answer: held while reading; letting go ends the take a moment later (the last word is not cut)
  main.addEventListener('pointerdown', ev => {
    const b = ev.target.closest('[data-spk="mic"]');
    if (!b) return;
    ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* old browser */ }
    spokenLine(H, q, b);
    const up = () => { ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(x => b.removeEventListener(x, up)); const r = spkRec; setTimeout(() => { if (r && spkRec === r) r.take.stop(); }, 350); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(x => b.addEventListener(x, up));
  });
  main.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-spk="mic"]')) ev.preventDefault(); });
  main.addEventListener('change', async ev => {   // a photo of the paper answer
    const inp = ev.target.closest('[data-snap]'), file = inp?.files?.[0];
    if (!file) return;
    const k = run.i, ex = run, lab = inp.closest('.co-snap');
    if (lab) lab.firstChild.textContent = `⏳ ${t('examSnapBusy')}`;
    try {
      const blob = await shrink(file), id = newPhotoId();
      (ex.ph[k] || (ex.ph[k] = [])).push(id); ex.ans[k] = true;
      const no = await addPhoto({ id, kid: acct.kidId, exam: ex.id, att: ex.start, q: k, blob });
      if (no) { ex.ph[k] = ex.ph[k].filter(x => x !== id); H.toast(t(`err.${no}`) === `err.${no}` ? no : t(`err.${no}`)); }
      else sfx.collect?.();
    } catch { H.toast(t('err.server')); }
    if (run === ex && run.i === k) question(H);
  });
  main.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.unl != null) return;
    if (b.dataset.spk) { if (b.dataset.spk !== 'mic') spokenLine(H, q, b); return; }
    if (b.dataset.phx) { const k = run.i; run.ph[k] = (run.ph[k] || []).filter(x => x !== b.dataset.phx); removePhoto(b.dataset.phx); question(H); return; }
    if (b.dataset.k != null) { run.ans[run.i] = +b.dataset.k; sfx.pick(); $$('.co-opts .co-opt', main).forEach(x => x.classList.toggle('on', x === b)); markDot(); }
    else if (b.dataset.f != null) {
      const k = +b.dataset.f, cur = run.ans[run.i] || (run.ans[run.i] = []);
      cur[k] = b.dataset.v; sfx.pick();
      $$(`[data-f="${k}"]`, main).forEach(x => x.classList.toggle('on', x === b)); markDot();
    }
    else if (b.dataset.go != null) go(H, +b.dataset.go);
    else if (b.dataset.act === 'prev') go(H, run.i - 1);
    else if (b.dataset.act === 'next') { if (q.type === 'manual' && !replyText(run.ans[run.i])) run.ans[run.i] = true; go(H, run.i + 1); }
    else if (b.dataset.act === 'submit') { if (q.type === 'manual' && !replyText(run.ans[run.i])) run.ans[run.i] = true; submit(H); }
    else if (b.dataset.act === 'key') {   // the answer key is for the parent: the password first
      const show = () => { const p = b.nextElementSibling; if (p) p.hidden = false; b.remove(); };
      if (H.askParent) H.askParent(show); else show();
    }
    else if (b.dataset.act === 'say') speakEn(q.speak, { force: true });
    // the passage line by line; a second tap stops it
    else if (b.dataset.act === 'read') { ev.preventDefault(); toggleRead(b, P.text, { lang: P?.en ? 'en' : 'vi' }); }
  });
  main.addEventListener('input', ev => {
    const dg = ev.target.closest('.co-dg');
    if (dg) {   // one digit of a column sum: keep the digit, then go one box to the left (ones, tens, hundreds …)
      // (typed fast, a box may get two digits: the box keeps the first, the next one goes on to the box on the left)
      const boxes = $$(`.co-dg[data-f="${dg.dataset.f}"]`, main), ds = dg.value.replace(/\D/g, '').split('');
      let c = +dg.dataset.c;
      dg.value = ds.shift() ?? '';
      while (ds.length && boxes[c - 1]) boxes[--c].value = ds.shift();
      (run.ans[run.i] || (run.ans[run.i] = []))[+dg.dataset.f] = boxes.map(x => x.value).join('');
      if (dg.value) boxes[c - 1]?.focus();
      markDot(); return;
    }
    const inp = ev.target.closest('.co-in');
    if (!inp || inp.closest('[data-solve]')) return;   // the Bài giải frame keeps its own answer (solve.js)
    (run.ans[run.i] || (run.ans[run.i] = []))[+inp.dataset.f] = inp.value.trim(); markDot();
  });
  main.addEventListener('focusin', ev => { const dg = ev.target.closest('.co-dg'); if (dg) dg.select(); });   // a new digit replaces the old
  main.addEventListener('keydown', ev => {   // backspace in an empty digit box goes back to the right
    const dg = ev.target.closest('.co-dg');
    if (dg && ev.key === 'Backspace' && !dg.value) $$(`.co-dg[data-f="${dg.dataset.f}"]`, main)[+dg.dataset.c + 1]?.focus();
  });
  function markDot() { const dt = $(`.co-dot[data-go="${run.i}"]`); if (dt) dt.classList.toggle('done', answeredQ(q, run.ans[run.i])); }
}

function tick(H) {
  if (!run || run.done || !location.hash.startsWith(`#/thi/${run.id}`)) { stopTicker(); return; }
  const used = (Date.now() - run.start) / 1000, left = run.min * 60 - used;
  const c = $('.exam-clock');
  if (c) { c.textContent = `⏱ ${left >= 0 ? mmss(left) : '+' + mmss(-left)}`; c.classList.toggle('late', left < 60); }
  if (left <= 0 && !run.over) {
    run.over = true;
    if (state.examStop !== false) { sfx.oops(); speak(t('examTimeUp')); H.toast(t('examTimeUp')); handIn(H); }
    else { H.toast(t('examTimeUpGo')); speak(t('examTimeUpGo')); }
  }
}


// one line of a spoken answer: 🔊 hear it, 🎤 read it (up to 3 takes), or say it to a parent instead
let spkRec = null;
async function spokenLine(H, q, b) {
  const row = b.closest('[data-line]'), j = +row.dataset.line, k = run.i, ex = run, key = `${k}.${j}`;
  const cur = () => ex.ans[k] || (ex.ans[k] = []);
  const st = txt => { const el = row.querySelector('.co-spkst'); if (el) el.textContent = txt; };
  const redraw = () => { if (run === ex && run.i === k) { const y = window.scrollY; question(H); window.scrollTo(0, y); } };
  if (b.dataset.spk === 'hear') { speakEn(q.lines[j].s, { force: true }); return; }
  if (b.dataset.spk === 'skip') { if (spkRec) return; cur()[j] = 's'; sfx.tap(); redraw(); return; }
  if (b.dataset.spk === 'redo') { if (spkRec) return; cur()[j] = ''; ex.spk[key] = 0; sfx.tap(); redraw(); return; }   // a tap by mistake, or one more try
  if (spkRec) { if (spkRec.row === row) spkRec.take.stop(); return; }   // a second tap ends the take
  if (!canRecord()) { st(t('examSpkNoMic')); return; }
  const take = recordTake(v => { const i = row.querySelector('.co-spklv i'); if (i) i.style.width = `${Math.round(v * 100)}%`; });
  spkRec = { row, take }; row.classList.add('on'); st(t('examSpkListen'));
  let blob;
  try { blob = await take.done; } catch (e) { spkRec = null; row.classList.remove('on'); st(`${t('examSpkNoMic')} (${e?.name || 'error'})`); return; }
  spkRec = null; row.classList.remove('on');
  if (blob.size < 1500) { st(t('examSpkShort')); return; }
  const n = (ex.spk[key] = (ex.spk[key] || 0) + 1);
  st(t('examSpkCheck'));
  const id = takeId(), j2 = canSend() ? await sendTake({ id, blob, ref: ex.id, att: Math.floor(ex.start / 1000), q: k * 2 + j, say: q.lines[j].s }) : null;
  const words = j2?.words, kept = j2 ? (j2.kept === false ? j2.id : id) : '';
  // nothing understood (silence: the child had not started) counts as no try while the machine can listen
  const silent = j2 && (j2.score == null ? j2.asr !== 'off' : !String(j2.heard || '').trim());
  if (silent && n <= 3) { ex.spk[key] = n - 1; st(t('examSpkShort')); return; }
  if (j2 && j2.pass) { cur()[j] = `p:${kept}`; sfx.collect?.(); }
  else if (!j2 || j2.score == null || n >= 3) cur()[j] = kept ? `w:${kept}` : 'w';
  else { st(t('examSpkLeft', { n: 3 - n })); speakEn(q.lines[j].s, { force: true }); }
  if (cur()[j]) redraw();
  const w = run === ex && run.i === k && $(`[data-line="${j}"] .co-spkw`);
  if (w && words) w.innerHTML = words.map(x => `<span class="${x.ok ? 'rc-ok' : 'rc-weak'}">${esc(x.w)}</span>`).join(' ')
    + (j2.heard != null ? `<br><small class="muted">${t('examSpkRaw')} <b lang="en">"${esc(String(j2.heard).trim() || '…')}"</b></small>` : '');
}

function go(H, i) {
  if (!run || i < 0 || i >= run.test.questions.length) return;
  if (spkRec) { spkRec.take.stop(); spkRec = null; }
  micClose();
  run.i = i; sfx.tap(); question(H); window.scrollTo(0, 0);
}

async function submit(H) {
  const left = run.test.questions.filter((q, k) => q.type !== 'manual' && !answeredQ(q, run.ans[k])).length;
  if (left && !(await ask(t('examLeft', { n: left })))) return;
  handIn(H);
}
function handIn(H) {
  stopTicker();
  run.sec = Math.round((Date.now() - run.start) / 1000);
  run.done = true;
  // what a parent marks: written answers, and the lời giải of a solved problem ('' = the child wrote no step)
  if (spkRec) { spkRec.take.stop(); spkRec = null; }
  micClose();
  run.test.questions.forEach((q, k) => { if (q.type === 'solve' && !solvePending(q, run.ans[k])) run.marks[k] = ''; });
  run.test.questions.forEach((q, k) => { if (q.type === 'wgroup' && !wgPending(q, run.ans[k])) run.marks[k] = ''; });
  run.test.questions.forEach((q, k) => { if (isMan(q) && run.marks[k] == null && run.ans[k] == null && !(run.ph[k] || []).length) run.marks[k] = '0'; });
  // a spoken answer the machine heard line by line has its full points; the rest waits for a parent
  run.test.questions.forEach((q, k) => { if (q.type === 'speak' && q.lines.every((_, j) => spk(run.ans[k]?.[j])?.st === 'p')) run.marks[k] = '1'; });
  if (run.test.questions.some((q, k) => (isMan(q) && run.marks[k] == null) || (waitQ(q) && run.marks[k] == null))) {
    // kept at once with the written answers waiting for a parent ('skip'): leaving the marking page (wrong password,
    // back) loses nothing, they are marked later in the Parents' Corner; marking now updates this same attempt
    const pend = { ...run.marks };
    run.test.questions.forEach((q, k) => { if ((isMan(q) || waitQ(q)) && pend[k] == null) pend[k] = 'skip'; });
    record(pend);
    markScreen(H);
  } else result(H);
}

// Parents mark the written answers
function markScreen(H) {
  const { e, test } = run, s = subjOf(e);
  // the key and the marks are the parent's: ask the password first (or mark later from the Parents' Corner)
  if (H.parentOk && !H.parentOk()) {
    H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `👪 ${t('examMark')}` })}
    <main class="menu-page co-test" style="--sc:${s.color}">
      <section class="card"><h2>👪 ${t('examMark')}</h2><p>🔒 ${t('examMarkGate')}</p></section>
      <div class="row exam-nav"><button class="btn" data-act="auto">${t('examMarkLater')}</button>
        <button class="btn primary" data-act="open">${t('examMarkOpen')} →</button></div></main>`;
    $('[data-act="open"]').onclick = () => H.askParent(() => markScreen(H));
    $('[data-act="auto"]').onclick = () => { test.questions.forEach((q, k) => { if ((isMan(q) || waitQ(q)) && run.marks[k] == null) run.marks[k] = 'skip'; }); result(H); };
    return;
  }
  const man = test.questions.map((q, k) => ({ q, k })).filter(x => x.q.type === 'manual' || (x.q.type === 'speak' && run.marks[x.k] !== '1') || (waitQ(x.q) && run.marks[x.k] !== ''));
  const opts = [['1', 'examFull'], ['0.5', 'examHalf'], ['0', 'examZero'], ['skip', 'examSkip']];
  H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `👪 ${t('examMark')}` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <section class="card"><h2>👪 ${t('examMark')}</h2><p class="muted small">${t('examMarkHint')}</p></section>
    ${man.map(({ q, k }) => `<section class="card co-q co-markq" data-k="${k}">
      <p class="co-meta muted small">${tr(['Câu', 'Question'])} ${q.number} · ${num(pts(q))} ${tr(['điểm', 'pt'])}${q.tag ? ' · ' + esc(q.tag) : ''}</p>
      <p><b>${br(q.prompt)}</b></p>
      ${q.type === 'wgroup' ? `${wgWorkHtml(q, run.ans[k], { marks: true, say: String(run.marks[k] || '') })}<p class="co-keytext small">✅ ${br(q.answer)}</p>` : q.type === 'solve' ? `${workHtml(q, run.ans[k], { marks: true, say: String(run.marks[k] || '') })}<p class="co-keytext small">✅ ${br(q.answer)}</p>` : `${q.type === 'speak' ? spkLines(q, run.ans[k]) : `${replyHtml(run.ans[k])}${photosLine(run.ph?.[k], replyText(run.ans[k]))}
      <p class="co-keytext">✅ ${br(q.answer)}</p>`}
      <div class="co-pick">${opts.map(([v, lab]) => `<button class="co-opt sm ${run.marks[k] === v ? 'on' : ''}" data-m="${v}">${t(lab)}</button>`).join('')}</div>`}
    </section>`).join('')}
    <div class="row exam-nav"><button class="btn" data-act="auto">${t('examMarkLater')}</button>
      <button class="btn primary" data-act="done">${t('examMarkDone')} →</button></div>
  </main>`;
  const main = $('main');
  man.forEach(({ q, k }) => {   // a solved problem: ✅ / ❌ for the lời giải of each step
    const bind = q.type === 'solve' ? bindSayMarks : q.type === 'wgroup' ? wgBindMarks : null;
    if (!bind) return;
    if (run.marks[k] === 'skip') delete run.marks[k];
    bind($(`.co-markq[data-k="${k}"]`, main), q, run.ans[k], run.marks[k], m => { if (m == null) delete run.marks[k]; else run.marks[k] = m; });
  });
  main.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.m != null) {
      const sec = b.closest('.co-markq'), k = +sec.dataset.k;
      run.marks[k] = b.dataset.m; sfx.pick();
      $$('[data-m]', sec).forEach(x => x.classList.toggle('on', x === b));
    } else if (b.dataset.act === 'done') {
      const miss = man.filter(({ k }) => run.marks[k] == null);
      if (miss.length) { H.toast(t('examUnmarked', { n: miss.length })); $(`.co-markq[data-k="${miss[0].k}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      result(H);
    } else if (b.dataset.act === 'auto') { man.forEach(({ k }) => { run.marks[k] = 'skip'; }); result(H); }
  });
}

// the photos of one written answer (or a line saying there is none, when photos are possible)
const photosLine = (ids, said) => (ids?.length ? `<div class="co-photos">${thumbsHtml(ids)}</div>` : acct.user && !said ? `<p class="muted small">📷 ${t('examNoPhoto')}</p>` : '');

// Points of every question (null = a written answer not marked yet: 0 of its points until a grown-up marks it), the total,
// the score out of 10 and how many answers wait
function scoreOf(test, ans, marks) {
  let got = 0, total = 0, wait = 0;
  const per = test.questions.map((q, k) => {
    if (q.type === 'wgroup') { total += pts(q); const p = wgPoints(q, ans?.[k], marks?.[k], pts(q)); got += p; return p; }
    if (q.type === 'solve') { total += pts(q); const p = solvePoints(q, ans?.[k], marks?.[k], pts(q)); got += p; return p; }
    if (isMan(q)) {
      const m = marks?.[k];
      total += pts(q);
      if (m == null || m === 'skip') { wait++; return null; }
      const p = pts(q) * +m; got += p; return p;
    }
    total += pts(q); const p = autoPoints(q, ans?.[k]); got += p; return p;
  });
  return { per, got, total, wait, score: total ? Math.round(got / total * 20) / 2 : 0 };   // out of 10, to the half point
}
// Every question with the child's answer and, when not fully right, the key
function reviewHtml(test, ans, per, ph = {}) {
  return `<ol class="co-review">${test.questions.map((q, k) => {
    const p = per[k], full = p != null && p >= pts(q), mark = p == null ? '➖' : full ? '✅' : p > 0 ? '🟡' : '❌';
    let mine = '';
    if (q.type === 'choice') mine = ans?.[k] != null ? `${'ABCDEF'[ans[k]]}. ${esc(q.options[ans[k]])}` : '—';
    else if (q.type === 'fields') mine = q.fields.map((f, i) => `${esc(f.label)}${q.match ? ' →' : q.column && !/=\s*$/.test(f.label) ? ' =' : ''} <b class="${fieldOk(f, ans?.[k]?.[i]) ? 'ok' : 'bad'}">${esc(ans?.[k]?.[i] || '—')}</b>`).join(' · ');
    const keyTxt = q.type === 'choice' ? `${'ABCDEF'[q.correct]}. ${esc(q.options[q.correct])}${q.big && q.speak ? ` (🔊 ${esc(q.speak)})` : ''}` : q.type === 'fields' ? q.fields.map(f => `${esc(f.label)}${q.match ? ' →' : q.column && !/=\s*$/.test(f.label) ? ' =' : ''} <b>${esc(f.answer)}</b>`).join(' · ') : br(q.answer);
    return `<li value="${q.number}" class="${full ? 'ok' : ''}"><span class="co-mark">${mark}</span> ${br(inlineBoxes(q) ? q.prompt : promptOf(q))}${q.pic ? ` <span class="co-rpic">${q.pic}</span>` : ''}${q.img && !noPic(q) ? `<br><img class="co-rimg" src="${imgSrc(q.img)}" alt="" loading="lazy">` : ''}
      ${q.type === 'wgroup' ? `${wgWorkHtml(q, ans?.[k], { marks: true })}<div class="small muted">${num(p)}/${num(pts(q))} ${tr(['điểm', 'pt'])}</div>` : q.type === 'solve' ? `${workHtml(q, ans?.[k], { marks: true })}<div class="small muted">${num(p)}/${num(pts(q))} ${tr(['điểm', 'pt'])}</div>` : q.type === 'speak' ? `${spkLines(q, ans?.[k])}<div class="small muted">${p == null ? t('examWaitQ') : `${num(p)}/${num(pts(q))} ${tr(['điểm', 'pt'])}`}</div>` : q.type !== 'manual' ? `<div class="small">${t('examYour')}: ${mine}</div>` : `${replyHtml(ans?.[k])}<div class="small muted">${p == null ? t('examWaitQ') : `${num(p)}/${num(pts(q))} ${tr(['điểm', 'pt'])}`}</div>${ph?.[k]?.length ? `<div class="co-photos">${thumbsHtml(ph[k])}</div>` : ''}`}
      ${!full ? `<div class="small co-keytext">${t('examKey')}: ${keyTxt}</div>` : ''}</li>`;
  }).join('')}</ol>`;
}
const HIST = 3;   // attempts kept per test (answers only; a generated test is rebuilt from its seed)
// every attempt's time and score, newest first (the competition season counts a test's first attempt in the season:
// THIET-KE-SUU-TAP.md section 7); a later marking updates its score
const RUNS = 40;
function setRun(r, at, score) {
  const x = (Array.isArray(r.runs) ? r.runs : []).find(p => p[0] === at);
  if (x) x[1] = score; else r.runs = [[at, score], ...(r.runs || [])].sort((a, b) => b[0] - a[0]).slice(0, RUNS);
}
const packAns = ans => ans.map(a => (Array.isArray(a) ? a.map(x => String(x ?? '').slice(0, 24)) : a === true ? 1 : a ?? null));

// Keep the attempt in the progress (once per attempt: a second call, after the parent marks, updates the same one)
function record(marks) {
  const { e, test } = run;
  const sc = scoreOf(test, run.ans, marks), { per, score } = sc;
  const miss = test.questions.filter((q, k) => per[k] != null && per[k] < pts(q)).map(q => q.number);
  const old = examRec(e.id) || { best: 0, tries: 0 };
  const prev = run.savedAt != null ? (old.hist || []).find(h => h.at === run.savedAt) : null;
  if (prev) {   // the marks of the written answers came: same attempt, new score (markedAt: sync keeps the newest marking)
    Object.assign(prev, { marks: { ...marks }, score, markedAt: Date.now() });
    old.seenMark = prev.markedAt;   // the score is on the screen now: no 'marked' news for this one
    if (old.hist[0] === prev) { old.last = score; old.miss = [...new Set(miss)].slice(0, 20); }
    if (score > (old.best || 0)) { old.best = score; old.bestSec = run.sec; }
    setRun(old, prev.at, score);
    save(); examCard(e.id, score); syncNow(); return sc;
  }
  const better = old.tries ? (score > (old.best || 0) || (score === old.best && run.sec < (old.bestSec || 1e9))) : true;
  const attempt = { at: Date.now(), score, sec: run.sec, ...(test.seed != null ? { seed: test.seed } : {}), ans: packAns(run.ans), marks: { ...marks }, late: run.over ? 1 : 0, ...(Object.keys(run.ph).length ? { ph: run.ph } : {}) };
  run.savedAt = attempt.at;
  (state.exams || (state.exams = {}))[e.id] = { best: better ? score : old.best, bestSec: better ? run.sec : old.bestSec, last: score, sec: run.sec,
    tries: (old.tries || 0) + 1, at: attempt.at, late: attempt.late, name: fullName(e), subject: e.subject, term: e.term,
    miss: [...new Set(miss)].slice(0, 20), hist: [attempt, ...(old.hist || [])].slice(0, HIST),
    runs: [[attempt.at, score], ...(Array.isArray(old.runs) ? old.runs : [])].slice(0, RUNS) };
  save();
  examCard(e.id, score);
  return sc;
}

function result(H) {
  const { e, test } = run;
  const { per, got, total, score, wait } = record(run.marks);
  const medal = medalOf(score), s = subjOf(e);
  medal ? sfx.win() : sfx.oops();
  speak(`${t('examDone')} ${t('examScore', { s: num(score) })}`);
  H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `🏰 ${esc(fullName(e))}` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <section class="card center exam-result"><div class="win-bip">${art.hero(medal ? 'happy' : 'idle')}</div>
      <h2>${run.over && state.examStop !== false ? t('examTimeUp') : t('examDone')}</h2>
      <div class="exam-score">${medal || '📝'} <b>${t('examScore', { s: num(score) })}</b></div>
      <p class="muted">${t('examPoints', { a: num(got), b: num(total) })} · ${t('examTime', { t: mmss(run.sec) })}</p>
      ${wait ? `<p><b>${t('examWaitN', { n: wait })}</b></p>` : ''}
      <p>${medal ? t('examPass') : wait ? '' : t('examFail')}</p>
      <div class="row"><button class="btn" data-act="again">🔄 ${t('examAgain')}</button>
        <a class="btn" href="#/thi/bang">🏅 ${t('boardTitle')}</a>
        <a class="btn primary" href="#/thi/k${e.term}">🏰 ${t('examTitle')} →</a></div>
    </section>
    <section class="card"><h3>🔎 ${t('examReview')}</h3>${reviewHtml(test, run.ans, per, run.ph)}</section>
  </main>`;
  $('[data-act="again"]').onclick = () => { run = null; H.route(); };
}

// ───── Parents' Corner: results test by test ─────
// Each test the child took: best, last, tries; the last attempts open again with every answer.
// (exams / grade: another child's results, read from the server: a teacher looks at a linked student)
export function examParentsHtml(exams = state.exams, grade = +(state.grade ?? 2)) {
  const g = gradeById(grade);
  const recs = Object.entries(exams || {}).filter(([, r]) => r && r.name);
  if (!recs.length || !g) return '';
  const groups = g.subjects.map(s => ({ s, rows: recs.filter(([id, r]) => (r.subject || id.split('-')[1]) === s.id || CLASS_SUBJ[id.split('-')[1]] === s.id) }))
    .filter(x => x.rows.length);
  const other = recs.filter(([id]) => !groups.some(x => x.rows.some(([i2]) => i2 === id)));
  if (other.length) groups.push({ s: { icon: '📝', name: ['Khác', 'Other'] }, rows: other });
  // two tabs: the attempts with answers still to mark (shown first when there are any), and every test
  const todo = pendingList(exams), onTodo = todo.length > 0 && markTab !== 'all';
  const tab = (k, on, label) => `<a role="tab" tabindex="0" aria-selected="${on}" class="${on ? 'on' : ''}" data-mark-tab="${k}">${label}</a>`;
  return `<div class="ptabs exam-mtabs" role="tablist">${tab('todo', onTodo, `⏳ ${t('examTabTodo', { n: todo.length })}`)}${tab('all', !onTodo, t('examTabAll', { n: recs.length }))}</div>
  <div class="exam-todo" data-mark-pane="todo" ${onTodo ? '' : 'hidden'}>${todo.map(({ id, r, h, n }) => `<div class="exam-todo-r">
      <span class="exam-try-t"><b>${esc(r.name)}</b><small class="muted">${when(h.at)} · ${t('examNow', { s: num(h.score) })}</small></span>
      <span class="exam-todo-b"><button class="btn sm" data-exam-review="${esc(id)}" data-at="${h.at}">🔎 ${t('examSeeWork')}</button>
        <button class="btn sm primary" data-exam-mark="${esc(id)}" data-at="${h.at}">✍️ ${t('examMarkNow', { n })}</button></span></div>`).join('') || `<p class="pempty">✅ ${t('examTodoNone')}</p>`}</div>
  <details class="skill exam-parents" data-mark-pane="all" open ${onTodo ? 'hidden' : ''}><summary><b>🏰 ${t('examParents')}</b><small>${t('examParentsSub', { n: recs.length })}</small></summary>
    ${groups.map(({ s, rows }) => `<h4>${s.icon} ${tr(s.name)}</h4>${rows.sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id, r]) => `
      <details class="exam-prow"><summary><span>${esc(r.name.replace(/^[^·]*· /, ''))}</span><span>${medalOf(r.best) || '📝'} <b>${num(r.best)}</b>/10</span>
        <small class="muted">${t('examTries', { n: r.tries })} · ${new Date(r.at).toLocaleDateString(state.lang === 'vi' ? 'vi-VN' : 'en-GB')}</small></summary>
        <table>${(r.hist?.length ? r.hist : [{ at: r.at, score: r.last, sec: r.sec, late: r.late }]).map(h => `<tr>
          <td>${when(h.at)}</td>
          <td>${medalOf(h.score) || '📝'} <b>${num(h.score)}</b>/10</td><td class="muted small">⏱ ${mmss(h.sec || 0)}${h.late ? ' ⏰' : ''}</td>
          <td>${h.ans ? `<button class="btn sm" data-exam-review="${esc(id)}" data-at="${h.at}">🔎 ${t('examSeeWork')}</button>` : ''}${skipsOf(h) ? ` <button class="btn sm primary" data-exam-mark="${esc(id)}" data-at="${h.at}">✍️ ${t('examMarkNow', { n: skipsOf(h) })}</button>` : ''}</td></tr>`).join('')}</table>
        ${r.miss?.length ? `<p class="muted small">${t('examMissed')}${r.miss.join(', ')} <span class="muted">(${tr(['lần gần nhất', 'last attempt'])})</span></p>` : ''}
      </details>`).join('')}`).join('')}
  </details>`;
}

// Written answers a parent left unmarked ('Count the checked part only'): they can be marked later in the Parents' Corner
const skipsOf = h => (h?.ans ? Object.values(h.marks || {}).filter(m => m === 'skip').length : 0);
// every kept attempt with answers to mark, newest first
const pendingList = exams => Object.entries(exams || {}).filter(([, r]) => r && r.name)
  .flatMap(([id, r]) => (r.hist || []).map(h => ({ id, r, h, n: skipsOf(h) }))).filter(x => x.n).sort((a, b) => b.h.at - a.h.at);
let markTab = '';   // the tab a grown-up picked ('' = the tests to mark when there are any)
export const examPending = () => pendingList(state.exams).reduce((a, x) => a + x.n, 0);

const when = at => { const d = new Date(at), p = x => String(x).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`; };

// The parents' page calls this after drawing: "see the work" opens one attempt again.
// who (a teacher and a linked student): { exams, grade, onMark(id, { at, marks, score }) } — the marks go to the server
// An older attempt made when a word problem was still answered on paper (its answer is 1 / true, not the frame's): it
// stays a written answer there, marked as it was
const asTaken = (test, ans) => (test ? { ...test, questions: test.questions.map((q, k) => (waitQ(q) && ans?.[k] != null && typeof ans[k] !== 'object' ? { ...q, type: 'manual' } : q)) } : test);
export function bindExamParents(H, root = document, who = {}) {
  const recOf = id => (who.exams || state.exams || {})[id], grade = who.grade ?? +(state.grade ?? 2);
  root.querySelectorAll('[data-mark-tab]').forEach(b => {
    b.onclick = () => {
      markTab = b.dataset.markTab;
      root.querySelectorAll('[data-mark-tab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      root.querySelectorAll('[data-mark-pane]').forEach(x => { x.hidden = x.dataset.markPane !== markTab; });
    };
    b.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b.click(); } };
  });
  root.querySelectorAll('[data-exam-review]').forEach(b => b.onclick = async () => {
    const id = b.dataset.examReview, at = +b.dataset.at;
    const r = recOf(id), h = r?.hist?.find(x => x.at === at);
    if (!h) return;
    await loadClassTests().catch(() => null);
    const e = examById(grade, id);
    const test = asTaken(!e ? null : e.made ? makeTest({ grade: e.grade, subject: e.subject, term: e.term, end: e.end, topic: e.topic }, h.seed) : withGroups(mixTest(e.src, h.seed)), h.ans);
    if (!test) { H.toast(t('examLoad')); return; }
    const { per, got, total } = scoreOf(test, h.ans, h.marks);
    H.modal(`<div class="exam-work"><h2>${esc(r.name)}</h2>
      <p>${medalOf(h.score) || '📝'} <b>${t('examScore', { s: num(h.score) })}</b> · ${total === 10 ? '' : `${t('examPoints', { a: num(got), b: num(total) })} · `}${t('examTime', { t: mmss(h.sec || 0) })}</p>
      ${test.passage ? `<details><summary>📖 ${esc(test.passageTitle || t('examReading'))}</summary><p>${br(test.passage)}</p></details>` : ''}
      ${reviewHtml(test, h.ans, per, h.ph)}
      <div class="row"><button class="btn primary" data-m="close">OK</button></div></div>`, { cls: 'exam-work-modal' });
    document.querySelector('.exam-work [data-m="close"]').onclick = () => H.closeModal();
  });
  // "mark now": the written answers of one attempt, then the score is counted again
  root.querySelectorAll('[data-exam-mark]').forEach(b => b.onclick = async () => {
    const id = b.dataset.examMark, at = +b.dataset.at;
    const r = recOf(id), h = r?.hist?.find(x => x.at === at);
    if (!h) return;
    await loadClassTests().catch(() => null);
    const e = examById(grade, id);
    const test = asTaken(!e ? null : e.made ? makeTest({ grade: e.grade, subject: e.subject, term: e.term, end: e.end, topic: e.topic }, h.seed) : withGroups(mixTest(e.src, h.seed)), h.ans);
    if (!test) { H.toast(t('examLoad')); return; }
    const marks = { ...(h.marks || {}) };
    const man = test.questions.map((q, k) => ({ q, k })).filter(x => (isMan(x.q) || waitQ(x.q)) && marks[x.k] === 'skip');
    // a problem with a wrong or no answer is the page's to mark (older attempts kept it waiting): said so, no buttons
    const blank = ({ q, k }) => (q.type === 'solve' && !solvePending(q, h.ans?.[k])) || (q.type === 'wgroup' && !wgPending(q, h.ans?.[k]));
    man.forEach(x => { if (blank(x)) marks[x.k] = ''; });
    const opts = [['1', 'examFull'], ['0.5', 'examHalf'], ['0', 'examZero'], ['skip', 'examSkip']];
    const w = H.modal(`<div class="exam-work exam-markl"><h2>✍️ ${esc(r.name)}</h2><p class="muted small">${t('examMarkHint')}</p>
      ${man.map(({ q, k }) => `<section class="co-markq" data-k="${k}"><p class="co-meta muted small">${tr(['Câu', 'Question'])} ${q.number} · ${num(pts(q))} ${tr(['điểm', 'pt'])}</p>
        <p><b>${br(q.prompt)}</b></p>${q.type === 'wgroup' ? `${wgWorkHtml(q, h.ans?.[k], { marks: true, say: '' })}<p class="co-keytext small">✅ ${br(q.answer)}</p>` : q.type === 'solve' ? `${workHtml(q, h.ans?.[k], { marks: true, say: blank({ q, k }) ? null : '' })}${blank({ q, k }) ? `<p class="small"><b>${t(solveHasWork(h.ans?.[k]) ? 'examWrongAns' : 'examNoWork')}</b></p>` : ''}<p class="co-keytext small">✅ ${br(q.answer)}</p>` : `${q.type === 'speak' ? spkLines(q, h.ans?.[k]) : `${replyHtml(h.ans?.[k])}${photosLine(h.ph?.[k], replyText(h.ans?.[k]))}<p class="co-keytext">✅ ${br(q.answer)}</p>`}
        <div class="co-pick">${opts.map(([v, lab]) => `<button class="co-opt sm ${v === 'skip' ? 'on' : ''}" data-m="${v}">${t(lab)}</button>`).join('')}</div>`}</section>`).join('')}
      <div class="row"><button class="btn" data-m2="close">${t('cancel')}</button><button class="btn primary" data-m2="save">💾 ${t('examMarkSave')}</button></div></div>`, { cls: 'exam-work-modal' });
    man.forEach(({ q, k }) => { if (q.type === 'wgroup') wgBindMarks(w.querySelector(`.co-markq[data-k="${k}"]`), q, h.ans?.[k], '', m => { marks[k] = m ?? 'skip'; }); if (q.type === 'solve') bindSayMarks(w.querySelector(`.co-markq[data-k="${k}"]`), q, h.ans?.[k], '', m => { marks[k] = m ?? 'skip'; }); });
    w.querySelectorAll('.co-markq').forEach(sec => sec.querySelectorAll('[data-m]').forEach(x => x.onclick = () => {
      marks[+sec.dataset.k] = x.dataset.m; sfx.pick();
      sec.querySelectorAll('[data-m]').forEach(y => y.classList.toggle('on', y === x));
    }));
    w.querySelector('[data-m2="close"]').onclick = () => H.closeModal();
    w.querySelector('[data-m2="save"]').onclick = async () => {
      // every answer gets a mark ('Chấm sau' is one); a word or a lời giải line not marked yet is said and shown
      const miss = man.filter(({ k }) => marks[k] == null || (marks[k] === 'skip' && !w.querySelector(`.co-markq[data-k="${k}"] [data-m="skip"].on`)));
      if (miss.length) { H.toast(t('examUnmarked', { n: miss.length })); w.querySelector(`.co-markq[data-k="${miss[0].k}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      try { await saveMarks(); } catch (err) { H.toast(`${t('err.server')} (${err && err.message ? err.message : err})`); }
    };
    const saveMarks = async () => {
      const { score } = scoreOf(test, h.ans, marks);
      if (who.onMark) {   // a linked student: the server writes it into the child's progress
        try { await who.onMark(id, { at, marks, score }); } catch (err) { H.toast(H.errText ? H.errText(err) : t('err.server')); return; }
        H.closeModal(); sfx.collect?.(); return;
      }
      // the record as it is NOW: the minute sync replaces state.exams while the parent is marking, so the one found when
      // the window opened may be an old copy (marks written there were lost)
      const r2 = recOf(id), h2 = r2?.hist?.find(x => x.at === at);
      if (!h2) { H.toast(t('examMarkGone')); return; }
      h2.marks = marks; h2.score = score; h2.markedAt = Date.now(); // markedAt: sync keeps the newest marking (server/merge.mjs)
      if (r2.hist[0] === h2) r2.last = score;
      if (score > (r2.best || 0)) { r2.best = score; r2.bestSec = h2.sec; }
      setRun(r2, at, score);
      save(); examCard(id, score); syncNow(); H.closeModal(); sfx.collect?.(); H.toast(t('examMarkSaved', { s: num(score) })); H.route();
    };
  });
}

// ───── the shared leaderboard (#/thi/bang, #/thi/bang/de, #/thi/bang/<test id>) ─────
const RANK = i => (i < 3 ? ['🥇', '🥈', '🥉'][i] : `<span class="rank-n">${i + 1}</span>`);
export function renderBoard(H, gid, sub) {
  stopTicker(); run = null;
  const tab = !sub ? 'all' : 'test';
  const head = `${H.topbar({ back: '#/thi', title: `🏅 ${t('boardTitle')}` })}
  <main class="menu-page board-page">
    <section class="card"><h2>🏅 ${t('boardTitle')}</h2><p class="muted small">${t('boardSub')}</p></section>
    <div class="term-tabs" role="tablist"><a class="chip ${tab === 'all' ? 'on' : ''}" href="#/thi/bang">🏆 ${t('boardAll')}</a>
      <a class="chip ${tab === 'test' ? 'on' : ''}" href="#/thi/bang/de">📝 ${t('boardByTest')}</a></div>
    <section class="card board-body"><p class="center muted">…</p></section></main>`;
  H.app.innerHTML = head;
  const hash = location.hash;
  getBoard(gid).then(b => {
    if (location.hash !== hash) return;
    const box = $('.board-body');
    const who = r => `${esc(r.name)}${r.kid === acct.kidId ? ` <span class="pill you">${t('boardYou')}</span>` : ''}`;
    const cls = r => (r.kid === acct.kidId ? 'me' : r.mine ? 'mine' : '');
    if (tab === 'all') {
      box.innerHTML = !b.kids.length ? `<p class="center">${t('boardNone')}</p>` : `<p class="muted small">${t('boardRule')}</p>
        <ol class="board-list">${b.kids.map((k, i) => `<li class="${cls(k)}"><span class="rank">${RANK(i)}</span><b class="nm">${who(k)}</b>
          <span class="md">🥇${k.g} 🥈${k.s} 🥉${k.b}</span><small class="muted">${t('boardPoints', { n: num(k.total), m: k.tests })}</small></li>`).join('')}</ol>`;
      return;
    }
    const ids = Object.keys(b.exams);
    if (sub === 'de' || !b.exams[sub]) {
      const g = gradeById(gid);
      box.innerHTML = !ids.length ? `<p class="center">${t('boardNone')}</p>` : `<p class="muted small">${t('boardPick')}</p>
        ${g.subjects.map(s => { const mine = ids.filter(id => b.exams[id].subject === s.id || CLASS_SUBJ[id.split('-')[1]] === s.id); return mine.length ? `<h4>${s.icon} ${tr(s.name)}</h4>
          <div class="board-tests">${mine.map(id => { const ex = b.exams[id], top = ex.rows[0];
            return `<a class="exam-btn" href="#/thi/bang/${esc(id)}"><b>${esc(ex.name.replace(/^[^·]*· /, ''))}</b>
              <small class="muted">${t('boardPeople', { n: ex.rows.length })}</small><small>👑 ${esc(top.name)} · ${num(top.best)}/10</small></a>`; }).join('')}</div>` : ''; }).join('')}`;
      return;
    }
    const ex = b.exams[sub];
    box.innerHTML = `<h3>📝 ${esc(ex.name)}</h3><p class="muted small">${t('boardTestRule')}</p>
      <ol class="board-list">${ex.rows.map((r, i) => `<li class="${cls(r)}"><span class="rank">${RANK(i)}</span><b class="nm">${who(r)}</b>
        <span class="md">${medalOf(r.best) || '📝'} <b>${num(r.best)}</b>/10</span><small class="muted">⏱ ${mmss(r.sec)} · ${t('examTries', { n: r.tries })}</small></li>`).join('')}</ol>
      <div class="row"><a class="btn" href="#/thi/bang/de">← ${t('boardByTest')}</a><a class="btn primary" href="#/thi/${esc(sub)}">✏️ ${t('examGo')}</a></div>`;
  }).catch(() => { if (location.hash === hash) $('.board-body').innerHTML = `<p class="center">📡 ${t('boardOffline')}</p>`; });
}
