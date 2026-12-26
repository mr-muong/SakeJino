// The page that turns one topic of a teacher's course into a PowerPoint file (THIET-KE-POWERPOINT.md):
// pick the lessons, the games, a template or the school's own background and how the answers go in; the slides at the right
// are drawn from the same boxes the file is written from (js/course-pptx.js), so what she sees is what she downloads.
import { R } from './adult/paths.js';
import { state } from './store.js';
import { t, tr, addText } from './i18n.js';
import { download, unzip } from './xlsx.js';
import { packPptx, PPTX_TYPE } from './pptx.js';
import { buildDeck, GAMES, guessText, TEMPLATES } from './course-pptx.js';
import { light } from './pptx-kit.js';

addText({
  ppTitle: ['Xuất PowerPoint', 'PowerPoint'],
  ppTip: ['Xuất chủ đề này ra PowerPoint', 'This topic as a PowerPoint file'],
  ppTopic: ['Chủ đề', 'Topic'],
  ppLessons: ['Chọn bài', 'Lessons'],
  ppTpl: ['Chọn mẫu', 'Template'],
  ppOpts: ['Tùy chọn', 'Options'],
  ppAns: ['Đáp án', 'Answers'],
  ppClick: ['Bấm chuột mới hiện, ngay trên slide', 'On the same slide, shown on click'],
  ppAfter: ['Slide riêng, ngay sau câu hỏi', 'On their own slide, after the question'],
  ppEnd: ['Gom vào cuối file', 'All at the end'],
  ppNo: ['Không có đáp án trên slide bài học', 'No answers on the lesson slides'],
  ppMax: ['Số câu trắc nghiệm, xếp câu mỗi hoạt động', 'Questions or sentences of an activity'],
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
  ppGames: ['Trò chơi', 'Games'],
  ppGamesTip: ['Trò lấy câu hỏi từ các bài đã chọn.', 'The questions come from the chosen lessons.'],
  ppFew: ['Cần thêm: {what}', 'Needs more: {what}'],
  ppFound: ['Có {n}, cần ít nhất {need}.', '{n} found, at least {need} needed.'],
  ppBg: ['Nền của trường', 'School background'],
  ppBgTip: ['Chọn một ảnh, hoặc một file PowerPoint của trường để lấy ảnh nền. Ảnh chỉ dùng trên máy này, không gửi lên trang.', 'Pick a picture, or a PowerPoint file of the school to take its background from. It stays on this computer.'],
  ppBgPick: ['Chọn ảnh nền', 'Pick a background'],
  ppBgOther: ['Đổi ảnh nền', 'Another background'],
  ppBgOff: ['Bỏ ảnh nền', 'Remove it'],
  ppBgLogo: ['Chừa góc trái trên cho logo', 'Keep the top left corner free for the logo'],
  ppBgNone: ['Không tìm thấy ảnh nền trong file này. Hãy chọn một ảnh.', 'No background picture in this file. Pick a picture.'],
  ppText: ['Chữ hướng dẫn trên slide', 'Instructions on the slides'],
  ppTap: ['Bấm vào một slide để xem đáp án.', 'Click a slide to see its answers.'],
  ppHidden: ['ẩn, mở từ bảng điểm', 'hidden, opens from the board'],
  ppDesk: ['Trò chơi chạy trong PowerPoint trên máy tính; Google Slides có thể không chạy.', 'The games run in PowerPoint on a computer; Google Slides may not run them.'],
  ppFail: ['Chưa tạo được file. Thử lại bằng Chrome hoặc Edge.', 'The file could not be made. Try Chrome or Edge.'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileName = s => `${String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'bai-hoc'}.pptx`;
const u = pt => `${(pt / 9.6).toFixed(3)}cqw`;   // 960 points across the slide
const FIRST = 40;   // slides drawn at once
const GAME = {   // name, what it needs, how many
  flip: [['Lật thẻ', 'Flip the cards'], ['cặp từ, hoặc câu luyện nói có hình hay nghĩa', 'word pairs, or speaking lines with a picture or meaning'], 4],
  who: [['Ai nói câu này? / Thuộc nhóm nào?', 'Who said it? / Which group?'], ['bài hội thoại có tên người nói, hoặc bài chia nhóm', 'a talk with names, or a sorting activity'], 4],
  memory: [['Tìm cặp', 'Memory match'], ['cặp từ ngắn', 'short word pairs'], 4],
  chef: [['Xếp câu nhanh', 'Sentence chef'], ['câu xếp từ', 'sentences to put in order'], 3],
  plate: [['Chọn đĩa, 30 giây', 'Pick a plate, 30 seconds'], ['câu hỏi để trả lời miệng', 'questions to answer aloud'], 4],
  board: [['Thử thách cả lớp (bảng điểm)', 'Class challenge (board)'], ['ít nhất hai bài, mỗi bài ba câu hỏi', 'two lessons with three questions each'], 0],
};

// a slide as HTML, from the same boxes as the file; what a click shows carries .pp-hide, what it takes away .pp-gone
function slideHtml(s, th, no = '') {
  const at = b => `left:${b.x / 9.6}%;top:${b.y / 5.4}%;width:${b.w / 9.6}%;`;
  const left = new Set([...(s.main || []), ...(s.trig || []).map(([, c]) => c[0])].flat().filter(e => e[1] === 'out' && !e[4]).map(e => e[0]));
  const span = ([x, o = {}]) => { const css = `${o.color ? `color:${th[o.color]};` : ''}${o.bold ? 'font-weight:700;' : ''}`; return css ? `<span style="${css}">${esc(x)}</span>` : esc(x); };
  const par = (p, b, i) => { const list = Array.isArray(p) ? p : [[p]], hang = b.hang && !list.some(x => x[1] && x[1].flat);
    const css = `${i && b.gap ? `margin-top:${u(b.gap)};` : ''}${hang ? 'display:flex;' : ''}`;
    return `<p${css ? ` style="${css}"` : ''}>${hang ? `<span style="flex:none;width:${u(b.hang)}">${span(list[0])}</span><span>${list.slice(1).map(span).join('')}</span>` : list.map(span).join('')}</p>`; };
  const box = (b, i) => (b.clear ? '' : `<div class="pp-box ${b.anchor === 'ctr' ? 'mid' : b.anchor === 'b' ? 'end' : ''}${b.hide ? ' pp-hide' : ''}${left.has(i) ? ' pp-gone' : ''}" style="${at(b)}height:${b.h / 5.4}%;font-size:${u(b.size)};color:${th[b.color || 'ink']};padding:${b.anchor === 't' ? u(4) : 0} ${u(b.pad || 0)}${b.bold ? ';font-weight:700' : ''}${b.fill ? `;background:${th[b.fill]}` : ''}${b.oval ? ';border-radius:50%' : b.round ? `;border-radius:${u(12)}` : ''}${
    b.line ? `;border:${u(b.line.w)} solid ${th[b.line.color]}${b.line.alpha ? '59' : ''}` : ''}${b.link ? ';text-decoration:underline' : ''}${b.align === 'ctr' ? ';text-align:center' : b.align === 'r' ? ';text-align:right' : ''}">${b.paras.map((p, k) => par(p, b, k)).join('')}</div>`);
  return `<div class="pp-slide" style="background:${th.bg}${th.bgUrl ? ` url(${th.bgUrl}) center / cover` : ''};color:${th.ink};font-family:${th.font}, Arial, sans-serif">${th.bgUrl ? '' : th.deco.map(d => `<i style="${at(d)}height:${d.h / 5.4}%;background:${th[d.color]}${d.shape === 'ellipse' ? ';border-radius:50%' : ''}"></i>`).join('')}${s.boxes.map(box).join('')}${
    no && th.num ? box({ x: 895, y: th.num.y, w: 50, h: th.num.h, size: 13, bold: true, align: 'ctr', anchor: 'ctr', color: th.num.color, paras: [String(no)] }, -1) : ''}</div>`;
}
const thumb = th => slideHtml({ boxes: [{ x: 60, y: 60, w: 840, h: 180, size: 150, bold: true, color: 'head', paras: ['Aa'] }, ...['accent', 'two', 't1', 't2'].map((c, i) => ({ x: 60 + i * 215, y: 300, w: 195, h: 130, fill: c, round: true, size: 20, paras: [] }))] }, th);

// ───── the school's own background: a picture, or the background of a PowerPoint file; it never leaves this computer ─────
const dirOf = p => p.slice(0, p.lastIndexOf('/')), nameOf = p => p.slice(p.lastIndexOf('/') + 1);
const joinPath = (dir, rel) => { const out = rel[0] === '/' ? [] : dir.split('/'); rel.split('/').forEach(x => { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); }); return out.join('/'); };
async function bgOfPptx(bytes) {
  const files = await unzip(bytes, /\.(xml|rels|png|jpe?g|gif|svg|webp)$/i), dec = new TextDecoder(), read = n => { const b = files.get(n); return b ? dec.decode(b) : ''; };
  const rels = p => { const m = {}, re = /<Relationship\b[^>]*>/g, x = read(`${dirOf(p)}/_rels/${nameOf(p)}.rels`); let r; while ((r = re.exec(x))) { const g = k => (new RegExp(`\\s${k}="([^"]*)"`).exec(r[0]) || [])[1] || ''; m[g('Id')] = { type: g('Type'), path: joinPath(dirOf(p), g('Target')) }; } return m; };
  const size = /<p:sldSz\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/.exec(read('ppt/presentation.xml')) || [0, 0, 0];
  const find = p => {   // its background picture, or a picture that covers nearly the whole slide
    const x = read(p), m = rels(p), id = (/<p:bg>[\s\S]*?r:embed="([^"]+)"[\s\S]*?<\/p:bg>/.exec(x) || [])[1];
    if (id && m[id]) return m[id].path;
    const re = /<p:pic>[\s\S]*?<\/p:pic>/g; let g;
    while ((g = re.exec(x))) { const e = /<a:ext cx="(\d+)" cy="(\d+)"/.exec(g[0]), r = /r:embed="([^"]+)"/.exec(g[0]); if (e && r && m[r[1]] && +e[1] >= size[1] * 0.9 && +e[2] >= size[2] * 0.9) return m[r[1]].path; }
    return '';
  };
  const up = (p, kind) => (Object.values(rels(p)).find(r => r.type.endsWith(`/${kind}`)) || {}).path;
  const slides = [...files.keys()].filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).slice(0, 5), count = {};
  for (const p of slides) { const lay = up(p, 'slideLayout'), mas = lay && up(lay, 'slideMaster'), hit = find(p) || (lay && find(lay)) || (mas && find(mas)); if (hit && files.get(hit)) count[hit] = (count[hit] || 0) + 1; }
  const best = Object.keys(count).sort((a, b) => count[b] - count[a])[0];   // most of the first slides use it (a cover may have its own)
  return best ? new Blob([files.get(best)], { type: /\.png$/i.test(best) ? 'image/png' : /\.svg$/i.test(best) ? 'image/svg+xml' : 'image/jpeg' }) : null;
}
// is the picture dark where the slide's texts go?
function isDark(img) {
  try {
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 18;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 18); g.drawImage(img, 0, 0, 32, 18);
    const d = g.getImageData(0, 0, 32, 18).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += light([d[i], d[i + 1], d[i + 2]]);
    return sum / (d.length / 4) < 0.18;
  } catch { return false; }
}
// a picture ready for the file: PNG or JPEG as it is when it is small enough, else drawn again at slide size
async function bgPicture(file) {
  const blob = /\.pptx$/i.test(file.name) ? await bgOfPptx(new Uint8Array(await file.arrayBuffer())) : file;
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
    const w = img.naturalWidth || 1920, h = img.naturalHeight || 1080;
    let out = blob, W = w, H = h;
    if (!/^image\/(png|jpeg)$/.test(blob.type) || blob.size > 3e6) {
      const k = Math.min(1, 1920 / w), cv = document.createElement('canvas'); W = cv.width = Math.round(w * k); H = cv.height = Math.round(h * k);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
      out = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.9));
    }
    return { bytes: new Uint8Array(await out.arrayBuffer()), type: out.type, w: W, h: H, dark: isDark(img), url: URL.createObjectURL(out) };
  } finally { URL.revokeObjectURL(url); }
}

