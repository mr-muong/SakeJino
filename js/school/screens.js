// Home page with the two doors, the talent menu (door 2) and door 1 "Học mà chơi":
// grade picker -> school (terms, subjects) -> subject path (topics, lessons, review chest) -> lesson / review.
import { GRADES, gradeById, subjectOf, topicsOf, topicById, lessonById, reviewPart, partOf, reviewLessons } from './index.js';
import { state, recordWin } from '../store.js';
import { levelById } from '../levels.js';
import { t, tr, addText } from '../i18n.js';
import { materialize } from '../gen.js';
import { renderGame } from '../games/index.js';
import * as art from '../art.js';
import { sfx, speak } from '../sound.js';
import { renderTeach, hasTeach, teachSeen } from './teach.js';
import { COVERS, tray, it } from './pics.js';
import { allMedals } from './exam.js';

addText({
  doorsAsk: ['Hôm nay {name} muốn mở cửa nào?', 'Which door will {name} open today?'],
  doorsAskNoName: ['Hôm nay bé muốn mở cửa nào?', 'Which door will you open today?'],
  doorLearn: ['Học mà chơi', 'Learn & play'],
  doorLearnSub: ['{subjects} theo sách {grade}: học bài, ôn tập, thi.', '{subjects} from the {grade} books: lessons, reviews, tests.'],
  doorLearnPart: ['{subjects} theo sách {grade}: những bài đầu đã mở, các bài sau đang được soạn.', '{subjects} from the {grade} books: the first lessons are open, more are on the way.'],
  doorLearnSoon: ['{Grade} đang được soạn, sắp mở. Ba mẹ chọn lớp trong hồ sơ của bé.', '{Grade} is being prepared and opens soon. Parents set the grade in the kid\'s profile.'],
  andWord: ['và', 'and'],
  uniPart: ['Phần dành cho sinh viên', 'The university part'],
  doorTalent: ['Năng khiếu', 'Talents'],
  doorTalentSub: ['{open}. Sắp có: {soon}.', '{open}. Coming soon: {soon}.'],
  homeBtn: ['Trang chủ', 'Home'],
  talentTitle: ['Năng khiếu', 'Talents'],
  talentAsk: ['Chọn một năng khiếu để luyện nhé!', 'Pick a talent to practise!'],
  tCoding: ['Lập trình', 'Coding'],
  tCodingSub: ['Đảo Khám Phá: ra lệnh cho robot, vòng lặp, điều kiện, rùa vẽ…', 'Discovery Island: robot commands, loops, conditions, turtle drawing…'],
  tMusic: ['Âm nhạc', 'Music'], tMusicSub: ['Nhịp, nốt nhạc, ghép giai điệu', 'Rhythm, notes, make a tune'],
  tArt: ['Vẽ và thiết kế', 'Drawing and design'], tArtSub: ['Màu sắc, hình khối, tự thiết kế', 'Colours, shapes, design your own'],
  tChess: ['Cờ và tư duy', 'Chess and thinking'], tChessSub: ['Cờ vua nhí, câu đố logic', 'Mini chess, logic puzzles'],
  tScience: ['Khoa học nhí', 'Little scientist'], tScienceSub: ['Thí nghiệm vui, tìm hiểu tự nhiên', 'Fun experiments, how nature works'],
  gradesTitle: ['Chọn lớp', 'Choose a grade'],
  myGrade: ['Lớp của bé', 'My grade'],
  schoolOf: ['Trường Đảo · {grade}', 'Island School · {grade}'],
  term1: ['Học kì 1', 'Term 1'], term2: ['Học kì 2', 'Term 2'],
  lessonsDone: ['{n}/{m} bài', '{n}/{m} lessons'],
  topicN: ['Chủ đề {n}', 'Topic {n}'],
  lessonN: ['Bài {n}', 'Lesson {n}'],
  review: ['Ôn tập', 'Review'],
  reviewDone: ['Đã ôn xong', 'Reviewed'],
  examTitle: ['Lâu đài thi', 'Test castle'],
  topicSoon: ['Sắp có bài', 'Lessons coming soon'],
  nextLesson: ['Bài tiếp', 'Next lesson'],
  toReview: ['Ôn tập chủ đề', 'Review the topic'],
  toSubject: ['Về môn học', 'Back to the subject'],
  partOf: ['Phần {i}/{n}', 'Part {i}/{n}'],
  partDone: ['Xong phần {i}! Sang phần tiếp nào.', 'Part {i} done! On to the next one.'],
  reviewWin: ['Ôn tập xong chủ đề!', 'Topic review done!'],
  chestOpen: ['Rương báu đã mở 🎁', 'The treasure chest is open 🎁'],
  countBoard: ['Bảng đếm táo', 'Apple counting board'],
  countShow: ['Xem kết quả', 'Show the answer'],
  gradeSoon: ['Lớp này sắp mở. Ba mẹ chọn lớp của bé trong hồ sơ của bé (Góc Ba Mẹ → Sửa hồ sơ).', 'This grade opens soon. Parents set the grade in the kid\'s profile (Parents\' Corner → Edit profile).'],
  notMyGrade: ['không phải lớp của bé', 'not your grade'],
  notMyGradeLong: ['Bé chỉ vào được lớp của mình. Ba mẹ đổi lớp trong hồ sơ của bé.', 'You can only open your own grade. Parents change it in your profile.'],
});

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const stars = id => state.stars[id] || 0;
const lessonsOf = tps => tps.flatMap(tp => tp.lessons);
const doneCount = ls => ls.filter(l => stars(l.id)).length;
const starSum = ids => ids.reduce((a, id) => a + stars(id), 0);
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const myGrade = () => gradeById(+state.grade || 2);
const gradeHome = () => (myGrade()?.soon ? '#/hoc' : `#/hoc/${myGrade().id}`);
// Door 1 opens only the kid's own grade (set in the kid's profile by the parents). A per-kid list of allowed
// grades / subjects can replace this one check later.
const mayOpen = gid => +gid === myGrade().id;
// School year: term 1 runs from August to January
const autoTerm = () => { const m = new Date().getMonth() + 1; return m >= 8 || m === 1 ? 1 : 2; };
let term = 0;
export const curTerm = () => term || autoTerm();
// Medals won in the grade's tests (the gold board)
const medalBoard = gid => allMedals(gid).join('');
const termTabs = () => `<div class="term-tabs" role="tablist">${[1, 2].map(n => `<button class="chip ${curTerm() === n ? 'on' : ''}" data-term="${n}" role="tab" aria-selected="${curTerm() === n}">${t('term' + n)}</button>`).join('')}</div>`;
const bindTerms = H => $$('[data-term]').forEach(b => b.onclick = () => { term = +b.dataset.term; sfx.tap(); H.route(); });
export const schoolStars = () => GRADES.flatMap(g => g.subjects.flatMap(s => s.topics.flatMap(tp => [...tp.lessons.map(l => l.id), ...(tp.review ? [tp.review.id] : [])])));
const bar = (a, b) => `<div class="bar"><i style="width:${pct(a, b)}%"></i></div>`;

