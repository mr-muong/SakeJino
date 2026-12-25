// The page that turns one topic of a teacher's course into a PowerPoint file (THIET-KE-POWERPOINT.md):
// pick the lessons, a template and how the answers go in; the slides at the right are drawn from the same boxes
// the file is written from (js/course-pptx.js), so what she sees is what she downloads.
import { R } from './adult/paths.js';
import { state } from './store.js';
import { t, tr, addText } from './i18n.js';
import { download } from './xlsx.js';
import { packPptx, PPTX_TYPE } from './pptx.js';
import { buildDeck, TEMPLATES } from './course-pptx.js';

addText({
  ppTitle: ['Xuất PowerPoint', 'PowerPoint'],
  ppTip: ['Xuất chủ đề này ra PowerPoint', 'This topic as a PowerPoint file'],
  ppTopic: ['Chủ đề', 'Topic'],
  ppLessons: ['Chọn bài', 'Lessons'],
  ppTpl: ['Chọn mẫu', 'Template'],
  ppOpts: ['Tùy chọn', 'Options'],
  ppAns: ['Đáp án', 'Answers'],
  ppAfter: ['Slide riêng, ngay sau câu hỏi', 'On their own slide, after the question'],
  ppEnd: ['Gom vào cuối file', 'All at the end'],
  ppNo: ['Không kèm đáp án', 'No answer slides'],
  ppMax: ['Số câu trắc nghiệm mỗi hoạt động', 'Questions of each quiz'],
  ppMaxN: ['Tối đa {n} câu', 'Up to {n}'],
  ppMaxAll: ['Tất cả', 'All'],
  ppNotes: ['Ghi đáp án vào ghi chú của người dạy', 'Write the answers in the speaker notes'],
  ppPreview: ['Xem trước', 'Preview'],
  ppCount: ['{n} slide', '{n} slides'],
  ppSkip: ['{n} trò máy tự ra đề không đưa vào PowerPoint được.', '{n} games that make their own questions cannot go into PowerPoint.'],
  ppNone: ['Chọn ít nhất một bài có nội dung.', 'Pick at least one lesson with content.'],
  ppFoot: ['Chữ và bảng sửa tiếp được trong PowerPoint.', 'Texts and tables stay editable in PowerPoint.'],
  ppGet: ['Tải PowerPoint', 'Download'],
  ppMore: ['Xem thêm {n} slide', 'Show {n} more'],
  ppFail: ['Chưa tạo được file. Thử lại bằng Chrome hoặc Edge.', 'The file could not be made. Try Chrome or Edge.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileName = s => `${String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'bai-hoc'}.pptx`;
const u = pt => `${(pt / 9.6).toFixed(3)}cqw`;   // 960 points across the slide
const FIRST = 40;   // slides drawn at once

// a slide as HTML, from the same boxes as the file
function slideHtml(s, th) {
  const at = b => `left:${b.x / 9.6}%;top:${b.y / 5.4}%;width:${b.w / 9.6}%;`;
  const box = b => {
    if (b.table) {
      const { cols, rowH, rows, boldFirst } = b.table, sum = cols[0] + cols[1];
      return `<table style="${at(b)}font-size:${u(b.size)}">${rows.map(r => `<tr>${r.map((x, k) => `<td style="width:${cols[k] / sum * 100}%;height:${u(rowH)};border-color:${th.accent};padding:0 ${u(10)}${boldFirst && !k ? ';font-weight:700' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
    }
    return `<div class="pp-box ${b.anchor === 'ctr' ? 'mid' : b.anchor === 'b' ? 'end' : ''}" style="${at(b)}height:${b.h / 5.4}%;font-size:${u(b.size)};color:${th[b.color || 'ink']};padding:0 ${u(b.pad || 0)}${b.bold ? ';font-weight:700' : ''}${b.fill ? `;background:${th[b.fill]}` : ''}${b.round ? `;border-radius:${u(14)}` : ''}${b.align === 'ctr' ? ';text-align:center' : ''}">${
      b.paras.map((p, i) => `<p${i && b.gap ? ` style="margin-top:${u(b.gap)}"` : ''}>${esc(p)}</p>`).join('')}</div>`;
  };
  return `<div class="pp-slide" style="background:${th.bg};color:${th.ink}">${th.deco.map(d => `<i style="${at(d)}height:${d.h / 5.4}%;background:${th[d.color]}${d.shape === 'ellipse' ? ';border-radius:50%' : ''}"></i>`).join('')}${s.boxes.map(box).join('')}</div>`;
}
const thumb = th => slideHtml({ boxes: [{ x: 90, y: 90, w: 800, h: 200, size: 150, bold: true, color: 'head', paras: ['Aa'] }, { x: 90, y: 320, w: 380, h: 130, fill: 'card', round: true, size: 20, paras: [] }, { x: 490, y: 320, w: 380, h: 130, fill: 'accent', round: true, size: 20, paras: [] }] }, th);

let keep = { tpl: 'xanh', answers: 'after', max: 5, notes: true };   // her last choices, while the site is open

export function pptxPage(H, P, c, topicId) {
  const usable = c.topics.filter(tp => tp.lessons.length), tp = usable.find(x => x.id === topicId) || usable[0];
  if (!tp) { H.go(`${R.courses}/${c.id}`); return; }
  const on = new Set(tp.lessons.map(l => l.id));
  let deck = null, all = false;
  const sel = (key, list) => `<select data-pp="${key}">${list.map(([v, name]) => `<option value="${v}" ${String(keep[key]) === String(v) ? 'selected' : ''}>${name}</option>`).join('')}</select>`;
  H.app.innerHTML = `<div class="ppage pp-page">
    ${P.head({ back: `${R.courses}/${c.id}`, title: `⬇ ${t('ppTitle')}`, sub: `${esc(c.icon)} ${esc(c.name)}` })}
    <div class="pp-two"><div>
      <section class="pgroup"><h2>${t('ppLessons')}</h2><div class="plist pad">
        ${usable.length > 1 ? `<label class="pp-fld"><small>${t('ppTopic')}</small><select data-pp="topic">${usable.map(x => `<option value="${esc(x.id)}" ${x === tp ? 'selected' : ''}>${esc(x.icon)} ${esc(x.name)}</option>`).join('')}</select></label>` : `<b>${esc(tp.icon)} ${esc(tp.name)}</b>`}
        <div class="pp-lessons">${tp.lessons.map(l => `<label class="xl-tp"><input type="checkbox" data-les="${esc(l.id)}" checked> ${esc(l.title)}</label>`).join('')}</div></div></section>
      <section class="pgroup"><h2>${t('ppTpl')}</h2><div class="plist pad"><div class="pp-tpls">${TEMPLATES.map(x => `<button type="button" class="pp-tpl" data-tpl="${x.id}">${thumb(x)}<span>${tr(x.name)}</span></button>`).join('')}</div></div></section>
      <section class="pgroup"><h2>${t('ppOpts')}</h2><div class="plist pad">
        <label class="pp-fld"><small>${t('ppAns')}</small>${sel('answers', [['after', t('ppAfter')], ['end', t('ppEnd')], ['no', t('ppNo')]])}</label>
        <label class="pp-fld"><small>${t('ppMax')}</small>${sel('max', [[5, t('ppMaxN', { n: 5 })], [10, t('ppMaxN', { n: 10 })], [0, t('ppMaxAll')]])}</label>
        <label class="xl-tp"><input type="checkbox" data-pp="notes" ${keep.notes ? 'checked' : ''}> ${t('ppNotes')}</label></div></section>
    </div><section class="pgroup"><h2 class="split"><span>${t('ppPreview')}</span><b data-x="n"></b></h2><div class="plist pad" data-x="view"></div></section></div>
    <div class="pp-foot"><small class="muted">${t('ppFoot')}</small><button type="button" class="pbtn primary" data-x="get">⬇ ${t('ppGet')}</button></div></div>`;
  const q = k => H.app.querySelector(`[data-x="${k}"]`);
  const draw = () => {
    deck = buildDeck(c, tp, { ...keep, lessons: [...on], lang: state.lang });
    const th = TEMPLATES.find(x => x.id === keep.tpl), list = deck.empty ? [] : deck.slides, show = all ? list : list.slice(0, FIRST);
    H.app.querySelectorAll('[data-tpl]').forEach(b => { b.classList.toggle('on', b.dataset.tpl === keep.tpl); b.setAttribute('aria-pressed', b.dataset.tpl === keep.tpl); });
    q('n').textContent = t('ppCount', { n: list.length });
    q('get').disabled = deck.empty;
    q('view').innerHTML = `${deck.empty ? `<p class="pempty">${t('ppNone')}</p>` : `<div class="pp-grid">${show.map((s, i) => `<div>${slideHtml(s, th)}<small class="muted">${i + 1}. ${s.label}</small></div>`).join('')}</div>`}
      ${show.length < list.length ? `<button type="button" class="pbtn" data-more>${t('ppMore', { n: list.length - show.length })}</button>` : ''}
      ${deck.skipped ? `<small class="pg-note">${t('ppSkip', { n: deck.skipped })}</small>` : ''}`;
  };
  draw();
  H.app.oninput = null;
  H.app.onchange = e => {
    const d = e.target.dataset, v = e.target.value;
    if (d.les) { if (e.target.checked) on.add(d.les); else on.delete(d.les); }
    else if (d.pp === 'topic') { H.go(`${R.courses}/${c.id}.~ppt.${v}`); return; }
    else if (d.pp === 'max') keep.max = +v;
    else if (d.pp === 'notes') keep.notes = e.target.checked;
    else if (d.pp) keep[d.pp] = v;
    else return;
    draw();
  };
  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tpl) { keep.tpl = b.dataset.tpl; draw(); return; }
    if (b.dataset.more != null) { all = true; draw(); return; }
    if (b.dataset.x !== 'get' || deck.empty) return;
    b.disabled = true;
    try { download(await packPptx(deck), fileName(deck.title), PPTX_TYPE); } catch { H.toast(t('ppFail')); }
    b.disabled = false;
  };
}
