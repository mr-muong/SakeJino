// Shared building blocks for the mini-game screens and generators (js/games/*.js).
// frame() draws the page, dragDrop() moves cards, rounds() runs a level in rounds; pair() makes a [vi, en] text.
import { COLS, cellName } from './shared.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const sub = (s, v) => s.replace(/\[(\w+)\]/g, (m, k) => (k in v ? v[k] : m));
export const pair = (vi, en, v = {}) => [sub(vi, v), sub(en, v)];

export const wait = ms => new Promise(r => setTimeout(r, ms));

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
export function frame(def, lv, H, body, { hintCount = 2, dragHelp = true } = {}) {
  // School lessons (door 1) bring their own back link, tag and look
  const zone = def.school ? { theme: 'school' } : H.zoneById(def.zone);
  const tag = def.tag || `${def.zone}-${H.levelsOfZone(def.zone).indexOf(def) + 1}`;
  H.app.innerHTML = `${H.topbar({ back: def.back || `#/vung/${def.zone}`, title: `${tag}<span class="t-name"> · ${H.tr(def.title)}</span>`,
    extra: `<button class="btn icon" data-act="new" aria-label="${H.t('newPuzzle')}" title="${H.t('newPuzzle')}">🔄</button><button class="btn icon" data-act="hint" aria-label="${H.t('hint')}">💡</button><button class="btn icon" data-act="say" aria-label="${H.t('listen')}">🔊</button>` })}
  <main class="game-page theme-${zone.theme}">
    <p class="say card">${H.tr(lv.say)}</p>
    <section class="game card game-${lv.kind}">${body}</section>
    <p class="feedback" aria-live="polite"></p>
    ${dragHelp ? `<p class="muted small center">${H.t('dragHelp')}</p>` : ''}
  </main>`;
  const fb = $('.feedback');
  $('.say').onclick = e => e.currentTarget.classList.toggle('open');
  $('[data-act="new"]').onclick = () => H.newPuzzle(def.id);
  $('[data-act="say"]').onclick = () => { if (!H.speak(H.tr(lv.say), { force: true })) H.toast(H.t('noVoice')); };
  let hintN = 0;
  $('[data-act="hint"]').onclick = () => {
    hintN = Math.min(hintN + 1, hintCount); H.bump(def.id, 'hints');
    const w = H.modal(`<h2>💡 ${H.t('hintTitle', { n: hintN, m: hintCount })}</h2><p class="hint-text">${H.tr(lv.hints[hintN - 1])}</p>
      <div class="row">${hintN < hintCount ? `<button class="btn" data-m="more">${H.t('moreHint')}</button>` : ''}<button class="btn primary" data-m="close">${H.t('close')}</button></div>`);
    H.speak(H.tr(lv.hints[hintN - 1]));
    $('[data-m="close"]', w).onclick = H.closeModal;
    const more = $('[data-m="more"]', w); if (more) more.onclick = () => { H.closeModal(); $('[data-act="hint"]').click(); };
  };
  // the instruction once: the next part of a lesson with the same kind of game (three ordering parts) does not repeat it
  const sayNow = H.tr(lv.say);
  if (sayNow !== lastSay.text || Date.now() - lastSay.at > 180000) H.later(() => H.speak(sayNow), 400);
  lastSay = { text: sayNow, at: Date.now() };
  const game = $('.game');
  const say = (text, cls = 'bad', voice = true) => { fb.className = `feedback ${cls}`; fb.innerHTML = text; if (voice) H.speak(Array.isArray(voice) ? voice : fb.textContent); };   // voice: true, false, or the lines to read
  const nope = el => { H.sfx.oops(); el?.classList.remove('nope'); void el?.offsetWidth; el?.classList.add('nope'); };
  return { game, fb, say, nope };
}
let lastSay = { text: '', at: 0 };
export const starsFrom = mistakes => Math.max(1, 3 - mistakes);

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Round-by-round helper: next round after a short pause, or the win dialog after the last one.
export function rounds(H, game, say, count, draw, onWin) {
  let i = 0;
  return {
    get i() { return i; },
    next(delay = 1300) {
      i++;
      if (i >= count) { setTimeout(onWin, 900); return; }
      setTimeout(() => { if (game.isConnected) { say('', 'info', false); draw(i); } }, delay);
    },
  };
}

// ───────── Lettered grid shared by the zone 10 games ─────────
// cell(x, y) returns the inside of each square. Columns A.. on top, rows numbered from the bottom.
export function gridHtml(w, h, cell, cls = '') {
  let html = `<div class="cgrid ${cls}" style="--w:${w};--h:${h}"><span class="cg-corner"></span>`;
  for (let x = 0; x < w; x++) html += `<span class="cg-col">${COLS[x]}</span>`;
  for (let y = 0; y < h; y++) {
    html += `<span class="cg-row">${h - y}</span>`;
    for (let x = 0; x < w; x++) html += `<button class="cg-cell" data-x="${x}" data-y="${y}" aria-label="${cellName(x, y, h)}">${cell(x, y)}</button>`;
  }
  return html + '</div>';
}

// ───────── Multiple-choice rounds (zone 11 maths games) ─────────
// Each round: { ask: [vi, en], options: [text | [vi, en]], answer: index, log, why?: [vi, en] }.
// picture(rd, H, lv) draws the round above the question. Returns a screen (def, lv, H) -> stop.
export function quizScreen(picture, winText, { logKind = 'm' } = {}) {
  return (def, lv, H) => {
    let mistakes = 0, busy = false;
    const { game, say, nope } = frame(def, lv, H, `<div class="qz-pic"></div><p class="qz-ask"></p><div class="row center qz-opts"></div><p class="center muted round-n"></p>`, { dragHelp: false });
    const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(winText)}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
    const txt = o => (Array.isArray(o) ? H.tr(o) : String(o));
    function draw(i) {
      const rd = lv.rounds[i];
      $('.qz-pic', game).innerHTML = picture(rd, H, lv);
      $('.qz-ask', game).innerHTML = H.tr(rd.ask);
      $('.qz-opts', game).innerHTML = rd.options.map((o, k) => `<button class="btn big qz-opt" data-o="${k}">${esc(txt(o))}</button>`).join('');
      $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
      // the first question after the instruction (it waits for it; not when the instruction already says it); a round
      // already answered is not read; the next question cuts what is left of the last one (a kid who answers fast)
      const ask = $('.qz-ask', game).textContent.trim();
      if (i > 0) H.speak(ask, { cut: true });
      else if (ask && !H.tr(lv.say || '').includes(ask)) H.later(() => { if (R.i === 0) H.speak(ask); }, 450);
      busy = false;
    }
    draw(0);
    game.addEventListener('click', e => {
      const o = e.target.closest('.qz-opt');
      if (!o || busy || o.disabled) return;
      const rd = lv.rounds[R.i];
      if (+o.dataset.o !== rd.answer) {
        mistakes++; H.logResult(logKind, rd.log, false); nope(o); o.disabled = true;
        say(H.tr(rd.why || ['Chưa đúng, nhìn kỹ hình rồi thử lại nhé.', 'Not quite. Look at the picture again and try once more.']));
        return;
      }
      H.logResult(logKind, rd.log, true); H.sfx.collect(); busy = true;
      o.classList.add('ok'); say(`✅ ${esc(txt(rd.options[rd.answer]))}`, 'good', false);
      R.next();
    });
    return () => {};
  };
}
