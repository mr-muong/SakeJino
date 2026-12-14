// Server voice: reads text aloud with Piper (offline, free) for devices whose browser has no voice for the language
// (for example Chrome on a Windows PC without a Vietnamese voice). Optional: when the Piper folder is missing,
// /api/tts answers { ok: false } and the pages simply stay silent as before.
//   <tts>/.venv/Scripts/python.exe (Windows) or <tts>/.venv/bin/python, with the pip package piper-tts
//   <tts>/voices/vi_VN-vais1000-medium.onnx (+ .json), en_US-lessac-medium.onnx (+ .json)
// <tts> = env DKP_TTS, else the folder 'tts' next to the data folder (C:\DaoKhamPha\tts on the mini PC, ./tts here).
// Each text is made once and kept as a .wav in <data>/tts-cache; later requests send the file straight away.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const MAX_TEXT = 600;            // characters; longer texts are refused (a passage is read in parts by the page)
const MAX_FILES = 6000;          // cache size: the oldest files go when there are more
const PER_MIN = 60;              // new texts per minute per visitor (cached ones are free)
const TIMEOUT_MS = 30000;

export function createTts({ dataDir, quiet = false }) {
  const base = resolve(process.env.DKP_TTS || join(dataDir, '..', 'tts'));
  const py = [join(base, '.venv', 'Scripts', 'python.exe'), join(base, '.venv', 'bin', 'python')].find(existsSync);
  const voices = join(base, 'voices');
  const ok = !!py && existsSync(join(voices, 'vi_VN-vais1000-medium.onnx')) && existsSync(join(voices, 'en_US-lessac-medium.onnx'));
  const cache = join(dataDir, 'tts-cache');
  if (ok) mkdirSync(cache, { recursive: true });
  if (!quiet) console.log(ok ? `Server voice: Piper in ${base}` : `Server voice: off (no Piper in ${base})`);

  let worker = null, ready = null, seq = 0, made = 0;
  const waiting = new Map();
  function start() {
    worker = spawn(py, [join(HERE, 'tts-worker.py'), voices], { env: { ...process.env, PYTHONUTF8: '1' }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    let buf = '';
    ready = new Promise((res, rej) => {
      worker.stdout.on('data', d => {
        buf += d;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1);
          let msg; try { msg = JSON.parse(line); } catch { continue; }
          if (msg.ready) { res(); continue; }
          const w = waiting.get(msg.id); if (w) { waiting.delete(msg.id); w(msg); }
        }
      });
      worker.on('exit', code => {
        rej(new Error(`tts worker stopped (${code})`));
        for (const w of waiting.values()) w({ ok: false, error: 'worker stopped' });
        waiting.clear(); worker = null;
      });
    });
    worker.stderr.on('data', d => { if (!quiet && !/Deprecation/.test(d)) process.stderr.write(`[tts] ${d}`); });
    ready.catch(() => {});
  }

  function trim() {
    const files = readdirSync(cache).filter(f => f.endsWith('.wav')).map(f => ({ f, t: statSync(join(cache, f)).mtimeMs }));
    if (files.length <= MAX_FILES) return;
    files.sort((a, b) => a.t - b.t).slice(0, files.length - MAX_FILES + 500).forEach(x => { try { unlinkSync(join(cache, x.f)); } catch { /* in use */ } });
  }

  const hits = new Map();   // visitor -> [minute, count]
  function allow(who) {
    const m = Math.floor(Date.now() / 60000), h = hits.get(who);
    if (!h || h[0] !== m) { hits.set(who, [m, 1]); if (hits.size > 5000) hits.clear(); return true; }
    return ++h[1] <= PER_MIN;
  }

  // Returns the wav bytes for { lang, text, speed }, making it first when needed. Throws { status } on bad input.
  async function wav({ lang, text, speed = 1 }, who = '') {
    if (!ok) throw Object.assign(new Error('off'), { status: 503 });
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!['vi', 'en'].includes(lang) || !text || text.length > MAX_TEXT) throw Object.assign(new Error('bad'), { status: 400 });
    speed = Math.round(Math.max(0.5, Math.min(1.5, +speed || 1)) * 20) / 20;
    const file = join(cache, `${createHash('sha256').update(`${lang}|${speed}|${text}`).digest('hex').slice(0, 32)}.wav`);
    if (existsSync(file)) return readFile(file);
    if (!allow(who)) throw Object.assign(new Error('busy'), { status: 429 });
    if (!worker) start();
    await ready;
    const id = ++seq;
    const res = await new Promise(done => {
      waiting.set(id, done);
      setTimeout(() => { if (waiting.delete(id)) done({ ok: false, error: 'timeout' }); }, TIMEOUT_MS);
      worker.stdin.write(JSON.stringify({ id, lang, text, out: file, speed }) + '\n');
    });
    if (!res.ok) throw Object.assign(new Error(res.error || 'tts'), { status: 500 });
    if (++made % 200 === 0) trim();
    return readFile(file);
  }

  return { ok, wav, stop: () => worker?.kill() };
}
