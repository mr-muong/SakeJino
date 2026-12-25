// Door 2 · the turning cube: the course menu, its lessons (find, follow, solve) and free play (2×2 to 7×7).
// Stars are kept as state.stars['rb-<belt>-<n>'] like the other levels. Model: cube.js, screen: cube-view.js.
import { state, recordWin } from '../store.js';
import { settleCube } from '../cards.js';
import { t, tr, addText } from '../i18n.js';
import { sfx, speak, stopSpeaking } from '../sound.js';
import * as art from '../art.js';
import { ask as askFirst } from '../dialog.js';
import { newCube, copyCube, run, inverse, simplify, scramble, isSolved, homeTurns, GOALS, kindOf, cubies } from './cube.js';
import { BELTS, CUBE_LEVELS, cubeLevel } from './cube-levels.js';
import { cubeView, cubeIcon } from './cube-view.js';
import { newPlan, planLeft, look as lookAt, toFaces, STAGE_GOALS } from './cube-solve.js';
import { renderHelp, helpWith, helpStarted, helpTexts } from './cube-help.js';
import { renderRace } from './cube-race.js';

addText({
  cuTitle: ['Khối Rubik', 'The cube'],
  cuAsk: ['Con cầm khối của mình, học từng cấp nhé!', 'Take your own cube and learn belt by belt!'],
  cuBelt: ['Cấp {n}', 'Belt {n}'],
  cuFree: ['Chơi tự do', 'Free play'], cuFreeSub: ['Xoay, xáo trộn, từ 2×2 đến 7×7', 'Turn and mix, from 2×2 to 7×7'],
  cuHelpSub: ['Tô màu khối thật, Bíp chỉ từng bước', 'Paint your real cube, Bíp shows every turn'], cuHelpMe: ['Chỉ con giải', 'Show me how'],
  cuHelpOver: ['Con đang tô dở một khối khác trong mục Giúp con với. Bỏ khối đó để giải khối này?', 'You have another cube in Help me. Leave that one and solve this one?'],
  cuSpells: ['Bài xoay để nhớ', 'Turns to remember'], cuGoTopLeft: ['đầu trên sang trái', 'its top goes left'], cuGoTopRight: ['đầu trên sang phải', 'its top goes right'],
  cuHelpHold: ['Con xoay ô tâm vàng lên trên trước nhé.', 'Turn the yellow centre to the top first.'],
  cuRaceSub: ['Bấm giờ khối trên máy hoặc khối thật', 'Time the cube here or your real one'],
  cuHome: ['Về chỗ cũ', 'Back in place'], cuPin: ['Giữ hướng', 'Hold still'],
  cuHomeNow: ['Khối về chỗ cũ rồi: vàng ở trên, xanh lá ở trước.', 'Back in place: yellow on top, green in front.'], cuViewNow: ['Con đang nhìn mặt trước.', 'You see the front now.'],
  cuPinOn: ['Giữ hướng: kéo bên ngoài để ngó, thả tay là khối về chỗ cũ.', 'Hold still: drag beside the cube to peek, let go and it comes back.'],
  cuPinOff: ['Thả hướng: khối đứng yên ở góc con vừa kéo tới.', 'Free: the cube stays the way you turned it.'],
  cuMidLesson: ['Lớp giữa giữ các ô tâm đứng yên. Con xoay các mặt bên ngoài nhé.', 'The middle layer keeps the centres still. Turn the outer faces.'],
  cuMidFree: ['Lớp giữa đang được giữ yên. Muốn xoay nó thì tắt 📌 Giữ hướng.', 'The middle layer is held still. Switch 📌 off to turn it.'],
  cuSize: ['Cỡ khối', 'Cube size'], cuLayer: ['Lớp', 'Layer'],
  cuRound: ['Lượt {a}/{b}', 'Round {a}/{b}'], cuFound: ['Đã tìm {a}/{b}', 'Found {a}/{b}'], cuStep: ['Bước {a}/{b}', 'Step {a}/{b}'],
  cuHint: ['Gợi ý', 'Hint'], cuShow: ['Xem mẫu', 'Show me'], cuUndo: ['Lùi', 'Undo'], cuReset: ['Làm lại', 'Start again'],
  cuBack: ['Mặt sau', 'The back'], cuFront: ['Mặt trước', 'The front'], cuMix: ['Xáo trộn', 'Mix it up'],
  cuSay: ['Đọc lại', 'Read again'],
  cuWatch: ['Nhìn mẫu nhé, rồi con tự làm.', 'Watch first, then do it yourself.'], cuYours: ['Tới lượt con!', 'Your turn!'],
  cuNotThis: ['Chưa phải khối này, con thử khối khác nhé.', 'Not this one, try another.'], cuAlready: ['Khối này con tìm rồi.', 'You found this one already.'],
  cuFollowThis: ['Bấm nút đang sáng nhé.', 'Press the button that is lit.'],
  cuDrag: ['Kéo trên khối để xoay lớp, kéo bên ngoài để nhìn quanh.', 'Drag on the cube to turn a layer, drag beside it to look around.'],
  cuDone: ['Giỏi quá!', 'Well done!'], cuSolved: ['Con giải xong khối {n}×{n} rồi!', 'You solved the {n}×{n} cube!'],
  cuAgain: ['Làm lại', 'Again'], cuList: ['Về bảng chọn', 'Back to the list'], cuNext: ['Màn tiếp', 'Next one'],
  cuR: ['Phải', 'Right'], cuL: ['Trái', 'Left'], cuU: ['Trên', 'Top'], cuD: ['Dưới', 'Bottom'], cuF: ['Trước', 'Front'], cuB: ['Sau', 'Back'], cuY: ['Cả khối', 'Whole cube'],
  cuGoUp: ['lên', 'up'], cuGoDown: ['xuống', 'down'], cuGoLeft: ['sang trái', 'to the left'], cuGoRight: ['sang phải', 'to the right'],
  cuGoCw: ['xoay theo kim đồng hồ', 'clockwise'], cuGoCcw: ['xoay ngược kim đồng hồ', 'anticlockwise'],
});

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const isCubeLevel = id => CUBE_LEVELS.some(l => l.id === id);
export const cubeStars = () => CUBE_LEVELS.reduce((a, l) => a + (state.stars[l.id] || 0), 0);

