// Mini-game screens: drag and drop with a finger (or tap a card, then tap where it goes).
// Data comes from mini.js; app.js passes its shared helpers in `H`.
import { NOTES, beltOk, runBelt, minSwaps, LAB_RANGE, applyRule, ruleName } from './mini.js';
import { shortestPath } from './engine.js';
import { SCREENS2 } from './games2.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));

// ── Drag and drop: [data-drag] elements onto [data-drop] elements. A tap selects, a second tap on a target drops. ──
export function dragDrop(root, onDrop) {
  let d = null, sel = null;
  const clearSel = () => { sel?.classList.remove('sel'); sel = null; $$('.drop-hot', root).forEach(e => e.classList.remove('drop-hot')); };
  const targetAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drop]');
  const down = e => {
    if (e.button > 0) return;
    const el = e.target.closest('[data-drag]');
    if (!el || !root.contains(el) || el.classList.contains('locked')) return;
    d = { el, x0: e.clientX, y0: e.clientY, active: false };
  };
  const move = e => {
    if (!d) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      d.active = true; clearSel();
      const r = d.el.getBoundingClientRect();
      const g = d.el.cloneNode(true);
      g.classList.add('drag-ghost', 'mini-ghost'); g.style.width = `${r.width}px`; g.style.height = `${r.height}px`;
      document.body.append(g); d.ghost = g; d.el.classList.add('dragging');
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
    $$('.drop-hot', root).forEach(x => x.classList.remove('drop-hot'));
    targetAt(e.clientX, e.clientY)?.classList.add('drop-hot');
  };
  const up = e => {
    if (!d) return;
    const cur = d; d = null;
    if (e.type === 'pointercancel') { cur.ghost?.remove(); cur.el.classList.remove('dragging'); return; }
    if (!cur.active) { // a tap
      const tgt = e.target.closest('[data-drop]');
      if (sel && tgt && root.contains(tgt) && sel !== cur.el) { const s = sel; clearSel(); onDrop(s, tgt); return; }
      if (sel === cur.el) { clearSel(); return; }
      clearSel(); sel = cur.el; sel.classList.add('sel');
      return;
    }
    cur.ghost.remove(); cur.el.classList.remove('dragging');
    $$('.drop-hot', root).forEach(x => x.classList.remove('drop-hot'));
    const tgt = targetAt(e.clientX, e.clientY);
    if (tgt && root.contains(tgt)) onDrop(cur.el, tgt);
  };
  // a tap on a drop target while something is selected (when the target is not itself draggable)
  const click = e => {
    if (!sel) return;
    const tgt = e.target.closest('[data-drop]');
    if (tgt && !e.target.closest('[data-drag]') && root.contains(tgt)) { const s = sel; clearSel(); onDrop(s, tgt); }
  };
  const noNative = e => e.preventDefault(); // no browser drag of pictures / text
  root.addEventListener('pointerdown', down);
  root.addEventListener('dragstart', noNative);
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  root.addEventListener('click', click);
  return () => {
    root.removeEventListener('pointerdown', down); root.removeEventListener('dragstart', noNative);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    root.removeEventListener('click', click); $$('.mini-ghost').forEach(g => g.remove());
  };
}

// Common page frame. Returns the elements the game fills.
export function frame(def, lv, H, body, { hintCount = 2 } = {}) {
  const zone = H.zoneById(def.zone);
  const num = H.levelsOfZone(def.zone).indexOf(def) + 1;
  H.app.innerHTML = `${H.topbar({ back: `#/vung/${def.zone}`, title: `${def.zone}-${num}<span class="t-name"> · ${H.tr(def.title)}</span>`,
    extra: `<button class="btn icon" data-act="new" aria-label="${H.t('newPuzzle')}" title="${H.t('newPuzzle')}">🔄</button><button class="btn icon" data-act="hint" aria-label="${H.t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${H.t('listen')}">🔊</button>` })}
  <main class="game-page theme-${zone.theme}">
    <p class="say card">${H.tr(lv.say)}</p>
    <section class="game card game-${lv.kind}">${body}</section>
    <p class="feedback" aria-live="polite"></p>
    <p class="muted small center">${H.t('dragHelp')}</p>
  </main>`;
  const fb = $('.feedback');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open');
  $('[data-act="new"]').onclick = () => H.newPuzzle(def.id);
  $('[data-act="say"]').onclick = () => { if (!H.speak(H.tr(lv.say), { force: true })) H.toast(H.t('noVoice')); };
  let hintN = 0;
  $('[data-act="hint"]').onclick = () => {
    hintN = Math.min(hintN + 1, hintCount); H.bump(def.id, 'hints');
    const w = H.modal(`<h2>💡 ${H.t('hintTitle', { n: hintN })}</h2><p class="hint-text">${H.tr(lv.hints[hintN - 1])}</p>
      <div class="row">${hintN < hintCount ? `<button class="btn" data-m="more">${H.t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${H.t('close')}</button></div>`);
    H.speak(H.tr(lv.hints[hintN - 1]));
    $('[data-m="close"]', w).onclick = H.closeModal;
    const more = $('[data-m="more"]', w); if (more) more.onclick = () => { H.closeModal(); $('[data-act="hint"]').click(); };
  };
  setTimeout(() => H.speak(H.tr(lv.say)), 400);
  const game = $('.game');
  const say = (text, cls = 'bad', voice = true) => { fb.className = `feedback ${cls}`; fb.innerHTML = text; if (voice) H.speak(fb.textContent); };
  const nope = el => { H.sfx.oops(); el?.classList.remove('nope'); void el?.offsetWidth; el?.classList.add('nope'); };
  return { game, fb, say, nope };
}
export const starsFrom = mistakes => Math.max(1, 3 - mistakes);

export function renderGame(def, lv, H) {
  const R = { lab, box, piggy, secret, signs, cashier, bars, numword, jugs, weigh, place, clock, order, guess, jigsaw, fixsum, sort, rules, pay, listen, pattern, machine, group, compound, pyramid, sudoku, balance, crossword, cipher, builder, ...SCREENS2 }[lv.kind];
  const stop = R(def, lv, H);
  return stop;
}

// ───────── Order cards ─────────
function order(def, lv, H) {
  const n = lv.cards.length;
  const fix = !!lv.start;
  const slots = fix ? [...lv.start] : Array(n).fill(null);
  let tray = fix ? [] : H.shuffle(lv.cards.map(c => c.id));
  let wrongChecks = 0, swaps = 0;
  const card = id => {
    const c = lv.cards[id];
    return `<div class="ocard ${lv.numbers ? 'numcard' : ''} ${lv.words ? 'wordcard' : ''}" data-drag="${id}" data-drop="c${id}"><b>${c.big}</b>${c.vi ? `<small>${H.tr([c.vi, c.en])}</small>` : ''}</div>`;
  };
  const { game, say, nope } = frame(def, lv, H, `
    ${lv.title2 ? `<h2 class="center">${H.tr(lv.title2)}</h2>` : ''}
    <div class="oslots"></div>
    ${fix ? '' : `<div class="tray" data-drop="tray"></div>`}
    <div class="row center"><button class="btn primary big" data-act="check">✓ ${H.t('check')}</button></div>`);
  const draw = () => {
    $('.oslots', game).innerHTML = slots.map((id, i) => `<div class="oslot" data-drop="s${i}"><span class="onum">${i + 1}</span>${id == null ? '' : card(id)}</div>`).join(`<span class="oarrow">→</span>`);
    const t = $('.tray', game); if (t) t.innerHTML = tray.map(card).join('') || `<span class="muted">${H.t('trayEmpty')}</span>`;
  };
  draw();
  const where = id => { const i = slots.indexOf(id); return i >= 0 ? ['s', i] : ['t', tray.indexOf(id)]; };
  const stop = dragDrop(game, (el, tgt) => {
    const id = +el.dataset.drag;
    let key = tgt.dataset.drop;
    if (key.startsWith('c')) { const other = +key.slice(1); const [k2, i2] = where(other); key = k2 === 's' ? `s${i2}` : 'tray'; }
    const [from, fi] = where(id);
    $$('.wrong', game).forEach(e => e.classList.remove('wrong'));
    if (key === 'tray') { if (from === 's') { slots[fi] = null; tray.push(id); } }
    else {
      const si = +key.slice(1);
      const there = slots[si];
      if (there === id) return;
      if (from === 's') { slots[fi] = there; slots[si] = id; swaps++; }
      else { tray.splice(fi, 1); if (there != null) tray.push(there); slots[si] = id; }
    }
    H.sfx.drop(); draw();
  });
  $('[data-act="check"]', game).onclick = () => {
    if (slots.some(s => s == null)) { say(H.t('fillAll'), 'warn'); H.sfx.oops(); return; }
    const built = slots.map(id => lv.cards[id].big).join(' ');
    const bad = lv.words && [lv.sentence, ...(lv.alts || [])].includes(built) ? slots.map(() => false) : slots.map((id, i) => lv.cards[id].big !== lv.cards[i].big);
    if (bad.some(Boolean)) {
      wrongChecks++;
      $$('.oslot', game).forEach((s, i) => bad[i] && s.classList.add('wrong'));
      nope(null);
      say(H.t('orderWrong', { n: bad.filter(Boolean).length }));
      if (lv.numbers) H.logResult('m', lv.expr, false);
      if (lv.words) H.logResult(lv.vi ? 'v' : 'w', lv.sentence, false);
      return;
    }
    if (lv.numbers) H.logResult('m', lv.expr, true);
    let stars = starsFrom(wrongChecks);
    if (fix && swaps > minSwaps(lv.start) + 1) stars = Math.min(stars, 2);
    if (lv.words) { // read the finished sentence aloud in English
      H.logResult(lv.vi ? 'v' : 'w', lv.sentence, true);
      setTimeout(() => (lv.vi ? H.speakVi(built, { force: true }) : H.speakEn(lv.sentence, { force: true })), 1500);
      H.win(def, stars, wrongChecks, `<p class="equation">${built}.</p><p>${H.tr(lv.title2)}</p>`, H.t('orderRight'));
      return;
    }
    H.win(def, stars, wrongChecks, `<p>${H.t('orderRight')}</p>`, H.t('orderRight'));
  };
  return stop;
}

