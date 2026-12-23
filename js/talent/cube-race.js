// Against the clock (#/khoi/dua): the cube on the screen, or the child's real cube with a start / stop button.
// Times: state.cubeTimes = { '3': { best, n, runs: [[when, ms], … newest first] }, 'r3': … } ('r' = the real cube).
// Only times on the screen give cards and stars: the site cannot see the real cube.
import { state, save, recordWin } from '../store.js';
import { t, tr, addText } from '../i18n.js';
import { sfx, speak } from '../sound.js';
import * as art from '../art.js';
import { cubeCard } from '../cards.js';
import { newCube, run, inverse, scramble, isSolved, homeTurns } from './cube.js';
import { cubeView } from './cube-view.js';

addText({
  crTitle: ['Đua thời gian', 'Against the clock'],
  crHere: ['Khối trên máy', 'On the screen'], crReal: ['Khối thật', 'My real cube'],
  crBest: ['Kỷ lục', 'Best'], crNone: ['Chưa có kỷ lục', 'No best time yet'], crLast: ['Những lần gần đây', 'Latest times'],
  crMix: ['Xáo khối', 'Mix it up'], crMixAgain: ['Bỏ, xáo lại', 'Drop it, mix again'],
  crReady: ['Bấm Xáo khối để bắt đầu.', 'Press Mix it up to begin.'], crMixing: ['Đang xáo…', 'Mixing…'],
  crLook: ['Nhìn khối cho kỹ. Con xoay lần đầu là đồng hồ chạy!', 'Look at it well. The clock starts with your first turn!'], crGo: ['Đồng hồ đang chạy!', 'The clock is running!'],
  crRealSay: ['Xáo khối thật cho kỹ, đặt xuống bàn. Bấm Bắt đầu rồi cầm khối lên giải.', 'Mix your real cube well and put it down. Press Start, then pick it up.'],
  crStart: ['Bắt đầu', 'Start'], crStop: ['Xong!', 'Done!'],
  crSure: ['Sáu mặt đều một màu rồi chứ?', 'Is every face one colour?'], crYes: ['Xong thật rồi', 'Yes, all done'], crNo: ['Chưa, bỏ lượt này', 'No, drop this one'],
  crNew: ['Kỷ lục mới!', 'A new best!'], crTime: ['Thời gian của con', 'Your time'], crAgain: ['Đua nữa', 'Race again'],
});

const $ = (s, el = document) => el.querySelector(s);
export const clock = ms => { const s = Math.floor(ms / 100) / 10, m = Math.floor(s / 60), r = (s - m * 60).toFixed(1); return `${m}:${r.length < 4 ? '0' : ''}${r}`; };
const book = () => (state.cubeTimes && typeof state.cubeTimes === 'object' ? state.cubeTimes : (state.cubeTimes = {}));
// keeps one time; true when it is a new best
export function keepTime(key, ms, at = Date.now()) {
  const x = book()[key] || (book()[key] = { best: 0, n: 0, runs: [] }), better = !x.best || ms < x.best;
  if (better) x.best = ms;
  x.n = (x.n || 0) + 1; x.runs = [[at, ms], ...(x.runs || [])].slice(0, 10);
  save();
  return better;
}

