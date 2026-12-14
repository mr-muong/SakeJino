// Âm thanh hiệu ứng tổng hợp bằng Web Audio (không cần file) + giọng đọc của máy.
import { state } from './store.js';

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
  const unlock = () => {
    loadVoices();
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* ignore */ }
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

// Safari often gives an empty voice list at first (and sometimes no voiceschanged event): ask again.
const LOCALE = { vi: 'vi-VN', en: 'en-US' };
function voiceFor(lang) {
  if (!voices.length) loadVoices();
  return voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang)) || null;
}

// Safari on iPad / iPhone leaves voices the user downloaded (e.g. Vietnamese "Linh") out of getVoices(),
// yet speaks them when asked by language tag. So there we always try.
const IOS = typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// ── Server voice ──
// A browser with no voice for the language (e.g. Chrome on a Windows PC without a Vietnamese voice) asks our own
// server to read it (Piper on the home mini PC, see server/tts.mjs). Each text is made once there and kept.
let server = null;   // null = not asked yet, then true / false
const serverCheck = typeof fetch !== 'undefined' && typeof location !== 'undefined' && /^https?:/.test(location.protocol)
  ? fetch('/api/tts', { cache: 'no-store' }).then(r => r.json()).then(j => { server = !!j.ok; }).catch(() => { server = false; })
  : Promise.resolve();
let player = null, playId = 0;
function stopServer() { playId++; if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; } }
async function sayServer(text, lang, rate) {
  stopServer();
  const id = playId;
  try {
    const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, text, speed: rate }) });
    if (r.status === 401 || r.status === 503) server = false;   // not signed in / no voice on the server
    if (!r.ok || id !== playId) return;
    const url = URL.createObjectURL(await r.blob());
    if (id !== playId) { URL.revokeObjectURL(url); return; }
    player = new Audio(url);
    player.onended = () => { if (player?.src === url) { URL.revokeObjectURL(url); player = null; } };
    await player.play();
  } catch { /* offline or blocked: stay silent */ }
}

// Tell the page (once) that this browser had no voice of its own for a language: app.js may suggest another browser.
let missing = null;
export function onMissingVoice(cb) { missing = cb; }

export function hasVoice(lang = state.lang) {
  return !!voiceFor(lang) || IOS || server === true;
}

function say(text, lang, rate, pitch = 1) {
  const v = voiceFor(lang);
  // No voice in the list (yet, or hidden by iOS): still try with the language tag; the system picks its voice.
  if (!synth || (!v && voices.length && !IOS)) {
    if (missing) { const cb = missing; missing = null; cb(lang); }
    if (server === false) return false;
    if (synth) synth.cancel();
    if (server === null) serverCheck.then(() => { if (server) sayServer(text, lang, rate); });
    else sayServer(text, lang, rate);
    return true;
  }
  stopServer();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (v) u.voice = v;
  u.lang = v ? v.lang : LOCALE[lang]; u.rate = rate; u.pitch = pitch;
  synth.speak(u);
  return true;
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
export function speak(text, { force = false } = {}) {
  if (!state.voice && !force) return false;
  const clean = text.replace(/[↑→↓←]/g, ''), lang = textLang(clean, hint || state.lang);
  return say(clean, lang, lang === 'vi' ? 0.95 : 0.9, lang === 'vi' ? 1.1 : 1);
}

// Read an English word with an English voice, whatever the UI language.
export function speakEn(text, { force = false } = {}) {
  if (!state.voice && !force) return false;
  return say(text, 'en', 0.8);
}

// Read Vietnamese with a Vietnamese voice, whatever the UI language (Vietnamese lessons).
export function speakVi(text, { force = false } = {}) {
  if (!state.voice && !force) return false;
  return say(text, 'vi', 0.9, 1.05);
}

export function stopSpeaking() { stopServer(); if (synth) synth.cancel(); }