// ───────── Guess the word ─────────
function guess(def, lv, H) {
  const w = lv.word, info = lv.wordInfo;
  let mistakes = 0;
  const fix = lv.mode === 'fix';
  const filled = fix ? [...lv.shown] : [...w].map((c, i) => (lv.holes.includes(i) ? null : c));
  let tray = lv.tiles.map((c, i) => ({ c, i }));
  const placed = {}; // slot index -> tile index
  const { game, say, nope } = frame(def, lv, H, `
    <div class="g-pic"><span class="w-emoji">${info.emoji}</span><button class="btn icon" data-act="sayword" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="g-slots"></div>
    <div class="tray g-tray" data-drop="tray"></div>`);
  const draw = () => {
    $('.g-slots', game).innerHTML = filled.map((c, i) => {
      const fixed = fix || !lv.holes.includes(i);
      const tile = placed[i];
      return `<div class="gslot ${fixed ? 'fixed' : ''}" data-drop="s${i}">${tile != null ? `<span class="tile" data-drag="${tile}">${lv.tiles[tile].toUpperCase()}</span>` : c ? c.toUpperCase() : ''}</div>`;
    }).join('');
    $('.g-tray', game).innerHTML = tray.map(t => `<span class="tile" data-drag="${t.i}">${t.c.toUpperCase()}</span>`).join('');
  };
  draw();
  $('[data-act="sayword"]', game).onclick = () => { if (!H.speakEn(w, { force: true })) H.toast(H.t('noVoice')); };
  const done = () => {
    H.logResult('w', w, mistakes === 0);
    setTimeout(() => H.speakEn(w, { force: true }), 900);
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${info.emoji} ${w.toUpperCase()}</p><p class="muted">${w} = ${info.vi}</p>`, `${w}`);
  };
  const stop = dragDrop(game, (el, tgt) => {
    const ti = +el.dataset.drag;
    const key = tgt.dataset.drop;
    const fromSlot = Object.keys(placed).find(k => placed[k] === ti);
    if (key === 'tray') {
      if (fromSlot != null) { delete placed[fromSlot]; tray.push({ c: lv.tiles[ti], i: ti }); H.sfx.drop(); draw(); }
      return;
    }
    const si = +key.slice(1);
    if (fix) {
      if (si !== lv.bad) { mistakes++; nope(tgt); say(H.t('letterFine')); return; }
      if (lv.tiles[ti] !== w[si]) { mistakes++; nope(tgt); say(H.t('letterNo')); return; }
      filled[si] = w[si]; tray = tray.filter(t => t.i !== ti); H.sfx.collect(); draw();
      $$('.gslot', game)[si].classList.add('right');
      return done();
    }
    if (!lv.holes.includes(si)) return;
    if (placed[si] != null) tray.push({ c: lv.tiles[placed[si]], i: placed[si] });
    if (fromSlot != null) delete placed[fromSlot]; else tray = tray.filter(t => t.i !== ti);
    placed[si] = ti; H.sfx.drop(); draw();
    if (lv.holes.every(h => placed[h] != null)) {
      const bad = lv.holes.filter(h => lv.tiles[placed[h]] !== w[h]);
      if (!bad.length) { lv.holes.forEach(h => $$('.gslot', game)[h].classList.add('right')); return done(); }
      mistakes++;
      bad.forEach(h => { tray.push({ c: lv.tiles[placed[h]], i: placed[h] }); delete placed[h]; });
      draw(); bad.forEach(h => $$('.gslot', game)[h].classList.add('wrong'));
      H.sfx.oops(); say(H.t('lettersWrong', { n: bad.length }));
    }
  });
  setTimeout(() => H.speakEn(w), 2600);
  return stop;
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

// ───────── Fix the wrong sum ─────────
function fixsum(def, lv, H) {
  let mistakes = 0;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="sum-list">${lv.rows.map((r, i) => `<div class="sum-row" data-drop="${i}"><span>${r.text} =</span><b class="sum-ans">${r.c}</b></div>`).join('')}</div>
    <p class="center muted">${H.t('dragAnswer')}</p>
    <div class="tray">${lv.choices.map(c => `<span class="chip-num" data-drag="${c}">${c}</span>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const v = +el.dataset.drag, ri = +tgt.dataset.drop;
    if (ri !== lv.bug) { mistakes++; nope(tgt); say(H.t('sumFine', { e: `${lv.rows[ri].text} = ${lv.rows[ri].c}` })); return; }
    if (v !== lv.right) { mistakes++; nope(tgt); say(H.t('sumStillWrong', { e: lv.rows[ri].text, v })); return; }
    H.logResult('m', lv.expr, mistakes === 0);
    $('.sum-ans', tgt).textContent = v; tgt.classList.add('right'); H.sfx.collect();
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.expr}</p><p>${H.t('sumFixed')}</p>`, H.t('sumFixed'));
  });
  return stop;
}

// ───────── Sort into baskets ─────────
function sort(def, lv, H) {
  let mistakes = 0, left = lv.items.length;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="rule-line">🚦 ${H.tr(lv.rule)} → ✅ · ${H.t('otherwise')} → ❌</p>
    <div class="tray s-tray">${lv.items.map(it => `<div class="scard" data-drag="${it.id}"><b>${it.big}</b>${it.small ? `<small>${it.small}</small>` : ''}</div>`).join('')}</div>
    <div class="baskets">
      <div class="basket yes" data-drop="yes"><span class="b-head">✅</span><div class="b-in"></div></div>
      <div class="basket no" data-drop="no"><span class="b-head">❌</span><div class="b-in"></div></div>
    </div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const it = lv.items[+el.dataset.drag];
    const yes = tgt.dataset.drop === 'yes';
    if (it.small) H.speakEn(it.small);
    if (yes !== it.yes) {
      mistakes++; nope(el);
      if (it.expr) H.logResult('m', it.expr, false);
      say(`${H.t(it.yes ? 'sortIsYes' : 'sortIsNo', { x: it.big })}${it.expr ? ` (${it.expr})` : ''}`);
      return;
    }
    if (it.expr) H.logResult('m', it.expr, true);
    el.removeAttribute('data-drag'); el.classList.add('in');
    $('.b-in', tgt).append(el); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sortDone')}</p>`, H.t('sortDone'));
  });
  return stop;
}

// ───────── Conveyor rules ─────────
const ARROW = { left: '⬅️', down: '⬇️', right: '➡️' };
function rules(def, lv, H) {
  const rows = Array.from({ length: lv.rows }, () => ({ c: null, d: null }));
  let otherwise = null, fails = 0, running = false;
  const basket = d => `<div class="belt-basket b-${d}"><span class="b-arrow">${ARROW[d]}</span><span class="b-want">${lv.want[d].join('') || '✖'}</span><div class="b-in"></div></div>`;
  const { game, say } = frame(def, lv, H, `
    <div class="belt-wrap">
      <div class="belt"><div class="belt-queue">${lv.queue.map((e, i) => `<span class="belt-item" data-i="${i}">${e}</span>`).join('')}</div></div>
      <div class="belt-baskets">${basket('left')}${basket('down')}${basket('right')}</div>
    </div>
    <div class="rule-box"></div>
    <div class="chips-row tray">${lv.kinds.map(k => `<span class="rchip thing" data-drag="c:${k.emoji}">${k.emoji}</span>`).join('')}
      ${Object.entries(ARROW).map(([d, a]) => `<span class="rchip dir" data-drag="d:${d}">${a}</span>`).join('')}</div>
    <div class="row center"><button class="btn primary big" data-act="run">▶ ${H.t('run')}</button></div>`);
  const slot = (v, key, kind) => `<span class="rslot ${kind}" data-drop="${key}">${v ? (kind === 'dir' ? ARROW[v] : v) : '?'}</span>`;
  const draw = () => {
    $('.rule-box', game).innerHTML = rows.map((r, i) => `<div class="rule-row"><b>${H.t('ifWord')}</b>${slot(r.c, `c${i}`, 'thing')}<b>${H.t('thenWord')}</b>${slot(r.d, `d${i}`, 'dir')}</div>`).join('')
      + `<div class="rule-row else"><b>${H.t('otherwise')}</b>${slot(otherwise, 'else', 'dir')}</div>`;
  };
  draw();
  const stop = dragDrop(game, (el, tgt) => {
    if (running) return;
    const [kind, val] = el.dataset.drag.split(':');
    const key = tgt.dataset.drop;
    if (key === 'else') { if (kind !== 'd') return H.sfx.oops(); otherwise = val; }
    else if (key[0] === 'c' && kind === 'c') rows[+key.slice(1)].c = val;
    else if (key[0] === 'd' && kind === 'd') rows[+key.slice(1)].d = val;
    else return H.sfx.oops();
    H.sfx.drop(); draw();
  });
  game.addEventListener('dblclick', e => { // double-tap a slot to empty it
    const s = e.target.closest('.rslot'); if (!s || running) return;
    const key = s.dataset.drop;
    if (key === 'else') otherwise = null; else rows[+key.slice(1)][key[0]] = null;
    draw();
  });
  $('[data-act="run"]', game).onclick = async () => {
    if (running) return;
    running = true; say('', 'good', false);
    $$('.b-in', game).forEach(b => (b.innerHTML = ''));
    $$('.belt-item', game).forEach(it => it.classList.remove('gone', 'stuck'));
    const used = rows.filter(r => r.c && r.d);
    const dest = runBelt(lv.queue, used, otherwise);
    let ok = true;
    for (let i = 0; i < dest.length; i++) {
      const it = $(`.belt-item[data-i="${i}"]`, game);
      await wait(H.speedMs());
      if (!dest[i]) { it.classList.add('stuck'); ok = false; H.sfx.crash(); say(H.t('beltStuck', { x: lv.queue[i] })); break; }
      it.classList.add('gone');
      const b = $(`.b-${dest[i]}`, game);
      $('.b-in', b).insertAdjacentHTML('beforeend', `<span>${lv.queue[i]}</span>`);
      if (!lv.want[dest[i]].includes(lv.queue[i])) { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 900); ok = false; H.sfx.crash(); say(H.t('beltWrong', { x: lv.queue[i] })); break; }
      H.sfx.move();
    }
    running = false;
    if (!ok) { fails++; return; }
    let stars = starsFrom(fails);
    if (used.length > lv.minRules) stars = Math.min(stars, 2);
    const extra = used.length > lv.minRules ? `<p class="muted">${H.t('beltFewer', { n: lv.minRules })}</p>` : '';
    H.win(def, stars, used.length, `<p>${H.t('beltDone')}</p>${extra}`, H.t('beltDone'));
  };
  return stop;
}