let size = 3, real = false;
// lv: the last lesson of belt 6 opens this page on 3×3 and gets its stars here
export function renderRace(H, kit, lv = null) {
  if (lv) { size = 3; real = false; }
  const N = size, isReal = real, key = `${isReal ? 'r' : ''}${N}`, deep = Math.floor(N / 2);
  let mode = 'idle', from = 0, depth = 1, back = false, cube = newCube(N), played = [], tick = 0, go = 0;
  H.app.innerHTML = `${H.topbar({ back: '#/khoi', title: lv ? `${lv.key} · ${tr(lv.title)}` : `⏱️ ${t('crTitle')}` })}
  <main class="menu-page cube-play cu-race">
    ${lv ? `<div class="cu-say"><p>${tr(lv.say)}</p></div>` : `<div class="cu-chips" role="group">${[false, true].map(r => `<button class="${r === isReal ? 'on' : ''}" data-real="${r ? 1 : 0}" aria-pressed="${r === isReal}">${r ? '✋' : '📱'} ${t(r ? 'crReal' : 'crHere')}</button>`).join('')}</div>
    <div class="cu-chips" role="group" aria-label="${t('cuSize')}">${[2, 3, 4, 5, 6, 7].map(n => `<button class="${n === N ? 'on' : ''}" data-size="${n}" aria-pressed="${n === N}">${n}×${n}</button>`).join('')}</div>`}
    <p class="cr-clock" data-clock role="timer">0:00.0</p>
    <p class="cu-count" data-best></p>
    ${isReal ? `<p class="cu-now" data-now aria-live="polite">${t('crRealSay')}</p><button class="btn primary cr-big" data-cr="real">▶ ${t('crStart')}</button>`
      : `${kit.stage(t('crTitle'))}
    <p class="cu-now" data-now aria-live="polite">${t('crReady')}</p>
    <div class="cu-tools cr-top"><button class="btn primary cu-tool" data-cr="mix">🔀 ${t('crMix')}</button></div>
    ${deep > 1 ? `<div class="cu-chips small" role="group" aria-label="${t('cuLayer')}"><span>${t('cuLayer')}</span>${Array.from({ length: deep }, (_, i) => `<button class="${i ? '' : 'on'}" data-depth="${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
    ${kit.pad(false)}
    <div class="cu-tools"><button class="btn cu-tool" data-cu="undo">↶ ${t('cuUndo')}</button><button class="btn cu-tool" data-cu="back">👀 <span data-backname>${t('cuBack')}</span></button></div>`}
    <div class="cr-last" data-last></div>
  </main>`;
  const root = $('.cu-race'), now = (x, say) => { $('[data-now]', root).textContent = x; if (say) speak(x); };
  const times = () => {
    const x = book()[key];
    $('[data-best]', root).textContent = x ? `🏆 ${t('crBest')} ${N}×${N}: ${clock(x.best)}` : t('crNone');
    $('[data-last]', root).innerHTML = x && x.runs.length ? `<b>${t('crLast')}</b>${x.runs.slice(0, 5).map(r => `<span class="${r[1] === x.best ? 'top' : ''}">${clock(r[1])}</span>`).join('')}` : '';
  };
  const show = ms => { $('[data-clock]', root).textContent = clock(ms); };
  const stop = () => { clearInterval(tick); tick = 0; };
  const start = () => { from = Date.now(); mode = 'run'; stop(); tick = setInterval(() => { if (!root.isConnected) { stop(); return; } show(Date.now() - from); }, 100); };
  const again = m => { $('[data-m="again"]', m).onclick = () => { H.closeModal(); if (root.isConnected) renderRace(H, kit, lv); }; m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => H.closeModal())); };
  function done(ms) {
    mode = 'idle';
    const best = keepTime(key, ms), secs = ms / 1000, st = secs <= 180 ? 3 : secs <= 300 ? 2 : 1;
    if (!isReal) { if (N === 3) recordWin('rb-6-7', st, 0); cubeCard(N, secs); }
    times(); sfx.win(); speak(t(best ? 'crNew' : 'cuDone'));
    again(H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${best ? `🏆 ${t('crNew')}` : t('cuDone')}</h2>
      ${lv ? `<div class="big-stars">${H.starRow(st)}</div>` : ''}<p>${t('crTime')}</p><p class="cr-clock">${clock(ms)}</p>
      <div class="row"><button class="btn primary" data-m="again">🔄 ${t('crAgain')}</button><a class="btn" href="#/khoi">${t('cuList')}</a></div></div>`, { cls: 'win-modal' }));
  }
  times();
  const pick = b => {
    const d = b.dataset;
    if (d.size) size = +d.size; else if (d.real) real = d.real === '1'; else return false;
    stop(); sfx.tap(); renderRace(H, kit); return true;
  };

  // ───── the real cube ─────
  if (isReal) {
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b || pick(b) || !b.dataset.cr) return;
      if (mode !== 'run') { sfx.tap(); root.classList.add('running'); b.textContent = `■ ${t('crStop')}`; now(t('crGo')); start(); return; }
      const ms = Date.now() - from; if (ms < 1000) return;   // the same finger twice
      stop(); show(ms); mode = 'ask'; root.classList.remove('running'); b.textContent = `▶ ${t('crStart')}`; now(t('crRealSay'));
      const m = H.modal(`<div class="win"><h2>${t('crSure')}</h2><p class="cr-clock">${clock(ms)}</p><div class="row"><button class="btn primary" data-m="yes">✅ ${t('crYes')}</button><button class="btn" data-m="no">${t('crNo')}</button></div></div>`, { cls: 'win-modal' });
      mode = 'idle';
      $('[data-m="yes"]', m).onclick = () => { H.closeModal(); if (root.isConnected) done(ms); };
      $('[data-m="no"]', m).onclick = () => { H.closeModal(); if (root.isConnected) show(0); };
    };
    return;
  }

  // ───── the cube on the screen ─────
  const view = cubeView($('.cu-canvas', root), cube, { fingers: true, onTurn: m => play(m), pin: kit.pinned, middle: () => !kit.pinned(), onMiddle: () => { sfx.oops(); now(t('cuMidFree')); }, mark: t('cuF') });
  kit.paintPad(view);
  const look = on => { back = on; view.look(on ? 'back' : 'front'); $('[data-backname]', root).textContent = t(on ? 'cuFront' : 'cuBack'); };
  // the model turns at once, so the clock stops with the finger and not with the picture
  async function play(m, isUndo) {
    if (mode !== 'look' && mode !== 'run') { sfx.oops(); if (mode === 'idle') now(t('crReady')); return; }
    if (mode === 'look') { start(); now(t('crGo')); }
    if (!isUndo) played.push(m);
    run(cube, [m]); sfx.tap();
    const mine = go, end = isSolved(cube) ? Date.now() - from : 0;
    if (end) { stop(); show(end); mode = 'end'; }
    await view.turn(m, 130);
    if (mine !== go || !root.isConnected) return;
    kit.paintPad(view);
    if (end) done(end);
  }
  async function mix() {
    const mine = ++go; stop(); show(0); mode = 'mix'; played = []; look(false); now(t('crMixing'));
    cube = newCube(N); view.set(cube);
    let list = scramble(N); while (isSolved(run(newCube(N), list))) list = scramble(N);
    run(cube, list); sfx.tap();
    $('[data-cr="mix"]', root).textContent = `🔀 ${t('crMixAgain')}`;
    await Promise.all(list.map(m => view.turn(m, 80)));
    if (mine !== go || !root.isConnected) return;
    mode = 'look'; kit.paintPad(view); now(t('crLook'), true);
  }
  // whole turns do not start the clock
  async function home() {
    if (view.busy || (mode !== 'look' && mode !== 'run')) return;
    const w = homeTurns(cube); played.push(...w); run(cube, w);
    await Promise.all(w.map(m => view.turn(m, 130)));
    if (root.isConnected) kit.paintPad(view);
  }
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || pick(b)) return;
    const d = b.dataset;
    if (d.depth) { depth = +d.depth; sfx.tap(); root.querySelectorAll('[data-depth]').forEach(x => x.classList.toggle('on', x === b)); }
    else if (d.turn) { if (back) look(false); play(`${depth > 1 ? depth : ''}${d.turn}`); }
    else if (d.cr === 'mix') { if (mode !== 'mix' && mode !== 'end') mix(); }
    else if (d.cu === 'back') { sfx.tap(); look(!back); }
    else if (d.cu === 'home') { sfx.tap(); look(false); home(); }
    else if (d.cu === 'pin') { now(kit.setPin(b, view)); if (kit.pinned()) home(); }
    else if (d.cu === 'undo' && mode === 'run' && played.length) play(inverse([played.pop()])[0], true);
  };
}
