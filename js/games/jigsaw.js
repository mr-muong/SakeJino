// Mini-game 'jigsaw': picture pieces carry a sum; drop each piece on the square showing its answer.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, pair } from './kit.js';
import { signed, makeSum, evalSum, inRange } from './shared.js';
import { wordPool } from '../words.js';

// Pictures for the jigsaw
const PICTURES = ['🦁', '🐘', '🦒', '🚀', '🏰', '🐢', '🦄', '🐳', '🚂', '🐼', '🦋', '🌻', '🎠', '🦖', '🐙', '🏝️'];

// ───────── jigsaw ─────────
function genJigsaw(def, r, opts) {
  const g = def.gen;
  const size = g.size || 2, n = size * size;
  if (g.mode === 'words') { // English word pieces onto pictures
    const uniq = list => [...new Map([...new Map(list.map(w => [w.emoji, w])).values()].map(w => [w.en, w])).values()];
    const mine = r.shuffle(uniq(wordPool(opts.unit || 0)));          // the unit being studied first
    const rest = r.shuffle(uniq(wordPool(0)).filter(w => !mine.some(m => m.en === w.en || m.emoji === w.emoji)));
    const words = [...mine, ...rest].slice(0, n);
    if (words.length < n) return null;
    return {
      kind: 'jigsaw', size, words: true, picture: r.pick(PICTURES),
      pieces: words.map((w, i) => ({ id: i, label: w.en, answer: w.emoji, expr: w.en, vi: w.vi })),
      order: r.shuffle(words.map((_, i) => i)),
      say: pair('Ghép hình tiếng Anh! Mỗi mảnh có một từ tiếng Anh. Kéo mảnh vào ô có hình đúng với từ đó.',
        'English jigsaw! Each piece has an English word. Drag it onto the square with the matching picture.'),
      hints: [pair('Đọc to từng từ. Từ nào chỉ con vật, từ nào chỉ đồ vật?', 'Read each word aloud. Which ones are animals, which are things?'),
        pair('Làm từ dễ nhất trước, các mảnh còn lại sẽ ít đi.', 'Start with the easiest word; fewer pieces will be left.')],
    };
  }
  const ops = g.op === 'mix' ? ['+', '-'] : [g.op || '+'];
  const pieces = [];
  const used = new Set();
  while (pieces.length < n) {
    const s = makeSum(r, r.pick(ops), { carry: g.carry !== false, max: g.max || 0, over10: !!g.over10 });
    if (used.has(s.c)) continue;
    used.add(s.c);
    pieces.push({ id: pieces.length, label: signed(s.a, s.op, s.b), answer: s.c, expr: `${signed(s.a, s.op, s.b)} = ${s.c}` });
  }
  const picture = r.pick(PICTURES);
  return {
    kind: 'jigsaw', size, pieces, picture, slots: pieces.map(p => p.answer),
    order: r.shuffle(pieces.map(p => p.id)),
    say: pair('Ghép hình! Mỗi mảnh ghép có một phép tính. Kéo mảnh vào ô có đúng kết quả để hiện ra bức tranh.',
      'Jigsaw! Each piece has a sum. Drag it onto the square with the right answer to build the picture.'),
    hints: [pair('Tính từng phép tính ra nháp trước, rồi tìm ô có số đó.', 'Work out each sum first, then find the square with that number.'),
      pair('Cộng hàng đơn vị trước, nhớ sang hàng chục nếu quá 10.', 'Add the ones first; carry to the tens if it goes over 10.')],
  };
}

