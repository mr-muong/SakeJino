// Server voice: reads text aloud for the pages. Two kinds of voice:
//  - online (natural) voices: Microsoft's HoaiMy (Vietnamese) and Jenny (English). While the site is being tried they
//    come through the Python package edge-tts; later through Azure Speech (the user's own key). Needs the internet.
//  - Piper (offline, free) with one Vietnamese and one English voice: used when the online voice cannot be reached.
// Settings, all optional, in <data>/config.json:
//   "voice": { "engine": "edge" | "azure" | "piper",          (default: edge when the package is there, else piper)
//              "vi": "vi-VN-HoaiMyNeural", "en": "en-US-JennyNeural",
//              "azure": { "region": "southeastasia", "keyFile": "C:\\DaoKhamPha\\azure-speech-key.txt" } }
// Files: <tts>/.venv (python with piper-tts and edge-tts), <tts>/voices/*.onnx (Piper). <tts> = env DKP_TTS, else the
// folder 'tts' next to the data folder (C:\DaoKhamPha\tts on the mini PC, ./tts here).
// Each text is made once and kept in <data>/tts-cache (.mp3 online voice, .wav Piper); later requests send the file.
// Two Python workers: Piper (one text at a time, CPU) and edge (several texts at once, network).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const MAX_TEXT = 600;            // characters; longer texts are refused (a passage is read in parts by the page)
const MAX_MISSED = 1000;         // texts remembered as heard in Piper's voice
const MAX_FILES = 40000;         // cache size: the oldest files go when there are more (the voices made ahead are over 10 000)
const PER_MIN = 60;              // new texts per minute per visitor (cached ones are free)
const TIMEOUT_MS = 30000;
const ONLINE_TIMEOUT_MS = 30000;   // the online voice keeps working in the background: give it time
const ONLINE_REST_MS = 60000;    // after two failures in a row of the online voice, Piper alone for a minute
const QUICK_MS = 1000;           // a new text: wait this long for the online voice, then Piper reads it this time (the
                                 // online voice goes on making it in the background, ready for the next time)
const NAMES = { 'vi-VN-HoaiMyNeural': 'HoaiMy', 'vi-VN-NamMinhNeural': 'NamMinh', 'en-US-JennyNeural': 'Jenny', 'en-US-AnaNeural': 'Ana',
  'en-US-AvaNeural': 'Ava', 'en-US-AriaNeural': 'Aria', 'en-US-GuyNeural': 'Guy', 'en-US-AndrewNeural': 'Andrew', 'en-GB-SoniaNeural': 'Sonia' };

