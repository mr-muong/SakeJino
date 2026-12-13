// Mini-game 'place'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';

// ═════════ Leaf Isle (9–10 look, grade-2 maths pushed further) ═════════

// ───────── place: hundreds, tens and ones (numbers to 1000) ─────────
// gen: { mode: 'read' (blocks -> digits) | 'expand' (347 = 300 + 40 + 7), rounds }
function genPlace(def, r) {
  const g = def.gen;
  const rounds = [];
  const used = new Set();
  while (rounds.length < (g.rounds || 3)) {
    const h = r.int(1, 9), t = r.int(1, 9), o = r.int(1, 9);
    const n = h * 100 + t * 10 + o;
    if (used.has(n)) continue;
    used.add(n);
    if (g.mode === 'expand') {
      const answers = [h * 100, t * 10, o];
      const decoys = [t * 100, h * 10, o * 10, h, t].filter(x => !answers.includes(x));
      rounds.push({ n, h, t, o, answers, tray: r.shuffle([...answers, ...r.shuffle([...new Set(decoys)]).slice(0, 2)]) });
    } else {
      const answers = [h, t, o];
      const decoys = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => !answers.includes(x))).slice(0, 2);
      rounds.push({ n, h, t, o, answers, tray: r.shuffle([...answers, ...decoys]) });
    }
  }
  const v = { n: rounds[0].n, h: rounds[0].h, t: rounds[0].t, o: rounds[0].o };
  return {
    kind: 'place', mode: g.mode || 'read', rounds, expr: rounds.map(x => x.n).join(', '),
    say: g.mode === 'expand'
      ? pair('Tách mỗi số thành trăm + chục + đơn vị. Kéo số đúng vào từng ô.', 'Split each number into hundreds + tens + ones. Drag the right numbers into the boxes.', v)
      : pair('Mỗi tấm 💯 là 100, mỗi thanh là 10, mỗi khối nhỏ là 1. Đếm rồi kéo chữ số đúng vào hàng trăm, hàng chục, hàng đơn vị.',
        'Each 💯 square is 100, each bar is 10, each small cube is 1. Count them, then drag the right digit into the hundreds, tens and ones.', v),
    hints: g.mode === 'expand'
      ? [pair('Chữ số đầu tiên cho biết có mấy trăm: [h] trăm là [h]00.', 'The first digit tells the hundreds: [h] hundreds is [h]00.', v),
        pair('[n] = [h]00 + [t]0 + [o].', '[n] = [h]00 + [t]0 + [o].', v)]
      : [pair('Đếm số tấm 💯 trước: đó là chữ số hàng trăm.', 'Count the 💯 squares first: that is the hundreds digit.', v),
        pair('Số đầu tiên là [n]: [h] trăm, [t] chục, [o] đơn vị.', 'The first number is [n]: [h] hundreds, [t] tens, [o] ones.', v)],
  };
}

// ───────── Place value: hundreds, tens, ones ─────────
const placeBlocks = (h, t, o) => `<div class="pv-blocks">
  <div class="pv-col">${Array.from({ length: h }, () => '<i class="pv-h">💯</i>').join('')}</div>
  <div class="pv-col tens">${Array.from({ length: t }, () => '<i class="pv-t"></i>').join('')}</div>
  <div class="pv-col ones">${Array.from({ length: o }, () => '<i class="pv-o"></i>').join('')}</div></div>`;