// ───────── Pay with money ─────────
function pay(def, lv, H) {
  const tray = [];
  let mistakes = 0;
  const note = (v, extra = '') => `<span class="note n${v}" ${extra}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const head = lv.mode === 'change'
    ? `<p class="pay-head">${lv.buy.emoji} ${H.t('priceTag', { p: lv.price })} · ${H.t('customerGave', { g: lv.given })}</p>`
    : `<p class="pay-head">${lv.buy.emoji} ${H.t('priceTag', { p: lv.price })}</p>`;
  const { game, say, nope } = frame(def, lv, H, `${head}
    <div class="wallet">${NOTES.map(v => note(v, `data-drag="w${v}"`)).join('')}</div>
    <div class="pay-tray" data-drop="tray"><span class="muted pay-empty">${H.t(lv.mode === 'change' ? 'changeHere' : 'payHere')}</span></div>
    <div class="row center"><button class="btn" data-act="clear">↺ ${H.t('takeBack')}</button><button class="btn primary big" data-act="pay">${H.t(lv.mode === 'change' ? 'giveChange' : 'payNow')}</button></div>`);
  const draw = () => {
    $('.pay-tray', game).innerHTML = tray.length ? tray.map((v, i) => note(v, `data-drag="t${i}"`)).join('') : `<span class="muted pay-empty">${H.t(lv.mode === 'change' ? 'changeHere' : 'payHere')}</span>`;
  };
  const stop = dragDrop(game, (el, tgt) => {
    const k = el.dataset.drag;
    if (tgt.dataset.drop === 'tray' && k[0] === 'w') { tray.push(+k.slice(1)); tray.sort((a, b) => b - a); H.sfx.drop(); draw(); }
  });
  // drag a note out of the tray (or tap it) to take it back
  game.addEventListener('click', e => {
    const n = e.target.closest('.pay-tray .note'); if (!n) return;
    tray.splice(+n.dataset.drag.slice(1), 1); H.sfx.trash(); draw();
  });
  $('[data-act="clear"]', game).onclick = () => { tray.length = 0; H.sfx.trash(); draw(); };
  $('[data-act="pay"]', game).onclick = () => {
    const sum = tray.reduce((a, b) => a + b, 0);
    if (sum !== lv.target) {
      mistakes++; nope($('.pay-tray', game)); H.logResult('m', lv.expr.startsWith('=') ? `${tray.join(' + ') || 0} = ${lv.price}` : lv.expr, false);
      say(H.t(sum < lv.target ? 'payLess' : 'payMore', { s: sum, p: lv.target }));
      return;
    }
    const eq = `${tray.join(' + ')} = ${lv.target}`;
    H.logResult('m', lv.mode === 'change' ? lv.expr : eq, true);
    let stars = starsFrom(mistakes);
    if (tray.length > lv.minNotes) stars = Math.min(stars, 2);
    const extra = tray.length > lv.minNotes ? `<p class="muted">${H.t('fewerNotes', { n: lv.minNotes })}</p>` : '';
    H.win(def, stars, tray.length, `<p class="equation">${lv.mode === 'change' ? lv.expr : `${lv.buy.emoji} ${eq}`}</p>${extra}`, H.t('paidOk'));
  };
  return stop;
}

// ───────── Listen and pick ─────────
function listen(def, lv, H) {
  let round = 0, mistakes = 0, shown = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="listen-top"><button class="btn big primary" data-act="hear">🔊 ${H.t('hear')}</button>
      <span class="listen-word"></span><button class="btn icon" data-act="show" aria-label="${H.t('showWord')}">👁</button></div>
    <div class="tray l-tray"></div>
    <div class="cart" data-drop="cart">🛒<div class="b-in"></div></div>
    <p class="center muted l-count"></p>`);
  const cur = () => lv.rounds[round];
  const hear = () => {
    if (round >= lv.rounds.length || !game.isConnected) return; // finished, or left the page
    if (!H.speakEn(cur().word.en, { force: true })) { shown = true; draw(); }
  };
  const draw = () => {
    const r = cur();
    $('.l-tray', game).innerHTML = r.choices.map((c, i) => `<div class="scard pic" data-drag="${i}"><b>${c.emoji}</b></div>`).join('');
    $('.listen-word', game).textContent = shown || !H.hasVoice() ? r.word.en.toUpperCase() : '? ? ?';
    $('.l-count', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  $('[data-act="hear"]', game).onclick = hear;
  $('[data-act="show"]', game).onclick = () => { shown = true; draw(); };
  const stop = dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'cart') return;
    const r = cur(), c = r.choices[+el.dataset.drag];
    if (c.en !== r.word.en) {
      mistakes++; nope(el); H.logResult('w', r.word.en, false); shown = true; draw();
      say(H.t('listenNo', { x: c.emoji, w: c.en.toUpperCase() }));
      H.speakEn(c.en);
      return;
    }
    H.logResult('w', r.word.en, true);
    $('.b-in', tgt).insertAdjacentHTML('beforeend', `<span>${c.emoji}</span>`);
    H.sfx.collect(); say(`${c.emoji} ${c.en.toUpperCase()} = ${c.vi}`, 'good', false);
    round++; shown = false;
    if (round >= lv.rounds.length) {
      H.win(def, starsFrom(mistakes), mistakes, `<p class="big-emoji">${lv.rounds.map(x => x.word.emoji).join(' ')}</p><p>${lv.rounds.map(x => x.word.en).join(', ')}</p>`, H.t('listenDone'));
      return;
    }
    draw(); setTimeout(hear, 700);
  });
  setTimeout(hear, 2800);
  return stop;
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

// ───────── Number machine (a ⭐ that works on numbers) ─────────
function machine(def, lv, H) {
  let mistakes = 0, ruleOk = lv.mode !== 'rule', outsLeft = lv.mode === 'rule' ? 1 : lv.inputs.length;
  const box = rule => `<span class="mbox" ${lv.mode === 'rule' ? 'data-drop="rule"' : ''}>⭐ ${rule}</span>`;
  const rows = lv.mode === 'rule'
    ? lv.pairs.map(([a, b]) => `<div class="mrow"><b>${a}</b><span class="marr">→</span>${box('?').replace(' data-drop="rule"', '')}<span class="marr">→</span><b>${b}</b></div>`).join('')
      + `<div class="mrow ask"><b>${lv.ask}</b><span class="marr">→</span><span class="mbox">⭐ ?</span><span class="marr">→</span><span class="mslot" data-drop="o0">?</span></div>`
    : lv.inputs.map((a, i) => `<div class="mrow"><b>${a}</b><span class="marr">→</span>${box(lv.rule)}<span class="marr">→</span><span class="mslot" data-drop="o${i}">?</span></div>`).join('');
  const { game, say, nope } = frame(def, lv, H, `
    ${lv.mode === 'rule' ? `<div class="machine-big" data-drop="rule">⚙️ ⭐ = <span class="mrule">?</span></div>` : `<div class="machine-big">⚙️ ⭐ = ${lv.rule}</div>`}
    <div class="mrows">${rows}</div>
    <div class="tray">${lv.mode === 'rule' ? lv.ruleCards.map(c => `<span class="chip-num rule" data-drag="r${c}">${c}</span>`).join('') : ''}${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`);
  const finish = () => {
    H.logResult('m', lv.expr, mistakes === 0);
    H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">⭐ = ${lv.rule}</p><p>${H.t('machineDone')}</p>`, H.t('machineDone'));
  };
  const stop = dragDrop(game, (el, tgt) => {
    const v = el.dataset.drag, key = tgt.dataset.drop;
    if (key === 'rule') {
      if (v[0] !== 'r') return;
      if (v.slice(1) !== lv.rule) { mistakes++; nope(tgt); say(H.t('ruleNo', { r: v.slice(1), a: lv.pairs[0][0], b: lv.pairs[0][1] })); return; }
      ruleOk = true; $('.mrule', game).textContent = lv.rule; $$('.mbox', game).forEach(b => (b.textContent = `⭐ ${lv.rule}`));
      $$('.chip-num.rule', game).forEach(c => c.remove()); H.sfx.collect(); say(H.t('ruleYes', { r: lv.rule }), 'good', false);
      if (!outsLeft) finish();
      return;
    }
    if (!key?.startsWith('o') || v[0] !== 'n') return;
    if (!ruleOk) { H.sfx.oops(); say(H.t('ruleFirst'), 'warn'); return; }
    const i = +key.slice(1), n = +v.slice(1);
    const want = lv.mode === 'rule' ? lv.answer : lv.answers[i];
    const from = lv.mode === 'rule' ? lv.ask : lv.inputs[i];
    if (n !== want) { mistakes++; nope(tgt); say(H.t('machineNo', { a: from, r: lv.rule, n })); return; }
    tgt.textContent = n; tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    if (--outsLeft === 0 && ruleOk) finish();
  });
  return stop;
}

// ───────── Equal groups: fill boxes (×) or share out (÷) ─────────
function group(def, lv, H) {
  const counts = Array(lv.boxes).fill(0);
  let pile = lv.mode === 'divide' ? lv.total : Infinity, mistakes = 0, asking = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pile"><span class="gsrc" data-drag="src">${lv.thing}</span><span class="pile-n"></span></div>
    <div class="gboxes">${counts.map((_, i) => `<div class="gbox" data-drop="b${i}"><div class="gin"></div><span class="gcount">0</span></div>`).join('')}</div>
    <div class="gask" hidden><p class="center"><b class="gq"></b> <span class="mslot" data-drop="ans">?</span></p>
      <div class="tray">${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div></div>`);
  const draw = () => {
    $$('.gbox', game).forEach((b, i) => {
      $('.gin', b).innerHTML = Array.from({ length: counts[i] }, () => `<span class="gitem">${lv.thing}</span>`).join('');
      $('.gcount', b).textContent = lv.mode === 'divide' ? counts[i] : `${counts[i]} / ${lv.per}`;
      b.classList.toggle('full', lv.mode !== 'divide' && counts[i] === lv.per);
    });
    $('.pile-n', game).textContent = lv.mode === 'divide' ? `× ${pile}` : '';
    $('.gsrc', game).classList.toggle('locked', pile === 0 || asking);
  };
  const ask = () => {
    asking = true; draw();
    $('.gask', game).hidden = false;
    $('.gq', game).textContent = H.t(lv.mode === 'divide' ? 'groupAskEach' : 'groupAskAll', { e: lv.thing });
    H.speak($('.gq', game).textContent);
  };
  const check = () => {
    if (lv.mode === 'divide') {
      if (pile > 0) return;
      if (counts.some(c => c !== counts[0])) { mistakes++; H.sfx.oops(); say(H.t('groupUneven')); return; }
      return ask();
    }
    if (counts.every(c => c === lv.per)) ask();
  };
  draw();
  // tap a thing in a box to take it back
  game.addEventListener('click', e => {
    const b = e.target.closest('.gbox'); if (!b || asking || !e.target.closest('.gitem')) return;
    const i = $$('.gbox', game).indexOf(b);
    if (counts[i] > 0) { counts[i]--; if (lv.mode === 'divide') pile++; H.sfx.trash(); draw(); }
  });
  const stop = dragDrop(game, (el, tgt) => {
    const key = tgt.dataset.drop;
    if (el.dataset.drag === 'src' && key?.startsWith('b') && !asking) {
      const i = +key.slice(1);
      if (lv.mode !== 'divide' && counts[i] >= lv.per) { nope(tgt); say(H.t('groupFull', { k: lv.per })); return; }
      if (pile <= 0) return;
      counts[i]++; if (lv.mode === 'divide') pile--;
      H.sfx.drop(); draw(); say('', 'good', false); check();
      return;
    }
    if (key === 'ans' && el.dataset.drag[0] === 'n') {
      const n = +el.dataset.drag.slice(1);
      if (n !== lv.answer) { mistakes++; nope(tgt); H.logResult('m', lv.expr, false); say(H.t('groupCount')); return; }
      tgt.textContent = n; H.logResult('m', lv.expr, mistakes === 0);
      const eq = lv.mode === 'divide' ? lv.expr : `${Array(lv.boxes).fill(lv.per).join(' + ')} = ${lv.expr}`;
      H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${eq}</p>`, lv.expr.replace('×', 'nhân').replace(':', 'chia'));
    }
  });
  return stop;
}