// How each turn looks from the front: [arrow, words] of the plain turn and of the turn back
const WAYS = {
  R: [['↑', 'cuGoUp'], ['↓', 'cuGoDown']], L: [['↓', 'cuGoDown'], ['↑', 'cuGoUp']],
  U: [['←', 'cuGoLeft'], ['→', 'cuGoRight']], D: [['→', 'cuGoRight'], ['←', 'cuGoLeft']],
  F: [['↻', 'cuGoCw'], ['↺', 'cuGoCcw']], B: [['↺', 'cuGoTopLeft'], ['↻', 'cuGoTopRight']],   // the back is described as seen from the front
  y: [['←', 'cuGoLeft'], ['→', 'cuGoRight']],
};
const REACH = { ...GOALS, ...STAGE_GOALS };
const faceOf = m => m.replace(/[^RLUDFBy]/g, '');
const wordsOf = m => {
  const f = faceOf(m), depth = parseInt(m, 10) || 1;
  return `${t(`cu${f.toUpperCase()}`)}${depth > 1 ? ` (${t('cuLayer').toLowerCase()} ${depth})` : ''} ${t(WAYS[f][/'$/.test(m) ? 1 : 0][1])}`;
};
// every line the cube pages read aloud, for tools/tao-giong.mjs
export const cubeTexts = () => [...CUBE_LEVELS.map(l => tr(l.say)), ...Object.keys(WAYS).flatMap(f => [f, `${f}'`]).map(wordsOf),
  ...[2, 3, 4, 5, 6, 7].map(n => t('cuSolved', { n })), ...helpTexts()];
const pad = whole => `<div class="cu-pad">${['L', 'U', 'R', 'D', 'F', 'B', ...(whole ? ['y'] : [])].map(f => `<div class="cu-face ${f === 'y' ? 'whole' : ''}" data-side="${f}">
  <b>${t(`cu${f.toUpperCase()}`)}</b><span>${[f, `${f}'`].map((m, i) => `<button class="cu-turn" data-turn="${m}" aria-label="${wordsOf(m)}">${WAYS[f][i][0]}</button>`).join('')}</span></div>`).join('')}</div>`;
