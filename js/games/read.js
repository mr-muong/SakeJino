// Mini-game 'read': English reading without sound first (THIET-KE-DOC-VIET.md).
//   gen.mode 'word'     : read a word, touch its picture
//   gen.mode 'sentence' : read a sentence, touch its picture; or look at a picture and its sentence: Yes or No
//   gen.mode 'text'     : read a short text (READ_TEXTS; touch a word to hear it), answer 2–3 questions
// Reading aloud is the speaking game with gen.read (speak.js). A wrong answer shakes and can be tried again.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, $$, frame, pair, esc } from './kit.js';
import { UNIT_SENTENCES } from './order.js';
import { READ_TEXTS } from './read-texts.js';
import { wordPool, hasPic } from '../words.js';

const uniq = list => [...new Map(list.map(w => [w.en, w])).values()];
const withMark = (s, vi) => (/[.?!]$/.test(s) ? s : s + ((/[?!]$/.exec(String(vi).trim()) || ['.'])[0]));
const bare = x => x.replace(/[^A-Za-z']/g, '').toLowerCase();
// pattern sentences of a unit that name one of its words: { s, w } (w = the word in the sentence)
function namedSentences(unit, words) {
  const known = new Map(words.map(w => [w.en, w]));
  return (UNIT_SENTENCES[unit] || []).map(([s, , vi]) => {
    const full = withMark(s, vi), w = full.split(' ').map(bare).find(x => known.has(x));
    return w ? { s: full, w: known.get(w), vi } : null;
  }).filter(Boolean);
}
// a sentence about a picture, true or with its word swapped for another word of the unit
// (only statements; 'a' / 'an' follows the new word; not after 'some' or before 'are', where a swap could read wrong)
const canSwap = it => /\.$/.test(it.s) && !new RegExp(`\\bsome ${it.w.en}\\b|\\b${it.w.en} are\\b`, 'i').test(it.s);
function yesNo(r, it, words) {
  const other = r.pick(words.filter(w => w.en !== it.w.en && w.emoji !== it.w.emoji && w.en !== 'number'));
  const truth = r() < 0.5 || !other;
  const s = truth ? it.s : it.s.replace(new RegExp(`\\b(an? )?${it.w.en}\\b`, 'i'), (m, art) => (art ? (/^[aeiou]/.test(other.en) ? 'an ' : 'a ') : '') + other.en);
  return { type: 'tf', s, emoji: it.w.emoji, answer: truth ? 'yes' : 'no' };
}

// ───────── gen ─────────
function genRead(def, r, opts) {
  const mode = def.gen.mode || 'word';
  const unitN = def.gen.pool || Math.abs(opts.unit || 0);
  const words = uniq(wordPool(opts.unit || 0).filter(hasPic));
  const others = (w, n) => r.shuffle(words.filter(x => x.emoji !== w.emoji && x.en !== w.en)).slice(0, n);
  const n = def.gen.rounds || 4;
  let rounds = [], text = null;
  if (mode === 'text') {
    const tx = READ_TEXTS[unitN];
    if (tx) text = { lines: tx.text, vi: tx.vi, q: tx.q.map(([q, right, ...rest]) => ({ q, answer: right, choices: r.shuffle([right, ...rest]) })) };
    else {   // no text written yet: the pattern sentences, and Yes / No about them
      const named = namedSentences(unitN, words);
      text = { lines: named.map(x => x.s), vi: named.map(x => x.vi).join(' '), q: r.shuffle(named.filter(canSwap)).slice(0, 3).map(it => { const y = yesNo(r, it, words); return { q: y.s, answer: y.answer === 'yes' ? 'Yes' : 'No', choices: ['Yes', 'No'], tf: true }; }) };
    }
  } else if (mode === 'sentence') {
    const named = r.shuffle(namedSentences(unitN, words));
    rounds = named.slice(0, n).map((it, k) => (k % 2 === 0 || !canSwap(it)
      ? { type: 'pic', s: it.s, answer: it.w.emoji, choices: r.shuffle([it.w.emoji, ...others(it.w, 2).map(w => w.emoji)]) }
      : yesNo(r, it, words)));
  }
  if (mode === 'word' || (mode === 'sentence' && !rounds.length)) {
    rounds = r.shuffle(words).slice(0, n).map(w => ({ type: 'pic', s: w.en, answer: w.emoji, choices: r.shuffle([w.emoji, ...others(w, 2).map(x => x.emoji)]) }));
  }
  return {
    kind: 'read', mode, rounds, text,
    say: mode === 'text' ? pair('Đọc đoạn văn (chạm một từ để nghe từ đó), rồi trả lời các câu hỏi bên dưới!', 'Read the text (touch a word to hear it), then answer the questions below!')
      : pair('Đọc thầm chữ tiếng Anh, rồi chạm đúng hình (hoặc chọn Đúng / Sai)!', 'Read the English words, then touch the right picture (or choose Yes / No)!'),
    hints: [pair('Đọc từng từ một. Không nhớ từ nào thì chạm vào nó (khi đọc đoạn) hoặc bấm 💡.', 'Read one word at a time. In a text you can touch a word to hear it.'),
      pair('Tìm trong câu từ chỉ đồ vật, con vật: hình đúng có đúng thứ đó.', 'Find the word for a thing or an animal: the right picture shows it.')],
  };
}

// ───────── screen ─────────
function read(def, lv, H) {
  const t = H.t;
  let mistakes = 0;
  const win = () => {
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    setTimeout(() => H.win(def, stars, mistakes, '<p class="big-emoji">📖</p>', t('rdAllDone')), 700);
  };
  // ── a text and its questions ──
  if (lv.mode === 'text') {
    const tx = lv.text;
    const words = s => s.split(' ').map(x => `<span class="rd-w" data-say="${esc(bare(x))}">${esc(x)}</span>`).join(' ');
    const { game, say } = frame(def, lv, H, `
      <div class="rd-text">${tx.lines.map(l => `<p>${words(l)}</p>`).join('')}
        <details class="rd-vi"><summary>${t('rdVi')}</summary><p>${esc(tx.vi)}</p></details></div>
      <ol class="rd-qs">${tx.q.map((q, k) => `<li class="rd-q" data-q="${k}"><p>${esc(q.q)}</p><div class="rd-opts">${q.choices.map(c => `<button class="btn rd-opt" data-a="${esc(c)}">${esc(c)}</button>`).join('')}</div></li>`).join('')}</ol>`, { dragHelp: false });
    const left = new Set(tx.q.map((_, k) => k));
    game.addEventListener('click', e => {
      const w = e.target.closest('[data-say]');
      if (w) { H.speakEn(w.dataset.say, { force: true }); return; }
      const b = e.target.closest('.rd-opt'), li = b?.closest('.rd-q');
      if (!b || !li || li.classList.contains('done')) return;
      const q = tx.q[+li.dataset.q];
      if (b.dataset.a === q.answer) {
        li.classList.add('done'); b.classList.add('right'); $$('.rd-opt', li).forEach(x => { x.disabled = true; }); H.sfx.collect();
        left.delete(+li.dataset.q);
        if (!left.size) { say(t('rdAllRight'), 'good'); win(); }
      } else { mistakes++; H.sfx.oops(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope', 'wrong'); say(t('rdLook'), 'bad', false); }
    });
    return;
  }
  // ── one word or sentence at a time ──
  const { game, say } = frame(def, lv, H, `
    <div class="rd-card"><div class="rd-pic"></div><p class="rd-s"></p></div>
    <div class="rd-opts big"></div>
    <p class="center muted rd-count"></p>`, { dragHelp: false });
  let i = 0, busy = false;
  const draw = () => {
    const r = lv.rounds[i];
    $('.rd-pic', game).textContent = r.type === 'tf' ? r.emoji : '';
    $('.rd-s', game).textContent = r.s;
    $('.rd-opts', game).innerHTML = r.type === 'tf'
      ? `<button class="btn rd-opt yn" data-a="yes">✅ ${t('rdYes')}</button><button class="btn rd-opt yn" data-a="no">❌ ${t('rdNo')}</button>`
      : r.choices.map(c => `<button class="rd-opt pic" data-a="${c}">${c}</button>`).join('');
    $('.rd-count', game).textContent = `${i + 1} / ${lv.rounds.length}`;
  };
  game.addEventListener('click', e => {
    const b = e.target.closest('.rd-opt');
    if (!b || busy) return;
    const r = lv.rounds[i];
    if (b.dataset.a === r.answer) {
      busy = true; b.classList.add('right'); H.sfx.collect(); say(t('rdGood'), 'good', false);
      H.speakEn(r.s, { force: true });   // now hear what was read
      if (i < lv.rounds.length - 1) setTimeout(() => { if (!game.isConnected) return; i++; busy = false; say('', 'info', false); draw(); }, 1400);
      else win();
    } else { mistakes++; H.sfx.oops(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); say(t('rdLook'), 'bad', false); }
  });
  draw();
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (lv.mode === 'text') {
    if (!lv.text?.lines.length || !lv.text.q.length) return bad(id, 'đọc đoạn: không có đoạn hoặc câu hỏi');
    for (const q of lv.text.q) if (!q.choices.includes(q.answer) || new Set(q.choices).size !== q.choices.length) return bad(id, `câu hỏi đọc lạ: ${q.q}`);
    return `đọc đoạn: ${lv.text.lines.length} câu, ${lv.text.q.length} câu hỏi`;
  }
  if (!lv.rounds.length) return bad(id, 'không có câu đọc');
  for (const r of lv.rounds) {
    if (r.type === 'pic' && (!r.choices.includes(r.answer) || new Set(r.choices).size !== r.choices.length || r.choices.length < 2)) return bad(id, `chọn hình lạ: ${r.s}`);
    if (r.type === 'tf' && !['yes', 'no'].includes(r.answer)) return bad(id, `đúng / sai lạ: ${r.s}`);
  }
  return `đọc (${lv.mode}): ${lv.rounds.map(r => `${r.s}${r.type === 'tf' ? ` [${r.answer}]` : ''}`).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  rdYes: ['Đúng', 'Yes'], rdNo: ['Sai', 'No'], rdVi: ['Xem nghĩa tiếng Việt', 'Vietnamese meaning'],
  rdGood: ['Đọc đúng rồi! ⭐', 'Right! ⭐'], rdLook: ['Chưa đúng. Đọc lại thật kỹ nhé!', 'Not yet. Read it again carefully!'],
  rdAllRight: ['Con trả lời đúng hết rồi!', 'All answers right!'],
  rdAllDone: ['Con đọc tiếng Anh giỏi quá!', 'Great English reading!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.game-read { display: grid; gap: .8rem; }
.rd-card { text-align: center; padding: .6rem; border-radius: 16px; background: var(--card2, rgba(0,0,0,.03)); }
.rd-pic { font-size: 3.2rem; line-height: 1.1; }
.rd-pic:empty { display: none; }
.rd-s { font-size: 1.7rem; font-weight: 900; margin: .3rem 0; }
.rd-opts { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.rd-opt.pic { font-size: 2.6rem; width: 5rem; height: 5rem; border-radius: 16px; border: 2px solid rgba(0,0,0,.18); background: #fff; cursor: pointer; touch-action: manipulation; }
.rd-opt.yn { font-size: 1.2rem; min-width: 7rem; }
.rd-opt.right { border-color: #16a34a !important; background: #dcfce7 !important; }
.rd-opt.wrong { opacity: .5; }
.rd-text { padding: .7rem .9rem; border-radius: 14px; background: var(--card2, rgba(0,0,0,.03)); font-size: 1.3rem; line-height: 1.6; }
.rd-text p { margin: 0 0 .2rem; }
.rd-w { cursor: pointer; border-radius: 4px; }
.rd-w:active { background: #fef08a; }
.rd-vi { margin-top: .4rem; font-size: .95rem; color: var(--muted, #666); }
.rd-qs { margin: 0; padding-left: 1.4rem; display: grid; gap: .6rem; }
.rd-q p { margin: 0 0 .3rem; font-weight: 800; font-size: 1.15rem; }
.rd-q .rd-opts { justify-content: flex-start; }
.rd-q.done p::after { content: ' ✓'; color: #16a34a; }
`;

export default { kind: 'read', icon: '📖', gen: genRead, screen: read, check, text, css };
