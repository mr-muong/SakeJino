// Mini-game 'write': English writing with big letter tiles, no device keyboard (THIET-KE-DOC-VIET.md).
//   gen.mode 'word'     : see the picture, hear the word, fill in the missing letters (gen.hide letters; default all but the first)
//   gen.mode 'sentence' : a pattern sentence of the unit with one word missing: write the whole word
//   gen.mode 'free'     : answer a question in a sentence frame with a word of one's own (a–z keyboard)
// A wrong letter turns red; 3 tries, then the answer is shown. Never a dead end: 'free' can skip a question.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, frame, pair, esc } from './kit.js';
import { UNIT_SENTENCES } from './order.js';
import { wordPool, hasPic, allWords } from '../words.js';

const ABC = 'abcdefghijklmnopqrstuvwxyz';
const TRIES = 3;
const plain = w => /^[a-z]{2,}$/.test(w.en);
const uniq = list => [...new Map(list.map(w => [w.en, w])).values()];
const withMark = (s, vi) => (/[.?!]$/.test(s) ? s : s + ((/[?!]$/.exec(String(vi).trim()) || ['.'])[0]));
// question and sentence frame for 'free' (the child's word goes in the gap)
const FRAMES = [
  ['What can you see?', 'Bạn nhìn thấy gì?', 'I can see a', '.'],
  ['What do you like?', 'Bạn thích gì?', 'I like the', '.'],
  ['What is it?', 'Đây là cái gì?', 'It is a', '.'],
  ['What do you have?', 'Bạn có gì?', 'I have a', '.'],
];
// 'a' before a vowel sound becomes 'an' (I can see an egg)
const fit = (before, w) => (/ a$/.test(before) && /^[aeiou]/.test(w) ? before.replace(/ a$/, ' an') : before);
// the letters to find, and a few others to choose from
const tilesFor = (r, letters) => r.shuffle([...letters, ...r.shuffle([...ABC].filter(c => !letters.includes(c))).slice(0, letters.length > 4 ? 3 : 2)]);

// ───────── gen ─────────
function genWrite(def, r, opts) {
  const mode = def.gen.mode || 'word';
  const unit = opts.unit || 0, n = def.gen.rounds || (mode === 'free' ? 2 : 4);
  const words = uniq(wordPool(unit).filter(hasPic).filter(plain));
  let rounds;
  if (mode === 'sentence') {
    const sents = UNIT_SENTENCES[def.gen.pool || Math.abs(unit)] || [];
    const known = new Set(words.map(w => w.en));
    rounds = r.shuffle(sents).map(([s, emoji, vi]) => {
      const toks = withMark(s, vi).split(' ');
      const bare = toks.map(x => x.replace(/[^A-Za-z]/g, '').toLowerCase());
      // the gap: a word of the unit, else the longest plain word
      let gap = bare.findIndex(w => known.has(w));
      if (gap < 0) gap = bare.reduce((b, w, k) => (/^[a-z]{3,}$/.test(w) && toks[k] === w && w.length > (b < 0 ? 0 : bare[b].length) ? k : b), -1);
      if (gap < 0) return null;
      const w = bare[gap];
      return { toks, gap, en: w, emoji, vi, hidden: [...w].map((_, k) => k), tiles: tilesFor(r, [...w]) };
    }).filter(Boolean).slice(0, n);
  } else if (mode === 'free') {
    rounds = r.shuffle(FRAMES).slice(0, n).map(([q, qvi, before, after]) => ({ q, qvi, before, after, ideas: r.shuffle(words).slice(0, 4).map(w => ({ en: w.en, emoji: w.emoji })) }));
  } else {
    rounds = r.shuffle(words).slice(0, n).map(w => {
      const all = def.gen.hide === 'all', k = Math.min(def.gen.hide || w.en.length, w.en.length - (all ? 0 : 1));
      const hidden = r.shuffle([...w.en].map((_, i) => i).slice(all ? 0 : 1)).slice(0, k).sort((a, b) => a - b);
      return { en: w.en, vi: w.vi, emoji: w.emoji, hidden, tiles: tilesFor(r, hidden.map(i => w.en[i])) };
    });
  }
  return {
    kind: 'write', mode, rounds,
    say: mode === 'free' ? pair('Đọc câu hỏi, rồi chạm các chữ để tự viết một từ tiếng Anh vào chỗ trống!', 'Read the question, then touch the letters to write your own English word!')
      : mode === 'sentence' ? pair('Nghe câu (bấm 🔊), rồi chạm các chữ để viết từ còn thiếu!', 'Listen to the sentence (press 🔊), then touch the letters to write the missing word!')
        : pair('Nhìn hình, nghe từ (bấm 🔊), rồi chạm các chữ để viết cho đủ!', 'Look at the picture, listen (press 🔊), then touch the letters to finish the word!'),
    hints: [pair('Bấm 🔊 để nghe lại. Chạm một chữ đã viết để bỏ nó ra.', 'Press 🔊 to listen again. Touch a letter you wrote to take it back.'),
      pair('Đọc thầm từng âm: mỗi âm là một hai chữ cái. Chữ đỏ là chữ chưa đúng.', 'Say each sound quietly: each sound is one or two letters. Red letters are not right yet.')],
  };
}

