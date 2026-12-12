// Đảo Khám Phá — điều hướng và giao diện.
import { DIRS, parseGrid, simulate, countBlocks, starsFor, parBlocks, referenceSolution, describe, key } from './engine.js';
import { materialize } from './gen.js';
import { UNITS } from './words.js';
import { ZONES, LEVELS, ISLANDS, levelById, levelsOfZone, zoneById } from './levels.js';
import { state, save, recordWin, bump, totalStars, addPlay, minutesLeft, addBonus, playToday, resetProgress, logResult } from './store.js';
import { acct, init, login, register, logout, isParent, unlockParent, changePassword, addKid, editKid, deleteKid, enterKid, leaveKid, resetKidOnServer, refresh, lockParent } from './account.js';
import { t, tr, fill, AGES, THEMES } from './i18n.js';
import { CHARACTERS, characterById } from './characters.js';
import { sfx, speak, speakEn, stopSpeaking, hasVoice } from './sound.js';
import * as art from './art.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ───────────────────────── Giao diện theo tuổi & ngôn ngữ ─────────────────────────
function applyLook() {
  const theme = state.theme === 'auto' ? state.age : state.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = state.lang;
  document.title = `${t('appName')} · sakejino.com`;
}

// ───────────────────────── Khóa / mở ─────────────────────────
const zoneDone = z => levelsOfZone(z).every(l => state.stars[l.id]);
function zoneOpen(z) {
  const zone = zoneById(z);
  if (!zone?.ready) return false;
  return state.unlockAll || z === 1 || zoneDone(z - 1);
}
function levelOpen(lv) {
  if (!zoneOpen(lv.zone)) return false;
  const list = levelsOfZone(lv.zone);
  const i = list.indexOf(lv);
  return state.unlockAll || i === 0 || !!state.stars[list[i - 1].id];
}
const zoneStars = z => levelsOfZone(z).reduce((a, l) => a + (state.stars[l.id] || 0), 0);
const starRow = n => `<span class="stars" aria-label="${n}/3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

// ───────────────────────── Thành phần chung ─────────────────────────
function topbar({ back = null, title = '', extra = '' } = {}) {
  return `<header class="topbar">
    ${back ? `<a class="btn icon" href="${back}" aria-label="${t('back')}">‹</a>` : `<a class="brand" href="#/ai-choi" title="${t('switchKid')}">${art.hero('mini')}<span>${t('appName')}</span></a>`}
    <h1 class="top-title">${title}</h1>
    <div class="top-right">
      ${extra}
      <span class="pill star-pill" title="${t('stars')}">★ ${totalStars()}</span>
      <button class="btn lang" data-act="lang" aria-label="${t('language')}">${state.lang === 'vi' ? 'VI' : 'EN'}</button>
    </div>
  </header>`;
}

let toastTimer;
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function modal(html, { onClose, cls = '' } = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(wrap);
  wrap._onClose = onClose;
  wrap.addEventListener('click', e => { if (e.target === wrap && !cls.includes('locked')) closeModal(); });
  requestAnimationFrame(() => wrap.classList.add('show'));
  return wrap;
}
function closeModal() {
  const w = $('.modal-wrap'); if (!w) return;
  const cb = w._onClose; w.remove(); cb && cb();
}

// Error text for an API failure
const errText = e => t(`err.${e?.code}`) === `err.${e?.code}` ? t('err.server') : t(`err.${e?.code}`);

// Parent check: the family password, verified by the server (valid 15 minutes).
function parentGate(onOk, onCancel) {
  const w = modal(`<h2>🔒 ${t('gateTitle')}</h2>
    <p>${t('gatePw')}</p>
    <form class="gate-form"><input id="gate-in" type="password" autocomplete="current-password" aria-label="${t('password')}">
    <button class="btn primary">${t('gateOk')}</button></form>
    <p class="gate-err muted"></p>
    ${onCancel ? `<button class="btn ghost small" id="gate-cancel">${t('back')}</button>` : ''}`, { cls: onCancel ? 'locked' : '' });
  if (onCancel) $('#gate-cancel', w).onclick = () => { closeModal(); onCancel(); };
  const inp = $('#gate-in', w); setTimeout(() => inp.focus(), 50);
  $('form', w).onsubmit = async e => {
    e.preventDefault();
    try { await unlockParent(inp.value); closeModal(); onOk(); }
    catch (err) { $('.gate-err', w).textContent = err.code === 'bad_password' ? t('gateWrong') : errText(err); inp.value = ''; sfx.oops(); }
  };
}

// Show a page only to a parent; others see the password box first.
function requireParent(show) {
  if (isParent()) return show();
  if (state.setup) renderMap(); else renderWho();
  parentGate(() => route(), () => { location.hash = state.setup ? '#/' : '#/ai-choi'; });
}

// ───────────────────────── Điều hướng ─────────────────────────
let cleanup = null;

function route() {
  render();
  // Hết giờ chơi thì khóa lại, trừ khi đang ở Góc Ba Mẹ
  if (state.setup && minutesLeft() <= 0 && !location.hash.startsWith('#/ba-me')) timeUp();
}

function render() {
  if (cleanup) { cleanup(); cleanup = null; }
  stopSpeaking(); closeModal();
  applyLook();
  const h = location.hash.replace(/^#\/?/, '');
  const [page, arg] = h.split('/');
  if (!acct.user) return renderAuth();
  if (page === 'ai-choi') { if (state.setup) leaveKid(); return renderWho(); }
  if (page === 'be-moi') return requireParent(() => renderKidForm(null));
  if (page === 'be' && arg) return requireParent(() => renderKidForm(+arg));
  if (!state.setup) return renderWho();
  if (page !== 'ba-me') lockParent(); // back in the game: the parent corner locks again
  if (page === 'vung' && zoneById(+arg)) return renderZone(+arg);
  if (page === 'man' && levelById(arg)) return renderLevel(levelById(arg));
  if (page === 'ba-me') return requireParent(renderParent);
  renderMap();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="lang"]');
  if (!b) return;
  state.lang = state.lang === 'vi' ? 'en' : 'vi'; save(); sfx.tap();
  route();
});

const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
const langChips = () => `<div class="chips" data-group="lang">
  <button class="chip ${state.lang === 'vi' ? 'on' : ''}" data-val="vi">🇻🇳 Tiếng Việt</button>
  <button class="chip ${state.lang === 'en' ? 'on' : ''}" data-val="en">🇬🇧 English</button></div>`;

// ───────────────────────── Sign in / create a family account ─────────────────────────
let authMode = 'login';
function renderAuth() {
  const reg = authMode === 'register';
  app.innerHTML = `<main class="setup">
    <div class="setup-card auth">
      <div class="setup-bip">${art.hero('wave')}</div>
      <h1>${t('appName')}</h1>
      <p class="muted">${t('authLead')}</p>
      ${langChips()}
      <div class="chips tabs">
        <button class="chip ${reg ? '' : 'on'}" data-mode="login">${t('login')}</button>
        <button class="chip ${reg ? 'on' : ''}" data-mode="register">${t('register')}</button>
      </div>
      <form id="auth-form" autocomplete="on">
        ${reg ? `<label class="field"><span>${t('invite')}</span><input id="invite" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>` : ''}
        <label class="field"><span>${t('username')}</span><input id="user" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
        <label class="field"><span>${t('password')}</span><input id="pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required></label>
        ${reg ? `<label class="field"><span>${t('password2')}</span><input id="pass2" type="password" autocomplete="new-password" required></label>` : ''}
        <button class="btn primary big">${reg ? t('register') : t('login')} →</button>
        <p class="auth-err feedback bad" aria-live="polite"></p>
      </form>
      <p class="muted small">${reg ? t('inviteNote') : t('loginNote')}</p>
    </div>
  </main>`;
  $$('[data-group="lang"] button').forEach(b => b.onclick = () => { state.lang = b.dataset.val; save(); sfx.tap(); route(); });
  $$('[data-mode]').forEach(b => b.onclick = () => { authMode = b.dataset.mode; sfx.tap(); route(); });
  const err = $('.auth-err');
  $('#auth-form').onsubmit = async e => {
    e.preventDefault();
    const user = $('#user').value.trim(), pass = $('#pass').value;
    err.textContent = '';
    try {
      if (reg) {
        if (pass.length < 8) throw { code: 'bad_password' };
        if (pass !== $('#pass2').value) throw { code: 'pw_mismatch' };
        await register($('#invite').value.trim(), user, pass);
      } else await login(user, pass);
      sfx.win(); go('#/ai-choi');
    } catch (ex) { err.textContent = errText(ex); sfx.oops(); }
  };
}

// ───────────────────────── Who is playing? ─────────────────────────
const PIN_EMOJI = ['🍎', '🐶', '⭐', '🚗', '🌈', '🐟', '🎈', '🌙', '🍦'];

// Picture PIN pad: tap 3 pictures. Calls done(pin) with digits like '052'.
function pinPad(title, done) {
  let pin = '';
  const w = modal(`<h2>${title}</h2>
    <div class="pin-slots">${[0, 1, 2].map(() => '<i></i>').join('')}</div>
    <div class="pin-pad">${PIN_EMOJI.map((e, i) => `<button class="pin-key" data-i="${i}" aria-label="${i + 1}">${e}</button>`).join('')}</div>
    <div class="row"><button class="btn ghost" data-m="close">${t('cancel')}</button></div>`, { cls: 'pin-modal' });
  const slots = $$('.pin-slots i', w);
  const reset = () => { pin = ''; slots.forEach(s => (s.textContent = '')); };
  $$('.pin-key', w).forEach(b => b.onclick = async () => {
    if (pin.length >= 3) return;
    sfx.tap();
    slots[pin.length].textContent = PIN_EMOJI[+b.dataset.i];
    pin += b.dataset.i;
    if (pin.length === 3) {
      const ok = await done(pin);
      if (ok === false) { w.querySelector('.pin-slots').classList.add('shake'); sfx.oops(); setTimeout(() => { w.querySelector('.pin-slots')?.classList.remove('shake'); reset(); }, 500); }
    }
  });
  $('[data-m="close"]', w).onclick = closeModal;
}

function renderWho() {
  const kids = acct.kids;
  const ageLabel = id => AGES.find(a => a.id === id)?.label || '';
  app.innerHTML = `<main class="setup">
    <div class="setup-card who">
      <h1>${kids.length ? t('whoPlays') : t('welcomeFamily')}</h1>
      ${kids.length ? `<div class="hero-cards">${kids.map(k => `<button class="hero-card" data-kid="${k.id}">
          ${art.hero('idle', characterById(k.hero))}<b>${esc(k.name)}</b><small>${k.hasPin ? '🔒 ' : ''}${ageLabel(k.age)} ${t('years')}</small></button>`).join('')}</div>`
        : `<p class="muted">${t('noKids')}</p>`}
      <a class="btn ${kids.length ? 'ghost' : 'primary big'}" href="#/be-moi">＋ ${t('addKid')}</a>
      ${acct.online ? '' : `<p class="muted small">📴 ${t('offlineMode')}</p>`}
      <p class="muted small who-foot">${t('signedInAs', { u: esc(acct.user.username) })} · <button class="linkish" data-act="logout">${t('logout')}</button></p>
    </div>
  </main>`;
  const enter = async (id, pin) => {
    try { await enterKid(id, pin); closeModal(); sfx.win(); go('#/'); return true; }
    catch (e) { if (e.code === 'bad_pin') return false; closeModal(); toast(errText(e)); return true; }
  };
  $$('[data-kid]').forEach(b => b.onclick = () => {
    const k = kids.find(x => x.id === +b.dataset.kid);
    sfx.tap();
    if (k.hasPin && acct.online) pinPad(`${esc(k.name)} · ${t('pinEnter')}`, pin => enter(k.id, pin));
    else enter(k.id, '');
  });
  $('[data-act="logout"]').onclick = () => requireLogout();
}

function requireLogout() {
  const out = async () => { await logout(); sfx.tap(); go('#/'); };
  if (isParent()) { if (confirm(t('logoutConfirm'))) out(); }
  else parentGate(() => { if (confirm(t('logoutConfirm'))) out(); }, () => route());
}

// ───────────────────────── Kid profile (add / edit), parents only ─────────────────────────
function renderKidForm(id) {
  const kid = id ? acct.kids.find(k => k.id === id) : null;
  if (id && !kid) { go('#/ba-me'); return; }
  const f = { name: kid?.name || '', age: kid?.age || 'choi', hero: kid?.hero || 'bip', lang: state.lang, pin: null };
  const back = kid ? '#/ba-me' : (state.setup ? '#/ba-me' : '#/ai-choi');
  const draw = () => {
    const hasPin = f.pin === null ? !!kid?.hasPin : !!f.pin;
    app.innerHTML = `${topbar({ back, title: kid ? t('editKid') : t('addKid') })}
    <main class="setup"><div class="setup-card kid-form">
      <label class="field"><span>${t('kidName')}</span><input id="kname" maxlength="24" value="${esc(f.name)}" required></label>
      <h2>${t('chooseAge')}</h2>
      <div class="chips" data-group="age">${AGES.map(a => `<button class="chip ${f.age === a.id ? 'on' : ''}" data-val="${a.id}">${a.label} ${t('years')}</button>`).join('')}</div>
      <h2>${t('chooseHero')}</h2>
      ${heroCards(f.hero)}
      ${kid ? '' : `<h2>${t('chooseLang')}</h2>${langChips()}`}
      <h2>${t('pinTitle')}</h2>
      <p class="muted small">${t('pinNote')}</p>
      <div class="row">
        <span class="pill">${hasPin ? (f.pin ? [...f.pin].map(i => PIN_EMOJI[+i]).join(' ') : '🔒 ' + t('pinOn')) : t('pinOff')}</span>
        <button class="btn small" data-act="setpin">${t('pinSet')}</button>
        ${hasPin ? `<button class="btn ghost small" data-act="nopin">${t('pinRemove')}</button>` : ''}
      </div>
      <p class="feedback bad kid-err" aria-live="polite"></p>
      <div class="row"><a class="btn ghost" href="${back}">${t('cancel')}</a><button class="btn primary big" data-act="savekid">${t('save')}</button></div>
    </div></main>`;
    const keepName = () => { f.name = $('#kname').value; };
    $$('[data-group="age"] button').forEach(b => b.onclick = () => { keepName(); f.age = b.dataset.val; sfx.tap(); draw(); });
    $$('[data-group="lang"] button').forEach(b => b.onclick = () => { keepName(); f.lang = b.dataset.val; state.lang = f.lang; save(); sfx.tap(); draw(); });
    bindHeroCards(app, h => { keepName(); f.hero = h; draw(); });
    $('[data-act="setpin"]').onclick = () => { keepName(); pinPad(t('pinChoose'), pin => { f.pin = pin; closeModal(); draw(); return true; }); };
    const np = $('[data-act="nopin"]'); if (np) np.onclick = () => { keepName(); f.pin = ''; draw(); };
    $('[data-act="savekid"]').onclick = async () => {
      keepName();
      const name = f.name.trim();
      if (!name) { $('.kid-err').textContent = t('err.bad_name'); sfx.oops(); return; }
      try {
        if (kid) {
          await editKid(kid.id, { name, age: f.age, hero: f.hero, ...(f.pin === null ? {} : { pin: f.pin }) });
          sfx.collect(); go('#/ba-me');
        } else {
          const k = await addKid({ name, age: f.age, hero: f.hero, pin: f.pin || '', lang: f.lang });
          await enterKid(k.id, f.pin || '');
          sfx.win(); go('#/');
        }
      } catch (e) { $('.kid-err').textContent = errText(e); sfx.oops(); }
    };
  };
  draw();
}

// ───────────────────────── Bản đồ đảo ─────────────────────────
function renderMap() {
  const stars = totalStars();
  const stage = art.homeStage(stars);
  const nextAt = art.HOME_STEPS[stage + 1];
  const stageNames = art.current().homeStages;
  app.innerHTML = `${topbar({ title: state.name ? t('helloName', { name: esc(state.name) }) : '',
    extra: `<button class="btn icon hero-btn" data-act="hero" aria-label="${t('changeHero')}" title="${t('changeHero')}">${art.hero('mini')}</button>
            <a class="btn small switch-kid" href="#/ai-choi" title="${t('switchKid')}">👥<span class="t-name"> ${t('switchKidShort')}</span></a>
            <a class="btn ghost small" href="#/ba-me">🔒<span class="t-name"> ${t('parents')}</span></a>` })}
  <main class="map-page">
    ${state.name ? `<h2 class="map-hello">${t('helloName', { name: esc(state.name) })}</h2>` : ''}
    <section class="island">
      ${art.islandMap()}
      ${ZONES.map((z, i) => {
        const p = art.ZONE_POS[i];
        const open = zoneOpen(z.id);
        const st = z.ready ? zoneStars(z.id) : 0;
        const max = z.ready ? levelsOfZone(z.id).length * 3 : 0;
        const status = !z.ready ? t('comingSoon') : !open ? t('locked') : `★ ${st}/${max}`;
        return `<a class="zone-pin ${open ? 'open' : 'locked'} ${z.ready ? '' : 'soon'}" style="left:${p.x}%;top:${p.y}%"
          href="${open ? `#/vung/${z.id}` : '#/'}" data-zone="${z.id}" aria-label="${esc(tr(z.name))}">
          <span class="pin-dot">${open ? z.id : '🔒'}</span>
          <span class="pin-label"><b>${tr(z.name)}</b><small>${tr(z.skill)} · ${status}</small></span>
        </a>`;
      }).join('')}
      <button class="map-bip" data-act="hero" aria-label="${t('changeHero')}">${art.hero('idle')}</button>
    </section>
    <aside class="side">
      <section class="card home-card">
        <h2>${t('beepHome')}</h2>
        ${art.home(stage)}
        <p><b>${tr(stageNames[stage])}</b></p>
        <div class="bar"><i style="width:${Math.min(100, stars / 60 * 100)}%"></i></div>
        <p class="muted small">${nextAt ? t('nextHome', { n: nextAt - stars }) : t('homeDone')}</p>
      </section>
      <section class="card">
        <h2>${t('archipelago')}</h2>
        <ul class="isles">
          ${ISLANDS.map(i => `<li class="${i.ready ? 'here' : ''}"><span>${i.icon}</span><b>${tr(i.name)}</b><small>${i.age} ${t('years')}${i.ready ? '' : ' · ' + t('comingSoon')}</small></li>`).join('')}
        </ul>
      </section>
    </aside>
  </main>`;
  $$('.zone-pin.locked').forEach(a => a.onclick = e => { e.preventDefault(); sfx.oops(); toast(zoneById(+a.dataset.zone).ready ? t('lockedHint') : t('comingSoon')); });
  $$('[data-act="hero"]').forEach(b => b.onclick = heroPicker);
}

// ───────────────────────── Character picker ─────────────────────────
function heroCards(selected = state.hero) {
  const stars = totalStars();
  return `<div class="hero-cards">${CHARACTERS.map(c => {
    const locked = stars < (c.unlockStars || 0) && !state.unlockAll;
    return `<button class="hero-card ${selected === c.id ? 'on' : ''} ${locked ? 'locked' : ''}" data-hero="${c.id}" ${locked ? 'aria-disabled="true"' : ''}>
      ${art.hero('idle', c)}
      <b>${tr(c.name)}</b>
      <small>${locked ? '🔒 ' + t('needStars', { n: c.unlockStars }) : fill(tr(c.about), c)}</small>
    </button>`;
  }).join('')}</div>`;
}

function bindHeroCards(root, onPick) {
  $$('.hero-card[data-hero]', root).forEach(b => b.onclick = () => {
    if (b.classList.contains('locked')) { sfx.oops(); return; }
    sfx.collect();
    onPick(b.dataset.hero);
  });
}

function heroPicker() {
  sfx.tap();
  const w = modal(`<h2>${t('chooseHero')}</h2>${heroCards()}<p class="muted small">${t('heroNote')}</p>
    <div class="row"><button class="btn primary" data-m="close">${t('close')}</button></div>`, { cls: 'hero-modal' });
  bindHeroCards(w, h => { state.hero = h; save(); closeModal(); route(); speak(tr(characterById(state.hero).name) + '!'); });
  $('[data-m="close"]', w).onclick = closeModal;
}

// ───────────────────────── Danh sách màn của một vùng ─────────────────────────
function renderZone(z) {
  const zone = zoneById(z);
  if (!zoneOpen(z)) { location.hash = '#/'; return; }
  const list = levelsOfZone(z);
  app.innerHTML = `${topbar({ back: '#/', title: `${t('zone')} ${z}<span class="t-name"> · ${tr(zone.name)}</span>` })}
  <main class="zone-page theme-${zone.theme}">
    <section class="zone-intro card">
      <div class="intro-bip">${art.hero('idle')}</div>
      <div><p class="skill-tag">${tr(zone.skill)}</p><p>${tr(zone.intro)}</p></div>
      <button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>
    </section>
    <section class="level-grid">
      ${list.map((l, i) => {
        const open = levelOpen(l);
        return `<a class="level-card ${open ? '' : 'locked'} ${state.stars[l.id] ? 'done' : ''}" href="${open ? `#/man/${l.id}` : `#/vung/${z}`}">
          <span class="lv-num">${open ? i + 1 : '🔒'}</span>
          <span class="lv-title">${l.gen ? `<span class="kind" aria-hidden="true">${KIND_ICON[l.gen.kind]}</span>` : ''}${tr(l.title)}</span>
          ${starRow(state.stars[l.id] || 0)}
        </a>`;
      }).join('')}
    </section>
  </main>`;
  $('[data-act="say"]').onclick = () => { if (!speak(tr(zone.intro), { force: true })) toast(t('noVoice')); };
  $$('.level-card.locked').forEach(a => a.onclick = e => { e.preventDefault(); sfx.oops(); });
}

// ───────────────────────── Màn chơi ─────────────────────────
const SPEED = { slow: 700, normal: 430, fast: 220 };
const KIND_ICON = { spell: '🔤', hundred: '🔢', predict: '🔮' };

// Generated levels keep their puzzle until it is solved or the child asks for a new one.
const genSeeds = {};
function seedFor(id, fresh = false) {
  if (fresh || !genSeeds[id]) genSeeds[id] = 1 + Math.floor(Math.random() * 1e9);
  return genSeeds[id];
}
function newPuzzle(id) { seedFor(id, true); sfx.tap(); route(); }

// Block face: arrow, or number step with a small arrow under it on the hundred board.
const label = (lv, d) => (lv.labels ? `${lv.labels[d]}<small class="arr">${DIRS[d].icon}</small>` : DIRS[d].icon);
// Hundred board palette reads as tens first, then ones.
const paletteOrder = (lv, blocks) => (lv.labels ? ['down', 'up', 'right', 'left', ...blocks.filter(b => b === 'loop')] : blocks);
const numAt = (lv, x, y) => lv.first + y * 10 + x;

// Board picture shared by normal and predict levels.
function boardHtml(lv, zone, map) {
  const numbers = lv.first != null;
  const isLetter = c => c >= 'a' && c <= 'z';
  const cls = c => (c === '.' || c === 'S' || isLetter(c) ? 'g' : c === 'B' ? 'b' : c);
  const inner = (c, x, y) => (numbers ? `<span class="num">${numAt(lv, x, y)}</span>` : c === 'B' || isLetter(c) ? '' : art.tileArt(c, zone.theme));
  return `<div class="board hero-${art.current().id} ${numbers ? 'numbers' : ''} ${lv.kind === 'predict' ? 'pickable' : ''}"
      style="--w:${map.w};--h:${map.h};--g1:${art.ground(zone.theme)[0]};--g2:${art.ground(zone.theme)[1]}">
    ${lv.grid.map((row, y) => [...row].map((c, x) => `<div class="cell c-${cls(c)}" data-k="${key(x, y)}">${inner(c, x, y)}</div>`).join('')).join('')}
    ${map.batteries.map(b => `<div class="pickup" data-k="${key(b.x, b.y)}" style="--x:${b.x};--y:${b.y}">${art.item()}${numbers ? `<span class="num">${numAt(lv, b.x, b.y)}</span>` : ''}</div>`).join('')}
    ${map.letters.map(l => `<div class="pickup letter" data-k="${key(l.x, l.y)}" style="--x:${l.x};--y:${l.y}"><span>${l.ch.toUpperCase()}</span></div>`).join('')}
    <div class="robot" style="--x:${map.start.x};--y:${map.start.y}">${art.hero()}${numbers ? `<span class="bubble-num">${numAt(lv, map.start.x, map.start.y)}</span>` : ''}</div>
  </div>`;
}

// Win dialog shared by every kind of level.
function winDialog(def, stars, blocks, html, sayText, onAgain) {
  const list = levelsOfZone(def.zone);
  const firstZoneClear = !zoneDone(def.zone);
  recordWin(def.id, stars, blocks);
  if (def.gen) genSeeds[def.id] = 0; // next visit gets a new puzzle
  const zoneJustDone = firstZoneClear && zoneDone(def.zone);
  sfx.win();
  const i = list.indexOf(def);
  const next = list[i + 1] || (zoneDone(def.zone) ? levelsOfZone(def.zone + 1)[0] : null);
  speak(`${t('winTitle')} ${sayText}`);
  setTimeout(() => {
    modal(`<div class="win">
      <div class="win-bip">${art.hero('happy')}</div>
      <h2>${t('winTitle')}</h2>
      <div class="big-stars">${starRow(stars)}</div>
      ${html}
      ${zoneJustDone ? `<p class="zone-done">🎉 ${t('zoneDone')}</p>` : ''}
      <div class="row">
        ${def.gen ? `<button class="btn" data-m="new">🔄 ${t('newPuzzle')}</button>` : stars < 3 ? `<button class="btn" data-m="again">↺ ${t('again')}</button>` : ''}
        ${next && levelOpen(next) ? `<a class="btn primary" href="#/man/${next.id}">${t('next')} →</a>` : `<a class="btn primary" href="#/">${t('toMap')}</a>`}
      </div>
    </div>`, { cls: 'win-modal' });
    const again = $('[data-m="again"]'); if (again) again.onclick = () => { closeModal(); onAgain(); };
    const nw = $('[data-m="new"]'); if (nw) nw.onclick = () => newPuzzle(def.id);
  }, 500);
}

function renderLevel(def) {
  if (!levelOpen(def)) { location.hash = `#/vung/${def.zone}`; return; }
  const lv = materialize(def, seedFor(def.id), { unit: state.enUnit });
  if (lv.kind === 'predict') return renderPredict(def, lv);
  const zone = zoneById(lv.zone);
  const map = parseGrid(lv.grid);
  const list = levelsOfZone(lv.zone);
  const num = list.indexOf(def) + 1;
  const max = lv.maxBlocks || 30;
  const g = { program: [], target: null, running: false, timer: null, steps: null, stepIdx: 0, hint: 0 };

  app.innerHTML = `${topbar({ back: `#/vung/${lv.zone}`, title: `${lv.zone}-${num}<span class="t-name"> · ${tr(lv.title)}</span>`,
    extra: `${def.gen ? `<button class="btn icon" data-act="new" aria-label="${t('newPuzzle')}" title="${t('newPuzzle')}">🔄</button>` : ''}<button class="btn icon" data-act="hint" aria-label="${t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>` })}
  <main class="level-page theme-${zone.theme}">
    <section class="stage">
      <p class="say card">${tr(lv.say)}</p>
      ${lv.word ? `<div class="wordbar card"><span class="w-emoji">${lv.wordInfo.emoji}</span><span class="slots">${[...lv.word].map(c => `<i>${c.toUpperCase()}</i>`).join('')}</span>
        <button class="btn icon" data-act="sayword" aria-label="${t('listen')}">🔊</button></div>` : ''}
      <div class="board-wrap">
        ${boardHtml(lv, zone, map)}
      </div>
      <p class="feedback" aria-live="polite"></p>
    </section>
    <section class="editor">
      <div class="prog-head"><h2>${t('program')}</h2><span class="pill count"></span></div>
      <div class="program" tabindex="-1"></div>
      <div class="dock">
      <div class="palette">
        ${paletteOrder(lv, zone.blocks).map(b => b === 'loop'
          ? `<button class="blk pal loop-pal" data-cmd="loop">🔁 ${t('repeat')}</button>`
          : `<button class="blk pal dir-${b}" data-cmd="${b}" aria-label="${DIRS[b].name}">${label(lv, b)}</button>`).join('')}
      </div>
      <div class="controls">
        <button class="btn primary big" data-act="run">▶ ${t('run')}</button>
        <button class="btn" data-act="step">⏭ ${t('step')}</button>
        <button class="btn" data-act="speed">${speedLabel()}</button>
        <button class="btn ghost" data-act="clear">🗑 ${t('clear')}</button>
      </div>
      </div>
      <p class="muted small">${t('tapToRemove')}</p>
    </section>
  </main>`;

  const board = $('.board'), robot = $('.robot'), progEl = $('.program'), fb = $('.feedback');
  const runBtn = $('[data-act="run"]');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open'); // điện thoại: chạm để xem đủ câu

  function speedLabel() { return { slow: '🐢', normal: '🚶', fast: '🐇' }[state.speed] + ' ' + t('speed' + state.speed[0].toUpperCase() + state.speed.slice(1)); }

  // ── Vẽ chương trình ──
  function nodeAt(path) {
    return String(path).split('.').reduce((acc, i, d) => (d === 0 ? g.program[+i] : acc.body[+i]), null);
  }
  function blockHtml(b, path) {
    if (b.t === 'loop') {
      const isT = g.target === b;
      return `<div class="loop ${isT ? 'target' : ''}" data-path="${path}">
        <div class="loop-head" data-loop="${path}">
          <span>🔁 ${t('repeat')}</span>
          <button class="count-btn" data-count="${path}" aria-label="${t('times')}">${b.n}</button>
          <span>${t('times')}</span><span class="round"></span>
          <button class="x" data-del="${path}" aria-label="${t('clear')}">✕</button>
        </div>
        <div class="loop-body" data-loop="${path}">
          ${b.body.map((c, j) => blockHtml(c, `${path}.${j}`)).join('')}
          ${isT ? '<span class="caret"></span>' : ''}
          ${b.body.length ? '' : `<span class="loop-empty">${t('loopEmpty')}</span>`}
        </div>
      </div>`;
    }
    return `<button class="blk dir-${b.t}" data-path="${path}" aria-label="${DIRS[b.t].name}">${label(lv, b.t)}</button>`;
  }
  function drawProgram() {
    progEl.innerHTML = g.program.length
      ? g.program.map((b, i) => blockHtml(b, String(i))).join('') + (g.target ? '' : '<span class="caret"></span>')
      : `<span class="empty">${t('emptyProgram')}</span>`;
    if (g.target) progEl.insertAdjacentHTML('beforeend', `<button class="btn small done-loop" data-act="doneloop">✓ ${t('doneLoop')}</button>`);
    const n = countBlocks(g.program);
    const c = $('.count'); c.textContent = `${t('blocks')}: ${n}${lv.maxBlocks ? ' / ' + max : ''}`;
    c.classList.toggle('warn', n >= max);
  }

  // ── Đặt lại bàn chơi ──
  function placeRobot(x, y) {
    robot.style.setProperty('--x', x); robot.style.setProperty('--y', y);
    const bn = $('.bubble-num', robot); if (bn) bn.textContent = numAt(lv, x, y);
  }
  function resetBoard() {
    stopRun();
    g.steps = null; g.stepIdx = 0;
    placeRobot(map.start.x, map.start.y);
    robot.className = 'robot';
    $$('.pickup', board).forEach(p => p.classList.remove('got'));
    $$('.slots i', app).forEach(i => i.classList.remove('on'));
    $$('.running,.bad,.active', app).forEach(e => e.classList.remove('running', 'bad', 'active'));
    $$('.round', progEl).forEach(r => r.textContent = '');
    fb.textContent = ''; fb.className = 'feedback';
  }
  function edited() { resetBoard(); drawProgram(); }

  // ── Sửa chương trình ──
  function add(cmd) {
    if (g.running) return;
    if (countBlocks(g.program) >= max) { sfx.oops(); toast(t('full', { n: max })); return; }
    sfx.tap();
    if (cmd === 'loop') {
      if (g.target) { toast(t('noNest')); return; }
      const loop = { t: 'loop', n: 2, body: [] };
      g.program.push(loop); g.target = loop;
    } else {
      (g.target ? g.target.body : g.program).push({ t: cmd });
    }
    edited();
  }
  function takeAt(path) {
    const parts = String(path).split('.');
    const i = +parts.pop();
    const arr = parts.length ? nodeAt(parts.join('.')).body : g.program;
    const [gone] = arr.splice(i, 1);
    if (gone === g.target) g.target = null;
    return gone;
  }
  function removeAt(path) { takeAt(path); sfx.trash(); edited(); }

  // ── Kéo thả bằng ngón tay (cũng chạy với chuột / bút) ──
  let drag = null, noClickUntil = 0;
  const DRAG_PX = 8;
  const clearMark = () => $$('.drop-mark', app).forEach(m => m.remove());
  function onDown(e) {
    if (g.running || e.button > 0 || e.target.closest('[data-count],[data-del],[data-act]')) return;
    const pal = e.target.closest('.palette [data-cmd]');
    const blk = !pal && e.target.closest('.program .blk[data-path]');
    const head = !pal && !blk && e.target.closest('.program .loop-head');
    let src = null, el = null;
    if (pal) { src = { kind: 'new', cmd: pal.dataset.cmd }; el = pal; }
    else if (blk) { src = { kind: 'move', path: blk.dataset.path }; el = blk; }
    else if (head) { el = head.closest('.loop'); src = { kind: 'move', path: el.dataset.path }; }
    if (src) drag = { src, el, x0: e.clientX, y0: e.clientY, active: false };
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < DRAG_PX) return;
      if (drag.src.kind === 'new' && countBlocks(g.program) >= max) { sfx.oops(); toast(t('full', { n: max })); drag = null; return; }
      drag.active = true;
      const ghost = drag.el.cloneNode(true);
      ghost.classList.add('drag-ghost'); ghost.removeAttribute('data-path');
      document.body.append(ghost); drag.ghost = ghost;
      if (drag.src.kind === 'move') drag.el.classList.add('dragging');
      app.classList.add('is-dragging');
      sfx.pick();
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%)`;
    findDrop(e.clientX, e.clientY);
  }
  function findDrop(x, y) {
    const isLoop = drag.src.kind === 'new' ? drag.src.cmd === 'loop' : nodeAt(drag.src.path).t === 'loop';
    const under = document.elementFromPoint(x, y);
    clearMark(); drag.drop = null;
    let cont = null, contPath = '';
    const body = under?.closest('.loop-body');
    if (body && !isLoop) { cont = body; contPath = body.dataset.loop; }
    else if (under?.closest('.program')) cont = progEl;
    drag.ghost.classList.toggle('trash', !cont && drag.src.kind === 'move');
    if (!cont) return;
    const kids = [...cont.children].filter(c => c.matches('.blk[data-path], .loop') && c !== drag.el);
    let idx = kids.length;
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { idx = i; break; }
    }
    const mark = document.createElement('span'); mark.className = 'drop-mark';
    cont.insertBefore(mark, kids[idx] || cont.querySelector(':scope > .caret, :scope > .loop-empty, :scope > .empty, :scope > .done-loop'));
    drag.drop = { contPath, idx };
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.active) return; // chỉ là chạm: để sự kiện click xử lý
    noClickUntil = performance.now() + 400;
    d.ghost.remove(); clearMark(); app.classList.remove('is-dragging'); d.el.classList.remove('dragging');
    if (e.type === 'pointercancel') return;
    if (d.drop) {
      // Lấy mảng đích trước khi gỡ khối nguồn để đường dẫn không bị lệch
      const arr = d.drop.contPath === '' ? g.program : nodeAt(d.drop.contPath).body;
      const node = d.src.kind === 'new'
        ? (d.src.cmd === 'loop' ? { t: 'loop', n: 2, body: [] } : { t: d.src.cmd })
        : takeAt(d.src.path);
      arr.splice(d.drop.idx, 0, node);
      if (d.src.kind === 'new' && node.t === 'loop') g.target = node;
      sfx.drop(); edited();
    } else if (d.src.kind === 'move') {
      removeAt(d.src.path);
    }
  }
  app.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  $('.palette').onclick = e => {
    if (performance.now() < noClickUntil) return;
    const b = e.target.closest('[data-cmd]'); if (b) add(b.dataset.cmd);
  };
  progEl.onclick = e => {
    if (g.running || performance.now() < noClickUntil) return;
    const del = e.target.closest('[data-del]'); if (del) return removeAt(del.dataset.del);
    const cnt = e.target.closest('[data-count]');
    if (cnt) { const n = nodeAt(cnt.dataset.count); n.n = n.n >= 9 ? 2 : n.n + 1; sfx.tap(); return edited(); }
    if (e.target.closest('[data-act="doneloop"]')) { g.target = null; sfx.tap(); return drawProgram(); }
    const blk = e.target.closest('.blk[data-path]'); if (blk) return removeAt(blk.dataset.path);
    const lp = e.target.closest('[data-loop]');
    if (lp) { g.target = nodeAt(lp.dataset.loop); sfx.tap(); return drawProgram(); }
    if (g.target) { g.target = null; drawProgram(); }
  };

  // ── Chạy ──
  function stopRun() {
    clearTimeout(g.timer); g.timer = null; g.running = false;
    runBtn.innerHTML = `▶ ${t('run')}`; app.classList.remove('is-running');
  }
  function prepare() {
    resetBoard();
    const sim = simulate(lv, g.program);
    g.steps = sim; g.stepIdx = 0;
    bump(lv.id, 'runs');
    return sim;
  }
  function showStep(s) {
    $$('.running', progEl).forEach(e => e.classList.remove('running'));
    $$('.loop.active', progEl).forEach(e => e.classList.remove('active'));
    const el = $(`[data-path="${s.path}"]`, progEl); el && el.classList.add('running');
    if (s.loopPath) {
      const lp = $(`.loop[data-path="${s.loopPath}"]`, progEl);
      if (lp) { lp.classList.add('active'); $('.round', lp).textContent = `${s.round}/${nodeAt(s.loopPath).n}`; }
    }
    if (s.event === 'crash') {
      robot.style.setProperty('--dx', DIRS[s.cmd].dx); robot.style.setProperty('--dy', DIRS[s.cmd].dy);
      robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('bump');
      el && el.classList.add('bad');
      sfx.crash();
      return;
    }
    if (s.cmd === 'left') robot.classList.add('face-left');
    if (s.cmd === 'right') robot.classList.remove('face-left');
    placeRobot(s.x, s.y);
    robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('hop');
    if (s.event === 'collect' || s.event === 'letter') { $(`.pickup[data-k="${key(s.x, s.y)}"]`, board).classList.add('got'); sfx.collect(); }
    else sfx.move();
    if (s.event === 'letter') $$('.slots i', app)[s.spelled - 1]?.classList.add('on');
  }
  function finish() {
    stopRun();
    const sim = g.steps;
    if (sim.result === 'win') return win(sim);
    robot.classList.add('sad');
    if (sim.result === 'crash') {
      fb.className = 'feedback bad';
      const need = sim.steps[sim.steps.length - 1].need;
      if (sim.crash === 'letter') logResult('w', lv.word, false);
      if (lv.equation) logResult('m', lv.equation, false);
      const line = sim.crash === 'letter' ? t('wrongLetter', { L: (need || '').toUpperCase() }) : tr(art.current().crash[sim.crash]);
      fb.innerHTML = `${line} ${t('fixIt')}`;
      speak(line);
    } else {
      fb.className = 'feedback warn';
      const left = lv.word ? t('incompleteWord', { n: sim.remaining }) : lv.goal ? t('incompleteNum', { n: lv.goal }) : t('incomplete', { n: sim.remaining });
      if (lv.equation) logResult('m', lv.equation, false);
      fb.innerHTML = `${left} ${t('addMore')}`;
      sfx.oops();
    }
  }
  function run() {
    if (g.running) { resetBoard(); return; }
    if (!g.program.length) { sfx.oops(); toast(t('emptyProgram')); return; }
    const sim = prepare();
    g.running = true; app.classList.add('is-running');
    runBtn.innerHTML = `⏹ ${t('stop')}`;
    const tick = () => {
      if (g.stepIdx >= sim.steps.length) return finish();
      showStep(sim.steps[g.stepIdx++]);
      g.timer = setTimeout(tick, SPEED[state.speed]);
    };
    tick();
  }
  function step() {
    if (g.running) return;
    if (!g.program.length) { sfx.oops(); toast(t('emptyProgram')); return; }
    if (!g.steps || g.stepIdx >= g.steps.steps.length) prepare();
    const s = g.steps.steps[g.stepIdx++];
    if (s) showStep(s);
    if (g.stepIdx >= g.steps.steps.length) setTimeout(finish, 350);
  }

  function win(sim) {
    const stars = starsFor(lv, sim.blocks);
    robot.classList.add('happy');
    const par = parBlocks(lv);
    const rate = stars === 3 ? t('win3') : t('winMore', { n: par });
    let top = '', msg;
    if (lv.word) logResult('w', lv.word, true);
    if (lv.equation) logResult('m', lv.equation, true);
    if (lv.word) {
      const w = lv.wordInfo;
      top = `<p class="equation">${w.emoji} ${w.en.toUpperCase()}</p><p class="muted">${w.en} = ${w.vi}</p>`;
      msg = `${t('spelled', { n: sim.blocks })} ${rate}`;
      setTimeout(() => speakEn(w.en, { force: true }), 1600);
    } else if (lv.equation) {
      top = `<p class="equation">${lv.equation}</p>`;
      msg = `${t('reachedNum', { n: lv.goal, b: sim.blocks })} ${rate}`;
    } else msg = `${t('winMsg', { n: sim.blocks })} ${rate}`;
    winDialog(def, stars, sim.blocks, `${top}<p>${msg}</p>`, `${lv.equation ? lv.equation.replace('−', 'trừ') + '. ' : ''}${msg}`, resetBoard);
  }

  function hint() {
    stopSpeaking();
    g.hint = Math.min(g.hint + 1, 3);
    bump(lv.id, 'hints');
    const body = g.hint <= 2
      ? `<p class="hint-text">${tr(lv.hints[g.hint - 1])}</p>`
      : (() => {
        const ref = referenceSolution(lv);
        const part = lv.loops ? ref.slice(0, 1) : ref.slice(0, Math.ceil(ref.length / 2));
        return `<p>${t('showSolution')}:</p><p class="solution">${describe(part, t('repeat'), lv.labels)} …</p>`;
      })();
    modal(`<h2>💡 ${t('hintTitle', { n: g.hint })}</h2>${body}
      <div class="row">${g.hint < 3 ? `<button class="btn" data-m="more">${t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${t('close')}</button></div>`);
    if (g.hint <= 2) speak(tr(lv.hints[g.hint - 1]));
    $('[data-m="close"]').onclick = closeModal;
    const more = $('[data-m="more"]'); if (more) more.onclick = () => { closeModal(); hint(); };
  }

  $('.controls').onclick = e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'run') run();
    if (a === 'step') step();
    if (a === 'clear') { if (g.running) return; g.program = []; g.target = null; sfx.tap(); edited(); }
    if (a === 'speed') {
      state.speed = { slow: 'normal', normal: 'fast', fast: 'slow' }[state.speed]; save(); sfx.tap();
      e.target.closest('button').textContent = speedLabel();
    }
  };
  $('[data-act="hint"]').onclick = hint;
  $('[data-act="say"]').onclick = () => { if (!speak(tr(lv.say), { force: true })) toast(t('noVoice')); };
  const nw = $('[data-act="new"]'); if (nw) nw.onclick = () => newPuzzle(def.id);
  const sw = $('[data-act="sayword"]'); if (sw) sw.onclick = () => { if (!speakEn(lv.word, { force: true })) toast(t('noVoice')); };

  // Bàn phím: mũi tên thêm lệnh, Enter chạy, Backspace xóa khối cuối
  const onKey = e => {
    if ($('.modal-wrap') || /input|textarea/i.test(e.target.tagName)) return;
    const m = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' }[e.key];
    if (m) { e.preventDefault(); add(m); }
    else if (e.key === 'Enter') { e.preventDefault(); run(); }
    else if (e.key === 'Backspace') {
      e.preventDefault();
      const arr = g.target ? g.target.body : g.program;
      if (arr.length) removeAt(g.target ? `${g.program.indexOf(g.target)}.${arr.length - 1}` : String(arr.length - 1));
      else if (g.target) { g.target = null; drawProgram(); }
    }
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => {
    stopRun(); document.removeEventListener('keydown', onKey);
    app.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    $$('.drag-ghost').forEach(x => x.remove()); app.classList.remove('is-dragging');
  };

  drawProgram();
  setTimeout(() => (lv.word ? (speak(tr(lv.say)) || speakEn(lv.word)) : speak(tr(lv.say))), 400);
}

// ───────────────────────── Predict levels: read the program, tap where the hero stops ─────────────────────────
const predictMiss = {};

function renderPredict(def, lv) {
  const zone = zoneById(def.zone);
  const map = parseGrid(lv.grid);
  const list = levelsOfZone(def.zone);
  const num = list.indexOf(def) + 1;
  const lab = d => label(lv, d);
  const progHtml = (prog, prefix = '') => prog.map((b, i) => (b.t === 'loop'
    ? `<div class="loop" data-path="${prefix}${i}"><div class="loop-head"><span>🔁 ${t('repeat')}</span><span class="count-btn">${b.n}</span><span>${t('times')}</span><span class="round"></span></div>
        <div class="loop-body">${progHtml(b.body, `${prefix}${i}.`)}</div></div>`
    : `<span class="blk dir-${b.t}" data-path="${prefix}${i}">${lab(b.t)}</span>`)).join('');
  let busy = false, timer = null, hintN = 0;

  app.innerHTML = `${topbar({ back: `#/vung/${def.zone}`, title: `${def.zone}-${num}<span class="t-name"> · ${tr(def.title)}</span>`,
    extra: `<button class="btn icon" data-act="new" aria-label="${t('newPuzzle')}" title="${t('newPuzzle')}">🔄</button><button class="btn icon" data-act="hint" aria-label="${t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${t('listen')}">🔊</button>` })}
  <main class="level-page theme-${zone.theme}">
    <section class="stage">
      <p class="say card">${tr(lv.say)}</p>
      <div class="board-wrap">${boardHtml(lv, zone, map)}</div>
      <p class="feedback" aria-live="polite"></p>
    </section>
    <section class="editor">
      <div class="prog-head"><h2>🔮 ${t('program')}</h2><span class="pill">${t('blocks')}: ${countBlocks(lv.program)}</span></div>
      <div class="program read-only">${progHtml(lv.program)}</div>
      <p class="muted small">${t('predictTap')}</p>
    </section>
  </main>`;

  const board = $('.board'), robot = $('.robot'), fb = $('.feedback'), progEl = $('.program');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open');
  const place = (x, y) => {
    robot.style.setProperty('--x', x); robot.style.setProperty('--y', y);
    const bn = $('.bubble-num', robot); if (bn) bn.textContent = numAt(lv, x, y);
  };

  board.onclick = e => {
    const cell = e.target.closest('.cell');
    if (!cell || busy) return;
    busy = true; sfx.tap();
    $$('.picked,.truth', board).forEach(c => c.classList.remove('picked', 'truth'));
    cell.classList.add('picked');
    const [px, py] = cell.dataset.k.split(',').map(Number);
    place(map.start.x, map.start.y);
    const steps = simulate(lv, lv.program).steps;
    let i = 0;
    const tick = () => {
      $$('.running', progEl).forEach(el => el.classList.remove('running'));
      $$('.loop.active', progEl).forEach(el => el.classList.remove('active'));
      if (i >= steps.length) return done(px, py);
      const s = steps[i++];
      $(`[data-path="${s.path}"]`, progEl)?.classList.add('running');
      if (s.loopPath) { const lp = $(`.loop[data-path="${s.loopPath}"]`, progEl); if (lp) { lp.classList.add('active'); $('.round', lp).textContent = `${s.round}`; } }
      if (s.cmd === 'left') robot.classList.add('face-left');
      if (s.cmd === 'right') robot.classList.remove('face-left');
      place(s.x, s.y);
      robot.classList.remove('hop'); void robot.offsetWidth; robot.classList.add('hop');
      sfx.move();
      timer = setTimeout(tick, SPEED[state.speed]);
    };
    tick();
  };

  function done(px, py) {
    const { x, y } = lv.end;
    $$('.round', progEl).forEach(r => (r.textContent = ''));
    if (px === x && py === y) {
      const miss = predictMiss[def.id] || 0;
      predictMiss[def.id] = 0;
      if (lv.expr) logResult('m', lv.expr, true);
      const stars = Math.max(1, 3 - miss);
      robot.classList.add('happy');
      const where = lv.board === 'hundred' ? t('predictNum', { n: lv.answer }) : '';
      const eq = lv.board === 'hundred' ? `<p class="equation">${lv.start} → ${lv.answer}</p>` : '';
      winDialog(def, stars, countBlocks(lv.program), `${eq}<p>${t('predictRight')} ${where}</p>`, `${t('predictRight')} ${where}`, () => {});
      return;
    }
    predictMiss[def.id] = (predictMiss[def.id] || 0) + 1;
    if (lv.expr) logResult('m', lv.expr, false);
    $(`.cell[data-k="${key(x, y)}"]`, board).classList.add('truth');
    robot.classList.add('sad');
    fb.className = 'feedback bad';
    fb.innerHTML = `${t('predictWrong')} <button class="btn small" data-act="new2">🔄 ${t('newPuzzle')}</button>`;
    speak(t('predictWrong')); sfx.oops();
    $('[data-act="new2"]', fb).onclick = () => newPuzzle(def.id);
  }

  $('[data-act="new"]').onclick = () => newPuzzle(def.id);
  $('[data-act="say"]').onclick = () => { if (!speak(tr(lv.say), { force: true })) toast(t('noVoice')); };
  $('[data-act="hint"]').onclick = () => {
    hintN = Math.min(hintN + 1, 2); bump(def.id, 'hints');
    modal(`<h2>💡 ${t('hintTitle', { n: hintN })}</h2><p class="hint-text">${tr(lv.hints[hintN - 1])}</p>
      <div class="row">${hintN < 2 ? `<button class="btn" data-m="more">${t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${t('close')}</button></div>`);
    speak(tr(lv.hints[hintN - 1]));
    $('[data-m="close"]').onclick = closeModal;
    const more = $('[data-m="more"]'); if (more) more.onclick = () => { closeModal(); $('[data-act="hint"]').click(); };
  };
  cleanup = () => clearTimeout(timer);
  setTimeout(() => speak(tr(lv.say)), 400);
}

// ───────────────────────── Góc Ba Mẹ ─────────────────────────
function renderParent() {
  const played = Math.round(playToday().ms / 60000);
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const tog = (id, on) => `<input type="checkbox" id="${id}" ${on ? 'checked' : ''} role="switch">`;
  const offline = navigator.serviceWorker?.controller ? t('offlineReady') : ('serviceWorker' in navigator && isSecureContext ? t('offlinePrep') : t('offlineNot'));

  app.innerHTML = `${topbar({ back: '#/', title: t('parents') })}
  <main class="parent-page">
    <section class="card">
      <h2>${t('progress')}</h2>
      ${ZONES.map(z => {
        if (!z.ready) return `<div class="skill soon"><b>${tr(z.skill)}</b><small>${tr(z.name)} · ${t('comingSoon')}</small></div>`;
        const ls = levelsOfZone(z.id), st = zoneStars(z.id), mx = ls.length * 3;
        return `<details class="skill"><summary><b>${tr(z.skill)}</b><small>${tr(z.name)}</small>
          <div class="bar"><i style="width:${st / mx * 100}%"></i></div><span class="pill">★ ${st}/${mx}</span></summary>
          <table>${ls.map((l, i) => {
            const s = state.stats[l.id];
            return `<tr><td>${z.id}-${i + 1}</td><td>${tr(l.title)}</td><td>${starRow(state.stars[l.id] || 0)}</td>
              <td class="muted small">${s ? `${s.runs || 0} ${t('attempts')} · ${s.hints || 0} ${t('hintsUsed')}` : t('notStarted')}</td></tr>`;
          }).join('')}</table></details>`;
      }).join('')}
      <p class="today">⏱ ${t('today')}: <b>${played} ${t('minutes')}</b>${state.limit ? ` / ${state.limit + playToday().bonus}` : ''}</p>
    </section>

    <section class="card settings">
      <h2>${t('settings')}</h2>
      <label><span>${t('language')}</span>${sel('s-lang', [['vi', 'Tiếng Việt'], ['en', 'English']], state.lang)}</label>
      <label><span>${t('ageGroup')}</span>${sel('s-age', AGES.map(a => [a.id, `${a.label} · ${tr(a.name)}`]), state.age)}</label>
      <label><span>${t('look')}</span>${sel('s-theme', [['auto', t('lookAuto')], ...THEMES.map(th => [th.id, tr(th.name)])], state.theme)}</label>
      <label><span>${t('enUnit')}</span>${sel('s-unit', [[0, t('allUnits')], ...UNITS.map(u => [u.n, `Unit ${u.n} · ${tr(u.topic)}`])], state.enUnit)}</label>
      <label><span>${t('dailyLimit')}</span>${sel('s-limit', [[0, t('noLimit')], ...[15, 20, 30, 45, 60].map(m => [m, `${m} ${t('minutes')}`])], state.limit)}</label>
      <label class="tog"><span>${t('voiceOn')}${hasVoice() ? '' : ` <small class="muted">(${t('noVoice')})</small>`}</span>${tog('s-voice', state.voice)}</label>
      <label class="tog"><span>${t('soundOn')}</span>${tog('s-sound', state.sound)}</label>
      <label class="tog"><span>${t('unlockAll')}</span>${tog('s-unlock', state.unlockAll)}</label>
      <p class="muted small">${offline}</p>
      ${installEvt ? `<button class="btn" id="install">📲 ${t('install')}</button>` : ''}
    </section>

    <section class="card">
      <h2>${t('mistakes')} · ${esc(state.name)}</h2>
      ${mistakesHtml()}
    </section>

    <section class="card family">
      <h2>${t('family')} · ${esc(acct.user.username)}</h2>
      <ul class="kid-list">${acct.kids.map(k => `<li>${art.hero('mini', characterById(k.hero))}<b>${esc(k.name)}</b>
        ${k.hasPin ? '<span class="pill">🔒</span>' : ''}
        <a class="btn small" href="#/be/${k.id}">${t('editKid')}</a>
        <button class="btn ghost small danger" data-del-kid="${k.id}">${t('deleteKid')}</button></li>`).join('')}</ul>
      <a class="btn" href="#/be-moi">＋ ${t('addKid')}</a>
      <p class="muted small">${acct.pending ? '⏳ ' + t('syncPending') : '☁️ ' + t('syncOk')}</p>
      <form class="pw-form row"><input id="newpw" type="password" autocomplete="new-password" placeholder="${t('newPassword')}" aria-label="${t('newPassword')}">
        <button class="btn small">${t('changePassword')}</button></form>
      <button class="btn ghost" data-act="logout">${t('logout')}</button>
    </section>

    <section class="card">
      <h2>${t('aboutTitle')}</h2>
      <p>${t('about')}</p>
      <button class="btn ghost danger" id="reset">${t('resetAll')}</button>
    </section>
  </main>`;

  const on = (id, fn) => { $('#' + id).onchange = e => { fn(e.target); save(); route(); }; };
  on('s-lang', el => state.lang = el.value);
  on('s-age', el => state.age = el.value);
  on('s-theme', el => state.theme = el.value);
  on('s-limit', el => state.limit = +el.value);
  on('s-unit', el => state.enUnit = +el.value);
  on('s-voice', el => state.voice = el.checked);
  on('s-sound', el => state.sound = el.checked);
  on('s-unlock', el => state.unlockAll = el.checked);
  const ins = $('#install'); if (ins) ins.onclick = async () => { installEvt.prompt(); installEvt = null; };
  $('#reset').onclick = async () => {
    if (!confirm(t('resetConfirm', { name: state.name }))) return;
    resetProgress();
    try { await resetKidOnServer(); } catch (e) { toast(errText(e)); }
    route();
  };
  $$('[data-del-kid]').forEach(b => b.onclick = async () => {
    const k = acct.kids.find(x => x.id === +b.dataset.delKid);
    if (!confirm(t('deleteConfirm', { name: k.name }))) return;
    try { await deleteKid(k.id); sfx.trash(); route(); } catch (e) { toast(errText(e)); }
  });
  $('.pw-form').onsubmit = async e => {
    e.preventDefault();
    const pw = $('#newpw').value;
    try { if (pw.length < 8) throw { code: 'bad_password' }; await changePassword(pw); $('#newpw').value = ''; toast(t('passwordChanged')); }
    catch (err) { toast(errText(err)); }
  };
  $('.family [data-act="logout"]').onclick = () => requireLogout();
}

function mistakesHtml() {
  const top = (book, fmt) => Object.entries(book || {}).filter(([, v]) => v[1] > 0).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8)
    .map(([k, v]) => `<li><b>${fmt(k)}</b> <span class="muted small">✗ ${v[1]} · ✓ ${v[0]}</span></li>`).join('');
  const words = top(state.log.w, k => esc(k)), sums = top(state.log.m, k => esc(k));
  if (!words && !sums) return `<p class="muted">${t('mistakesNone')}</p>`;
  return `${words ? `<h3>🔤 ${t('mWords')}</h3><ul class="miss">${words}</ul>` : ''}${sums ? `<h3>🔢 ${t('mSums')}</h3><ul class="miss">${sums}</ul>` : ''}`;
}

// ───────────────────────── Giờ chơi mỗi ngày ─────────────────────────
const TICK = 10000;
setInterval(() => {
  if (document.hidden || !state.setup || location.hash.startsWith('#/ba-me')) return;
  addPlay(TICK);
  if (minutesLeft() <= 0 && !$('.time-up')) timeUp();
}, TICK);

function timeUp() {
  if (cleanup) { cleanup(); cleanup = null; }
  stopSpeaking();
  modal(`<div class="time-up">${art.hero('sleepy')}<h2>${t('timeUp')}</h2><p>${t('timeUpMsg')}</p>
    <button class="btn ghost" id="more15">🔒 ${t('parentMore')}</button></div>`, { cls: 'locked' });
  speak(t('timeUpMsg'));
  $('#more15').onclick = () => parentGate(() => { addBonus(15); route(); }, timeUp);
}

// ───────────────────────── Ngoại tuyến & cài ứng dụng ─────────────────────────
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* vẫn chơi được khi có mạng */ });
}

window.addEventListener('hashchange', route);
init().finally(route);
