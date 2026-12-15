// "Bíp giảng bài" player: one animated scene per step, the hero says the step (voice + bubble),
// the kid taps Next. The last step leads into the lesson. Scenes come from teach-lop2.js.
import { TEACH } from './teach-lop2.js';
import { t, tr, addText } from '../i18n.js';
import { state, bump } from '../store.js';
import { sfx, speak, speakEn, speakVi, warmSpeech } from '../sound.js';
import * as art from '../art.js';

addText({
  teachTitle: ['Bíp giảng bài', 'Lesson time'],
  teachPrev: ['Trước', 'Back'],
  teachNext: ['Tiếp', 'Next'],
  teachPlay: ['Vào chơi', 'Let\'s play'],
  teachAgain: ['Xem lại', 'Watch again'],
  teachSkip: ['Bỏ qua', 'Skip'],
  teachWatch: ['Xem bài giảng', 'Watch the lesson'],
});

export const hasTeach = id => !!TEACH[id];
export const teachSeen = id => !!state.stats[id]?.teach;

const $ = (s, el = document) => el.querySelector(s);

// Show the teaching of lesson `l`; `onDone` starts the lesson.
export function renderTeach(H, l, back, onDone) {
  const steps = TEACH[l.id];
  warmSpeech(steps.flatMap(st => [[tr(st.say), 'auto', null], ...(st.en ? [[st.en, 'en', null]] : [])]));
  let i = 0, enTimer = 0;
  H.app.innerHTML = `${H.topbar({ back, title: `🎬 ${t('teachTitle')}<span class="t-name"> · ${tr(l.title)}</span>` })}
  <main class="teach-page">
    <section class="teach-stage card" aria-live="polite"></section>
    <div class="teach-say">
      <span class="teach-bip" aria-hidden="true">${art.hero('happy')}</span>
      <p class="teach-bubble"></p>
      <button class="btn icon" data-t="say" aria-label="${t('listen')}">🔊</button>
    </div>
    <div class="teach-dots">${steps.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div>
    <div class="row teach-nav">
      <button class="btn" data-t="prev">‹ ${t('teachPrev')}</button>
      <button class="btn ghost small" data-t="skip">${t('teachSkip')} ⏩</button>
      <button class="btn primary big" data-t="next"></button>
    </div>
  </main>`;
  const stage = $('.teach-stage'), bubbleEl = $('.teach-bubble');
  const draw = () => {
    const st = steps[i], last = i === steps.length - 1;
    stage.innerHTML = `<div class="teach-scene">${st.show()}</div>`;
    bubbleEl.textContent = tr(st.say);
    bubbleEl.classList.remove('in'); void bubbleEl.offsetWidth; bubbleEl.classList.add('in');
    document.querySelectorAll('.teach-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    $('[data-t="prev"]').disabled = i === 0;
    $('[data-t="next"]').innerHTML = last ? `▶ ${t('teachPlay')}` : `${t('teachNext')} ›`;
    speak(tr(st.say));
    clearTimeout(enTimer);
    if (st.en) enTimer = setTimeout(() => { if (stage.isConnected) speakEn(st.en); }, 900 + tr(st.say).length * 70);
  };
  const finish = () => { bump(l.id, 'teach'); sfx.collect(); onDone(); };
  $('[data-t="prev"]').onclick = () => { if (i > 0) { i--; sfx.tap(); draw(); } };
  $('[data-t="next"]').onclick = () => { if (i < steps.length - 1) { i++; sfx.tap(); draw(); } else finish(); };
  $('[data-t="skip"]').onclick = finish;
  $('[data-t="say"]').onclick = () => { const st = steps[i]; if (!(st.en ? speakEn(st.en, { force: true }) : speak(tr(st.say), { force: true }))) H.toast(t('noVoice')); };
  stage.onclick = e => {
    const rd = e.target.closest('[data-read]'); // a speaker in the scene reads its own text
    if (rd) { clearTimeout(enTimer); if (!speakVi(rd.dataset.read, { force: true })) H.toast(t('noVoice')); return; }
    draw(); // tap the picture to play it again
  };
  draw();
}

const css = `
.teach-page { max-width: 900px; margin: 0 auto; padding: 1rem; display: grid; gap: .8rem; }
.teach-stage { min-height: 17rem; display: grid; place-items: center; overflow: hidden; cursor: pointer;
  background: linear-gradient(#e6f6ff, #fffaf0); }
.teach-scene { display: grid; place-items: center; width: 100%; padding: .6rem 0; }
.teach-say { display: grid; grid-template-columns: 4.5rem 1fr auto; gap: .6rem; align-items: center; }
.teach-bip svg { width: 100%; height: auto; }
.teach-bubble { position: relative; margin: 0; background: #fff; border: var(--bw) solid var(--line); border-radius: 18px; padding: .7rem 1rem; font-size: 1.15rem; font-weight: 600; line-height: 1.45; }
.teach-bubble::before { content: ''; position: absolute; left: -12px; top: 1.1rem; border: 10px solid transparent; border-right-color: var(--line); border-left: 0; }
.teach-bubble.in { animation: p-pop .35s ease-out both; }
.teach-dots { display: flex; gap: .4rem; justify-content: center; }
.teach-dots i { width: .8rem; height: .8rem; border-radius: 50%; background: #d4d4d8; }
.teach-dots i.on { background: #ff8a3d; }
.teach-nav { justify-content: space-between; }
.lesson .ls-teach { position: absolute; top: -.5rem; right: -.4rem; font-size: .95rem; }
@media (max-width: 640px) {
  .teach-stage { min-height: 15rem; }
  .teach-scene { transform: scale(.82); }
  .teach-say { grid-template-columns: 3rem 1fr auto; }
  .teach-bubble { font-size: 1rem; }
}
`;
if (typeof document !== 'undefined' && !document.getElementById('teach-css')) {
  const st = document.createElement('style');
  st.id = 'teach-css'; st.textContent = css;
  document.head.append(st);
}