// ───────── screen ─────────
function write(def, lv, H) {
  const t = H.t, free = lv.mode === 'free';
  const { game, say } = frame(def, lv, H, `
    <div class="wr-card"><div class="wr-pic"></div><p class="wr-q"></p><p class="wr-vi"></p>
      <div class="wr-line" aria-live="polite"></div>
      <div class="wr-ideas"></div></div>
    <div class="wr-tiles"></div>
    <div class="row wr-acts"><button class="btn" data-act="back" aria-label="${t('wrBack')}">⌫</button>
      <button class="btn" data-act="skip" hidden>${t('wrSkip')}</button>
      <button class="btn primary" data-act="check">✓ ${t('wrCheck')}</button>
      <button class="btn primary" data-act="next" hidden></button></div>
    <p class="center muted wr-count"></p>`, { dragHelp: false });
  let i = 0, mistakes = 0, tries = 0, done = false, typed = [], slots = [], used = [];
  const cur = () => lv.rounds[i];

  const hear = () => {
    const r = cur(); if (!game.isConnected) return;
    H.speakEn(free ? r.q : lv.mode === 'sentence' ? r.toks.join(' ') : r.en, { force: true });
  };
  function start() {
    const r = cur();
    tries = 0; done = false; typed = []; used = [];
    slots = free ? [] : [...r.en].map((c, k) => (r.hidden.includes(k) ? '' : c));
    $('.wr-pic', game).textContent = free ? '✍️' : r.emoji;
    $('.wr-q', game).textContent = free ? r.q : '';
    $('.wr-vi', game).textContent = free ? r.qvi : lv.mode === 'sentence' ? r.vi : r.vi || '';
    $('.wr-ideas', game).innerHTML = free ? `<small>${t('wrIdeas')}</small> ${r.ideas.map(w => `<button class="wr-idea" data-say="${esc(w.en)}" aria-label="${esc(w.en)}">${w.emoji}</button>`).join('')}` : '';
    $('.wr-count', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    $('[data-act="next"]', game).hidden = true; $('[data-act="check"]', game).hidden = false;
    $('[data-act="skip"]', game).hidden = true;
    tiles(); line();
  }
  const tiles = () => {
    const r = cur(), list = free ? [...ABC] : r.tiles;
    $('.wr-tiles', game).className = `wr-tiles${free ? ' abc' : ''}`;
    $('.wr-tiles', game).innerHTML = list.map((c, k) => `<button class="wr-tile" data-tile="${k}" ${!free && used.includes(k) ? 'disabled' : ''}>${c}</button>`).join('');
  };
  // the word being written: fixed letters, written letters (tap one to take it back), empty boxes
  const word = (cls = []) => (free
    ? `${typed.map((c, k) => `<button class="wr-slot on" data-slot="${k}">${c}</button>`).join('')}${typed.length < 12 ? '<span class="wr-slot empty"></span>' : ''}`
    : slots.map((c, k) => (cur().hidden.includes(k)
      ? `<button class="wr-slot ${c ? 'on' : 'empty'} ${cls[k] || ''}" data-slot="${k}" ${done ? 'disabled' : ''}>${c}</button>`
      : `<span class="wr-slot fixed">${c}</span>`)).join(''));
  const line = (cls) => {
    const r = cur();
    const w = `<span class="wr-word">${word(cls)}</span>`;
    $('.wr-line', game).innerHTML = free ? `<span>${esc(fit(r.before, typed.join('')))}</span> ${w}<span>${esc(r.after)}</span>`
      : lv.mode === 'sentence' ? r.toks.map((x, k) => (k === r.gap ? w + esc(x.replace(/^[A-Za-z]+/, '')) : `<span>${esc(x)}</span>`)).join(' ')
        : w;
  };

  function put(k) {
    if (done) return;
    H.sfx.tap();
    if (free) { if (typed.length < 12) typed.push(ABC[k]); line(); return; }
    const at = slots.findIndex((c, x) => !c && cur().hidden.includes(x));
    if (at < 0) return;
    slots[at] = cur().tiles[k]; used.push(k); slots[`t${at}`] = k;
    tiles(); line();
  }
  function takeBack(k) {
    if (done) return;
    if (free) { typed.splice(k, 1); line(); return; }
    if (!slots[k]) return;
    used = used.filter(x => x !== slots[`t${k}`]); slots[k] = ''; delete slots[`t${k}`];
    tiles(); line();
  }
  function back() {
    if (free) { typed.pop(); line(); return; }
    const last = [...cur().hidden].reverse().find(k => slots[k]);
    if (last != null) takeBack(last);
  }
  function check() {
    if (done) return;
    const r = cur();
    if (free) {
      const w = typed.join('');
      if (w.length < 2) { say(t('wrEmpty'), 'bad'); return; }
      const hit = KNOWN().get(w);
      const said = `${fit(r.before, w)} ${w}${r.after}`;
      if (hit) { done = true; H.sfx.collect(); say(`${hit.emoji || '⭐'} ${t('wrFreeOk', { w: esc(said) })}`, 'good', false); H.speakEn(said, { force: true }); line(); return finishRound(); }
      tries++;
      say(t('wrFreeUnknown'), 'bad');
      if (tries >= 2) $('[data-act="skip"]', game).hidden = false;
      return;
    }
    if (r.hidden.some(k => !slots[k])) { say(t('wrEmpty'), 'bad'); return; }
    const wrong = r.hidden.filter(k => slots[k] !== r.en[k]);
    if (!wrong.length) { done = true; H.sfx.collect(); say(`${r.emoji} ${t('wrGood')}`, 'good', false); H.speakEn(lv.mode === 'sentence' ? r.toks.join(' ') : r.en, { force: true }); line(); return finishRound(); }
    tries++; mistakes++; H.sfx.oops();
    const cls = []; wrong.forEach(k => { cls[k] = 'bad'; });
    if (tries >= TRIES) {   // show the answer and go on
      done = true; r.hidden.forEach(k => { slots[k] = r.en[k]; }); line(r.hidden.map(() => 'shown'));
      say(t('wrShow', { w: esc(r.en) }), 'bad', false); H.speakEn(r.en, { force: true });
      return finishRound();
    }
    line(cls); say(t('wrAgain', { n: TRIES - tries }), 'bad', false);
  }
  function finishRound() {
    $('[data-act="check"]', game).hidden = true; $('[data-act="skip"]', game).hidden = true;
    const b = $('[data-act="next"]', game); b.hidden = false;
    b.textContent = i < lv.rounds.length - 1 ? `${t('wrNext')} →` : `${t('wrDone')} ✓`;
    $$('.wr-tile', game).forEach(x => { x.disabled = true; });
  }
  function next() {
    if (i < lv.rounds.length - 1) { i++; say('', 'info', false); start(); setTimeout(hear, 300); return; }
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    H.win(def, stars, mistakes, `<p class="big-emoji">${free ? '✍️' : lv.rounds.map(x => x.emoji).join(' ')}</p>`, t('wrAllDone'));
  }

  game.addEventListener('click', e => {
    const el = e.target.closest('[data-tile],[data-slot],[data-act],[data-say]');
    if (!el || !game.contains(el)) return;
    if (el.dataset.tile != null) put(+el.dataset.tile);
    else if (el.dataset.slot != null) takeBack(+el.dataset.slot);
    else if (el.dataset.say) H.speakEn(el.dataset.say, { force: true });
    else if (el.dataset.act === 'back') back();
    else if (el.dataset.act === 'check') check();
    else if (el.dataset.act === 'next') next();
    else if (el.dataset.act === 'skip') { mistakes++; done = true; finishRound(); next(); }
  });
  $('.wr-card', game).insertAdjacentHTML('beforeend', `<button class="btn wr-hear" data-act="hear">🔊 ${t('wrHear')}</button>`);
  $('[data-act="hear"]', game).onclick = hear;
  start();
  H.later(hear, 2600);
}
// every English word of the site (for 'free': a word the site knows is accepted)
let known = null;
const KNOWN = () => known || (known = new Map(allWords().map(w => [w.en, w])));

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (!lv.rounds.length) return bad(id, 'không có câu viết');
  for (const r of lv.rounds) {
    if (lv.mode === 'free') { if (!r.ideas.length) return bad(id, 'viết tự do: không có từ gợi ý'); continue; }
    if (!/^[a-z]+$/.test(r.en)) return bad(id, `từ viết lạ: ${r.en}`);
    if (!r.hidden.length) return bad(id, `không có chữ nào để viết: ${r.en}`);
    const need = r.hidden.map(k => r.en[k]).sort().join(''), have = r.tiles.join('');
    for (const c of need) if (!have.includes(c)) return bad(id, `thiếu ô chữ ${c} cho ${r.en}`);
  }
  return `viết (${lv.mode}): ${lv.rounds.map(r => r.en || r.q).join(', ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  wrHear: ['Nghe', 'Listen'], wrBack: ['Xóa chữ', 'Delete'], wrCheck: ['Kiểm tra', 'Check'], wrSkip: ['Bỏ qua câu này', 'Skip this one'],
  wrNext: ['Tiếp', 'Next'], wrDone: ['Xong', 'Finish'], wrIdeas: ['Gợi ý:', 'Ideas:'],
  wrEmpty: ['Con viết cho đủ chữ rồi bấm Kiểm tra nhé!', 'Fill in all the letters, then press Check!'],
  wrGood: ['Viết đúng rồi! Giỏi quá!', 'Well written!'],
  wrAgain: ['Chữ màu đỏ chưa đúng. Chạm vào để bỏ ra rồi viết lại (còn {n} lần).', 'The red letters are not right. Touch them to take them back and try again ({n} left).'],
  wrShow: ['Từ đúng là <b>{w}</b>. Con nhìn kỹ rồi đi tiếp nhé!', 'The word is <b>{w}</b>. Look carefully, then go on!'],
  wrFreeOk: ['Hay quá: "{w}"', 'Nice: "{w}"'],
  wrFreeUnknown: ['Máy chưa biết từ này. Con kiểm tra lại chữ, hoặc chạm một hình gợi ý để nghe từ khác nhé!', 'The machine does not know this word. Check the letters, or touch an idea to hear another word!'],
  wrAllDone: ['Con viết tiếng Anh giỏi quá!', 'Great English writing!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.game-write { display: grid; gap: .8rem; }
.game-write [hidden] { display: none !important; }
.wr-card { text-align: center; padding: .6rem; border-radius: 16px; background: var(--card2, rgba(0,0,0,.03)); display: grid; gap: .3rem; justify-items: center; }
.wr-pic { font-size: 3rem; line-height: 1.1; }
.wr-q { font-size: 1.4rem; font-weight: 900; margin: 0; }
.wr-q:empty, .wr-vi:empty, .wr-ideas:empty { display: none; }
.wr-vi { color: var(--muted, #666); margin: 0; }
.wr-line { font-size: 1.35rem; font-weight: 800; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: .3rem; margin: .3rem 0; }
.wr-word { display: inline-flex; gap: .2rem; flex-wrap: wrap; }
.wr-slot { font: inherit; min-width: 2rem; height: 2.5rem; padding: 0 .2rem; border-radius: 8px; display: inline-grid; place-items: center; border: 2px solid rgba(0,0,0,.25); background: #fff; color: inherit; }
.wr-slot.fixed { border-color: transparent; background: transparent; }
.wr-slot.empty { border-style: dashed; }
.wr-slot.on { border-color: #3d7bff; background: #eef4ff; cursor: pointer; }
.wr-slot.bad { border-color: #e5484d; background: #fee2e2; color: #991b1b; }
.wr-slot.shown { border-color: #16a34a; background: #dcfce7; }
.wr-ideas { display: flex; align-items: center; gap: .3rem; flex-wrap: wrap; justify-content: center; }
.wr-idea { font-size: 1.6rem; border: 0; background: transparent; cursor: pointer; }
.wr-tiles { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.wr-tile { font: inherit; font-size: 1.5rem; font-weight: 800; width: 3rem; height: 3rem; border-radius: 12px; border: 2px solid rgba(0,0,0,.18); background: #fff; color: inherit; cursor: pointer; touch-action: manipulation; }
.wr-tile:disabled { opacity: .25; }
.wr-tiles.abc .wr-tile { width: 2.4rem; height: 2.6rem; font-size: 1.2rem; }
.wr-acts { justify-content: center; }
`;

export default { kind: 'write', icon: '✍️', gen: genWrite, screen: write, check, text, css };
