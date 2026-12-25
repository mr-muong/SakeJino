// Make lesson voice with Microsoft Edge's own online voices: Edge reads each text aloud (speechSynthesis) and loopback.ps1
// records what the speaker plays (never the microphone). For texts the online voice service refuses (tools/tao-giong.mjs).
// Method taken over from the session 'Video - AI'.
// Needs a signed-in Windows desktop with a sound device; nothing else may play sound meanwhile. Plays in real time.
// Run:  node thu-giong.mjs --jobs cau-thu.json [--out ra] [--lo 20] [--tat-loa] [--python <tts\.venv\Scripts\python.exe>]
//   --jobs     [{ lang: 'vi' | 'en', speed, text, ref? }]   ref = seconds of the same text from edge-tts, to compare
//   --data     the server's data folder: records every text still missing there (tao-giong.mjs --xuat) and puts the .mp3
//              into its voice cache; without it the files only go to <out>
//   --max      at most this many texts
//   --lo       texts per batch (each batch opens Edge again); a run that stopped goes on where it was
//   --tat-loa  mute the speaker while recording
//   --bai-hoc  with --data: only what the school lessons read, grade 2 first
//   --moi-gio <n>, --moi-ngay <n>  slowly, over days: n texts, then a rest until an hour after that round began; at most
//              so many a day (counted in <out>/nhip.json, so a new run the same day goes on counting). The speaker then stays
//              muted between rounds and afterwards.
//   --python   Python with PyAV: also writes .mp3 like the server's voice files
// Files are named like the voice cache (server/tts.mjs fileOf).
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const DATA = arg('--data', '') && resolve(arg('--data', ''));
const OUT = resolve(arg('--out', DATA ? join(DATA, 'thu-giong') : join(HERE, 'ra'))), LOT = Math.max(1, +arg('--lo', 20)), MUTE = process.argv.includes('--tat-loa'), PY = arg('--python', DATA ? join(DATA, '..', 'tts', '.venv', 'Scripts', 'python.exe') : '');
const TMP = join(tmpdir(), 'thu-giong'), RAW = join(TMP, 'loop.f32');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!EDGE) { console.log('Không thấy Microsoft Edge.'); process.exit(2); }
mkdirSync(OUT, { recursive: true }); mkdirSync(TMP, { recursive: true });
const HOURLY = Math.max(0, +arg('--moi-gio', 0)), DAILY = Math.max(0, +arg('--moi-ngay', 0)) || 1e9, ROUND = +arg('--vong-phut', 60) * 60000;   // --vong-phut: a shorter round, for a test
const VOICE = { vi: 'vi-VN-HoaiMyNeural', en: 'en-US-JennyNeural' };
if (DATA) {
  if (!existsSync(PY)) { console.log(`Không thấy Python của giọng đọc: ${PY}`); process.exit(2); }
  const r = spawnSync(process.execPath, [join(HERE, '..', 'tao-giong.mjs'), '--data', DATA, '--xuat', join(OUT, 'can-thu.json'), ...(process.argv.includes('--bai-hoc') ? ['--bai-hoc'] : [])], { encoding: 'utf8' });
  console.log(`${r.stdout || ''}${(r.stderr || '').slice(-600)}`.trim());
  if (r.status) process.exit(2);
}
const jobs = JSON.parse(readFileSync(DATA ? join(OUT, 'can-thu.json') : resolve(arg('--jobs', join(HERE, 'cau-thu.json'))), 'utf8')).slice(0, +arg('--max', 1e9)).map(j => {
  const text = j.text.replace(/\s+/g, ' ').trim();
  return { ...j, text, id: createHash('sha256').update(`${VOICE[j.lang]}|${j.speed}|${text}`).digest('hex').slice(0, 32) };
});