function place(def, lv, H) {
  let mistakes = 0, round = 0, filled = [];
  const { game, say, nope } = frame(def, lv, H, `<div class="pv-q"></div><div class="tray"></div><p class="center muted round-n"></p>`);
  const heads = [H.t('pvH'), H.t('pvT'), H.t('pvO')];
  const draw = () => {
    const r = lv.rounds[round];
    filled = [null, null, null];
    $('.pv-q', game).innerHTML = lv.mode === 'expand'
      ? `<p class="pv-eq"><b>${r.n}</b> = ${[0, 1, 2].map(i => `<span class="mslot" data-drop="s${i}">?</span>`).join(' + ')}</p>`
      : `${placeBlocks(r.h, r.t, r.o)}
         <div class="pv-slots">${[0, 1, 2].map(i => `<div class="pv-slot"><small>${heads[i]}</small><span class="mslot" data-drop="s${i}">?</span></div>`).join('')}</div>`;
    $('.tray', game).innerHTML = r.tray.map((n, i) => `<span class="chip-num" data-drag="${i}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    const k = tgt.dataset.drop; if (!k?.startsWith('s')) return;
    const r = lv.rounds[round], i = +k.slice(1), n = r.tray[+el.dataset.drag];
    if (filled[i] != null) return;
    if (n !== r.answers[i]) {
      mistakes++; nope(tgt); H.logResult('m', `${r.n} = ${r.answers.join(' + ')}`, false);
      say(H.t('pvNo', { w: heads[i].toLowerCase() }));
      return;
    }
    filled[i] = n; tgt.textContent = n; tgt.classList.add('right'); el.remove(); H.sfx.collect(); say('', 'good', false);
    if (filled.some(x => x == null)) return;
    H.logResult('m', `${r.n} = ${r.answers.join(' + ')}`, true);
    say(`${r.n} = ${r.h} ${H.t('pvH').toLowerCase()} ${r.t} ${H.t('pvT').toLowerCase()} ${r.o} ${H.t('pvO').toLowerCase()} ✓`, 'good', false);
    round++;
    if (round === lv.rounds.length) { H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${r.n} = ${r.h * 100} + ${r.t * 10} + ${r.o}</p><p>${H.t('pvDone')}</p>`, H.t('pvDone')); return; }
    setTimeout(() => { if (game.isConnected) draw(); }, 1200);
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const r of lv.rounds) {
    if (r.h * 100 + r.t * 10 + r.o !== r.n || r.n < 100 || r.n > 999) return bad(id, `số sai ${r.n}`);
    const want = lv.mode === 'expand' ? [r.h * 100, r.t * 10, r.o] : [r.h, r.t, r.o];
    if (want.some((w, i) => r.answers[i] !== w)) return bad(id, `đáp án sai ${r.n}`);
    const tray = [...r.tray];
    for (const a of r.answers) { const i = tray.indexOf(a); if (i < 0) return bad(id, `thiếu thẻ ${a}`); tray.splice(i, 1); }
    if (lv.mode === 'expand' && new Set(r.tray).size !== r.tray.length) return bad(id, 'thẻ trùng');
  }
  return `trăm-chục-đơn vị (${lv.mode}): ${lv.rounds.map(r => `${r.n} = ${r.answers.join(' + ')} [${r.tray}]`).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  pvH: ['Trăm', 'Hundreds'], pvT: ['Chục', 'Tens'], pvO: ['Đơn vị', 'Ones'],
  pvNo: ['Chưa đúng ở hàng {w}. Đếm lại nhé!', 'Not right for the {w}. Count again!'],
  pvDone: ['Giỏi quá! Bé đã tách số thành trăm, chục, đơn vị.', 'Great! You split the numbers into hundreds, tens and ones.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* place value */
.pv-blocks { display: flex; gap: 1rem; justify-content: center; align-items: flex-end; flex-wrap: wrap; padding: .5rem; min-height: 5rem; }
.pv-col { display: flex; flex-wrap: wrap; gap: .2rem; max-width: 9rem; align-items: flex-end; justify-content: center; }
.pv-col.tens { max-width: 8rem; }
.pv-col.ones { max-width: 4.5rem; }
.pv-h { font-style: normal; font-size: 1.9rem; line-height: 1; }
.pv-t { display: block; width: .6rem; height: 3.2rem; border-radius: 3px; background: repeating-linear-gradient(#f59e0b 0 .28rem, #b45309 .28rem .32rem); }
.pv-o { display: block; width: .6rem; height: .6rem; border-radius: 2px; background: #10b981; }
.pv-slots { display: flex; gap: .8rem; justify-content: center; margin: .6rem 0; }
.pv-slot { display: grid; gap: .25rem; justify-items: center; font-weight: 800; }
.pv-slot small { font-size: .8rem; color: var(--muted); }
.pv-eq { font-size: 1.6rem; font-weight: 900; display: flex; gap: .4rem; align-items: center; justify-content: center; flex-wrap: wrap; }
`;

export default { kind: 'place', icon: '💯', gen: genPlace, screen: place, check, text, css };
