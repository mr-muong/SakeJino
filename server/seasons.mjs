// Competition seasons (THIET-KE-SUU-TAP.md section 7). The admin makes a season (name, dates, grades, 3 prizes with a
// picture, how to collect a prize); every child of those grades is ranked on a public board of their grade by
//   season points = test points (each test's FIRST attempt inside the season: score × 10)
//                 + card points (new cards got inside the season: common 5, rare 15, precious 30; a whole set +50)
// The server works the points out from the child's progress itself and checks the cards (one chest card a day, one card
// per source, a card that exists, a test card needs a medal). After the end the board stops moving (only what happened
// inside the season counts); the admin looks at the top children, may leave out a test, and publishes: the top 3 of each
// grade get a trophy in their progress (data.trophies) and their family sees the congratulations and the note.
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
// the card list of the site: next to the server in the repo (../js), or in the site folder on the mini PC (../site/js)
const setsUrl = ['../js/cards-data.js', '../site/js/cards-data.js'].map(p => new URL(p, import.meta.url)).find(u => existsSync(u));
if (!setsUrl) throw new Error('cards-data.js not found next to the server (../js or ../site/js)');
const { SETS } = await import(setsUrl.href);
import { mergeProgress } from './merge.mjs';

const RARE_PTS = [5, 15, 30], SET_BONUS = 50, TOP = 3, SHOW = 10;
const SRC = /^(chest:\d{4}-\d{2}-\d{2}|(topic|topic3|review):h\d+-\w+-\d+|exam:[\w-]{1,40}|(zone|zone3):\d+|art:\d+|cube:(belt[1-8]|star[1-8]|time[2-7]|fast[35])|game:[\w-]{1,20})$/;
const MAX_IMG = 900 * 1024;
const RARITY = new Map();          // '<set>.<card>' -> rarity
const SET_KEYS = new Map();        // set id -> its card keys
for (const s of SETS) {
  SET_KEYS.set(s.id, s.cards.map(c => `${s.id}.${c[0]}`));
  for (const c of s.cards) RARITY.set(`${s.id}.${c[0]}`, c[2]);
}
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const day = ms => new Date(ms).toISOString().slice(0, 10);

