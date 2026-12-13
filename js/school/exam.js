// Door 1 tests ("Thi", THIET-KE-2-CUA.md part 3b). Every test has the same layout and plays the same way:
//   - the class 2C6 practice tests (de-co/de.json: made by the class parents' board from the homeroom teacher's material,
//     used with the user's OK, family use only), kept exactly as they are;
//   - generated mid-term and end-of-term tests for each subject and term (exam-gen.js), new every time, built on the
//     same layout as the class tests.
// Three kinds of question:
//   choice - pick one option            fields - fill boxes (pick, or type); the points are shared between the boxes
//   manual - written answers (word problems, sentences, a paragraph, dictation): done on paper, a parent marks them with
//            the answer key after the test is handed in (full / half / not yet / skip)
// Score = points scaled to 10 (to the half point). 5 or more passes: 🥉 5–6, 🥈 7–8, 🥇 9–10. Kept in state.exams[id]
// (best, last, time, tries, missed questions), synced like stars. A countdown runs; parents choose in the Parents' Corner
// whether time-up hands the test in (state.examStop).
import { gradeById, subjectOf, topicsOf } from './index.js';
import { state, save } from '../store.js';
import { t, tr, addText } from '../i18n.js';
import * as art from '../art.js';
import { sfx, speak, speakEn, speakVi } from '../sound.js';
import { makeTest } from './exam-gen.js';

addText({
  examTitle: ['Lâu đài thi', 'Test castle'],
  examSub: ['Đề thi giữa kì, cuối kì và đề ôn của lớp 2C6. Câu tự luận con làm ra giấy, Ba Mẹ chấm theo đáp án. Từ 5 điểm là đạt.', 'Mid-term, end-of-term and class 2C6 practice tests. Written answers go on paper and a parent marks them. 5 points or more is a pass.'],
  examMid: ['Thi giữa kì {n}', 'Mid-term test {n}'],
  examEnd: ['Thi cuối kì {n}', 'End-of-term test {n}'],
  examNew: ['Đề mới mỗi lần', 'A new test every time'],
  examBest: ['Điểm cao nhất: {s}/10', 'Best: {s}/10'],
  examNone: ['Chưa thi', 'Not taken yet'],
  examGo: ['Vào thi', 'Start the test'],
  examAgain: ['Thi lại', 'Try again'],
  examIntro: ['{n} câu · {p} điểm · {m} phút', '{n} questions · {p} points · {m} minutes'],
  examManualN: ['{n} câu tự luận: con làm ra giấy (hoặc nói), nộp bài xong Ba Mẹ chấm theo đáp án.', '{n} written questions: answer on paper (or aloud); a parent marks them at the end.'],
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
  examMedals: ['{n} huy chương', '{n} medals'],
  examQuit: ['Dừng thi? Bài đang làm sẽ không được tính.', 'Stop the test? This attempt will not count.'],
  examParents: ['Điểm thi', 'Test scores'],
  examStopSet: ['Thi: hết giờ thì nộp bài', 'Tests: hand in when time is up'],
  examTries: ['{n} lần thi', '{n} tries'],
  examReading: ['Bài đọc', 'Reading'],
  examPrev: ['Câu trước', 'Back'],
  examNext: ['Câu sau', 'Next'],
  examSubmit: ['Nộp bài', 'Hand in'],
  examLeft: ['Còn {n} câu chưa làm. Vẫn nộp bài?', '{n} questions are not answered. Hand in anyway?'],
  examPaper: ['Con làm câu này ra giấy (hoặc nói cho Ba Mẹ nghe), rồi bấm "Câu sau".', 'Do this one on paper (or say it to a parent), then tap "Next".'],
  examParentKey: ['Dành cho Ba Mẹ: đáp án', 'For parents: the answer'],
  examMark: ['Ba Mẹ chấm phần tự luận', 'Parents: mark the written answers'],
  examMarkHint: ['Xem bài con làm, so với đáp án rồi chọn điểm cho từng câu.', "Check the child's answer against the key and choose a mark for each."],
  examFull: ['Đủ điểm', 'Full'],
  examHalf: ['Nửa điểm', 'Half'],
  examZero: ['Chưa được', 'Not yet'],
  examSkip: ['Bỏ qua', 'Skip'],
  examMarkDone: ['Xem điểm', 'See the score'],
  examMarkLater: ['Chỉ tính phần máy chấm', 'Count the checked part only'],
  examUnmarked: ['Còn {n} câu chưa chấm.', '{n} not marked yet.'],
  examReview: ['Xem lại bài', 'Review'],
  examYour: ['Con chọn', 'Your answer'],
  examKey: ['Đáp án', 'Answer'],
  examMissed: ['Câu sai: ', 'Missed: '],
  examLoad: ['Không tải được đề. Bé kiểm tra mạng rồi thử lại nhé.', 'Could not load the test. Check the network and try again.'],
});

