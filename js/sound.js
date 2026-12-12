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
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

export function hasVoice(lang = state.lang) {
  return voices.some(v => v.lang.toLowerCase().startsWith(lang));
}

export function speak(text, { force = false } = {}) {
  if (!synth || (!state.voice && !force)) return false;
  const lang = state.lang;
  const v = voices.find(v => v.lang.toLowerCase().startsWith(lang));
  if (!v) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[↑→↓←]/g, ''));
  u.voice = v; u.lang = v.lang; u.rate = lang === 'vi' ? 0.95 : 0.9; u.pitch = 1.1;
  synth.speak(u);
  return true;
}

// Read an English word with an English voice, whatever the UI language.
export function speakEn(text, { force = false } = {}) {
  if (!synth || (!state.voice && !force)) return false;
  const v = voices.find(v => v.lang.toLowerCase().startsWith('en'));
  if (!v) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.rate = 0.8;
  synth.speak(u);
  return true;
}

export function stopSpeaking() { if (synth) synth.cancel(); }
