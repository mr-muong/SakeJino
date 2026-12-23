// State of the kid who is playing now. Kept in localStorage per kid (works offline) and
// synced to the server by account.js (setSaver). Before a kid is chosen, only the device language is kept.
const LEGACY = 'dkp.v1';          // progress saved before accounts existed
const DEVICE = 'dkp.device';      // { lang } for login / kid picker screens
const kidKey = id => `dkp.kid.${id}`;

const DEFAULTS = {
  setup: false,          // true while a kid is selected
  name: '',
  lang: 'vi',            // 'vi' | 'en'
  age: 'choi',           // mam | choi | la | cay | teen -> picks the look
  hero: 'bip',           // bip | rex | shark (characters.js)
  grade: 2,              // school grade for door 1 "Học mà chơi" (school/index.js)
  enUnit: 0,             // English unit studied at school (words.js), 0 = all
  theme: 'auto',         // 'auto' = follow age, or a fixed look
  mode: 'light',         // light | dark | auto (follow the device): night colours over any look
  voice: true,
  sound: true,
  speed: 'normal',       // slow | normal | fast
  limit: 0,              // minutes per day, 0 = no limit
  unlockAll: false,
  stars: {},             // { '1-1': 3 }
  best: {},              // fewest blocks used
  stats: {},             // { '1-1': { runs, hints } }
  log: { w: {}, m: {}, v: {} }, // English words / maths: { key: [right, wrong] }
  skipped: {},           // { '9-3': 1 } coding levels the kid chose to skip for now (still open, no stars)
  exams: {},             // door 1 tests: { 'h2-toan-k1-gk': { best, bestSec, last, sec, tries, at, name, miss, hist: [last 3 attempts] } } (school/exam.js)
  examStop: true,        // tests: time-up hands the test in (parents can turn it off)
  boardOff: false,       // true = keep this kid off the shared test board of all families (server/api.mjs /api/board)
  custom: [],            // levels the kid designed (zone 6): [{ id, grid, from, stars, at, deleted? }]
  play: { date: '', ms: 0, bonus: 0, wins: 0 }, // wins = lessons / levels won today
  cards: {},             // collectible cards (js/cards.js): { '<set>.<card>': { at, src } }
  gameWins: {},          // { '<game kind>': [ids of lessons / levels won with it] } -> bronze / silver / gold
  chests: [],            // days the daily chest was opened ('YYYY-MM-DD', last 60)
  cubeTimes: {},         // turning cube against the clock (js/talent/cube-race.js): { '3': { best: ms, n, runs: [[at, ms]] }, 'r3': real cube }
  cardsInit: 0,          // 1 once the progress made before the book gave its cards (js/cards.js backfillCards)
  gifts: [],             // real gifts the parents promise (js/gifts.js): [{ id, name, photo, goal, from, until, status, at, … }]
  settingsAt: 0,         // when a setting last changed (sync keeps the newest)
};
const SETTINGS = ['lang', 'age', 'theme', 'mode', 'voice', 'sound', 'speed', 'limit', 'enUnit', 'hero', 'unlockAll', 'grade', 'examStop', 'boardOff'];

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or private mode */ } };

export const state = structuredClone(DEFAULTS);
state.lang = read(DEVICE, {}).lang || 'vi';

let current = null;       // kid id
let saver = null;         // called after each save (account sync)
let lastSettings = '';
const settingsOf = () => JSON.stringify(SETTINGS.map(k => state[k]));

export function setSaver(fn) { saver = fn; }
// 'view as a kid' (admin): play as the kid, nothing is kept on this device or sent
let dry = false;
export const setDry = v => { dry = !!v; };
export const currentKid = () => current;

// Switch to a kid. `data` is that kid's progress (from the server or the local copy).
export function useKid(id, data = {}, name = '') {
  const lang = state.lang;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, structuredClone(DEFAULTS), { lang }, data, { setup: true, name: name || data.name || '' });
  state.log = { w: {}, m: {}, v: {}, ...(data.log || {}) };
  state.play = { ...DEFAULTS.play, ...(data.play || {}) };
  current = id;
  lastSettings = settingsOf();
}

export function noKid() {
  const lang = state.lang;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, structuredClone(DEFAULTS), { lang });
  current = null;
}

