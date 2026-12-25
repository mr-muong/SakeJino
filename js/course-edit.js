// The teacher's course editor in the Teacher's Corner (THIET-KE-CHUONG-TRINH.md), #/ba-me/chuong-trinh[/<where>]:
//   (none)            the class's courses, make a new one
//   <course>          one course at a glance: every topic, lesson and activity; Excel; edit the whole or one topic
//   <course>.~sua     edit the whole course: name, icon, colour, grade; its topics, their lessons and pinned tests
//   <course>.~ppt[.<topic>]  one topic as a PowerPoint file (js/course-ppt.js)
//   <course>.@<topic> edit one topic: its name, lessons and pinned tests
//   <course>.<lesson> one lesson: title and its activities (ready-made games or the teacher's own content)
//   <course>.<lesson>.thu  try the lesson as a kid would (nothing saved)
// Every change is saved by itself a moment later (PUT /api/courses/mine/<id>); the server cleans what it keeps.
import { R } from './adult/paths.js';
import { acct, isClass, courses as api, adminLib, rooms, shared } from './account.js';
import { proposeModal, mineHtml } from './shared-tpl.js';
import { t, tr, addText } from './i18n.js';
import { gradeName, PRE, UNI } from './school/index.js';
import { CATALOG, catalogOf, gameValues } from './school/course-kit.js';
import { playCourseLesson, renderAsKidHome, renderAsKidCourse } from './school/course.js';
import { topicsHtml, courseSize } from './course-view.js';
import { excelHtml, importExcel, downloadCourse, downloadTopic, downloadSample, takeLessons } from './course-excel.js';
import { pptxPage } from './course-ppt.js';
import { ask } from './dialog.js';

