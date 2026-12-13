// Mini-game 'pattern'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { dragDrop, frame, starsFrom, pair } from './kit.js';
import { inRange } from './shared.js';

// ───────── pattern: find the repeating part (the ⭐ of a sequence) ─────────
const SHAPES = ['🔴', '🔵', '🟡', '🟢', '🔺', '⭐', '🌸', '🍀', '🟣', '🔶'];
function genPattern(def, r) {
  const g = def.gen;
  const star = def.zone >= 5; // before the workshop the kid knows the Repeat block, not ⭐
  if (g.mode === 'numbers') { // skip counting
    const step = r.pick(g.steps || [2, 5, 10]);
    const len = 7;
    const top = 100 - Math.abs(step) * (len - 1);
    let a = g.table ? step * r.int(1, 4) : g.round ? step * r.int(0, Math.floor(top / step)) : r.int(g.min ?? 0, top); // round: 0, 10, 20… or 0, 5, 10…
    if (step < 0) a = 100 - a; // going down: start high
    const seq = Array.from({ length: len }, (_, i) => a + step * i);
    const gaps = r.shuffle([2, 3, 4, 5, 6]).slice(0, g.gaps || 2).sort((x, y) => x - y);
    const tray = r.shuffle([...new Set([...gaps.map(i => seq[i]), seq[gaps[0]] + 1, seq[gaps[0]] - 1, seq[gaps[gaps.length - 1]] + step])].filter(x => x >= 0 && (!seq.includes(x) || gaps.some(i => seq[i] === x))));
    const v = { k: step > 0 ? `+${step}` : `−${-step}`, a: seq[0], b: seq[1] };
    if (g.box) { // Variable Valley: the box 🎒 gets the same + or − every time
      return {
        kind: 'pattern', numbers: true, star: false, seq: seq.map(String), gaps, tray: tray.map(String), step, expr: `${v.k}: ${seq.join(', ')}`,
        say: pair('Mỗi lần hộp 🎒 lại được cộng thêm (hoặc bớt đi) cùng một số. Dãy số đi lên hay đi xuống? Kéo số đúng vào ô trống.',
          'Each time the box 🎒 gets the same number added (or taken away). Is the line going up or down? Drag the right numbers into the gaps.', v),
        hints: [pair('Từ [a] tới [b] là cộng hay trừ, bao nhiêu?', 'From [a] to [b]: add or take away, and how much?', v), pair('Mỗi bước là [k].', 'Each step is [k].', v)],
      };
    }
    return {
      kind: 'pattern', numbers: true, star, seq: seq.map(String), gaps, tray: tray.map(String), step, expr: `${v.k}: ${seq.join(', ')}`,
      say: star ? pair('Dãy số này cứ cộng thêm một số giống nhau (như một khối ⭐ chạy lặp lại). Kéo số đúng vào ô trống.',
        'This number line keeps adding the same number (like a ⭐ block run again and again). Drag the right numbers into the gaps.', v)
        : pair('Dãy số này cứ nhảy thêm một số giống nhau, như khối Lặp. Kéo số đúng vào ô trống.',
          'This number line keeps jumping by the same number, like a Repeat block. Drag the right numbers into the gaps.', v),
      hints: [pair('Từ [a] tới [b] là cộng mấy?', 'From [a] to [b], what is added?', v), pair('Mỗi bước là [k].', 'Each step is [k].', v)],
    };
  }
  const u = r.int(...(g.unit || [2, 3]));
  const unit = r.shuffle(SHAPES).slice(0, u);
  if (u === 2 && r() < 0.5) unit.push(unit[0]); // A B A patterns too
  const reps = Math.max(3, Math.ceil(9 / unit.length));
  const seq = Array.from({ length: unit.length * reps }, (_, i) => unit[i % unit.length]);
  const gapN = g.gaps || 3;
  const gaps = Array.from({ length: gapN }, (_, i) => seq.length - gapN + i);
  if (g.middle) gaps[0] = r.int(unit.length, seq.length - gapN - 1);
  const tray = r.shuffle([...new Set([...unit, r.pick(SHAPES.filter(x => !unit.includes(x)))])]);
  const v = { u: unit.join(''), n: reps };
  return {
    kind: 'pattern', star, seq, gaps: [...new Set(gaps)].sort((a, b) => a - b), tray, unit, expr: null,
    say: pair('Chuỗi hạt có một đoạn lặp đi lặp lại. Tìm đoạn đó rồi kéo hạt đúng vào ô trống.', 'The bead string repeats one part again and again. Find it and drag the right beads into the gaps.'),
    hints: [pair('Đọc to từ đầu: chỗ nào bắt đầu lặp lại?', 'Read it from the start: where does it start again?', v),
      star ? pair('Đoạn lặp lại là [u] (như khối ⭐ = [u]).', 'The repeating part is [u] (like ⭐ = [u]).', v)
        : pair('Đoạn lặp lại là [u].', 'The repeating part is [u].', v)],
  };
}

