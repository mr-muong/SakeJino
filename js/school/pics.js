// Our own animated pictures for door 1 (no textbook pictures): small HTML + CSS pieces that the lesson
// teaching scenes (teach-lop2.js), the topic covers and the counting board put together.
// Each piece plays its animation when it is drawn; --d is the delay in seconds.

const d = s => `--d:${s}s`;

// One thing (emoji) with an animation: pop | leave | arrive | bob | wiggle | eat | fade | drop | run
export const it = (e, anim = 'pop', delay = 0, cls = '') => `<span class="p-it ${anim} ${cls}" style="${d(delay)}">${e}</span>`;

// A tray of ten cells (2 rows of 5), like the ten-frame used to teach "make ten"
export const tray = (cells, { label = '', cls = '' } = {}) => `<div class="p-trayw ${cls}">
  <div class="p-tray">${Array.from({ length: 10 }, (_, i) => `<span class="p-cell">${cells[i] || ''}</span>`).join('')}</div>
  ${label ? `<span class="p-tlabel">${label}</span>` : ''}</div>`;

// n things, the same picture, popping in one by one
export const many = (n, e, anim = 'pop', start = 0, step = 0.12) => Array.from({ length: n }, (_, i) => it(e, anim, start + i * step));

export const eq = (html, delay = 0, cls = '') => `<div class="p-eq ${cls}" style="${d(delay)}">${html}</div>`;
export const row = (...parts) => `<div class="p-row">${parts.join('')}</div>`;
export const col = (...parts) => `<div class="p-col">${parts.join('')}</div>`;
export const arrow = (text, delay = 0, dir = '⬅') => `<span class="p-arrow" style="${d(delay)}">${dir} ${text}</span>`;
export const bubble = (text, delay = 0) => `<span class="p-bub" style="${d(delay)}">${text}</span>`;
export const card = (text, cls = '', delay = 0, pic = '') => `<span class="p-card ${cls}" style="${d(delay)}">${pic ? `<i>${pic}</i>` : ''}${text}</span>`;
export const big = (e, anim = 'bob', delay = 0) => `<span class="p-big ${anim}" style="${d(delay)}">${e}</span>`;
export const weight = (kg, delay = 0, anim = 'drop') => `<span class="p-w ${anim}" style="${d(delay)}">${kg} kg</span>`;

// Pan balance. Tilt in degrees: negative = left side down. It moves from `from` to `to`.
export function scale({ from = 0, to = 0, left = '', right = '', delay = 0.3, label = '' } = {}) {
  return `<div class="p-scale" style="--from:${from}deg;--to:${to}deg;${d(delay)}">
    <div class="p-beam"><span class="p-hang l"><span class="p-load">${left}</span><i class="p-pan"></i></span>
      <span class="p-hang r"><span class="p-load">${right}</span><i class="p-pan"></i></span></div>
    <i class="p-post"></i><i class="p-base"></i>${label ? `<b class="p-slabel">${label}</b>` : ''}</div>`;
}

// A glass jar with marks 1 l, 2 l, 3 l…; the water rises from `from` to `to` litres. `pour` shows a can pouring in.
export function jar({ from = 0, to = 0, max = 3, delay = 0.4, pour = false, label = '' } = {}) {
  const marks = Array.from({ length: max }, (_, i) => `<i class="p-mark" style="bottom:${(i + 1) / max * 100}%"><b>${i + 1} l</b></i>`).join('');
  return `<div class="p-jarw">${pour ? `<span class="p-can" style="${d(delay - 0.3)}">🫗</span><i class="p-stream" style="${d(delay)}"></i>` : ''}
    <div class="p-jar" style="--from:${from / max * 100}%;--to:${to / max * 100}%;${d(delay)}"><i class="p-water"></i>${marks}</div>
    ${label ? `<b class="p-jlabel">${label}</b>` : ''}</div>`;
}

// A can with a number of litres in it (the water-sharing puzzle)
export const can = (cap, has, delay = 0, to = has) => `<div class="p-canw"><div class="p-jar small" style="--from:${has / cap * 100}%;--to:${to / cap * 100}%;${d(delay)}"><i class="p-water"></i></div>
  <b>${to} / ${cap} l</b></div>`;

