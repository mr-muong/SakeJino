// Âm thanh hiệu ứng tổng hợp bằng Web Audio (không cần file) + giọng đọc của máy.
import { state } from './store.js';

// iPhone / iPad: a page that makes sound with Web Audio counts as 'ambient' sound, which the silent switch mutes
// (sound effects, and with them the reading). This is a learning page the kid listens to, like a video: ask Safari
// (16.4+) to treat it as 'playback', which the silent switch leaves on. Older Safari ignores it.
try { if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
// A 'playback' session cannot record (iPhone: getUserMedia fails with InvalidStateError): the speaking part asks for
// 'play-and-record' while it uses the microphone, and gives 'playback' back when it ends.
export function micSession(on) {
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback'; } catch { /* not supported */ }
}

let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.15) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

// Rung nhẹ trên điện thoại/tablet Android (iPhone/iPad không hỗ trợ, tự bỏ qua)
export function haptic(pattern) {
  const touched = navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
  if (state.sound && touched && navigator.vibrate) { try { navigator.vibrate(pattern); } catch { /* bỏ qua */ } }
}

export const sfx = {
  tap() { haptic(8); if (state.sound) tone(660, 0, 0.06, 'triangle', 0.08); },
  pick() { haptic(15); if (state.sound) tone(520, 0, 0.07, 'triangle', 0.08); },
  drop() { haptic(10); if (state.sound) tone(760, 0, 0.07, 'triangle', 0.08); },
  trash() { haptic([10, 30, 10]); if (state.sound) tone(240, 0, 0.12, 'triangle', 0.08); },
  move() { if (state.sound) tone(420, 0, 0.08, 'square', 0.04); },
  collect() { haptic(20); if (state.sound) { tone(880, 0, 0.12, 'triangle'); tone(1320, 0.08, 0.18, 'triangle'); } },
  crash() { haptic([60, 40, 60]); if (state.sound) { tone(180, 0, 0.25, 'sawtooth', 0.08); tone(120, 0.1, 0.3, 'sawtooth', 0.08); } },
  win() { haptic([30, 50, 30, 50, 80]); if (state.sound) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.12)); },
  oops() { haptic(25); if (state.sound) { tone(500, 0, 0.12, 'sine'); tone(380, 0.12, 0.2, 'sine'); } },
};

// ── Giọng đọc ──
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let voices = [];
function loadVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) {
  loadVoices();
  if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); else synth.onvoiceschanged = loadVoices;
  // Safari on iPad / iPhone keeps speech silent until the first speak() runs inside a touch.
  // Speak an empty line on the first touch so the later automatic readings (after a page opens) are heard.
  let spoke = false;
  const unlock = () => {
    loadVoices();
    if (!spoke) { spoke = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* ignore */ } }
    unlockAudio();
    if (!audioEl || audioOpen) { window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('touchend', unlock, true); }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

// Safari often gives an empty voice list at first (and sometimes no voiceschanged event): ask again.
const LOCALE = { vi: 'vi-VN', en: 'en-US' };
// Parents' choice on this device (voices differ from device to device): { vi: { voice, rate }, en: { voice, rate } }
// voice '' = the server's natural voice when online (else the device's best), 'device' = the device's best voice,
// 'server' = the server always, else a device voice name; rate 0.6–1.4 times our usual speed
const SKEY = 'dkp-speech';
let pref = { vi: { voice: '', rate: 1 }, en: { voice: '', rate: 1 } };
try { const p = JSON.parse(localStorage.getItem(SKEY) || '{}'); for (const l of ['vi', 'en']) pref[l] = { ...pref[l], ...(p[l] || {}) }; } catch { /* keep the defaults */ }
export const speechPref = lang => pref[lang];
export function setSpeechPref(lang, patch) {
  pref[lang] = { ...pref[lang], ...patch };
  try { localStorage.setItem(SKEY, JSON.stringify(pref)); } catch { /* private mode */ }
}
const langOk = (v, lang) => v.lang.toLowerCase().replace('_', '-').startsWith(lang);
// better voices first: the natural / neural / enhanced ones, then Google's, then American English for English
const quality = (v, lang) => (/natural|neural|online|premium|enhanced|siri/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0)
  + (lang === 'en' && /en[-_]us/i.test(v.lang) ? 1 : 0) - (/compact|eloquence|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|organ|jester|superstar|wobble|albert|bahh/i.test(v.name) ? 5 : 0);