// ───────── Compound words: sun + flower = sunflower ─────────
function compound(def, lv, H) {
  let mistakes = 0, done = 0;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="crows">${lv.rounds.map((r, i) => `<div class="crow"><span class="cpic">${r.emoji}</span>
      <span class="cslot" data-drop="${i}a">?</span><b>+</b><span class="cslot" data-drop="${i}b">?</span><span class="cword"></span></div>`).join('')}</div>
    <div class="tray">${lv.tray.map(w => `<span class="tile word" data-drag="${w}">${w}</span>`).join('')}</div>`);
  const stop = dragDrop(game, (el, tgt) => {
    const key = tgt.dataset.drop; if (!key) return;
    const r = lv.rounds[+key[0]], part = key[1];
    const w = el.dataset.drag;
    if (w !== r[part]) { mistakes++; nope(tgt); H.logResult('w', r.word, false); say(H.t('compNo', { w, e: r.emoji })); return; }
    tgt.textContent = w; tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    const row = tgt.closest('.crow');
    if (!$$('.cslot[data-drop]', row).length) {
      $('.cword', row).textContent = `= ${r.word.toUpperCase()}`; H.speakEn(r.word); H.logResult('w', r.word, true);
      say(`${r.emoji} ${r.word} = ${r.vi}`, 'good', false);
      if (++done === lv.rounds.length) {
        H.win(def, starsFrom(mistakes), mistakes, lv.rounds.map(x => `<p>${x.emoji} ${x.a} + ${x.b} = <b>${x.word}</b></p>`).join(''), H.t('compDone'));
      }
    }
  });
  return stop;
}

// ═════════ Zone 6 ═════════

// ───────── Number pyramid ─────────
function pyramid(def, lv, H) {
  let mistakes = 0, left = lv.holes.length;
  const isHole = (i, j) => lv.holes.some(([a, b]) => a === i && b === j);
  const rowsTop = [...lv.rows.keys()].reverse();
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pyr">${rowsTop.map(i => `<div class="pyr-row">${lv.rows[i].map((v, j) => (isHole(i, j)
      ? `<span class="brick hole" data-drop="${i},${j}">?</span>` : `<span class="brick">${v}</span>`)).join('')}</div>`).join('')}</div>
    <div class="tray">${lv.tray.map((n, k) => `<span class="chip-num" data-drag="${k}">${n}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const [i, j] = tgt.dataset.drop.split(',').map(Number), n = lv.tray[+el.dataset.drag];
    const want = lv.rows[i][j];
    if (n !== want) {
      mistakes++; nope(tgt);
      const below = i > 0 ? `${lv.rows[i - 1][j]} + ${lv.rows[i - 1][j + 1]}` : null;
      say(H.t('pyrNo', { n }) + (below && !isHole(i - 1, j) && !isHole(i - 1, j + 1) ? ` ${below} = ?` : ''));
      H.logResult('m', below ? `${below} = ${want}` : lv.expr, false);
      return;
    }
    tgt.textContent = n; tgt.classList.remove('hole'); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); el.remove(); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) {
      H.logResult('m', lv.expr, mistakes === 0);
      H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('pyrDone', { top: lv.rows.at(-1)[0] })}</p>`, H.t('pyrDone', { top: lv.rows.at(-1)[0] }));
    }
  });
}

// ───────── Sudoku 4×4 ─────────
function sudoku(def, lv, H) {
  let mistakes = 0, left = lv.blanks;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="sudo">${lv.puzzle.map((row, y) => row.map((v, x) => `<span class="scell ${x % 2 ? 'r' : ''} ${y % 2 ? 'b' : ''} ${v == null ? 'empty' : 'given'}" ${v == null ? `data-drop="${y},${x}"` : ''}>${v == null ? '' : lv.set[v]}</span>`).join('')).join('')}</div>
    <div class="tray">${lv.set.map((e, k) => `<span class="tile pic" data-drag="${k}">${e}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const [y, x] = tgt.dataset.drop.split(',').map(Number), v = +el.dataset.drag;
    if (lv.sol[y][x] !== v) {
      mistakes++; nope(tgt);
      const row = lv.puzzle[y].includes(v) || $$('.scell', game).slice(y * 4, y * 4 + 4).some(c => c.textContent === lv.set[v]);
      say(H.t(row ? 'sudoRow' : 'sudoNo', { e: lv.set[v] }));
      return;
    }
    tgt.textContent = lv.set[v]; tgt.classList.remove('empty'); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sudoDone')}</p>`, H.t('sudoDone'));
  });
}

// ───────── Balance scales ─────────
function balance(def, lv, H) {
  let mistakes = 0, round = 0;
  const { game, say, nope } = frame(def, lv, H, `<div class="scale-wrap"></div><div class="tray"></div><p class="center muted round-n"></p>`);
  const draw = (tilt = 1) => {
    const r = lv.rounds[round];
    $('.scale-wrap', game).innerHTML = `
      <div class="scale" style="--tilt:${tilt}">
        <div class="beam"><div class="pan l">${r.left.map(w => `<span class="wt">${w}</span>`).join('')}</div>
          <div class="pan r" data-drop="pan"><span class="wt">${r.known}</span><span class="wt q">?</span></div></div>
        <div class="post"></div>
      </div>`;
    $('.tray', game).innerHTML = r.choices.map(n => `<span class="chip-num wt-chip" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'pan') return;
    const r = lv.rounds[round], n = +el.dataset.drag;
    if (n !== r.answer) {
      mistakes++; nope(tgt); H.logResult('m', r.expr, false);
      const total = r.known + n;
      $('.scale', game).style.setProperty('--tilt', total > r.sum ? -1 : 1);
      say(H.t(total > r.sum ? 'balHeavy' : 'balLight', { l: r.sum, r: total }));
      return;
    }
    H.logResult('m', r.expr, true);
    $('.wt.q', game).textContent = n; $('.wt.q', game).classList.add('right');
    $('.scale', game).style.setProperty('--tilt', 0); H.sfx.collect();
    say(`${r.left.join(' + ')} = ${r.known} + ${n} = ${r.sum} ⚖️`, 'good', false);
    el.remove();
    round++;
    if (round === lv.rounds.length) { H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${r.expr}</p><p>${H.t('balDone')}</p>`, H.t('balDone')); return; }
    setTimeout(() => { if (game.isConnected) draw(); }, 1300);
  });
}

// ───────── Crossword ─────────
function crossword(def, lv, H) {
  let mistakes = 0;
  const cell = (x, y) => { const k = `${x},${y}`; const c = lv.cells[k]; if (!c) return '<span class="xc void"></span>';
    if (lv.shown.includes(k)) return `<span class="xc given">${c.toUpperCase()}</span>`;
    const clue = k === `${lv.across.x},${lv.across.y}` ? `<i class="clue">1</i>` : k === `${lv.down.x},${lv.down.y}` ? `<i class="clue">2</i>` : '';
    return `<span class="xc" data-drop="${k}">${clue}</span>`; };
  const { game, say, nope } = frame(def, lv, H, `
    <div class="xclues"><button class="btn small" data-w="a">1 ➡️ ${lv.across.emoji}</button><button class="btn small" data-w="d">2 ⬇️ ${lv.down.emoji}</button></div>
    <div class="xgrid" style="--w:${lv.w}">${Array.from({ length: lv.h }, (_, y) => Array.from({ length: lv.w }, (_, x) => cell(x, y)).join('')).join('')}</div>
    <div class="tray">${lv.tray.map((c, k) => `<span class="tile" data-drag="${k}">${c.toUpperCase()}</span>`).join('')}</div>`);
  $$('[data-w]', game).forEach(b => b.onclick = () => { const w = b.dataset.w === 'a' ? lv.across : lv.down; if (!H.speakEn(w.en, { force: true })) H.toast(w.vi); });
  let left = $$('[data-drop]', game).length;
  const wordDone = w => [...w.en].every((_, i) => { const k = w === lv.across ? `${w.x + i},${w.y}` : `${w.x},${w.y + i}`; return lv.shown.includes(k) || $(`[data-k="${k}"]`, game); });
  return dragDrop(game, (el, tgt) => {
    const k = tgt.dataset.drop, ch = lv.tray[+el.dataset.drag];
    if (lv.cells[k] !== ch) { mistakes++; nope(tgt); say(H.t('xNo', { c: ch.toUpperCase() })); return; }
    tgt.innerHTML = ch.toUpperCase(); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); tgt.dataset.k = k; el.remove(); H.sfx.collect(); say('', 'good', false);
    for (const w of [lv.across, lv.down]) if (!w.done && wordDone(w)) { w.done = true; H.speakEn(w.en); H.logResult('w', w.en, mistakes === 0); say(`${w.emoji} ${w.en.toUpperCase()} = ${w.vi}`, 'good', false); }
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${lv.across.emoji} <b>${lv.across.en}</b> · ${lv.down.emoji} <b>${lv.down.en}</b></p>`, H.t('xDone'));
  });
}

// ───────── Secret message ─────────
function cipher(def, lv, H) {
  let mistakes = 0, left = lv.code.length;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="ckey">${lv.key.map(k => `<span class="ck"><b>${k.n}</b><i>${k.c.toUpperCase()}</i></span>`).join('')}</div>
    <div class="ccode">${lv.code.map((c, i) => `<div class="cc"><small>${c.sum}</small><span class="cslot" data-drop="${i}">?</span></div>`).join('')}</div>
    <div class="tray">${lv.tray.map((c, k) => `<span class="tile" data-drag="${k}">${c.toUpperCase()}</span>`).join('')}</div>`);
  return dragDrop(game, (el, tgt) => {
    const i = +tgt.dataset.drop, ch = lv.tray[+el.dataset.drag], want = lv.code[i];
    if (ch !== want.c) {
      mistakes++; nope(tgt); H.logResult('m', `${want.sum} = ${want.n}`, false);
      const k = lv.key.find(x => x.c === ch);
      say(H.t('cipNo', { c: ch.toUpperCase(), n: k.n, s: want.sum }));
      return;
    }
    H.logResult('m', `${want.sum} = ${want.n}`, true);
    tgt.textContent = ch.toUpperCase(); tgt.classList.add('right'); tgt.removeAttribute('data-drop'); H.sfx.collect(); say('', 'good', false);
    if (--left === 0) {
      H.speakEn(lv.word); H.logResult('w', lv.word, mistakes === 0);
      H.win(def, starsFrom(mistakes), mistakes, `<p class="big-emoji">${lv.wordInfo.emoji}</p><p><b>${lv.word.toUpperCase()}</b> = ${lv.wordInfo.vi}</p>`, H.t('cipDone'));
    }
  });
}

