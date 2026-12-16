// Speaking level pieces shared by the kid profile (parents), the Parents' Corner and the teacher's class page
// (THIET-KE-BAI-NOI.md section 7; server/speak-level.mjs). One look for the same thing everywhere.
import { t, addText } from './i18n.js';
import { speakLevels } from './account.js';

export const LEVELS = [1, 2, 3, 4];
export const CUSTOM = 5;
export const PCT = { 1: 40, 2: 60, 3: 80, 4: 100 };
const STEP = 5, MIN = 20, MAX = 100;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const levelName = n => t(`spLv${n}`);
// a level { level, pct } in words: '🌿 Vừa' or '🎚 Tùy chỉnh 70%'
export const lvLabel = v => (!v ? '' : v.level === CUSTOM ? `${t('spLv5')} ${v.pct}%` : levelName(v.level));
const pctOf = v => (v ? (v.level === CUSTOM ? v.pct : PCT[v.level]) : 60);

// The level picker: the named levels and 🎚 custom; custom shows a bar to drag, with − / + (steps of 5 %).
// cur: the own level { level, pct } or null; inherit: the level used when it is empty (null = no 'default' line)
export function pickerHtml(key, cur, inherit) {
  const lv = cur?.level ?? '', pct = cur?.level === CUSTOM ? cur.pct : pctOf(cur || inherit);
  return `<div class="sl-pick" data-slpick="${esc(key)}">
    <select class="sl-sel" aria-label="${t('slTitle')}">
      ${inherit ? `<option value="" ${lv === '' ? 'selected' : ''}>${t('slAuto', { l: lvLabel(inherit) })}</option>` : ''}
      ${LEVELS.map(n => `<option value="${n}" ${lv === n ? 'selected' : ''}>${levelName(n)} · ${t(`slPct${n}`)}</option>`).join('')}
      <option value="${CUSTOM}" ${lv === CUSTOM ? 'selected' : ''}>${t('spLv5')}…</option></select>
    <div class="sl-range" ${lv === CUSTOM ? '' : 'hidden'}>
      <button type="button" class="pbtn sm sl-step" data-slstep="-${STEP}" aria-label="−">−</button>
      <input type="range" min="${MIN}" max="${MAX}" step="${STEP}" value="${pct}" aria-label="${t('slPctAria')}">
      <button type="button" class="pbtn sm sl-step" data-slstep="${STEP}" aria-label="+">+</button>
      <b class="sl-val">${pct}%</b></div></div>`;
}
// what a picker says now: { level, pct } (level null = the default)
export function readPicker(el) {
  const v = el.querySelector('.sl-sel').value, level = v ? +v : null;
  return { level, pct: level === CUSTOM ? +el.querySelector('input[type=range]').value : null };
}
// Pickers inside root: show / hide the bar, keep the % in step; save(key, value) after a change
// (a few − / + taps in a row are saved once). save may be null (the page saves with its own button).
export function bindPickers(root, save) {
  root._slSave = save;
  if (root._slPick) return;
  root._slPick = true;
  const timers = {};
  const later = (box, now) => {
    const key = box.dataset.slpick, fn = root._slSave;
    if (!fn) return;
    clearTimeout(timers[key]);
    timers[key] = setTimeout(() => fn(key, readPicker(box)), now ? 0 : 500);
  };
  const show = (box, pct) => { const r = box.querySelector('input[type=range]'); if (pct != null) r.value = pct; box.querySelector('.sl-val').textContent = `${r.value}%`; };
  root.addEventListener('change', e => {
    const box = e.target.closest('.sl-pick'); if (!box) return;
    if (e.target.classList.contains('sl-sel')) {
      const custom = +e.target.value === CUSTOM;
      box.querySelector('.sl-range').hidden = !custom;
      if (!custom && e.target.value) show(box, PCT[+e.target.value]);   // the bar starts from the last named level
      later(box, true);
    } else if (e.target.type === 'range') later(box, true);
  });
  root.addEventListener('input', e => { const box = e.target.type === 'range' && e.target.closest('.sl-pick'); if (box) show(box); });
  root.addEventListener('click', e => {
    const b = e.target.closest('.sl-step'), box = b?.closest('.sl-pick'); if (!box) return;
    const r = box.querySelector('input[type=range]');
    show(box, Math.max(MIN, Math.min(MAX, +r.value + +b.dataset.slstep)));
    later(box, false);
  });
}

// "Changed by the parents / by teacher Mimi on 16/12"
export function byLine(v) {
  if (!v.by || !v.at) return '';
  const who = v.by.own ? t('slByParents') : `${v.by.gender === 'm' ? t('slMr') : t('slMs')} ${esc(v.by.name)}`;
  const d = new Date(v.at);
  return t('slBy', { who, d: `${d.getDate()}/${d.getMonth() + 1}` });
}

