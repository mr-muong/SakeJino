// Screens for the Vietnamese language games (vietnamese.js) and the Coordinate Bridge grid games (grid.js).
// Same building blocks as games.js: frame() draws the page, dragDrop() moves cards, H.win() ends the level.
import { dragDrop, frame, starsFrom } from './games.js';
import { SPELL_SETS, PUNCT_NAME } from './vietnamese.js';
import { COLS, cellName } from './grid.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Round-by-round helper: next round after a short pause, or the win dialog after the last one.
function rounds(H, game, say, count, draw, onWin) {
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

// ───────── Vietnamese spelling ─────────
export function vspell(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="vs-line"><span class="vs-emoji"></span><span class="vs-phrase"></span><button class="btn icon" data-act="hearvi" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="tray vs-tray"></div>
    <p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.rounds.map(x => esc(x.full)).join(' · ')}</p>`, H.tr(['Viết đúng chính tả rồi!', 'All spelled right!'])));
  const hear = () => { const rd = lv.rounds[R.i]; if (rd && !H.speakVi(rd.full, { force: true })) H.toast(H.t('noVoice')); };
  function draw(i) {
    const rd = lv.rounds[i];
    $('.vs-emoji', game).textContent = rd.emoji;
    $('.vs-phrase', game).innerHTML = esc(rd.phrase).replace('~', '<span class="vs-slot" data-drop="slot">?</span>');
    $('.vs-tray', game).innerHTML = rd.options.map((o, k) => `<span class="chip-word" data-drag="${k}">${esc(o)}</span>`).join('');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  $('[data-act="hearvi"]', game).onclick = hear;
  draw(0); setTimeout(() => { if (game.isConnected) H.speakVi(lv.rounds[0].full); }, 2800);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'slot') return;
    const rd = lv.rounds[R.i], pick = rd.options[+el.dataset.drag];
    if (pick !== rd.answer) {
      mistakes++; H.logResult('v', rd.full, false); nope(tgt);
      say(`${H.tr(['Chưa đúng: viết là', 'Not quite: it is spelled'])} <b>${esc(rd.answer)}</b>. ${H.tr(SPELL_SETS[rd.set].rule)}`);
      return;
    }
    H.logResult('v', rd.full, true); H.sfx.collect(); busy = true;
    tgt.textContent = rd.answer; tgt.classList.add('ok');
    say(`✅ ${esc(rd.full)}`, 'good', false); H.speakVi(rd.full);
    R.next();
  });
}

// ───────── Sort words / sentences into baskets ─────────
export function vsort(def, lv, H) {
  let mistakes = 0, left = lv.items.length;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="tray s-tray vsort-tray">${lv.items.map(it => `<div class="scard vcard ${lv.set === 'pattern' ? 'long' : ''}" data-drag="${it.id}"><b>${esc(it.text)}</b></div>`).join('')}</div>
    <div class="baskets n${lv.baskets.length}">
      ${lv.baskets.map(b => `<div class="basket" data-drop="${b.k}"><span class="b-head">${H.tr(b.name)}</span><small class="b-ask">${H.tr(b.ask)}</small><div class="b-in"></div></div>`).join('')}
    </div>`);
  return dragDrop(game, (el, tgt) => {
    const it = lv.items[+el.dataset.drag];
    if (tgt.dataset.drop !== it.g) {
      mistakes++; nope(el); H.logResult('v', it.text, false);
      const right = lv.baskets.find(b => b.k === it.g);
      say(`"${esc(it.text)}" → ${H.tr(right.name)}`);
      return;
    }
    H.logResult('v', it.text, true);
    el.removeAttribute('data-drag'); el.classList.add('in');
    $('.b-in', tgt).append(el); H.sfx.collect(); say('', 'good', false); H.speakVi(it.text);
    if (--left === 0) H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('sortDone')}</p>`, H.t('sortDone'));
  });
}

// ───────── Punctuation ─────────
export function punct(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="pu-line"></div>
    <div class="tray pu-tray">${lv.options.map(m => `<span class="chip-mark" data-drag="${esc(m)}">${esc(m)}</span>`).join('')}</div>
    <p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Dấu câu nào cũng đúng chỗ!', 'Every mark in the right place!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    $('.pu-line', game).innerHTML = `${esc(rd.before)}<span class="pu-slot" data-drop="slot"></span>${esc(rd.after)}`;
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  return dragDrop(game, (el, tgt) => {
    if (busy || tgt.dataset.drop !== 'slot') return;
    const rd = lv.rounds[R.i], m = el.dataset.drag;
    if (m !== rd.mark) {
      mistakes++; H.logResult('v', rd.full, false); nope(tgt);
      say(H.tr(['Đọc lại câu: đây là câu kể, câu hỏi hay câu reo lên?', 'Read it again: is it telling, asking, or an excited shout?']));
      return;
    }
    H.logResult('v', rd.full, true); H.sfx.collect(); busy = true;
    tgt.textContent = m; tgt.classList.add('ok');
    say(`✅ ${H.tr(PUNCT_NAME[m])}`, 'good', false); H.speakVi(rd.full);
    R.next();
  });
}

// ───────── Same / opposite meaning ─────────
export function pairs(def, lv, H) {
  let mistakes = 0, left = 0;
  const { game, say, nope } = frame(def, lv, H, `<h2 class="center pr-title"></h2><div class="pr-board"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${esc(lv.expr)}</p>`, H.tr(['Nối đúng hết rồi!', 'All matched!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    left = rd.left.length;
    $('.pr-title', game).textContent = rd.mode === 'opp' ? H.tr(['↔️ Trái nghĩa', '↔️ Opposites']) : H.tr(['🟰 Cùng nghĩa', '🟰 Same meaning']);
    $('.pr-board', game).innerHTML = `<div class="pr-left">${rd.left.map((w, k) => `<div class="pr-word" data-drop="${k}"><b>${esc(w)}</b><span class="pr-slot"></span></div>`).join('')}</div>
      <div class="tray pr-tray">${rd.right.map((w, k) => `<span class="chip-word" data-drag="${k}">${esc(w)}</span>`).join('')}</div>`;
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
  }
  draw(0);
  return dragDrop(game, (el, tgt) => {
    const rd = lv.rounds[R.i];
    const word = rd.right[+el.dataset.drag], host = rd.left[+tgt.dataset.drop];
    if (host == null || $('.pr-slot', tgt).textContent) return;
    if (rd.match[host] !== word) {
      mistakes++; nope(el); H.logResult('v', `${host} – ${rd.match[host]}`, false);
      say(H.tr(rd.mode === 'opp' ? [`"${word}" không trái nghĩa với "${host}".`, `"${word}" is not the opposite of "${host}".`] : [`"${word}" không cùng nghĩa với "${host}".`, `"${word}" does not mean the same as "${host}".`]));
      return;
    }
    H.logResult('v', `${host} – ${word}`, true); H.sfx.collect(); say('', 'good', false);
    $('.pr-slot', tgt).textContent = word; tgt.classList.add('ok'); el.remove(); H.speakVi(`${host}, ${word}`);
    if (--left === 0) R.next(900);
  });
}

// ───────── Reading ─────────
export function vread(def, lv, H) {
  let q = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <article class="vr-text"><h2>${lv.emoji} ${esc(lv.title2)} <button class="btn icon" data-act="readvi" aria-label="${H.t('listen')}">🔊</button></h2><p>${esc(lv.text)}</p></article>
    <div class="vr-q"></div>`);
  $('[data-act="readvi"]', game).onclick = () => { if (!H.speakVi(`${lv.title2}. ${lv.text}`, { force: true })) H.toast(H.t('noVoice')); };
  const draw = () => {
    const it = lv.qs[q];
    $('.vr-q', game).innerHTML = `<p class="vr-ask"><span class="pill">${q + 1}/${lv.qs.length}</span> ${esc(it.q)}</p>
      <div class="vr-opts">${it.options.map(o => `<button class="btn vr-opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    busy = false;
  };
  draw();
  game.addEventListener('click', e => {
    const b = e.target.closest('.vr-opt');
    if (!b || busy) return;
    const it = lv.qs[q];
    if (b.dataset.o !== it.answer) {
      mistakes++; H.logResult('v', `${lv.title2}: ${it.q}`, false); nope(b); b.disabled = true;
      say(H.tr(['Chưa đúng. Đọc lại đoạn văn để tìm nhé.', 'Not quite. Look for it in the passage.']));
      return;
    }
    H.logResult('v', `${lv.title2}: ${it.q}`, true); H.sfx.collect(); busy = true;
    b.classList.add('ok'); say(`✅ ${esc(it.answer)}`, 'good', false);
    q++;
    if (q === lv.qs.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Đọc hiểu giỏi lắm!', 'Great reading!'])}</p>`, H.tr(['Đọc hiểu giỏi lắm!', 'Great reading!'])), 900); return; }
    setTimeout(() => { if (game.isConnected) { say('', 'info', false); draw(); } }, 1100);
  });
  return () => {};
}