// ───────── Level builder ─────────
const TOOLS = [['S', '🚩'], ['B', null], ['#', '🪨'], ['~', '💧'], ['.', '🧽']];
function builder(def, lv, H) {
  const grid = Array.from({ length: lv.h }, () => Array(lv.w).fill('.'));
  let tool = 'S';
  const face = c => (c === 'S' ? '🚩' : c === 'B' ? H.itemArt() : c === '#' ? '🪨' : c === '~' ? '💧' : '');
  const { game, say } = frame(def, lv, H, `
    <div class="bgrid" style="--w:${lv.w};--h:${lv.h}">${grid.map((row, y) => row.map((_, x) => `<button class="bc" data-x="${x}" data-y="${y}"></button>`).join('')).join('')}</div>
    <div class="tools">${TOOLS.map(([c, e]) => `<button class="tool ${c === tool ? 'on' : ''}" data-tool="${c}">${e || H.itemArt()}<small>${H.t('tool_' + ({ S: 'start', B: 'item', '#': 'rock', '~': 'water', '.': 'erase' })[c])}</small></button>`).join('')}</div>
    <div class="bstatus"></div>
    <div class="row center"><button class="btn" data-b="clear">🗑 ${H.t('clearAll')}</button><button class="btn primary" data-b="check">✅ ${H.t(lv.mode === 'challenge' ? 'tryMine' : 'checkMine')}</button></div>`, { hintCount: 2 });
  const cells = $$('.bc', game);
  const rows = () => grid.map(r => r.join(''));
  const stats = () => {
    const flat = grid.flat();
    const starts = flat.filter(c => c === 'S').length, items = flat.filter(c => c === 'B').length;
    const walls = flat.filter(c => c === '#' || c === '~').length;
    const path = starts === 1 && items ? shortestPath({ grid: rows(), tokens: {} }) : null;
    return { starts, items, walls, path };
  };
  const draw = () => {
    cells.forEach(b => { const c = grid[b.dataset.y][b.dataset.x]; b.innerHTML = face(c); b.className = `bc t-${c === '#' ? 'rock' : c === '~' ? 'water' : c === '.' ? 'empty' : c}`; });
    const s = stats();
    $('.bstatus', game).innerHTML = [
      `<span class="${s.starts === 1 ? 'ok' : ''}">🚩 ${s.starts}/1</span>`,
      `<span class="${s.items >= lv.items ? 'ok' : ''}">${H.itemArt()} ${s.items}/${lv.items}+</span>`,
      `<span class="${s.path && s.path.length >= lv.minPath ? 'ok' : ''}">👣 ${s.path ? s.path.length : '–'}/${lv.minPath}+</span>`,
    ].join('');
  };
  $$('.tool', game).forEach(b => b.onclick = () => { tool = b.dataset.tool; $$('.tool', game).forEach(x => x.classList.toggle('on', x === b)); H.sfx.tap(); });
  let painting = false;
  const paint = b => {
    if (!b) return;
    const x = +b.dataset.x, y = +b.dataset.y;
    if (grid[y][x] === tool) return;
    if (tool === 'S') grid.forEach(r => r.forEach((c, i) => { if (c === 'S') r[i] = '.'; }));
    if (tool === 'B' && grid.flat().filter(c => c === 'B').length >= 6) { say(H.t('tooManyItems'), 'warn'); return; }
    grid[y][x] = tool; H.sfx.drop(); draw();
  };
  const bg = $('.bgrid', game);
  bg.addEventListener('pointerdown', e => { const b = e.target.closest('.bc'); if (!b) return; painting = true; paint(b); });
  bg.addEventListener('pointermove', e => { if (!painting || tool === 'S') return; e.preventDefault(); paint(document.elementFromPoint(e.clientX, e.clientY)?.closest('.bc')); });
  const stopPaint = () => { painting = false; };
  window.addEventListener('pointerup', stopPaint);
  $('[data-b="clear"]', game).onclick = () => { grid.forEach(r => r.fill('.')); draw(); say('', 'good', false); };
  $('[data-b="check"]', game).onclick = () => {
    const s = stats();
    if (s.starts !== 1) return say(H.t('needStart'), 'warn');
    if (s.items < lv.items) return say(H.t('needItems', { n: lv.items }), 'warn');
    if (!s.path) return say(H.t('cantReach'), 'warn');
    if (s.path.length < lv.minPath) return say(H.t('tooShort', { n: s.path.length, m: lv.minPath }), 'warn');
    const turns = s.path.filter((m, i) => i && m !== s.path[i - 1]).length;
    const stars = s.path.length >= lv.minPath + 4 && s.walls >= 4 && turns >= 4 ? 3 : s.walls >= 2 ? 2 : 1;
    const id = H.saveCustom({ grid: rows(), from: lv.mode === 'challenge' ? def.id : null, stars });
    if (lv.mode === 'challenge') {
      H.toast(H.t('nowSolve'));
      location.hash = `#/tu-lam/${id}`;
      return;
    }
    H.win(def, stars, 0, `<p>${H.t('designDone', { n: s.path.length })}</p><a class="btn" href="#/tu-lam/${id}">▶ ${H.t('playMine')}</a>`, H.t('designDone', { n: s.path.length }));
  };
  draw();
  return () => window.removeEventListener('pointerup', stopPaint);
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

// ───────── Clock ─────────
const clockSvg = (h, m) => {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${50 + 37 * Math.sin(a)}" y="${50 - 37 * Math.cos(a) + 4}">${i + 1}</text>`; }).join('');
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, r1 = i % 5 ? 45 : 43; return `<line x1="${50 + r1 * Math.sin(a)}" y1="${50 - r1 * Math.cos(a)}" x2="${50 + 47 * Math.sin(a)}" y2="${50 - 47 * Math.cos(a)}"/>`; }).join('');
  return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" class="face"/><g class="ticks">${ticks}</g><g class="nums">${nums}</g>
    <line class="hand h" x1="50" y1="50" x2="50" y2="27" transform="rotate(${ha} 50 50)"/>
    <line class="hand m" x1="50" y1="50" x2="50" y2="12" transform="rotate(${ma} 50 50)"/><circle cx="50" cy="50" r="3" class="pin"/></svg>`;
};
function clock(def, lv, H) {
  let mistakes = 0, round = 0;
  const { game, say, nope } = frame(def, lv, H, `<div class="clock-q"></div><div class="tray"></div><p class="center muted round-n"></p>`);
  const label = c => H.tr([c.vi, c.en]);
  const draw = () => {
    const r = lv.rounds[round];
    $('.clock-q', game).innerHTML = `${clockSvg(r.h, r.m)}
      <p class="center clock-ask">${r.add ? H.t('clockAfter', { n: r.add }) : H.t('clockWhat')} <span class="mslot wide" data-drop="ans">?</span></p>`;
    $('.tray', game).innerHTML = r.choices.map(c => `<span class="chip-num wide" data-drag="${c.k}">${label(c)}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (tgt.dataset.drop !== 'ans') return;
    const r = lv.rounds[round], k = el.dataset.drag;
    const expr = `${r.h}:${String(r.m).padStart(2, '0')}${r.add ? ` + ${r.add}′` : ''} = ${r.answer}`;
    if (k !== r.answer) { mistakes++; nope(tgt); H.logResult('m', expr, false); say(H.t(r.add ? 'clockNoAdd' : 'clockNo')); return; }
    H.logResult('m', expr, true);
    const c = r.choices.find(x => x.k === k);
    tgt.textContent = label(c); tgt.classList.add('right'); el.remove(); H.sfx.collect();
    say(`🕒 ${label(c)} ✓`, 'good', false);
    round++;
    if (round === lv.rounds.length) { H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('clockDone')}</p>`, H.t('clockDone')); return; }
    setTimeout(() => { if (game.isConnected) draw(); }, 1200);
  });
}


// ───────── Jugs: fill, pour, empty ─────────
function jugs(def, lv, H) {
  let amt = [...lv.start], moves = 0, busy = false, done = false;
  const big = Math.max(...lv.caps);
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal">🎯 ${H.t('jugGoal', { t: lv.target })}</p>
    <div class="jug-row">
      ${lv.tap ? `<div class="tap" data-drag="tap"><span>🚰</span><small>${H.t('jugTap')}</small></div>` : ''}
      ${lv.caps.map((c, i) => `<div class="jug-cell"><div class="jug" data-drag="j${i}" data-drop="j${i}" style="--cap:${c};--h:${(c / big) * 100}%">
          <div class="jug-body"><div class="water"></div><div class="marks"></div><b class="jug-now"></b></div>
          <span class="jug-handle"></span></div><small class="jug-cap">${H.t('jugCan', { c })}</small></div>`).join('')}
      ${lv.tap ? `<div class="sink" data-drop="sink"><span>🪣</span><small>${H.t('jugSink')}</small></div>` : ''}
    </div>
    <div class="row center"><span class="pill jug-moves"></span><button class="btn small" data-act="redo">↺ ${H.t('jugRedo')}</button></div>`);
  const draw = () => {
    $$('.jug', game).forEach((j, i) => {
      $('.water', j).style.height = `${(amt[i] / lv.caps[i]) * 100}%`;
      $('.jug-now', j).textContent = `${amt[i]} L`;
      j.classList.toggle('goal', amt[i] === lv.target);
    });
    $('.jug-moves', game).textContent = H.t('jugMoves', { n: moves });
  };
  draw();
  const finish = () => {
    done = true; H.sfx.collect(); say('🎉 ' + H.t('jugDoneShort', { t: lv.target }), 'good', false);
    H.logResult('m', lv.expr, true);
    const stars = moves <= lv.min ? 3 : moves <= lv.min + 2 ? 2 : 1;
    setTimeout(() => H.win(def, stars, moves - lv.min, `<p class="equation">${lv.target} L ✓</p><p>${H.t('jugDone', { n: moves, m: lv.min })}</p>`, H.t('jugDoneShort', { t: lv.target })), 700);
  };
  const act = async mv => {
    busy = true; moves++;
    const j = i => $$('.jug', game)[i];
    if (mv.a === 'fill') {
      j(mv.i).classList.add('filling'); H.sfx.tap(); amt[mv.i] = lv.caps[mv.i]; draw(); await wait(700); j(mv.i).classList.remove('filling');
    } else if (mv.a === 'empty') {
      j(mv.i).classList.add('emptying'); H.sfx.trash(); await wait(350); amt[mv.i] = 0; draw(); await wait(500); j(mv.i).classList.remove('emptying');
    } else {
      const k = Math.min(amt[mv.i], lv.caps[mv.j] - amt[mv.j]);
      const a = j(mv.i), b = j(mv.j);
      const dir = a.getBoundingClientRect().left < b.getBoundingClientRect().left ? 1 : -1;
      a.style.setProperty('--tilt-dir', dir); a.classList.add('pouring'); b.classList.add('getting'); H.sfx.tap();
      await wait(350); amt[mv.i] -= k; amt[mv.j] += k; draw(); await wait(700);
      a.classList.remove('pouring'); b.classList.remove('getting');
    }
    busy = false;
    if (amt.includes(lv.target)) finish();
    else say(H.t('jugNow', { s: amt.map((x, i) => `${x}/${lv.caps[i]} L`).join(' · ') }), 'info', false);
  };
  $('[data-act="redo"]', game).onclick = () => {
    if (busy || done) return;
    amt = [...lv.start]; moves = 0; H.sfx.trash(); say('', 'info', false); draw();
  };
  return dragDrop(game, (el, tgt) => {
    if (busy || done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    const i = src === 'tap' ? -1 : +src.slice(1);
    if (src === 'tap' && to.startsWith('j')) {
      const k = +to.slice(1);
      if (amt[k] === lv.caps[k]) { say(H.t('jugFull')); return; }
      act({ a: 'fill', i: k }); return;
    }
    if (to === 'sink' && i >= 0) {
      if (!amt[i]) { say(H.t('jugEmptyAlready')); return; }
      act({ a: 'empty', i }); return;
    }
    if (i >= 0 && to.startsWith('j') && +to.slice(1) !== i) {
      const k = +to.slice(1);
      if (!amt[i]) { say(H.t('jugEmptyAlready')); return; }
      if (amt[k] === lv.caps[k]) { say(H.t('jugFull')); return; }
      act({ a: 'pour', i, j: k });
    }
  });
}