// ───────── Jigsaw with sums ─────────
function jigsaw(def, lv, H) {
  const s = lv.size;
  const placed = {};
  let mistakes = 0;
  const pic = (i, label = '') => {
    const r = Math.floor(i / s), c = i % s;
    return `<span class="jpic" style="--s:${s};--r:${r};--c:${c}"><svg viewBox="0 0 100 100"><text x="50" y="58" font-size="86" text-anchor="middle" dominant-baseline="middle">${lv.picture}</text></svg></span>${label}`;
  };
  const { game, say, nope } = frame(def, lv, H, `
    <div class="jboard" style="--s:${s}">${lv.pieces.map((p, i) => `<div class="jslot" data-drop="${i}"><b>${p.answer}</b></div>`).join('')}</div>
    <div class="tray j-tray">${lv.order.map(i => `<div class="jpiece" data-drag="${i}">${pic(i, `<span class="jlabel">${lv.pieces[i].label}</span>`)}</div>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const pi = +el.dataset.drag, si = +tgt.dataset.drop;
    if (Number.isNaN(si) || placed[si] != null) return;
    const p = lv.pieces[pi];
    if (p.answer !== lv.pieces[si].answer) {
      mistakes++; H.logResult(lv.words ? 'w' : 'm', p.expr, false); nope(el);
      say(H.t(lv.words ? 'jigWordWrong' : 'jigWrong', { e: p.label, n: lv.pieces[si].answer }));
      return;
    }
    placed[si] = pi; H.logResult(lv.words ? 'w' : 'm', p.expr, true);
    if (lv.words) H.speakEn(p.label);
    tgt.innerHTML = pic(si); tgt.classList.add('done'); el.remove(); H.sfx.collect();
    say(lv.words ? `${p.answer} ${p.label.toUpperCase()} = ${p.vi} ✓` : `${p.expr} ✓`, 'good', false);
    if (Object.keys(placed).length === lv.pieces.length) {
      $('.jboard', game).classList.add('complete');
      H.win(def, starsFrom(mistakes), mistakes, `<p class="big-emoji">${lv.picture}</p><p>${H.t('jigDone')}</p>`, H.t('jigDone'));
    }
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  const ans = lv.pieces.map(p => p.answer);
  if (new Set(ans).size !== ans.length) return bad(id, 'hai mảnh cùng đáp số');
  if (lv.words) { if (new Set(lv.pieces.map(p => p.label)).size !== lv.pieces.length) return bad(id, 'hai mảnh cùng từ'); }
  else for (const p of lv.pieces) if (evalSum(p.label) !== p.answer || !inRange(p.answer)) return bad(id, `sai phép ${p.label}`);
  if (lv.pieces.length !== lv.size * lv.size) return bad(id, 'thiếu mảnh');
  return `ghép hình ${lv.size}×${lv.size} ${lv.picture}: ${lv.pieces.map(p => p.expr).join(', ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  jigWrong: ['{e} không bằng {n}. Tính lại nhé!', '{e} is not {n}. Work it out again!'],
  jigDone: ['Ghép xong bức tranh!', 'The picture is done!'],
  jigWordWrong: ['"{e}" không phải {n}. Đọc lại nhé!', '"{e}" is not {n}. Read it again!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* jigsaw */
.jboard { display: grid; grid-template-columns: repeat(var(--s), 1fr); width: min(100%, calc(var(--s) * 6.5rem)); aspect-ratio: 1; border: var(--bw) solid var(--line); border-radius: var(--radius); overflow: hidden; }
.jslot { position: relative; border: 1px dashed var(--line); display: grid; place-items: center; overflow: hidden; background: var(--card); }
.jslot b { font-size: clamp(1.2rem, 6vw, 2rem); font-weight: 900; color: var(--muted); }
.jslot.done { border-style: solid; border-color: transparent; }
.jboard.complete .jslot { border: 0; }
.jpic { position: absolute; width: calc(var(--s) * 100%); height: calc(var(--s) * 100%); left: calc(var(--c) * -100%); top: calc(var(--r) * -100%); }
.jpic svg { width: 100%; height: 100%; display: block; }
.jpiece { position: relative; width: 6rem; height: 6rem; border: var(--bw) solid var(--line); border-radius: .6rem; overflow: hidden; background: var(--card); box-shadow: 0 3px 0 var(--line); }
.jpiece .jpic { opacity: .45; }
.jlabel { position: absolute; inset: auto 0 0 0; background: color-mix(in srgb, var(--card) 88%, transparent); text-align: center; font-weight: 900; font-size: 1rem; padding: .15rem 0; }
@media (max-width: 520px) {
  .jpiece { width: 4.8rem; height: 4.8rem; }
}
.jslot b { white-space: nowrap; }
`;

export default { kind: 'jigsaw', icon: '🧩', gen: genJigsaw, screen: jigsaw, check, text, css };
