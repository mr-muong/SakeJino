// 'Giúp con với': the child paints the six faces of the real cube, then Bíp shows how to finish it, turn by turn.
// The painted cube and the place in the steps stay on this device (localStorage) so a reload does not lose them.
import { t, addText } from '../i18n.js';
import { sfx, speak, speakEach, stopSpeaking } from '../sound.js';
import * as art from '../art.js';
import { ask } from '../dialog.js';
import { COLORS, copyCube, run, inverse, isSolved } from './cube.js';
import { solve, fromFaces, wrongPieces, SIDES, CENTRE, STAGES, PAINTS } from './cube-solve.js';
import { cubeView } from './cube-view.js';

const TEXTS = {
  chTitle: ['Giúp con với', 'Help me'],
  chF: ['Cầm khối sao cho ô tâm vàng ở trên, ô tâm xanh lá ở trước mặt con. Tô mặt xanh lá.', 'Hold the cube with the yellow centre on top and the green centre in front. Paint the green face.'],
  chR: ['Quay cả khối sang trái một lần, ô tâm cam tới trước mặt con. Vàng vẫn ở trên.', 'Turn the whole cube to the left once: the orange centre is in front. Yellow stays on top.'],
  chB: ['Quay sang trái một lần nữa, tới ô tâm xanh dương.', 'Turn to the left once more, to the blue centre.'],
  chL: ['Quay sang trái một lần nữa, tới ô tâm đỏ.', 'Turn to the left once more, to the red centre.'],
  chU: ['Quay về mặt xanh lá, rồi ngả khối để nhìn mặt vàng. Mặt xanh lá nằm phía dưới.', 'Go back to green, then tip the cube to see the yellow face. Green is at the bottom.'],
  chD: ['Ngả khối ngược lại để nhìn mặt trắng. Mặt xanh lá nằm phía trên.', 'Tip the cube the other way to see the white face. Green is at the top.'],
  chPaint: ['Chọn màu, rồi chạm vào ô.', 'Pick a colour, then tap the squares.'],
  chNextFace: ['Mặt tiếp', 'Next face'], chGo: ['Giải giúp con', 'Help me solve it'], chClear: ['Tô lại từ đầu', 'Paint again'],
  chClearAsk: ['Xoá hết màu để tô lại từ đầu?', 'Clear all the colours and start again?'],
  chLeft: ['Còn {n} ô chưa tô.', '{n} squares are not painted yet.'],
  chCount: ['Mỗi màu phải có đúng 9 ô. Con xem lại: {list}.', 'Each colour needs exactly 9 squares. Look again: {list}.'],
  chWrong: ['Các ô viền hồng ghép lại không giống khối thật. Con so lại từng ô nhé.', 'The squares with a pink edge do not fit a real cube. Compare them once more.'],
  chCannot: ['Màu tô thì đủ, nhưng khối như vậy không giải được. Con so lại các mặt nhé. Nếu đúng hết rồi, chắc có {what} bị lắp sai, nhờ ba mẹ tháo ra lắp lại.', 'The colours add up, but a cube like this cannot be solved. Compare the faces again. If they are all right, {what} was put in wrongly: ask a grown-up to take it apart and fix it.'],
  chflip: ['một khối cạnh', 'an edge'], chtwist: ['một khối góc', 'a corner'], chswap: ['hai khối', 'a pair of pieces'],
  chDoneAlready: ['Khối này xong rồi mà!', 'This cube is already solved!'],
  chcY: ['vàng', 'yellow'], chcW: ['trắng', 'white'], chcG: ['xanh lá', 'green'], chcB: ['xanh dương', 'blue'], chcO: ['cam', 'orange'], chcR: ['đỏ', 'red'],
  chStart: ['Cầm khối: vàng ở trên, xanh lá trước mặt. Xoay theo Bíp từng bước một nhé!', 'Hold the cube: yellow on top, green in front. Follow Bíp one turn at a time!'],
  chStage: ['Chặng {a}/8', 'Part {a}/8'], chStep: ['Bước {a}/{b}', 'Step {a}/{b}'],
  chDid: ['Con xoay rồi', 'I did it'], chPrev: ['Bước trước', 'Back'], chWin: ['Con giải xong khối rồi!', 'You solved the cube!'],
  chAgain: ['Khối khác', 'Another cube'], chList: ['Về bảng chọn', 'Back to the list'],
  chsflower: ['Bông hoa', 'The flower'], chscross: ['Dấu cộng trắng', 'The white cross'], chswhite: ['Mặt trắng', 'The white face'], chsmiddle: ['Tầng giữa', 'The middle layer'],
  chsycross: ['Dấu cộng vàng', 'The yellow cross'], chsyface: ['Mặt vàng', 'The yellow face'], chsycorners: ['Góc vàng về nhà', 'Yellow corners home'], chsyedges: ['Cạnh vàng về nhà', 'Yellow edges home'],
  chwpetal: ['Đưa một cánh trắng lên quanh tâm vàng.', 'Bring a white petal up next to yellow.'], chwdown: ['Khớp màu bên cạnh, rồi hạ cánh hoa xuống đáy.', 'Match the side colour, then send the petal down.'],
  chwcorner: ['Đưa góc trắng lên trên nhà của nó, rồi đọc câu thần chú.', 'Put the white corner above its home, then say the spell.'], chwlift: ['Khối này nằm sai chỗ. Đưa nó lên tầng trên trước.', 'This piece is in the wrong place. Bring it up first.'],
  chwright: ['Đưa cạnh này xuống bên phải.', 'Send this edge down to the right.'], chwleft: ['Đưa cạnh này xuống bên trái.', 'Send this edge down to the left.'],
  chwycross: ['Làm dấu cộng vàng ở mặt trên.', 'Make the yellow cross on top.'], chwyface: ['Đọc bài con cá cho tới khi mặt trên vàng hết.', 'Say the fish spell until the top is all yellow.'],
  chwycorners: ['Đổi chỗ các góc vàng.', 'Swap the yellow corners.'], chwyedges: ['Đổi chỗ ba cạnh cuối cùng.', 'Move the last three edges.'],
};
addText(TEXTS);
// the lines this page reads aloud (tools/tao-giong.mjs makes their voice ahead of time)
export const helpTexts = () => Object.keys(TEXTS).filter(k => /^ch(w\w+|[ULFRBD]|Paint|Start|Win)$/.test(k)).map(k => t(k));

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const KEY = 'dkp-khoi-giup';
const blank = () => ({ faces: Object.fromEntries(SIDES.map(f => [f, `XXXX${CENTRE[f]}XXXX`])), at: -1 });   // at = -1: still painting
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && SIDES.every(f => /^[YWGBORX]{9}$/.test(x.faces[f])) && x.at >= -1) return x;
  } catch { /* nothing kept, or not readable */ }
  return blank();
}
const keep = me => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* full or private: only until a reload */ } };
export const helpStarted = () => { const x = load(); return x.at >= 0 || SIDES.some(f => x.faces[f] !== blank().faces[f]); };
export const helpWith = faces => keep({ faces, at: 0 });   // from free play: straight to the steps

