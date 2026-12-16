// Mini-game 'speak': English speaking practice (THIET-KE-BAI-NOI.md). The child hears a sentence, says it, and the
// mini PC (Whisper, server/asr.mjs) colours each word it heard: green = heard clearly, yellow = not clear yet; never red.
// 🎤 is held while speaking (press and hold, let go when done: nothing is recorded before the child speaks); gen.tap = a
// tap starts and the take stops after a short quiet, for long texts read in one go.
// A sentence passes when the machine heard at least 60 % of its words; after 3 tries it waits for a grown-up instead.
// The recording is sent to /api/audio (server/audio.mjs): the server keeps the best take for parents / the teacher.
// No microphone (old iPad, refused) -> one line and a skip button; no server recognition -> the take waits for a grown-up.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, frame, pair, esc } from './kit.js';
import { UNIT_SENTENCES, SENTENCES } from './order.js';
import { READ_TEXTS } from './read-texts.js';
import { acct } from '../account.js';
import { stopSpeaking, micSession } from '../sound.js';

const PASS = 0.6, TRIES = 3, MAX_MS = 15000, QUIET_MS = 1300;
// the sentence with its end mark (the lists keep sentences bare for the order cards); the Vietnamese line has the mark
const withMark = (s, vi) => (/[.?!]$/.test(s) ? s : s + ((/[?!]$/.exec(String(vi).trim()) || ['.'])[0]));

// ───────── gen ─────────
function genSpeak(def, r, opts) {
  const unit = def.gen.pool || Math.abs(opts.unit || 0);
  // gen.read: read the unit's text aloud, sentence by sentence, in order (THIET-KE-DOC-VIET.md)
  if (def.gen.read && READ_TEXTS[unit]) {
    return { kind: 'speak', tap: !!def.gen.tap, rounds: READ_TEXTS[unit].text.map(s => ({ s, emoji: '📖', vi: '' })),
      say: pair('Đọc to đoạn văn, từng câu một: nhấn giữ 🎤 trong lúc đọc câu trên. Bấm 🔊 nếu muốn nghe mẫu.', 'Read the text aloud, one sentence at a time: hold 🎤 while you read. Press 🔊 to hear it first.'),
      hints: [pair('Đọc chậm, to, rõ từng từ.', 'Read slowly, loudly and clearly.'), pair('Từ màu vàng là từ máy chưa nghe rõ.', 'Yellow words were not clear.')] };
  }
  const pool = (UNIT_SENTENCES[unit] || SENTENCES).filter(x => x[0].split(' ').length >= (def.gen.min || 2));
  const n = Math.min(def.gen.rounds || 4, pool.length);
  const rounds = r.shuffle(pool).slice(0, n).map(([s, emoji, vi]) => ({ s: withMark(s, vi), emoji, vi }));
  return {
    kind: 'speak', tap: !!def.gen.tap, rounds,
    say: pair('Bấm 🔊 nghe câu mẫu, rồi nhấn giữ 🎤 trong lúc nói theo. Máy sẽ tô xanh những từ nghe rõ!',
      'Press 🔊 to hear the sentence, then hold 🎤 while you say it. The words the machine hears clearly turn green!'),
    hints: [pair('Nói to, rõ từng từ, không cần nhanh. Bấm 🐢 để nghe chậm.', 'Speak loudly and clearly, one word at a time. Press 🐢 to hear it slowly.'),
      pair('Từ màu vàng là từ máy chưa nghe rõ: nghe mẫu lại rồi nói thêm lần nữa nhé.', 'Yellow words were not clear: listen again, then say it once more.')],
  };
}

