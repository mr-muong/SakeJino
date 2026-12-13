// Builds the "grown-up scene" CSS block for zones 3-6 (sky colours + SVG scene pictures) and puts it into css/style.css.
// Run: node tools/tao-canh.mjs css/style.css   (replaces the block between "Zones 3–6" and "paint levels")
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const svg = (vb, body, par = 'none') =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}' preserveAspectRatio='${par}'>${body}</svg>`).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`;

// ── Cave: stalactites above, rock floor with glowing crystals ──
let st = 'M0 0 L1600 0 L1600 26';
for (let x = 1600, i = 0; x > 0; i++) {
  const w = 40 + ((i * 37) % 50), d = 50 + ((i * 53) % 120);
  st += ` L${x - w * 0.3} 26 L${x - w / 2} ${d} L${x - w * 0.7} 26`;
  x -= w + ((i * 29) % 40);
}
st += ' L0 26Z';
const caveTop = svg('0 0 1600 140', `<path d='${st}' fill='#021716'/>`, 'xMidYMin slice');
const crystal = (x, h, w, c, o) => `<path d='M${x - w} 300 L${x} ${300 - h} L${x + w} 300Z' fill='${c}' opacity='${o}'/>`;
const caveBottom = svg('0 0 1600 300',
  `<path d='M0 300 L0 235 Q120 205 220 238 Q330 268 440 222 Q560 188 680 240 Q800 272 920 226 Q1040 192 1160 236 Q1300 268 1420 220 Q1520 196 1600 225 L1600 300Z' fill='#021716'/>` +
  crystal(560, 150, 22, '#5eead4', .6) + crystal(598, 95, 15, '#99f6e4', .5) + crystal(530, 80, 12, '#2dd4bf', .5) +
  crystal(1020, 170, 26, '#a78bfa', .55) + crystal(1062, 105, 16, '#c4b5fd', .5) + crystal(986, 90, 13, '#8b5cf6', .5) +
  crystal(240, 70, 12, '#67e8f9', .45), 'xMidYMax slice');

// ── Market: string of lanterns above, stall awnings below ──
let lan = `<path d='M0 20 Q800 180 1600 20' stroke='#2a0a1f' stroke-width='3' fill='none'/>`;
const lc = ['#fbbf24', '#f43f5e', '#fb923c', '#f472b6'];
for (let i = 1; i < 16; i++) {
  const x = i * 100, t = x / 1600, y = 20 + 320 * t * (1 - t) + 2;
  lan += `<line x1='${x}' y1='${y - 4}' x2='${x}' y2='${y + 10}' stroke='#2a0a1f' stroke-width='2'/>` +
    `<ellipse cx='${x}' cy='${y + 28}' rx='15' ry='19' fill='${lc[i % 4]}'/>` +
    `<rect x='${x - 8}' y='${y + 8}' width='16' height='5' fill='#2a0a1f'/><rect x='${x - 8}' y='${y + 45}' width='16' height='5' fill='#2a0a1f'/>`;
}
const marketTop = svg('0 0 1600 175', lan, 'xMidYMin meet');
let aw = '';
for (let i = 0; i < 7; i++) {
  const x = i * 240 - 20, top = 150 + (i % 2) * 30, w = 200;
  let sc = `M${x} ${top + 40}`;
  for (let k = 0; k < 5; k++) sc += ` q${w / 10} 24 ${w / 5} 0`;
  aw += `<path d='M${x + 10} ${top} L${x + w - 10} ${top} L${x + w} ${top + 40} ${sc.slice(sc.indexOf(' q'))} L${x} ${top + 40}Z' fill='#2a0a1f'/>` +
    `<rect x='${x + 14}' y='${top + 58}' width='${w - 28}' height='${300 - top}' fill='#2a0a1f'/>` +
    `<rect x='${x + 40}' y='${top + 90}' width='${w - 80}' height='22' rx='4' fill='#fbbf24' opacity='.35'/>` +
    [x + 30, x + w - 30].map((lx, j) => `<line x1='${lx}' y1='${top + 40}' x2='${lx}' y2='${top + 52}' stroke='#2a0a1f' stroke-width='2'/>` +
      `<ellipse cx='${lx}' cy='${top + 66}' rx='11' ry='14' fill='${lc[(i + j) % 4]}'/>`).join('');
}
const marketBottom = svg('0 0 1600 300', aw, 'xMidYMax slice');

