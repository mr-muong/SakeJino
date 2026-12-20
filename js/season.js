// The competition season on the kid's side (THIET-KE-SUU-TAP.md section 7): a line on the home page and the Rewards page,
// the season page #/thuong/mua (prizes, my place and points, the board of my grade, the winners) and the trophies shelf.
// The server works out the points (server/seasons.mjs); this page only shows them. Cached so it shows at once offline.
import { acct, seasonApi } from './account.js';
import { state } from './store.js';
import { t, tr, addText } from './i18n.js';

addText({
  ssTitle: ['Mùa thi đua', 'Competition season'],
  ssRank: ['Hạng {n}', 'Place {n}'], ssPts: ['{n} điểm', '{n} points'],
  ssLeft: ['còn {n} ngày', '{n} days left'], ssLastDay: ['hôm nay là ngày cuối', 'last day today'],
  ssStart: ['bắt đầu {d}', 'starts {d}'], ssWait: ['Đã kết thúc · chờ công bố', 'Ended · results soon'],
  ssJoin: ['Làm đề, mở rương để có tên trên bảng', 'Do tests and open chests to get on the board'],
  ssWon: ['Con đoạt {p}! 🎉', 'You won {p}! 🎉'],
  ssDone: ['Đã có kết quả', 'Results are out'],
  ssPrizes: ['Giải thưởng', 'Prizes'],
  ssBoard: ['Bảng lớp {g}', 'Grade {g} board'],
  ssMe: ['Con', 'You'],
  ssSplit: ['📝 Đề {a} · 🎴 Thẻ {b}', '📝 Tests {a} · 🎴 Cards {b}'],
  ssHow: ['Cách tính điểm', 'How points work'],
  ssHow1: ['📝 Mỗi đề: điểm lần làm ĐẦU TIÊN trong mùa × 10 (đề 9 điểm = 90).', '📝 Each test: the FIRST try in the season × 10 (9/10 = 90).'],
  ssHow2: ['🎴 Thẻ mới trong mùa: thường 5, hiếm 15, quý 30; đủ một bộ thêm 50.', '🎴 New cards in the season: common 5, rare 15, precious 30; a whole set +50.'],
  ssHow3: ['🏆 3 bạn cao điểm nhất mỗi lớp nhận giải khi mùa kết thúc.', '🏆 The top 3 of each grade win when the season ends.'],
  ssEmpty: ['Chưa ai có điểm. Con hãy là người đầu tiên!', 'No points yet. Be the first!'],
  ssNone: ['Chưa có mùa thi đua.', 'No season right now.'],
  ssOffline: ['Cần mạng để xem bảng thi đua.', 'The board needs the internet.'],
  ssWinners: ['Bạn đoạt giải', 'Winners'],
  ssTrophies: ['Danh hiệu của con', 'Your trophies'],
  ssTrophy: ['{p} · {s}', '{p} · {s}'],
});

const KEY = 'dkp-season';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MEDAL = ['', '🥇', '🥈', '🥉'];
const dm = ms => new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
const PLACE = [null, ['giải nhất', 'first prize'], ['giải nhì', 'second prize'], ['giải ba', 'third prize']];
const placeName = n => (PLACE[n] ? tr(PLACE[n]) : '');

let cache = null;
try { cache = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { cache = null; }
let loading = null;
// The season, fresh at most every 2 minutes; calls back when it changed
export function loadSeason(changed) {
  if (!acct.user) return;
  if (loading || (cache && Date.now() - cache.at < 120000 && cache.user === acct.user.username)) return;
  loading = seasonApi.get().then(r => {
    const next = { at: Date.now(), user: acct.user.username, season: r.season, awards: r.awards || [] };
    const diff = JSON.stringify([next.season, next.awards]) !== JSON.stringify([cache?.season, cache?.awards]);
    cache = next;
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* full */ }
    if (diff && changed) changed();
  }).catch(() => null).finally(() => { loading = null; });
}
const season = () => (acct.user && cache?.user === acct.user.username ? cache.season : null);
const me = s => s?.kids?.find(k => k.kid === acct.kidId) || null;
const daysLeft = s => Math.max(0, Math.ceil((s.end - Date.now()) / 86400000));

function lineOf(s, k) {
  if (s.status === 'soon') return t('ssStart', { d: dm(s.start) });
  if (s.status === 'ended') return t('ssWait');
  if (s.status === 'done') {
    const w = (s.won || []).find(x => x.kid === acct.kidId);
    return w ? t('ssWon', { p: placeName(w.place) }) : t('ssDone');
  }
  const left = daysLeft(s);
  return `${k?.rank ? `${t('ssRank', { n: k.rank })} · ${t('ssPts', { n: k.points })} · ` : `${t('ssJoin')} · `}${left > 1 ? t('ssLeft', { n: left }) : t('ssLastDay')}`;
}
// The line on the home page and the Rewards page ('' when there is no season, or the kid's grade is not in it)
export function seasonStripHtml() {
  const s = season(), k = me(s);
  if (!s || !k) return '<a class="ss-strip ss-season" hidden></a>';
  const w = s.status === 'done' && (s.won || []).some(x => x.kid === acct.kidId);
  return `<a class="ss-strip ss-season ${w ? 'won' : ''} st-${s.status}" href="#/thuong/mua"><span class="ss-ico">${w ? '🥇' : '🏆'}</span>
    <span class="ss-t"><b>${esc(s.name)}</b><small>${lineOf(s, k)}</small></span>${k.rank && k.rank <= 3 && s.status === 'live' ? `<span class="ss-medal">${MEDAL[k.rank]}</span>` : ''}</a>`;
}
// draws the line again once the season came from the server (the page is still there)
export function refreshSeasonStrip(root) {
  loadSeason(() => { const el = root.querySelector('.ss-season'); if (el) el.outerHTML = seasonStripHtml(); });
}

