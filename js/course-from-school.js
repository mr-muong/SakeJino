// "Lấy bài có sẵn" (THIET-KE-NHAP-XUAT-EXCEL.md §5): the site's own school lessons copied into a teacher's course.
// Every part of a lesson becomes one activity: a part with words the teacher can edit (a reading passage, English
// sentences, a unit's words) becomes her own reading / sentences / pairs; a part played by a ready-made game of the
// course kit becomes that game with the closest settings; anything else is left out and counted.
import { CATALOG, gameValues } from './school/course-kit.js';
import { allWords } from './words.js';
import { UNIT_SENTENCES } from './games/order.js';
import { READ_TEXTS } from './games/read-texts.js';

const J = x => JSON.stringify(x);
const MAX_ACTS = 5;

// the settings of a catalog game that come closest to a school part's generator
function fit(c, g, unit) {
  const v = gameValues(c, {});
  for (const f of c.fields) {
    if (f.key === 'unit') { const u = Math.abs(unit || 0); if (f.opts.some(o => o[0] === u)) v.unit = u; continue; }
    const out = o => { try { return c.make({ ...v, [f.key]: f.type === 'multi' ? [o] : o }).gen || {}; } catch { return {}; } };
    const gens = f.opts.map(o => [o[0], out(o[0])]);
    const keys = [...new Set(gens.flatMap(([, x]) => Object.keys(x)))].filter(k => new Set(gens.map(([, x]) => J(x[k]))).size > 1);
    if (!keys.length) continue;
    if (f.type === 'multi') {
      const inG = (k, x) => (Array.isArray(g[k]) && Array.isArray(x[k]) ? x[k].every(e => g[k].some(y => J(y) === J(e))) : J(g[k]) === J(x[k]));
      const pick = gens.filter(([, x]) => keys.every(k => inG(k, x))).map(([o]) => o);
      if (pick.length >= (f.min || 1)) v[f.key] = pick;
    } else {
      const score = x => keys.filter(k => J(x[k]) === J(g[k])).length;
      const best = Math.max(...gens.map(([, x]) => score(x)));
      if (best > 0 && score(out(v[f.key])) < best) v[f.key] = gens.find(([, x]) => score(x) === best)[0];
    }
  }
  return v;
}
const choices = ([q, ...a]) => ({ q, pic: '', a: a.slice(0, 4) });
const unitWords = u => allWords().filter(w => w.unit === u);

// one school part -> an activity, or null when it cannot be copied
function partAct(g, l) {
  const unit = Math.abs(l.unit || 0), pool = g.pool ?? unit;
  if (g.kind === 'vread' && g.passage?.text) {
    const p = g.passage;
    return { t: 'read', title: p.title || '', emoji: p.emoji || '📖', text: p.text, lang: 'vi', qs: (p.qs || []).slice(0, 8).map(choices) };
  }
  if (g.kind === 'read' && g.mode === 'text' && READ_TEXTS[pool]) {
    const r = READ_TEXTS[pool];
    return { t: 'read', title: r.title || l.title[1] || l.title[0], emoji: '📖', text: r.text.join(' '), lang: 'en', qs: (r.q || []).slice(0, 8).map(choices) };
  }
  if ((g.kind === 'order' && g.what === 'sentence') || g.kind === 'speak' || ((g.kind === 'read' || g.kind === 'write') && g.mode === 'sentence')) {
    const list = (UNIT_SENTENCES[pool] || []).map(s => s[0]).filter(s => s.split(/\s+/).length >= 2).slice(0, 8);
    return list.length ? { t: 'order', mode: 'words', lang: 'en', list } : null;
  }
  if ((g.kind === 'read' || g.kind === 'write') && (g.mode === 'word' || g.mode === 'free') && unit) {
    const ws = unitWords(unit).slice(0, 10);
    return ws.length >= 2 ? { t: 'pairs', title: 'Word – meaning', pairs: ws.map(w => [w.en, w.vi]) } : null;
  }
  const c = CATALOG.find(x => x.kind === g.kind);
  if (!c || (g.kind === 'order' && g.what !== 'numbers')) return null;
  return { t: 'game', kind: c.kind, p: fit(c, g, l.unit) };
}

// A school lesson -> { title, acts, skipped } (acts without repeats, at most 5)
export function lessonToCourse(l) {
  const acts = [];
  let skipped = 0;
  for (const g of l.parts) {
    const a = partAct(g, l);
    if (!a) { skipped++; continue; }
    if (acts.some(x => J(x) === J(a))) continue;
    if (acts.length >= MAX_ACTS) { skipped++; continue; }
    acts.push(a);
  }
  const num = l.on ? 'Ôn tập' : l.bai ? `Bài ${l.bai}` : '';
  return { title: `${num && !String(l.title[0]).startsWith(num) ? `${num}. ` : ''}${l.title[0]}`.slice(0, 120), acts, skipped };
}
// A school topic -> a course topic (ids made by newId), the parts left out and the lessons left out (nothing to copy)
export function topicToCourse(tp, newId) {
  let skipped = 0, dropped = 0;
  const lessons = [];
  for (const l of tp.lessons) {
    const r = lessonToCourse(l);
    skipped += r.skipped;
    if (!r.acts.length || lessons.length >= 40) { dropped++; continue; }
    lessons.push({ id: newId('b'), title: r.title, acts: r.acts });
  }
  return { topic: { id: newId('t'), name: String(tp.name[0]).slice(0, 80), icon: tp.icon || '📗', lessons, tests: [] }, skipped, dropped };
}