// ── Workshop: gears and a saw-tooth factory roof ──
const gear = (cx, cy, r, teeth, c) => {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a1 = (i / (teeth * 2)) * Math.PI * 2, a2 = ((i + 1) / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 1.18;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a1)).toFixed(1)} ${(cy + rr * Math.sin(a1)).toFixed(1)} L${(cx + rr * Math.cos(a2)).toFixed(1)} ${(cy + rr * Math.sin(a2)).toFixed(1)} `;
  }
  return `<path d='${d}Z' fill='${c}'/><circle cx='${cx}' cy='${cy}' r='${r * 0.35}' fill='#22d3ee' opacity='.35'/>`;
};
let roof = 'M0 300 L0 210';
for (let x = 0; x < 1600; x += 160) roof += ` L${x + 120} 150 L${x + 120} 210 L${x + 160} 210`;
roof += ' L1600 300Z';
const shopBottom = svg('0 0 1600 300',
  `<rect x='1320' y='60' width='34' height='160' fill='#0a1024'/><rect x='240' y='90' width='26' height='130' fill='#0a1024'/>` +
  gear(560, 170, 60, 10, '#0a1024') + gear(650, 110, 34, 8, '#0a1024') + gear(1010, 150, 48, 9, '#0a1024') +
  `<path d='${roof}' fill='#0a1024'/>` +
  [180, 500, 820, 1140, 1460].map(x => `<rect x='${x}' y='236' width='70' height='26' rx='3' fill='#fbbf24' opacity='.35'/>`).join(''),
  'xMidYMax slice');

// ── Peak: far mountains (unchanged look) ──
const peakBottom = svg('0 0 1200 300',
  `<path d='M0 300 L0 190 L140 110 L240 170 L380 60 L520 180 L640 120 L760 200 L900 80 L1040 170 L1200 120 L1200 300Z' fill='#140f3a'/>` +
  `<path d='M380 60 L420 95 L395 92 L380 110 L362 90 L345 96Z M900 80 L940 112 L915 108 L900 124 L884 106 L866 112Z' fill='#ffffff' opacity='.7'/>`);


// ── Jungle (Big Bud Isle): hanging vines above, big leaves below ──
let vines = '';
for (let i = 0; i < 22; i++) {
  const x = 30 + i * 74 + ((i * 31) % 30), len = 50 + ((i * 47) % 90);
  vines += `<path d='M${x} 0 Q${x + 14} ${len / 2} ${x} ${len}' stroke='#052e16' stroke-width='4' fill='none'/>` +
    [0.35, 0.7].map(f => `<ellipse cx='${x + 8}' cy='${len * f}' rx='11' ry='6' fill='#14532d' transform='rotate(30 ${x + 8} ${len * f})'/>`).join('');
}
const jungleTop = svg('0 0 1600 150', vines, 'xMidYMin slice');
const leaf = (x, y, r, a, c) => `<path d='M0 0 Q${r * .55} ${-r * .5} ${r} 0 Q${r * .55} ${r * .5} 0 0Z' fill='${c}' transform='translate(${x} ${y}) rotate(${a})'/>`;
let leaves = `<path d='M0 300 L0 250 Q200 225 400 250 Q600 272 800 246 Q1000 222 1200 248 Q1400 270 1600 244 L1600 300Z' fill='#052e16'/>`;
[[90, 260, 170, -70], [150, 270, 150, -40], [330, 275, 130, -110], [1240, 270, 160, -60], [1330, 268, 180, -100], [1460, 275, 150, -130], [700, 285, 110, -80], [900, 285, 100, -105]]
  .forEach(([x, y, r, a], i) => { leaves += leaf(x, y, r, a, i % 2 ? '#14532d' : '#052e16'); });
leaves += [260, 520, 1080, 1380].map(x => `<circle cx='${x}' cy='232' r='6' fill='#fde047' opacity='.5'/>`).join('');
const jungleBottom = svg('0 0 1600 300', leaves, 'xMidYMax slice');

// ── Maze (Big Bud Isle): stone walls of a hedge maze seen from the side ──
let walls = `<path d='M0 300 L0 230 L1600 230 L1600 300Z' fill='#1c1917'/>`;
for (let x = 0, i = 0; x < 1600; i++) {
  const w = 90 + ((i * 41) % 80), h = 40 + ((i * 59) % 70);
  walls += `<rect x='${x}' y='${230 - h}' width='${w}' height='${h + 2}' fill='${i % 2 ? '#292524' : '#1c1917'}'/>`;
  for (let k = 0; k < Math.floor(w / 30); k++) walls += `<rect x='${x + 6 + k * 30}' y='${222 - h}' width='18' height='10' fill='${i % 2 ? '#292524' : '#1c1917'}'/>`;
  x += w + 26 + ((i * 17) % 30);
}
walls += [300, 760, 1220].map(x => `<rect x='${x}' y='250' width='60' height='20' rx='3' fill='#a3e635' opacity='.3'/>`).join('');
const mazeBottom = svg('0 0 1600 300', walls, 'xMidYMax slice');

