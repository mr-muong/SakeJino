// Lưu tiến độ và cài đặt ngay trên máy (localStorage). Không gửi đi đâu cả.
const KEY = 'dkp.v1';

const DEFAULTS = {
  setup: false,          // đã qua màn chào hỏi lần đầu chưa
  name: '',
  lang: 'vi',            // 'vi' | 'en'
  age: 'choi',           // mam | choi | la | cay | teen -> picks the look
  hero: 'bip',           // bip | rex | shark (characters.js)
  enUnit: 0,             // English unit studied at school (words.js), 0 = all
  theme: 'auto',         // 'auto' = theo tuổi, hoặc chọn riêng
  voice: true,
  sound: true,
  speed: 'normal',       // slow | normal | fast
  limit: 0,              // phút chơi mỗi ngày, 0 = không giới hạn
  unlockAll: false,
  stars: {},             // { '1-1': 3 }
  best: {},              // số khối ít nhất đã dùng
  stats: {},             // { '1-1': { runs, hints } }
  play: { date: '', ms: 0, bonus: 0 },
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...structuredClone(DEFAULTS), ...raw, play: { ...DEFAULTS.play, ...(raw.play || {}) } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ đầy hoặc chế độ riêng tư */ }
}

export function resetProgress() {
  state.stars = {}; state.best = {}; state.stats = {};
  save();
}

export function recordWin(id, stars, blocks) {
  state.stars[id] = Math.max(state.stars[id] || 0, stars);
  state.best[id] = Math.min(state.best[id] ?? Infinity, blocks);
  save();
}

export function bump(id, field) {
  const s = state.stats[id] || (state.stats[id] = { runs: 0, hints: 0 });
  s[field] = (s[field] || 0) + 1;
  save();
}

export const totalStars = () => Object.values(state.stars).reduce((a, b) => a + b, 0);

// ── Giờ chơi mỗi ngày ──
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD theo giờ máy

export function playToday() {
  if (state.play.date !== today()) { state.play = { date: today(), ms: 0, bonus: 0 }; save(); }
  return state.play;
}

export function addPlay(ms) { playToday().ms += ms; save(); }

export function minutesLeft() {
  if (!state.limit) return Infinity;
  const p = playToday();
  return state.limit + p.bonus - p.ms / 60000;
}

export function addBonus(min) { playToday().bonus += min; save(); }