// ───────── Weigh rice on a pan balance ─────────
function weigh(def, lv, H) {
  let round = 0, mistakes = 0, rice = 0, where = [], done = false, lastBal = false;
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal"></p>
    <div class="scale-wrap"></div>
    <div class="weigh-shelf">
      <div class="sack" data-drag="rice"><span>🌾</span><small>${H.t('riceSack')}</small></div>
      <div class="wshelf" data-drop="shelf"></div>
    </div>
    <p class="center muted round-n"></p>`);
  const wt = (w, k) => `<span class="kg" data-drag="w${k}" style="--s:${0.8 + w * 0.05}">${w}<small>kg</small></span>`;
  const draw = () => {
    const rd = lv.rounds[round];
    const left = rd.weights.reduce((a, w, k) => a + (where[k] === 'l' ? w : 0), rice);
    const right = rd.weights.reduce((a, w, k) => a + (where[k] === 'r' ? w : 0), 0);
    const tilt = Math.max(-1, Math.min(1, (left - right) / 3));
    $('.jug-goal', game).innerHTML = `🎯 ${H.t('riceGoal', { t: rd.target })}`;
    $('.scale-wrap', game).innerHTML = `
      <div class="scale" style="--tilt:${tilt}">
        <div class="beam"><div class="pan l" data-drop="l">${rice ? `<span class="rice" style="--n:${rice}"></span>` : `<small class="muted">${H.t('ricePan')}</small>`}${rd.weights.map((w, k) => (where[k] === 'l' ? wt(w, k) : '')).join('')}</div>
          <div class="pan r" data-drop="r">${rd.weights.map((w, k) => (where[k] === 'r' ? wt(w, k) : '')).join('')}</div></div>
        <div class="post"></div>
      </div>`;
    $('.wshelf', game).innerHTML = rd.weights.map((w, k) => (where[k] ? '' : wt(w, k))).join('') || `<span class="muted small">${H.t('shelfEmpty')}</span>`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    return { left, right };
  };
  const start = () => { rice = 0; where = lv.rounds[round].weights.map(() => null); lastBal = false; draw(); };
  const check = () => {
    const rd = lv.rounds[round];
    const { left, right } = draw();
    if (left !== right || !rice || !where.some(Boolean)) { lastBal = false; return; }
    if (rice === rd.target) {
      H.logResult('m', `${rd.target} kg [${rd.weights}]`, true); H.sfx.collect();
      say(`⚖️ ${H.t('riceOk', { t: rd.target })}`, 'good', false);
      round++; done = true;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('riceDone')}</p>`, H.t('riceDone')), 900); return; }
      setTimeout(() => { if (!game.isConnected) return; done = false; start(); }, 1600);
      return;
    }
    if (!lastBal) { mistakes++; H.logResult('m', `${rd.target} kg [${rd.weights}]`, false); H.sfx.oops(); say(H.t('riceWrong', { t: rd.target })); }
    lastBal = true;
  };
  // tap the rice to take one scoop back
  game.addEventListener('click', e => {
    if (done || !e.target.closest('.rice')) return;
    rice = Math.max(0, rice - 1); H.sfx.trash(); check();
  });
  start();
  return dragDrop(game, (el, tgt) => {
    if (done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src === 'rice') {
      if (to !== 'l') { say(H.t('riceWhere')); return; }
      if (rice < 30) { rice++; H.sfx.tap(); check(); }
      return;
    }
    if (src.startsWith('w')) {
      const k = +src.slice(1);
      where[k] = to === 'l' ? 'l' : to === 'r' ? 'r' : null; H.sfx.drop(); check();
    }
  });
}

// ═════════ Variable Valley (zone 9): the number box 🎒 ═════════

