// One spoken take for a test question (THIET-KE-BAI-NOI.md step 4): the same microphone handling as the speaking game
// (js/games/speak.js): clean-up settings first, the iPhone audio session while recording, stop after a short quiet,
// at most 15 s. The take goes to /api/audio (server/audio.mjs), which says what it heard and whether it passes.
import { acct } from './account.js';
import { stopSpeaking, micSession } from './sound.js';

const MAX_MS = 15000, QUIET_MS = 1300;
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export const canSend = () => !!(acct.user && acct.kidId != null) && !sessionStorage.getItem('dkp.view');
export const takeId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

let stream = null;
async function getMic() {
  micSession(true);
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
  catch (e) { if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') throw e; return navigator.mediaDevices.getUserMedia({ audio: true }); }
}
// the microphone off (leaving the question or the test)
export function micClose() { stream?.getTracks().forEach(x => x.stop()); stream = null; micSession(false); }

// Record one take. onLevel(0..1) for a level bar. Resolves with a Blob; rejects with the browser's error (no microphone).
// The returned object's stop() ends the take (letting go of 🎤). hold: no stop after a quiet moment (the finger decides).
export function recordTake(onLevel = () => {}, { hold = true } = {}) {
  let rec = null, stopT = 0, want = false;   // want: stop asked before the microphone was ready
  const stop = () => { want = true; if (rec && rec.state === 'recording') rec.stop(); };
  const done = (async () => {
    stopSpeaking();
    stream = stream || await getMic();
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported?.(x)) || '';
    const chunks = [];
    rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const out = new Promise(res => {
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => { clearTimeout(stopT); onLevel(0); res(new Blob(chunks, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] })); };
    });
    rec.start();
    if (want) { rec.stop(); return out; }
    stopT = setTimeout(stop, MAX_MS);
    try {   // the level bar, and stop by itself after the child spoke and then was quiet a moment
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume?.();
      const an = ctx.createAnalyser(); an.fftSize = 512;
      const src = ctx.createMediaStreamSource(stream); src.connect(an);
      const buf = new Uint8Array(an.fftSize), t0 = Date.now();
      let spoke = false, quiet = 0;
      const tick = () => {
        if (rec.state !== 'recording') { src.disconnect(); ctx.close?.(); return; }
        an.getByteTimeDomainData(buf);
        let sum = 0; for (let k = 0; k < buf.length; k++) { const v = (buf[k] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        onLevel(Math.min(1, rms * 6));
        if (rms > 0.04) { spoke = true; quiet = Date.now(); } else if (!hold && spoke && Date.now() - quiet > QUIET_MS && Date.now() - t0 > 1200) { stop(); return; }
        requestAnimationFrame(tick);
      };
      tick();
    } catch { /* no level bar: the child taps to stop */ }
    return out;
  })();
  return { done, stop };
}

// Send a take: { id, score, pass, words } from the server, or null (no account, offline, refused)
export async function sendTake({ id, blob, ref, att, q, say }) {
  if (!canSend()) return null;
  const qs = new URLSearchParams({ kid: acct.kidId, ref: String(ref).replace(/[^\w.-]/g, '.').slice(0, 60), att, q, say });
  try {
    const r = await fetch(`/api/audio/${id}?${qs}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type || 'audio/webm' }, body: blob });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