// ───────── Lettered grid shared by the zone 10 games ─────────
// cell(x, y) returns the inside of each square. Columns A.. on top, rows numbered from the bottom.
function gridHtml(w, h, cell, cls = '') {
  let html = `<div class="cgrid ${cls}" style="--w:${w};--h:${h}"><span class="cg-corner"></span>`;
  for (let x = 0; x < w; x++) html += `<span class="cg-col">${COLS[x]}</span>`;
  for (let y = 0; y < h; y++) {
    html += `<span class="cg-row">${h - y}</span>`;
    for (let x = 0; x < w; x++) html += `<button class="cg-cell" data-x="${x}" data-y="${y}" aria-label="${cellName(x, y, h)}">${cell(x, y)}</button>`;
  }
  return html + '</div>';
}

// ───────── Coordinates ─────────
export function coord(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<p class="cg-ask"></p><div class="cg-wrap"></div><div class="row center cg-opts"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Bé đọc tọa độ giỏi quá!', 'You read coordinates like a map maker!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => (rd.mode === 'name' && x === rd.x && y === rd.y ? `<span class="cg-pic">${rd.emoji}</span>` : ''));
    $('.cg-ask', game).innerHTML = rd.mode === 'find' ? H.tr([`Chạm vào ô <b class="cg-name">${rd.label}</b>`, `Tap square <b class="cg-name">${rd.label}</b>`])
      : H.tr([`${rd.emoji} đang ở ô nào?`, `Which square is ${rd.emoji} on?`]);
    $('.cg-opts', game).innerHTML = rd.mode === 'name' ? rd.options.map(o => `<button class="btn big cg-opt" data-o="${o}">${o}</button>`).join('') : '';
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    if (busy) return;
    const rd = lv.rounds[R.i];
    const c = e.target.closest('.cg-cell'), o = e.target.closest('.cg-opt');
    if (rd.mode === 'find' && c) {
      const x = +c.dataset.x, y = +c.dataset.y;
      if (x !== rd.x || y !== rd.y) { mistakes++; H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, false); nope(c); say(H.tr([`Đó là ô ${cellName(x, y, lv.h)}. Tìm cột ${rd.label[0]} trước nhé.`, `That is ${cellName(x, y, lv.h)}. Find column ${rd.label[0]} first.`])); return; }
      c.classList.add('hit'); c.textContent = '⭐';
    } else if (rd.mode === 'name' && o) {
      if (o.dataset.o !== rd.label) { mistakes++; H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, false); nope(o); o.disabled = true; say(H.tr(['Chưa đúng. Chữ của cột trước, số của hàng (đếm từ dưới lên) sau.', 'Not quite. Column letter first, then the row number (from the bottom).'])); return; }
      o.classList.add('ok');
    } else return;
    H.logResult('m', `${H.tr(['ô', 'square'])} ${rd.label}`, true);
    busy = true; H.sfx.collect(); say(`✅ ${rd.label}`, 'good', false);
    R.next();
  });
  return () => {};
}