export function voiceList(lang) {
  if (!voices.length) loadVoices();
  return voices.filter(v => langOk(v, lang)).sort((a, b) => quality(b, lang) - quality(a, lang));
}
export const serverVoice = () => server === true;
function voiceFor(lang) {
  const list = voiceList(lang), want = pref[lang]?.voice;
  return (want && !['server', 'device'].includes(want) && list.find(v => v.name === want)) || list[0] || null;
}

// Safari on iPad / iPhone leaves voices the user downloaded (e.g. Vietnamese "Linh") out of getVoices(),
// yet speaks them when asked by language tag. So there we always try.
const IOS = typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// ── Server voice ──
// Our server reads with Microsoft's natural voices (HoaiMy, Jenny: needs the internet) and keeps Piper (offline) for
// when those cannot be reached (server/tts.mjs). Each text is made once there and kept.
// While the device is online the natural voice is the default; offline the device's own voice reads, and the page
// says so once; when the connection comes back the natural voice comes back too.
let server = null;   // null = not asked yet, then true / false
let online = null;   // { vi: 'HoaiMy', en: 'Jenny' } when the server has natural voices
let netDown = false; // the last call to the server failed for want of a connection
const canFetch = typeof fetch !== 'undefined' && typeof location !== 'undefined' && /^https?:/.test(location.protocol);
let lockedUntil = 0; // not signed in: the server refused; asked again a little later (the family may sign in meanwhile)
// rejects only when there is no connection; a site without our server (no /api) simply has no server voice
const ask = () => fetch('/api/tts', { cache: 'no-store' }).then(r => (r.ok ? r.json().catch(() => ({})) : {})).then(j => { server = !!j.ok; online = j.online || null; return true; });
// One bad moment while the page opens must not leave the whole visit with the device's voice: keep asking
const serverCheck = canFetch ? ask().catch(() => ask()).catch(() => lostNet()) : Promise.resolve();
export const onlineVoice = lang => (online && !netDown ? online[lang] : null);
export const serverReady = serverCheck;

// notices for the page (app.js shows them): 'offline', 'back', 'none' (offline and no voice on the device)
let notice = null;
export function onVoiceNotice(cb) { notice = cb; }
let probe = null;
function lostNet() {
  if (netDown) return;
  netDown = true;
  notice?.('offline');
  // try again when the browser says it is online, after 3 s, and every 5 s
  const again = () => ask().then(() => {
    if (!netDown) return;
    netDown = false; clearInterval(probe); probe = null;
    window.removeEventListener('online', again);
    notice?.('back');
  }).catch(() => {});
  window.addEventListener('online', again);
  setTimeout(again, 3000);
  probe = setInterval(again, 5000);
}