function page() {
  const wait = ms => new Promise(r => setTimeout(r, ms)), send = o => fetch('/log', { method: 'POST', body: JSON.stringify(o) });
  const plain = s => s.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase();
  const say = (j, voice) => new Promise(r => {
    const u = new SpeechSynthesisUtterance(j.text); u.voice = voice; u.lang = voice.lang; u.rate = j.speed;
    let begun = 0; u.onstart = () => { begun = Date.now(); };
    const timer = setTimeout(() => { speechSynthesis.cancel(); r({ res: 'timeout', begun }); }, 15000 + j.text.length * 150);
    const end = res => { clearTimeout(timer); r({ res, begun }); };
    u.onend = () => end('ok'); u.onerror = e => end(`error ${e.error}`);
    speechSynthesis.speak(u);
  });
  (async () => {
    try {
      let all = [];
      const find = n => all.find(v => plain(v.name).includes(n) && /natural/i.test(v.name));
      for (let i = 0; i < 60 && !(find('hoaimy') && find('jenny')); i++) { all = speechSynthesis.getVoices(); await wait(250); }
      const V = { vi: find('hoaimy'), en: find('jenny') };
      await send({ voices: [V.vi?.name || 'NO HoaiMy', V.en?.name || 'NO Jenny'] });
      for (const j of await (await fetch('/jobs')).json()) {
        document.getElementById('s').textContent = j.text;
        if (!V[j.lang]) { await send({ id: j.id, res: 'no voice' }); continue; }
        let r, a, tries = 0; const why = [];
        while (tries < 4) {
          await wait(200); tries++; a = Date.now(); r = await say(j, V[j.lang]);
          if (r.res === 'ok') break;
          why.push(r.res); await wait(1500);
        }
        const z = Date.now() + 900; await wait(1000);
        await send({ id: j.id, res: r.res, a, z, tries, why, delay: r.begun ? r.begun - a : -1 });
      }
      await send({ end: 'ok' });
    } catch (e) { await send({ end: String(e) }); }
  })();
}
const HTML = `<!doctype html><meta charset="utf-8"><title>Thu giọng đọc</title><body style="font:20px Segoe UI;padding:24px"><p id="s">Đang thu giọng đọc, xin đừng mở âm thanh khác…</p><script>(${page})()</script>`;

function writeWav(file, x, sr) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF'); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  writeFileSync(file, b);
}

// one batch: recorder on, Edge reads the texts, recorder off; resolves { sr, wall, all, marks }
function batch(list) {
  return new Promise(done => {
    rmSync(RAW, { force: true }); rmSync(`${RAW}.stop`, { force: true });
    let edge = null, sr = 0, wall = 0, buf = '', ended = false; const marks = [];
    const stop = () => { if (ended) return; ended = true; try { edge?.kill(); } catch { /* gone */ } writeFileSync(`${RAW}.stop`, ''); };
    const server = http.createServer((q, r) => {
      if (q.method === 'GET') { r.setHeader('content-type', q.url === '/jobs' ? 'application/json' : 'text/html; charset=utf-8'); return r.end(q.url === '/jobs' ? JSON.stringify(list) : HTML); }
      let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
        r.end(); const o = JSON.parse(b);
        if (o.voices) console.log(`  giọng: ${o.voices.join(' | ')}`); else if (o.end) { if (o.end !== 'ok') console.log(`  trang dừng: ${o.end}`); stop(); } else marks.push(o);
      });
    });
    const maxSec = Math.min(900, Math.round(60 + list.reduce((s, j) => s + 4 + j.text.length * 0.15, 0)));
    const timer = setTimeout(() => { console.log('  hết giờ, dừng lô này'); stop(); }, (maxSec - 5) * 1000);
    const rec = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(HERE, 'loopback.ps1'), '-Out', RAW, '-MaxSec', String(maxSec), ...(MUTE ? ['-Mute', ...(HOURLY ? ['-Keep'] : [])] : [])], { windowsHide: true });
    rec.stderr.on('data', d => console.log('  thu:', String(d).trim().slice(0, 400)));
    rec.stdout.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        const m = line.match(/^ready (\d+) (\d+)/);
        if (!m) { if (line) console.log(`  thu: ${line}`); continue; }
        sr = +m[1]; wall = +m[2];
        server.listen(0, '127.0.0.1', () => {
          edge = spawn(EDGE, [`--user-data-dir=${join(TMP, 'prof')}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--window-size=520,300', `--app=http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
        });
      }
    });
    rec.on('exit', () => {
      clearTimeout(timer); try { edge?.kill(); } catch { /* gone */ }
      // started from an Administrator window Edge starts itself again without those rights: close what uses our own profile
      spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*thu-giong*prof*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { windowsHide: true });
      server.close(); server.closeAllConnections?.();
      const b = existsSync(RAW) ? readFileSync(RAW) : Buffer.alloc(0);
      rmSync(RAW, { force: true }); rmSync(`${RAW}.stop`, { force: true });
      done({ sr, wall, all: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), marks });
    });
  });
}

