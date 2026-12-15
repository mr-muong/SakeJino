// The frame of a grown-up area (teacher #/co, admin #/quan-tri): a navigation bar (left on a computer, at the bottom on a
// phone) and the main column. Returns the corner helpers with app = the main column, so any corner page draws inside it.
import { icon } from '../parents.js';

// items: [[sub, icon, label]]; base: '#/co'; cur: the current sub ('' = overview)
export function shell(H, base, items, cur, label = '') {
  H.app.innerHTML = `<div class="co-shell">
    <nav class="co-nav" aria-label="${label}">${items.map(([k, ic, text, badge]) => `<a href="${base}${k ? `/${k}` : ''}" class="${k === cur ? 'on' : ''}" ${k === cur ? 'aria-current="page"' : ''}>${icon(ic, 20)}<span>${text}</span>${badge ? `<em class="co-badge">${badge}</em>` : ''}</a>`).join('')}</nav>
    <main class="co-main"></main></div>`;
  document.documentElement.dataset.adult = '';
  window.scrollTo(0, 0);
  return { ...H, app: H.app.querySelector('.co-main') };
}