// Topic covers on the subject page (they loop)
export const COVERS = {
  'h2-toan-2': `<div class="cov cov-ten">${tray([...many(8, '🍎', 'loopin', 0, 0.15), ...many(2, '🍏', 'loopin', 1.4, 0.15)])}<b class="cov-eq">8 + 2 = 10</b></div>`,
  'h2-toan-3': `<div class="cov cov-kg">${scale({ from: 10, to: -10, left: '🌾', right: '⚖️', delay: 0 })}<span class="cov-drop">💧</span><span class="cov-bottle">🧴</span></div>`,
  'h2-tv-1': `<div class="cov cov-grow"><span class="cov-sun">☀️</span><span class="cov-sprout">🌱</span><span class="cov-kid">🧒</span><span class="cov-book">📖</span></div>`,
};

export const css = `
/* ───── door 1 pictures (js/school/pics.js) ───── */
.p-read { animation: p-pop .45s var(--d, 0s) both, p-wig 1.2s calc(var(--d, 0s) + .5s) 3; font-size: 1.6rem; }
.p-svg { width: min(100%, 24rem); background: #fffdf5; border: 2px dashed #cbd5e1; border-radius: 12px; overflow: visible; }
.p-gpop { animation: p-pop .4s var(--d, 0s) both; transform-box: fill-box; transform-origin: center; }
.p-gdraw { stroke-dasharray: 600; stroke-dashoffset: 600; animation: p-gdraw 1s var(--d, 0s) ease-out forwards; }
@keyframes p-gdraw { to { stroke-dashoffset: 0; } }
.p-card.en-word { font-size: 1.6rem; font-family: system-ui, sans-serif; letter-spacing: .04em; }
.p-row { display: flex; gap: 1rem; align-items: center; justify-content: center; flex-wrap: wrap; }
.p-col { display: flex; flex-direction: column; gap: .7rem; align-items: center; }
.p-it { display: inline-block; font-size: 1.7rem; line-height: 1; animation-delay: var(--d, 0s); animation-fill-mode: both; }
.p-it.pop, .p-card, .p-eq, .p-arrow, .p-bub { animation: p-pop .45s cubic-bezier(.3, 1.6, .5, 1) var(--d, 0s) both; }
.p-it.arrive { animation: p-arrive .7s ease-out var(--d, 0s) both; }
.p-it.leave { animation: p-leave .7s ease-in var(--d, 0s) both; }
.p-it.eat { animation: p-eat .6s ease-in var(--d, 0s) both; }
.p-it.fade { animation: p-fade .6s var(--d, 0s) both; }
.p-it.bob, .p-big.bob { animation: p-bob 1.6s ease-in-out var(--d, 0s) infinite; }
.p-it.wiggle, .p-card.wiggle { animation: p-pop .4s var(--d, 0s) both, p-wig 1.2s ease-in-out calc(var(--d, 0s) + .4s) infinite; }
.p-it.run { animation: p-run 2.4s ease-in-out var(--d, 0s) infinite; }
.p-it.fly { animation: p-fly 1.4s ease-in var(--d, 0s) both; }
.p-it.dim { opacity: .25; filter: grayscale(1); }
.p-it.cross { position: relative; opacity: .35; }
.p-it.cross::after { content: '✖'; position: absolute; inset: 0; color: #e11d48; font-size: 1.4rem; display: grid; place-items: center; opacity: 1; }
.p-trayw { display: grid; justify-items: center; gap: .3rem; }
.p-tray { display: grid; grid-template-columns: repeat(5, 2.6rem); grid-auto-rows: 2.6rem; gap: 3px; padding: 5px; background: #8d5a2b; border-radius: 10px; border: 3px solid #5b3714; }
.p-cell { background: #fff7e6; border-radius: 6px; display: grid; place-items: center; }
.p-tlabel { font-weight: 800; font-size: 1.2rem; }
.p-eq { font-size: clamp(1.4rem, 5vw, 2.3rem); font-weight: 900; background: #fff; border: 3px solid var(--line); border-radius: 14px; padding: .2rem .9rem; }
.p-eq b { color: #e8553a; }
.p-eq .hl { background: #fde68a; border-radius: 6px; padding: 0 .2rem; }
.p-arrow { font-weight: 900; font-size: 1.4rem; color: #16a34a; }
.p-bub { background: #fff; border: 2px solid var(--line); border-radius: 14px; padding: .3rem .7rem; font-weight: 700; }
.p-card { display: inline-flex; align-items: center; gap: .3rem; background: #fff; border: 3px solid var(--line); border-radius: 12px; padding: .35rem .7rem; font-weight: 800; font-size: 1.2rem; box-shadow: 0 3px 0 var(--line); }
.p-card i { font-style: normal; font-size: 1.5rem; }
.p-card.vat { background: #dbeafe; } .p-card.hd { background: #fde2e4; } .p-card.dd { background: #dcfce7; } .p-card.cap { background: #fef3c7; }
.p-card.moved { animation: p-pop .4s var(--d, 0s) both, p-slide .8s ease-out var(--d, 0s) both; }
.p-big { display: inline-block; font-size: 4.2rem; line-height: 1; animation-delay: var(--d, 0s); }
.p-big.pop { animation: p-pop .5s cubic-bezier(.3, 1.6, .5, 1) var(--d, 0s) both; }
.p-w { display: inline-block; background: #6b7280; color: #fff; font-weight: 800; font-size: .8rem; padding: .25rem .45rem; border-radius: 8px 8px 4px 4px; }
.p-w.drop { animation: p-drop .6s ease-in var(--d, 0s) both; }
.p-scale { position: relative; width: 15rem; height: 11rem; }
.p-beam { position: absolute; left: 1rem; right: 1rem; top: 3.5rem; height: 8px; background: #374151; border-radius: 4px; transform-origin: 50% 50%;
  animation: p-tilt 1.1s ease-in-out var(--d, 0s) both; }
.p-hang { position: absolute; top: 4px; width: 5.2rem; height: 4.6rem; transform-origin: 50% 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center;
  animation: p-untilt 1.1s ease-in-out var(--d, 0s) both; }
.p-hang::before { content: ''; position: absolute; top: 0; left: 50%; width: 2px; height: 1.5rem; background: #9ca3af; }
.p-hang.l { left: -2.6rem; } .p-hang.r { right: -2.6rem; }
.p-load { display: flex; flex-wrap: wrap; gap: 2px; justify-content: center; align-items: flex-end; font-size: 1.8rem; line-height: 1; min-height: 2rem; }
.p-pan { display: block; width: 100%; height: .7rem; background: #d1d5db; border: 2px solid #6b7280; border-radius: 0 0 50% 50% / 0 0 100% 100%; }
.p-post { position: absolute; left: calc(50% - 5px); top: 3.6rem; width: 10px; height: 6rem; background: #4b5563; }
.p-base { position: absolute; left: calc(50% - 3rem); bottom: 0; width: 6rem; height: 1rem; background: #4b5563; border-radius: 8px 8px 2px 2px; }
.p-slabel { position: absolute; left: 0; right: 0; top: 0; text-align: center; font-size: 1.2rem; animation: p-pop .4s calc(var(--d, 0s) + 1.1s) both; }
.p-jarw { position: relative; display: grid; justify-items: center; gap: .3rem; padding-top: 3rem; }
.p-jar { position: relative; width: 6rem; height: 9rem; border: 4px solid #60a5fa; border-top: 0; border-radius: 0 0 18px 18px; background: rgba(255, 255, 255, .7); overflow: hidden; }
.p-jar.small { width: 3.6rem; height: 5rem; }
.p-water { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(#7dd3fc, #0284c7); animation: p-fill 1.6s ease-in-out var(--d, 0s) both; }
.p-mark { position: absolute; left: 0; width: 30%; border-top: 2px solid #1e3a8a; }
.p-mark b { position: absolute; left: 110%; top: -.75rem; font-size: .7rem; color: #1e3a8a; white-space: nowrap; }
.p-can { position: absolute; top: 0; left: calc(50% - 3.2rem); font-size: 2.4rem; animation: p-pour 2.2s ease-in-out var(--d, 0s) both; }
.p-stream { position: absolute; top: 2.3rem; left: calc(50% - 1rem); width: 6px; height: 0; background: #38bdf8; border-radius: 3px; animation: p-stream 1.6s ease-in-out var(--d, 0s) both; }
.p-jlabel { font-size: 1.1rem; }
.p-canw { display: grid; justify-items: center; gap: .2rem; font-size: .9rem; }
.p-text { background: #fff; border: 2px solid var(--line); border-radius: 12px; padding: .6rem .9rem; line-height: 1.6; text-align: left; max-width: 26rem; }
.p-text mark { background: #fde68a; border-radius: 4px; animation: p-mark 1s var(--d, 0s) both; }
.p-glass { display: inline-block; font-size: 2rem; animation: p-scan 2.4s ease-in-out var(--d, 0s) both; }
@keyframes p-pop { from { transform: scale(0); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes p-arrive { 0% { transform: translate(6rem, -2.5rem) scale(.6); opacity: 0; } 60% { transform: translate(0, -1rem); opacity: 1; } 100% { transform: none; opacity: 1; } }
@keyframes p-leave { 0% { transform: none; opacity: 1; } 100% { transform: translate(-6rem, -2.5rem) scale(.6); opacity: 0; } }
@keyframes p-eat { 0% { transform: none; opacity: 1; } 50% { transform: scale(1.3) rotate(-10deg); } 100% { transform: scale(0); opacity: 0; } }
@keyframes p-fade { to { opacity: .2; filter: grayscale(1); } }
@keyframes p-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes p-wig { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
@keyframes p-run { 0% { transform: translateX(-3rem) scaleX(-1); } 45% { transform: translateX(3rem) scaleX(-1); } 50% { transform: translateX(3rem) scaleX(1); } 95% { transform: translateX(-3rem) scaleX(1); } 100% { transform: translateX(-3rem) scaleX(-1); } }
@keyframes p-fly { 0% { transform: none; } 100% { transform: translate(8rem, -6rem) rotate(30deg); opacity: 0; } }
@keyframes p-slide { from { transform: translateY(-2.5rem); } to { transform: none; } }
@keyframes p-drop { from { transform: translateY(-4rem); opacity: 0; } 70% { transform: translateY(3px); opacity: 1; } to { transform: none; opacity: 1; } }
@keyframes p-tilt { from { transform: rotate(var(--from)); } to { transform: rotate(var(--to)); } }
@keyframes p-untilt { from { transform: rotate(calc(-1 * var(--from))); } to { transform: rotate(calc(-1 * var(--to))); } }
@keyframes p-fill { from { height: var(--from); } to { height: var(--to); } }
@keyframes p-pour { 0% { transform: rotate(0); opacity: 0; } 15% { opacity: 1; } 30%, 80% { transform: rotate(60deg); } 100% { transform: rotate(0); opacity: 0; } }
@keyframes p-stream { 0%, 10% { height: 0; } 25%, 80% { height: 6rem; } 100% { height: 0; opacity: 0; } }
@keyframes p-mark { from { background: transparent; } to { background: #fde68a; } }
@keyframes p-scan { 0% { transform: translateX(-6rem); } 100% { transform: translateX(0); } }
@media (prefers-reduced-motion: reduce) { .p-it, .p-big, .p-card, .p-eq, .p-beam, .p-hang, .p-water, .cov * { animation-duration: .01s !important; animation-iteration-count: 1 !important; } }

/* topic covers (loop) */
.st-cover { height: 6.2rem; border-radius: 12px; overflow: hidden; background: linear-gradient(#dff3ff, #fff8e6); display: grid; place-items: center; position: relative; margin-bottom: .2rem; }
.cov { display: flex; align-items: center; gap: 1rem; transform: scale(.8); }
.cov .p-it.loopin { animation: p-loopin 6s ease-out var(--d, 0s) infinite; }
.cov-eq { font-size: 1.4rem; font-weight: 900; animation: p-loopeq 6s 2s infinite; }
.cov-kg .p-beam, .cov-kg .p-hang { animation-duration: 2.4s; animation-iteration-count: infinite; animation-direction: alternate; }
.cov-kg { transform: scale(.62); gap: 0; }
.cov-drop { font-size: 2.4rem; animation: p-drip 2s ease-in infinite; }
.cov-bottle { font-size: 3rem; }
.cov-grow { width: 100%; height: 100%; position: relative; transform: none; }
.cov-sun { position: absolute; top: .3rem; right: 1.2rem; font-size: 2.2rem; animation: p-spin 12s linear infinite; }
.cov-sprout { position: absolute; bottom: .3rem; left: 30%; font-size: 2.6rem; transform-origin: bottom; animation: p-grow 4s ease-in-out infinite; }
.cov-kid { position: absolute; bottom: .3rem; left: 45%; font-size: 2.6rem; animation: p-bob 1.6s ease-in-out infinite; }
.cov-book { position: absolute; bottom: .5rem; left: 60%; font-size: 2rem; animation: p-wig 2s ease-in-out infinite; }
@keyframes p-loopin { 0% { transform: scale(0); } 8%, 85% { transform: none; } 100% { transform: scale(0); } }
@keyframes p-loopeq { 0%, 20% { opacity: 0; } 30%, 85% { opacity: 1; } 100% { opacity: 0; } }
@keyframes p-drip { 0% { transform: translateY(-1.5rem); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(1.5rem); opacity: 0; } }
@keyframes p-spin { to { transform: rotate(360deg); } }
@keyframes p-grow { 0% { transform: scale(.4); } 60%, 100% { transform: scale(1.1); } }
`;

if (typeof document !== 'undefined' && !document.getElementById('pics-css')) {
  const st = document.createElement('style');
  st.id = 'pics-css'; st.textContent = css;
  document.head.append(st);
}