const FLOOR = 0.003, results = existsSync(join(OUT, 'ket-qua.json')) ? JSON.parse(readFileSync(join(OUT, 'ket-qua.json'), 'utf8')) : {};
const needed = j => !existsSync(join(OUT, `${j.id}.wav`)) && !(DATA && existsSync(join(DATA, 'tts-cache', `${j.id}.mp3`)));
const todo = jobs.filter(needed);
console.log(`${jobs.length} câu, còn ${todo.length} câu cần thu${MUTE ? ' (tắt loa)' : ''}.`);
const t0 = Date.now();
let silentLots = 0, lotNo = 0, quiet = 0;
// the slow pace: texts recorded in this round and today
const PACE = join(OUT, 'nhip.json'), clock = (d = new Date()) => d.toLocaleString('sv-SE').slice(0, 16), day = () => clock().slice(0, 10);
let round = { at: Date.now(), n: 0 }, today = { day: day(), n: 0 };
if (HOURLY) try { const p = JSON.parse(readFileSync(PACE, 'utf8')); if (p.day === day()) today = p; } catch { /* first run */ }
async function pace() {
  if (!HOURLY) return;
  if (today.day !== day()) today = { day: day(), n: 0 };
  let until = 0;
  if (today.n >= DAILY) { const d = new Date(); d.setHours(24, 5, 0, 0); until = d.getTime(); }
  else if (round.n >= HOURLY) until = Math.max(Date.now(), round.at + ROUND);
  if (!until) return;
  console.log(`${clock()}  nghỉ tới ${clock(new Date(until))} · hôm nay ${today.n} câu, còn ${todo.filter(needed).length} câu`);
  while (Date.now() < until) await new Promise(r => setTimeout(r, Math.min(30000, until - Date.now())));
  round = { at: Date.now(), n: 0 };
  if (today.day !== day()) today = { day: day(), n: 0 };
}
for (let k = 0; k < todo.length;) {
  await pace();
  // what tools/tao-giong.mjs made meanwhile is left out
  const list = [], size = HOURLY ? Math.min(LOT, HOURLY - round.n, DAILY - today.n) : LOT;
  while (k < todo.length && list.length < size) { if (needed(todo[k])) list.push(todo[k]); k++; }
  if (!list.length) break;
  console.log(`Lô ${++lotNo}: ${list.length} câu`);
  const { sr, wall, all, marks } = await batch(list);
  let peakAll = 0; for (const v of all) peakAll = Math.max(peakAll, Math.abs(v));
  if (!marks.length) console.log('  không nhận được câu nào');
  for (const j of list) {
    const m = marks.find(x => x.id === j.id), r = { lang: j.lang, text: j.text, ref: j.ref, res: m?.res || 'none', tries: m?.tries || 0, why: m?.why || [], delay: m?.delay };
    if (m?.res === 'ok') {
      const from = Math.max(0, Math.round((m.a - wall) / 1000 * sr)), x = all.slice(from, Math.round((m.z - wall) / 1000 * sr));
      let i0 = x.findIndex(v => Math.abs(v) > FLOOR), i1 = x.length - 1, peak = 0;
      while (i1 > 0 && Math.abs(x[i1]) <= FLOOR) i1--;
      for (const v of x) peak = Math.max(peak, Math.abs(v));
      r.peak = +peak.toFixed(2);
      if (i0 < 0 || peak < 0.01) r.res = 'silent';
      else {
        r.sec = +((i1 - i0) / sr).toFixed(2); r.cut = x.length - i1 < sr * 0.05;
        const y = x.slice(Math.max(0, i0 - Math.round(sr * 0.1)), i1 + Math.round(sr * 0.2));
        writeWav(join(OUT, `${j.id}${r.cut ? '-cat' : ''}.wav`), y, sr);
      }
    }
    results[j.id] = r;
    console.log(`  ${r.res === 'ok' && !r.cut ? 'OK ' : 'LỖI'} ${j.lang} ${r.sec ?? '-'}s${j.ref ? ` (edge-tts ${j.ref}s)` : ''} đỉnh ${r.peak ?? '-'} thử ${r.tries}${r.cut ? ' BỊ CẮT' : ''}${r.why.length ? ` [${r.why}]` : ''} ${r.res} | ${j.text.slice(0, 45)}`);
  }
  if (peakAll < 0.01) { console.log('  CẢ LÔ KHÔNG CÓ TIẾNG'); silentLots++; } else silentLots = 0;
  writeFileSync(join(OUT, 'ket-qua.json'), JSON.stringify(results, null, 1));
  if (PY && existsSync(PY)) toMp3();
  if (HOURLY) { round.n += list.length; today.n += list.length; writeFileSync(PACE, JSON.stringify(today)); }
  if (silentLots >= 2) {
    // (a locked screen, someone signed in from another computer): the slow pace tries again next hour, 24 times at most
    if (!HOURLY || ++quiet > 24) { console.log('Hai lô liền không có tiếng: dừng, lần sau chạy tiếp.'); break; }
    console.log('Hai lô liền không có tiếng: đợi vòng sau thử lại.');
    today.n -= Math.min(today.n, 2 * list.length); silentLots = 0; round.n = HOURLY; k = 0;
  } else if (!silentLots) quiet = 0;
  await new Promise(r => setTimeout(r, 1500));   // let Edge close its profile
}
// a file another program holds for a moment (Windows: EBUSY / EPERM / EACCES): try again for about 3 s; false when it stays held
function patient(work) {
  for (let i = 0; i < 12; i++) {
    try { work(); return true; } catch (e) { if (!/^(EBUSY|EPERM|EACCES)$/.test(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); }
  }
  return false;
}
// .mp3 like the server's; with --data each one then goes into the voice cache and the recording is removed
function toMp3() {
  const code = `import av,sys,glob,os

for f in glob.glob(os.path.join(sys.argv[1],'*.wav')):
    o=f[:-4]+'.mp3'
    if os.path.exists(o) or f.endswith('-cat.wav'): continue
    with av.open(f) as i, av.open(o+'.part','w',format='mp3') as d:
        s=d.add_stream('libmp3lame',rate=24000); s.bit_rate=48000; s.layout='mono'
        r=av.AudioResampler(format='s16p',layout='mono',rate=24000)
        for fr in list(i.decode(audio=0))+[None]:
            for g in r.resample(fr):
                for p in s.encode(g): d.mux(p)
        for p in s.encode(None): d.mux(p)
    os.replace(o+'.part',o)
`;
  const r = spawnSync(PY, ['-I', '-c', code, OUT], { encoding: 'utf8' });
  if (r.status) console.log(`  mp3 lỗi: ${(r.stderr || '').slice(-400)}`.trim());
  if (!DATA) return;
  const cache = join(DATA, 'tts-cache'); mkdirSync(cache, { recursive: true });
  let n = 0, late = 0;
  for (const j of jobs) {
    const mp3 = join(OUT, `${j.id}.mp3`), to = join(cache, `${j.id}.mp3`);
    if (!existsSync(mp3)) continue;
    // own temporary name: the server and tao-giong.mjs may be writing the same text at the same moment (<id>.mp3.part)
    const part = `${to}.thu.part`;
    const stored = patient(() => { if (!existsSync(to)) { copyFileSync(mp3, part); renameSync(part, to); n++; } });
    if (!stored) { patient(() => rmSync(part, { force: true })); late++; continue; }   // stays in OUT, stored after the next lot
    patient(() => { rmSync(mp3, { force: true }); rmSync(join(OUT, `${j.id}.wav`), { force: true }); });
  }
  console.log(`  đưa vào kho giọng: ${n} câu${late ? `, ${late} câu đang bị giữ, để sau` : ''}`);
}
const rs = jobs.map(j => results[j.id]).filter(Boolean), good = rs.filter(r => r.res === 'ok' && !r.cut);
console.log(`XONG: đạt ${good.length}/${jobs.length}, thử lại ${rs.filter(r => r.tries > 1).length} câu, ${Math.round((Date.now() - t0) / 1000)} giây.`);
process.exit(0);