const MINUTES = { toan: 40, tv: 60, ta: 35 };     // like the school tests
const CLASS_SUBJ = { math: 'toan', vi: 'tv', en: 'ta' };
const IMG = new URL('../../de-co/img/', import.meta.url).href;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const br = s => esc(s).replace(/\n/g, '<br>');
const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const num = x => (Math.round(x * 100) / 100).toLocaleString(state.lang === 'vi' ? 'vi-VN' : 'en-GB');
const pts = q => q.points || 1;

// ───── the class tests (loaded once) ─────
let classData = null, loading = null;
export function loadClassTests() {
  if (classData) return Promise.resolve(classData);
  return loading || (loading = fetch(new URL('../../de-co/de.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => (classData = d)).finally(() => { loading = null; }));
}

// ───── which tests there are ─────
// grade.mid = { subject: [last topic of the term-1 mid test, last topic of the term-2 mid test] }
export function examsOf(gid, sid, term) {
  const g = gradeById(gid), tps = topicsOf(gid, sid, term).filter(tp => tp.lessons.length);
  if (!g || !tps.length) return [];
  const last = g.mid?.[sid]?.[term - 1] ?? tps[Math.ceil(tps.length / 2) - 1].n;
  const made = [false, true].map(end => ({ id: `h${gid}-${sid}-k${term}-${end ? 'ck' : 'gk'}`, grade: gid, subject: sid, term, end, made: true,
    title: t(end ? 'examEnd' : 'examMid', { n: term }), level: t('examNew'), topics: end ? tps : tps.filter(tp => tp.n <= last) }));
  const cls = gid === 2 && term === 1 && classData ? classData.exams.filter(e => CLASS_SUBJ[e.subject] === sid).map(e => ({
    id: `2c6-${e.id}`, grade: gid, subject: sid, term, src: e, title: e.title + (e.subtitle && !/cập nhật/.test(e.subtitle) ? ` · ${e.subtitle}` : ''), level: e.level })) : [];
  return [...made, ...cls];
}
function examById(gid, id) {
  for (const s of gradeById(gid)?.subjects || []) for (const tm of [1, 2]) { const e = examsOf(gid, s.id, tm).find(x => x.id === id); if (e) return e; }
  return null;
}
export const medalOf = s => (s >= 9 ? '🥇' : s >= 7 ? '🥈' : s >= 5 ? '🥉' : '');
export const examRec = id => state.exams?.[id];
export const allMedals = () => Object.values(state.exams || {}).map(r => medalOf(r.best || 0)).filter(Boolean);
const fullName = e => `${tr(subjectOf(e.grade, e.subject).name)} · ${e.title}`;

// ───── checking answers ─────
const norm = s => String(s ?? '').toLowerCase().normalize('NFC').replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/[.,;]$/, '');
const fieldOk = (f, v) => v != null && v !== '' && norm(v) === norm(f.answer);
export function autoPoints(q, a) {
  if (q.type === 'choice') return a === q.correct ? pts(q) : 0;
  if (q.type === 'fields') return pts(q) * q.fields.filter((f, i) => fieldOk(f, a?.[i])).length / q.fields.length;
  return 0;
}
const answeredQ = (q, a) => q.type === 'manual' ? !!a : q.type === 'choice' ? a != null : q.fields.every((_, i) => a?.[i] != null && a[i] !== '');

// ───── screens ─────
let run = null;   // { id, e, test, i, ans: [], marks: {}, start, min, over, done, sec }
let ticker = null;
const stopTicker = () => { clearInterval(ticker); ticker = null; };

// Load the class tests first (cached after the first time); without the network the generated tests still show
function withClassTests(H, fn) {
  if (classData) return fn();
  const hash = location.hash;
  H.app.innerHTML = `${H.topbar({ back: '#/hoc', title: `🏰 ${t('examTitle')}` })}<main class="menu-page"><p class="center muted">…</p></main>`;
  loadClassTests().catch(() => null).then(() => { if (location.hash === hash) fn(); });
}

// The castle: every test of the grade for one term, and the gold board of medals
export function renderCastle(H, gid, term) {
  stopTicker(); run = null;
  withClassTests(H, () => {
    const g = gradeById(gid), medals = allMedals();
    H.app.innerHTML = `${H.topbar({ back: `#/hoc/${gid}`, title: `🏰 ${t('examTitle')}<span class="t-name"> · ${tr(g.name)}</span>` })}
    <main class="menu-page castle-page">
      <section class="card gold-board"><h2>🏆 ${t('examBoard')}</h2>
        <p class="gold-medals">${medals.length ? medals.join(' ') : '<span class="muted">—</span>'}</p>
        <p class="muted small">${t('examMedals', { n: medals.length })} · ${t('examSub')}</p></section>
      <div class="term-tabs" role="tablist">${[1, 2].map(n => `<a class="chip ${term === n ? 'on' : ''}" href="#/thi/k${n}" role="tab" aria-selected="${term === n}">${t('term' + n)}</a>`).join('')}</div>
      <div class="exam-list">${g.subjects.map(s => `<section class="exam-subj card" style="--sc:${s.color}">
        <h3>${s.icon} ${tr(s.name)}</h3>
        <div class="exam-row">${examsOf(gid, s.id, term).map(e => {
          const best = examRec(e.id)?.best;
          return `<a class="exam-btn ${best >= 5 ? 'passed' : ''}" href="#/thi/${e.id}">
            <span class="exam-medal">${best != null ? (medalOf(best) || '📝') : e.made ? (e.end ? '🏆' : '🏰') : '📝'}</span>
            <b>${esc(e.title)}</b><small class="muted">${esc(e.level)}</small>
            <small>${best != null ? t('examBest', { s: num(best) }) : t('examNone')}</small></a>`;
        }).join('')}</div></section>`).join('')}</div>
    </main>`;
  });
}

// One test: the intro card, then the questions, then (if any) the parents' marking, then the result
export function renderExam(H, id) {
  const gid = +state.grade || 2;
  if (run && run.id === id && !run.done) return question(H);
  stopTicker(); run = null;
  withClassTests(H, () => {
    const e = examById(gid, id);
    if (!e) { H.app.innerHTML = `${H.topbar({ back: '#/thi', title: `🏰 ${t('examTitle')}` })}<main class="menu-page"><p class="center">${t('examLoad')}</p></main>`; return; }
    const s = subjectOf(e.grade, e.subject), rec = examRec(id), min = MINUTES[e.subject] || 40;
    const test = e.made ? makeTest({ grade: e.grade, subject: e.subject, term: e.term, end: e.end }) : e.src;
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
      </section>
    </main>`;
    $('[data-act="start"]').onclick = () => {
      run = { id, e, test, i: 0, ans: [], marks: {}, start: Date.now(), min, over: false, done: false };
      sfx.tap(); question(H);
    };
  });
}

// A fill-in prompt often lists its boxes line by line; the boxes show them, so drop those lines
const promptOf = q => q.type !== 'fields' ? q.prompt
  : q.prompt.split('\n').filter((ln, i) => !i || !q.fields.some(f => norm(f.label) && norm(ln) === norm(f.label))).join('\n');

function question(H) {
  const { e, test } = run, q = test.questions[run.i], n = test.questions.length, s = subjectOf(e.grade, e.subject);
  const a = run.ans[run.i];
  const pic = q.img ? `<img class="co-img" src="${IMG}${encodeURIComponent(q.img)}" alt="${esc(q.pictureAlt || '')}" loading="lazy">`
    : q.pic ? `<div class="co-pic" aria-hidden="true">${q.pic}</div>` : '';
  let body = '';
  if (q.type === 'choice') {
    body = `<div class="co-opts">${q.options.map((o, k) => `<button class="co-opt ${a === k ? 'on' : ''}" data-k="${k}"><b>${'ABCDEF'[k]}</b> ${esc(o)}</button>`).join('')}</div>`;
  } else if (q.type === 'fields') {
    body = `<div class="co-fields">${q.fields.map((f, k) => {
      const v = a?.[k] ?? '';
      const ctl = f.choices?.length
        ? `<span class="co-pick">${f.choices.map(c => `<button class="co-opt sm ${v === c ? 'on' : ''}" data-f="${k}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</span>`
        : `<input class="co-in" data-f="${k}" value="${esc(v)}" autocomplete="off" ${/^[\d\s.,:/-]+$/.test(f.answer) ? 'inputmode="numeric"' : ''} aria-label="${esc(f.label)}">`;
      return `<label class="co-field"><span>${esc(f.label)}</span>${ctl}</label>`;
    }).join('')}</div>`;
  } else {
    body = `<p class="co-paper">✍️ ${t('examPaper')}</p>
      <details class="co-key"><summary>👪 ${t('examParentKey')}</summary><p>${br(q.answer)}</p></details>`;
  }
  const say = e.subject === 'ta' && q.speak ? `<button class="btn icon" data-act="say" aria-label="🔊">🔊</button>` : '';
  H.app.innerHTML = `${H.topbar({ back: `#/thi/${e.id}`, title: `🏰 ${t('examQ', { i: run.i + 1, n })}<span class="t-name"> · ${esc(e.title)}</span>` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <nav class="co-dots">${test.questions.map((qq, k) => `<button class="co-dot ${k === run.i ? 'cur' : ''} ${answeredQ(qq, run.ans[k]) ? 'done' : ''}" data-go="${k}">${k + 1}</button>`).join('')}</nav>
    ${test.passage ? `<details class="card co-passage" open><summary>📖 ${t('examReading')}: <b>${esc(test.passageTitle || '')}</b>
      <button class="btn icon sm" data-act="read" aria-label="🔊">🔊</button></summary><p>${br(test.passage)}</p></details>` : ''}
    <section class="card co-q">
      <p class="co-meta muted small">${q.tag ? esc(q.tag) + ' · ' : ''}${num(pts(q))} ${tr(['điểm', 'pt'])}</p>
      <h2 class="co-prompt">${br(promptOf(q))} ${say}</h2>
      ${pic}${body}
    </section>
    <div class="row co-nav">
      <button class="btn" data-act="prev" ${run.i ? '' : 'disabled'}>← ${t('examPrev')}</button>
      ${run.i < n - 1 ? `<button class="btn primary" data-act="next">${t('examNext')} →</button>` : `<button class="btn primary" data-act="submit">📝 ${t('examSubmit')}</button>`}
    </div>
  </main>`;
  const back = $('.topbar > a.btn');
  if (back) back.addEventListener('click', ev => { if (!confirm(t('examQuit'))) { ev.preventDefault(); ev.stopPropagation(); } else { run = null; stopTicker(); } }, { capture: true });
  const box = $('.top-right');
  if (box) box.insertAdjacentHTML('afterbegin', `<span class="pill exam-clock" aria-live="off">⏱ --:--</span>`);
  tick(H); stopTicker(); ticker = setInterval(() => tick(H), 1000);

  const main = $('main');
  main.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.k != null) { run.ans[run.i] = +b.dataset.k; sfx.pick(); $$('.co-opts .co-opt', main).forEach(x => x.classList.toggle('on', x === b)); markDot(); }
    else if (b.dataset.f != null) {
      const k = +b.dataset.f, cur = run.ans[run.i] || (run.ans[run.i] = []);
      cur[k] = b.dataset.v; sfx.pick();
      $$(`[data-f="${k}"]`, main).forEach(x => x.classList.toggle('on', x === b)); markDot();
    }
    else if (b.dataset.go != null) go(H, +b.dataset.go);
    else if (b.dataset.act === 'prev') go(H, run.i - 1);
    else if (b.dataset.act === 'next') { if (q.type === 'manual') run.ans[run.i] = true; go(H, run.i + 1); }
    else if (b.dataset.act === 'submit') { if (q.type === 'manual') run.ans[run.i] = true; submit(H); }
    else if (b.dataset.act === 'say') speakEn(q.speak, { force: true });
    else if (b.dataset.act === 'read') { ev.preventDefault(); speakVi(test.passage, { force: true }); }
  });
  main.addEventListener('input', ev => {
    const inp = ev.target.closest('.co-in');
    if (!inp) return;
    (run.ans[run.i] || (run.ans[run.i] = []))[+inp.dataset.f] = inp.value.trim(); markDot();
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

function go(H, i) {
  if (!run || i < 0 || i >= run.test.questions.length) return;
  run.i = i; sfx.tap(); question(H); window.scrollTo(0, 0);
}

function submit(H) {
  const left = run.test.questions.filter((q, k) => q.type !== 'manual' && !answeredQ(q, run.ans[k])).length;
  if (left && !confirm(t('examLeft', { n: left }))) return;
  handIn(H);
}
function handIn(H) {
  stopTicker();
  run.sec = Math.round((Date.now() - run.start) / 1000);
  run.done = true;
  if (run.test.questions.some(q => q.type === 'manual')) markScreen(H); else result(H);
}

// Parents mark the written answers
function markScreen(H) {
  const { e, test } = run, s = subjectOf(e.grade, e.subject);
  const man = test.questions.map((q, k) => ({ q, k })).filter(x => x.q.type === 'manual');
  const opts = [['1', 'examFull'], ['0.5', 'examHalf'], ['0', 'examZero'], ['skip', 'examSkip']];
  H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `👪 ${t('examMark')}` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <section class="card"><h2>👪 ${t('examMark')}</h2><p class="muted small">${t('examMarkHint')}</p></section>
    ${man.map(({ q, k }) => `<section class="card co-q co-markq" data-k="${k}">
      <p class="co-meta muted small">${tr(['Câu', 'Question'])} ${q.number} · ${num(pts(q))} ${tr(['điểm', 'pt'])}${q.tag ? ' · ' + esc(q.tag) : ''}</p>
      <p><b>${br(q.prompt)}</b></p>
      <p class="co-keytext">✅ ${br(q.answer)}</p>
      <div class="co-pick">${opts.map(([v, lab]) => `<button class="co-opt sm ${run.marks[k] === v ? 'on' : ''}" data-m="${v}">${t(lab)}</button>`).join('')}</div>
    </section>`).join('')}
    <div class="row co-nav"><button class="btn" data-act="auto">${t('examMarkLater')}</button>
      <button class="btn primary" data-act="done">${t('examMarkDone')} →</button></div>
  </main>`;
  const main = $('main');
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

function result(H) {
  const { e, test } = run;
  let got = 0, total = 0;
  const per = test.questions.map((q, k) => {
    if (q.type === 'manual') {
      const m = run.marks[k];
      if (m == null || m === 'skip') return null;
      total += pts(q); const p = pts(q) * +m; got += p; return p;
    }
    total += pts(q); const p = autoPoints(q, run.ans[k]); got += p; return p;
  });
  const score = total ? Math.round(got / total * 20) / 2 : 0;   // out of 10, to the half point
  const miss = test.questions.filter((q, k) => per[k] != null && per[k] < pts(q)).map(q => q.number);
  const old = examRec(e.id) || { best: 0, tries: 0 };
  (state.exams || (state.exams = {}))[e.id] = { best: Math.max(old.best || 0, score), last: score, sec: run.sec, tries: (old.tries || 0) + 1, at: Date.now(),
    late: run.over ? 1 : 0, name: fullName(e), miss: [...new Set(miss)].slice(0, 20) };
  save();
  const medal = medalOf(score), s = subjectOf(e.grade, e.subject);
  medal ? sfx.win() : sfx.oops();
  speak(`${t('examDone')} ${t('examScore', { s: num(score) })}`);
  H.app.innerHTML = `${H.topbar({ back: `#/thi/k${e.term}`, title: `🏰 ${esc(fullName(e))}` })}
  <main class="menu-page co-test" style="--sc:${s.color}">
    <section class="card center exam-result"><div class="win-bip">${art.hero(medal ? 'happy' : 'idle')}</div>
      <h2>${run.over && state.examStop !== false ? t('examTimeUp') : t('examDone')}</h2>
      <div class="exam-score">${medal || '📝'} <b>${t('examScore', { s: num(score) })}</b></div>
      <p class="muted">${t('examPoints', { a: num(got), b: num(total) })} · ${t('examTime', { t: mmss(run.sec) })}</p>
      <p>${medal ? t('examPass') : t('examFail')}</p>
      <div class="row"><button class="btn" data-act="again">🔄 ${t('examAgain')}</button>
        <a class="btn primary" href="#/thi/k${e.term}">🏰 ${t('examTitle')} →</a></div>
    </section>
    <section class="card"><h3>🔎 ${t('examReview')}</h3><ol class="co-review">${test.questions.map((q, k) => {
      const p = per[k], full = p != null && p >= pts(q), mark = p == null ? '➖' : full ? '✅' : p > 0 ? '🟡' : '❌';
      let mine = '';
      if (q.type === 'choice') mine = run.ans[k] != null ? `${'ABCDEF'[run.ans[k]]}. ${esc(q.options[run.ans[k]])}` : '—';
      else if (q.type === 'fields') mine = q.fields.map((f, i) => `${esc(f.label)} <b class="${fieldOk(f, run.ans[k]?.[i]) ? 'ok' : 'bad'}">${esc(run.ans[k]?.[i] || '—')}</b>`).join(' · ');
      const keyTxt = q.type === 'choice' ? `${'ABCDEF'[q.correct]}. ${esc(q.options[q.correct])}` : q.type === 'fields' ? q.fields.map(f => `${esc(f.label)} <b>${esc(f.answer)}</b>`).join(' · ') : br(q.answer);
      return `<li value="${q.number}" class="${full ? 'ok' : ''}"><span class="co-mark">${mark}</span> ${br(promptOf(q))}
        ${q.type !== 'manual' ? `<div class="small">${t('examYour')}: ${mine}</div>` : ''}
        ${!full ? `<div class="small co-keytext">${t('examKey')}: ${keyTxt}</div>` : ''}</li>`;
    }).join('')}</ol></section>
  </main>`;
  $('[data-act="again"]').onclick = () => { run = null; H.route(); };
}

// ───── Parents' Corner: the test scores ─────
export function examParentsHtml() {
  const rows = Object.values(state.exams || {}).filter(r => r && r.name);
  if (!rows.length) return '';
  return `<details class="skill" open><summary><b>🏰 ${t('examParents')}</b><small>${rows.length}</small></summary><table>${rows.sort((a, b) => (b.at || 0) - (a.at || 0)).map(r => `<tr>
    <td>${esc(r.name)}</td><td>${medalOf(r.best) || '📝'} <b>${num(r.best)}</b>/10</td>
    <td class="muted small">${tr(['lần cuối', 'last'])} ${num(r.last)}/10 · ${mmss(r.sec || 0)}${r.late ? ' ⏰' : ''} · ${t('examTries', { n: r.tries })} · ${new Date(r.at).toLocaleDateString(state.lang === 'vi' ? 'vi-VN' : 'en-GB')}</td>
    <td class="muted small">${r.miss?.length ? t('examMissed') + r.miss.join(', ') : ''}</td></tr>`).join('')}</table></details>`;
}
