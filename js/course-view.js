// A course shown whole, read-only (THIET-KE-NHAP-XUAT-EXCEL.md, "trang tổng quan"): every topic as a group, its lessons and
// each activity with its content folded under it. One look for the admin's template page and the teacher's subject page.
import { t, tr, addText } from './i18n.js';
import { catalogOf, gameValues } from './school/course-kit.js';

addText({
  tvSize: ['{t} chủ đề · {l} bài · {a} hoạt động', '{t} topics · {l} lessons · {a} activities'],
  tvTopic: ['Chủ đề {i}', 'Topic {i}'],
  tvNoTopics: ['Chưa có chủ đề nào', 'No topics'],
  tvPlay: ['Chơi thử', 'Try'],
  tvNoAct: ['(chưa có hoạt động)', '(no activity)'],
  tvQuiz: ['Trắc nghiệm: {n} câu mỗi lượt, có {m} câu', 'Quiz: {n} a round, {m} questions'],
  tvRead: ['Đọc hiểu', 'Reading'], tvReadQs: ['{n} câu hỏi', '{n} questions'],
  tvOrderW: ['Sắp xếp từ thành câu', 'Put words in order'], tvOrderS: ['Xếp theo đúng thứ tự', 'Put in the right order'],
  tvPairs: ['Nối cặp: {n} cặp', 'Pairs: {n}'], tvGroups: ['Phân nhóm', 'Sort into groups'],
  tvSpeakSay: ['Luyện nói: nghe rồi nói theo ({n} câu)', 'Speaking: hear and say ({n})'], tvSpeakRead: ['Luyện nói: đọc to ({n} câu)', 'Speaking: read aloud ({n})'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// one activity: a line, its questions / pairs / steps folded under it
export function actHtml(a) {
  const more = (label, body) => `<details class="tv-more"><summary>${label}</summary>${body}</details>`;
  const qs = list => `<ol class="tv-qs">${(list || []).map(q => `<li>${q.pic ? `${esc(q.pic)} ` : ''}${esc(q.q)}<br>${(q.a || []).map((w, i) => `<span class="tv-a ${i ? '' : 'ok'}">${i ? '' : '✓ '}${esc(w)}</span>`).join(' ')}</li>`).join('')}</ol>`;
  switch (a.t) {
    case 'game': {
      const c = catalogOf(a.kind);
      if (!c) return `🎮 ${esc(a.kind)}`;
      const v = gameValues(c, a.p);
      const vals = c.fields.map(f => { const x = v[f.key], pick = Array.isArray(x) ? x : [x]; return `${tr(f.label)}: ${pick.map(k => tr(f.opts.find(o => o[0] === k)?.[1] || [String(k), String(k)])).join(', ')}`; }).join(' · ');
      return `${esc(c.icon)} ${esc(tr(c.name))}${vals ? `<small class="muted"> · ${esc(vals)}</small>` : ''}`;
    }
    case 'quiz': return more(`📝 ${t('tvQuiz', { n: a.n, m: (a.qs || []).length })}`, qs(a.qs));
    case 'read': return more(`📖 ${t('tvRead')}: ${esc(a.emoji)} ${esc(a.title)} · ${t('tvReadQs', { n: (a.qs || []).length })}`,
      `<p class="tv-text">${esc(a.text).replace(/\n/g, '<br>')}</p>${qs(a.qs)}`);
    case 'order': return more(`🔢 ${t(a.mode === 'steps' ? 'tvOrderS' : 'tvOrderW')} (${(a.list || []).length})`, `<ol class="tv-qs">${(a.list || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`);
    case 'pairs': return more(`🔗 ${t('tvPairs', { n: (a.pairs || []).length })}${a.title ? ` · ${esc(a.title)}` : ''}`, `<ul class="tv-qs">${(a.pairs || []).map(p => `<li>${esc(p[0])} ↔ ${esc(p[1])}</li>`).join('')}</ul>`);
    case 'groups': return more(`🗂 ${t('tvGroups')}: ${(a.groups || []).map(g => esc(g.name)).join(', ')}`, `<ul class="tv-qs">${(a.groups || []).map(g => `<li><b>${esc(g.name)}</b>: ${g.words.map(esc).join(', ')}</li>`).join('')}</ul>`);
    case 'speak': return more(`🎤 ${t(a.mode === 'read' ? 'tvSpeakRead' : 'tvSpeakSay', { n: (a.lines || []).length })}${a.title ? ` · ${esc(a.title)}` : ''}`,
      `<ol class="tv-qs">${(a.lines || []).map(x => `<li>${x.pic ? `${esc(x.pic)} ` : ''}<span lang="en">${esc(x.s)}</span>${x.vi ? ` <small class="muted">— ${esc(x.vi)}</small>` : ''}</li>`).join('')}</ol>`);
    default: return esc(a.t);
  }
}
export const courseSize = topics => ({ t: topics.length, l: topics.reduce((n, tp) => n + (tp.lessons || []).length, 0),
  a: topics.reduce((n, tp) => n + (tp.lessons || []).reduce((m, l) => m + (l.acts || []).length, 0), 0) });
// every topic as a group. play(l): the address to try a lesson; tools(tp, i) / lessonTools(l): more buttons; after(tp): under the lessons
export function topicsHtml(topics, { play, tools = () => '', lessonTools = () => '', after = () => '' }) {
  return topics.map((tp, i) => `<section class="pgroup" data-tp="${i}"><h2 class="split tv-tphead"><span>${esc(tp.icon)} ${t('tvTopic', { i: i + 1 })}: ${esc(tp.name)}</span>
      <span class="tv-tptools">${tools(tp, i)}<b>${(tp.lessons || []).length}</b></span></h2>
    <div class="plist">${(tp.lessons || []).map((l, k) => `<div class="tv-lesson">
      <div class="tv-lhead"><b>${/^\d+[.)]\s/.test(l.title || '') ? '' : `${k + 1}. `}${esc(l.title)}</b><span class="tv-lbtns">${lessonTools(l)}${(l.acts || []).length ? `<a class="pbtn" href="${play(l)}">▶ ${t('tvPlay')}</a>` : ''}</span></div>
      ${(l.acts || []).length ? (l.acts || []).map(a => `<div class="tv-act">${actHtml(a)}</div>`).join('') : `<span class="a-bad">${t('tvNoAct')}</span>`}</div>`).join('')
      || `<p class="pempty">—</p>`}${after(tp)}</div></section>`).join('');
}