// Take in the server copy (it may hold stars or settings from another device).
// Settings only when the server's are newer. Returns true if anything changed.
const PROFILE = ['age', 'grade'];
export function adopt(data) {
  if (!data || typeof data !== 'object') return false;
  const before = JSON.stringify(kidData());
  for (const k of ['stars', 'best', 'stats', 'log', 'play', 'custom', 'skipped', 'exams', 'cards', 'gameWins', 'chests', 'gifts', 'cardsInit', 'trophies', 'cubeTimes']) if (data[k] != null) state[k] = data[k];
  // a local settings time ahead of this device's clock (old data, a clock that was set back) must not block the server's
  if ((state.settingsAt || 0) > Date.now() + 60_000) state.settingsAt = 0;
  if ((data.settingsAt || 0) > (state.settingsAt || 0)) {
    for (const k of SETTINGS) if (k in data) state[k] = data[k];
    state.settingsAt = data.settingsAt;
    lastSettings = settingsOf();
  }
  // age and grade belong to the kid's profile: the server copy always carries the profile's values
  for (const k of PROFILE) if (data[k] != null) state[k] = data[k];
  return JSON.stringify(kidData()) !== before;
}

// Progress blob sent to the server (everything except screen flags).
export function kidData() {
  const { setup, ...rest } = state;
  return structuredClone(rest);
}

// Local copy of each kid: { data, dirty } (dirty = not yet on the server)
export const localKid = id => read(kidKey(id), null);
export const storeKid = (id, data, dirty) => write(kidKey(id), { data, dirty });
export function forgetKids() {
  for (const k of Object.keys(localStorage)) if (k.startsWith('dkp.kid.')) localStorage.removeItem(k);
}

export function save() {
  write(DEVICE, { lang: state.lang });
  if (current == null || dry) return;
  const now = settingsOf();
  if (now !== lastSettings) { state.settingsAt = Date.now(); lastSettings = now; }
  storeKid(current, kidData(), true);
  if (saver) saver();
}

// Progress from before accounts existed, to hand over to the first kid profile.
export function legacyProgress() {
  const old = read(LEGACY, null);
  if (!old || !old.stars || !Object.keys(old.stars).length) return null;
  const { setup, ...rest } = old;
  return rest;
}
export const clearLegacy = () => localStorage.removeItem(LEGACY);

export function resetProgress() {
  state.stars = {}; state.best = {}; state.stats = {}; state.skipped = {}; state.exams = {}; state.log = { w: {}, m: {}, v: {} };
  state.cards = {}; state.gameWins = {}; state.chests = []; state.cubeTimes = {};   // the parents' gifts stay
  save();
}

// Count right / wrong answers per English word ('w') or maths question ('m') for the parents' report.
export function logResult(kind, key, right) {
  if (!key) return;
  const book = state.log[kind] || (state.log[kind] = {});
  const e = book[key] || (book[key] = [0, 0]);
  e[right ? 0 : 1]++;
  const keys = Object.keys(book);
  if (keys.length > 300) delete book[keys[0]];
  save();
}

// Called after every win (js/cards.js gives the collectible cards): fn(id, stars, starsBefore)
const winHooks = [];
export const onWin = fn => winHooks.push(fn);

export function recordWin(id, stars, blocks) {
  const before = state.stars[id] || 0;
  // today's mission (home.js): a new lesson / level, or more stars than before; replaying a ★★★ one does not count
  if (stars > before) playToday().wins = (state.play.wins || 0) + 1;
  state.stars[id] = Math.max(before, stars);
  state.best[id] = Math.min(state.best[id] ?? Infinity, blocks);
  save();
  for (const fn of winHooks) { try { fn(id, stars, before); } catch (e) { console.error(e); } }
}

export function skipLevel(id) {
  (state.skipped || (state.skipped = {}))[id] = 1;
  save();
}

export function bump(id, field) {
  const s = state.stats[id] || (state.stats[id] = { runs: 0, hints: 0 });
  s[field] = (s[field] || 0) + 1;
  save();
}

// Which star ids still count (app.js sets it: removed levels keep their stars in the data but no longer count)
let starOk = () => true;
export const setStarFilter = f => { starOk = f; };
export const totalStars = () => Object.entries(state.stars).filter(([id]) => starOk(id)).reduce((a, [, v]) => a + v, 0);

// ── Giờ chơi mỗi ngày ──
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD theo giờ máy

export function playToday() {
  if (state.play.date !== today()) { state.play = { date: today(), ms: 0, bonus: 0, wins: 0 }; save(); }
  return state.play;
}

export function addPlay(ms) { playToday().ms += ms; save(); }

export function minutesLeft() {
  if (!state.limit) return Infinity;
  const p = playToday();
  return state.limit + p.bonus - p.ms / 60000;
}

export function addBonus(min) { playToday().bonus += min; save(); }