addText({
  ceTitle: ['Nội dung môn học', 'Course content'],
  ceSub: ['Kho môn học của cô: soạn một lần, lớp nào cũng dùng được', 'Your subjects: write once, use in any of your classes'],
  ceRowSub: ['Soạn môn học, chọn lớp dùng ở trang lớp', 'Write subjects; pick them for a class on its page'],
  ceList: ['Các môn của tôi', 'My subjects'],
  ceCopy: ['Nhân bản', 'Copy'],
  ceDel: ['Xoá môn', 'Delete the subject'],
  ceDelNote: ['Môn biến khỏi kho của cô và khỏi mọi lớp đang dùng; học sinh không học môn này nữa. Không lấy lại được. Muốn tạm cất thì dùng "Ẩn môn".', 'The subject leaves your store and every class using it; students no longer see it. This cannot be undone. To put it away for now, hide it instead.'],
  ceDelAsk: ['Xoá hẳn môn "{name}"? Không lấy lại được.', 'Delete "{name}" for good? This cannot be undone.'],
  ceDelUsed: ['Môn này đang được dùng ở lớp: {list}. Xoá thì các lớp này mất môn. Vẫn xoá?', 'Classes using it: {list}. They will lose it. Delete anyway?'],
  ceDeleted: ['Đã xoá môn.', 'Subject deleted.'],
  ceCopyAsk: ['Tạo một bản riêng của môn này để sửa cho một lớp khác? Các lớp đang dùng môn này vẫn giữ bản cũ.', 'Make a separate copy of this subject to change for another class? Classes using it keep this one.'],
  ceUsedBy: ['Lớp dùng môn này: {list}', 'Used by: {list}'],
  ceUsedNone: ['Chưa lớp nào dùng. Chọn môn cho lớp ở trang của lớp.', 'No class uses it yet. Pick it on a class page.'],
  ceNone: ['Chưa có môn nào. Đặt tên môn rồi bấm Tạo.', 'No subjects yet. Type a name and press Create.'],
  ceNew: ['Môn mới', 'New subject'],
  ceNewPh: ['Ví dụ: Tiếng Anh giao tiếp', 'e.g. Spoken English'],
  ceCreate: ['Tạo', 'Create'],
  ceTpl: ['Bắt đầu từ khung mẫu', 'Start from a ready-made course'],
  ceTplSub: ['Tạo một bản của khung để cô sửa tùy ý (bản gốc không đổi).', 'Makes your own copy to change as you like (the original stays).'],
  ceTplBtn: ['Dùng khung này', 'Use this frame'],
  ceFrame: ['Khung giáo trình', 'Course frame'],
  ceFrameEmpty: ['Môn trống (tự soạn từ đầu)', 'Empty subject (write it yourself)'],
  ceFrameShared: ['Khung chung', 'Shared frames'],
  ceFrameMine: ['Sao từ môn của tôi', 'Copy one of my subjects'],
  ceName: ['Tên môn học', 'Subject name'],
  ceNameNeed: ['Nhập tên môn học trước.', 'Type the subject name first.'],
  ceNewSub: ['Chọn khung, đặt tên rồi bấm Tạo. Môn mới là bản của cô, sửa thoải mái; khung gốc không đổi.', 'Pick a frame, type a name, press Create. The new subject is yours to change; the frame stays.'],
  ceColName: ['Môn học', 'Subject'], ceColGrade: ['Khối', 'Grade'], ceColSize: ['Nội dung', 'Content'],
  ceColOrigin: ['Khung gốc', 'From frame'], ceColRooms: ['Lớp đang dùng', 'Used by'], ceColShared: ['Khung chung', 'Shared frame'],
  ceOwn: ['tự soạn', 'own'],
  ceGuess: ['đoán theo tên', 'by its name'],
  cePush: ['Đẩy lên khung gốc', 'Propose as a frame'],
  ceTableNote: ['📚 tạo từ khung giáo trình · 📄 sao từ môn của cô. Bấm 📤 để gửi môn làm khung giáo trình gốc; quản trị duyệt rồi cô khác mới dùng được.', '📚 made from a course frame · 📄 copied from your subject. Press 📤 to propose a subject as a shared frame; the admin approves it first.'],
  ceFramesTitle: ['Khung giáo trình', 'Course frames'],
  ceFramesSub: ['Khung có sẵn để tạo môn mới. Môn của cô có thể gửi đề xuất làm khung chung.', 'Ready-made frames for new subjects. Your subjects can be proposed as shared frames.'],
  ceFramesRow: ['Khung giáo trình', 'Course frames'],
  ceFramesRowSub: ['{n} khung có sẵn để tạo môn', '{n} frames to start a subject from'],
  ceMineFrames: ['Môn của tôi (đề xuất làm khung chung)', 'My subjects (propose as a shared frame)'],
  cePropose: ['Gửi đề xuất', 'Propose'],
  ceTplCount: ['{t} chủ đề · {l} bài', '{t} topics · {l} lessons'],
  ceHidden: ['đang ẩn', 'hidden'],
  ceEditAll: ['Sửa cả giáo trình', 'Edit the whole course'],
  ceEdit: ['Sửa', 'Edit'],
  ceTopic1: ['Chủ đề này', 'This topic'],
  ceCount: ['{t} chủ đề · {l} bài', '{t} topics · {l} lessons'],
  ceName: ['Tên môn', 'Subject name'],
  ceIcon: ['Biểu tượng', 'Icon'],
  ceColor: ['Màu', 'Colour'],
  ceGrade: ['Dành cho', 'For'],
  ceTopics: ['Chủ đề và bài học', 'Topics and lessons'],
  ceTopicPh: ['Tên chủ đề', 'Topic name'],
  ceAddTopic: ['Thêm chủ đề', 'Add a topic'],
  ceAddLesson: ['Thêm bài', 'Add a lesson'],
  ceNewLesson: ['Bài mới', 'New lesson'],
  ceNewTopic: ['Chủ đề mới', 'New topic'],
  ceActs: ['{n} hoạt động', '{n} activities'],
  ceNoActs: ['chưa có hoạt động', 'no activities yet'],
  ceTests: ['Đề kiểm tra của chủ đề', 'Tests of this topic'],
  cePinTest: ['Gắn một đề…', 'Pin a test…'],
  ceNoLib: ['Chưa có đề nào trong "Đề của lớp".', 'No tests in "Class tests" yet.'],
  ceDelTopic: ['Xóa chủ đề "{name}" và các bài trong đó?', 'Delete the topic "{name}" and its lessons?'],
  ceDelLesson: ['Xóa bài "{name}"?', 'Delete the lesson "{name}"?'],
  ceHide: ['Ẩn môn này', 'Hide this subject'],
  ceShow: ['Hiện lại môn này', 'Show this subject again'],
  ceHideNote: ['Môn ẩn thì học sinh không thấy nữa, sao đã có vẫn giữ.', 'A hidden subject is not shown to the kids; their stars stay.'],
  ceSaved: ['Đã lưu', 'Saved'],
  ceSaving: ['Đang lưu…', 'Saving…'],
  ceLessonTitle: ['Tên bài', 'Lesson title'],
  ceActsHead: ['Các hoạt động (chơi lần lượt)', 'Activities (played in turn)'],
  ceAddAct: ['Thêm hoạt động', 'Add an activity'],
  ceMaxActs: ['Mỗi bài tối đa 5 hoạt động.', 'At most 5 activities per lesson.'],
  ceAsKid: ['Xem như học sinh (tất cả môn)', 'View as a student (all subjects)'],
  ceAsKid1: ['Xem môn này như học sinh', 'View this subject as a student'],
  ceTry: ['Chơi thử bài này', 'Try this lesson'],
  ceTryEmpty: ['Thêm ít nhất một hoạt động hợp lệ trước đã.', 'Add at least one complete activity first.'],
  ceDelAct: ['Xóa hoạt động này?', 'Delete this activity?'],
  ceGame: ['Trò chơi', 'Game'],
  ceOk: ['✓ {n} câu hợp lệ', '✓ {n} questions ready'],
  ceOkItems: ['✓ {n} mục', '✓ {n} items'],
  ceNotOk: ['Chưa đủ nội dung', 'Not enough content yet'],
  ceRounds: ['Mỗi lần chơi', 'Each time'],
  ceQs: ['Câu hỏi', 'Questions'],
  ceQsHelp: ['Mỗi câu: dòng đầu là câu hỏi, dòng "=" là đáp án đúng, các dòng "-" là đáp án sai. Có thể thêm dòng "hình: 🐱". Các câu cách nhau một dòng trống.',
    'Each question: first line the question, a "=" line the right answer, "-" lines the wrong ones. Optional "hình: 🐱" line. A blank line between questions.'],
  ceQsPh: ['Thủ đô của Việt Nam là gì?\n= Hà Nội\n- Huế\n- Đà Nẵng\n\nWhat colour is the sky?\n= blue\n- green\n- red', 'What colour is the sky?\n= blue\n- green\n- red'],
  ceReadTitle: ['Tên bài đọc', 'Passage title'],
  ceReadText: ['Đoạn văn', 'Passage'],
  ceOrderMode: ['Học sinh xếp', 'The kid orders'],
  ceOrderWords: ['Các từ thành câu', 'Words into a sentence'],
  ceOrderSteps: ['Các bước theo thứ tự', 'Steps in order'],
  ceLang: ['Đọc to bằng', 'Read aloud in'],
  ceOrderHelpW: ['Mỗi dòng một câu đúng. Mỗi lần chơi lấy một câu, xáo các từ.', 'One right sentence per line. Each time one is picked and its words mixed.'],
  ceOrderHelpS: ['Mỗi dòng một bước, viết theo đúng thứ tự (2–8 bước).', 'One step per line, in the right order (2–8 steps).'],
  cePairsTitle: ['Lời dặn', 'Instruction'],
  cePairsPh: ['Nối từ với nghĩa', 'Match the word and its meaning'],
  cePairsHelp: ['Mỗi dòng một cặp: bên trái = bên phải. Ví dụ: apple = quả táo', 'One pair per line: left = right. e.g. apple = quả táo'],
  ceGroupName: ['Tên nhóm {n}', 'Group {n} name'],
  ceGroupWords: ['Các thẻ (mỗi dòng một thẻ)', 'Cards (one per line)'],
  ceSpeakMode: ['Cách luyện', 'How'],
  ceSpeakSay: ['Nghe rồi nói theo', 'Hear, then say it'],
  ceSpeakRead: ['Đọc to đoạn văn', 'Read aloud'],
  ceSpeakTitle: ['Tên (không bắt buộc)', 'Title (optional)'],
  ceSpeakHelp: ['Mỗi dòng một câu tiếng Anh (1–12 câu). Muốn thêm nghĩa và hình: Câu | nghĩa tiếng Việt | hình. Ví dụ: I like pizza. | Tôi thích pizza. | 🍕',
    'One English sentence per line (1–12). To add a meaning and a picture: Sentence | meaning | picture. E.g. I like pizza. | Tôi thích pizza. | 🍕'],
  ceGroupHelp: ['2 hoặc 3 nhóm; nhóm 3 để trống nếu không dùng.', '2 or 3 groups; leave group 3 empty if not used.'],
});

// the kinds of activity, in the order shown
const KINDS = [
  ['game', '🎮', ['Trò chơi có sẵn', 'Ready-made game'], ['Máy tự ra đề mới mỗi lần chơi', 'A new puzzle every time']],
  ['quiz', '✅', ['Trắc nghiệm', 'Multiple choice'], ['Cô gõ câu hỏi và đáp án', 'Your own questions']],
  ['read', '📖', ['Bài đọc', 'Reading'], ['Đoạn văn và câu hỏi', 'A passage and questions']],
  ['order', '🧩', ['Xếp thứ tự', 'Put in order'], ['Từ thành câu, hoặc các bước', 'Words into a sentence, or steps']],
  ['pairs', '🔗', ['Nối cặp', 'Match pairs'], ['Từ – nghĩa, câu hỏi – trả lời…', 'Word – meaning, question – answer…']],
  ['groups', '🧺', ['Chia nhóm', 'Sort into groups'], ['Kéo thẻ vào đúng giỏ', 'Drag cards into baskets']],
  ['speak', '🎤', ['Luyện nói', 'Speaking'], ['Nói theo câu mẫu, đọc to (tiếng Anh)', 'Say it after the model, read aloud (English)']],
];
const ICONS = ['📘', '📗', '📙', '📕', '🇬🇧', '🗣️', '🔢', '✏️', '🔬', '🌏', '🎵', '🎨', '💻', '⚽', '🧠', '⭐'];
const COLORS = ['#5b7cfa', '#ff8a3d', '#22b07d', '#e5484d', '#9b5de5', '#0ea5e9', '#d4a017', '#64748b'];
const SUBJ = { toan: ['Toán', 'Maths'], tv: ['Tiếng Việt', 'Vietnamese'], ta: ['Tiếng Anh', 'English'] };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const newId = (c, p) => { const used = new Set(c.topics.flatMap(tp => [tp.id, ...tp.lessons.map(l => l.id)])); let id; do id = p + Math.random().toString(36).slice(2, 7); while (used.has(id)); return id; };
const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };

