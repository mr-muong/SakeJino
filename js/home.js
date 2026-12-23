// Kid's home page by school level (design board page 1), the bottom tab bar and the rewards page.
// Primary school (grades 1-5): big hero with a speech bubble, today's mission, subject tiles.
// Lower / upper secondary and university (grades 6-13): a header band, "continue learning" rows, the talent card.
// Colours come from the kid's look (data-theme); the layout comes from the school level.
import { seasonStripHtml, refreshSeasonStrip, renderSeason, trophiesHtml } from './season.js';
import { state, playToday, totalStars } from './store.js';
import { t, tr, addText } from './i18n.js';
import { gradeById, gradeName, topicsOf } from './school/index.js';
import { levelById, levelsOfZone, ZONES } from './levels.js';
import { allMedals, examsOf, markNewsHtml } from './school/exam.js';
import * as art from './art.js';
import { courseTiles, loadCourses } from './school/course.js';
import { artStars } from './talent/art.js';
import { cubeStars } from './talent/cube-play.js';
import { chestOpenedToday, backfillCards } from './cards.js';
import { bookHtml, chestTap, renderSet } from './collection.js';
import { giftStripHtml, giftRewardsHtml, cheerGifts } from './gifts.js';

addText({
  modeLabel: ['Sáng / tối', 'Light / dark'],
  modeLight: ['Sáng', 'Light'],
  modeDark: ['Tối', 'Dark'],
  modeAuto: ['Theo máy', 'Like the device'],
  tabLearn: ['Học', 'Learn'],
  tabTalent: ['Năng khiếu', 'Talents'],
  tabRewards: ['Phần thưởng', 'Rewards'],
  tabParents: ['Ba Mẹ', 'Parents'],
  tabsLabel: ['Điều hướng chính', 'Main navigation'],
  hmSwitch: ['Đổi bé', 'Switch'],
  hmSay: ['Chào {name}! Hôm nay mình học gì nào?', 'Hi {name}! What shall we learn today?'],
  hmSayDone: ['Giỏi quá {name}! Rương báu hôm nay đã mở rồi!', 'Well done {name}! Today\'s chest is open!'],
  hmMission: ['Nhiệm vụ hôm nay', 'Today\'s mission'],
  hmMissionSub: ['Xong {n} bài là mở được rương báu!', 'Finish {n} lessons to open the treasure chest!'],
  hmMissionDone: ['Rương báu đã mở! Thẻ mới đã vào Sổ sưu tập.', 'The chest is open! The new card is in your book.'],
  hmMissionReady: ['Chạm vào rương báu để nhận thẻ mới!', 'Tap the chest to get a new card!'],
  hmSayReady: ['Giỏi quá {name}! Chạm vào rương báu để mở nhé!', 'Well done {name}! Tap the chest to open it!'],
  hmChestOpen: ['Mở rương báu', 'Open the treasure chest'],
  hmMissionAria: ['Đã xong {n} trên {m} bài hôm nay', '{n} of {m} lessons done today'],
  hmPick: ['Hôm nay học gì?', 'What to learn today?'],
  hmNext: ['Tiếp: {name}', 'Next: {name}'],
  hmAllDone: ['Xong hết rồi! Ôn lại nhé', 'All done! Time to review'],
  hmSoon: ['Đang soạn bài', 'Lessons coming'],
  hmCastle: ['Lâu đài thi', 'Test castle'],
  hmGradeSoon: ['{grade} đang được soạn. Trong lúc chờ, mình qua tab 🚀 Năng khiếu chơi lập trình nhé!', '{grade} is being prepared. Meanwhile, try coding in the 🚀 Talents tab!'],
  hmMedals: ['{n} huy chương', '{n} medals'],
  hmContinue: ['Tiếp tục học', 'Continue learning'],
  hmToday: ['Hôm nay', 'Today'],
  hmGoal: ['Mục tiêu hôm nay: {n}/{m} bài', 'Today\'s goal: {n}/{m} lessons'],
  hmPlay: ['Chơi tiếp', 'Continue'],
  rwTitle: ['Phần thưởng', 'Rewards'],
  rwStars: ['Tổng số sao', 'All stars'],
  rwLearn: ['Học mà chơi', 'Learn & play'],
  rwTalent: ['Năng khiếu', 'Talents'],
  rwHome: ['Nhà của {name}', '{name}\'s home'],
  rwHomeNext: ['Còn {n} sao nữa là nhà lớn thêm', '{n} more stars to grow the home'],
  rwHomeDone: ['Nhà đã xây xong!', 'The home is finished!'],
  rwMedals: ['Huy chương thi', 'Test medals'],
  rwNoMedal: ['Chưa có huy chương. Vào Lâu đài thi để giành huy chương nhé!', 'No medals yet. Visit the test castle to win some!'],
  rwBoard: ['Bảng đua', 'Leaderboard'],
  rwZones: ['Vùng đã vượt qua', 'Zones passed'],
  rwZonesNone: ['Chưa vượt qua vùng nào. Cố lên!', 'No zone passed yet. Keep going!'],
  rwHeroes: ['Bạn đồng hành', 'Buddies'],
  rwHeroesSub: ['Chạm vào một bạn để chọn bạn đồng hành', 'Tap a buddy to pick who plays with you'],
});

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stars = id => state.stars[id] || 0;
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
export const MISSION = 3; // lessons or levels won today to open the chest