// ───────── Home: two doors ─────────
// Door texts come from what is really there: the kid's grade and its subjects, the talents that are open
const listOf = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${t('andWord')} ${names[names.length - 1]}`);
function learnSub(g) {
  if (g.soon || !g.subjects.length) return t('doorLearnSoon', { Grade: g.id === 13 ? t('uniPart') : tr(g.name) });
  const ready = g.subjects.filter(s => s.topics.some(tp => !tp.soon)), more = g.subjects.some(s => s.topics.some(tp => tp.soon));
  if (!ready.length) return t('doorLearnSoon', { Grade: tr(g.name) });
  return t(more ? 'doorLearnPart' : 'doorLearnSub', { subjects: listOf(ready.map(s => tr(s.name))), grade: tr(g.name).toLowerCase() });
}
const talentSub = () => t('doorTalentSub', {
  open: listOf(TALENTS.filter(x => x.href).map(x => t(x.name))),
  soon: TALENTS.filter(x => !x.href).map(x => t(x.name).toLowerCase()).join(', '), // names may hold 'và' themselves
});
export function renderHome(H) {
  const g = myGrade();
  const ids = schoolStars();
  const learnSt = starSum(ids);
  const codeSt = Object.entries(state.stars).filter(([id]) => !id.startsWith('h') && levelById(id)).reduce((a, [, v]) => a + v, 0);
  H.app.innerHTML = `${H.topbar({ title: state.name ? t('helloName', { name: esc(state.name) }) : '', extra: H.homeExtras() })}
  <main class="doors-page">
    <h2 class="doors-ask">${state.name ? t('doorsAsk', { name: esc(state.name) }) : t('doorsAskNoName')}</h2>
    <div class="doors">
      <a class="door door-learn" href="${gradeHome()}">
        <span class="door-arch"><span class="door-ico">📚</span></span>
        <b class="door-name">${t('doorLearn')}</b>
        <small>${learnSub(g)}</small>
        <span class="pill">★ ${learnSt}</span>
      </a>
      <div class="door-hero" aria-hidden="true">${art.hero('idle')}</div>
      <a class="door door-talent" href="#/nang-khieu">
        <span class="door-arch"><span class="door-ico">🚀</span></span>
        <b class="door-name">${t('doorTalent')}</b>
        <small>${talentSub()}</small>
        <span class="pill">★ ${codeSt}</span>
      </a>
    </div>
  </main>`;
  H.bindHomeExtras();
}

// ───────── Door 2: talents ─────────
const TALENTS = [
  { id: 'code', icon: '💻', name: 'tCoding', sub: 'tCodingSub', href: '#/lap-trinh' },
  { id: 'music', icon: '🎵', name: 'tMusic', sub: 'tMusicSub' },
  { id: 'art', icon: '🎨', name: 'tArt', sub: 'tArtSub' },
  { id: 'chess', icon: '♟️', name: 'tChess', sub: 'tChessSub' },
  { id: 'science', icon: '🔬', name: 'tScience', sub: 'tScienceSub' },
];
export function renderTalent(H) {
  const codeSt = Object.entries(state.stars).filter(([id]) => !id.startsWith('h') && levelById(id)).reduce((a, [, v]) => a + v, 0);
  H.app.innerHTML = `${H.topbar({ back: '#/', title: `🚀 ${t('talentTitle')}` })}
  <main class="menu-page talent-page">
    <p class="menu-ask">${t('talentAsk')}</p>
    <div class="talents">${TALENTS.map(x => {
      const inner = `<span class="tal-ico">${x.icon}</span><b>${t(x.name)}</b><small>${t(x.sub)}</small>
        <span class="pill">${x.href ? `★ ${codeSt}` : `🔒 ${t('comingSoon')}`}</span>`;
      return x.href ? `<a class="talent open tal-${x.id}" href="${x.href}">${inner}</a>` : `<button class="talent soon tal-${x.id}">${inner}</button>`;
    }).join('')}</div>
  </main>`;
  $$('.talent.soon').forEach(b => b.onclick = () => { sfx.oops(); H.toast(t('comingSoon')); });
}

// ───────── Door 1: grade picker ─────────
export function renderGrades(H) {
  if (!myGrade().soon) { location.replace(gradeHome()); return; } // straight into the kid's own grade
  H.app.innerHTML = `${H.topbar({ back: '#/', title: `📚 ${t('gradesTitle')}` })}
  <main class="menu-page grades-page">
    <div class="grades">${(GRADES.some(g => g.id === myGrade().id) ? GRADES : [...GRADES, myGrade()]).map(g => {
      const mine = g.id === myGrade().id;
      const inner = `<span class="grade-num">${g.id === 13 ? "🎓" : g.id}</span><b>${tr(g.name)}</b>
        <small>${mine ? `⭐ ${t('myGrade')}${g.soon ? ` · ${t('comingSoon').toLowerCase()}` : ''}` : g.soon ? `🔒 ${t('comingSoon')}` : `🔒 ${t('notMyGrade')}`}</small>`;
      return `<button class="grade-card soon ${mine ? 'mine' : ''}" data-g="${g.id}">${inner}</button>`;
    }).join('')}</div>
    ${myGrade().soon ? `<p class="muted center">${t('gradeSoon')}</p>` : ''}
  </main>`;
  $$('.grade-card.soon').forEach(b => b.onclick = () => { sfx.oops(); H.toast(t(gradeById(+b.dataset.g)?.soon ? 'gradeSoon' : 'notMyGradeLong')); });
}

// ───────── Door 1: the school of one grade ─────────
export function renderSchool(H, gid) {
  const g = gradeById(gid);
  if (!g || g.soon || !mayOpen(gid)) { location.replace(gradeHome()); return; }
  const tm = curTerm();
  H.app.innerHTML = `${H.topbar({ back: '#/', title: `🏫 ${tr(g.name)}` })}
  <main class="menu-page school-page">
    <section class="school-head card">
      <div class="school-bld" aria-hidden="true">🏫</div>
      <div><h2>${t('schoolOf', { grade: tr(g.name) })}</h2>${termTabs()}</div>
      <div class="school-bip" aria-hidden="true">${art.hero('idle')}</div>
    </section>
    <div class="subjects">${g.subjects.map(s => {
      const tps = topicsOf(g.id, s.id, tm), ls = lessonsOf(tps);
      const ready = tps.filter(tp => !tp.soon);
      return `<a class="subject-card" href="#/hoc/${g.id}/${s.id}" style="--sc:${s.color}">
        <span class="sub-ico">${s.icon}</span><b>${tr(s.name)}</b>
        <small>${ready.length ? `${ready.length} ${tr(['chủ đề', 'topics'])} · ${t('lessonsDone', { n: doneCount(ls), m: ls.length })}` : t('topicSoon')}</small>
        ${bar(doneCount(ls), ls.length)}
      </a>`;
    }).join('')}</div>
    <a class="exam-card card" href="#/thi/k${tm}">
      <span class="castle" aria-hidden="true">🏰</span>
      <div><h3>${t('examTitle')}</h3><p class="muted small">${t(g.id === 2 ? 'examSub' : 'examSubAny')}</p></div>
      <span class="medals" aria-hidden="true">${medalBoard(g.id) || '🥉🥈🥇'}</span>
    </a>
  </main>`;
  bindTerms(H);
}

// ───────── Door 1: one subject, as a path of topic stations ─────────
export function renderSubject(H, gid, sid) {
  const g = gradeById(gid), s = subjectOf(gid, sid);
  if (!g || g.soon || !s || !mayOpen(gid)) { location.replace(gradeHome()); return; }
  const tps = topicsOf(gid, sid, curTerm());
  H.app.innerHTML = `${H.topbar({ back: `#/hoc/${gid}`, title: `${s.icon} ${tr(s.name)}<span class="t-name"> · ${tr(g.name)}</span>` })}
  <main class="menu-page subject-page" style="--sc:${s.color}">
    ${termTabs()}
    <ol class="topic-path">${tps.map(tp => {
      if (tp.soon) return `<li class="station soon"><span class="st-ico">${tp.icon}</span>
        <div class="st-body"><small class="st-n">${t('topicN', { n: tp.n })}</small><b>${tr(tp.name)}</b><small class="muted">🔒 ${t('topicSoon')}</small></div></li>`;
      const done = doneCount(tp.lessons), all = tp.lessons.length, rv = stars(tp.review.id);
      return `<li class="station ${done === all ? 'done' : ''}" id="st-${tp.id}">
        <span class="st-ico">${tp.icon}</span>
        <div class="st-body">
          <small class="st-n">${t('topicN', { n: tp.n })}</small>
          ${COVERS[tp.id] ? `<div class="st-cover" aria-hidden="true">${COVERS[tp.id]}</div>` : ''}
          <b>${tr(tp.name)}</b>
          <div class="lessons">${tp.lessons.map(l => `<a class="lesson ${stars(l.id) ? 'done' : ''}" href="#/bai/${l.id}" title="${esc(tr(l.title))}">
            ${hasTeach(l.id) ? '<span class="ls-teach" title="🎬">🎬</span>' : ''}<span class="ls-n">${l.on ? tr(['Ôn', 'Rev']) : l.num}</span><span class="ls-t">${tr(l.title)}</span><span class="ls-s">${stars(l.id) ? '★'.repeat(stars(l.id)) : '☆'}</span></a>`).join('')}
            <a class="lesson chest ${rv ? 'done' : ''}" href="#/on-tap/${tp.id}"><span class="ls-n">${rv ? '🎁' : '🧰'}</span><span class="ls-t">${rv ? t('reviewDone') : t('review')}</span><span class="ls-s">${rv ? '★'.repeat(rv) : '☆'}</span></a>
          </div>
        </div>
      </li>`;
    }).join('')}</ol>
  </main>`;
  bindTerms(H);
}

// ───────── Lesson and review screens ─────────
const subjectHref = l => `#/hoc/${l.grade}/${l.subject}`;
const tagOf = (tp, l) => `${tr(subjectOf(tp.grade, tp.subject).name)} · ${l.on ? tr(['Ôn tập', 'Review']) : t('lessonN', { n: l.num })}`;
// A lesson with several parts (like the parts of a textbook lesson) is played part by part; stars = average
let lessonRun = null;

