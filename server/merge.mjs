// Merge a kid's progress from two places (server copy + a device that played offline).
// Progress never goes backwards: best stars, fewest blocks, largest counters win.
// Settings follow whichever side changed them last (settingsAt).
const SETTINGS = ['lang', 'age', 'theme', 'mode', 'voice', 'sound', 'speed', 'limit', 'enUnit', 'hero', 'name', 'unlockAll', 'grade', 'examStop', 'boardOff'];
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
  // A time ahead of the server clock (a device clock set ahead, old test data) would win every sync: it counts as 0
  const late = Date.now() + 60_000, at = x => (num(x) > late ? 0 : num(x));
  const cAt = at(c.settingsAt), sAt = at(s.settingsAt);
  const clientNewer = cAt >= sAt;
  for (const k of SETTINGS) {
    if (clientNewer ? k in c : !(k in s) && k in c) out[k] = c[k];
  }
  out.settingsAt = Math.max(sAt, cAt);
  out.stars = mergeMap(s.stars, c.stars, maxNum);
  out.best = mergeMap(s.best, c.best, minNum);
  out.stats = mergeMap(s.stats, c.stats, maxFields);
  out.skipped = mergeMap(s.skipped, c.skipped, maxNum);
  // Tests: the newest attempt's details, the best score (and its time), the most tries, the last attempts of both copies
  out.exams = mergeMap(s.exams, c.exams, (x, y) => {
    const a = obj(x), b = obj(y), newer = num(b.at) > num(a.at) ? b : a;
    const top = num(b.best) > num(a.best) || (num(b.best) === num(a.best) && minNum(b.bestSec, a.bestSec) === num(b.bestSec)) ? b : a;
    // The same attempt (same `at`) on both sides: the one a parent marked last wins (markedAt, set when written answers
    // are marked later in the Parents' Corner; a time ahead of the server clock counts as 0, the same rule as settingsAt).
    // Neither marked: the client's, as before.
    const markAt = h => (num(h.markedAt) > late ? 0 : num(h.markedAt));
    const hist = new Map();
    for (const h of [...(Array.isArray(a.hist) ? a.hist : []), ...(Array.isArray(b.hist) ? b.hist : [])]) {
      if (!h || !Number.isFinite(h.at)) continue;
      const old = hist.get(h.at);
      const mine = h.markedAt != null && markAt(h) !== h.markedAt ? { ...h, markedAt: markAt(h) } : h;
      if (!old || markAt(mine) >= markAt(old)) hist.set(h.at, mine);
    }
    const list = [...hist.values()].sort((p, q) => q.at - p.at).slice(0, 3);
    // a later marking can raise a score: best is the highest of both records and of every kept attempt, never lower
    const best = Math.max(maxNum(a.best, b.best), ...list.map(h => num(h.score)));
    const bestH = list.find(h => num(h.score) === best && best > maxNum(a.best, b.best));
    // every attempt [at, score] of both copies (a later marking: the higher score)
    const runs = new Map();
    for (const r of [...(Array.isArray(a.runs) ? a.runs : []), ...(Array.isArray(b.runs) ? b.runs : [])]) {
      if (Array.isArray(r) && Number.isFinite(r[0]) && Number.isFinite(r[1])) runs.set(r[0], Math.max(r[1], runs.get(r[0]) ?? -1));
    }
    const seenMark = Math.max(at(a.seenMark), at(b.seenMark));   // the newest marking the kid has looked at
    return { ...newer, ...(seenMark ? { seenMark } : {}), best, bestSec: bestH ? bestH.sec : top.bestSec ?? newer.bestSec, tries: maxNum(a.tries, b.tries),
      ...(list.length ? { last: num(list[0].score) } : {}), hist: list,
      ...(runs.size ? { runs: [...runs].sort((p, q) => q[0] - p[0]).slice(0, 40) } : {}) };
  });
  const sp = obj(s.play), cp = obj(c.play);
  out.play = sp.date === cp.date
    ? { date: sp.date || '', ms: maxNum(sp.ms, cp.ms), bonus: maxNum(sp.bonus, cp.bonus), wins: maxNum(sp.wins, cp.wins) }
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
  // Collectible cards (THIET-KE-SUU-TAP.md): every card of both copies, the first time it was got
  out.cards = mergeMap(s.cards, c.cards, (x, y) => (num(obj(y).at) && num(obj(y).at) < num(obj(x).at) ? y : x));
  out.cardsInit = maxNum(s.cardsInit, c.cardsInit);
  out.gameWins = mergeMap(s.gameWins, c.gameWins, (x, y) => [...new Set([...(Array.isArray(x) ? x : []), ...(Array.isArray(y) ? y : [])])].slice(-15));
  // Turning cube times: the best of both, the newest 10 runs of both copies
  out.cubeTimes = mergeMap(s.cubeTimes, c.cubeTimes, (x, y) => {
    const runs = new Map();
    for (const r of [x, y].flatMap(v => (Array.isArray(obj(v).runs) ? v.runs : []))) if (Array.isArray(r) && Number.isFinite(r[0]) && Number.isFinite(r[1])) runs.set(r[0], r[1]);
    return { best: minNum(obj(x).best, obj(y).best), n: Math.max(maxNum(obj(x).n, obj(y).n), runs.size), runs: [...runs].sort((p, q) => q[0] - p[0]).slice(0, 10) };
  });
  out.chests = [...new Set([...(Array.isArray(s.chests) ? s.chests : []), ...(Array.isArray(c.chests) ? c.chests : [])])]
    .filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-60);
  // The parents' gifts: one per id, the copy changed last (a deleted one stays as a mark so it does not come back)
  const gifts = new Map();
  for (const g of [...(Array.isArray(s.gifts) ? s.gifts : []), ...(Array.isArray(c.gifts) ? c.gifts : [])]) {
    if (!g || typeof g !== 'object' || !Number.isFinite(g.id)) continue;
    const old = gifts.get(g.id);
    if (!old || at(g.at) > at(old.at)) gifts.set(g.id, g);
  }
  out.gifts = [...gifts.values()].sort((a, b) => a.id - b.id).slice(-40);
  // Trophies of competition seasons (server/seasons.mjs writes them): one per season
  const tro = new Map();
  for (const x of [...(Array.isArray(s.trophies) ? s.trophies : []), ...(Array.isArray(c.trophies) ? c.trophies : [])]) {
    if (x && typeof x === 'object' && Number.isFinite(x.season) && !tro.has(x.season)) tro.set(x.season, x);
  }
  if (tro.size) out.trophies = [...tro.values()].sort((a, b) => num(a.at) - num(b.at)).slice(-50);
  return out;
}