// The trophies won in past seasons (in the kid's progress: data.trophies, written by the server)
export function trophiesHtml() {
  const list = Array.isArray(state.trophies) ? state.trophies : [];
  if (!list.length) return '';
  return `<section class="ss-trophies card"><h2>🏆 ${t('ssTrophies')}</h2><div class="ss-tro-row">${list.slice().reverse().map(x =>
    `<span class="ss-tro"><b>${MEDAL[x.place] || '🏆'}</b><small>${esc(placeName(x.place))}</small><small class="muted">${esc(x.name)}${x.prize ? ` · ${esc(x.prize)}` : ''}</small></span>`).join('')}</div></section>`;
}

// #/thuong/mua
export function renderSeason(H) {
  const draw = () => {
    if (!/^#\/thuong\/mua/.test(location.hash)) return;
    const s = season(), k = me(s);
    let main;
    if (!s || !k) main = `<p class="muted center">${acct.user ? (cache ? t('ssNone') : t('ssOffline')) : t('ssNone')}</p>`;
    else {
      const rows = s.boards?.[k.grade] || [];
      const inBoard = rows.some(r => r.kid === k.kid);
      const winners = s.winners?.[k.grade];
      main = `<section class="ss-me card">
          <div class="ss-me-top"><span class="ss-big">${k.rank ? (k.rank <= 3 ? MEDAL[k.rank] : `#${k.rank}`) : '🏁'}</span>
            <div><b>${esc(s.name)}</b><small>${dm(s.start)} – ${dm(s.end)} · ${lineOf(s, k)}</small></div></div>
          ${k.points ? `<div class="ss-pts"><b>${k.points}</b><small>${t('ssSplit', { a: k.testPts, b: k.cardPts })}</small></div>` : ''}
        </section>
        ${winners?.length ? `<section class="ss-win card"><h2>🎉 ${t('ssWinners')}</h2><div class="ss-podium">${winners.map(w =>
          `<span class="ss-pod p${w.place} ${w.mine ? 'mine' : ''}"><b>${MEDAL[w.place]}</b><span>${esc(w.name)}</span><small>${w.points}</small></span>`).join('')}</div></section>` : ''}
        <section class="ss-prizes card"><h2>🎁 ${t('ssPrizes')}</h2><div class="ss-prize-row">${s.prizes.filter(p => p.name || p.img).map(p =>
          `<span class="ss-prize">${p.img ? `<img src="${p.img}" alt="">` : '<i>🎁</i>'}<b>${MEDAL[p.place]} ${esc(p.name)}</b></span>`).join('')}</div></section>
        <section class="ss-board card"><h2>${t('ssBoard', { g: k.grade })}</h2>
          ${rows.length ? `<ol class="ss-list">${rows.map(r => `<li class="${r.mine && r.kid === k.kid ? 'me' : ''}"><span class="ss-r">${r.rank <= 3 ? MEDAL[r.rank] : r.rank}</span>
            <span class="ss-n">${esc(r.name)}${r.kid === k.kid ? ` <em>(${t('ssMe')})</em>` : ''}</span><b>${r.points}</b></li>`).join('')}
            ${!inBoard && k.rank ? `<li class="me gap"><span class="ss-r">${k.rank}</span><span class="ss-n">${esc(k.name)} <em>(${t('ssMe')})</em></span><b>${k.points}</b></li>` : ''}</ol>`
            : `<p class="muted small">${t('ssEmpty')}</p>`}</section>
        <details class="ss-how card"><summary>${t('ssHow')}</summary><p>${t('ssHow1')}</p><p>${t('ssHow2')}</p><p>${t('ssHow3')}</p></details>`;
    }
    H.app.innerHTML = `${H.topbar({ back: '#/thuong', title: `🏆 ${t('ssTitle')}` })}<main class="menu-page season-page">${main}${trophiesHtml()}</main>`;
  };
  if (cache) cache.at = 0;   // the page always asks for the newest board
  draw();
  loadSeason(draw);
}

// Parents' Corner: congratulations and how to collect the prize, for every winner of this family (after the results)
addText({
  ssParWon: ['🎉 {name} đoạt {p} – {s}', '🎉 {name} won {p} – {s}'],
  ssParPrize: ['Phần thưởng: {x}', 'Prize: {x}'],
});
export function seasonParentHtml() {
  const list = acct.user && cache?.user === acct.user.username ? cache.awards || [] : [];
  if (!list.length) return '<div class="pnote ss-par" hidden></div>';
  return list.map(w => `<div class="pnote ss-par"><span class="prow-ico tint-gold">🏆</span>
    <span class="prow-t"><b>${t('ssParWon', { name: esc(w.name), p: placeName(w.place), s: esc(w.seasonName) })}</b>
    ${w.prize ? `<small>${t('ssParPrize', { x: esc(w.prize) })}</small>` : ''}${w.note ? `<small>📨 ${esc(w.note)}</small>` : ''}</span></div>`).join('');
}
export function refreshSeasonParent(root) {
  loadSeason(() => {
    const all = root.querySelectorAll('.ss-par');
    if (!all.length) return;
    all[0].insertAdjacentHTML('beforebegin', seasonParentHtml());
    all.forEach(el => el.remove());
  });
}