const G = 'html[data-scene]:is([data-theme="choi"], [data-theme="mam"])';
const scene = (name, v) => `html[data-scene="${name}"]:is([data-theme="choi"], [data-theme="mam"]) {\n  ${v.trim().replace(/\n\s*/g, '\n  ')}\n}`;

const css = `/* ═════════ Zones 3–6: a more grown-up, livelier look (used over the cartoon looks for 5–8; also zones 7+ on Leaf Isle).
   app.js sets data-scene (cave | market | workshop | peak | jungle | maze) on <html>; each scene only sets colours and its picture. ═════════ */
:root { --ground-peak: #eef0fb; --ground-peak2: #e6e9f8; }
${G} {
  --font: ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  --size: 17px; --radius: 16px; --bw: 1px;
  --card: rgba(255, 255, 255, .86); --ink: #1e1b3a; --muted: #5b5f7e; --line: rgba(30, 27, 75, .14);
  --good: #10b981; --warn: #f59e0b; --bad: #ef4444;
  --shadow: 0 10px 30px -12px rgba(15, 10, 60, .45);
  --d-up: #3b82f6; --d-right: #f59e0b; --d-down: #10b981; --d-left: #8b5cf6; --d-loop: #ec4899;
  --ground-peak: #f1f2fb; --ground-peak2: #e7e9f8;
  --bounce: .3;
}
${scene('peak', `
  --bg: #1e1b4b; --primary: #f59e0b; --primary-ink: #1e1b3a; --accent: #8b5cf6;
  --sky: linear-gradient(160deg, #1e1b4b, #4c1d95 55%, #7c2d5e);
  --glow-a: rgba(236, 72, 153, .55); --glow-b: rgba(59, 130, 246, .55); --glow-c: rgba(245, 158, 11, .45);
  --btn: linear-gradient(135deg, #fbbf24, #f97316); --num: linear-gradient(135deg, #8b5cf6, #ec4899);
  --tint: rgba(237, 233, 254, .88); --bar: rgba(20, 16, 60, .55); --star: #fde68a;
  --scene: ${peakBottom} bottom / 100% 38vh no-repeat;`)}
${scene('cave', `
  --bg: #042f2e; --primary: #2dd4bf; --primary-ink: #042f2e; --accent: #0d9488;
  --sky: linear-gradient(170deg, #021716, #134e4a 50%, #0c4a6e);
  --glow-a: rgba(45, 212, 191, .45); --glow-b: rgba(167, 139, 250, .4); --glow-c: rgba(56, 189, 248, .35);
  --btn: linear-gradient(135deg, #5eead4, #22d3ee); --num: linear-gradient(135deg, #0d9488, #0ea5e9);
  --tint: rgba(204, 251, 241, .88); --bar: rgba(2, 23, 22, .6); --star: #99f6e4;
  --scene: ${caveTop} top / 100% 20vh no-repeat, ${caveBottom} bottom / 100% 34vh no-repeat;`)}
${scene('market', `
  --bg: #3b0d2e; --primary: #fbbf24; --primary-ink: #3b0d2e; --accent: #e11d48;
  --sky: linear-gradient(175deg, #3b0d2e, #881337 45%, #c2410c);
  --glow-a: rgba(251, 191, 36, .5); --glow-b: rgba(244, 63, 94, .45); --glow-c: rgba(249, 115, 22, .45);
  --btn: linear-gradient(135deg, #fde047, #fb923c); --num: linear-gradient(135deg, #e11d48, #f59e0b);
  --tint: rgba(255, 228, 230, .9); --bar: rgba(42, 10, 31, .6); --star: #fde68a;
  --scene: ${marketBottom} bottom / 100% 32vh no-repeat;`)}
${scene('workshop', `
  --bg: #0f172a; --primary: #f97316; --primary-ink: #0f172a; --accent: #2563eb;
  --sky: linear-gradient(165deg, #0a1024, #1e3a8a 55%, #0e7490);
  --glow-a: rgba(34, 211, 238, .45); --glow-b: rgba(99, 102, 241, .45); --glow-c: rgba(251, 146, 60, .35);
  --btn: linear-gradient(135deg, #fbbf24, #f97316); --num: linear-gradient(135deg, #2563eb, #06b6d4);
  --tint: rgba(219, 234, 254, .9); --bar: rgba(10, 16, 36, .6); --star: #fde68a;
  --scene: ${shopBottom} bottom / 100% 34vh no-repeat;`)}
${scene('jungle', `
  --bg: #052e16; --primary: #a3e635; --primary-ink: #052e16; --accent: #16a34a;
  --sky: linear-gradient(170deg, #052e16, #166534 50%, #0f766e);
  --glow-a: rgba(163, 230, 53, .45); --glow-b: rgba(45, 212, 191, .4); --glow-c: rgba(253, 224, 71, .35);
  --btn: linear-gradient(135deg, #bef264, #4ade80); --num: linear-gradient(135deg, #16a34a, #0d9488);
  --tint: rgba(220, 252, 231, .9); --bar: rgba(5, 46, 22, .6); --star: #fde68a;
  --scene: ${jungleTop} top / 100% 18vh no-repeat, ${jungleBottom} bottom / 100% 32vh no-repeat;`)}
${scene('maze', `
  --bg: #1c1917; --primary: #a3e635; --primary-ink: #1c1917; --accent: #65a30d;
  --sky: linear-gradient(165deg, #1c1917, #3f6212 55%, #365314);
  --glow-a: rgba(163, 230, 53, .4); --glow-b: rgba(250, 204, 21, .35); --glow-c: rgba(34, 197, 94, .35);
  --btn: linear-gradient(135deg, #d9f99d, #a3e635); --num: linear-gradient(135deg, #65a30d, #ca8a04);
  --tint: rgba(236, 252, 203, .9); --bar: rgba(28, 25, 23, .65); --star: #fde68a;
  --scene: ${mazeBottom} bottom / 100% 30vh no-repeat;`)}
${G} body { background: var(--bg); color: var(--ink); }
/* moving sky with soft glows + the scene picture */
${G} body::before {
  content: ''; position: fixed; inset: -20%; z-index: -2; pointer-events: none;
  background:
    radial-gradient(40% 35% at 20% 25%, var(--glow-a), transparent 70%),
    radial-gradient(45% 40% at 80% 20%, var(--glow-b), transparent 70%),
    radial-gradient(50% 45% at 60% 80%, var(--glow-c), transparent 70%),
    var(--sky);
  animation: scene-sky 26s ease-in-out infinite alternate;
}
${G} body::after { content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: .6; background: var(--scene); }
@keyframes scene-sky { 0% { transform: translate(0, 0) rotate(0deg); } 100% { transform: translate(-6%, 4%) rotate(6deg); } }
@media (prefers-reduced-motion: reduce) { html[data-scene] body::before { animation: none; } }

${G} {
  & .card, & .level-card, & .editor, & .board { backdrop-filter: blur(14px) saturate(1.3); -webkit-backdrop-filter: blur(14px) saturate(1.3); }
  & .topbar { background: var(--bar); border-bottom-color: rgba(255, 255, 255, .12); color: #fff; }
  & .topbar .btn { background: rgba(255, 255, 255, .12); color: #fff; border-color: rgba(255, 255, 255, .2); }
  & .topbar .pill { background: rgba(255, 255, 255, .14); border-color: rgba(255, 255, 255, .2); color: var(--star); }
  & .btn { box-shadow: 0 1px 2px rgba(15, 10, 60, .12); font-weight: 650; transition: transform .15s, box-shadow .15s, background .15s; }
  & .btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px -6px rgba(15, 10, 60, .45); }
  & .btn:active { transform: scale(.97); box-shadow: none; }
  & .btn.primary { background: var(--btn); color: var(--primary-ink); border-color: transparent; }
  & .level-card { transition: transform .2s, box-shadow .2s; position: relative; overflow: hidden; }
  & .level-card::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    background: linear-gradient(120deg, transparent 30%, rgba(255, 255, 255, .55) 50%, transparent 70%); transform: translateX(-120%); transition: transform .6s; }
  & .level-card:hover { transform: translateY(-4px); box-shadow: 0 16px 34px -14px rgba(15, 10, 60, .6); }
  & .level-card:hover::after { transform: translateX(120%); }
  & .level-card.done { background: rgba(236, 253, 245, .9); }
  & .lv-num { border-radius: 12px; border: 0; background: var(--num); color: #fff; box-shadow: 0 6px 14px -6px var(--accent); }
  & .skill-tag { color: var(--accent); }
  & .zone-intro { background: linear-gradient(135deg, rgba(255, 255, 255, .92), var(--tint)); }
  & .say { border-left: 4px solid var(--accent); }
  & .board { border: 0; box-shadow: 0 18px 40px -16px rgba(15, 10, 60, .7); }
  & .stars i.on { color: #fbbf24; text-shadow: none; }
  & .blk { border-width: 0; box-shadow: 0 3px 8px -3px rgba(15, 10, 60, .45); }
  & .chip-num, & .tile, & .bead.pal { border-width: 1px; box-shadow: 0 4px 10px -4px rgba(15, 10, 60, .45); transition: transform .15s; }
  & .chip-num:hover, & .tile:hover { transform: translateY(-2px); }
  & .feedback.good { color: #047857; }
  & .muted.small.center { color: rgba(255, 255, 255, .7); }
  & .modal .win, & .modal { color: var(--ink); }
}
`;

const src = readFileSync(file, 'utf8');
const a = src.indexOf('/* ═════════ Zones 3–6');
const b = src.indexOf('/* paint levels');
if (a < 0 || b < 0) throw new Error('markers not found');
writeFileSync(file, src.slice(0, a) + css + '\n' + src.slice(b));
console.log('ok', css.length);