// ───────── screen ─────────
function speak(def, lv, H) {
  const t = H.t;
  const { game, say } = frame(def, lv, H, `
    <div class="sp-card"><div class="sp-pic"></div><p class="sp-say"></p><p class="sp-vi"></p>
      <div class="sp-hear"><button class="btn" data-act="hear">🔊 ${t('spHear')}</button><button class="btn" data-act="slow">🐢 ${t('spSlow')}</button></div></div>
    <div class="sp-mid"><button class="sp-mic" data-act="mic" aria-label="${t('spMic')}">🎤</button>
      <p class="sp-state"></p><div class="sp-level"><i></i></div></div>
    <div class="sp-heard" hidden><p class="sp-h1">${t('spHeard')}</p><p class="sp-words"></p><p class="sp-raw" hidden></p>
      <div class="sp-hear"><button class="btn" data-act="mine">▶ ${t('spMine')}</button><button class="btn" data-act="hear2">🔊 ${t('spHear')}</button></div></div>
    <p class="sp-result"></p>
    <div class="row sp-acts"><button class="btn" data-act="again">🎤 ${t('spAgain')}</button><button class="btn primary" data-act="next"></button></div>
    <p class="center muted sp-count"></p>`, { dragHelp: false });
  const ref = String(def.id).replace(/[^\w.-]/g, '.').slice(0, 60);
  const att = Math.floor(Date.now() / 1000);   // this play of the lesson: the server keeps the last 3
  const sendOk = !!(acct.user && acct.kidId != null) && !sessionStorage.getItem('dkp.view');
  const res = lv.rounds.map(() => ({ tries: 0, best: -1, url: '', state: '' }));   // state: '' | 'ok' | 'wait'
  let lvl = 0, lvlPct = 0, i = 0, stream = null, rec = null, ctx = null, busy = false, gone = false, stopT = 0, mine = null;
  const hold = !lv.tap;
  let held = false;   // hold: the finger is still on 🎤
  const cur = () => lv.rounds[i];
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

  const draw = () => {
    const r = cur(), st = res[i];
    $('.sp-pic', game).innerHTML = `${esc(r.emoji)}${r.who ? `<small class="sp-who">${esc(r.who)}</small>` : ''}`;
    $('.sp-say', game).textContent = r.s;
    $('.sp-vi', game).textContent = r.vi;
    $('.sp-count', game).textContent = `${i + 1} / ${lv.rounds.length}`;
    $('[data-act="next"]', game).textContent = i < lv.rounds.length - 1 ? `${t('spNext')} →` : `${t('spDone')} ✓`;
    $('.sp-acts', game).hidden = !st.state;
    $('[data-act="again"]', game).hidden = st.state !== 'ok' && st.tries >= TRIES;
    $('.sp-mid', game).hidden = !!st.state;
    if (!st.state) { $('.sp-heard', game).hidden = true; $('.sp-result', game).textContent = ''; }
    state(canRecord ? t(hold ? (st.tries ? 'spHoldN' : 'spHold') : (st.tries ? 'spTryN' : 'spTap'), { n: Math.min(st.tries + 1, TRIES), m: TRIES }) : t('spNoMic'));
  };
  const state = txt => { $('.sp-state', game).textContent = txt; };
  const level = v => { $('.sp-level i', game).style.width = `${Math.round(Math.min(1, v) * 100)}%`; };
  const hear = slow => { if (!gone) H.speakEn(cur().s, { force: true, ...(slow ? { rate: 0.55 } : {}) }); };

  // what the machine heard: the sentence's words, green (heard) or yellow (not clear)
  // and, under it, exactly what the machine heard ("the bitcorn is yummy"), so the child sees which word went wrong
  function showHeard(words, raw) {
    $('.sp-heard', game).hidden = false;
    const rw = $('.sp-raw', game); rw.hidden = raw == null;
    rw.innerHTML = raw == null ? '' : `🎧 ${t('spRaw')} <b lang="en">"${esc(String(raw).trim() || '…')}"</b>`;
    $('.sp-words', game).innerHTML = words ? words.map(w => `<span class="${w.ok ? 'sp-ok' : 'sp-weak'}">${esc(w.w)}</span>`).join(' ') : `<span class="muted">${t('spNoAsr')}</span>`;
  }

  // the microphone: with clean-up settings, else plainly (some devices refuse the settings, not the microphone)
  async function getMic() {
    micSession(true);
    try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
    catch (e) { if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') throw e; return navigator.mediaDevices.getUserMedia({ audio: true }); }
  }
  async function micOn() {
    if (busy || gone) return;
    if (!canRecord) { state(t('spNoMic')); return; }
    stopSpeaking();
    busy = true;
    try {
      stream = stream || await getMic();
    } catch (e) {
      // the reason in small print (NotAllowedError = refused by the browser or the site setting), and where to allow it
      const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      busy = false; $('.sp-state', game).innerHTML = (`${t('spDenied')}${ios ? `<br><small>${t('spDeniedIos')}</small>` : ''}${e?.name === 'NotAllowedError' ? '' : `<br><small class="muted">(${esc(e?.name || 'error')})</small>`}`);
      $('.sp-skip', game).hidden = false; return;
    }
    if (gone) { stopStream(); return; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported?.(x)) || '';
    const chunks = [];
    rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { level(0); game.classList.remove('sp-on'); clearTimeout(stopT); done(new Blob(chunks, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] })); };
    rec.start();
    if (hold && !held) { rec.stop(); return; }   // let go before the microphone was ready (the first time asks to allow it)
    game.classList.add('sp-on'); state(t(hold ? 'spHoldOn' : 'spListening'));
    stopT = setTimeout(micOff, MAX_MS);
    // the level bar, and stop by itself after the child spoke and then was quiet a moment
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume?.();
      const an = ctx.createAnalyser(); an.fftSize = 512;
      const src = ctx.createMediaStreamSource(stream); src.connect(an);
      const buf = new Uint8Array(an.fftSize), t0 = Date.now();
      let spoke = false, quiet = 0;
      const tick = () => {
        if (!rec || rec.state !== 'recording') { src.disconnect(); return; }
        an.getByteTimeDomainData(buf);
        let sum = 0; for (let k = 0; k < buf.length; k++) { const v = (buf[k] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        level(rms * 6);
        if (rms > 0.04) { spoke = true; quiet = Date.now(); }
        else if (!hold && spoke && Date.now() - quiet > QUIET_MS && Date.now() - t0 > 1200) { micOff(); return; }
        requestAnimationFrame(tick);
      };
      tick();
    } catch { /* no level bar: the child taps to stop */ }
  }
  function micOff() { if (rec && rec.state === 'recording') rec.stop(); }
  function stopStream() { stream?.getTracks().forEach(x => x.stop()); stream = null; }

  // one take: send it, colour the words, decide
  async function done(blob) {
    const st = res[i], r = cur(), k = i;
    if (gone) return;
    if (blob.size < 1500) { busy = false; state(t(hold ? 'spHoldShort' : 'spShort')); return; }   // a tap, nothing said
    st.tries++;
    state(t('spChecking'));
    let j = null;
    if (sendOk) {
      const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
      const qs = new URLSearchParams({ kid: acct.kidId, ref, att, q: k, say: r.s });
      try {
        const resp = await fetch(`/api/audio/${id}?${qs}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type || 'audio/webm' }, body: blob });
        j = resp.ok ? await resp.json() : null;
      } catch { /* offline */ }
    }
    if (gone || k !== i) return;
    busy = false;
    const score = j && typeof j.score === 'number' ? j.score : null;
    // keep the best take on this device too, to hear it next to the model
    if (score == null || score >= st.best) { if (st.url) URL.revokeObjectURL(st.url); st.url = URL.createObjectURL(blob); st.best = score ?? st.best; }
    // nothing understood (silence: the child had not started yet): not a try, touch 🎤 again
    if (j && (score == null ? j.asr !== 'off' : !String(j.heard || '').trim())) { st.tries--; state(t('spShort')); return; }
    if (score == null) {   // nobody could listen now (no account, offline, no Whisper): a grown-up listens later
      st.state = 'wait'; showHeard(null);
      say(sendOk && j ? t('spWait') : t('spSaved'), 'good', false); H.sfx.collect();
    } else {
      showHeard(j.words, j.heard);
      const n = j.words.filter(w => w.ok).length, m = j.words.length;
      if (j.level) { lvl = j.level; lvlPct = j.pct; }
      // the child's level (set by parents / the teacher) decides; the server says pass or not
      if (typeof j.pass === 'boolean' ? j.pass : score >= PASS) { st.state = 'ok'; H.sfx.collect(); say(t('spGood', { n, m }), 'good'); }
      else if (st.tries >= TRIES) { st.state = 'wait'; say(t('spWait'), 'good', false); }
      else { say(t('spAlmost', { n, m }), 'bad', false); state(t('spTryN', { n: st.tries + 1, m: TRIES })); H.speakEn(r.s, { force: true }); return; }
    }
    draw(); $('.sp-heard', game).hidden = false;
  }

  function next() {
    if (busy) return;
    if (i < lv.rounds.length - 1) { i++; say('', 'good', false); draw(); setTimeout(() => hear(false), 300); return; }
    finish();
  }
  function finish(skipped = false) {
    const ok = res.filter(x => x.state === 'ok').length, wait = res.filter(x => x.state === 'wait').length;
    // never 0 for trying: a sentence waiting for a grown-up counts as tried
    const stars = skipped ? 0 : ok === lv.rounds.length ? 3 : ok + wait / 2 >= lv.rounds.length / 2 ? 2 : 1;
    H.win(def, stars, 0, `<p class="big-emoji">${lv.rounds.map(x => x.emoji).join(' ')}</p>
      <p>${t('spSum', { ok, n: lv.rounds.length })}${wait ? ` · ${t('spSumWait', { w: wait })}` : ''}</p>
      ${lvl ? `<p class="muted">${t('spLevelIs', { l: `${t(`spLv${lvl}`)}${lvl === 5 ? ` ${lvlPct}%` : ''}` })}</p>` : ''}`, t(skipped ? 'spSkipped' : 'spAllDone'));
  }

  // hold to speak: press starts, letting go stops a moment later (the last word is not cut)
  if (hold) {
    const mic = $('.sp-mic', game);
    mic.addEventListener('pointerdown', e => { e.preventDefault(); try { mic.setPointerCapture(e.pointerId); } catch { /* old browser */ } held = true; micOn(); });
    const up = () => { if (!held) return; held = false; setTimeout(micOff, 350); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => mic.addEventListener(ev, up));
    mic.addEventListener('contextmenu', e => e.preventDefault());
  }
  game.insertAdjacentHTML('beforeend', `<p class="center sp-skip" ${canRecord ? 'hidden' : ''}><button class="btn" data-act="skip">⏩ ${t('spSkip')}</button></p>`);
  game.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'hear' || a === 'hear2') hear(false);
    else if (a === 'slow') hear(true);
    else if (a === 'mic' && !hold) (rec && rec.state === 'recording' ? micOff() : micOn());
    else if (a === 'again') { res[i].state = ''; draw(); if (!hold) micOn(); }
    else if (a === 'next') next();
    else if (a === 'skip') finish(true);
    else if (a === 'mine' && res[i].url) { stopSpeaking(); mine?.pause(); mine = new Audio(res[i].url); mine.play().catch(() => {}); }
  });
  draw();
  H.later(() => hear(false), 2600);
  return () => {
    gone = true; clearTimeout(stopT);
    try { if (rec && rec.state === 'recording') rec.stop(); } catch { /* already stopped */ }
    stopStream(); mine?.pause(); ctx?.close?.().catch(() => {}); micSession(false);
    res.forEach(x => x.url && URL.revokeObjectURL(x.url));
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  if (!lv.rounds.length) return bad(id, 'không có câu nói');
  // the teacher's own lines (lv.own) may have any punctuation; ours are plain sentences
  for (const r of lv.rounds) if (!(lv.own ? /[A-Za-z]/.test(r.s) : /^[A-Za-z0-9 ,'’]+[.?!]$/.test(r.s))) return bad(id, `câu nói lạ: ${r.s}`);
  if (new Set(lv.rounds.map(r => r.s)).size !== lv.rounds.length) return bad(id, 'câu nói trùng');
  return `nói: ${lv.rounds.map(r => r.s).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  spHear: ['Nghe mẫu', 'Listen'], spSlow: ['Nghe chậm', 'Slowly'], spMic: ['Nói', 'Speak'],
  spTap: ['Chạm 🎤 rồi nói câu trên', 'Touch 🎤 and say the sentence'],
  spHold: ['Nhấn giữ 🎤 trong lúc nói, nói xong thì thả tay', 'Hold 🎤 while you speak, let go when you finish'],
  spHoldN: ['Lần {n}/{m}: nhấn giữ 🎤 rồi nói', 'Try {n}/{m}: hold 🎤 and speak'],
  spHoldOn: ['Đang nghe… nói xong thì thả tay', 'Listening… let go when you finish'],
  spHoldShort: ['Con nhấn giữ 🎤 trong lúc nói, nói xong mới thả tay nhé!', 'Keep holding 🎤 while you speak, then let go!'],
  spTryN: ['Lần {n}/{m}: chạm 🎤 rồi nói', 'Try {n}/{m}: touch 🎤 and speak'],
  spListening: ['Đang nghe… nói xong thì chạm 🎤 để dừng', 'Listening… touch 🎤 when you finish'],
  spChecking: ['Máy đang nghe lại…', 'Checking…'],
  spShort: ['Máy chưa nghe thấy gì. Chạm 🎤 rồi nói to hơn nhé!', 'Nothing heard. Touch 🎤 and speak louder!'],
  spHeard: ['So với câu mẫu (xanh: rõ, vàng: chưa rõ):', 'Against the sentence (green: clear, yellow: not yet):'], spRaw: ['Máy nghe thành:', 'The machine heard:'], spMine: ['Nghe lại con nói', 'Hear yourself'],
  spAgain: ['Nói lại', 'Say it again'], spNext: ['Câu sau', 'Next'], spDone: ['Xong', 'Finish'],
  spGood: ['⭐ Máy nghe rõ {n}/{m} từ. Giỏi lắm!', '⭐ The machine heard {n}/{m} words clearly. Great!'],
  spAlmost: ['Máy nghe rõ {n}/{m} từ. Nghe mẫu rồi nói lại nhé, chậm và to!', 'The machine heard {n}/{m} words clearly. Listen again and say it slowly and loudly!'],
  spWait: ['👂 Câu này chờ cô / Ba Mẹ nghe. Con đi tiếp nhé!', '👂 A grown-up will listen to this one. Go on!'],
  spSaved: ['👂 Đã ghi lại. Con nghe lại mình nói rồi đi tiếp nhé!', '👂 Recorded. Listen to yourself, then go on!'],
  spNoAsr: ['(máy chưa nghe được lúc này)', '(no listening right now)'],
  spNoMic: ['Máy này chưa ghi âm được. Con bỏ qua phần nói nhé.', 'This device cannot record. Skip the speaking part.'],
  spDeniedIos: ['iPhone / iPad: chạm biểu tượng ⓘ hoặc aA cạnh địa chỉ trang → Micrô → Cho phép. Hoặc Cài đặt → Chrome / Safari → Micrô.', 'iPhone / iPad: tap ⓘ or aA next to the address → Microphone → Allow. Or Settings → Chrome / Safari → Microphone.'],
  spDenied: ['Máy chưa cho dùng micro. Nhờ Ba Mẹ bấm "Cho phép" rồi chạm 🎤 lại.', 'The microphone is not allowed. Ask a grown-up to allow it, then touch 🎤 again.'],
  spSkip: ['Bỏ qua phần nói', 'Skip speaking'], spSkipped: ['Lần sau mình luyện nói nhé!', 'Let us practise speaking next time!'],
  spAllDone: ['Con nói tiếng Anh giỏi quá!', 'Great English speaking!'],
  spSum: ['Nói tốt {ok}/{n} câu', 'Said well: {ok}/{n}'],
  spLevelIs: ['Mức luyện nói: {l}', 'Speaking level: {l}'], spSumWait: ['{w} câu chờ người lớn nghe', '{w} waiting for a grown-up'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
.game-speak { display: grid; gap: .8rem; }
.game-speak [hidden] { display: none !important; }
.sp-card { text-align: center; padding: .6rem; border-radius: 16px; background: var(--card2, rgba(0,0,0,.03)); }
.sp-pic { font-size: 3rem; line-height: 1.1; }
.sp-who { display: block; font-size: 1rem; font-weight: 700; color: var(--muted, #667); }
.sp-say { font-size: 1.6rem; font-weight: 900; margin: .3rem 0; }
.sp-vi { color: var(--muted, #666); margin: 0 0 .5rem; }
.sp-hear { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
.sp-mid { display: grid; justify-items: center; gap: .4rem; }
.sp-mic { width: 5.5rem; height: 5.5rem; border-radius: 50%; border: 0; font-size: 2.6rem; background: #3d7bff; color: #fff; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.sp-on .sp-mic { background: #e5484d; animation: sp-pulse 1s infinite; }
@keyframes sp-pulse { 50% { transform: scale(1.08); } }
.sp-state { margin: 0; text-align: center; font-weight: 700; }
.sp-level { width: 10rem; height: .5rem; border-radius: 4px; background: rgba(0,0,0,.1); overflow: hidden; visibility: hidden; }
.sp-on .sp-level { visibility: visible; }
.sp-level i { display: block; height: 100%; width: 0; background: #16a34a; transition: width .08s; }
.sp-heard { text-align: center; padding: .5rem; border-radius: 12px; border: 2px dashed rgba(0,0,0,.15); }
.sp-h1 { margin: 0 0 .3rem; font-size: .9rem; color: var(--muted, #666); }
.sp-raw { margin: 0 0 .5rem; font-size: 1.05rem; color: var(--muted, #555); }
.sp-raw b { color: var(--ink, #222); }
.sp-words { font-size: 1.4rem; font-weight: 800; margin: 0 0 .5rem; }
.sp-words span { padding: 0 .25rem; border-radius: 6px; }
.sp-ok { background: #bbf7d0; color: #14532d; }
.sp-weak { background: #fef08a; color: #713f12; }
.sp-result:empty { display: none; }
`;

export default { kind: 'speak', icon: '🎤', gen: genSpeak, screen: speak, check, text, css };
