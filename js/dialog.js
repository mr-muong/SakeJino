// The site's own yes / no and text boxes, in place of the browser's confirm() / prompt().
// Why: Safari on iPhone / iPad offers "Hộp thoại loại bỏ" (block dialogs) on a confirm(); once tapped, every later
// confirm() / prompt() of the page returns at once without showing anything, and the button seems dead.
//   if (!(await ask(t('…')))) return;          → true / false
//   const name = await askText(t('…'), old);  → the text, or null when cancelled
// They sit above any open modal (own layer), Esc / a tap outside cancels. No imports: any page may use them.
let open = null;   // one at a time: a second call cancels the first

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vi = () => (document.documentElement.lang || 'vi').indexOf('en') !== 0;

function show(body, { ok, cancel, danger, input }, value) {
  if (open) open(null);
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'dlg-wrap';
    wrap.innerHTML = `<div class="modal dlg" role="alertdialog" aria-modal="true">
      <p class="dlg-msg">${esc(body).replace(/\n/g, '<br>')}</p>
      ${input ? `<input class="co-in dlg-in" type="text" maxlength="${input.max || 200}" autocomplete="off" value="${esc(value ?? '')}">` : ''}
      <div class="dlg-row"><button class="btn" data-d="no">${esc(cancel || (vi() ? 'Thôi' : 'Cancel'))}</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-d="yes">${esc(ok || 'OK')}</button></div></div>`;
    const inp = wrap.querySelector('.dlg-in');
    const done = v => {
      if (open !== done) return;
      open = null; document.removeEventListener('keydown', key, true); wrap.remove(); resolve(v);
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(input ? null : false); }
      else if (e.key === 'Enter' && inp && e.target === inp) { e.preventDefault(); done(inp.value); }
    };
    open = done;
    wrap.addEventListener('click', e => {
      if (e.target === wrap) return done(input ? null : false);
      const b = e.target.closest('[data-d]');
      if (b) done(b.dataset.d === 'yes' ? (input ? inp.value : true) : (input ? null : false));
    });
    document.addEventListener('keydown', key, true);
    document.body.append(wrap);
    requestAnimationFrame(() => { wrap.classList.add('show'); (inp || wrap.querySelector('[data-d="yes"]')).focus(); if (inp) inp.select(); });
  });
}
export const ask = (msg, opts = {}) => show(msg, opts);
export const askText = (msg, value = '', opts = {}) => show(msg, { ...opts, input: { max: opts.max } }, value);
