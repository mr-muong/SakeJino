// Speaking level of each child (THIET-KE-BAI-NOI.md, section 7): how much of a sentence the machine must hear clearly.
//   1 🌱 Mới tập 40 % · 2 🌿 Vừa 60 % · 3 🌳 Giỏi 80 % · 4 ⭐ Chuẩn 100 % · 5 🎚 Tùy chỉnh: its own percent (20-100, steps of 5)
// The child's own level (set by the parents, or by the teacher of a class the child is in) wins; else the level of the
// child's class (the teacher sets one for the class); else the site default (the admin's Defaults tab, settings
// speakLevel / speakPct).
// The machine suggests a change (never makes one): up after 3 plays in a row where every sentence passed at the first
// try and was heard almost whole; down when 2 of the last 3 plays left most sentences waiting for a grown-up.
// The suggestion is always one of the 4 named levels, the next one above / below the percent used now.
// A grown-up says yes (the level changes) or no (the suggestion goes until new plays show it again).
export const LEVELS = [1, 2, 3, 4];
export const CUSTOM = 5;
export const PCT = { 1: 40, 2: 60, 3: 80, 4: 100 };
export const DEFAULT_LEVEL = 2;
export const PCT_MIN = 20, PCT_MAX = 100, PCT_STEP = 5;
const GOOD = 0.9;        // 'heard almost whole' for the suggestion up
const MIN_LINES = 3;     // a play counts when it has at least this many sentences

const level = v => (LEVELS.includes(Number(v)) || Number(v) === CUSTOM ? Number(v) : null);
export const cleanPct = v => {
  const n = Math.round(Number(v) / PCT_STEP) * PCT_STEP;
  return Number.isFinite(n) ? Math.max(PCT_MIN, Math.min(PCT_MAX, n)) : PCT[DEFAULT_LEVEL];
};
// the percent a level means (custom: its own percent)
export const pctOf = (lvl, pct) => (lvl === CUSTOM ? cleanPct(pct) : PCT[lvl] ?? PCT[DEFAULT_LEVEL]);

