// Merge a kid's progress from two places (server copy + a device that played offline).
// Progress never goes backwards: best stars, fewest blocks, largest counters win.
// Settings follow whichever side changed them last (settingsAt).
const SETTINGS = ['lang', 'age', 'theme', 'voice', 'sound', 'speed', 'limit', 'enUnit', 'hero', 'name', 'unlockAll', 'grade', 'examStop'];
const MAX_KEYS = 500;

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const num = v => (Number.isFinite(v) ? v : 0);

function mergeMap(a, b, pick) {
  const out = { ...obj(a) };
  for (const [k, v] of Object.entries(obj(b)).slice(0, MAX_KEYS)) out[k] = k in out ? pick(out[k], v) : v;
  return out;
}

const maxNum = (x, y) => Math.max(num(x), num(y));
const minNum = (x, y) => { const v = [num(x), num(y)].filter(n => n > 0); return v.length ? Math.min(...v) : 0; };
const maxFields = (x, y) => mergeMap(x, y, maxNum);
const maxPair = (x, y) => [maxNum(x?.[0], y?.[0]), maxNum(x?.[1], y?.[1])];

export function mergeProgress(server, client) {
  const s = obj(server), c = obj(client);
  const out = { ...s };
  const clientNewer = num(c.settingsAt) >= num(s.settingsAt);
  for (const k of SETTINGS) {
    if (clientNewer ? k in c : !(k in s) && k in c) out[k] = c[k];
  }
  out.settingsAt = Math.max(num(s.settingsAt), num(c.settingsAt));
  out.stars = mergeMap(s.stars, c.stars, maxNum);
  out.best = mergeMap(s.best, c.best, minNum);
  out.stats = mergeMap(s.stats, c.stats, maxFields);
  out.skipped = mergeMap(s.skipped, c.skipped, maxNum);
  // Tests: the newest attempt's details, the best score and the most tries of both copies
  out.exams = mergeMap(s.exams, c.exams, (x, y) => {
    const a = obj(x), b = obj(y), newer = num(b.at) > num(a.at) ? b : a;
    return { ...newer, best: maxNum(a.best, b.best), tries: maxNum(a.tries, b.tries) };
  });
  const sp = obj(s.play), cp = obj(c.play);
  out.play = sp.date === cp.date
    ? { date: sp.date || '', ms: maxNum(sp.ms, cp.ms), bonus: maxNum(sp.bonus, cp.bonus) }
    : (String(cp.date || '') > String(sp.date || '') ? cp : sp);
  const sl = obj(s.log), cl = obj(c.log);
  out.log = { w: mergeMap(sl.w, cl.w, maxPair), m: mergeMap(sl.m, cl.m, maxPair), v: mergeMap(sl.v, cl.v, maxPair) };
  // Levels the kid designed: union by id; the newer copy (or a deleted mark) wins. At most 40 kept.
  const byId = new Map();
  for (const it of [...(Array.isArray(s.custom) ? s.custom : []), ...(Array.isArray(c.custom) ? c.custom : [])]) {
    if (!it || typeof it !== 'object' || !Number.isFinite(it.id)) continue;
    const old = byId.get(it.id);
    if (!old || num(it.at) > num(old.at) || (it.deleted && !old.deleted)) byId.set(it.id, it);
  }
  out.custom = [...byId.values()].sort((a, b) => a.id - b.id).slice(-40);
  return out;
}
