// Make the natural voice (HoaiMy / Jenny) of every text the lessons read aloud, ahead of time, so a kid hears it at once.
// It walks the coding levels, the door 1 lessons (several seeds each), the teaching scenes, the English words, the
// course templates (server/mau) and a few fixed lines, works out exactly what the page would send (sound.js speechJobs)
// and asks the server voice (server/tts.mjs) to make what is missing. Texts already made are skipped, so running it again
// is quick. The page's other texts are made the first time a kid hears them, as before.
// Run:  node tools/tao-giong.mjs [--data <data folder>] [--seeds 12] [--max <n>] [--list] [--workers 1] [--pause 1000]
//   --data   the server's data folder (C:\DaoKhamPha\data on the mini PC; ./data here)
//   --xuat <file>  write the missing texts as a list for tools/thu-giong (recording through Edge); makes nothing
//   --list   only count the texts, make nothing
//   --check  how many are made already (per language) and how big the voice cache is; makes nothing
import { readFileSync, readdirSync, existsSync, statSync, appendFileSync, writeFileSync } from 'node:fs';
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
import { allCards } from '../js/cards.js';
import { cubeTexts } from '../js/talent/cube-play.js';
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

// 6) the collection cards and the turning cube
for (const c of allCards()) add(`${vi(c.name)}. ${vi(c.fact)}`);
for (const s of cubeTexts()) add(s);
// 7) what the server had to read with Piper lately (server/tts.mjs noteMissed)
let heard = 0;
try {
  for (const k of Object.keys(JSON.parse(readFileSync(join(dataDir, 'tts-thieu.json'), 'utf8')))) {
    const m = k.match(/^(vi|en)\|([\d.]+)\|([\s\S]+)$/);
    if (m && !jobs.has(k)) { jobs.set(k, { lang: m[1], speed: +m[2], text: m[3] }); heard++; }
  }
} catch { /* none yet */ }

const all = [...jobs.values()].slice(0, +arg('--max', 1e9));   // --max: only the first texts (a quick try)
const by = all.reduce((a, j) => { a[j.lang] = (a[j.lang] || 0) + 1; return a; }, {});
console.log(`${all.length} câu cần có giọng (tiếng Việt ${by.vi || 0}, tiếng Anh ${by.en || 0}).`);
if (heard) console.log(`Trong đó ${heard} câu bé đã phải nghe bằng giọng Piper.`);
if (listOnly) { if (process.argv.includes("--show")) for (const j of all.filter((_, k) => k % Math.ceil(all.length / 40) === 0)) console.log(`  ${j.lang} ${j.speed} | ${j.text.slice(0, 90)}`); process.exit(0); }

let config = {};
try { config = JSON.parse(readFileSync(join(dataDir, 'config.json'), 'utf8')); } catch { /* defaults */ }
const tts = createTts({ dataDir, config, quiet: true, noPiper: true, idle: process.argv.includes('--check') || process.argv.includes('--xuat') });
if (process.argv.includes('--xuat')) {
  const miss = all.filter(j => !tts.has(j)).map(({ lang, speed, text }) => ({ lang, speed, text: text.replace(/\s+/g, ' ').trim() }));
  writeFileSync(resolve(arg('--xuat')), JSON.stringify(miss, null, 1));
  console.log(`Còn thiếu ${miss.length} câu, đã ghi ra ${resolve(arg('--xuat'))}`);
  tts.stop(); process.exit(0);
}
if (process.argv.includes('--check')) {
  const done = { vi: 0, en: 0 };
  for (const j of all) if (tts.has(j)) done[j.lang]++;
  let mp3 = 0, wav = 0, bytes = 0;
  try {
    for (const f of readdirSync(join(dataDir, 'tts-cache'))) {
      if (!/\.(mp3|wav)$/.test(f)) continue;
      if (f.endsWith('.mp3')) mp3++; else wav++;
      bytes += statSync(join(dataDir, 'tts-cache', f)).size;
    }
  } catch { /* no cache yet */ }
  const n = done.vi + done.en;
  console.log(`Đã có giọng: ${n}/${all.length} câu (${Math.round(n / Math.max(1, all.length) * 100)} %) · tiếng Việt ${done.vi}/${by.vi || 0}, tiếng Anh ${done.en}/${by.en || 0}`);
  console.log(`Bộ nhớ giọng (tts-cache): ${mp3 + wav} tệp (${mp3} mp3 giọng hay, ${wav} wav Piper) · ${(bytes / 1048576).toFixed(1)} MB`);
  tts.stop(); process.exit(0);
}
if (!tts.engine) { console.log('Máy chủ chưa có giọng online (edge-tts / Azure): không làm gì.'); tts.stop(); process.exit(0); }