// ───────── Pattern: beads or skip counting ─────────
function pattern(def, lv, H) {
  let mistakes = 0;
  const filled = new Set();
  const { game, say, nope } = frame(def, lv, H, `
    <div class="beads ${lv.numbers ? 'nums' : ''}">${lv.seq.map((x, i) => (lv.gaps.includes(i) ? `<span class="bead gap" data-drop="${i}">?</span>` : `<span class="bead">${x}</span>`)).join('')}</div>
    <div class="tray">${lv.tray.map((x, i) => `<span class="bead pal ${lv.numbers ? 'pnum' : ''}" data-drag="${i}">${x}</span>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const gi = +tgt.dataset.drop, val = lv.tray[+el.dataset.drag];
    if (Number.isNaN(gi) || filled.has(gi)) return;
    if (val !== lv.seq[gi]) {
      mistakes++; nope(tgt); if (lv.expr) H.logResult('m', lv.expr, false);
      say(H.t(lv.numbers ? 'patNumNo' : 'patNo', { k: lv.step }));
      return;
    }
    filled.add(gi); tgt.textContent = val; tgt.classList.add('right'); tgt.removeAttribute('data-drop'); H.sfx.collect(); say('', 'good', false);
    if (filled.size === lv.gaps.length) {
      if (lv.expr) H.logResult('m', lv.expr, mistakes === 0);
      const html = lv.numbers ? `<p class="equation">${lv.seq.join(', ')}</p><p>${H.t('patNumDone', { k: lv.step })}</p>`
        : lv.star ? `<p class="big-emoji">⭐ = ${lv.unit.join('')}</p><p>${H.t('patDone')}</p>`
          : `<p class="big-emoji">🔁 ${lv.unit.join('')}</p><p>${H.t('patDoneLoop')}</p>`;
      H.win(def, starsFrom(mistakes), mistakes, html, H.t(lv.numbers ? 'patNumDone' : lv.star ? 'patDone' : 'patDoneLoop', { k: lv.step }));
    }
  });
  return stop;
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (!lv.gaps.length || lv.gaps.some(g => !lv.tray.includes(lv.seq[g]))) return bad(id, 'thiếu hạt / số để điền');
  if (lv.numbers) {
    const v = lv.seq.map(Number);
    if (v.some((x, i) => i && x - v[i - 1] !== lv.step) || v.some(x => !inRange(x))) return bad(id, 'dãy số sai');
    if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'thẻ trùng');
  } else {
    const u = lv.unit.length;
    if (lv.seq.some((x, i) => x !== lv.unit[i % u])) return bad(id, 'chuỗi không lặp đúng');
    if (lv.gaps[0] < u) return bad(id, 'ô trống nằm trong đoạn lặp đầu tiên');
  }
  return `chuỗi: ${lv.seq.map((x, i) => (lv.gaps.includes(i) ? '_' : x)).join(' ')}  thẻ ${lv.tray.join(' ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  patNo: ['Chưa đúng. Đọc lại chuỗi từ đầu xem đoạn nào lặp lại.', 'Not that one. Read from the start: which part repeats?'],
  patNumNo: ['Chưa đúng. Mỗi bước cộng thêm bao nhiêu?', 'Not that one. How much is added each step?'],
  patDone: ['Đúng rồi! Đoạn lặp lại giống như một khối ⭐ được dùng nhiều lần.', 'Yes! The repeating part is like a ⭐ block used again and again.'],
  patDoneLoop: ['Đúng rồi! Chuỗi hạt làm đi làm lại một đoạn, giống như khối Lặp.', 'Yes! The beads do one part again and again, just like a Repeat block.'],
  patNumDone: ['Đúng rồi! Mỗi bước là +{k}.', 'Yes! Each step is +{k}.'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.bead { width: 3rem; height: 3rem; display: grid; place-items: center; font-size: 1.9rem; border-radius: 50%; background: var(--card); border: 2px solid var(--line); }
.beads.nums .bead, .bead.pnum { width: auto; min-width: 3.2rem; padding: 0 .4rem; border-radius: .7rem; font-size: 1.4rem; font-weight: 900; }
.beads.nums .bead { flex: 1 1 0; max-width: 3.8rem; min-width: 0; height: clamp(2.5rem, 11vw, 3rem); border-radius: .6rem; padding: 0 .15rem; font-size: clamp(1rem, 4.6vw, 1.4rem); }
.bead.gap { border: 3px dashed var(--primary); color: var(--muted); font-size: 1.4rem; }
.bead.gap.right { border: 3px solid #22c55e; color: inherit; }
.bead.pal { box-shadow: 0 3px 0 var(--line); width: 3.4rem; height: 3.4rem; }
@media (max-width: 520px) {
  .bead { width: 2.5rem; height: 2.5rem; font-size: 1.5rem; }
}
`;

export default { kind: 'pattern', icon: '📿', gen: genPattern, screen: pattern, check, text, css };