// ── the teacher's own questions as text and back ──
export function parseQs(text) {
  return String(text || '').split(/\n\s*\n/).map(b => {
    const lines = b.split('\n').map(x => x.trim()).filter(Boolean);
    let q = '', pic = '', right = '';
    const wrong = [];
    for (const ln of lines) {
      if (/^=/.test(ln)) right = ln.slice(1).trim();
      else if (/^-/.test(ln)) wrong.push(ln.slice(1).trim());
      else if (/^(hình|hinh|pic|picture)\s*:/i.test(ln)) pic = ln.replace(/^[^:]*:/, '').trim();
      else q = q ? `${q} ${ln}` : ln;
    }
    return { q, pic, a: [right, ...wrong].filter(Boolean) };
  }).filter(x => x.q || x.a.length);
}
const qsText = qs => (qs || []).map(x => [x.q, x.pic ? `hình: ${x.pic}` : '', x.a[0] != null ? `= ${x.a[0]}` : '', ...x.a.slice(1).map(w => `- ${w}`)].filter(Boolean).join('\n')).join('\n\n');
const okQs = qs => qs.filter(x => x.q && x.a.length >= 2 && new Set(x.a).size === x.a.length).length;
const lines = text => String(text || '').split('\n').map(x => x.trim()).filter(Boolean);
const pairsOf = text => lines(text).map(x => { const k = x.indexOf('='); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null; }).filter(p => p && p[0] && p[1]);
// is an activity complete enough to play?
export function actReady(a) {
  switch (a?.t) {
    case 'game': return !!catalogOf(a.kind);
    case 'quiz': return okQs(a.qs || []) >= 1;
    case 'read': return !!a.text?.trim() && okQs(a.qs || []) >= 1;
    case 'order': return a.mode === 'steps' ? (a.list || []).length >= 2 : (a.list || []).some(s => s.trim().split(/\s+/).length >= 2);
    case 'pairs': return (a.pairs || []).length >= 2;
    case 'groups': return (a.groups || []).filter(g => g.name && g.words?.length).length >= 2;
    case 'speak': return (a.lines || []).some(x => /[A-Za-z]/.test(x.s || ''));
    default: return false;
  }
}
const blank = kind => ({ game: { t: 'game', kind: 'mtable', p: {} }, quiz: { t: 'quiz', n: 5, qs: [] }, read: { t: 'read', title: '', emoji: '📖', text: '', qs: [] },
  order: { t: 'order', mode: 'words', lang: 'vi', list: [] }, pairs: { t: 'pairs', title: '', pairs: [] }, groups: { t: 'groups', groups: [{ name: '', words: [] }, { name: '', words: [] }] },
  speak: { t: 'speak', mode: 'say', title: '', lines: [] } }[kind]);

// ───── state of this page ─────
let mine = null;        // { user, list } of the teacher's courses
let lib = null;         // the class's library tests, for pinning
let props = null;   // the teacher's proposals of shared templates
let tpls = null, tplsAt = 0;   // ready-made courses (GET /api/courses/templates); an empty answer is asked again
// a course was made somewhere else (the class page): read the store again next time
export const forgetCourses = () => { mine = null; };
let timer = null, saving = null;

async function load(H, force = false) {
  if (mine && mine.user === acct.user.username && !force) return true;
  try {
    const r = await api.mine();
    mine = { user: acct.user.username, list: r.courses };
    return true;
  } catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); return false; }
}
const findCourse = id => mine?.list.find(c => c.id === id);
const body = c => ({ name: c.name, icon: c.icon, color: c.color, grade: c.grade, topics: c.topics });
// Save a moment after the last change; the mark on the page says when it is done
function later(H, c, now = false) {
  const mark = $('.ce-save');
  if (mark) mark.textContent = t('ceSaving');
  clearTimeout(timer);
  const go = async () => {
    timer = null;
    saving = api.save(c.id, body(c)).then(r => { c.updated = r.course.updated; const m = $('.ce-save'); if (m) m.textContent = `✓ ${t('ceSaved')}`; })
      .catch(e => { const m = $('.ce-save'); if (m) m.textContent = ''; if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); })
      .finally(() => { saving = null; });
    return saving;
  };
  if (now) return go();
  timer = setTimeout(go, 700);
  return null;
}
// leaving a page: send what is waiting now
const flush = async (H, c) => { if (timer) await later(H, c, true); else if (saving) await saving; };

// helpers from parents.js: { head, row, group, icon }
export function renderCoursePages(H, P, where = '') {
  const [cid, lid, mode] = String(where).split('.');
  load(H).then(ok => {
    if (!ok) return;
    if (!cid) return listPage(H, P);
    if (cid === '~khung') return framesPage(H, P);
    // view as a student: every subject she keeps, in the kid's look (#/ba-me/chuong-trinh/~hs[.<course>])
    if (cid === '~hs') {
      const k = lid && findCourse(lid);
      if (lid && !k) { H.go(`${R.courses}/~hs`); return; }
      return k ? renderAsKidCourse(H.schoolH(), k) : renderAsKidHome(H.schoolH(), mine.list);
    }
    const c = findCourse(cid);
    if (!c) { H.go(R.courses); return; }
    if (!lid) return overviewPage(H, P, c);
    if (lid === '~sua') return coursePage(H, P, c);
    if (lid === '~ppt') return pptxPage(H, P, c, mode);
    if (lid[0] === '@') { const tp = c.topics.find(x => x.id === lid.slice(1)); if (!tp) { H.go(`${R.courses}/${cid}`); return; } return coursePage(H, P, c, tp.id); }
    const tp = c.topics.find(x => x.lessons.some(l => l.id === lid)), l = tp?.lessons.find(x => x.id === lid);
    if (!l) { H.go(`${R.courses}/${cid}`); return; }
    if (mode === 'hs') return playCourseLesson(H.schoolH(), { ...c, cls: acct.user.username }, lid, { back: `${R.courses}/~hs.${cid}`, preview: true });
    if (mode === 'xem') return playCourseLesson(H.schoolH(), { ...c, cls: acct.user.username }, lid, { back: `${R.courses}/${cid}`, preview: true });
    if (mode === 'thu') return playCourseLesson(H.schoolH(), { ...c, cls: acct.user.username }, lid, { back: `${R.courses}/${cid}.${lid}`, preview: true });
    lessonPage(H, P, c, tp, l);
  });
  if (!mine) H.app.innerHTML = `<div class="ppage">${P.head({ back: R.home, title: t('ceTitle') })}<p class="pempty">…</p></div>`;
}