// kit: { words(move), arrow(move), top(title) } from cube-play.js
export function renderHelp(H, kit) {
  const me = load();
  if (me.at >= 0) {
    const s = SIDES.every(f => !me.faces[f].includes('X')) && solve(fromFaces(me.faces));
    if (s && s.steps && s.steps.length) return guide(H, kit, me, s.steps);
    me.at = -1;
  }
  paint(H, kit, me);
}

// ───── painting the real cube ─────
function paint(H, kit, me) {
  let side = SIDES.find(f => me.faces[f].includes('X')) || 'F', pen = 'W', bad = [];
  H.app.innerHTML = `${H.topbar({ back: '#/khoi', title: `🆘 ${t('chTitle')}` })}
  <main class="menu-page cube-play cu-help">
    <div class="cu-say"><p data-how></p><button class="btn icon" data-ch="say" aria-label="${t('cuSay')}">🔊</button></div>
    <div class="ch-sides" role="group"></div>
    <div class="ch-stage"><div class="ch-face"></div><canvas class="cu-canvas" aria-hidden="true"></canvas></div>
    <div class="ch-pal" role="group" aria-label="${t('chPaint')}"></div>
    <p class="cu-now" data-now aria-live="polite">${t('chPaint')}</p>
    <div class="cu-tools"><button class="btn primary cu-tool" data-ch="next"></button><button class="btn cu-tool" data-ch="clear">🧽 ${t('chClear')}</button></div>
  </main>`;
  const view = cubeView($('.cu-canvas'), fromFaces(me.faces), { pin: () => true });
  const now = (x, say) => { $('[data-now]').textContent = x; if (say) speak(x); };
  const all = () => SIDES.map(f => me.faces[f]).join('');
  const left = () => all().split('X').length - 1;
  const draw = () => {
    $('[data-how]').textContent = t(`ch${side}`);
    $('.ch-sides').innerHTML = SIDES.map(f => `<button class="${f === side ? 'on' : ''}" data-side="${f}" style="--pc:${COLORS[CENTRE[f]]}" aria-label="${t(`chc${CENTRE[f]}`)}" aria-pressed="${f === side}">${bad.some(b => b.side === f) ? '!' : me.faces[f].includes('X') ? '' : '✓'}</button>`).join('');
    $('.ch-face').innerHTML = [...me.faces[side]].map((c, i) => `<button data-i="${i}" class="${i === 4 ? 'mid' : ''} ${c === 'X' ? 'none' : ''} ${bad.some(b => b.side === side && b.i === i) ? 'bad' : ''}" style="background:${c === 'X' ? 'transparent' : COLORS[c]}" aria-label="${i + 1}${c === 'X' ? '' : ` ${t(`chc${c}`)}`}"></button>`).join('');
    $('.ch-pal').innerHTML = PAINTS.map(c => `<button class="${c === pen ? 'on' : ''}" data-pen="${c}" style="--pc:${COLORS[c]}" aria-label="${t(`chc${c}`)}" aria-pressed="${c === pen}">${Math.max(0, 10 - all().split(c).length)}</button>`).join('');
    $('[data-ch="next"]').textContent = left() ? `${t('chNextFace')} →` : `🧭 ${t('chGo')}`;
  };
  const turnTo = f => { side = f; view.look(f); draw(); };
  function go() {
    bad = [];
    const over = PAINTS.filter(c => all().split(c).length !== 10);
    if (over.length) { sfx.oops(); draw(); now(t('chCount', { list: over.map(c => `${t(`chc${c}`)} ${all().split(c).length - 1}`).join(', ') }), true); return; }
    bad = wrongPieces(me.faces);
    if (bad.length) { sfx.oops(); if (!bad.some(b => b.side === side)) turnTo(bad[0].side); draw(); now(t('chWrong'), true); return; }
    const c = fromFaces(me.faces);
    if (isSolved(c)) { now(t('chDoneAlready'), true); return; }
    const s = solve(c);
    draw();
    if (s.error) { sfx.oops(); now(t('chCannot', { what: t(`ch${s.error}`) }), true); return; }
    me.at = 0; keep(me); sfx.win(); guide(H, kit, me, s.steps);
  }
  $('.cu-help').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.i) {
      if (+d.i === 4) return;
      const was = me.faces[side], c = was[+d.i] === pen ? 'X' : pen;   // the same colour again takes it away
      me.faces[side] = was.slice(0, +d.i) + c + was.slice(+d.i + 1);
      bad = bad.filter(x => !(x.side === side && x.i === +d.i));
      sfx.tap(); keep(me); view.set(fromFaces(me.faces)); draw();
      if (was.includes('X') && !me.faces[side].includes('X')) now(left() ? '✅' : `✅ ${t('chGo')}`);
    } else if (d.pen) { pen = d.pen; sfx.tap(); draw(); }
    else if (d.side) { sfx.tap(); turnTo(d.side); speak(t(`ch${side}`)); }
    else if (d.ch === 'say') { stopSpeaking(); speak(t(`ch${side}`), { force: true }); }
    else if (d.ch === 'next') {
      if (!left()) { go(); return; }
      const i = SIDES.indexOf(side), to = [1, 2, 3, 4, 5, 6].map(k => SIDES[(i + k) % 6]).find(f => me.faces[f].includes('X'));
      if (to === side) { sfx.oops(); now(t('chLeft', { n: left() }), true); return; }
      sfx.tap(); now(t('chPaint')); turnTo(to); speak(t(`ch${side}`));
    } else if (d.ch === 'clear') {
      if (!(await ask(t('chClearAsk')))) return;
      Object.assign(me, blank()); keep(me); bad = []; view.set(fromFaces(me.faces)); now(t('chPaint')); turnTo('F');
    }
  };
  turnTo(side); speak(t(`ch${side}`));
}

