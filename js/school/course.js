// Teachers' own courses for the kids (THIET-KE-CHUONG-TRINH.md): a tile per course on the kid's home, the course as a
// path of topics (like a textbook subject), and its lessons played part by part. The courses come from the server
// (GET /api/courses) and are kept on the device for offline play. Stars: state.stars['c<course>-<lesson>'].
import { R } from '../adult/paths.js';
import { state, recordWin } from '../store.js';
import { acct, courses as api } from '../account.js';
import { t, tr, addText } from '../i18n.js';
import { materialize } from '../gen.js';
import { renderGame } from '../games/index.js';
import * as art from '../art.js';
import { sfx, speak, mainLang, setSpeechLang, whenQuiet } from '../sound.js';
import { courseLesson, courseLessonId } from './course-kit.js';

addText({
  crsBy: ['Lớp của cô · {cls}', 'Your teacher · {cls}'],
  crsNext: ['Tiếp: {name}', 'Next: {name}'],
  crsDone: ['Xong hết rồi!', 'All done!'],
  crsEmpty: ['Cô chưa soạn bài nào.', 'No lessons yet.'],
  crsTopic: ['Chủ đề {n}', 'Topic {n}'],
  crsTest: ['Kiểm tra', 'Test'],
  crsGone: ['Bài này không còn nữa: cô đã đổi chương trình.', 'This lesson is gone: the teacher changed the course.'],
  crsPreview: ['Chơi thử', 'Try it'],
  crsPreviewDone: ['Học sinh sẽ được {n} sao. (Chơi thử không lưu sao.)', 'The kid would get {n} stars. (A try is not saved.)'],
  crsBack: ['Về môn học', 'Back to the subject'],
  crsAsKid: ['Xem như học sinh', 'View as a student'],
  crsAsKidBar: ['👁 Cô đang xem như học sinh: bài làm thử, không lưu sao.', '👁 You are viewing as a student: plays are tries, no stars are saved.'],
  crsAsKidExit: ['Thoát', 'Exit'],
  crsAsKidHead: ['Các môn của cô', 'Your subjects'],
  crsAsKidNone: ['Cô chưa có môn nào. Tạo môn ở "Nội dung môn học".', 'No subjects yet. Make one in "Subject content".'],
  crsLessonsN: ['{n} bài', '{n} lessons'],
  crsHiddenTag: ['đang ẩn, học sinh không thấy', 'hidden, students do not see it'],
});

const KEY = 'dkp-courses';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const stars = id => state.stars[id] || 0;
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const colorOk = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#5b7cfa');

// kept per account: { user, list }
let saved = { user: '', list: [] };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* keep empty */ }
let list = Array.isArray(saved.list) ? saved.list : [];
let loadedAt = 0;
const me = () => acct.user?.username || '';
// the courses of the kid on this device
export const kidCourses = () => (acct.user && saved.user === me() ? list.filter(c => !c.kids || c.kids.includes(acct.kidId)) : []);
export const courseById = id => kidCourses().find(c => c.id === id);
// Ask the server again (at most every 20 s); true when something changed
export async function loadCourses() {
  if (!acct.user || Date.now() - loadedAt < 20000) return false;
  loadedAt = Date.now();
  try {
    const r = await api.visible();
    const before = JSON.stringify(list);
    list = r.courses || [];
    const changed = JSON.stringify(list) !== before || saved.user !== me();
    saved = { user: me(), list };
    localStorage.setItem(KEY, JSON.stringify(saved));
    return changed;
  } catch { return false; }
}
export const forgetCourses = () => { list = []; saved = { user: '', list }; loadedAt = 0; localStorage.removeItem(KEY); };

const lessonsOf = c => (c.topics || []).flatMap(tp => tp.lessons.filter(l => l.acts?.length).map(l => ({ tp, l, id: courseLessonId(c.id, l.id) })));
const nextOf = c => lessonsOf(c).find(x => !stars(x.id));

