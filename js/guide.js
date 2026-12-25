// How to use the site (THIET-KE-HUONG-DAN.md): #/ba-me/huong-dan the list of what the site has, and
// #/ba-me/huong-dan/<lesson> one task in numbered steps, each with a picture of the real page.
// The list opens by itself once per account (acct.user.guideNew, kept on the server); after that: Account & app → User guide.
// The pictures img/huong-dan/<vi|en>/<lesson>-<step>.webp are made by tools/chup-huong-dan.mjs: run it again when a page
// shown in them changes. They are not in the offline list (sw.js); without a network the text stays.
import { acct, seenGuide, grownTitle } from './account.js';
import { t, tr, addText } from './i18n.js';
import { state } from './store.js';

addText({
  gdTitle: ['Hướng dẫn sử dụng', 'User guide'],
  gdRowSub: ['Có những mục gì, làm từng việc như thế nào', 'What is here and how to do each task'],
  gdIntro: ['Xem nhanh trang có những gì. Bấm vào một mục để đọc thêm và xem cách làm.', 'A quick look at what is here. Tap an item to read more and see how it is done.'],
  gdAgain: ['Mở lại lúc nào cũng được: Góc Ba Mẹ → Tài khoản & ứng dụng → Hướng dẫn sử dụng.', "Open it again any time: Parents' Corner → Account & app → User guide."],
  gdStart: ['Bắt đầu trong 3 bước', 'Start in 3 steps'],
  gdOpen: ['Mở mục này', 'Open'],
  gdLater: ['Để sau', 'Later'],
  gdFirst: ['Thêm bé đầu tiên', 'Add the first child'],
  gdUse: ['Bắt đầu dùng', 'Start'],
  gdSteps: ['{n} bước. Khung cam trong hình là chỗ cần bấm hoặc điền.', '{n} steps. The orange frame shows where to tap or type.'],
  gdDo: ['Làm ngay', 'Do it now'],
  gdNext: ['Bài tiếp theo', 'Next'],
  gdAll: ['Xem tất cả mục', 'See everything'],
  gdPic: ['Hình bước {n}', 'Picture of step {n}'],
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// lessons: id, icon, title, go = where 'Do it now' leads (needs a child: kid), steps [title, text]
export const LESSONS = [
  { id: 'them-be', ico: 'plus', title: ['Thêm bé và đặt giờ chơi', 'Add a child and set the play time'], go: () => '#/be-moi', steps: [
    [['Bấm "＋ Thêm bé"', 'Tap "＋ Add child"'], ['Nút này ở đầu Góc Ba Mẹ. Nhà có nhiều bé thì thêm từng bé một.', "It is at the top of the Parents' Corner. Add your children one by one."]],
    [['Điền tên, tuổi và lớp', 'Fill in name, age and grade'], ['Bài học và bài thi mở theo lớp đã chọn. Sau này đổi lại được.', 'Lessons and tests follow the grade. You can change it later.']],
    [['Chọn nhân vật, cách khóa rồi bấm "Lưu"', 'Pick a character and a lock, then "Save"'], ['Khóa bằng hình hoặc mật khẩu để anh chị em không vào nhầm. Không cần thì để "Không mã".', 'A picture code or a password keeps brothers and sisters out. Leave it unlocked if you do not need one.']],
    [['Đặt giờ chơi mỗi ngày', 'Set the daily play time'], ['Trong Cài đặt của bé, mở tab "Học" rồi chọn số phút. Hết giờ, trang nhắc bé nghỉ. Máy lưu ngay khi bấm.', "In the child's settings open the learning tab and pick the minutes. When time is up the site asks the child to rest. It is saved at once."]],
  ] },
  { id: 'cho-be-choi', ico: 'kids', title: ['Cho bé chơi và đổi bé', 'Let a child play, switch children'], go: () => '#/ai-choi', kid: true, steps: [
    [['Bấm "🎮 Cho bé chơi"', 'Tap "🎮 Let a child play"'], ['Góc Ba Mẹ tự khóa lại, bé không vào được nếu không có mật khẩu.', "The Parents' Corner locks itself: a child cannot open it without the password."]],
    [['Chọn bé nào chơi', 'Pick who plays'], ['Bé chạm vào hình của mình. Tiến độ của mỗi bé được lưu riêng.', 'The child taps their own picture. Each child has their own progress.']],
    [['Bé chọn chỗ chơi', 'The child picks where to go'], ['Tab "Học" là bài theo lớp. Tab "Năng khiếu" có lập trình, vẽ và khối Rubik.', 'Learning follows the grade. Talents has coding, drawing and the turning cube.']],
    [['Đổi bé hoặc về Góc Ba Mẹ', "Switch children or go back to the Parents' Corner"], ['Bấm hình của bé ở góc trên. "Đổi người chơi" cho bé khác chơi, "Góc Ba Mẹ" thì hỏi mật khẩu.', "Tap the child's picture at the top: switch to another child, or open the Parents' Corner (it asks for the password)."]],
  ] },
  { id: 'cham-bai', ico: 'pen', title: ['Chấm bài thi cho bé', "Mark the child's test"], go: () => '#/ba-me/thi', kid: true, steps: [
    [['Mở bài đang chờ chấm', 'Open the test that waits'], ['Có câu cần chấm thì Góc Ba Mẹ hiện dòng báo màu vàng. Bấm "Chấm".', "When answers wait, the Parents' Corner shows a yellow line. Tap it."]],
    [['Chọn bài ở tab "Cần chấm"', 'Pick a test in the "To mark" tab'], ['Tab này chỉ có bài còn câu chưa chấm. Câu chọn đáp án thì máy đã tự chấm.', 'It lists only tests with unmarked answers. Multiple choice is marked by the site.']],
    [['So với đáp án rồi cho điểm', 'Compare with the key and give points'], ['Mỗi câu chọn một mức điểm. Câu nào chưa chắc thì để "Chấm sau".', 'Pick one mark for each answer. Not sure? Leave it for later.']],
    [['Bấm "Lưu điểm"', 'Tap "Save the marks"'], ['Điểm được tính lại ngay và bé xem được bài đã chấm trong Lâu đài thi.', 'The score is counted again at once and the child can see the marked test in the test castle.']],
  ] },
  { id: 'dat-qua', ico: 'gift', title: ['Đặt quà cho con', 'Promise a gift'], go: () => '#/ba-me/qua', kid: true, steps: [
    [['Mở "Quà của con"', 'Open "Your child\'s gifts"'], ['Mục này nằm trong Góc Ba Mẹ, phần của từng bé.', "It is in the Parents' Corner, in each child's part."]],
    [['Bấm "＋ Thêm quà"', 'Tap "＋ Add a gift"'], ['Mỗi bé có tối đa 3 quà đang chờ.', 'Up to 3 gifts can wait for each child.']],
    [['Điền tên quà, ảnh và điều kiện', 'Fill in the gift, a picture and the goal'], ['Ví dụ: gom 10 thẻ mới. Có thể chụp ảnh món quà cho bé thích. Xong bấm "Lưu quà".', 'For example: collect 10 new cards. A photo of the gift helps. Then save it.']],
    [['Bé đạt thì trao quà', 'Give it when the child gets there'], ['Quà chuyển sang "chờ trao". Trao ngoài đời xong, bấm "Đã trao quà".', 'The gift moves to "to give". After giving the real gift, tap "Given".']],
  ] },
  { id: 'nhap-de', ico: 'test', title: ['Nhập đề giấy và giao cho bé', 'Import a paper test and assign it'], go: () => '#/ba-me/de', steps: [
    [['Mở "Đề của nhà", bấm "Nhập đề mới"', 'Open "Our tests", tap "Import a test"'], ['Đề nhập ở đây chỉ các bé trong nhà thấy.', 'Only your own children see these tests.']],
    [['Chọn ảnh hoặc file rồi bấm "Đọc đề"', 'Pick a photo or file, tap "Read the test"'], ['Nhận ảnh chụp, PDF và Word. Chọn đúng lớp, môn, học kì. Không có file thì bấm "Soạn tay".', 'Photos, PDF and Word work. Set the grade, subject and term. No file? Type it in.']],
    [['Soát lại từng câu', 'Check every question'], ['Máy có thể đọc sai. Sửa chữ, chọn đáp án đúng, xóa tên bé và tên trường.', "The reader can be wrong. Fix the text, mark the right answers, remove names."]],
    [['Đặt tên đề, bấm "Phát hành"', 'Name it, tap "Publish"'], ['Đề vào danh sách "Đề của nhà".', 'The test joins your list.']],
    [['Bấm "Giao bài", chọn bé và hạn', 'Tap "Assign", pick the child and a due date'], ['Bé thấy đề được giao trong Lâu đài thi.', 'The child sees the test in the test castle.']],
  ] },
];

const kidId = () => acct.kidId ?? acct.kids[0]?.id;
// what the site has: [group, [icon, tint, title key or words, one line, more, page (kid: needs a child), lessons]]
const PARTS = () => [
  [['Bé học và chơi gì', 'What the child does'], [
    ['book', 'blue', ['Học mà chơi', 'Learn & play'], ['Bài học và bài thi theo lớp', 'Lessons and tests by grade'],
      ['Toán, Tiếng Việt, Tiếng Anh theo lớp của bé. Mỗi học kì có đề thi giữa kì và cuối kì trong Lâu đài thi.', "Maths, Vietnamese and English for the child's grade, with mid-term and end-of-term tests in the test castle."], '#/ai-choi', ['cho-be-choi'], 1],
    ['trophy', 'purple', ['Năng khiếu', 'Talents'], ['Lập trình, vẽ, khối Rubik', 'Coding, drawing, the turning cube'],
      ['Bé chơi theo cấp độ khó dần, không cần học theo lớp.', 'Levels that get harder step by step, apart from the school grade.'], '#/ai-choi', ['cho-be-choi'], 1],
  ]],
  [['Ba mẹ theo dõi bé', 'Follow the child'], [
    ['chart', 'blue', t('pProgress'), ['Bé đã học tới đâu', 'How far the child is'], ['Xem số bài đã xong của từng môn và từng vùng năng khiếu.', 'Lessons done in each subject and each talent zone.'], '#/ba-me/tien-do', [], 1],
    ['test', 'orange', t('pTests'), ['Điểm, bài làm, bài chờ chấm', 'Scores, answers, what to mark'], ['Câu chọn đáp án máy tự chấm. Câu bé viết thì ba mẹ xem và cho điểm.', 'The site marks the choices; you mark what the child wrote.'], '#/ba-me/thi', ['cham-bai'], 1],
    ['warn', 'red', t('pMiss'), ['Từ, phép tính, chính tả hay sai', 'Words, sums and spelling often wrong'], ['Danh sách để ba mẹ ôn cùng bé.', 'A list to practise together.'], '#/ba-me/on-them', [], 1],
    ['mic', 'purple', t('pSpeak'), ['Nghe lại và chấm câu bé nói', 'Listen and mark what the child said'], ['Bấm ▶ để nghe, rồi chấm Đạt hoặc Nói lại.', 'Tap ▶ to listen, then mark it as good or to say again.'], '#/ba-me/noi', [], 1],
    ['gift', 'gold', t('gfTitle'), ['Đặt quà và mục tiêu cho bé', 'Gifts and goals'], ['Ba mẹ hứa một món quà thật, bé gom thẻ hoặc huy chương để nhận.', 'Promise a real gift; the child earns it with cards or medals.'], '#/ba-me/qua', ['dat-qua'], 1],
  ]],
  [['Cài đặt', 'Settings'], [
    ['sliders', 'green', ['Cài đặt của bé', "The child's settings"], ['Hồ sơ, giờ chơi, giọng đọc', 'Profile, play time, voices'], ['Mỗi bé có cài đặt riêng: lớp, khóa, giờ chơi, giao diện. Cô giáo gửi mã lớp thì nhập ở tab Hồ sơ.', "Each child has their own: grade, lock, play time, look. A teacher's class code goes in the profile tab."], `#/ba-me/be/${kidId()}`, ['them-be'], 1],
    ['test', 'orange', t('pOwnTests'), ['Nhập đề giấy, giao cho bé', 'Import paper tests, assign them'], ['Chụp đề giấy, máy đọc thành đề làm trên trang.', 'Take a photo of a paper test and the site turns it into one the child can do here.'], '#/ba-me/de', ['nhap-de'], 0],
    ['key', 'grey', t('pAcctApp'), ['Mật khẩu, ngôn ngữ, cài ứng dụng', 'Password, language, install'], ['Hướng dẫn này cũng nằm ở đây để xem lại.', 'This guide is here too.'], '#/ba-me/tai-khoan', [], 0],
  ]],
];

const say = x => (Array.isArray(x) ? tr(x) : x);
let first = false;   // shown by itself after signing in: the buttons at the bottom stay until the grown-up goes on

// the hub asks this first: true = the guide opens instead (once per account)
export const guideWaits = () => !!acct.user?.guideNew;

// ui: { head, group, row, icon } of the corner (parents.js)
export function renderGuide(H, ui, id) {
  if (guideWaits()) { first = true; seenGuide(); }
  const lesson = id && LESSONS.find(l => l.id === id);
  if (id && !lesson) { H.go('#/ba-me/huong-dan'); return; }
  if (lesson) lessonPage(H, ui, lesson); else listPage(H, ui);
}

function listPage(H, { head, icon }) {
  const has = acct.kids.length > 0;
  const lessonLink = lid => { const l = LESSONS.find(x => x.id === lid); return `<a class="pbtn" href="#/ba-me/huong-dan/${lid}">📖 ${esc(tr(l.title))}</a>`; };
  const steps = [['them-be', ['Thêm bé', 'Add a child'], ['Tên, tuổi, lớp', 'Name, age, grade']], ['them-be', ['Đặt giờ chơi', 'Set the play time'], ['Số phút mỗi ngày', 'Minutes a day']],
    ['cho-be-choi', ['Bấm "Cho bé chơi"', 'Tap "Let a child play"'], ['Rồi đưa máy cho bé', 'Then hand over the device']]];
  const who = tr([grownTitle('vi'), grownTitle('en')]);
  H.app.innerHTML = `<div class="ppage gd-page">
  ${head({ back: first ? '' : '#/ba-me/tai-khoan', title: first ? esc(tr([`Chào ${who}!`, `Hello ${who}!`])) : t('gdTitle') })}
  <p class="gd-note">${t('gdIntro')}</p>
  <section class="pgroup"><h2>${t('gdStart')}</h2><div class="plist">${steps.map(([lid, a, b], i) => `<a class="prow" href="#/ba-me/huong-dan/${lid}">
    <span class="gd-n">${i + 1}</span><span class="prow-t"><b>${esc(tr(a))}</b><small>${esc(tr(b))}</small></span><span class="prow-go">${icon('next', 16)}</span></a>`).join('')}</div></section>
  ${PARTS().map(([name, rows]) => `<section class="pgroup"><h2>${esc(tr(name))}</h2><div class="plist">${rows.map(([ic, tint, title, sub, more, page, lessons, needKid]) => `<details class="prow-d gd-item">
    <summary><span class="prow-ico tint-${tint}">${icon(ic, 18)}</span><span class="prow-t"><b>${esc(say(title))}</b><small>${esc(tr(sub))}</small></span><span class="prow-go">${icon('down', 16)}</span></summary>
    <p>${esc(tr(more))}</p><div class="gd-acts">${lessons.map(lessonLink).join('')}${needKid && !has ? '' : `<a class="pbtn" href="${page}">${t('gdOpen')} →</a>`}</div></details>`).join('')}</div></section>`).join('')}
  <p class="gd-note">${t('gdAgain')}</p>
  ${first ? `<div class="gd-foot">${has ? '' : `<a class="pbtn" href="#/ba-me" data-gd="done">${t('gdLater')}</a>`}<a class="pbtn primary" href="${has ? '#/ba-me' : '#/be-moi'}" data-gd="done">${t(has ? 'gdUse' : 'gdFirst')}</a></div>` : ''}</div>`;
  H.app.querySelectorAll('[data-gd]').forEach(a => a.addEventListener('click', () => { first = false; }));
}

function lessonPage(H, { head, icon }, l) {
  const next = LESSONS[LESSONS.indexOf(l) + 1], lang = state.lang === 'en' ? 'en' : 'vi';
  const can = !l.kid || acct.kids.length > 0;
  H.app.innerHTML = `<div class="ppage gd-page">
  ${head({ back: '#/ba-me/huong-dan', title: esc(tr(l.title)) })}
  <p class="gd-note">${t('gdSteps', { n: l.steps.length })}</p>
  <ol class="gd-steps">${l.steps.map(([a, b], i) => `<li class="plist"><div class="gd-h"><span class="gd-n">${i + 1}</span><b>${esc(tr(a))}</b></div>
    <p>${esc(tr(b))}</p><img src="./img/huong-dan/${lang}/${l.id}-${i + 1}.webp" alt="${t('gdPic', { n: i + 1 })}" ${i > 1 ? 'loading="lazy"' : ''}></li>`).join('')}</ol>
  <div class="gd-foot">${next ? `<a class="pbtn" href="#/ba-me/huong-dan/${next.id}">${t('gdNext')} ${icon('next', 14)}</a>` : `<a class="pbtn" href="#/ba-me/huong-dan">${t('gdAll')}</a>`}
    ${can ? `<a class="pbtn primary" href="${l.go()}">${t('gdDo')}</a>` : ''}</div></div>`;
  // no network and not seen before: the words alone
  H.app.querySelectorAll('.gd-steps img').forEach(im => { im.onerror = () => im.remove(); });
}