let player = null, playId = 0;
// iPhone / iPad play sound only from an audio element first played inside a touch: keep one and reuse it
const audioEl = typeof Audio !== 'undefined' ? new Audio() : null;
let audioOpen = false;
function unlockAudio() {
  if (!audioEl || audioOpen) return;
  // a few silent samples (a WAV file made here: the page's rules allow blob: sounds, not data:)
  const b = new Uint8Array(46), v = new DataView(b.buffer), str = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
  str(0, 'RIFF'); v.setUint32(4, 38, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, 2, true);
  const url = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  audioEl.src = url;
  audioEl.play().then(() => { audioOpen = true; }).catch(() => {}).finally(() => setTimeout(() => URL.revokeObjectURL(url), 1000));
}
function stopServer() { playId++; if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; } }
const ttsFetch = (text, lang, rate) => fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, text, speed: rate }), signal: AbortSignal.timeout?.(20000) });
// Natural voices already fetched on this page (key -> Blob, the newest KEEP): a tap on 🔊 or the next question speaks at
// once. Piper's copies are not kept: the natural one may be there next time.
const KEEP = 80, kept = new Map();
function keep(k, blob) { kept.delete(k); kept.set(k, blob); if (kept.size > KEEP) kept.delete(kept.keys().next().value); }
// What the page will read soon, fetched quietly two at a time; only voices the server has ready (204 = not yet)
let soon = [], fetching = 0;
function fetchSoon(items) {
  soon = items.filter(x => !kept.has(`${x.lang}|${x.speed}|${x.text}`));   // a new lesson replaces the old one's list
  const pump = () => {
    while (fetching < 2 && soon.length && !netDown) {
      const x = soon.shift(); fetching++;
      fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...x, ready: true }) })
        .then(async r => { if (r.status === 200) keep(`${x.lang}|${x.speed}|${x.text}`, await r.blob()); })
        .catch(() => { soon = []; }).finally(() => { fetching--; pump(); });
    }
  };
  pump();
}
// The next piece of a long reading is asked for while this one plays: no silence between pieces, and the server has
// time to make it in the natural voice (it waits 2 s for that voice, then sends Piper's)
const ahead = new Map();
function prefetch(text, lang, rate) {
  const k = `${lang}|${rate}|${text}`;
  if (ahead.has(k) || kept.has(k)) return;
  ahead.set(k, ttsFetch(text, lang, rate).catch(() => null));
  if (ahead.size > 6) ahead.delete(ahead.keys().next().value);
}
// fail(): the server could not read it (no connection, refused): the caller lets the device read instead
// rate: how the text is asked for (the voices made ahead have one speed each); tempo: played faster / slower than that
// (the parents' speed setting, 'listen slowly'), so any speed uses the same ready voice
async function sayServer(text, lang, { rate, tempo }, done, fail = done) {
  stopServer();
  const id = playId, k = `${lang}|${rate}|${text}`;
  let r = null, blob = kept.get(k) || null;
  if (!blob) {
    try {
      const early = ahead.get(k);
      ahead.delete(k);
      // a phone's connection drops for a moment when it changes network: one more try before the device's voice
      r = (early && await early) || await ttsFetch(text, lang, rate).catch(e => { if (/Timeout|Abort/.test(e?.name)) throw e; return ttsFetch(text, lang, rate); });
    } catch (e) {
      if (id !== playId) return;
      if (!/Timeout|Abort/.test(e?.name)) lostNet();   // slow is not offline: only this text goes to the device's voice
      return fail?.();
    }
  }
  try {
    if (r) {
      if (r.status === 503) server = false;            // no voice on the server
      if (r.status === 401) lockedUntil = Date.now() + 15000;   // not signed in (yet)
      if (!r.ok) { if (id === playId) fail?.(); return; }
      blob = await r.blob();
      if (r.headers.get('X-Voice') !== 'Piper') keep(k, blob);
    }
    if (id !== playId) return;
    const url = URL.createObjectURL(blob);
    player = audioEl || new Audio();
    player.src = url;
    player.defaultPlaybackRate = tempo; player.playbackRate = tempo;
    player.onended = () => { if (player?.src === url) { URL.revokeObjectURL(url); player = null; } done?.(); };
    await player.play();
  } catch { if (id === playId) fail?.(); }
}

// Tell the page (once) that this browser had no voice of its own for a language: app.js may suggest another browser.
let missing = null;
export function onMissingVoice(cb) { missing = cb; }

export function hasVoice(lang = state.lang) {
  return !!voiceFor(lang) || IOS || server === true;
}