// The kid's home: one tile (primary look) or one row (older look) per course
export function courseTiles(level) {
  return kidCourses().map(c => {
    const all = lessonsOf(c), d = all.filter(x => stars(x.id)).length, nx = nextOf(c);
    const sub = !all.length ? t('crsEmpty') : nx ? t('crsNext', { name: nx.l.title }) : t('crsDone');
    if (level === 'primary') return `<a class="hm-tile crs" href="#/lop-co/${c.id}" style="--sc:${colorOk(c.color)}">
      <span class="hm-mark">${esc(c.icon)}</span><b>${esc(c.name)}</b><small>${esc(sub)}</small>
      <span class="hm-bar" aria-hidden="true"><i style="width:${pct(d, all.length)}%"></i></span></a>`;
    return `<a class="hm-row" href="#/lop-co/${c.id}" style="--sc:${colorOk(c.color)}"><span class="hm-mark">${esc(c.icon)}</span>
      <span class="hm-row-main"><b>${esc(c.name)}${nx ? ` · <span class="hm-row-next">${esc(nx.l.title)}</span>` : ''}</b>
        <span class="hm-bar" aria-hidden="true"><i style="width:${pct(d, all.length)}%"></i></span></span>
      <span class="hm-pct">${all.length ? `${pct(d, all.length)}%` : '–'}</span></a>`;
  }).join('');
}

// ───── one course: its topics as stations on a path ─────
export function renderCourse(H, cid) {
  const c = courseById(cid);
  if (!c) { location.replace('#/'); return; }
  H.app.innerHTML = `${H.topbar({ back: '#/', title: `${esc(c.icon)} ${esc(c.name)}<span class="t-name"> · ${esc(t('crsBy', { cls: c.cls || '' }))}</span>` })}
  ${coursePath(c)}`;
}
const asKidBar = () => `<div class="askid-bar"><span>${t('crsAsKidBar')}</span><a class="btn" href="${R.courses}">${t('crsAsKidExit')}</a></div>`;
const AK = `${R.courses}/~hs`;
// The teacher's "view as a student": every subject she keeps, drawn as her students see them (tries only, nothing saved)
export function renderAsKidHome(H, list) {
  const n = c => (c.topics || []).flatMap(tp => tp.lessons.filter(l => l.acts?.length)).length;
  H.app.innerHTML = `${H.topbar({ back: R.courses, title: `👁 ${t('crsAsKid')}` })}${asKidBar()}
  <main class="home-page" data-level="older"><h2 class="hm-h">${t('crsAsKidHead')}</h2>
    <div class="hm-rows">${list.length ? list.map(c => `<a class="hm-row" href="${AK}.${c.id}" style="--sc:${colorOk(c.color)}"><span class="hm-mark">${esc(c.icon)}</span>
      <span class="hm-row-main"><b>${esc(c.name)}</b><small class="muted">${n(c) ? t('crsLessonsN', { n: n(c) }) : t('crsEmpty')}${c.hidden ? ` · 🙈 ${t('crsHiddenTag')}` : ''}</small></span>
      <span class="hm-pct">›</span></a>`).join('') : `<p class="center muted">${t('crsAsKidNone')}</p>`}</div></main>`;
}
export function renderAsKidCourse(H, c) {
  H.app.innerHTML = `${H.topbar({ back: AK, title: `${esc(c.icon)} ${esc(c.name)}<span class="t-name"> · 👁 ${t('crsAsKid')}</span>` })}${asKidBar()}
  ${coursePath(c, { lesson: l => `${R.courses}/${c.id}.${l.id}.hs`, test: () => '' })}`;
}
function coursePath(c, link = { lesson: l => `#/lop-bai/${c.id}/${l.id}`, test: id => `#/thi/${encodeURIComponent(id)}` }) {
  return `<main class="menu-page subject-page" style="--sc:${colorOk(c.color)}">
    ${c.topics?.length ? '' : `<p class="center muted">${t('crsEmpty')}</p>`}
    <ol class="topic-path">${(c.topics || []).map((tp, i) => {
      const ls = tp.lessons.filter(l => l.acts?.length), done = ls.filter(l => stars(courseLessonId(c.id, l.id))).length;
      return `<li class="station ${ls.length && done === ls.length ? 'done' : ''}">
        <span class="st-ico">${esc(tp.icon)}</span>
        <div class="st-body"><small class="st-n">${t('crsTopic', { n: i + 1 })}</small><b>${esc(tp.name)}</b>
          <div class="lessons">${ls.map((l, k) => { const id = courseLessonId(c.id, l.id), st = stars(id);
            // a title that has its own number ("1. Vocabulary") shows that number once, in the circle
            const m = /^(\d+)[.)]\s+(.+)$/.exec(l.title || '');
            return `<a class="lesson ${st ? 'done' : ''}" href="${link.lesson(l)}" title="${esc(l.title)}"><span class="ls-n">${m ? m[1] : k + 1}</span><span class="ls-t">${esc(m ? m[2] : l.title)}</span><span class="ls-s">${st ? '★'.repeat(st) : '☆'}</span></a>`; }).join('')}
            ${(tp.tests || []).map(id => { const r = state.exams?.[id];
              const href = link.test(id);
              return `<a class="lesson chest ${r ? 'done' : ''}" ${href ? `href="${href}"` : 'aria-disabled="true"'}><span class="ls-n">📝</span><span class="ls-t">${t('crsTest')}</span><span class="ls-s">${r ? `${String(r.best).replace('.', ',')}/10` : '☆'}</span></a>`; }).join('')}
          </div></div></li>`;
    }).join('')}</ol>
  </main>`;
}