// ───── turn by turn ─────
function guide(H, kit, me, steps) {
  const list = steps.flatMap(s => s.moves.map(m => ({ m, stage: s.stage, why: s.why })));
  me.at = Math.min(me.at, list.length - 1);
  const c0 = fromFaces(me.faces);
  H.app.innerHTML = `${H.topbar({ back: '#/khoi', title: `🆘 ${t('chTitle')}` })}
  <main class="menu-page cube-play cu-guide">
    <div class="ch-bar" aria-hidden="true"><i></i></div>
    <p class="cu-count" data-count></p>
    <div class="cu-say"><p data-why></p><button class="btn icon" data-ch="say" aria-label="${t('cuSay')}">🔊</button></div>
    <canvas class="cu-canvas" aria-label="${t('chTitle')}"></canvas>
    <p class="ch-move" aria-live="polite"><span data-arrow aria-hidden="true"></span><b data-move></b></p>
    <div class="ch-nav"><button class="btn" data-ch="prev">← ${t('chPrev')}</button><button class="btn primary" data-ch="did">${t('chDid')} →</button></div>
    <div class="cu-tools"><button class="btn cu-tool" data-ch="clear">🧽 ${t('chClear')}</button></div>
  </main>`;
  const view = cubeView($('.cu-canvas'), run(copyCube(c0), list.slice(0, me.at).map(x => x.m)), { pin: () => true, mark: t('cuF') });
  const root = $('.cu-guide');
  let over = false;
  const show = say => {
    const x = list[me.at], was = list[me.at - 1];
    $('.ch-bar i').style.width = `${Math.round(me.at / list.length * 100)}%`;
    $('[data-count]').textContent = `${t('chStage', { a: STAGES.indexOf(x.stage) + 1 })} · ${t(`chs${x.stage}`)} · ${t('chStep', { a: me.at + 1, b: list.length })}`;
    $('[data-why]').textContent = t(`chw${x.why}`);
    $('[data-arrow]').textContent = kit.arrow(x.m); $('[data-move]').textContent = kit.words(x.m);
    $('[data-ch="prev"]').disabled = me.at === 0;
    view.light(x.m);
    // (the reason and the turn as two pieces: both come from short lists, so their voice is made ahead)
    if (say) speakEach([...(!was || was.why !== x.why || was.stage !== x.stage ? [t(`chw${x.why}`)] : []), kit.words(x.m)]);
  };
  $('.cu-guide').onclick = async e => {
    const b = e.target.closest('[data-ch]'); if (!b || over) return;
    const act = b.dataset.ch;
    if (act === 'say') { stopSpeaking(); speakEach([t(`chw${list[me.at].why}`), kit.words(list[me.at].m)], { force: true }); return; }
    if (act === 'clear') {
      if (!(await ask(t('chClearAsk')))) return;
      const n = blank(); keep(n); paint(H, kit, n); return;
    }
    sfx.tap(); view.light(null);
    if (act === 'prev' && me.at > 0) { me.at--; view.turn(inverse([list[me.at].m])[0]); }
    if (act === 'did') {
      const turned = view.turn(list[me.at].m);
      if (me.at === list.length - 1) { over = true; await turned; finish(); return; }
      me.at++;
    }
    keep(me); show(true);
  };
  function finish() {
    keep(blank()); sfx.win(); speak(t('chWin'));
    if (!root.isConnected) return;
    $('.ch-bar i').style.width = '100%';
    const m = H.modal(`<div class="win"><div class="win-bip">${art.hero('happy')}</div><h2>${t('chWin')}</h2>
      <div class="row"><button class="btn" data-m="again">🔄 ${t('chAgain')}</button><a class="btn primary" href="#/khoi">${t('chList')}</a></div></div>`, { cls: 'win-modal' });
    $('[data-m="again"]', m).onclick = () => { H.closeModal(); H.route(); };
    $$('a', m).forEach(a => a.addEventListener('click', () => H.closeModal()));
  }
  show(false);
  speakEach([...(me.at ? [] : [t('chStart')]), kit.words(list[me.at].m)]);
}