const paintPad = view => $$('.cu-face').forEach(x => { const col = x.dataset.side === 'y' ? null : view.sideColor(x.dataset.side); x.style.setProperty('--fc', col || '#8a93a6'); });
// the turns of the spells a lesson needs, to look at while learning them
const spellBox = list => (list ? `<details class="cu-spells" ${list.length < 3 ? 'open' : ''}><summary>📜 ${t('cuSpells')}</summary>${list.map(s => `<p><b>${tr(s.name)}</b>${s.turns.split(' ').map(m => `<span>${t(`cu${faceOf(m)}`)} ${WAYS[faceOf(m)][/'$/.test(m) ? 1 : 0][0]}${/2$/.test(m) ? ' ×2' : ''}</span>`).join('')}</p>`).join('')}</details>` : '');
const tool = (act, icon, key) => `<button class="btn cu-tool" data-cu="${act}"><span aria-hidden="true">${icon}</span> ${t(key)}</button>`;

// The cube with its two helpers on top: 🧭 back in place, 📌 hold still (kept on this device; tap lessons need a view that stays)
const PIN = 'dkp-khoi-giu';
let pin = true;
try { pin = localStorage.getItem(PIN) !== '0'; } catch { /* private mode: on */ }
export const pinned = () => pin;
export const stage = (label, canPin = true) => `<div class="cu-stage"><canvas class="cu-canvas" aria-label="${label}"></canvas>
  <button class="cu-help-b" data-cu="home">🧭 ${t('cuHome')}</button>${canPin ? `<button class="cu-help-b right ${pin ? 'on' : ''}" data-cu="pin" aria-pressed="${pin}">📌 ${t('cuPin')}</button>` : ''}</div>`;
