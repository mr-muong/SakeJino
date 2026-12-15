// Make the natural voice (HoaiMy / Jenny) of every text the lessons read aloud, ahead of time, so a kid hears it at once.
// It walks the coding levels, the door 1 lessons (several seeds each), the teaching scenes, the English words, the
// course templates (server/mau) and a few fixed lines, works out exactly what the page would send (sound.js speechJobs)
// and asks the server voice (server/tts.mjs) to make what is missing. Texts already made are skipped, so running it again
// is quick. The page's other texts are made the first time a kid hears them, as before.
// Run:  node tools/tao-giong.mjs [--data <data folder>] [--seeds 12] [--max <n>] [--list]
//   --data   the server's data folder (C:\DaoKhamPha\data on the mini PC; ./data here)
//   --list   only count the texts, make nothing
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, ZONES } from '../js/levels.js';
import { materialize } from '../js/gen.js';
import { allLessons, partOf, allTopics, reviewLessons, reviewPart } from '../js/school/index.js';
import { TEACH } from '../js/school/teach-lop2.js';
import { allWords } from '../js/words.js';
import { speechJobs } from '../js/sound.js';
import { levelTexts, readable, viText } from '../js/speech-texts.js';
import { t } from '../js/i18n.js';
import { createTts } from '../server/tts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; };
const dataDir = resolve(arg('--data', join(HERE, '..', 'data')));
const SEEDS = +arg('--seeds', 12);
const listOnly = process.argv.includes('--list');

// texts, by how the page reads them: auto = speak() (language from the text), en = speakEn(), vi = speakVi()
const jobs = new Map();
const add = (text, kind = 'auto', lang = null) => {
  if (!readable(text)) return;
  for (const j of speechJobs(text, kind, lang)) {
    const k = `${j.lang}|${j.speed}|${j.text.replace(/\s+/g, ' ').trim()}`;
    if (!jobs.has(k)) jobs.set(k, j);
  }
};
const vi = viText;
// a level, a lesson or a course: the same list the page sends when it opens one (js/speech-texts.js)
const level = (lv, lang = null) => { for (const [text, kind, l] of levelTexts(lv, { lang })) add(text, kind, l); };

// 1) coding levels and zones
for (const z of ZONES) add(vi(z.intro));
const SCHOOL = [...allLessons().flatMap(l => l.parts.map((_, k) => partOf(l, k))), ...allTopics().filter(tp => tp.review).flatMap(tp => reviewLessons(tp).map(reviewPart))];
for (const def of [...LEVELS, ...SCHOOL]) {
  if (!def.gen) { level(def); continue; }
  for (let seed = 1; seed <= SEEDS; seed++) {
    try { level(materialize(def, seed, { unit: def.unit ?? seed % 9 })); } catch { break; }
  }
}
// 2) teaching scenes (Bíp explains a lesson)
for (const steps of Object.values(TEACH)) for (const st of (Array.isArray(steps) ? steps : steps.steps || [])) {
  add(vi(st.say)); if (st.en) add(st.en, 'en');
}
// 3) the English words of the units (listening questions, word games, tests)
for (const w of allWords()) add(w.en, 'en');
// 4) the ready-made courses: their lessons are read as English lessons
const mau = join(HERE, '..', 'server', 'mau');
if (existsSync(mau)) for (const f of readdirSync(mau).filter(f => f.endsWith('.json'))) {
  try { level(JSON.parse(readFileSync(join(mau, f), 'utf8')), 'en'); } catch { /* not a course */ }
}
// 5) fixed lines the page says often
for (const k of ['winTitle', 'predictWrong', 'findWrong', 'reviewWin', 'timeUpMsg', 'examTimeUp', 'examTimeUpGo', 'artDone']) { const s = t(k); if (s && s !== k) add(s); }

const all = [...jobs.values()].slice(0, +arg('--max', 1e9));   // --max: only the first texts (a quick try)
const by = all.reduce((a, j) => { a[j.lang] = (a[j.lang] || 0) + 1; return a; }, {});
console.log(`${all.length} câu cần có giọng (tiếng Việt ${by.vi || 0}, tiếng Anh ${by.en || 0}).`);
if (listOnly) { if (process.argv.includes("--show")) for (const j of all.filter((_, k) => k % Math.ceil(all.length / 40) === 0)) console.log(`  ${j.lang} ${j.speed} | ${j.text.slice(0, 90)}`); process.exit(0); }

let config = {};
try { config = JSON.parse(readFileSync(join(dataDir, 'config.json'), 'utf8')); } catch { /* defaults */ }
const tts = createTts({ dataDir, config, quiet: true, noPiper: true });
if (!tts.engine) { console.log('Máy chủ chưa có giọng online (edge-tts / Azure): không làm gì.'); tts.stop(); process.exit(0); }

const count = { had: 0, made: 0, failed: 0 };
let i = 0, failRun = 0;
const t0 = Date.now();
async function worker() {
  while (i < all.length) {
    const j = all[i++];
    const r = await tts.warm(j);
    count[r]++;
    failRun = r === 'failed' ? failRun + 1 : 0;
    if (failRun >= 20) { console.log('Giọng online lỗi liên tục (mất mạng?): dừng, lần sau chạy tiếp.'); i = all.length; }
    if (r === 'made') await new Promise(res => setTimeout(res, 150));   // gently: not a flood of requests
    const n = count.had + count.made + count.failed;
    if (n % 200 === 0) console.log(`  ${n}/${all.length} (có sẵn ${count.had}, mới ${count.made}, lỗi ${count.failed}) · ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(`Xong: có sẵn ${count.had}, mới làm ${count.made}, lỗi ${count.failed} · ${Math.round((Date.now() - t0) / 1000)} s`);
tts.stop();
process.exit(0);