export function createSpeakLevels({ db, now, auth, fail, body, setting, classes }) {
  const st = sql => db.prepare(sql);
  const q = {
    kid: st(`SELECT k.id, k.family_id, k.room_id, k.speak_level, k.speak_pct, k.speak_by, k.speak_at, k.speak_hint_at
      FROM kids k WHERE k.id = ?`),
    set: st('UPDATE kids SET speak_level = ?, speak_pct = ?, speak_by = ?, speak_at = ?, speak_hint_at = ? WHERE id = ?'),
    dismiss: st('UPDATE kids SET speak_hint_at = ? WHERE id = ?'),
    // the classes of a child: a family / student account's links, or a teacher's own old profile
    rooms: st(`SELECT r.id, r.speak_level, r.speak_pct FROM class_links l JOIN classrooms r ON r.id = l.room_id
      WHERE l.kid_id = ? AND l.removed = 0 AND r.removed = 0 ORDER BY l.id`),
    room: st('SELECT id, speak_level, speak_pct FROM classrooms WHERE id = ? AND removed = 0'),
    ownRoom: st('SELECT id FROM classrooms WHERE id = ? AND teacher_id = ? AND removed = 0'),
    setRoom: st('UPDATE classrooms SET speak_level = ?, speak_pct = ? WHERE id = ?'),
    who: st('SELECT id, display_name, gender, role, username FROM families WHERE id = ?'),
    plays: st(`SELECT ref, att, COUNT(*) AS n, MAX(created) AS at,
      SUM(CASE WHEN tries > 1 THEN 1 ELSE 0 END) AS retried, SUM(CASE WHEN score IS NOT NULL AND score >= ? THEN 1 ELSE 0 END) AS good,
      SUM(CASE WHEN score IS NOT NULL AND score < ? THEN 1 ELSE 0 END) AS waiting
      FROM audio WHERE kid_id = ? AND created > ? GROUP BY ref, att HAVING COUNT(*) >= ? ORDER BY at DESC LIMIT 3`),
  };
  // { level, pct } of a row (kid / class), or null when it has none
  const lp = (lv, pct) => (level(lv) ? { level: level(lv), pct: pctOf(level(lv), pct) } : null);
  const site = () => lp(setting('speakLevel', DEFAULT_LEVEL), setting('speakPct', PCT[DEFAULT_LEVEL])) || lp(DEFAULT_LEVEL);
  const roomOf = k => {
    const own = k.room_id && q.room.get(k.room_id);
    for (const r of [own, ...q.rooms.all(k.id)]) if (r && lp(r.speak_level, r.speak_pct)) return lp(r.speak_level, r.speak_pct);
    return null;
  };
  // the level used for a child now, and where it comes from: 'kid' | 'room' | 'site'
  function effective(k) {
    const own = lp(k.speak_level, k.speak_pct);
    if (own) return { ...own, from: 'kid' };
    const r = roomOf(k);
    return r ? { ...r, from: 'room' } : { ...site(), from: 'site' };
  }
  // for server/audio.mjs: { level, pct } of a child
  const passOf = kidId => { const k = q.kid.get(kidId); return k ? effective(k) : site(); };

  // what the machine would suggest: the named level above / below the percent used now, or null
  function hint(k, e) {
    const plays = q.plays.all(GOOD, e.pct / 100 - 1e-9, k.id, k.speak_hint_at || 0, MIN_LINES);
    const up = LEVELS.find(n => PCT[n] > e.pct), down = [...LEVELS].reverse().find(n => PCT[n] < e.pct);
    const hard = p => p.waiting * 2 > p.n;
    if (plays.length >= 3 && up && plays.every(p => p.good === p.n && !p.retried)) return { dir: 'up', to: up };
    if (down && plays.length >= 2 && plays.filter(hard).length >= 2) return { dir: 'down', to: down };
    return null;
  }
  function view(k) {
    const e = effective(k), by = k.speak_by && q.who.get(k.speak_by), own = lp(k.speak_level, k.speak_pct), r = roomOf(k), h = hint(k, e);
    return { kid: k.id, level: own?.level ?? null, pct: own?.pct ?? null, effective: e.level, effectivePct: e.pct, from: e.from,
      inherit: r || site(), site: site(), at: k.speak_at || 0,
      by: by ? { own: by.id === k.family_id, role: by.role, name: by.display_name || by.username, gender: by.gender } : null,
      hint: h?.dir || null, hintTo: h?.to || null };
  }

  // who may change a child's level: its own grown-ups (not a student's own account), or the teacher of a class it is in
  function mayEdit(s, k) {
    if (s.role === 'class') return k.family_id === s.family_id || classes.teaches(s.family_id, k.id);
    return k.family_id === s.family_id && s.role === 'family' && !s.student && s.parent_until >= now();
  }
  const kidFor = (s, id) => { const k = q.kid.get(Number(id)); if (!k || !mayEdit(s, k)) fail(404, 'no_kid'); return k; };
  // { level, pct } from a request: null (back to the class's / site's), a named level, or custom with its percent
  const fromBody = b => {
    if (b.level === null || b.level === '' || b.level === undefined) return { level: null, pct: null };
    const lv = level(b.level);
    if (!lv) fail(400, 'bad_level');
    return { level: lv, pct: lv === CUSTOM ? cleanPct(b.pct) : null };
  };

  // GET /api/speak?kids=1,2,3[&room=id] -> { site, kids: [view], room }; POST /api/speak { kid, level, pct | dismiss } or { room, level, pct }
  async function handle(req, res, url) {
    if (url.pathname !== '/api/speak') return null;
    const s = auth(req);
    if (s.viewOnly && req.method !== 'GET') fail(403, 'view_only');
    if (req.method === 'GET') {
      const ids = String(url.searchParams.get('kids') || '').split(',').map(Number).filter(Number.isSafeInteger).slice(0, 300);
      const kids = [];
      for (const id of ids) { const k = q.kid.get(id); if (k && (mayEdit(s, k) || (s.viewOnly && k.family_id === s.family_id))) kids.push(view(k)); }
      const room = Number(url.searchParams.get('room'));
      const r = room && s.role === 'class' && q.ownRoom.get(room, s.family_id) ? q.room.get(room) : null;
      return { json: { site: site(), kids, ...(room ? { room: r ? lp(r.speak_level, r.speak_pct) : null } : {}) } };
    }
    if (req.method !== 'POST') fail(404, 'not_found');
    const b = await body(req);
    if (b.room !== undefined) {
      if (s.role !== 'class' || !q.ownRoom.get(Number(b.room), s.family_id)) fail(404, 'no_room');
      const v = fromBody(b);
      q.setRoom.run(v.level, v.pct, Number(b.room));
      return { json: { ok: true, room: lp(v.level, v.pct) } };
    }
    const k = kidFor(s, b.kid);
    if (b.dismiss) q.dismiss.run(now(), k.id);
    else {
      const v = fromBody(b);
      // a new level starts the suggestion afresh (it looks at plays after the change)
      q.set.run(v.level, v.pct, s.family_id, now(), now(), k.id);
    }
    return { json: view(q.kid.get(k.id)) };
  }
  handle.passOf = passOf;
  handle.site = site;
  return handle;
}