function play(H, def, onWin) {
  const lv = materialize(def, H.seedFor(def.id), { unit: def.unit ?? state.enUnit });
  const helpers = { ...H.gameHelpers(), win: (d, st, n, html, sayText) => onWin(st, html, sayText) };
  H.setCleanup(renderGame(def, lv, helpers));
}

// Extra buttons on a lesson's top bar: watch the teaching again, the counting board
function lessonTools(H, l) {
  const box = $('.top-right'); if (!box) return;
  if (l.aid === 'count') box.insertAdjacentHTML('afterbegin', `<button class="btn icon" data-aid="count" aria-label="${t('countBoard')}" title="${t('countBoard')}">🍎</button>`);
  if (hasTeach(l.id)) box.insertAdjacentHTML('afterbegin', `<a class="btn icon" href="#/giang/${l.id}" aria-label="${t('teachWatch')}" title="${t('teachWatch')}">🎬</a>`);
  const b = $('[data-aid="count"]'); if (b) b.onclick = () => countBoard(H);
}

// Watch a lesson's teaching again (#/giang/<id>), then play
export function renderTeachPage(H, id) {
  const l = lessonById(id);
  if (!l || !hasTeach(id) || !mayOpen(l.grade)) { location.replace(gradeHome()); return; }
  renderTeach(H, l, subjectHref(l), () => { location.hash = `#/bai/${id}`; });
}