// School level of a grade: primary 1-5, lower secondary 6-9, upper secondary 10-12, university 13
export const levelOf = g => (g >= 13 ? 'uni' : g >= 10 ? 'thpt' : g >= 6 ? 'thcs' : 'primary');
const myGrade = () => gradeById(+(state.grade ?? 2));
const winsToday = () => Math.max(0, playToday().wins || 0);
// stars of door 1 lessons and of coding levels
const learnStars = ids => ids.reduce((a, id) => a + stars(id), 0);
const codeStars = () => Object.entries(state.stars).filter(([id]) => !id.startsWith('h') && levelById(id)).reduce((a, [, v]) => a + v, 0);

// ───────── icons (inline, ink colour) ─────────
const SVG = {
  learn: '<path d="M4 5h7v14H4zM13 5h7v14h-7z" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round"/>',
  talent: '<path d="M12 3c4 3 5 8 3 13H9C7 11 8 6 12 3zM9 16l-3 4M15 16l3 4" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="2" fill="currentColor"/>',
  rewards: '<path d="M7 4h10v5a5 5 0 01-10 0zM12 14v4M8 20h8M7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  parents: '<rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="2.3" fill="none"/><path d="M8 11V8a4 4 0 018 0v3" stroke="currentColor" stroke-width="2.3" fill="none"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="M5 12l5 5 9-10" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M8 5l9 7-9 7z" fill="currentColor"/>',
  star: '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill="#FFC21A" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
};
export const ico = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${SVG[name]}</svg>`;
const chest = open => `<svg class="hm-chest ${open ? 'open' : ''}" width="78" height="70" viewBox="0 0 78 70" aria-hidden="true">
  <rect x="6" y="28" width="66" height="38" rx="6" fill="#E8913A" stroke="currentColor" stroke-width="3.5"/>
  ${open ? '<path d="M6 28 q4 -22 33 -26 q29 4 33 26z" fill="#F2A950" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" transform="rotate(-14 6 28)"/><circle cx="39" cy="30" r="9" fill="#FFC21A" stroke="currentColor" stroke-width="2.5"/>'
    : '<path d="M6 30 q0 -24 33 -24 q33 0 33 24z" fill="#F2A950" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><rect x="31" y="24" width="16" height="18" rx="4" fill="#FFC21A" stroke="currentColor" stroke-width="3"/>'}
  <line x1="6" y1="46" x2="72" y2="46" stroke="currentColor" stroke-width="3"/></svg>`;

// ───────── bottom tab bar ─────────
// Which tab a page belongs to; pages not listed (lessons, levels, tests being taken) have no tab bar
export function tabOf(page, arg) {
  if (page === '' || page === 'hoc' || page === 'lop-co' || (page === 'thi' && (!arg || /^k[12]$/.test(arg)))) return 'learn';
  if (['nang-khieu', 'lap-trinh', 'dao', 'vung'].includes(page) || (['ve', 'khoi'].includes(page) && !arg)) return 'talent';
  if (page === 'thuong' || (page === 'thi' && arg === 'bang')) return 'rewards';
  return '';
}
export function tabbar(active) {
  const tabs = [['learn', '#/'], ['talent', '#/nang-khieu'], ['rewards', '#/thuong'], ['parents', '#/ba-me']];
  const name = { learn: 'tabLearn', talent: 'tabTalent', rewards: 'tabRewards', parents: 'tabParents' };
  return `<nav class="tabbar" aria-label="${t('tabsLabel')}">${tabs.map(([id, href]) =>
    `<a class="tab ${id === active ? 'on' : ''}" href="${href}" ${id === active ? 'aria-current="page"' : ''}><span class="tab-ico">${ico(id, 22)}</span>${t(name[id])}</a>`).join('')}</nav>`;
}

// ───────── what comes next ─────────
// The first lesson without stars in a subject (this term's topics first), or null when all are done
function nextLesson(g, s, term) {
  const tps = [...topicsOf(g.id, s.id, term), ...topicsOf(g.id, s.id).filter(tp => tp.term !== term)].filter(tp => !tp.soon);
  for (const tp of tps) { const l = tp.lessons.find(x => !stars(x.id)); if (l) return l; }
  return null;
}
const lessonsOfSubject = s => s.topics.filter(tp => !tp.soon).flatMap(tp => tp.lessons);
const SUBJ_MARK = { toan: '1+2', tv: 'Aă', ta: 'Hi!' };

// ───────── home ─────────
export function renderKidHome(H) {
  const backfilled = backfillCards();   // once: cards for what was done before the collection book
  const g = myGrade(), level = levelOf(g.id), term = H.curTerm();
  const name = esc(state.name || '');
  const wins = winsToday(), done = wins >= MISSION;
  // the chest: closed, ready to open (3 new wins today), or opened (today's card got)
  const opened = done && chestOpenedToday(), ready = done && !opened;
  const chestBtn = ready ? `<button class="hm-chest-btn ready" data-act="chest" aria-label="${t('hmChestOpen')}">${chest(false)}</button>` : chest(opened);
  const missionSub = opened ? t('hmMissionDone') : ready ? t('hmMissionReady') : t('hmMissionSub', { n: MISSION });
  const say = t(opened ? 'hmSayDone' : ready ? 'hmSayReady' : 'hmSay', { name });
  const subjects = g.soon ? [] : g.subjects;
  const hasTests = !g.soon && g.subjects.some(s => [1, 2].some(tm => examsOf(g.id, s.id, tm).length));
  const medals = allMedals(g.id).length;
  const dots = Array.from({ length: MISSION }, (_, i) => `<span class="hm-dot ${i < wins ? 'on' : ''}">${i < wins ? ico('check', 16) : i + 1}</span>`).join('');
  const subjTile = s => {
    const nx = nextLesson(g, s, term), all = lessonsOfSubject(s);
    const sub = !all.length ? t('hmSoon') : nx ? t('hmNext', { name: tr(nx.title) }) : t('hmAllDone');
    const d = all.filter(l => stars(l.id)).length;
    return `<a class="hm-tile" href="#/hoc/${g.id}/${s.id}" style="--sc:${s.color}">
      <span class="hm-mark">${SUBJ_MARK[s.id] || s.icon}</span><b>${tr(s.name)}</b><small>${esc(sub)}</small>
      <span class="hm-bar" aria-hidden="true"><i style="width:${pct(d, all.length)}%"></i></span></a>`;
  };
  // the test castle: the first tile (row) of the learning door, like a subject; coding lives in the Talents tab only
  const nTests = hasTests ? g.subjects.reduce((a, s) => a + examsOf(g.id, s.id, 1).length + examsOf(g.id, s.id, 2).length, 0) : 0;
  const castleTile = hasTests ? `<a class="hm-tile castle" href="#/thi" style="--sc:#e0a100">
      <span class="hm-mark">🏰</span><b>${t('hmCastle')}</b><small>${t('hmMedals', { n: medals })}</small>
      <span class="hm-bar" aria-hidden="true"><i style="width:${pct(medals, nTests)}%"></i></span></a>` : '';
  const castleRow = hasTests ? `<a class="hm-row castle" href="#/thi" style="--sc:#e0a100"><span class="hm-mark">🏰</span>
      <span class="hm-row-main"><b>${t('hmCastle')}</b><span class="hm-bar" aria-hidden="true"><i style="width:${pct(medals, nTests)}%"></i></span></span>
      <span class="hm-pct">🏅 ${medals}</span></a>` : '';
  const soon = g.soon ? `<p class="hm-soon">${t('hmGradeSoon', { grade: tr(gradeName(g.id)) })}</p>` : '';
  let body;
  if (level === 'primary') {
    body = `<section class="hm-hello">
        <button class="hm-hero" data-act="hero" aria-label="${t('changeHero')}">${art.hero(done ? 'happy' : 'idle')}</button>
        <p class="hm-bubble">${say}</p>
      </section>
      <section class="hm-mission ${done ? 'done' : ''}" aria-label="${t('hmMissionAria', { n: Math.min(wins, MISSION), m: MISSION })}">
        <div><b>${t('hmMission')}</b><small>${missionSub}</small><div class="hm-dots">${dots}</div></div>
        ${chestBtn}
      </section>${markNewsHtml()}${giftStripHtml()}${seasonStripHtml()}
      <h2 class="hm-h">${t('hmPick')}</h2>${soon}
      <div class="hm-tiles">${castleTile}${subjects.map(subjTile).join('')}${courseTiles('primary')}</div>`;
  } else {
    const rows = subjects.map(s => {
      const all = lessonsOfSubject(s), d = all.filter(l => stars(l.id)).length, nx = nextLesson(g, s, term);
      return `<a class="hm-row" href="#/hoc/${g.id}/${s.id}" style="--sc:${s.color}"><span class="hm-mark">${SUBJ_MARK[s.id] || s.icon}</span>
        <span class="hm-row-main"><b>${tr(s.name)}${nx ? ` · <span class="hm-row-next">${esc(tr(nx.title))}</span>` : ''}</b>
          <span class="hm-bar" aria-hidden="true"><i style="width:${pct(d, all.length)}%"></i></span></span>
        <span class="hm-pct">${all.length ? `${pct(d, all.length)}%` : t('comingSoon')}</span></a>`;
    }).join('');
    body = `<section class="hm-band">
        <p class="hm-band-hi">${say}</p>
        <div class="hm-goal"><div class="hm-goal-top"><b>${t('hmGoal', { n: Math.min(wins, MISSION), m: MISSION })}</b><span>${chestBtn}</span></div>
          <span class="hm-bar big" aria-hidden="true"><i style="width:${pct(Math.min(wins, MISSION), MISSION)}%"></i></span>
          <small>${missionSub}</small></div>
      </section>${markNewsHtml()}${giftStripHtml()}${seasonStripHtml()}
      <div class="hm-head"><h2 class="hm-h">${t('hmContinue')}</h2></div>${soon}
      <div class="hm-rows">${castleRow}${rows}${courseTiles(level)}</div>`;
  }
  H.app.innerHTML = `${H.topbar()}<main class="home-page" data-level="${level}">${body}</main>`;
  const cb = H.app.querySelector('[data-act="chest"]');
  // opened: the page changes in place (a redraw would close the card that just came out)
  if (cb) cb.onclick = () => chestTap(H, () => {
    cb.outerHTML = chest(true);
    const gs = H.app.querySelector('.gf-strip'); if (gs) gs.outerHTML = giftStripHtml();
    H.app.querySelectorAll('.hm-mission small, .hm-goal > small').forEach(el => { el.textContent = t('hmMissionDone'); });
    H.app.querySelectorAll('.hm-bubble, .hm-band-hi').forEach(el => { el.textContent = t('hmSayDone', { name: state.name || '' }); });
  });
  cheerGifts(H);
  refreshSeasonStrip(H.app);
  if (backfilled) setTimeout(() => H.toast(t('cdBackfill', { n: backfilled })), 600);
  // the teacher's courses may have changed on the server: draw again once they are in (still on the home page)
  loadCourses().then(changed => { if (changed && /^#?\/?$/.test(location.hash)) H.route(); });
}

// ───────── rewards ─────────
export function renderRewards(H, sub, arg) {
  if (sub === 'so' && arg) return renderSet(H, arg);
  if (sub === 'mua') return renderSeason(H);
  const g = myGrade();
  const all = totalStars(), code = codeStars() + artStars() + cubeStars(), learn = all - code;   // talents: coding, drawing and the cube
  const stage = art.homeStage(all), nextAt = art.HOME_STEPS[stage + 1];
  const medals = allMedals(g.soon ? 0 : g.id);
  const hasTests = !g.soon && g.subjects.some(s => [1, 2].some(tm => examsOf(g.id, s.id, tm).length));
  const passedZones = ZONES.filter(z => z.ready && levelsOfZone(z.id).length && levelsOfZone(z.id).every(l => H.passed(l.id)));
  const who = art.current();
  H.app.innerHTML = `${H.topbar({ back: '#/', title: `🏆 ${t('rwTitle')}` })}
  <main class="menu-page rewards-page">
    <section class="rw-total card">
      <span class="rw-star">${ico('star', 54)}</span>
      <div><small>${t('rwStars')}</small><b>${all}</b></div>
      <div class="rw-split"><span>📚 ${t('rwLearn')} <b>${Math.max(0, learn)}</b></span><span>🚀 ${t('rwTalent')} <b>${code}</b></span></div>
    </section>
    ${seasonStripHtml()}${trophiesHtml()}
    ${giftRewardsHtml()}
    ${bookHtml()}
    <section class="rw-home card">
      <div class="rw-home-art">${art.home(stage)}</div>
      <div><h2>${t('rwHome', { name: tr(who.name) })}</h2><p><b>${tr(who.homeStages[stage])}</b></p>
        <span class="hm-bar big" aria-hidden="true"><i style="width:${nextAt ? pct(all - art.HOME_STEPS[stage], nextAt - art.HOME_STEPS[stage]) : 100}%"></i></span>
        <p class="muted small">${nextAt ? t('rwHomeNext', { n: nextAt - all }) : t('rwHomeDone')}</p></div>
    </section>
    <section class="rw-medals card">
      <h2>🏅 ${t('rwMedals')}</h2>
      ${medals.length ? `<p class="rw-medal-row">${medals.join(' ')}</p>` : `<p class="muted small">${t('rwNoMedal')}</p>`}
      ${hasTests ? `<div class="row"><a class="btn" href="#/thi">🏰 ${t('hmCastle')}</a><a class="btn primary" href="#/thi/bang">🏆 ${t('rwBoard')}</a></div>` : ''}
    </section>
    <section class="rw-zones card">
      <h2>🗺️ ${t('rwZones')}</h2>
      ${passedZones.length ? `<div class="rw-badges">${passedZones.map(z => `<a class="rw-badge" href="#/vung/${z.id}"><span>${z.id}</span><small>${esc(tr(z.name))}</small></a>`).join('')}</div>`
        : `<p class="muted small">${t('rwZonesNone')}</p>`}
    </section>
    <section class="rw-heroes card">
      <h2>${t('rwHeroes')}</h2>
      <p class="muted small">${t('rwHeroesSub')}</p>
      ${H.heroCards()}
    </section>
  </main>`;
  H.bindHeroes(H.app.querySelector('.rw-heroes'));
  refreshSeasonStrip(H.app);
}