let keep = { tpl: TEMPLATES[0].id, answers: 'click', max: 5, notes: true, off: [], logo: true, bg: null, text: '', textOf: '' };   // her last choices, while the site is open

export function pptxPage(H, P, c, topicId) {
  const usable = c.topics.filter(tp => tp.lessons.length), tp = usable.find(x => x.id === topicId) || usable[0];
  if (!tp) { H.go(`${R.courses}/${c.id}`); return; }
  if (keep.textOf !== c.id) { keep.text = ''; keep.textOf = c.id; }   // another subject may be in another language
  const on = new Set(tp.lessons.map(l => l.id));
  let deck = null, all = false;
  const sel = (key, list) => `<select data-pp="${key}">${list.map(([v, name]) => `<option value="${v}" ${String(keep[key]) === String(v) ? 'selected' : ''}>${name}</option>`).join('')}</select>`;
  H.app.innerHTML = `<div class="ppage pp-page">
    ${P.head({ back: `${R.courses}/${c.id}`, title: `⬇ ${t('ppTitle')}`, sub: `${esc(c.icon)} ${esc(c.name)}` })}
    <div class="pp-two"><div>
      <section class="pgroup"><h2>${t('ppLessons')}</h2><div class="plist pad">
        ${usable.length > 1 ? `<label class="pp-fld"><small>${t('ppTopic')}</small><select data-pp="topic">${usable.map(x => `<option value="${esc(x.id)}" ${x === tp ? 'selected' : ''}>${esc(x.icon)} ${esc(x.name)}</option>`).join('')}</select></label>` : `<b>${esc(tp.icon)} ${esc(tp.name)}</b>`}
        <div class="pp-lessons">${tp.lessons.map(l => `<label class="xl-tp"><input type="checkbox" data-les="${esc(l.id)}" checked> ${esc(l.title)}</label>`).join('')}</div></div></section>
      <section class="pgroup"><h2>${t('ppGames')}</h2><div class="plist pad" data-x="games"></div></section>
      <section class="pgroup"><h2>${t('ppTpl')}</h2><div class="plist pad"><div class="pp-tpls">${TEMPLATES.map(x => `<button type="button" class="pp-tpl" data-tpl="${x.id}">${thumb({ ...x })}<span>${tr(x.name)}</span></button>`).join('')}</div></div></section>
      <section class="pgroup"><h2>${t('ppBg')}</h2><div class="plist pad" data-x="bg"></div></section>
      <section class="pgroup"><h2>${t('ppOpts')}</h2><div class="plist pad">
        <label class="pp-fld"><small>${t('ppAns')}</small>${sel('answers', [['click', t('ppClick')], ['after', t('ppAfter')], ['end', t('ppEnd')], ['no', t('ppNo')]])}</label>
        <label class="pp-fld"><small>${t('ppMax')}</small>${sel('max', [[5, t('ppMaxN', { n: 5 })], [10, t('ppMaxN', { n: 10 })], [0, t('ppMaxAll')]])}</label>
        <label class="pp-fld"><small>${t('ppText')}</small><select data-pp="text">${[['en', 'English'], ['vi', 'Tiếng Việt']].map(([v, name]) => `<option value="${v}" ${(keep.text || guessText(c, tp)) === v ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
        <label class="xl-tp"><input type="checkbox" data-pp="notes" ${keep.notes ? 'checked' : ''}> ${t('ppNotes')}</label></div></section>
    </div><section class="pgroup"><h2 class="split"><span>${t('ppPreview')}</span><b data-x="n"></b></h2><div class="plist pad" data-x="view"></div></section></div>
    <div class="pp-foot"><small class="muted">${t('ppFoot')} ${t('ppDesk')}</small><button type="button" class="pbtn primary" data-x="get">⬇ ${t('ppGet')}</button></div></div>`;
  const q = k => H.app.querySelector(`[data-x="${k}"]`);
  const bgPart = () => { q('bg').innerHTML = `${keep.bg ? `<img class="pp-bg" src="${keep.bg.url}" alt="">` : `<small class="muted">${t('ppBgTip')}</small>`}
      <div class="pp-row"><button type="button" class="pbtn sm" data-bg="pick">${t(keep.bg ? 'ppBgOther' : 'ppBgPick')}</button>${keep.bg ? `<button type="button" class="pbtn sm" data-bg="off">${t('ppBgOff')}</button>` : ''}</div>
      <input type="file" accept="image/*,.pptx" hidden data-bgfile>${keep.bg ? `<label class="xl-tp"><input type="checkbox" data-pp="logo" ${keep.logo ? 'checked' : ''}> ${t('ppBgLogo')}</label>` : ''}`; };
  const gamePart = () => { q('games').innerHTML = `<small class="muted">${t('ppGamesTip')}</small><div class="pp-games">${GAMES.map(id => { const [name, need, n] = GAME[id], ok = !!(deck.pick && deck.pick[id]);
    return `<label class="xl-tp ${ok ? '' : 'off'}"><input type="checkbox" data-game="${id}" ${ok ? (keep.off.includes(id) ? '' : 'checked') : 'disabled'}> <span>${tr(name)}${ok ? '' : `<small>${t('ppFew', { what: tr(need) })}.${n ? ` ${t('ppFound', { n: deck.have[id], need: n })}` : ''}</small>`}</span></label>`; }).join('')}</div>`; };
  const draw = () => {
    deck = buildDeck(c, tp, { ...keep, text: keep.text || guessText(c, tp), games: GAMES.filter(g => !keep.off.includes(g)), lessons: [...on], lang: state.lang });
    const th = { ...deck.theme, bgUrl: keep.bg ? keep.bg.url : '' }, list = deck.empty ? [] : deck.slides, show = all ? list : list.slice(0, FIRST);
    H.app.querySelectorAll('[data-tpl]').forEach(b => { b.classList.toggle('on', b.dataset.tpl === keep.tpl); b.setAttribute('aria-pressed', b.dataset.tpl === keep.tpl); });
    q('n').textContent = t('ppCount', { n: list.length });
    q('get').disabled = deck.empty;
    q('view').innerHTML = `${deck.empty ? `<p class="pempty">${t('ppNone')}</p>` : `<small class="muted">${t('ppTap')}</small><div class="pp-grid">${show.map((s, i) => `<div>${s.main || s.trig ? `<button type="button" class="pp-play" data-play aria-label="${i + 1}. ${esc(s.label)}">${slideHtml(s, th, i + 1)}</button>` : slideHtml(s, th, i + 1)}<small class="muted${s.game ? ' pp-g' : ''}">${i + 1}. ${esc(s.label)}${s.hidden ? ` (${t('ppHidden')})` : ''}</small></div>`).join('')}</div>`}
      ${show.length < list.length ? `<button type="button" class="pbtn" data-more>${t('ppMore', { n: list.length - show.length })}</button>` : ''}
      ${deck.skipped ? `<small class="pg-note">${t('ppSkip', { n: deck.skipped })}</small>` : ''}`;
  };
  draw(); gamePart(); bgPart();
  H.app.oninput = null;
  H.app.onchange = async e => {
    const d = e.target.dataset, v = e.target.value;
    if (d.bgfile != null) {
      const file = e.target.files[0]; if (!file) return;
      let bg = null; try { bg = await bgPicture(file); } catch { /* not a picture */ }
      if (!q('bg')) return;   // she left the page
      if (!bg) { H.toast(t('ppBgNone')); e.target.value = ''; return; }
      if (keep.bg) URL.revokeObjectURL(keep.bg.url);
      keep.bg = bg; bgPart(); draw(); return;
    }
    if (d.les) { if (e.target.checked) on.add(d.les); else on.delete(d.les); draw(); gamePart(); return; }
    if (d.game) keep.off = e.target.checked ? keep.off.filter(x => x !== d.game) : [...keep.off, d.game];
    else if (d.pp === 'topic') { H.go(`${R.courses}/${c.id}.~ppt.${v}`); return; }
    else if (d.pp === 'max') keep.max = +v;
    else if (d.pp === 'notes' || d.pp === 'logo') keep[d.pp] = e.target.checked;
    else if (d.pp === 'text') { keep.text = v; draw(); gamePart(); return; }
    else if (d.pp) keep[d.pp] = v;
    else return;
    draw();
  };
  H.app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tpl) { keep.tpl = b.dataset.tpl; draw(); return; }
    if (b.dataset.play != null) { b.classList.toggle('open'); return; }
    if (b.dataset.bg === 'pick') { H.app.querySelector('[data-bgfile]').click(); return; }
    if (b.dataset.bg === 'off') { URL.revokeObjectURL(keep.bg.url); keep.bg = null; bgPart(); draw(); return; }
    if (b.dataset.more != null) { all = true; draw(); return; }
    if (b.dataset.x !== 'get' || deck.empty) return;
    b.disabled = true;
    try { download(await packPptx(deck), fileName(deck.title), PPTX_TYPE); } catch { H.toast(t('ppFail')); }
    b.disabled = false;
  };
}