const langOf = new Map();   // course id + updated -> 'en' | 'vi'
function courseLang(c) {
  const k = `${c.id}:${c.updated || ''}`;
  if (!langOf.has(k)) langOf.set(k, mainLang(JSON.stringify((c.topics || []).map(tp => tp.lessons.map(l => l.acts))).replace(/"[a-z]+":/g, ' ').replace(/[{}[\]",]/g, ' ')));
  return langOf.get(k);
}
// ───── one lesson: its activities one after another; stars = the average ─────
let run = null;
// opts.preview: the teacher tries it in her corner (nothing saved, own back link)
export function playCourseLesson(H, c, lid, { back = `#/lop-co/${c?.id}`, preview = false } = {}) {
  const tp = c?.topics?.find(x => x.lessons.some(l => l.id === lid)), raw = tp?.lessons.find(l => l.id === lid);
  const l = raw && courseLesson(c, tp, raw);
  if (!l || !l.parts.length) { H.toast(t('crsGone')); location.replace(back); return; }
  const key = `${preview ? 'p' : ''}${l.id}`, n = l.parts.length;
  if (!run || run.key !== key) run = { key, i: 0, stars: [] };
  const k = Math.min(run.i, n - 1), partId = n > 1 ? `${l.id}~${k + 1}` : l.id;
  const tag = `${esc(c.icon)} ${preview ? `${t('crsPreview')} · ` : ''}${n > 1 ? t('partOf', { i: k + 1, n }) : esc(tp.name)}`;
  const def = { ...l, id: partId, gen: l.parts[k], unit: l.units[k], back, tag, title: [esc(raw.title), esc(raw.title)] };
  let lv;
  try { lv = materialize(def, H.seedFor(partId), { unit: def.unit ?? state.enUnit }); } catch { H.toast(t('crsGone')); location.replace(back); return; }
  const helpers = { ...H.gameHelpers(), win: (d, st0, m, html) => {
    H.resetSeed(partId);
    run.stars.push(st0);
    // the next part once the praise / the sentence of this one has been read (it used to cut it off)
    if (k < n - 1) { run.i++; sfx.collect(); H.toast(t('partDone', { i: k + 1 })); whenQuiet(() => H.route()); return; }
    const st = Math.max(1, Math.round(run.stars.reduce((a, b) => a + b, 0) / run.stars.length));
    run = null;
    if (!preview) recordWin(l.id, st, 0);
    sfx.win(); speak(t('winTitle'));
    const all = tp.lessons.filter(x => x.acts?.length), next = all[all.findIndex(x => x.id === lid) + 1];
    setTimeout(() => {
      H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('winTitle')}</h2>
        <div class="big-stars">${H.starRow(st)}</div>${preview ? `<p class="muted">${t('crsPreviewDone', { n: st })}</p>` : html || ''}
        <div class="row"><button class="btn" data-m="new">🔄 ${t('newPuzzle')}</button>
          <a class="btn ${next && !preview ? '' : 'primary'}" href="${back}">${t('crsBack')}</a>
          ${next && !preview ? `<a class="btn primary" href="#/lop-bai/${c.id}/${next.id}">${t('nextLesson')} →</a>` : ''}</div></div>`, { cls: 'win-modal' });
      $('[data-m="new"]').onclick = () => { H.closeModal(); H.route(); };
    }, 500);
  } };
  // the course's own language (an English course): its words without Vietnamese marks are read in English
  setSpeechLang(courseLang(c) === 'en' ? 'en' : null);
  const stop = renderGame(def, lv, helpers);
  H.setCleanup(() => { setSpeechLang(null); if (typeof stop === 'function') stop(); });
}
export function renderCourseLesson(H, cid, lid) {
  const c = courseById(cid);
  if (!c) { location.replace('#/'); return; }
  playCourseLesson(H, c, lid);
}