export function renderLesson(H, id) {
  const l = lessonById(id);
  if (!l || !mayOpen(l.grade)) { location.replace(gradeHome()); return; }
  // The first time: Bíp teaches the lesson, then the game starts
  if (hasTeach(id) && !teachSeen(id)) { renderTeach(H, l, subjectHref(l), () => H.route()); return; }
  const tp = topicById(l.topic);
  const n = l.parts.length;
  if (!lessonRun || lessonRun.id !== id) lessonRun = { id, i: 0, stars: [] };
  const k = Math.min(lessonRun.i, n - 1), part = partOf(l, k);
  const def = { ...part, back: subjectHref(l), tag: n > 1 ? `${tagOf(tp, l)} · ${t('partOf', { i: k + 1, n })}` : tagOf(tp, l) };
  play(H, def, (st0, html, sayText) => {
    H.resetSeed(part.id);
    lessonRun.stars.push(st0);
    if (k < n - 1) { lessonRun.i++; sfx.collect(); H.toast(t('partDone', { i: k + 1 })); setTimeout(() => H.route(), 900); return; }
    const st = Math.max(1, Math.round(lessonRun.stars.reduce((a, b) => a + b, 0) / lessonRun.stars.length));
    lessonRun = null;
    recordWin(l.id, st, 0);
    sfx.win(); speak(`${t('winTitle')} ${sayText || ''}`);
    const next = tp.lessons[tp.lessons.indexOf(l) + 1];
    setTimeout(() => {
      H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('winTitle')}</h2>
        <div class="big-stars">${H.starRow(st)}</div>${html || ''}
        <div class="row"><button class="btn" data-m="new">🔄 ${t('newPuzzle')}</button>
          <a class="btn" href="${subjectHref(l)}">${t('toSubject')}</a>
          <a class="btn primary" href="${next ? `#/bai/${next.id}` : `#/on-tap/${tp.id}`}">${next ? t('nextLesson') : `🧰 ${t('toReview')}`} →</a></div></div>`, { cls: 'win-modal' });
      $('[data-m="new"]').onclick = () => { H.closeModal(); H.route(); };
    }, 500);
  });
  lessonTools(H, l);
}

// Counting board: two numbers up to 20 shown as apples in two trays of ten (make ten, take away).
function countBoard(H) {
  let a = 8, b = 5, op = '+', shown = false;
  const w = H.modal(`<h2>🍎 ${t('countBoard')}</h2>
    <div class="cb-ctl">
      <span class="cb-num"><button class="btn icon" data-c="a-">−</button><b data-v="a"></b><button class="btn icon" data-c="a+">+</button></span>
      <button class="btn cb-op" data-c="op"></button>
      <span class="cb-num"><button class="btn icon" data-c="b-">−</button><b data-v="b"></b><button class="btn icon" data-c="b+">+</button></span>
    </div>
    <div class="cb-show"></div>
    <p class="cb-eq"></p>
    <div class="row"><button class="btn" data-c="show">👀 ${t('countShow')}</button><button class="btn primary" data-c="close">${t('close')}</button></div>`, { cls: 'cb-modal' });
  const fix = () => { a = Math.max(0, Math.min(20, a)); b = Math.max(0, Math.min(op === '+' ? 20 - a : a, b)); };
  const draw = () => {
    fix();
    $('[data-v="a"]', w).textContent = a; $('[data-v="b"]', w).textContent = b; $('[data-c="op"]', w).textContent = op === '+' ? '+' : '−';
    let cells;
    if (op === '+') cells = [...Array.from({ length: a }, (_, k) => it('🍎', 'pop', k * 0.04)), ...Array.from({ length: b }, (_, k) => it('🍏', 'arrive', 0.3 + k * 0.12))];
    else cells = Array.from({ length: a }, (_, k) => (k >= a - b ? it('🍎', 'eat', 0.4 + (a - 1 - k) * 0.15) : it('🍎', 'pop', k * 0.04)));
    $('.cb-show', w).innerHTML = tray(cells.slice(0, 10), { label: '10' }) + tray(cells.slice(10, 20));
    $('.cb-eq', w).innerHTML = `${a} ${op === '+' ? '+' : '−'} ${b} = <b>${shown ? (op === '+' ? a + b : a - b) : '?'}</b>`;
  };
  w.addEventListener('click', e => {
    const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
    if (c === 'close') return H.closeModal();
    if (c === 'show') { shown = true; sfx.collect(); speak(String(op === '+' ? a + b : a - b)); }
    else { shown = false; sfx.tap(); }
    if (c === 'a-') a--; if (c === 'a+') a++; if (c === 'b-') b--; if (c === 'b+') b++;
    if (c === 'op') op = op === '+' ? '-' : '+';
    draw();
  });
  draw();
}

// Review: every lesson of the topic, one after another; the stars are the average.
let run = null;
export function renderReview(H, tid) {
  const tp = topicById(tid);
  if (!tp?.review || !mayOpen(tp.grade)) { location.replace(gradeHome()); return; }
  if (!run || run.tid !== tid) run = { tid, i: 0, stars: [] };
  const parts = reviewLessons(tp).map(reviewPart);
  const i = run.i, part = parts[i];
  const def = { ...part, title: tp.review.title, back: subjectHref(tp.lessons[0]), tag: `🧰 ${t('partOf', { i: i + 1, n: parts.length })}` };
  play(H, def, (st, html, sayText) => {
    H.resetSeed(part.id);
    run.stars.push(st);
    if (run.i < parts.length - 1) {
      run.i++; sfx.collect(); H.toast(t('partDone', { i: i + 1 }));
      setTimeout(() => H.route(), 900);
      return;
    }
    const total = Math.max(1, Math.round(run.stars.reduce((a, b) => a + b, 0) / run.stars.length));
    run = null;
    recordWin(tp.review.id, total, 0);
    sfx.win(); speak(t('reviewWin'));
    setTimeout(() => {
      H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('reviewWin')}</h2>
        <div class="big-stars">${H.starRow(total)}</div><p class="zone-done">${t('chestOpen')}</p>
        <div class="row"><a class="btn primary" href="${subjectHref(tp.lessons[0])}">${t('toSubject')} →</a></div></div>`, { cls: 'win-modal' });
    }, 500);
  });
}

// ───────── Parents' Corner: school progress ─────────
export function schoolProgressHtml(H) {
  const g = myGrade();
  if (g.soon) return '';
  return g.subjects.map(s => {
    const ls = lessonsOf(s.topics);
    return `<details class="skill"><summary><b>${s.icon} ${tr(s.name)}</b><small>${tr(g.name)}</small>
      ${bar(doneCount(ls), ls.length)}<span class="pill">${t('lessonsDone', { n: doneCount(ls), m: ls.length })}</span></summary>
      <table>${s.topics.filter(tp => !tp.soon).map(tp => `<tr><td>${t('term' + tp.term)}</td><td>${tr(tp.name)}</td>
        <td>${doneCount(tp.lessons)}/${tp.lessons.length}</td><td>${stars(tp.review.id) ? '🎁 ' + H.starRow(stars(tp.review.id)) : ''}</td></tr>`).join('')}</table></details>`;
  }).join('');
}