// ───────── Test lab: change the numbers, the spiral redraws ─────────
function lab(def, lv, H) {
  let round = 0, mistakes = 0, cur = null;
  const { game, say } = frame(def, lv, H, `
    <p class="center jug-goal"></p>
    <div class="lab-prog"></div>
    <div class="lab-draw"></div>
    <p class="center lab-sum"></p>
    <div class="row center"><button class="btn primary big" data-act="check">✓ ${H.t('check')}</button></div>
    <p class="center muted round-n"></p>`);
  const knob = (name, v) => {
    const rd = lv.rounds[round];
    const free = rd.free === 'all' || rd.free === name;
    return free ? `<span class="knob"><button class="btn small" data-k="${name}" data-d="-1" aria-label="−">−</button><b class="count-btn">${v}</b><button class="btn small" data-k="${name}" data-d="1" aria-label="+">+</button></span>`
      : `<b class="count-btn locked">${v}</b>`;
  };
  const draw = () => {
    const rd = lv.rounds[round];
    const { s, k, n } = cur;
    $('.jug-goal', game).innerHTML = `🎯 ${H.t('labGoal', { t: rd.target })}`;
    $('.lab-prog', game).innerHTML = `
      <div class="lp-line"><span class="bag-ico">🎒</span><b>=</b>${knob('s', s)}</div>
      <div class="lp-loop"><div class="lp-line">🔁 ${H.t('repeat')} ${knob('n', n)} ${H.t('times')}</div>
        <div class="lp-body"><span class="lp-blk">⬆🎒 ${H.t('fwdBox')}</span><span class="lp-blk">↺ ${H.tr(['Rẽ trái', 'Turn left'])}</span><span class="lp-blk"><span class="bag-ico">🎒</span><b>+</b>${knob('k', k)}</span></div></div>`;
    // the path: start facing right, turn left after each piece
    const pts = [[0, 0]], lens = [];
    let x = 0, y = 0, d = 0;
    const DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]];
    for (let i = 0; i < n; i++) { const L = s + i * k; lens.push(L); x += DIR[d][0] * L; y += DIR[d][1] * L; pts.push([x, y]); d = (d + 1) % 4; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const minX = Math.min(...xs) - 1, minY = Math.min(...ys) - 1, w = Math.max(...xs) - minX + 1, h = Math.max(...ys) - minY + 1;
    const labels = lens.map((L, i) => { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; return L ? `<text x="${(ax + bx) / 2}" y="${(ay + by) / 2 - 0.35}" class="lab-n">${L}</text>` : ''; }).join('');
    $('.lab-draw', game).innerHTML = `<svg viewBox="${minX} ${minY} ${w} ${h}" class="lab-svg" preserveAspectRatio="xMidYMid meet">
      <polyline points="${pts.map(p => p.join(',')).join(' ')}" class="lab-path"/>
      <circle cx="0" cy="0" r=".35" class="lab-start"/><circle cx="${x}" cy="${y}" r=".35" class="lab-end"/>${labels}</svg>`;
    const total = lens.reduce((a, b) => a + b, 0);
    $('.lab-sum', game).innerHTML = `${H.t('labTotal')}: ${lens.join(' + ')} = <b>${total}</b> ${H.t('steps')}`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    return total;
  };
  const start = () => { cur = { ...lv.rounds[round].start }; draw(); };
  game.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const name = b.dataset.k, [lo, hi] = LAB_RANGE[name];
    const v = cur[name] + +b.dataset.d;
    if (v < lo || v > hi) { H.sfx.oops(); return; }
    cur[name] = v; H.sfx.tap(); draw(); say('', 'info', false);
  });
  $('[data-act="check"]', game).onclick = () => {
    const rd = lv.rounds[round];
    const total = draw();
    if (total !== rd.target) { mistakes++; H.logResult('m', `🎒 ${rd.target}`, false); H.sfx.oops(); say(H.t(total < rd.target ? 'labShort' : 'labLong', { n: total, t: rd.target })); return; }
    H.logResult('m', `🎒 ${rd.target}`, true); H.sfx.collect(); say(`✅ ${H.t('labOk', { t: rd.target })}`, 'good', false);
    round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('labDone')}</p>`, H.t('labDone')), 700); return; }
    setTimeout(() => { if (game.isConnected) start(); }, 1300);
  };
  start();
  return () => {};
}

// ───────── Mystery box: ? + 7 = 15 on a balance ─────────
function box(def, lv, H) {
  let round = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="box-eq"></div>
    <div class="scale-wrap"></div>
    <div class="tray box-tray"></div>
    <p class="center muted round-n"></p>`);
  const val = (rd, x) => { const [p, op, q] = rd.left.map(v => (v === '?' ? x : v)); return op === '+' ? p + q : p - q; };
  const draw = (put = null) => {
    const rd = lv.rounds[round];
    const side = rd.left.map(v => (v === '?' ? `<span class="mbox-slot ${put != null ? 'filled' : ''}" data-drop="box">${put ?? '📦'}</span>` : `<b>${v}</b>`)).join(' ');
    $('.box-eq', game).innerHTML = `${side} <b>=</b> <b>${rd.right}</b>`;
    const l = put == null ? null : val(rd, put);
    const tilt = l == null ? 0 : Math.max(-1, Math.min(1, (l - rd.right) / 5));
    $('.scale-wrap', game).innerHTML = `<div class="scale" style="--tilt:${tilt}"><div class="beam">
        <div class="pan l"><span class="pan-v">${l == null ? '?' : l}</span></div><div class="pan r"><span class="pan-v">${rd.right}</span></div></div><div class="post"></div></div>`;
    $('.box-tray', game).innerHTML = rd.nums.map(n => `<span class="chip-num" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'box') return;
    const rd = lv.rounds[round], n = +el.dataset.drag;
    draw(n);
    if (n !== rd.ans) {
      mistakes++; H.logResult('m', rd.expr, false); nope($('.mbox-slot', game));
      say(H.t('boxNo', { n, v: val(rd, n), r: rd.right }));
      busy = true; setTimeout(() => { busy = false; if (game.isConnected) draw(); }, 1300);
      return;
    }
    H.logResult('m', rd.expr, true); H.sfx.collect(); say(`⚖️ ${H.t('boxOk', { e: rd.expr })}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('boxDone')}</p>`, H.t('boxDone')), 800); return; }
    setTimeout(() => { busy = false; if (game.isConnected) { say('', 'info', false); draw(); } }, 1300);
  });
}

// ───────── Piggy bank through the week ─────────
function piggy(def, lv, H) {
  let day = 0, mistakes = 0, done = false;
  const note = (v, attrs = '') => `<span class="note n${v}" ${attrs}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="center pig-start">${H.t('pigStart', { s: lv.start })}</p>
    <div class="pig-row">
      <div class="pig" data-drop="pig"><span class="pig-face">🐷</span><b class="pig-v">?</b></div>
      <div class="pig-day card"></div>
      <div class="shop" data-drop="shop"><span>🏪</span><small>${H.t('pigShop')}</small></div>
    </div>
    <ol class="pig-log"></ol>
    <div class="pig-ask"></div>`);
  const draw = () => {
    const card = $('.pig-day', game);
    if (day < lv.days.length) {
      const d = lv.days[day];
      card.innerHTML = `<b>${H.tr(d.day)}</b><p>${H.tr(d.text)}</p>${d.op === 'x2' ? `<span class="chip-num rule" data-drag="c">×2</span>` : note(d.v, 'data-drag="c"')}`;
    } else {
      card.innerHTML = `<b>${H.tr(['Chủ Nhật', 'Sunday'])}</b><p>${H.t('pigAsk')}</p>`;
      $('.pig-ask', game).innerHTML = `<div class="tray">${lv.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`;
    }
    $('.pig-log', game).innerHTML = lv.days.slice(0, day).map(d => `<li><b>${H.tr(d.day)}</b> ${d.op === 'x2' ? '×2' : `${d.op === '+' ? '+' : '−'} ${d.v} ${H.t('thousandShort')}`}</li>`).join('');
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (done) return;
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src === 'c') {
      const d = lv.days[day];
      const want = d.op === '-' ? 'shop' : 'pig';
      if (to !== want) { mistakes++; nope(tgt); say(H.t(d.op === '-' ? 'pigOut' : 'pigIn')); return; }
      H.sfx.drop(); tgt.classList.remove('gulp'); void tgt.offsetWidth; tgt.classList.add('gulp');
      say('', 'info', false); day++; draw();
      return;
    }
    if (src[0] === 'n' && to === 'pig') {
      const n = +src.slice(1);
      if (n !== lv.total) { mistakes++; H.logResult('m', lv.expr, false); nope(tgt); say(H.t('pigNo', { n })); return; }
      done = true; H.logResult('m', lv.expr, true); H.sfx.collect();
      $('.pig-v', game).textContent = `${lv.total}`; $('.pig', game).classList.add('open');
      say(`💰 ${H.t('pigOk', { n })}`, 'good', false);
      setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.expr}</p><p>${H.t('pigDone')}</p>`, H.t('pigDone')), 1000);
    }
  });
}

// ───────── Secret machine: test numbers, then guess the rule ─────────
function secret(def, lv, H) {
  let round = 0, mistakes = 0, tests = [], busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="secret-top">
      <div class="smachine" data-drop="in"><span class="gear">⚙️</span><b>?</b><span class="gear">⚙️</span></div>
      <div class="srule" data-drop="rule">${H.t('ruleWord')}: <b>?</b></div>
    </div>
    <table class="stable"><thead><tr><th>${H.t('inWord')}</th><th></th><th>${H.t('outWord')}</th></tr></thead><tbody></tbody></table>
    <p class="center game-help">${H.t('secretFeed')}</p>
    <div class="tray s-ins"></div>
    <div class="tray s-rules"></div>
    <p class="center muted round-n"></p>`);
  const draw = () => {
    const rd = lv.rounds[round];
    $('tbody', game).innerHTML = tests.map(([a, b]) => `<tr><td>${a}</td><td>→</td><td><b>${b}</b></td></tr>`).join('') || `<tr><td colspan="3" class="muted">…</td></tr>`;
    $('.s-ins', game).innerHTML = rd.inputs.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('');
    $('.s-rules', game).innerHTML = rd.cards.map(c => `<span class="chip-num rule" data-drag="r${c}">${ruleName(c)}</span>`).join('');
    $('.srule b', game).textContent = '?';
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (busy) return;
    const rd = lv.rounds[round], src = el.dataset.drag, to = tgt.dataset.drop;
    if (src[0] === 'n' && to === 'in') {
      const x = +src.slice(1), y = applyRule(rd.rule, x);
      busy = true; const m = $('.smachine', game); m.classList.add('work'); H.sfx.tap();
      setTimeout(() => {
        busy = false; m.classList.remove('work');
        if (!game.isConnected) return;
        if (!tests.some(t => t[0] === x)) tests.push([x, y]);
        $('.smachine b', game).textContent = y; H.sfx.drop(); draw();
      }, 700);
      return;
    }
    if (src[0] === 'r' && to === 'rule') {
      const c = src.slice(1);
      if (tests.length < 2) { H.sfx.oops(); say(H.t('secretMore'), 'warn'); return; }
      if (c !== rd.rule) {
        mistakes++; nope(tgt); H.logResult('m', `? = ${ruleName(rd.rule)}`, false);
        const t = tests.find(([a, b]) => applyRule(c, a) !== b);
        say(t ? H.t('secretNo', { r: ruleName(c), a: t[0], w: applyRule(c, t[0]), b: t[1] }) : H.t('secretNoTest', { r: ruleName(c) }));
        return;
      }
      H.logResult('m', `? = ${ruleName(rd.rule)}`, true); H.sfx.collect();
      $('.srule b', game).textContent = ruleName(rd.rule);
      say(`🔓 ${H.t('secretOk', { r: ruleName(rd.rule) })}`, 'good', false);
      busy = true; round++;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('secretDone')}</p>`, H.t('secretDone')), 900); return; }
      setTimeout(() => { busy = false; tests = []; if (game.isConnected) { $('.smachine b', game).textContent = '?'; say('', 'info', false); draw(); } }, 1500);
    }
  });
}

// ───────── Road of signs: pick one sign at each fork ─────────
function signs(def, lv, H) {
  let round = 0, mistakes = 0, pick = [], busy = false;
  const { game, say } = frame(def, lv, H, `
    <div class="road"></div>
    <div class="row center"><span class="chip-num bag-chip" data-drag="bag">🎒</span><button class="btn" data-act="again">↺ ${H.t('signsAgain')}</button></div>
    <p class="center muted round-n"></p>`);
  const value = () => pick.reduce((v, i, k) => applyRule(lv.rounds[round].stages[k][i], v), lv.rounds[round].start);
  const draw = () => {
    const rd = lv.rounds[round];
    const at = pick.length;
    $('.road', game).innerHTML = `<div class="r-start"><span class="bag-ico">🎒</span><b>${rd.start}</b></div>`
      + rd.stages.map((st, k) => `<span class="r-arrow">→</span><div class="r-fork ${k === at ? 'now' : ''}">${st.map((op, i) => `<button class="sign ${pick[k] === i ? 'on' : ''} ${pick[k] != null && pick[k] !== i ? 'off' : ''}" ${k === at ? `data-drop="s${i}" data-sign="${i}"` : 'disabled'}>${ruleName(op)}</button>`).join('')}</div>`).join('')
      + `<span class="r-arrow">→</span><div class="r-goal">🚩<b>${rd.goal}</b></div>`;
    $('.bag-chip', game).innerHTML = `🎒 ${value()}`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  const choose = i => {
    const rd = lv.rounds[round];
    if (busy || pick.length >= rd.stages.length) return;
    pick.push(i); H.sfx.tap(); draw();
    if (pick.length < rd.stages.length) return;
    const v = value();
    if (v !== rd.goal) {
      mistakes++; H.logResult('m', `${rd.start}→${rd.goal}`, false); H.sfx.oops();
      say(H.t('signsNo', { v, g: rd.goal }));
      busy = true; setTimeout(() => { busy = false; pick = []; if (game.isConnected) draw(); }, 1600);
      return;
    }
    H.logResult('m', `${rd.start}→${rd.goal}`, true); H.sfx.collect(); say(`🚩 ${H.t('signsOk', { g: rd.goal })}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('signsDone')}</p>`, H.t('signsDone')), 900); return; }
    setTimeout(() => { busy = false; pick = []; if (game.isConnected) { say('', 'info', false); draw(); } }, 1500);
  };
  game.addEventListener('click', e => { const s = e.target.closest('[data-sign]'); if (s && !e.target.closest('.sel')) choose(+s.dataset.sign); });
  $('[data-act="again"]', game).onclick = () => { if (busy) return; pick = []; H.sfx.trash(); draw(); };
  draw();
  return dragDrop(game, (el, tgt) => { if (el.dataset.drag === 'bag' && tgt.dataset.sign != null) choose(+tgt.dataset.sign); });
}