export function setPin(btn, view) {
  pin = !pin; sfx.tap();
  try { localStorage.setItem(PIN, pin ? '1' : '0'); } catch { /* only until a reload */ }
  btn.classList.toggle('on', pin); btn.setAttribute('aria-pressed', pin);
  if (pin) view.back();
  return t(pin ? 'cuPinOn' : 'cuPinOff');
}
const kit = { words: wordsOf, arrow: m => WAYS[faceOf(m)][/'$/.test(m) ? 1 : 0][0], pad, paintPad, stage, pinned, setPin };

// ───── the menu ─────
export function renderCube(H, arg) {
  if (arg === 'tu-do') return freePlay(H);
  if (arg === 'giup') return renderHelp(H, kit);
  if (arg === 'dua') return renderRace(H, kit);
  const lv = arg && cubeLevel(arg);
  if (lv) return lv.kind === 'race' ? renderRace(H, kit, lv) : playLevel(H, lv);
  settleCube();
  const next = CUBE_LEVELS.find(l => !state.stars[l.id]);
  H.app.innerHTML = `${H.topbar({ back: '#/nang-khieu', title: `${cubeIcon(24)} ${t('cuTitle')}` })}
  <main class="menu-page art-page cube-page">
    <p class="menu-ask">${t('cuAsk')}</p>
    <a class="cu-free" href="#/khoi/tu-do">${cubeIcon(46)}<span><b>${t('cuFree')}</b><small>${t('cuFreeSub')}</small></span></a>
    <a class="cu-free" href="#/khoi/giup"><i class="cu-sos" aria-hidden="true">🆘</i><span><b>${t('chTitle')}</b><small>${t('cuHelpSub')}</small></span></a>
    <a class="cu-free" href="#/khoi/dua"><i class="cu-sos" aria-hidden="true">⏱️</i><span><b>${t('crTitle')}</b><small>${t('cuRaceSub')}</small></span></a>
    ${BELTS.map(b => {
      const head = `${b.icon} ${t('cuBelt', { n: b.id })} · ${tr(b.name)}`;
      if (b.soon) return `<section class="cu-soon"><b>${head}</b><small>${tr(b.sub)}</small><span class="pill">🔒 ${t('comingSoon')}</span></section>`;
      const ls = CUBE_LEVELS.filter(l => l.belt === b.id), got = ls.reduce((a, l) => a + (state.stars[l.id] || 0), 0);
      return `<section class="art-kind"><h2>${head} <small>★ ${got}/${ls.length * 3}</small></h2><p class="cu-sub">${tr(b.sub)}</p>
        <div class="art-levels">${ls.map(l => {
          const st = state.stars[l.id] || 0;
          return `<a class="art-card cu-card ${st ? 'done' : ''} ${l === next ? 'next' : ''}" href="#/khoi/${l.key}"><span class="cu-no">${l.key}</span><b>${tr(l.title)}</b>${H.starRow(st)}</a>`;
        }).join('')}</div></section>`;
    }).join('')}
  </main>`;
}

// which stickers matter in this lesson; the others are greyed
function dimmer(cube, focus) {
  if (!focus) return null;
  const keep = new Set();
  cubies(cube).forEach(l => { if (l.length === 1 || (focus === 'two' && !l.some(s => s.c === 'Y')) || (focus !== 'two' && l.some(s => s.c === 'W') && (focus === 'white' || l.length === 2))) keep.add(l[0].id); });
  return s => !keep.has(s.id);
}

// ───── one lesson ─────
function playLevel(H, lv) {
  const tap = lv.kind === 'tap', follow = lv.kind === 'follow';
  let round = 0, sol = [], start = null, played = [], help = 0, slips = 0, lock = false, over = false, run0 = 0, back = false, dim = null, plan = null, passed = false;
  const found = new Set();
  H.app.innerHTML = `${H.topbar({ back: '#/khoi', title: `${lv.key} · ${tr(lv.title)}` })}
  <main class="menu-page cube-play">
    <div class="cu-say"><p>${tr(lv.say)}</p><button class="btn icon" data-cu="say" aria-label="${t('cuSay')}">🔊</button></div>
    <p class="cu-count" data-count></p>
    ${stage(t('cuTitle'), !tap)}
    <p class="cu-now" data-now aria-live="polite"></p>
    ${tap ? '' : pad(lv.whole)}
    <div class="cu-tools">${tap || follow ? '' : tool('hint', '💡', 'cuHint') + (lv.mixed ? '' : tool('show', '🐢', 'cuShow')) + tool('undo', '↶', 'cuUndo')}
      ${tap ? '' : tool('reset', '🔄', 'cuReset')}<button class="btn cu-tool" data-cu="back">👀 <span data-backname>${t('cuBack')}</span></button></div>
    ${spellBox(lv.spells)}
  </main>`;
  const root = $('.cube-play');
  const view = cubeView($('.cu-canvas'), run(newCube(lv.size), inverse(lv.set || '')), {
    fingers: !tap, onTurn: m => play(m),
    onTap: tap ? onTap : null,
    ring: tap ? s => found.has(s.id) : null,
    dim: s => (dim ? dim(s) : false),
    pin: () => pin && !tap, middle: () => false, onMiddle: () => { sfx.oops(); now(t('cuMidLesson'), true); }, mark: t('cuF'),
  });
  const now = (text, say) => { $('[data-now]').textContent = text || ''; if (say && text) speak(text); };
  const lit = m => { $$('.cu-turn').forEach(b => b.classList.toggle('lit', b.dataset.turn === m)); view.light(m); };
  const count = () => {
    $('[data-count]').textContent = tap ? t('cuFound', { a: found.size, b: lv.n })
      : [lv.rounds.length > 1 ? t('cuRound', { a: round + 1, b: lv.rounds.length }) : '', follow ? t('cuStep', { a: Math.min(played.length + 1, sol.length), b: sol.length }) : ''].filter(Boolean).join(' · ');
  };
  const ask = () => { const m = sol[played.length]; lit(m || null); now(m ? wordsOf(m) : ''); };
  function setUp() {
    run0++; played = []; lock = false; plan = null; passed = false;
    if (tap) { count(); return; }
    sol = simplify(lv.rounds[round]);
    const end = run(newCube(lv.size), lv.from || '');
    start = lv.mixed ? run(end, scramble(lv.size)) : follow && !lv.back ? end : run(copyCube(end), inverse(sol));
    dim = dimmer(start, lv.focus);
    view.set(start); lit(null); now(''); paintPad(view); count();
    if (follow) ask();
  }
  const look = b => { back = b; view.look(b ? 'back' : 'front'); $('[data-backname]').textContent = t(b ? 'cuFront' : 'cuBack'); };

  async function play(m) {
    if (lock || over) return;
    if (follow) {
      if (m !== sol[played.length]) { slips++; sfx.oops(); now(`${t('cuFollowThis')} ${wordsOf(sol[played.length] || m)}`); return; }
      speak(wordsOf(m));
    }
    const mine = run0;
    played.push(m); sfx.tap(); lit(null);
    if (follow) { if (played.length < sol.length) ask(); else { lock = true; now(''); } count(); } else now('');
    if (!(await view.turn(m)) || mine !== run0) return;
    settle();
  }
  function settle() {   // after a turn or an undo
    if (over || passed || !root.isConnected) return;
    paintPad(view);
    // solved: also when the child found another way, but not while more turns are still waiting
    if (follow ? played.length === sol.length && !view.busy : !view.busy && REACH[lv.goal](view.cube)) roundDone();
  }
  function roundDone() {
    lock = true; passed = true;
    if (round + 1 >= lv.rounds.length) { win(); return; }
    sfx.win(); now(`✅ ${t('cuDone')}`);
    const mine = run0;
    setTimeout(() => { if (mine === run0 && root.isConnected) { round++; setUp(); } }, 1000);
  }
  // the turns that finish from here: undo what went another way, then the solution
  const way = () => {
    if (!lv.mixed) return simplify([...inverse(played), ...sol]);
    const left = plan && planLeft(plan, played);
    if (left && left.length) return left;
    const c = run(copyCube(start), played);
    if (!lookAt(c).held) return inverse(played.slice(-1));   // a middle layer moved the yellow centre away: turn it back
    plan = newPlan(c, played.length);
    return plan.moves;
  };
  async function demo() {
    setUp(); lock = true; help += 2; look(false);
    const mine = run0; now(t('cuWatch'), true);
    await new Promise(r => setTimeout(r, 1500));
    for (const m of sol) {
      if (mine !== run0 || !root.isConnected) return;
      lit(m); now(wordsOf(m)); await new Promise(r => setTimeout(r, 450));
      if (mine !== run0 || !(await view.turn(m, 650))) return;
      paintPad(view);
    }
    await new Promise(r => setTimeout(r, 900));
    if (mine !== run0 || !root.isConnected) return;
    setUp(); now(t('cuYours'), true);
  }
  function onTap(s) {
    if (over) return;
    const list = view.cube.st.filter(x => x.id === s.id);
    if (kindOf(list) !== lv.what || (lv.without && list.some(x => x.c === lv.without)) || (lv.top && !list.some(x => x.p[1] === lv.size - 1))) { slips++; sfx.oops(); now(t('cuNotThis'), true); return; }
    if (found.has(s.id)) { now(t('cuAlready')); return; }
    found.add(s.id); sfx.tap(); now(''); count(); view.redraw();
    if (found.size >= lv.n) win();
  }
  function win() {
    over = true; lock = true; lit(null);
    const bad = tap || follow ? slips : lv.mixed ? help / 8 : help, st = bad === 0 ? 3 : bad <= 3 ? 2 : 1;
    recordWin(lv.id, st, 0); sfx.win(); speak(t('cuDone'));
    const next = CUBE_LEVELS[CUBE_LEVELS.findIndex(l => l.id === lv.id) + 1];
    setTimeout(() => {
      if (!root.isConnected) return;
      const m = H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('cuDone')}</h2>
        <div class="big-stars">${H.starRow(st)}</div>
        <div class="row"><button class="btn" data-m="again">🔄 ${t('cuAgain')}</button><a class="btn" href="#/khoi">${t('cuList')}</a>
          ${next ? `<a class="btn primary" href="#/khoi/${next.key}">${t('cuNext')} →</a>` : ''}</div></div>`, { cls: 'win-modal' });
      $('[data-m="again"]', m).onclick = () => { H.closeModal(); H.route(); };
      $$('a', m).forEach(a => a.addEventListener('click', () => H.closeModal()));
    }, 600);
  }
  root.onclick = e => {
    const turn = e.target.closest('[data-turn]'), b = e.target.closest('[data-cu]');
    if (turn) { if (back) look(false); play(turn.dataset.turn); return; }
    if (!b) return;
    const act = b.dataset.cu;
    if (act === 'say') { stopSpeaking(); speak(tr(lv.say), { force: true }); return; }
    if (act === 'back') { sfx.tap(); look(!back); return; }
    if (act === 'home') { sfx.tap(); look(false); if (!follow) now(t('cuViewNow')); return; }
    if (act === 'pin') { const x = setPin(b, view); if (!follow) now(x); return; }
    if (over || passed) return;   // passed: the next round is on its way
    if (act === 'reset') { sfx.tap(); setUp(); return; }
    if (act === 'show') { demo(); return; }
    if (lock) return;
    if (act === 'undo' && played.length) { const m = inverse([played.pop()])[0]; sfx.tap(); lit(null); now(''); const mine = run0; view.turn(m).then(ok => { if (ok && mine === run0) settle(); }); }
    if (act === 'hint') { const m = way()[0]; if (!m) return; help++; look(false); lit(m); now(wordsOf(m), true); }
  };
  setUp();
  speak(tr(lv.say));
}

// ───── free play ─────
const kept = {};   // the cube of each size, until the page is closed
let size = 3;
function freePlay(H) {
  let depth = 1, back = false;
  const N = size, me = kept[N] || (kept[N] = { cube: newCube(N), played: [], mixed: false });
  const deep = Math.floor(N / 2);
  H.app.innerHTML = `${H.topbar({ back: '#/khoi', title: `${cubeIcon(24)} ${t('cuFree')}` })}
  <main class="menu-page cube-play free">
    <div class="cu-chips" role="group" aria-label="${t('cuSize')}">${[2, 3, 4, 5, 6, 7].map(n => `<button class="${n === N ? 'on' : ''}" data-size="${n}" aria-pressed="${n === N}">${n}×${n}</button>`).join('')}</div>
    ${stage(t('cuFree'))}
    <p class="cu-now" data-now aria-live="polite">${t('cuDrag')}</p>
    ${deep > 1 ? `<div class="cu-chips small" role="group" aria-label="${t('cuLayer')}"><span>${t('cuLayer')}</span>${Array.from({ length: deep }, (_, i) => `<button class="${i ? '' : 'on'}" data-depth="${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
    ${pad(false)}
    <div class="cu-tools">${tool('mix', '🔀', 'cuMix')}${tool('undo', '↶', 'cuUndo')}${tool('reset', '🔄', 'cuReset')}
      <button class="btn cu-tool" data-cu="back">👀 <span data-backname>${t('cuBack')}</span></button>${N === 3 ? tool('help', '🆘', 'cuHelpMe') : ''}</div>
  </main>`;
  const root = $('.cube-play');
  const view = cubeView($('.cu-canvas'), me.cube, { fingers: true, onTurn: m => play(m),
    pin: pinned, middle: () => !pin, onMiddle: () => { sfx.oops(); now(t('cuMidFree')); }, mark: t('cuF') });
  paintPad(view);
  const now = x => { $('[data-now]').textContent = x; };
  // the model is turned at once, the picture follows
  const turn = (m, ms) => { run(me.cube, [m]); return view.turn(m, ms); };
  async function play(m) {
    me.played.push(m); sfx.tap(); now(wordsOf(m));
    settle(await turn(m));
  }
  function settle(ok) {
    if (!root.isConnected) return;
    paintPad(view);
    if (ok && me.mixed && !view.busy && isSolved(view.cube)) { me.mixed = false; me.played = []; sfx.win(); now(`🎉 ${t('cuSolved', { n: N })}`); speak(t('cuSolved', { n: N })); }
  }
  // yellow on top and green in front again; these turns can be undone like the others
  async function home() {
    const w = homeTurns(me.cube);
    me.played.push(...w);
    await Promise.all(w.map(m => turn(m)));
    if (root.isConnected) paintPad(view);
  }
  root.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.size) { size = +d.size; sfx.tap(); freePlay(H); return; }
    if (d.depth) { depth = +d.depth; sfx.tap(); $$('[data-depth]').forEach(x => x.classList.toggle('on', x === b)); return; }
    const look = on => { back = on; view.look(on ? 'back' : 'front'); $('[data-backname]').textContent = t(on ? 'cuFront' : 'cuBack'); };
    if (d.turn) { if (back) look(false); play(`${depth > 1 ? depth : ''}${d.turn}`); return; }
    if (d.cu === 'back') { sfx.tap(); look(!back); return; }
    if (d.cu === 'reset') { sfx.tap(); me.cube = newCube(N); me.played = []; me.mixed = false; view.set(me.cube); paintPad(view); now(t('cuDrag')); return; }
    if (view.busy) return;
    if (d.cu === 'home') { sfx.tap(); look(false); now(t(N % 2 ? 'cuHomeNow' : 'cuViewNow')); home(); return; }
    if (d.cu === 'pin') { now(setPin(b, view)); if (pin) home(); return; }
    if (d.cu === 'help') {
      if (isSolved(me.cube)) { now(t('chDoneAlready')); return; }
      if (!lookAt(me.cube).held) { sfx.oops(); now(t('cuHelpHold')); return; }
      if (helpStarted() && !(await askFirst(t('cuHelpOver')))) return;
      sfx.tap(); helpWith(toFaces(me.cube)); location.hash = '#/khoi/giup'; return;
    }
    if (d.cu === 'undo' && me.played.length) { sfx.tap(); turn(inverse([me.played.pop()])[0]).then(settle); }
    if (d.cu === 'mix') { me.mixed = true; me.played = []; now(''); Promise.all(scramble(N).map(m => turn(m, 90))).then(() => { if (root.isConnected) paintPad(view); }); }
  };
}