// done: called when this piece has been read (a sentence read in parts); without it, whatever was playing stops first
let partsId = 0;
// the speed the server's voice is made in: our usual ones (0.55 = 'listen slowly' is the 0.8 voice played slower)
const served = (lang, base) => { const rate = lang === 'en' && base < 0.7 ? 0.8 : base; return { rate, tempo: userRate(lang, base) / rate }; };
const userRate = (lang, rate) => rate * Math.min(1.4, Math.max(0.6, +pref[lang]?.rate || 1));
// the natural voice by default ('' = best), or the server when the parents chose it
const wantServer = lang => { const want = pref[lang]?.voice || ''; return server !== false && !netDown && Date.now() >= lockedUntil && (want === 'server' || (want === '' && (server === null || !!online))); };
function say(text, lang, rate, pitch = 1, done) {
  if (!done) partsId++;
  const sv = served(lang, rate);
  rate = userRate(lang, rate);
  const serverFirst = () => wantServer(lang);
  if (serverFirst()) {
    if (synth && !done) synth.cancel();
    const mine = partsId;
    const go = () => (mine !== partsId ? undefined : serverFirst() ? sayServer(text, lang, sv, done, () => sayDevice(text, lang, rate, pitch, done, sv, true)) : sayDevice(text, lang, rate, pitch, done, sv));
    if (server === null) serverCheck.then(go); else go();
    return true;
  }
  return sayDevice(text, lang, rate, pitch, done, sv);
}
// fromServer: the server just failed for this text, do not send it back there
function sayDevice(text, lang, rate, pitch, done, sv, fromServer = false) {
  const v = voiceFor(lang);
  const viaServer = () => {
    if (synth && !done) synth.cancel();
    if (server === null) serverCheck.then(() => (server ? sayServer(text, lang, sv, done) : done?.())); else sayServer(text, lang, sv, done);
  };
  // No voice of this language on the device: our server reads it. An empty list (Android, Linux, or Chrome before the
  // list has loaded) with no server: still try with the language tag, the system may have a voice. iOS hides voices.
  if (!synth || (!v && !IOS)) {
    if (missing && voices.length && !online) { const cb = missing; missing = null; cb(lang); }
    if (server !== false && !netDown && !fromServer) { viaServer(); return true; }
    if (netDown) notice?.('none');
    if (!synth || voices.length) { done?.(); return false; }
  }
  if (!done) { stopServer(); synth.cancel(); }
  const u = new SpeechSynthesisUtterance(text);
  if (v) u.voice = v;
  u.lang = v ? v.lang : LOCALE[lang]; u.rate = rate; u.pitch = pitch;
  let begun = false;
  u.onstart = () => { begun = true; };
  if (done) { let once = false; const end = () => { if (!once) { once = true; done(); } }; u.onend = end; u.onerror = () => { if (begun) end(); }; setTimeout(() => { if (begun) end(); }, 2500 + text.length * 160); }
  const mine = partsId;
  setTimeout(() => {
    if (begun || mine !== partsId) return;
    if (server === false || netDown || fromServer) return void done?.();
    if (synth.speaking && !IOS) return;   // a desktop voice that is slow to start
    synth.cancel();
    if (server === null) serverCheck.then(() => (server ? sayServer(text, lang, sv, done) : done?.())); else sayServer(text, lang, sv, done);
  }, 2000);
  synth.speak(u);
  return true;
}
// A Vietnamese sentence with English words in quotes ("pasta" nghĩa là mì Ý): each part in its own voice, one after another
// Everything read aloud goes through here: parts [{ text, lang, rate, pitch }] read one after another.
// What the page reads by itself (force = false) waits for what is being read to end: an English word planned for
// 2 s after the Vietnamese instruction no longer cuts it off when the voice started late (the server voice).
// One reading waits at most (the newest); what the kid asks for with a tap (a 🔊 button) is read at once.
let busy = 0, waiting = null, busyTimer = 0;
function chain(parts) {
  const id = ++partsId;
  stopServer(); if (synth) synth.cancel();
  busy = id; clearTimeout(busyTimer);
  // in case a voice never says it has ended
  busyTimer = setTimeout(() => idle(id), 6000 + parts.reduce((a, p) => a + p.text.length, 0) * 150);
  let ok = true;
  const next = i => {
    if (id !== partsId) return;
    if (i >= parts.length) return void idle(id);
    const pt = parts[i], nx = parts[i + 1];
    ok = say(pt.text, pt.lang, pt.rate, pt.pitch, () => next(i + 1)) && ok;
    if (nx && server === true && canFetch && wantServer(nx.lang)) prefetch(nx.text, nx.lang, served(nx.lang, nx.rate).rate);
  };
  next(0);
  return ok;
}
function idle(id) {
  if (busy !== id) return;
  busy = 0; clearTimeout(busyTimer);
  const w = waiting; waiting = null;
  const p = pageNo;   // a new page in the meantime drops it (a sentence of the last lesson read over the next one)
  if (w) setTimeout(() => { if (p !== pageNo) return; if (!busy) chain(w); else waiting = waiting || w; }, 300);
}
// The kid's own taps: only a reading asked for right after a tap / key (a 🔊 button) cuts in. Games also pass
// force for words they read by themselves (to read them even with the voice setting off): those wait their turn.
let tapAt = 0;
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { tapAt = Date.now(); }, true);
// cut: read at once, dropping what is being read (a quiz's next question: the last one's leftover is no longer on screen)
// Marks in brackets are not read: "dot (.)", "at (@)", "underscore (_)".
const noMarks = s => String(s).replace(/\s*\([^A-Za-zÀ-ỹ0-9()]*\)/g, '');
function read(parts, force, cut) {
  parts = parts.map(p => ({ ...p, text: noMarks(p.text) })).filter(p => /[A-Za-zÀ-ỹ0-9]/.test(p.text));
  if (!parts.length) return false;
  if (cut) { waiting = null; return chain(parts); }
  const now = force && Date.now() - tapAt < 1200;
  if (!now && busy) { waiting = parts; return hasVoice(parts[0].lang); }
  waiting = null;
  return chain(parts);
}
const part = (text, lang, rate, pitch = 1) => ({ text, lang, rate, pitch });
// Could these unmarked words be Vietnamese syllables (typed without marks)? "cake", "tree", "nine" cannot;
// "cat", "ten", "map" can, so for those the sentence must say it is English ("nghĩa là", "tiếng Anh").
const VI_SYL = /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnrstvx])?(uye|uoi|ieu|yeu|oai|oay|uou|ai|ao|au|ay|eo|eu|ia|iu|oa|oe|oi|ua|ue|ui|uy|uo|ie|ye|a|e|i|o|u|y)(ch|nh|ng|[cmnpt])?$/;
// a vowel ending in i / y / o / u takes no final consonant (no "rain"); ie, uo, ye need one (no "bye")
const viSyllables = text => (String(text).toLowerCase().match(/[a-z]+/g) || []).every(w => {
  const m = w.match(VI_SYL);
  return !!m && !(m[3] && /^(ai|ao|au|ay|eo|eu|iu|oi|ui|oai|oay|uoi|ieu|yeu|uou)$/.test(m[2])) && !(!m[3] && /^(ie|uo|ye|uye)$/.test(m[2]));
});
// Letters and sounds of Vietnamese spelling ("ng" hay "ngh", "c" hay "k", chữ "s"): read in the page's voice,
// in English only inside an English lesson
const VI_SOUND = /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[a-zđ])$/;
// Strong English words (not "a", "an", "no", "i", "my": these are also Vietnamese)
const EN_STRONG = /\b(the|is|are|you|your|what|what's|does|it's|this|that|these|those|of|and|can|how|where|which|who|have|has|was|were|she|they|please|yes|i'm|hello|good|thank|thanks)\b/i;
function quotedEn(inner, before, after, enTalk) {
  const ws = inner.toLowerCase().match(/[a-zđ]+/g) || [];
  if (!ws.length) return false;
  if (ws.every(w => VI_SOUND.test(w))) return hint === 'en';
  if (/nghĩa là\s*$/i.test(before)) return false;                 // the meaning after "nghĩa là" is Vietnamese
  if (!viSyllables(inner) || EN_STRONG.test(inner) || hint === 'en') return true;
  return /^\s*(có\s+)?nghĩa là/i.test(after) || (enTalk && !/nghĩa là/i.test(before.slice(-30)));
}
function splitQuoted(text) {
  if (!VI_MARKS.test(text)) return null;
  const parts = [];
  let last = 0;
  const push = (t, lang) => { t = t.trim(); if (!/[A-Za-zÀ-ỹ0-9]/.test(t)) return; const p = parts[parts.length - 1]; if (p && p.lang === lang) p.text += ` ${t}`; else parts.push({ text: t, lang }); };
  const enTalk = /tiếng anh|english/i.test(text);
  text.replace(/["“]([^"”]{1,60})["”]/g, (m, inner, at) => {
    if (!VI_MARKS.test(inner) && quotedEn(inner, text.slice(0, at), text.slice(at + m.length), enTalk)) { push(text.slice(last, at), 'vi'); push(inner, 'en'); last = at + m.length; }
    return m;
  });
  if (!last) return null;
  push(text.slice(last), 'vi');
  return parts.length > 1 ? parts : null;
}