// ───────── Cashier: scan, then give change ─────────
function cashier(def, lv, H) {
  let round = 0, mistakes = 0, scanned = [], tray = [];
  const note = (v, attrs = '') => `<span class="note n${v}" ${attrs}><b>${v}</b><small>${H.t('thousandShort')}</small></span>`;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="till">
      <div class="basket"></div>
      <div class="scanner" data-drop="scan"><span>📟</span><div class="till-total"></div><ul class="till-list"></ul></div>
    </div>
    <div class="change-part"></div>
    <p class="center muted round-n"></p>`);
  const drawChange = () => {
    const rd = lv.rounds[round];
    $('.change-part', game).innerHTML = scanned.length < rd.goods.length ? `<p class="muted center">${H.t('scanAll')}</p>`
      : `<p class="pay-head">🧑 ${H.t('customerGave', { g: rd.given })} · ${H.t('tillTotal')} ${rd.total} ${H.t('thousandShort')}</p>
        <div class="wallet">${NOTES.filter(v => v < rd.given).map(v => note(v, `data-drag="w${v}"`)).join('')}</div>
        <div class="pay-tray" data-drop="tray">${tray.length ? tray.map((v, i) => note(v, `data-t="${i}"`)).join('') : `<span class="muted pay-empty">${H.t('changeHere')}</span>`}</div>
        <div class="row center"><button class="btn primary big" data-act="give">${H.t('giveChange')}</button></div>`;
  };
  const draw = () => {
    const rd = lv.rounds[round];
    const sum = scanned.reduce((a, i) => a + rd.goods[i].price, 0);
    $('.basket', game).innerHTML = rd.goods.map((g, i) => (scanned.includes(i) ? '' : `<div class="good" data-drag="g${i}"><span>${g.emoji}</span><small>${g.price} ${H.t('thousandShort')}</small></div>`)).join('') || `<span class="muted">✓</span>`;
    $('.till-total', game).innerHTML = `${H.t('tillTotal')} <b class="bag-val">${sum}</b> ${H.t('thousandShort')}`;
    $('.till-list', game).innerHTML = scanned.map(i => `<li>${rd.goods[i].emoji} +${rd.goods[i].price}</li>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
    drawChange();
  };
  game.addEventListener('click', e => {
    const n = e.target.closest('.pay-tray .note');
    if (n) { tray.splice(+n.dataset.t, 1); H.sfx.trash(); drawChange(); return; }
    if (!e.target.closest('[data-act="give"]')) return;
    const rd = lv.rounds[round];
    const sum = tray.reduce((a, b) => a + b, 0);
    const expr = `${rd.given} − ${rd.total} = ${rd.change}`;
    if (sum !== rd.change) { mistakes++; H.logResult('m', expr, false); nope($('.pay-tray', game)); say(H.t(sum < rd.change ? 'payLess' : 'payMore', { s: sum, p: rd.change })); return; }
    H.logResult('m', expr, true); H.sfx.collect(); say(`✅ ${expr}`, 'good', false);
    round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('tillDone')}</p>`, H.t('tillDone')), 900); return; }
    setTimeout(() => { scanned = []; tray = []; if (game.isConnected) { say('', 'info', false); draw(); } }, 1400);
  });
  draw();
  return dragDrop(game, (el, tgt) => {
    const src = el.dataset.drag, to = tgt.dataset.drop;
    if (src[0] === 'g' && to === 'scan') {
      scanned.push(+src.slice(1)); H.sfx.collect(); draw();
      const v = $('.bag-val', game); v.classList.remove('pulse'); void v.offsetWidth; v.classList.add('pulse');
      return;
    }
    if (src[0] === 'w' && to === 'tray') { tray.push(+src.slice(1)); tray.sort((a, b) => b - a); H.sfx.drop(); drawChange(); }
  });
}

// ───────── Bar model: more than / fewer than ─────────
function bars(def, lv, H) {
  let round = 0, mistakes = 0, stage = 0, placed = {}, op = null;
  const { game, say, nope } = frame(def, lv, H, `
    <p class="bar-text card"></p>
    <div class="bar-model"></div>
    <div class="bar-step"></div>
    <p class="center muted round-n"></p>`);
  const slot = (k, cls = '') => `<span class="bslot ${cls} ${placed[k] != null ? 'filled' : ''}" data-drop="${k}">${placed[k] ?? '…'}</span>`;
  const draw = () => {
    const rd = lv.rounds[round];
    const big = Math.max(rd.a, rd.b), pc = v => `${(v / big) * 100}%`;
    const small = Math.min(rd.a, rd.b);
    $('.bar-text', game).innerHTML = `${rd.emoji} ${H.tr(rd.text)}`;
    // the longer bar carries the difference part at its end; a brace under a row labels the whole row
    const row = (name, parts, braceKey) => `<div class="brow"><span class="bname">${name}</span><div class="bwrap"><div class="btrack">
        ${parts.map(p => `<div class="bbar ${p.diff ? 'diff' : ''}" style="width:${pc(p.len)}">${p.key ? slot(p.key) : ''}</div>`).join('')}</div>
        ${braceKey ? `<div class="bbrace" style="width:${pc(big)}">${slot(braceKey)}</div>` : ''}</div></div>`;
    $('.bar-model', game).innerHTML = rd.mode === 'more'
      ? row(rd.p1, [{ len: rd.a, key: 'a' }]) + row(rd.p2, [{ len: small }, { len: rd.d, key: 'd', diff: true }], 'q')
      : row(rd.p1, [{ len: small }, { len: rd.d, key: 'd', diff: true }], 'a') + row(rd.p2, [{ len: rd.b, key: 'q' }]);
    const step = $('.bar-step', game);
    if (stage === 0) step.innerHTML = `<p class="muted center">${H.t('barPlace')}</p><div class="tray">${[['a', rd.a], ['d', rd.d], ['q', '?']].filter(([k]) => placed[k] == null).map(([k, v]) => `<span class="chip-num" data-drag="${k}">${v}</span>`).join('')}</div>`;
    else if (stage === 1) step.innerHTML = `<p class="center box-eq"><b>${rd.a}</b> <span class="mbox-slot" data-drop="op">?</span> <b>${rd.d}</b> = ?</p><div class="tray"><span class="chip-num rule" data-drag="o+">+</span><span class="chip-num rule" data-drag="o−">−</span></div>`;
    else step.innerHTML = `<p class="center box-eq"><b>${rd.a}</b> <b>${op}</b> <b>${rd.d}</b> = <span class="mbox-slot" data-drop="ans">?</span></p><div class="tray">${rd.nums.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('')}</div>`;
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    const rd = lv.rounds[round], src = el.dataset.drag, to = tgt.dataset.drop;
    if (stage === 0 && ['a', 'd', 'q'].includes(src)) {
      if (src !== to) { mistakes++; nope(tgt); say(H.t(src === 'd' ? 'barDiff' : src === 'q' ? 'barAsk' : 'barA', { p: rd.p1, q: rd.p2 })); return; }
      placed[src] = src === 'q' ? '?' : rd[src]; H.sfx.drop(); say('', 'info', false);
      if (Object.keys(placed).length === 3) stage = 1;
      draw(); return;
    }
    if (stage === 1 && src[0] === 'o' && to === 'op') {
      const o = src.slice(1);
      if (o !== rd.op) { mistakes++; nope(tgt); say(H.t(rd.mode === 'more' ? 'barMore' : 'barLess', { q: rd.p2 })); return; }
      op = o; stage = 2; H.sfx.drop(); say('', 'info', false); draw(); return;
    }
    if (stage === 2 && src[0] === 'n' && to === 'ans') {
      const n = +src.slice(1), expr = `${rd.a} ${rd.op} ${rd.d} = ${rd.b}`;
      if (n !== rd.b) { mistakes++; H.logResult('m', expr, false); nope(tgt); say(H.t('barNo', { n })); return; }
      H.logResult('m', expr, true); H.sfx.collect(); tgt.textContent = n;
      say(`✅ ${expr}. ${H.t('barOk', { q: rd.p2, n: rd.b })}`, 'good', false);
      round++;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('barDone')}</p>`, H.t('barDone')), 1100); return; }
      setTimeout(() => { stage = 0; placed = {}; op = null; if (game.isConnected) { say('', 'info', false); draw(); } }, 1700);
    }
  });
}

// ───────── English number words ─────────
function numword(def, lv, H) {
  let round = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="nw-top"><span class="nw-word"></span><button class="btn icon" data-act="hearnum" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="row center"><span class="mbox-slot nw-box" data-drop="box">📦</span></div>
    <div class="tray nw-tray"></div>
    <p class="center muted round-n"></p>`);
  const hear = () => { if (game.isConnected && round < lv.rounds.length) H.speakEn(lv.rounds[round].word, { force: true }); };
  const draw = () => {
    const rd = lv.rounds[round];
    $('.nw-word', game).textContent = rd.word;
    $('.nw-box', game).textContent = '📦';
    $('.nw-tray', game).innerHTML = rd.nums.map(n => `<span class="chip-num" data-drag="${n}">${n}</span>`).join('');
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  $('[data-act="hearnum"]', game).onclick = () => { if (!H.speakEn(lv.rounds[round]?.word || '', { force: true })) H.toast(H.t('noVoice')); };
  draw(); setTimeout(hear, 2600);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'box') return;
    const rd = lv.rounds[round], n = +el.dataset.drag;
    if (n !== rd.n) { mistakes++; H.logResult('w', rd.word, false); nope(tgt); say(H.t('nwNo', { n, w: rd.word })); return; }
    H.logResult('w', rd.word, true); H.sfx.collect(); tgt.textContent = n; say(`✅ ${rd.word} = ${n}`, 'good', false);
    busy = true; round++;
    if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('nwDone')}</p>`, H.t('nwDone')), 900); return; }
    setTimeout(() => { busy = false; if (game.isConnected) { say('', 'info', false); draw(); hear(); } }, 1300);
  });
}