// Gently: the free online voice (edge-tts) starts refusing a machine that asks for many texts without a break (it closes
// the connection before any audio, "close code 1006"), and the more it is asked the more it refuses. So by default one
// text at a time with a pause after each, a rest of a few minutes when failures pile up, and one more try of the failed
// texts at the end. Each failure's reason goes to <data>/tao-giong-loi.log.
const WORKERS = Math.max(1, +arg('--workers', 1));
const PAUSE = Math.max(0, +arg('--pause', 1000));               // ms after each text the service was asked for
const REST = [5, 10, 15].map(m => m * 60000);                   // rests when failures pile up: 5, 10, then 15 minutes
const MAX_RESTS = 6;                                            // rests in a row with no success in between: stop, run again later
const LOG = join(dataDir, 'tao-giong-loi.log');
const sleep = ms => new Promise(res => setTimeout(res, ms));
const secs = () => Math.round((Date.now() - t0) / 1000);
const reasons = new Map();
function logFail(j) {
  const why = tts.lastError() || 'unknown';
  const short = why.replace(/\(received:.*$/, '').slice(0, 90);
  reasons.set(short, (reasons.get(short) || 0) + 1);
  try { appendFileSync(LOG, `${new Date().toISOString()}\t${j.lang}\t${j.text.slice(0, 80)}\t${why}\n`); } catch { /* no log */ }
}

const count = { had: 0, made: 0, failed: 0 };
const failed = [];
const t0 = Date.now();
let recent = [];               // the last 20 results of asking the service (true = made)
let restN = 0, restUntil = 0, resting = null, stopped = false;
async function rest() {
  // one rest for all workers
  if (!resting) resting = (async () => {
    const ms = REST[Math.min(restN, REST.length - 1)]; restN++;
    console.log(`  dịch vụ giọng từ chối nhiều (${recent.filter(x => !x).length}/${recent.length} lần gần đây): nghỉ ${ms / 60000} phút · ${secs()} s`);
    if (restN > MAX_RESTS) { console.log('Nghỉ nhiều lần vẫn bị từ chối: dừng, lần sau chạy tiếp.'); stopped = true; }
    else await sleep(ms);
    recent = []; resting = null;
  })();
  return resting;
}
async function run(list, label) {
  let i = 0;
  async function worker() {
    while (i < list.length && !stopped) {
      if (resting) { await resting; continue; }
      const j = list[i++];
      const r = await tts.warm(j);
      if (r === 'had') { count.had++; continue; }
      recent.push(r === 'made'); if (recent.length > 20) recent.shift();
      if (r === 'made') { count.made++; restN = 0; }
      else { count.failed++; failed.push(j); logFail(j); }
      const n = count.had + count.made + count.failed;
      if (n % 200 === 0) console.log(`  ${label}${n}/${all.length} (có sẵn ${count.had}, mới ${count.made}, lỗi ${count.failed}) · ${secs()} s`);
      // 6 failures among the last 20 (or 4 in a row): the service is refusing, rest before asking again
      if (r === 'failed' && (recent.filter(x => !x).length >= 6 || recent.slice(-4).every(x => !x) && recent.length >= 4)) await rest();
      else await sleep(PAUSE);
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
}
console.log(`Chạy ${WORKERS} câu một lúc, nghỉ ${PAUSE} ms sau mỗi câu; lỗi ghi vào ${LOG}`);
await run(all, '');
if (failed.length && !stopped) {
  const again = failed.splice(0);
  console.log(`Làm lại ${again.length} câu lỗi sau 5 phút nghỉ…`);
  await sleep(5 * 60000);
  count.failed -= again.length;
  await run(again, 'làm lại: ');
}
console.log(`Xong: có sẵn ${count.had}, mới làm ${count.made}, lỗi ${count.failed} · ${secs()} s`);
if (reasons.size) { console.log('Lý do lỗi:'); for (const [why, n] of [...reasons].sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(`  ${n} × ${why}`); }
tts.stop();
process.exit(0);