// One child's season points from the progress (pure: tools/kiem-tra-api.mjs checks it)
export function seasonScore(data, { start, end }, excluded = []) {
  const d = obj(data), inside = at => Number.isFinite(at) && at >= start && at <= end;
  const tests = [];
  for (const [id, r0] of Object.entries(obj(d.exams)).slice(0, 400)) {
    const r = obj(r0);
    if (!r.name || excluded.includes(id)) continue;
    const runs = (Array.isArray(r.runs) ? r.runs : (Array.isArray(r.hist) ? r.hist : []).map(h => [h?.at, h?.score]))
      .filter(x => Array.isArray(x) && inside(x[0]) && Number.isFinite(x[1]));
    if (!runs.length) continue;
    const first = runs.reduce((a, b) => (b[0] < a[0] ? b : a));
    const score = Math.max(0, Math.min(10, first[1]));
    tests.push({ id, name: String(r.name).slice(0, 60), score, at: first[0], pts: Math.round(score * 10), marked: (r.hist || []).some(h => h && h.at === first[0] && h.markedAt) });
  }
  // cards: inside the season, not given for old work, a real card, a known source, one card per source
  const exams = obj(d.exams), seenSrc = new Set(), cards = [];
  let bad = 0;
  const all = Object.entries(obj(d.cards)).map(([k, v]) => [k, obj(v)]).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  for (const [key, v] of all) {
    if (v.old || !inside(v.at)) continue;
    const src = String(v.src || ''), game = /^game\.[\w-]{1,20}$/.test(key);
    const ok = (RARITY.has(key) || game) && SRC.test(src) && !seenSrc.has(src)
      && (!src.startsWith('chest:') || (src.slice(6) >= day(start - 86400000) && src.slice(6) <= day(end + 86400000)))
      && (!src.startsWith('exam:') || (obj(exams[src.slice(5)]).best || 0) >= 5)
      && (!game || src === `game:${key.slice(5)}`);
    if (!ok) { bad++; continue; }
    seenSrc.add(src);
    cards.push({ key, at: v.at, pts: RARE_PTS[game ? 0 : RARITY.get(key)] || 5 });
  }
  // a set completed inside the season (its last card is one of this season's good cards)
  const got = new Map(cards.map(c => [c.key, c]));
  const owned = obj(d.cards);
  let sets = 0;
  for (const [, keys] of SET_KEYS) {
    if (!keys.every(k => owned[k])) continue;
    const last = keys.reduce((a, k) => ((obj(owned[k]).at || 0) > (obj(owned[a]).at || 0) ? k : a), keys[0]);
    if (got.has(last)) sets++;
  }
  const testPts = tests.reduce((a, x) => a + x.pts, 0), cardPts = cards.reduce((a, x) => a + x.pts, 0) + sets * SET_BONUS;
  const lastAt = Math.max(0, ...tests.map(x => x.at), ...cards.map(x => x.at));
  return { points: testPts + cardPts, testPts, cardPts, tests, cards: cards.length, sets, bad, lastAt };
}
const rank = rows => rows.sort((a, b) => b.points - a.points || b.tests.length - a.tests.length || a.lastAt - b.lastAt || a.kid - b.kid)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export function createSeasons({ db, dataDir, now, auth, admin, fail, body }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS seasons (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, start INTEGER NOT NULL, end INTEGER NOT NULL, grades TEXT NOT NULL DEFAULT '',
      prizes TEXT NOT NULL DEFAULT '[]', note TEXT NOT NULL DEFAULT '', excluded TEXT NOT NULL DEFAULT '{}',
      results TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL
    );
  `);
  const dir = dataDir ? join(dataDir, 'seasons') : null;
  if (dir) mkdirSync(dir, { recursive: true });
  const img = (id, place) => join(dir, `${id}-${place}.jpg`);
  const st = sql => db.prepare(sql);
  const q = {
    all: st('SELECT * FROM seasons ORDER BY start DESC'),
    one: st('SELECT * FROM seasons WHERE id = ?'),
    add: st('INSERT INTO seasons (name, start, end, grades, prizes, note, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    put: st('UPDATE seasons SET name = ?, start = ?, end = ?, grades = ?, prizes = ?, note = ?, updated = ? WHERE id = ?'),
    excl: st('UPDATE seasons SET excluded = ?, updated = ? WHERE id = ?'),
    pub: st('UPDATE seasons SET results = ?, published = ?, updated = ? WHERE id = ?'),
    drop: st('DELETE FROM seasons WHERE id = ?'),
    kids: st('SELECT k.id, k.family_id, k.name, k.grade, k.data, f.role, f.username, f.locked FROM kids k JOIN families f ON f.id = k.family_id'),
    famKids: st('SELECT id, name, grade FROM kids WHERE family_id = ?'),
    kid: st('SELECT id, data FROM kids WHERE id = ?'),
    saveKid: st('UPDATE kids SET data = ?, updated = ? WHERE id = ?'),
  };
  const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const gradesOf = s => String(s.grades || '').split(',').map(Number).filter(Number.isInteger);
  const statusOf = (s, t = now()) => (s.published ? 'done' : t < s.start ? 'soon' : t <= s.end ? 'live' : 'ended');
  const prizesOf = s => parse(s.prizes, []).slice(0, TOP).map((p, i) => ({ place: i + 1, name: text(p?.name, 80),
    img: dir && existsSync(img(s.id, i + 1)) ? `/api/season-img/${s.id}/${i + 1}?v=${p?.v || 0}` : '' }));

  // the boards of a season, by grade (cached 30 s; an ended season moves no more, so longer)
  const cache = new Map();
  function boards(s) {
    const c = cache.get(s.id), t = now();
    if (c && t - c.at < (statusOf(s, t) === 'live' ? 30000 : 300000) && c.updated === s.updated) return c.byGrade;
    const grades = gradesOf(s), excl = parse(s.excluded, {});
    const byGrade = new Map();
    for (const k of q.kids.all()) {
      if (k.role === 'admin' || k.locked) continue;
      if (grades.length && !grades.includes(k.grade)) continue;
      const d = parse(k.data, {});
      if (d.boardOff === true) continue;
      const sc = seasonScore(d, s, excl[k.id] || []);
      if (!sc.points) continue;
      const list = byGrade.get(k.grade) || byGrade.set(k.grade, []).get(k.grade);
      list.push({ kid: k.id, family: k.family_id, user: k.username, name: String(k.name).slice(0, 24), grade: k.grade, ...sc });
    }
    for (const [g, list] of byGrade) byGrade.set(g, rank(list));
    cache.set(s.id, { at: t, updated: s.updated, byGrade });
    return byGrade;
  }
  // the season a family sees: running, then ended (waiting for the results), then published in the last 30 days, then coming
  function current() {
    const t = now(), all = q.all.all();
    return all.find(s => statusOf(s, t) === 'live') || all.find(s => statusOf(s, t) === 'ended')
      || all.find(s => s.published && t - s.published < 30 * 86400000) || all.filter(s => statusOf(s, t) === 'soon').sort((a, b) => a.start - b.start)[0] || null;
  }
  function familyView(s, fam) {
    const status = statusOf(s), b = boards(s), grades = gradesOf(s);
    const mine = q.famKids.all(fam).filter(k => !grades.length || grades.includes(k.grade));
    const results = s.published ? parse(s.results, {}) : null;
    const pub = r => ({ rank: r.rank, name: r.name, points: r.points, mine: r.family === fam, ...(r.family === fam ? { kid: r.kid } : {}) });
    return {
      id: s.id, name: s.name, start: s.start, end: s.end, status, grades, prizes: prizesOf(s),
      kids: mine.map(k => { const r = (b.get(k.grade) || []).find(x => x.kid === k.id);
        return { kid: k.id, name: k.name, grade: k.grade, rank: r?.rank || 0, points: r?.points || 0, testPts: r?.testPts || 0, cardPts: r?.cardPts || 0, tests: r?.tests.length || 0, cards: r?.cards || 0 }; }),
      boards: Object.fromEntries([...new Set(mine.map(k => k.grade))].map(g => [g, (b.get(g) || []).slice(0, SHOW).map(pub)])),
      ...(results ? { winners: Object.fromEntries(Object.entries(results).filter(([g]) => mine.some(k => String(k.grade) === g))
        .map(([g, list]) => [g, list.map(w => ({ place: w.place, name: w.name, points: w.points, mine: w.family === fam }))])) } : {}),
      ...(results && Object.values(results).flat().some(w => w.family === fam) ? { note: s.note,
        won: Object.values(results).flat().filter(w => w.family === fam).map(w => ({ kid: w.kid, name: w.name, place: w.place, prize: prizesOf(s)[w.place - 1]?.name || '' })) } : {}),
    };
  }
  function adminView(s) {
    return { id: s.id, name: s.name, start: s.start, end: s.end, grades: gradesOf(s), status: statusOf(s), note: s.note, prizes: prizesOf(s),
      published: s.published, kids: [...boards(s).values()].reduce((a, l) => a + l.length, 0) };
  }
  // the winners: the top 3 of each grade get a trophy in their progress
  function publish(s) {
    const results = {};
    for (const [g, list] of boards(s)) results[g] = list.slice(0, TOP).map(r => ({ place: r.rank, kid: r.kid, family: r.family, name: r.name, points: r.points }));
    const t = now();
    for (const w of Object.values(results).flat()) {
      const k = q.kid.get(w.kid); if (!k) continue;
      const d = parse(k.data, {});
      const trophy = { season: s.id, name: s.name, place: w.place, prize: prizesOf(s)[w.place - 1]?.name || '', at: t };
      q.saveKid.run(JSON.stringify(mergeProgress(d, { trophies: [trophy] })), t, k.id);
    }
    q.pub.run(JSON.stringify(results), t, t, s.id);
    return results;
  }
  function readSeason(b, old) {
    const name = text(b.name, 60); if (!name) fail(400, 'bad_name');
    const start = Number(b.start), end = Number(b.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 120 * 86400000) fail(400, 'bad_dates');
    const grades = (Array.isArray(b.grades) ? b.grades : []).map(Number).filter(g => Number.isInteger(g) && g >= 0 && g <= 13);
    const oldP = old ? parse(old.prizes, []) : [];
    const prizes = Array.from({ length: TOP }, (_, i) => ({ name: text(b.prizes?.[i]?.name ?? b.prizes?.[i], 80), v: oldP[i]?.v || 0 }));
    return { name, start, end, grades: [...new Set(grades)].sort((a, c) => a - c).join(','), prizes, note: text(b.note, 400) };
  }
  async function raw(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_IMG) fail(413, 'too_big'); chunks.push(c); }
    return Buffer.concat(chunks);
  }

  return async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (p === '/api/season' && m === 'GET') {
      const s = auth(req), cur = current(), t = now();
      // the family's prizes of the last 30 days (also when a new season has already started)
      const awards = q.all.all().filter(x => x.published && t - x.published < 30 * 86400000).flatMap(x =>
        Object.values(parse(x.results, {})).flat().filter(w => w.family === s.family_id)
          .map(w => ({ season: x.id, seasonName: x.name, note: x.note, kid: w.kid, name: w.name, place: w.place, prize: prizesOf(x)[w.place - 1]?.name || '' })));
      return { json: { season: cur ? familyView(cur, s.family_id) : null, awards } };
    }
    let r = p.match(/^\/api\/season-img\/(\d+)\/([1-3])$/);
    if (r && m === 'GET') {
      auth(req);
      if (!dir || !existsSync(img(+r[1], +r[2]))) fail(404, 'not_found');
      const buf = readFileSync(img(+r[1], +r[2]));
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'private, max-age=604800' });
      res.end(buf);
      return { sent: true };
    }
    if (!p.startsWith('/api/admin/seasons')) return null;
    const s = auth(req); admin(s);
    if (p === '/api/admin/seasons' && m === 'GET') return { json: { seasons: q.all.all().map(adminView) } };
    if (p === '/api/admin/seasons' && m === 'POST') {
      const b = await body(req), old = b.id ? q.one.get(+b.id) : null;
      if (b.id && !old) fail(404, 'not_found');
      if (old?.published) fail(400, 'published');
      const v = readSeason(b, old), t = now();
      if (old) q.put.run(v.name, v.start, v.end, v.grades, JSON.stringify(v.prizes), v.note, t, old.id);
      else q.add.run(v.name, v.start, v.end, v.grades, JSON.stringify(v.prizes), v.note, t, t);
      return { json: { seasons: q.all.all().map(adminView) } };
    }
    r = p.match(/^\/api\/admin\/seasons\/(\d+)(?:\/(board|exclude|publish|img)(?:\/([1-3]))?)?$/);
    if (!r) fail(404, 'not_found');
    const se = q.one.get(+r[1]); if (!se) fail(404, 'not_found');
    const what = r[2];
    if (!what && m === 'DELETE') {
      if (se.published) fail(400, 'published');
      q.drop.run(se.id); for (const k of [1, 2, 3]) if (dir) rmSync(img(se.id, k), { force: true });
      return { json: { seasons: q.all.all().map(adminView) } };
    }
    if (what === 'board' && m === 'GET') {
      const out = {};
      for (const [g, list] of boards(se)) out[g] = list.map(({ family: _f, ...x }) => x);
      return { json: { season: adminView(se), excluded: parse(se.excluded, {}), boards: out, results: se.published ? parse(se.results, {}) : null } };
    }
    if (what === 'exclude' && m === 'POST') {
      if (se.published) fail(400, 'published');
      const b = await body(req), kid = Number(b.kid), exam = String(b.exam || '');
      if (!Number.isInteger(kid) || !/^[\w-]{1,40}$/.test(exam)) fail(400, 'bad_exclude');
      const ex = parse(se.excluded, {}), list = new Set(ex[kid] || []);
      if (b.on === false) list.delete(exam); else list.add(exam);
      if (list.size) ex[kid] = [...list]; else delete ex[kid];
      q.excl.run(JSON.stringify(ex), now(), se.id);
      return { json: { excluded: ex } };
    }
    if (what === 'publish' && m === 'POST') {
      if (se.published) fail(400, 'published');
      if (statusOf(se) !== 'ended') fail(400, 'not_ended');
      return { json: { results: publish(se), season: adminView(q.one.get(se.id)) } };
    }
    if (what === 'img' && r[3] && m === 'POST') {
      if (!dir) fail(400, 'no_store');
      if (!/^image\/jpeg\b/.test(req.headers['content-type'] || '')) fail(415, 'jpeg_only');
      const buf = await raw(req);
      if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) fail(400, 'bad_photo');
      writeFileSync(img(se.id, +r[3]), buf);
      const pr = parse(se.prizes, []); pr[+r[3] - 1] = { ...(pr[+r[3] - 1] || {}), v: now() };
      q.put.run(se.name, se.start, se.end, se.grades, JSON.stringify(pr), se.note, now(), se.id);
      return { json: { season: adminView(q.one.get(se.id)) } };
    }
    fail(404, 'not_found');
  };
}