// the machine's suggestion, with yes / no
export function hintHtml(v, name = '') {
  if (!v?.hint) return '';
  const to = v.hintTo;
  return `<div class="sl-hint ${v.hint}" data-slkid="${v.kid}" data-slto="${to}">
    <span class="sl-hint-t">${v.hint === 'up' ? '🎉' : '🤗'} ${t(v.hint === 'up' ? 'slHintUp' : 'slHintDown', { name: esc(name), l: levelName(to) })}</span>
    <span class="sl-hint-b"><button class="pbtn primary sm" data-sl="yes">${t('slYes')}</button><button class="pbtn sm" data-sl="no">${t('slNo')}</button></span></div>`;
}
// yes / no on any suggestion inside root; then(view) after the server answered
// (root is often the page's main box, kept across pages: one listener, the newest 'then')
export function bindHints(root, then) {
  root._slThen = then;
  if (root._slBound) return;
  root._slBound = true;
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-sl]'), box = b?.closest('.sl-hint');
    if (!box) return;
    b.disabled = true;
    try {
      const kid = +box.dataset.slkid;
      const v = b.dataset.sl === 'yes' ? await speakLevels.set(kid, +box.dataset.slto) : await speakLevels.dismiss(kid);
      box.remove(); root._slThen?.(v);
    } catch { b.disabled = false; }
  });
}

export const text = {
  slTitle: ['Mức luyện nói', 'Speaking level'],
  spLv5: ['🎚 Tùy chỉnh', '🎚 Custom'], slPctAria: ['Phần trăm số từ máy cần nghe rõ', 'Percent of the words to be heard clearly'],
  spLv1: ['🌱 Mới tập', '🌱 Starting'], spLv2: ['🌿 Vừa', '🌿 Steady'], spLv3: ['🌳 Giỏi', '🌳 Good'], spLv4: ['⭐ Chuẩn', '⭐ Clear'],
  slNote: ['Máy cần nghe rõ bao nhiêu từ của câu thì tính là đạt. Bé không thấy con số này.', 'How much of a sentence the machine must hear clearly to pass. The child does not see this.'],
  slAuto: ['Theo mặc định ({l})', 'Default ({l})'],
  slPct1: ['nghe rõ 40% số từ', '40% of the words heard'], slPct2: ['nghe rõ 60% số từ', '60% of the words heard'],
  slPct3: ['nghe rõ 80% số từ', '80% of the words heard'], slPct4: ['nghe rõ mọi từ', 'every word heard'],
  slBy: ['{who} đổi ngày {d}', 'Changed by {who} on {d}'], slByParents: ['Ba Mẹ', 'the parents'], slMs: ['cô', 'Ms'], slMr: ['thầy', 'Mr'],
  slHintUp: ['{name} nói tốt 3 lượt liền. Thử lên mức {l}?', '{name} spoke well 3 times in a row. Try level {l}?'],
  slHintDown: ['{name} đang thấy khó, nhiều câu phải chờ người lớn nghe. Hạ xuống mức {l}?', '{name} finds it hard: many sentences wait for a grown-up. Go down to {l}?'],
  slYes: ['Đồng ý', 'Yes'], slNo: ['Không', 'No'],
  slRoom: ['Mức luyện nói của lớp', 'Class speaking level'],
  slRoomNote: ['Cho các bé chưa có mức riêng. Mức riêng của từng bé chỉnh ở cột "Mức nói".', 'For children without their own level. Each child\'s own level is in the "Speaking" column.'],
  slCol: ['Mức nói', 'Speaking'],
  slSaved: ['Đã lưu mức luyện nói', 'Speaking level saved'],
  slNoKid: ['Chưa đọc được mức luyện nói của bé (thử mở lại Góc Ba Mẹ).', 'Could not read the speaking level (open the Parents\' Corner again).'],
  slDefault: ['Mức luyện nói mặc định', 'Default speaking level'],
  slDefaultNote: ['Cho bé chưa có mức riêng và lớp chưa chọn mức.', 'For children with no level of their own and no class level.'],
};

export const css = `
.sl-hint { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; padding: .6rem .8rem; border-radius: 12px; background: #ecfdf5; border: 1px solid #a7f3d0; }
.sl-hint.down { background: #fffbeb; border-color: #fde68a; }
.sl-hint-t { flex: 1 1 14rem; }
.sl-hint-b { display: flex; gap: .4rem; }
html[data-mode="dark"] .sl-hint { background: #064e3b; border-color: #065f46; }
html[data-mode="dark"] .sl-hint.down { background: #451a03; border-color: #78350f; }
.sl-pick { display: grid; gap: .35rem; }
.sl-range { display: flex; align-items: center; gap: .4rem; }
.sl-range[hidden] { display: none; }
.sl-range input[type=range] { flex: 1 1 8rem; min-width: 6rem; accent-color: #3d7bff; }
.sl-val { min-width: 3em; text-align: right; }
.sl-range .sl-step { flex: none; width: 2.2rem; height: 2.2rem; padding: 0; border-radius: 50%; font-size: 1.25rem; font-weight: 800; line-height: 1; display: inline-flex; align-items: center; justify-content: center; border: 1px solid currentColor; background: transparent; color: inherit; cursor: pointer; }
.rg-sl .sl-pick { min-width: 12rem; }
.rg-sl .sl-up { margin-left: .25rem; cursor: pointer; }
`;

addText(text);
if (typeof document !== 'undefined' && !document.getElementById('speak-ui-css')) {
  const st = document.createElement('style'); st.id = 'speak-ui-css'; st.textContent = css; document.head.append(st);
}