// ───────── Coordinate word hunt ─────────
export function gridword(def, lv, H) {
  let mistakes = 0, k = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<div class="gw-clues"></div><div class="gw-slots"></div><div class="cg-wrap"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${lv.rounds.map(x => `${x.emoji} ${x.word}`).join(' · ')}</p>`, H.tr(['Tìm ra hết các từ rồi!', 'You found every word!'])));
  function draw(i) {
    const rd = lv.rounds[i];
    k = 0;
    $('.gw-clues', game).innerHTML = rd.path.map((p, j) => `<span class="gw-clue ${j === 0 ? 'now' : ''}">${p.label}</span>`).join('<span class="oarrow">→</span>');
    $('.gw-slots', game).innerHTML = rd.path.map(() => '<i></i>').join('');
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => `<b>${rd.grid[y][x]}</b>`, 'letters');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    const c = e.target.closest('.cg-cell');
    if (!c || busy) return;
    const rd = lv.rounds[R.i], want = rd.path[k];
    const x = +c.dataset.x, y = +c.dataset.y;
    if (x !== want.x || y !== want.y) { mistakes++; nope(c); say(H.tr([`Đó là ô ${cellName(x, y, lv.h)}. Cần tìm ô ${want.label}.`, `That is ${cellName(x, y, lv.h)}. Look for ${want.label}.`])); return; }
    H.sfx.collect(); c.classList.add('hit');
    $$('.gw-slots i', game)[k].textContent = rd.grid[y][x];
    $$('.gw-clue', game)[k].classList.replace('now', 'done');
    k++;
    $$('.gw-clue', game)[k]?.classList.add('now');
    if (k === rd.path.length) {
      busy = true; H.logResult('v', rd.word, true);
      say(`✅ ${rd.emoji} <b>${rd.word}</b>`, 'good', false); H.speakVi(rd.word.toLowerCase());
      R.next(1600);
    }
  });
  return () => {};
}

// ───────── Fence: perimeter and area ─────────
export function fence(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `<p class="fe-ask"></p><div class="fe-pic"></div><div class="row center fe-opts"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p class="equation">${esc(lv.expr.replace(/P=/g, H.tr(['chu vi ', 'perimeter '])).replace(/S=/g, H.tr(['diện tích ', 'area '])))}</p>`, H.tr(['Rào vườn xong rồi!', 'The gardens are fenced!'])));
  function svg(rd) {
    const u = 34, pad = 10, W = 7, Hh = 5;
    const set = new Set(rd.cells.map(([x, y]) => `${x},${y}`));
    let s = `<svg viewBox="0 0 ${W * u + pad * 2} ${Hh * u + pad * 2}" class="fe-svg" role="img">`;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) s += `<rect x="${pad + x * u}" y="${pad + y * u}" width="${u}" height="${u}" class="fe-sq ${set.has(`${x},${y}`) ? 'in' : ''}"/>`;
    for (const [x, y] of rd.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (set.has(`${x + dx},${y + dy}`)) continue;
      const x1 = pad + (dx === 1 ? x + 1 : x) * u, y1 = pad + (dy === 1 ? y + 1 : y) * u;
      const x2 = dx ? x1 : x1 + u, y2 = dy ? y1 : y1 + u;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="fe-edge"/>`;
    }
    return s + '</svg>';
  }
  function draw(i) {
    const rd = lv.rounds[i];
    $('.fe-ask', game).innerHTML = rd.mode === 'perim' ? H.tr(['🪵 Cần bao nhiêu <b>đoạn rào</b> để rào quanh vườn? (chu vi)', '🪵 How many <b>fence pieces</b> go around the garden? (perimeter)'])
      : H.tr(['🌱 Mảnh vườn có bao nhiêu <b>ô vuông</b>? (diện tích)', '🌱 How many <b>squares</b> is the garden? (area)']);
    $('.fe-pic', game).innerHTML = svg(rd);
    $('.fe-pic', game).classList.toggle('perim', rd.mode === 'perim');
    $('.fe-opts', game).innerHTML = rd.options.map(o => `<button class="btn big fe-opt" data-o="${o}">${o}</button>`).join('');
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
  }
  draw(0);
  game.addEventListener('click', e => {
    const o = e.target.closest('.fe-opt');
    if (!o || busy) return;
    const rd = lv.rounds[R.i], key = `${rd.mode === 'perim' ? H.tr(['chu vi', 'perimeter']) : H.tr(['diện tích', 'area'])} ${rd.w}×${rd.h}${rd.cut ? ' L' : ''} = ${rd.answer}`;
    if (+o.dataset.o !== rd.answer) {
      mistakes++; H.logResult('m', key, false); nope(o); o.disabled = true;
      say(rd.mode === 'perim' ? H.tr(['Chưa đúng. Đếm từng đoạn rào nâu quanh mép vườn, đánh dấu chỗ bắt đầu.', 'Not quite. Count each brown fence piece around the edge; remember where you started.'])
        : H.tr(['Chưa đúng. Đếm các ô xanh, từng hàng một.', 'Not quite. Count the green squares, one row at a time.']));
      return;
    }
    H.logResult('m', key, true); busy = true; H.sfx.collect(); o.classList.add('ok');
    say(`✅ ${rd.answer}`, 'good', false);
    R.next();
  });
  return () => {};
}