// Which language a text is in, for the voice: Vietnamese marks mean Vietnamese; no marks and English words mean English
// (a teacher's English questions in a Vietnamese page, or Vietnamese words on an English page).
const VI_MARKS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const EN_WORDS = /\b(the|is|are|am|a|an|you|your|what|what's|do|does|did|i|i'm|my|it|it's|this|that|these|of|to|and|in|on|at|can|how|where|which|who|have|has|was|were|he|she|they|we|please|yes|no)\b/i;
export function textLang(text, fallback = state.lang) {
  if ((String(text).match(/[A-Za-zÀ-ỹ]/g) || []).length < 2) return fallback;
  if (VI_MARKS.test(text)) return 'vi';
  if (EN_WORDS.test(text)) return 'en';
  // a word Vietnamese spelling cannot make: f j w z, or two consonants together other than ch gh gi kh ng nh ph qu th tr
  const words = String(text).toLowerCase().match(/[a-z]+/g) || [];
  return words.some(w => { const v = w.replace(/ngh|ch|gh|kh|ng|nh|ph|th|tr|gi|qu/g, '1');
    return /[fjwz]/.test(w) || /[bcdghklmnpqrstvx]{2,}/.test(v) || /[bdghklqrsvx]$/.test(v); }) ? 'en' : fallback;
}
// The main language of a long text (a whole lesson): more English words than words with Vietnamese marks = English
export function mainLang(text) {
  const ws = String(text).match(/[A-Za-zÀ-ỹ']+/g) || [];
  const vi = ws.filter(w => VI_MARKS.test(w)).length, en = ws.filter(w => !VI_MARKS.test(w) && textLang(w, 'vi') === 'en').length;
  return en > vi ? 'en' : 'vi';
}
// A lesson in English (a teacher's English course): words without Vietnamese marks are read in English
let hint = null;
export function setSpeechLang(lang) { hint = lang || null; }
export function speak(text, { force = false, cut = false } = {}) {
  if (!state.voice && !force) return false;
  // an array: read one after another as separate texts ('Tuyệt vời!' + the lesson's own line), each made once
  const parts = (Array.isArray(text) ? text : [text]).filter(Boolean).flatMap(s => {
    const clean = s.replace(/[↑→↓←]/g, ''), lang = textLang(clean, hint || state.lang);
    return (lang === 'vi' && splitQuoted(clean)) || [{ text: clean, lang }];
  });
  return read(parts.map(p => part(p.text, p.lang, p.lang === 'vi' ? 0.95 : 0.9, p.lang === 'vi' ? 1.1 : 1)), force, cut);
}

// Read an English word with an English voice, whatever the UI language.
export function speakEn(text, { force = false, rate = 0.8 } = {}) {   // (rate: slower for 'listen slowly')
  if (!state.voice && !force) return false;
  return read([part(text, 'en', rate)], force);
}

// Pieces in a known language, one after another: [{ text, lang }] ('vi' | 'en'; no lang = guessed from the text)
// (a teacher's pairs: "college, trường cao đẳng" is two voices)
export function speakEach(items, { force = false } = {}) {
  if (!state.voice && !force) return false;
  const parts = items.map(x => (typeof x === 'string' ? { text: x } : x)).filter(x => /[A-Za-zÀ-ỹ0-9]/.test(x.text || ''))
    .map(x => { const lang = x.lang || textLang(x.text, hint || state.lang); return part(x.text, lang, lang === 'vi' ? 0.95 : 0.9, lang === 'vi' ? 1.1 : 1); });
  return parts.length ? read(parts, force) : false;
}
// A long text (a passage, a dialogue): line by line, sentence by sentence, each piece in its own language; speakers'
// names ("Mai:"), marks (▸ • + →) and notes in brackets [noun / nationality] are not read. Pieces stay short, so the
// server voice starts soon and never refuses a piece (600 characters).
// A pattern line ("▸ Are you + [noun]?", "▸ How old ...?") is a frame, not a sentence: it is not read. A line the same
// as the one before (two columns put one under the other) is read once.
export function textParts(text, lang) {
  const out = [];
  const add = (s, l) => {
    s = s.replace(/_{2,}/g, ' … ').replace(/\s+/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim();
    if (!/[A-Za-zÀ-ỹ0-9]/.test(s)) return;
    const p = out[out.length - 1];
    if (p && p.lang === l && p.text.length + s.length < 120 && out.length > 1) p.text += ` ${s}`; else out.push({ text: s, lang: l });
  };
  let last = '';
  for (let line of String(text || '').split(/\n+/)) {
    if (/^\s*[▸•▪►]/.test(line) && /\[[^\]]*\]|\.\.\.|…/.test(line)) continue;
    line = noMarks(line).replace(/^\s*[A-Z][\w.'’ -]{0,20}:\s+/, '').replace(/\[[^\]]*\]/g, ' ').replace(/[▸•▪►→←↑↓+=*#|]/g, ' ');
    const key = line.replace(/\s+/g, ' ').trim().toLowerCase();
    if (!key || key === last) continue;
    last = key;
    // (a translation in brackets) is read in its own language
    for (const seg of line.split(/(\([^)]*\))/)) {
      const s = seg.replace(/^\(|\)$/g, '');
      const l = textLang(s, lang);
      // a sentence ends at . ! ? followed by a space or the end: "mai_20@gmail.com" stays whole
      for (const sent of s.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+[^.!?\s][^.!?]*)*[.!?]*/g) || []) {
        if (sent.length <= 160) { add(sent, l); continue; }
        // a long sentence: at its commas, else every 150 characters
        let rest = sent;
        while (rest.length > 160) {
          const c = rest.lastIndexOf(', ', 150);
          const at = c > 40 ? c + 1 : 150;
          add(rest.slice(0, at), l); rest = rest.slice(at);
        }
        add(rest, l);
      }
    }
  }
  return out;
}
export function speakText(text, { lang = state.lang, force = false } = {}) {
  if (!state.voice && !force) return false;
  const parts = textParts(text, lang).map(p => part(p.text, p.lang, p.lang === 'vi' ? 0.95 : 0.85, p.lang === 'vi' ? 1.1 : 1));
  // the natural voice of the whole text is made at once in the background: later pieces are ready in that voice
  if (parts.length > 2) warmItems(parts.slice(2).map(p => ({ lang: p.lang, text: p.text, speed: p.rate })));
  return parts.length ? read(parts, force) : false;
}
// A 🔊 button for a long text: a second tap stops the reading (a passage started by mistake); the button shows ⏹
// while it reads and 🔊 again when it ends.
export function toggleRead(btn, text, opts = {}) {
  if (btn.dataset.reading) { stopSpeaking(); return true; }
  if (!speakText(text, { ...opts, force: true })) return false;
  const id = partsId, icon = btn.textContent;
  btn.dataset.reading = '1'; btn.textContent = '⏹';
  const end = () => { delete btn.dataset.reading; btn.textContent = icon; };
  const tick = () => { if (!btn.isConnected) return; if (busy === id || (waiting && busy)) setTimeout(tick, 300); else end(); };
  setTimeout(tick, 300);
  return true;
}
// Run fn once nothing is being read nor planned (later()), after at least min ms and at most max ms; dropped when the
// page changed meanwhile. Moving to a lesson's next part waits for the praise / the sentence to be read to the end.
export function whenQuiet(fn, { min = 900, max = 7000 } = {}) {
  const p = pageNo, t0 = Date.now();
  const tick = () => {
    if (p !== pageNo) return;
    const dt = Date.now() - t0;
    if (dt >= max || (dt >= min && !busy && !waiting && !pending)) fn(); else setTimeout(tick, 150);
  };
  setTimeout(tick, Math.min(min, 150));
}

// Read Vietnamese with a Vietnamese voice, whatever the UI language (Vietnamese lessons).
export function speakVi(text, { force = false } = {}) {
  if (!state.voice && !force) return false;
  return read([part(text, 'vi', 0.9, 1.05)], force);
}

// What the page sends to the server for a text read by speak() ('auto'), speakEn() ('en') or speakVi() ('vi'), at the
// usual speed: [{ text, lang, speed }]. Used by tools/tao-giong.mjs to make the voice of every lesson ahead of time.
export function speechJobs(text, kind = 'auto', lang = null, ui = 'vi') {
  text = String(text || '');
  if (kind === 'en') return [{ text: noMarks(text), lang: 'en', speed: 0.8 }];
  if (kind === 'vi') return [{ text: noMarks(text), lang: 'vi', speed: 0.9 }];
  if (kind === 'read') return textParts(text, lang || ui).map(p => ({ text: noMarks(p.text), lang: p.lang, speed: p.lang === 'vi' ? 0.95 : 0.85 }));
  const was = hint; hint = lang;
  try {
    const clean = noMarks(text.replace(/[↑→↓←]/g, '')), l = textLang(clean, hint || ui);
    const parts = (l === 'vi' && splitQuoted(clean)) || [{ text: clean, lang: l }];
    return parts.map(p => ({ text: p.text, lang: p.lang, speed: p.lang === 'vi' ? 0.95 : 0.9 }));
  } finally { hint = was; }
}

// list: [text, kind, lang] (js/speech-texts.js). Only when the natural online voice is the one in use.
const warmSent = new Set();
export function warmSpeech(list) {
  if (!Array.isArray(list)) return;
  const jobs = [];
  for (const [text, kind, lang] of list) jobs.push(...speechJobs(text, kind, lang, state.lang));
  warmItems(jobs);
}
function warmItems(jobs) {
  if (!state.voice || server !== true || !online || netDown) return;
  const items = [], near = [];   // near: the first ones, fetched to this device now
  for (const j of jobs) {
    if ((pref[j.lang]?.voice || '') !== '') continue;   // parents chose another voice for this language
    const speed = j.speed;
    const k = `${j.lang}|${speed}|${j.text}`;
    if (near.length < 24 && !near.some(x => x.lang === j.lang && x.speed === speed && x.text === j.text)) near.push({ lang: j.lang, text: j.text, speed });
    if (warmSent.has(k) || items.length >= 60) continue;
    warmSent.add(k); items.push({ lang: j.lang, text: j.text, speed });
  }
  fetchSoon(near);
  if (items.length) fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ warm: items }) }).catch(() => {});
}

export function stopSpeaking() { partsId++; busy = 0; waiting = null; clearTimeout(busyTimer); stopServer(); if (synth) synth.cancel(); }
// A new page opens: stop reading, and drop what the old page planned to read a moment later (later())
let pageNo = 0;
export function leavePage() { pageNo++; tapAt = 0; pending = 0; stopSpeaking(); }   // the tap that opened the page asked for no reading
let pending = 0;   // later() calls still to come on this page
export function later(fn, ms) { const p = pageNo; pending++; return setTimeout(() => { if (p === pageNo) { pending--; fn(); } }, ms); }