export function createTts({ dataDir, config = {}, quiet = false, noPiper = false, idle = false }) {
  const base = resolve(process.env.DKP_TTS || join(dataDir, '..', 'tts'));
  const py = [join(base, '.venv', 'Scripts', 'python.exe'), join(base, '.venv', 'bin', 'python')].find(existsSync);
  const voices = join(base, 'voices');
  const piper = !!py && existsSync(join(voices, 'vi_VN-vais1000-medium.onnx')) && existsSync(join(voices, 'en_US-lessac-medium.onnx'));
  const lib = join(base, '.venv', 'lib');
  const site = py ? [join(base, '.venv', 'Lib', 'site-packages'), ...(existsSync(lib) ? readdirSync(lib).map(d => join(lib, d, 'site-packages')) : [])] : [];
  const edgeThere = site.some(d => existsSync(join(d, 'edge_tts')));
  const vc = config.voice || {};
  const azureKey = () => { try { return vc.azure?.keyFile ? readFileSync(vc.azure.keyFile, 'utf8').trim() : (vc.azure?.key || ''); } catch { return ''; } };
  const engine = vc.engine === 'azure' ? (vc.azure?.region && azureKey() ? 'azure' : null)
    : vc.engine === 'piper' ? null
    : edgeThere ? 'edge' : null;
  const online = { vi: vc.vi || 'vi-VN-HoaiMyNeural', en: vc.en || 'en-US-JennyNeural' };
  const ok = piper || !!engine;
  const cache = join(dataDir, 'tts-cache');
  if (ok) mkdirSync(cache, { recursive: true });
  // The test copy (dev.sakejino.com) has its own data folder: it also reads the voices made for the real site
  const main = join(base, '..', 'data', 'tts-cache'), shared = resolve(main) !== resolve(cache) && existsSync(main) ? main : null;
  if (!quiet) console.log(ok ? `Server voice: ${engine ? `${engine} (${online.vi}, ${online.en})` : 'online off'}${piper ? ' + Piper' : ''} in ${base}` : `Server voice: off (no Piper or edge-tts in ${base})`);

  let seq = 0, made = 0, restUntil = 0, fails = 0, lastError = '';
  const workers = {};   // role -> { proc, ready, waiting }
  function start(role) {
    const proc = spawn(py, [join(HERE, 'tts-worker.py'), role, voices], { env: { ...process.env, PYTHONUTF8: '1' }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const w = { proc, waiting: new Map() };
    let buf = '';
    w.ready = new Promise((res, rej) => {
      proc.stdout.on('data', d => {
        buf += d;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1);
          let msg; try { msg = JSON.parse(line); } catch { continue; }
          if (msg.ready) { res(); continue; }
          const f = w.waiting.get(msg.id); if (f) { w.waiting.delete(msg.id); f(msg); }
        }
      });
      proc.on('exit', code => {
        rej(new Error(`tts ${role} worker stopped (${code})`));
        for (const f of w.waiting.values()) f({ ok: false, error: 'worker stopped' });
        w.waiting.clear(); if (workers[role] === w) delete workers[role];
      });
    });
    proc.stderr.on('data', d => { if (!quiet && !/Deprecation/.test(d)) process.stderr.write(`[tts ${role}] ${d}`); });
    w.ready.catch(() => {});
    return (workers[role] = w);
  }
  async function ask(role, job, ms) {
    const w = workers[role] || start(role);
    try { await w.ready; } catch (e) { return { ok: false, error: e.message }; }
    const id = ++seq;
    return new Promise(done => {
      w.waiting.set(id, done);
      setTimeout(() => { if (w.waiting.delete(id)) done({ ok: false, error: 'timeout' }); }, ms);
      w.proc.stdin.write(JSON.stringify({ id, ...job }) + '\n');
    });
  }

  // Azure Speech: one HTTPS request per text (SSML), mp3 back
  async function azure(lang, text, speed, out) {
    const voice = online[lang], esc = s => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
    const ssml = `<speak version="1.0" xml:lang="${voice.slice(0, 5)}"><voice name="${voice}"><prosody rate="${Math.round((speed - 1) * 100)}%">${esc(text)}</prosody></voice></speak>`;
    const r = await fetch(`https://${vc.azure.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST', signal: AbortSignal.timeout(ONLINE_TIMEOUT_MS),
      headers: { 'Ocp-Apim-Subscription-Key': azureKey(), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'dkp' },
      body: ssml,
    });
    if (!r.ok) throw new Error(`azure ${r.status}`);
    await writeFile(out + '.part', Buffer.from(await r.arrayBuffer()));
    await rename(out + '.part', out);
  }

  function trim() {
    const files = readdirSync(cache).filter(f => /\.(wav|mp3)$/.test(f)).map(f => ({ f, t: statSync(join(cache, f)).mtimeMs }));
    if (files.length <= MAX_FILES) return;
    files.sort((a, b) => a.t - b.t).slice(0, files.length - MAX_FILES + 500).forEach(x => { try { unlinkSync(join(cache, x.f)); } catch { /* in use */ } });
  }

  const hits = new Map();   // visitor -> [minute, count]
  function allow(who) {
    const m = Math.floor(Date.now() / 60000), h = hits.get(who);
    if (!h || h[0] !== m) { hits.set(who, [m, 1]); if (hits.size > 5000) hits.clear(); return true; }
    return ++h[1] <= PER_MIN;
  }
  const thereOf = file => (existsSync(file) ? file : shared && existsSync(join(shared, basename(file))) ? join(shared, basename(file)) : null);
  const fileOf = (key, ext) => join(cache, `${createHash('sha256').update(key).digest('hex').slice(0, 32)}.${ext}`);

  // Texts a kid heard in Piper's voice because the natural one was not there: kept in <data>/tts-thieu.json so
  // tools/tao-giong.mjs makes them next time ({ '<lang>|<speed>|<text>': times heard }, the newest MAX_MISSED).
  const missFile = join(dataDir, 'tts-thieu.json');
  let missed = null, missTimer = 0;
  function saveMissed() {
    clearTimeout(missTimer); missTimer = 0;
    try { writeFileSync(missFile, JSON.stringify(Object.fromEntries(missed), null, 1)); } catch { /* disk full, or the folder is gone */ }
  }
  function noteMissed(lang, text, speed) {
    if (!missed) { try { missed = new Map(Object.entries(JSON.parse(readFileSync(missFile, 'utf8')))); } catch { missed = new Map(); } }
    const k = `${lang}|${speed}|${text}`, n = (missed.get(k) || 0) + 1;
    missed.delete(k); missed.set(k, n);
    if (missed.size > MAX_MISSED) missed.delete(missed.keys().next().value);
    if (!missTimer) { missTimer = setTimeout(saveMissed, 5000); missTimer.unref?.(); }
  }

  // Returns { bytes, type, voice } for { lang, text, speed }, making it first when needed. Throws { status } on bad input.
  // The online voice first; Piper when it fails (no internet, the service refused) or when it is off.
  // ready: only a natural voice that is there already, else null (a page fetching what it will read soon)
  async function audio({ lang, text, speed = 1, ready = false }, who = '') {
    if (!ok) throw Object.assign(new Error('off'), { status: 503 });
    if (piper && !workers.piper) start('piper');   // (started with the server; again here if one stopped)
    if (engine === 'edge' && !workers.edge) start('edge');
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!['vi', 'en'].includes(lang) || !text || text.length > MAX_TEXT) throw Object.assign(new Error('bad'), { status: 400 });
    speed = Math.round(Math.max(0.5, Math.min(1.5, +speed || 1)) * 20) / 20;
    const onlineFile = engine && fileOf(`${online[lang]}|${speed}|${text}`, 'mp3');
    const piperFile = piper && fileOf(`${lang}|${speed}|${text}`, 'wav');
    const send = async (file, kind) => ({ bytes: await readFile(file), type: kind === 'piper' ? 'audio/wav' : 'audio/mpeg', voice: kind === 'piper' ? 'Piper' : NAMES[online[lang]] || online[lang] });
    const there = onlineFile && thereOf(onlineFile);
    if (there) return send(there, engine);
    if (ready) return null;
    const tryOnline = onlineFile && Date.now() >= restUntil;
    const piperReads = () => { if (onlineFile) noteMissed(lang, text, speed); return send(piperFile, 'piper'); };
    if (!tryOnline && piperFile && existsSync(piperFile)) return piperReads();
    // only Piper's copy so far (made while the online voice was slow or away): send it, and make the natural one for next time
    if (tryOnline && piperFile && existsSync(piperFile)) { makeOnline(lang, text, speed, onlineFile); return piperReads(); }
    if (!allow(who)) throw Object.assign(new Error('busy'), { status: 429 });
    let piperJob = null;
    if (tryOnline) {
      const job = makeOnline(lang, text, speed, onlineFile);
      // Piper there too: it starts at once, so its voice is ready when the online one is late
      if (piperFile) piperJob = ask('piper', { lang, text, out: piperFile, speed }, TIMEOUT_MS);
      const won = await Promise.race([job, ...(piperFile ? [new Promise(r => setTimeout(() => r('slow'), QUICK_MS))] : [])]);
      if (won === true) return send(onlineFile, engine);
      if (!piperFile) throw Object.assign(new Error('online'), { status: 502 });
    }
    const res = await (piperJob || ask('piper', { lang, text, out: piperFile, speed }, TIMEOUT_MS));
    if (!res.ok) throw Object.assign(new Error(res.error || 'tts'), { status: 500 });
    if (++made % 200 === 0) trim();
    return piperReads();
  }

  // Makes the online voice's file (once, however many ask for it at the same time); resolves true / false
  const making = new Map();
  function makeOnline(lang, text, speed, file) {
    if (making.has(file)) return making.get(file);
    const job = (async () => {
      try {
        if (engine === 'azure') await azure(lang, text, speed, file);
        else {
          const res = await ask('edge', { voice: online[lang], text, out: file, rate: `${speed >= 1 ? '+' : ''}${Math.round((speed - 1) * 100)}%` }, ONLINE_TIMEOUT_MS);
          if (!res.ok) throw new Error(res.error || 'edge');
        }
        if (++made % 200 === 0) trim();
        fails = 0;
        return true;
      } catch (e) {
        // one slow or failed text (a busy moment) is not a broken connection; two in a row are
        if (++fails >= 2) restUntil = Date.now() + ONLINE_REST_MS;
        lastError = String(e.message || e).replace(/\s+/g, ' ').slice(0, 300);
        if (!quiet) console.error(`[tts] online voice failed${fails >= 2 ? ', Piper for a minute' : ''}: ${String(e.message || e).slice(0, 160)}`);
        return false;
      } finally { making.delete(file); }
    })();
    making.set(file, job);
    return job;
  }

  // Texts a page will read soon (POST /api/tts { warm: [...] }): made in the background, two at a time, so what a kid
  // asks for right now still goes first. Returns how many were new.
  const warmQueue = [];
  let warmRunning = 0;
  function warmLater(items, who = '') {
    if (!engine || Date.now() < restUntil) return 0;
    let n = 0;
    for (const it of (Array.isArray(items) ? items : []).slice(0, 60)) {
      const lang = it?.lang, text = String(it?.text || '').replace(/\s+/g, ' ').trim();
      if (!['vi', 'en'].includes(lang) || !text || text.length > MAX_TEXT) continue;
      const speed = Math.round(Math.max(0.5, Math.min(1.5, +it.speed || 1)) * 20) / 20;
      const file = fileOf(`${online[lang]}|${speed}|${text}`, 'mp3');
      if (thereOf(file) || making.has(file) || warmQueue.some(q => q.file === file)) continue;
      if (!allow(`w${who}`) || warmQueue.length >= 400) break;   // its own count: a kid's own requests are not held back
      warmQueue.push({ lang, text, speed, file }); n++;
    }
    const pump = () => {
      while (warmRunning < 2 && warmQueue.length && Date.now() >= restUntil) {
        const q = warmQueue.shift(); warmRunning++;
        makeOnline(q.lang, q.text, q.speed, q.file).finally(() => { warmRunning--; pump(); });
      }
    };
    pump();
    return n;
  }

  // Made ahead by tools/tao-giong.mjs: the online voice of one text, unless it is there already. Resolves 'had' / 'made' / 'failed'.
  async function warm({ lang, text, speed = 1 }) {
    if (!engine) return 'failed';
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!['vi', 'en'].includes(lang) || !text || text.length > MAX_TEXT) return 'failed';
    speed = Math.round(Math.max(0.5, Math.min(1.5, +speed || 1)) * 20) / 20;
    const file = fileOf(`${online[lang]}|${speed}|${text}`, 'mp3');
    if (existsSync(file)) return 'had';
    return (await makeOnline(lang, text, speed, file)) ? 'made' : 'failed';
  }
  // is the online voice of this text made already? (tools/tao-giong.mjs --check)
  const has = ({ lang, text, speed = 1 }) => {
    if (!engine || !online[lang]) return false;
    text = String(text || '').replace(/\s+/g, ' ').trim();
    speed = Math.round(Math.max(0.5, Math.min(1.5, +speed || 1)) * 20) / 20;
    return existsSync(fileOf(`${online[lang]}|${speed}|${text}`, 'mp3'));
  };

  // start both workers with the server, so the first texts of the day do not wait for Python to load
  if (piper && !noPiper && !idle) start('piper');
  if (engine === 'edge' && !idle) start('edge');

  // what GET /api/tts tells the pages: which voices the server reads with
  const info = () => ({ ok, online: engine ? { vi: NAMES[online.vi] || online.vi, en: NAMES[online.en] || online.en } : null, piper });
  // for the admin's System page: how the voice is doing, and the cache of made texts
  function details() {
    let files = 0, bytes = 0, mp3 = 0;
    try { for (const f of readdirSync(cache)) { if (!/\.(wav|mp3)$/.test(f)) continue; files++; if (f.endsWith('.mp3')) mp3++; try { bytes += statSync(join(cache, f)).size; } catch { /* gone */ } } } catch { /* no cache */ }
    return { ok, engine: engine || '', voices: { vi: NAMES[online.vi] || online.vi, en: NAMES[online.en] || online.en }, piper,
      restUntil: restUntil > Date.now() ? restUntil : 0, fails, lastError, made, waiting: warmQueue.length, busy: making.size,
      cache: { files, mp3, bytes, max: MAX_FILES } };
  }
  // the admin asks the online voice again now, instead of after its rest
  const retry = () => { restUntil = 0; fails = 0; };
  return { ok, info, details, retry, audio, warm, warmLater, has, engine, lastError: () => lastError, stop: () => { if (missTimer) saveMissed(); Object.values(workers).forEach(w => w.proc.kill()); } };
}