// ───── the list of the class's courses ─────
function listPage(H, P) {
  const n = c => ({ t: c.topics.length, l: c.topics.reduce((a, tp) => a + tp.lessons.length, 0) });
  H.app.innerHTML = `<div class="ppage ce-page">
  ${P.head({ back: R.home, title: t('ceTitle'), sub: t('ceSub') })}
  ${mine.list.length ? `<a class="pbtn primary ce-askid" href="${R.courses}/~hs">👁 ${t('ceAsKid')}</a>` : ''}
  <section class="pgroup"><h2 class="split">${t('ceList')}<span>${mine.list.length}</span></h2>
    ${mine.list.length ? `<div class="plist ce-tablewrap"><table class="co-table ce-table"><thead><tr><th>${t('ceColName')}</th><th>${t('ceColGrade')}</th><th>${t('ceColSize')}</th>
      <th>${t('ceColOrigin')}</th>${isClass() ? `<th>${t('ceColRooms')}</th><th>${t('ceColShared')}</th>` : ''}</tr></thead><tbody>
      ${mine.list.map(c => { const o = originOf(c), pr = propOf(c), rs = roomsOf(c); return `<tr data-href="${R.courses}/${c.id}" class="${c.hidden ? 'off' : ''}">
        <td><a href="${R.courses}/${c.id}"><span class="ce-ico sm" style="--sc:${esc(c.color)}">${esc(c.icon)}</span> <b>${esc(c.name)}</b></a>${c.hidden ? ` <small class="muted">🙈 ${t('ceHidden')}</small>` : ''}</td>
        <td>${esc(tr(gradeName(c.grade)))}</td><td>${t('ceCount', n(c))}</td>
        <td>${o ? `${o.kind === 'copy' ? '📄' : '📚'} ${esc(o.name)}${o.guess ? ` <small class="muted">(${t('ceGuess')})</small>` : ''}` : `<span class="muted">${c.origin ? t('ceOwn') : '—'}</span>`}</td>
        ${isClass() ? `<td>${rs == null ? '…' : rs.length ? rs.map(esc).join(', ') : '<span class="muted">—</span>'}</td>
        <td>${pr ? `<small class="ce-st ${pr.status}">${t(`shSt_${pr.status}`)}</small>${pr.status !== 'ask' ? ` <button class="pbtn sm" data-push="${esc(c.id)}" data-name="${esc(c.name)}">📤</button>` : ''}`
          : `<button class="pbtn sm" data-push="${esc(c.id)}" data-name="${esc(c.name)}">📤 ${t('cePush')}</button>`}</td>` : ''}</tr>`; }).join('')}
      </tbody></table></div><p class="pnote-s">${t('ceTableNote')}</p>` : `<div class="plist"><p class="pempty">${t('ceNone')}</p></div>`}
  </section>
  <section class="pgroup"><h2>${t('ceNew')}</h2><form class="plist pad ce-new">
    <label for="ce-frame"><b>${t('ceFrame')}</b></label>
    <select id="ce-frame"><option value="">${t('ceFrameEmpty')}</option>
      ${tpls?.length ? `<optgroup label="${t('ceFrameShared')}">${tpls.map(x => `<option value="t:${esc(x.id)}" ${pickFrame === `t:${x.id}` ? 'selected' : ''}>${esc(x.icon)} ${esc(x.name)} · ${t('ceTplCount', { t: x.topics, l: x.lessons })}</option>`).join('')}</optgroup>` : ''}
      ${mine.list.length ? `<optgroup label="${t('ceFrameMine')}">${mine.list.map(c => `<option value="c:${esc(c.id)}" ${pickFrame === `c:${c.id}` ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')}</optgroup>` : ''}</select>
    <label for="ce-name"><b>${t('ceName')}</b></label>
    <div class="pw-line"><input id="ce-name" maxlength="60" placeholder="${t('ceNewPh')}" autocomplete="off"></div>
    <div class="pw-line"><small class="muted grow">${t('ceNewSub')}</small><button class="pbtn primary">${t('ceCreate')}</button></div>${excelHtml('new')}</form></section>
  ${isClass() ? '' : P.group('', P.row({ href: R.courseFrames, ico: 'book', tint: 'blue', title: t('ceFramesRow'), sub: t('ceFramesRowSub', { n: tpls?.length || 0 }) }))}
  </div>`;
  if (pickFrame) { pickFrame = ''; setTimeout(() => $('#ce-name')?.focus(), 50); }
  // the table: a row opens its subject; 📤 proposes it as a shared course frame (the admin approves)
  $$('.ce-table tr[data-href]').forEach(tr2 => tr2.onclick = e => { if (!e.target.closest('a, button')) H.go(tr2.dataset.href); });
  $$('[data-push]').forEach(b => b.onclick = () => proposeModal(H, 'course', b.dataset.push, b.dataset.name, () => { props = null; listPage(H, P); }));
  if (isClass() && !roomUse) rooms.list().then(r => { roomUse = r.rooms; if (location.hash === R.courses) listPage(H, P); }).catch(() => { roomUse = []; });
  if (isClass() && !props) shared.mine().then(r => { props = r.list; if (r.list.length && location.hash === R.courses) listPage(H, P); }).catch(() => { props = []; });
  if (!tpls || (!tpls.length && Date.now() - tplsAt > 5000)) {
    tplsAt = Date.now();
    api.templates().then(r => { const had = tpls; tpls = r.templates; if ((had == null || tpls.length !== had.length) && location.hash === R.courses) listPage(H, P); })
      .catch(() => { tpls = tpls || []; });
  }
  // Excel: the empty form, or a whole new subject from a file
  $('[data-xl="sample"]').onclick = () => downloadSample();
  $('[data-xl="new"]').onclick = () => importExcel(H, { save: async c => {
    const r = await api.add({ ...c, origin: { kind: 'own', id: '', name: '' }, color: COLORS[mine.list.length % COLORS.length] });
    mine.list.push(r.course);
    H.go(`${R.courses}/${r.course.id}`);
  } });
  $('.ce-new').onsubmit = async e => {
    e.preventDefault();
    const name = $('#ce-name').value.trim();
    if (!name) { H.toast(t('ceNameNeed')); $('#ce-name').focus(); return; }
    const frame = $('#ce-frame').value, grade = acct.kids[0]?.grade ?? 2;
    const btn = $('.ce-new button'); btn.disabled = true;
    try {
      const r = frame.startsWith('t:') ? await api.fromTemplate(frame.slice(2), name) : frame.startsWith('c:') ? await api.copy(frame.slice(2), name)
        : await api.add({ origin: { kind: 'own', id: '', name: '' }, name, icon: '📘', color: COLORS[mine.list.length % COLORS.length], grade, topics: [{ id: 't1', name: t('ceNewTopic'), icon: '📗', lessons: [], tests: [] }] });
      mine.list.push(r.course);
      H.go(`${R.courses}/${r.course.id}`);
    } catch (err) { btn.disabled = false; if (err.code === 'parent') H.route(); else H.toast(H.errText(err)); }
  };
}

// the course frames: ready-made ones (built-in and approved shared), the teacher's proposals, and her subjects to propose.
// 'Use this frame' opens the subjects page with that frame picked: the teacher types the name and presses Create.
let pickFrame = '';
let roomUse = null;   // the teacher's classes with their subjects (which classes use a subject)
// where a subject came from; an older one without the record: a frame of the same name (a guess)
function originOf(c) {
  if (c.origin) return c.origin.kind === 'own' ? null : c.origin;
  const n = { t: c.topics.length, l: c.topics.reduce((a, tp) => a + tp.lessons.length, 0) };
  const x = (tpls || []).find(tp => tp.name === c.name) || (tpls || []).find(tp => tp.topics === n.t && tp.lessons === n.l);
  return x ? { kind: 'tpl', id: x.id, name: x.name, guess: true } : null;
}
const propOf = c => (props || []).find(x => x.kind === 'course' && x.source === c.id);
const roomsOf = c => (roomUse ? roomUse.filter(r => (r.courses || []).some(x => (x.id || x) === c.id)).map(r => r.name) : null);
function framesPage(H, P) {
  const n = c => c.topics.reduce((a, tp) => a + tp.lessons.length, 0);
  H.app.innerHTML = `<div class="ppage ce-page">
  ${P.head({ back: R.courses, title: t('ceFramesTitle'), sub: t('ceFramesSub') })}
  <section class="pgroup"><h2 class="split">${t('ceFrameShared')}<span>${tpls ? tpls.length : '…'}</span></h2><div class="plist">
    ${(tpls || []).map(x => `<div class="pset"><span class="ce-ico" style="--sc:#0ea5e9">${esc(x.icon)}</span><span class="prow-t grow"><b>${esc(x.name)}</b>
      <small>${esc(x.note)}${x.note ? ' · ' : ''}${t('ceTplCount', { t: x.topics, l: x.lessons })}${x.author ? ` · ${t('shBy', { a: esc(x.author) })}` : ''}</small></span>
      <button class="pbtn primary" data-use="${esc(x.id)}">${t('ceTplBtn')}</button></div>`).join('') || `<p class="pempty">…</p>`}</div></section>
  ${isClass() ? `${mineHtml(props, 'course')}
  <section class="pgroup"><h2>${t('ceMineFrames')}</h2><div class="plist">
    ${mine.list.length ? mine.list.map(c => `<div class="pset"><span class="ce-ico" style="--sc:${esc(c.color)}">${esc(c.icon)}</span><span class="prow-t grow"><b>${esc(c.name)}</b>
      <small>${t('ceTplCount', { t: c.topics.length, l: n(c) })}</small></span>
      <button class="pbtn" data-prop="${esc(c.id)}" data-name="${esc(c.name)}">📤 ${t('cePropose')}</button></div>`).join('') : `<p class="pempty">${t('ceNone')}</p>`}</div></section>` : ''}
  </div>`;
  const here = location.hash;
  if (!tpls) api.templates().then(r => { tpls = r.templates; if (location.hash === here) framesPage(H, P); }).catch(() => { tpls = []; });
  if (isClass() && !props) shared.mine().then(r => { props = r.list; if (location.hash === here) framesPage(H, P); }).catch(() => { props = []; });
  $$('[data-use]').forEach(b => b.onclick = () => { pickFrame = `t:${b.dataset.use}`; H.go(R.courses); });
  $$('[data-prop]').forEach(b => b.onclick = () => proposeModal(H, 'course', b.dataset.prop, b.dataset.name, () => { props = null; framesPage(H, P); }));
}

// ───── one course at a glance ─────
// Excel and 'take lessons' (THIET-KE-NHAP-XUAT-EXCEL.md) on a course: d = the button's data, at = the topic's index or null
async function excelAct(H, c, d, at, redraw) {
  try { await flush(H, c); } catch (err) { return H.toast(H.errText(err)); }
  const save = async nc => {
    const r = await api.save(c.id, body({ ...c, name: nc.name, icon: nc.icon, grade: nc.grade, topics: nc.topics }));
    Object.assign(c, { name: r.course.name, icon: r.course.icon, grade: r.course.grade, topics: r.course.topics, updated: r.course.updated });
    redraw();
  };
  if (d.tpxl === 'down') downloadTopic(c, c.topics[at]);
  else if (d.tpxl === 'up') importExcel(H, { old: c, save, mode: 'topic', at });
  else if (d.xl === 'down') downloadCourse(H, c);
  else if (d.xl === 'add') importExcel(H, { old: c, save, mode: 'add' });
  else if (d.xl === 'sample') downloadSample();
  else if (d.xl === 'take') takeLessons(H, c, tps => save({ ...c, topics: [...c.topics, ...tps] }));
  else if (d.xl === 'import') importExcel(H, { old: c, save });
}
function overviewPage(H, P, c) {
  const here = location.hash;
  const testName = id => { const x = (lib?.tests || []).find(e => e.id === id); return x ? `${tr(SUBJ[x.subject] || ['', ''])} · ${x.title}` : id; };
  const draw = () => {
    if (location.hash !== here) return;
    H.app.innerHTML = `<div class="ppage tv-page ce-view">
    ${P.head({ back: R.courses, title: `${esc(c.icon)} ${esc(c.name)}`, sub: `${esc(tr(gradeName(c.grade)))} · ${t('tvSize', courseSize(c.topics))}${c.hidden ? ` · 🙈 ${t('ceHidden')}` : ''}` })}
    <div class="ce-vbar"><a class="pbtn primary" href="${R.courses}/~hs.${c.id}">👁 ${t('ceAsKid1')}</a><a class="pbtn" href="${R.courses}/${c.id}.~sua">✏️ ${t('ceEditAll')}</a></div>
    ${excelHtml('bar')}
    ${c.topics.some(tp => tp.lessons.length) ? `<div class="xl-bar"><b>PowerPoint</b><a class="pbtn sm" href="${R.courses}/${c.id}.~ppt">⬇ ${t('ppTitle')}</a></div>` : ''}
    ${c.topics.length ? topicsHtml(c.topics, {
      play: l => `${R.courses}/${c.id}.${l.id}.xem`,
      tools: tp => `<a class="pbtn sm" href="${R.courses}/${c.id}.@${tp.id}">✏️ ${t('ceEdit')}</a><button class="pbtn sm" data-tpxl="down" title="${t('xlTpDown')}">⬇ Excel</button><button class="pbtn sm" data-tpxl="up" title="${t('xlTpUp')}">⬆ Excel</button>${tp.lessons.length ? `<a class="pbtn sm" href="${R.courses}/${c.id}.~ppt.${tp.id}" title="${t('ppTip')}">⬇ PowerPoint</a>` : ''}`,
      lessonTools: l => `<a class="pbtn" href="${R.courses}/${c.id}.${l.id}">✏️ ${t('ceEdit')}</a>`,
      after: tp => ((tp.tests || []).length ? `<div class="tv-lesson ce-vtests"><small><b>${t('ceTests')}</b></small> ${tp.tests.map(id => `<span class="chip on">📝 ${esc(testName(id))}</span>`).join(' ')}</div>` : ''),
    }) : `<div class="plist"><p class="pempty">${t('tvNoTopics')}</p></div>`}
    </div>`;
  };
  draw();
  if (!lib) adminLib.list(true).then(r => { lib = r; if (c.topics.some(tp => (tp.tests || []).length)) draw(); }).catch(() => { lib = { tests: [] }; });
  H.app.onclick = e => {
    const b = e.target.closest('button[data-xl], button[data-tpxl]'); if (!b) return;
    excelAct(H, c, b.dataset, b.dataset.tpxl ? +b.closest('[data-tp]').dataset.tp : null, draw);
  };
  H.app.oninput = null; H.app.onchange = null;
}

// ───── edit one course (only: a topic's id = edit just that topic) ─────
function coursePage(H, P, c, only = null) {
  const here = location.hash, one = only && c.topics.find(x => x.id === only);
  const grades = [PRE, ...Array.from({ length: 12 }, (_, i) => i + 1), UNI];
  const libOpts = () => (lib?.tests || []).filter(x => !x.hidden);
  const testName = id => { const x = (lib?.tests || []).find(e => e.id === id); return x ? `${tr(SUBJ[x.subject] || ['', ''])} · ${x.title}` : id; };
  const draw = () => {
    H.app.innerHTML = `<div class="ppage ce-page">
    ${P.head({ back: `${R.courses}/${c.id}`, title: one ? `${esc(one.icon)} ${esc(one.name)}` : `✏️ ${esc(c.icon)} ${esc(c.name)}`,
      sub: `${one ? `${esc(c.icon)} ${esc(c.name)} · ` : ''}<span class="ce-save"></span>` })}
    ${one ? '' : `<section class="pgroup"><div class="plist pad ce-form">
      <label><b>${t('ceName')}</b><input data-f="name" maxlength="60" value="${esc(c.name)}"></label>
      <div><b>${t('ceIcon')}</b><div class="ce-chips">${ICONS.map(i => `<button class="chip ${i === c.icon ? 'on' : ''}" data-icon="${i}">${i}</button>`).join('')}</div></div>
      <div><b>${t('ceColor')}</b><div class="ce-chips">${COLORS.map(x => `<button class="ce-sw ${x === c.color ? 'on' : ''}" data-color="${x}" style="background:${x}" aria-label="${x}"></button>`).join('')}</div></div>
      <label><b>${t('ceGrade')}</b><select data-f="grade">${grades.map(g => `<option value="${g}" ${g === c.grade ? 'selected' : ''}>${esc(tr(gradeName(g)))}</option>`).join('')}</select></label>
    </div></section>`}
    <section class="pgroup"><h2>${one ? t('ceTopic1') : t('ceTopics')}</h2>
      ${c.topics.map((tp, i) => (one && tp !== one ? '' : `<div class="plist pad ce-topic" data-tp="${i}">
        <div class="ce-tphead"><input class="ce-tpicon" data-tpf="icon" maxlength="8" value="${esc(tp.icon)}" aria-label="${t('ceIcon')}">
          <input data-tpf="name" maxlength="80" value="${esc(tp.name)}" placeholder="${t('ceTopicPh')}">
          ${one ? '' : `<span class="ce-tools"><button class="pbtn sq" data-tpm="-1" aria-label="↑">↑</button><button class="pbtn sq" data-tpm="1" aria-label="↓">↓</button><button class="pbtn sq danger" data-tpdel aria-label="✕">✕</button></span>`}</div>
        <ol class="ce-lessons">${tp.lessons.map((l, k) => `<li data-ls="${k}"><a href="${R.courses}/${c.id}.${l.id}"><b>${esc(l.title || t('ceNewLesson'))}</b>
          <small>${l.acts.length ? t('ceActs', { n: l.acts.length }) : t('ceNoActs')}</small></a>
          <span class="ce-tools">${l.acts.some(actReady) ? `<button class="pbtn sq ce-play" data-lsplay title="${t('ceTry')}" aria-label="${t('ceTry')}">▶</button>` : ''}<button class="pbtn sq" data-lsm="-1" aria-label="↑">↑</button><button class="pbtn sq" data-lsm="1" aria-label="↓">↓</button><button class="pbtn sq danger" data-lsdel aria-label="✕">✕</button></span></li>`).join('')}</ol>
        <button class="pbtn" data-addls>＋ ${t('ceAddLesson')}</button>
        <div class="ce-tests"><small><b>${t('ceTests')}</b></small>
          ${(tp.tests || []).map(id => `<span class="chip on">📝 ${esc(testName(id))} <button class="ce-x" data-untest="${esc(id)}" aria-label="✕">✕</button></span>`).join('')}
          ${lib ? (libOpts().length ? `<select data-pin><option value="">${t('cePinTest')}</option>${libOpts().filter(x => !(tp.tests || []).includes(x.id)).map(x => `<option value="${esc(x.id)}">${esc(testName(x.id))}</option>`).join('')}</select>` : `<small class="muted">${t('ceNoLib')}</small>`) : ''}
        </div>
      </div>`)).join('')}
      ${one ? '' : `<button class="pbtn primary ce-addtp" data-addtp>＋ ${t('ceAddTopic')}</button>`}
    </section>
    ${one ? '' : `${usedBy ? `<section class="pgroup"><div class="plist pad"><small>${usedBy.length ? t('ceUsedBy', { list: usedBy.map(r => esc(r.name)).join(', ') }) : t('ceUsedNone')}</small>
      <button class="pbtn" data-copy>⧉ ${t('ceCopy')}</button></div></section>` : ''}
    ${isClass() ? `<section class="pgroup"><div class="plist pad"><small>${t('shProposeNote')}</small>
      <button class="pbtn" data-propose>📤 ${t('shPropose')}</button></div></section>` : ''}
    <section class="pgroup"><div class="plist pad"><small>${t('ceHideNote')}</small>
      <button class="pbtn ${c.hidden ? 'primary' : 'danger'}" data-hide>${c.hidden ? t('ceShow') : t('ceHide')}</button></div></section>
    <section class="pgroup danger"><h2>${t('ceDel')}</h2><div class="plist pad"><small>${t('ceDelNote')}</small>
      <button class="pbtn danger" data-del>${t('ceDel')}</button></div></section>`}
    </div>`;
  };
  // the teacher's classes that use this course (a class account; the admin has none)
  let usedBy = null;
  if (isClass() && !one) rooms.list().then(r => { usedBy = r.rooms.filter(x => x.courses.includes(c.id)); if (location.hash === here) draw(); }).catch(() => {});
  draw();
  if (!lib) adminLib.list(true).then(r => { lib = r; if (location.hash === here) draw(); }).catch(() => { lib = { tests: [] }; });
  const root = H.app, tpOf = el => c.topics[+el.closest('[data-tp]').dataset.tp];
  root.oninput = e => {
    const f = e.target.dataset.f, tf = e.target.dataset.tpf;
    if (f === 'name') { c.name = e.target.value; later(H, c); }
    if (tf) { tpOf(e.target)[tf] = e.target.value; later(H, c); }
  };
  root.onchange = e => {
    if (e.target.dataset.f === 'grade') { c.grade = +e.target.value; later(H, c); }
    if (e.target.matches('[data-pin]') && e.target.value) { const tp = tpOf(e.target); tp.tests = [...(tp.tests || []), e.target.value]; later(H, c); draw(); }
  };
  root.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.icon) { c.icon = d.icon; }
    else if (d.color) { c.color = d.color; }
    else if (d.addtp != null) c.topics.push({ id: newId(c, 't'), name: t('ceNewTopic'), icon: '📗', lessons: [], tests: [] });
    else if (d.tpm) move(c.topics, +b.closest('[data-tp]').dataset.tp, +d.tpm);
    else if (d.tpdel != null) { const tp = tpOf(b); if (!(await ask(t('ceDelTopic', { name: tp.name })))) return; c.topics.splice(c.topics.indexOf(tp), 1); }
    else if (d.addls != null) { const tp = tpOf(b), l = { id: newId(c, 'b'), title: t('ceNewLesson'), acts: [] }; tp.lessons.push(l); await later(H, c, true); H.go(`${R.courses}/${c.id}.${l.id}`); return; }
    else if (d.lsplay != null) { const l = tpOf(b).lessons[+b.closest('[data-ls]').dataset.ls]; await later(H, c, true); H.go(`${R.courses}/${c.id}.${l.id}.thu`); return; }
    else if (d.lsm) move(tpOf(b).lessons, +b.closest('[data-ls]').dataset.ls, +d.lsm);
    else if (d.lsdel != null) { const tp = tpOf(b), l = tp.lessons[+b.closest('[data-ls]').dataset.ls]; if (!(await ask(t('ceDelLesson', { name: l.title })))) return; tp.lessons.splice(tp.lessons.indexOf(l), 1); }
    else if (d.untest) { const tp = tpOf(b); tp.tests = tp.tests.filter(x => x !== d.untest); }
    else if (d.del != null) {
      if (!(await ask(t('ceDelAsk', { name: c.name })))) return;
      if (usedBy?.length && !(await ask(t('ceDelUsed', { list: usedBy.map(r => r.name).join(', ') })))) return;
      try {
        clearTimeout(timer); await api.remove(c.id);
        mine.list = mine.list.filter(x => x.id !== c.id);
        H.toast(t('ceDeleted')); H.go(R.courses);
      } catch (err) { H.toast(H.errText(err)); }
      return;
    } else if (d.propose != null) {
      try { await flush(H, c); } catch (err) { return H.toast(H.errText(err)); }
      proposeModal(H, 'course', c.id, c.name, () => { props = null; });
      return;
    } else if (d.copy != null) {
      if (!(await ask(t('ceCopyAsk')))) return;
      try { await flush(H, c); const r = await api.copy(c.id); mine.list.push(r.course); H.go(`${R.courses}/${r.course.id}`); } catch (err) { H.toast(H.errText(err)); }
      return;
    } else if (d.hide != null) {
      try { await flush(H, c); const r = await api.hide(c.id, !c.hidden); c.hidden = r.course.hidden; draw(); } catch (err) { H.toast(H.errText(err)); }
      return;
    } else return;
    e.preventDefault(); later(H, c); draw();
  };
}

// ───── one lesson ─────
function lessonPage(H, P, c, tp, l) {
  const catOpts = cur => ['toan', 'tv', 'ta'].map(s => `<optgroup label="${esc(tr(SUBJ[s]))}">${CATALOG.filter(x => x.s === s).map(x => `<option value="${x.kind}" ${x.kind === cur ? 'selected' : ''}>${x.icon} ${esc(tr(x.name))}</option>`).join('')}</optgroup>`).join('');
  const status = a => {
    const ok = actReady(a);
    const n = a.t === 'quiz' || a.t === 'read' ? okQs(a.qs || []) : a.t === 'order' ? (a.list || []).length : a.t === 'pairs' ? (a.pairs || []).length : a.t === 'groups' ? (a.groups || []).reduce((s, g) => s + (g.words || []).length, 0) : a.t === 'speak' ? (a.lines || []).length : 0;
    if (a.t === 'game') return '';
    return `<small class="ce-ok ${ok ? 'yes' : 'no'}">${ok ? (a.t === 'quiz' || a.t === 'read' ? t('ceOk', { n }) : t('ceOkItems', { n })) : t('ceNotOk')}</small>`;
  };
  const gameForm = a => {
    const cat = catalogOf(a.kind), v = gameValues(cat, a.p);
    return `<label><b>${t('ceGame')}</b><select data-a="kind">${catOpts(a.kind)}</select></label>
      ${cat.fields.map(f => `<div><b>${esc(tr(f.label))}</b><div class="ce-chips" data-field="${f.key}" data-type="${f.type}">${f.opts.length > 12 && f.type === 'one'
        ? `<select data-one="${f.key}">${f.opts.map(([x, lab]) => `<option value="${esc(x)}" ${x === v[f.key] ? 'selected' : ''}>${esc(tr(lab))}</option>`).join('')}</select>`
        : f.opts.map(([x, lab]) => { const on = f.type === 'multi' ? v[f.key].includes(x) : x === v[f.key];
          return `<button class="chip ${on ? 'on' : ''}" data-opt="${esc(JSON.stringify(x))}">${esc(tr(lab))}</button>`; }).join('')}</div></div>`).join('')}`;
  };
  const form = a => {
    switch (a.t) {
      case 'game': return gameForm(a);
      case 'quiz': return `<label><b>${t('ceRounds')}</b><select data-a="n">${[3, 5, 8, 10, 15, 20].map(n => `<option ${n === a.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label><b>${t('ceQs')}</b> ${status(a)}<small class="muted">${t('ceQsHelp')}</small><textarea data-a="qs" rows="9" placeholder="${esc(tr(t('ceQsPh') ? [t('ceQsPh'), t('ceQsPh')] : ['', '']))}">${esc(qsText(a.qs))}</textarea></label>`;
      case 'read': return `<div class="ce-two"><label><b>${t('ceReadTitle')}</b><input data-a="title" maxlength="120" value="${esc(a.title)}"></label>
          <label class="ce-emoji"><b>${t('ceIcon')}</b><input data-a="emoji" maxlength="8" value="${esc(a.emoji)}"></label></div>
        <div><b>${t('ceLang')}</b><div class="ce-chips"><button class="chip ${a.lang !== 'en' ? 'on' : ''}" data-lang2="vi">Tiếng Việt</button><button class="chip ${a.lang === 'en' ? 'on' : ''}" data-lang2="en">English</button></div></div>
        <label><b>${t('ceReadText')}</b><textarea data-a="text" rows="6">${esc(a.text)}</textarea></label>
        <label><b>${t('ceQs')}</b> ${status(a)}<small class="muted">${t('ceQsHelp')}</small><textarea data-a="qs" rows="7">${esc(qsText(a.qs))}</textarea></label>`;
      case 'order': return `<div><b>${t('ceOrderMode')}</b><div class="ce-chips"><button class="chip ${a.mode !== 'steps' ? 'on' : ''}" data-mode="words">${t('ceOrderWords')}</button><button class="chip ${a.mode === 'steps' ? 'on' : ''}" data-mode="steps">${t('ceOrderSteps')}</button></div></div>
        ${a.mode !== 'steps' ? `<div><b>${t('ceLang')}</b><div class="ce-chips"><button class="chip ${a.lang !== 'en' ? 'on' : ''}" data-lang2="vi">Tiếng Việt</button><button class="chip ${a.lang === 'en' ? 'on' : ''}" data-lang2="en">English</button></div></div>` : ''}
        <label>${status(a)}<small class="muted">${t(a.mode === 'steps' ? 'ceOrderHelpS' : 'ceOrderHelpW')}</small><textarea data-a="list" rows="6">${esc((a.list || []).join('\n'))}</textarea></label>`;
      case 'pairs': return `<label><b>${t('cePairsTitle')}</b><input data-a="title" maxlength="80" value="${esc(a.title)}" placeholder="${t('cePairsPh')}"></label>
        <label>${status(a)}<small class="muted">${t('cePairsHelp')}</small><textarea data-a="pairs" rows="7">${esc((a.pairs || []).map(p => `${p[0]} = ${p[1]}`).join('\n'))}</textarea></label>`;
      case 'speak': return `<div><b>${t('ceSpeakMode')}</b><div class="ce-chips"><button class="chip ${a.mode !== 'read' ? 'on' : ''}" data-mode="say">🗣️ ${t('ceSpeakSay')}</button><button class="chip ${a.mode === 'read' ? 'on' : ''}" data-mode="read">📖 ${t('ceSpeakRead')}</button></div></div>
        <label><b>${t('ceSpeakTitle')}</b><input data-a="title" maxlength="120" value="${esc(a.title)}"></label>
        <label>${status(a)}<small class="muted">${t('ceSpeakHelp')}</small><textarea data-a="lines" rows="7">${esc((a.lines || []).map(x => [x.s, x.vi, x.pic].join(' | ').replace(/( \| )+$/, '')).join('\n'))}</textarea></label>`;
      default: return `<small class="muted">${t('ceGroupHelp')}</small> ${status(a)}<div class="ce-groups">${[0, 1, 2].map(k => { const g = a.groups[k] || { name: '', words: [] };
        return `<div><label><b>${t('ceGroupName', { n: k + 1 })}</b><input data-g="${k}" data-gf="name" maxlength="60" value="${esc(g.name)}"></label>
          <label><small>${t('ceGroupWords')}</small><textarea data-g="${k}" data-gf="words" rows="5">${esc(g.words.join('\n'))}</textarea></label></div>`; }).join('')}</div>`;
    }
  };
  const kindOf = a => KINDS.find(k => k[0] === a.t);
  const draw = () => {
    H.app.innerHTML = `<div class="ppage ce-page">
    ${P.head({ back: `${R.courses}/${c.id}`, title: esc(l.title || t('ceNewLesson')), sub: `${esc(c.icon)} ${esc(c.name)} · ${esc(tp.name)} · <span class="ce-save"></span>` })}
    <div class="ce-trybar top"><button class="pbtn primary" data-try>▶ ${t('ceTry')}</button></div>
    <section class="pgroup"><div class="plist pad ce-form"><label><b>${t('ceLessonTitle')}</b><input data-l="title" maxlength="120" value="${esc(l.title)}"></label></div></section>
    <section class="pgroup"><h2>${t('ceActsHead')}</h2>
      ${l.acts.map((a, i) => `<div class="plist pad ce-act" data-act-i="${i}">
        <div class="ce-acthead"><b>${i + 1}. ${kindOf(a)[1]} ${esc(tr(kindOf(a)[2]))}</b>
          <span class="ce-tools"><button class="pbtn sq" data-am="-1" aria-label="↑">↑</button><button class="pbtn sq" data-am="1" aria-label="↓">↓</button><button class="pbtn sq danger" data-adel aria-label="✕">✕</button></span></div>
        <div class="ce-form">${form(a)}</div></div>`).join('')}
      ${l.acts.length < 5 ? `<div class="plist pad"><b>＋ ${t('ceAddAct')}</b><div class="ce-kinds">${KINDS.map(([k, ic, name, sub]) => `<button class="ce-kind" data-add="${k}"><span>${ic}</span><b>${esc(tr(name))}</b><small>${esc(tr(sub))}</small></button>`).join('')}</div></div>`
        : `<p class="pnote-s">${t('ceMaxActs')}</p>`}
    </section>
    <div class="ce-trybar"><button class="pbtn primary" data-try>▶ ${t('ceTry')}</button></div>
    </div>`;
  };
  draw();
  const root = H.app, actOf = el => l.acts[+el.closest('[data-act-i]').dataset.actI];
  const refreshStatus = (el, a) => { const s = el.closest('.ce-act')?.querySelector('.ce-ok'); if (s) s.outerHTML = status(a); };
  root.oninput = e => {
    const el = e.target, d = el.dataset;
    if (d.l === 'title') { l.title = el.value; later(H, c); return; }
    if (!el.closest('[data-act-i]')) return;
    const a = actOf(el);
    if (d.a === 'qs') a.qs = parseQs(el.value);
    else if (d.a === 'list') a.list = lines(el.value);
    else if (d.a === 'pairs') a.pairs = pairsOf(el.value);
    else if (d.a === 'lines') a.lines = lines(el.value).slice(0, 12).map(x => { const [s, vi = '', pic = ''] = x.split('|').map(y => y.trim()); return { s, vi, pic }; }).filter(x => x.s);
    else if (d.a === 'title' || d.a === 'emoji' || d.a === 'text') a[d.a] = el.value;
    else if (d.g != null) { while (a.groups.length <= +d.g) a.groups.push({ name: '', words: [] }); a.groups[+d.g][d.gf] = d.gf === 'words' ? lines(el.value) : el.value; }
    else return;
    refreshStatus(el, a); later(H, c);
  };
  root.onchange = e => {
    const el = e.target, d = el.dataset;
    if (!el.closest('[data-act-i]')) return;
    const a = actOf(el);
    if (d.a === 'kind') { a.kind = el.value; a.p = {}; later(H, c); draw(); }
    else if (d.a === 'n') { a.n = +el.value; later(H, c); }
    else if (d.one) { const cat = catalogOf(a.kind), f = cat.fields.find(x => x.key === d.one), x = f.opts.find(o => String(o[0]) === el.value)?.[0]; a.p = { ...gameValues(cat, a.p), [d.one]: x }; later(H, c); }
  };
  root.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.try != null) {
      if (!l.acts.some(actReady)) { H.toast(t('ceTryEmpty')); return; }
      await flush(H, c); H.go(`${R.courses}/${c.id}.${l.id}.thu`); return;
    }
    if (d.add) { if (l.acts.length < 5) l.acts.push(blank(d.add)); }
    else if (!b.closest('[data-act-i]')) return;
    else if (d.am) move(l.acts, +b.closest('[data-act-i]').dataset.actI, +d.am);
    else if (d.adel != null) { if (!(await ask(t('ceDelAct')))) return; l.acts.splice(+b.closest('[data-act-i]').dataset.actI, 1); }
    else if (d.opt != null) {
      const a = actOf(b), cat = catalogOf(a.kind), box = b.closest('[data-field]'), f = cat.fields.find(x => x.key === box.dataset.field), x = JSON.parse(d.opt), v = gameValues(cat, a.p);
      if (f.type === 'multi') { const cur = v[f.key].includes(x) ? v[f.key].filter(y => y !== x) : [...v[f.key], x]; if (cur.length < (f.min || 1)) return; v[f.key] = cur; } else v[f.key] = x;
      a.p = v;
    } else if (d.mode) { const a = actOf(b); a.mode = d.mode; }
    else if (d.lang2) { const a = actOf(b); a.lang = d.lang2; }
    else return;
    e.preventDefault(); later(H, c); draw();
  };
}