// ───────── Compass directions (English) ─────────
export function compass(def, lv, H) {
  let mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="cp-top"><span class="cp-rose" aria-hidden="true"><b class="n">N</b><b class="e">E</b><b class="s">S</b><b class="w">W</b>🧭</span>
      <p class="cp-text"></p><button class="btn icon" data-act="hearen" aria-label="${H.t('listen')}">🔊</button></div>
    <div class="cg-wrap"></div><p class="center muted round-n"></p>`);
  const R = rounds(H, game, say, lv.rounds.length, i => draw(i), () => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Bé đi đúng đường rồi!', 'You followed the directions!'])}</p>`, H.tr(['Giỏi quá!', 'Great!'])));
  const hear = () => { const rd = lv.rounds[R.i]; if (rd && !H.speakEn(rd.text, { force: true })) H.toast(H.t('noVoice')); };
  function draw(i) {
    const rd = lv.rounds[i];
    $('.cp-text', game).textContent = rd.text;
    $('.cg-wrap', game).innerHTML = gridHtml(lv.w, lv.h, (x, y) => (x === rd.start.x && y === rd.start.y ? '<span class="cg-pic">🧒</span>' : ''));
    $('.round-n', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    busy = false;
    setTimeout(() => { if (game.isConnected && R.i === i) hear(); }, i ? 300 : 2800);
  }
  $('[data-act="hearen"]', game).onclick = hear;
  draw(0);
  game.addEventListener('click', e => {
    const c = e.target.closest('.cg-cell');
    if (!c || busy) return;
    const rd = lv.rounds[R.i];
    if (+c.dataset.x !== rd.end.x || +c.dataset.y !== rd.end.y) {
      mistakes++; H.logResult('w', rd.text, false); nope(c);
      say(H.tr(['Chưa đúng. Đi từng chặng một từ chỗ 🧒: north lên, south xuống, east sang phải, west sang trái.', 'Not quite. One part at a time from 🧒: north up, south down, east right, west left.']));
      return;
    }
    H.logResult('w', rd.text, true); busy = true; H.sfx.collect();
    // show the path
    let x = rd.start.x, y = rd.start.y;
    const cells = $$('.cg-cell', game);
    const DIR = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    for (const [d, m] of rd.moves) for (let k = 0; k < m; k++) { x += DIR[d][0]; y += DIR[d][1]; cells[y * lv.w + x]?.classList.add('trail'); }
    c.classList.add('hit'); c.textContent = '🏁';
    say(`✅ ${rd.label}`, 'good', false);
    R.next(1600);
  });
  return () => {};
}

export const SCREENS2 = { vspell, vsort, punct, pairs, vread, coord, gridword, fence, compass };
export { cap };
