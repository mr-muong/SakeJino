// Speech recognition for English speaking practice (THIET-KE-BAI-NOI.md): faster-whisper in the same Python as the
// server voice (<tts>/.venv), model in <tts>/asr (deploy/cai-nghe-noi.ps1 installs both once). Runs on the mini PC
// only: the child's voice does not leave the house. One Python worker, one recording at a time (it uses the CPU).
// Off (ok = false) when the package or the model is missing: recordings are then kept for a grown-up to listen to.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MODEL = 'base.en';
const TIMEOUT_MS = 30000;

export function createAsr({ dataDir, quiet = false }) {
  const base = resolve(process.env.DKP_TTS || join(dataDir, '..', 'tts'));
  const py = [join(base, '.venv', 'Scripts', 'python.exe'), join(base, '.venv', 'bin', 'python')].find(existsSync);
  const models = join(base, 'asr');
  const lib = join(base, '.venv', 'lib');
  const site = py ? [join(base, '.venv', 'Lib', 'site-packages'), ...(existsSync(lib) ? readdirSync(lib).map(d => join(lib, d, 'site-packages')) : [])] : [];
  const ok = !!py && site.some(d => existsSync(join(d, 'faster_whisper'))) && existsSync(join(models, `models--Systran--faster-whisper-${MODEL}`));
  if (!quiet) console.log(ok ? `Speech recognition: faster-whisper ${MODEL} in ${models}` : `Speech recognition: off (no faster-whisper / model in ${base})`);

  let seq = 0, worker = null, lastError = '';
  function start() {
    // HF_HUB_OFFLINE: never download from the server (the install script does that, once)
    const proc = spawn(py, ['-I', join(HERE, 'asr-worker.py'), models, MODEL],
      { env: { ...process.env, PYTHONUTF8: '1', HF_HUB_OFFLINE: '1' }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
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
        rej(new Error(`asr worker stopped (${code})`));
        for (const f of w.waiting.values()) f({ ok: false, error: 'worker stopped' });
        w.waiting.clear(); if (worker === w) worker = null;
      });
    });
    proc.stderr.on('data', d => { if (!quiet && !/Warning|warn\(/.test(d)) process.stderr.write(`[asr] ${d}`); });
    w.ready.catch(e => { lastError = e.message; });
    return (worker = w);
  }

  // Hears the recording `inFile` (any format the browser made); writes a small Opus copy to `outFile` when given.
  // Resolves { ok, text, sec } or { ok: false, error }.
  async function hear(inFile, prompt, outFile = '') {
    if (!ok) return { ok: false, error: 'off' };
    const w = worker || start();
    try { await w.ready; } catch (e) { return { ok: false, error: e.message }; }
    const id = ++seq;
    const r = await new Promise(done => {
      w.waiting.set(id, done);
      setTimeout(() => { if (w.waiting.delete(id)) done({ ok: false, error: 'timeout' }); }, TIMEOUT_MS);
      w.proc.stdin.write(JSON.stringify({ id, in: inFile, prompt, out: outFile }) + '\n');
    });
    if (!r.ok) lastError = r.error || '';
    return r;
  }
  // with the server: the model loads once (about a second) before the first child speaks
  const warm = () => { if (ok && !worker) start(); };
  return { ok, hear, warm, model: MODEL, lastError: () => lastError, stop: () => worker?.proc.kill() };
}

// ── checking what was heard against the sentence asked (also used by the page) ──
const clean = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');   // it's = its, Tom's = Toms
// Each word of the sentence: heard or not (longest common run of words, so one missed word does not shift the rest).
// score = share of the sentence's words heard (0..1).
export function matchWords(expected, heard) {
  const words = String(expected || '').trim().split(/\s+/).filter(w => /[a-z0-9]/i.test(w));
  const A = words.map(clean), b = String(heard || '').split(/[\s,.!?;:"]+/).map(clean).filter(Boolean);
  const L = Array.from({ length: A.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = A[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Array(A.length).fill(false);
  for (let i = 0, j = 0; i < A.length && j < b.length;) {
    if (A[i] === b[j]) { ok[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { words: words.map((w, i) => ({ w, ok: ok[i] })), score: A.length ? ok.filter(Boolean).length / A.length : 0 };
}
