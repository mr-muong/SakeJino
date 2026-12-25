// Parents' Corner (#/ba-me and its sub-pages). Always drawn in the adult look ('cay' theme, see app.js applyLook).
// Pages: #/ba-me (hub), #/ba-me/tien-do[/nang-khieu], #/ba-me/thi, #/ba-me/on-them, #/ba-me/cai-dat,
// #/ba-me/gia-dinh[/tai-khoan|/ung-dung], #/ba-me/de[/nhap|/<id>] (tests imported from paper, assigned tests).
// A family (THIET-KE-GOC-BA-ME.md): #/ba-me/be/<id>[/tab] the child's settings (app.js renderKidSettings), #/ba-me/tai-khoan
// account & app. A teacher's class account and a student's own account keep #/be/<id>, #/ba-me/cai-dat and #/ba-me/gia-dinh.
import { ZONES, levelsOfZone } from './levels.js';
import { state, save, totalStars, playToday, resetProgress } from './store.js';
import { acct, changePassword, saveProfile, grownTitle, resetKidOnServer, isAdmin, isClass, adminLib, assign, classes, linked, speakLevels, parentPicked, recordings } from './account.js';
import { hintHtml, bindHints, pickerHtml, bindPickers, byLine } from './speak-ui.js';
import { libraryHtml, bindLibrary, assignedHtml, renderImport, OWN_AT } from './admin-import.js';
import { R } from './adult/paths.js';
import { t, tr, AGES, THEMES } from './i18n.js';
import { characterById } from './characters.js';
import { hasVoice, sfx, voiceList, speechPref, setSpeechPref, serverVoice, speakVi, speakEn, onlineVoice, serverReady } from './sound.js';
import { UNITS } from './words.js';
import * as art from './art.js';
import { schoolProgressHtml } from './school/screens.js';
import { examParentsHtml, bindExamParents, examPending } from './school/exam.js';
import { renderCoursePages } from './course-edit.js';
import { renderRoomPages, renderStudentsPage, roomRows } from './rooms.js';
import { renderMyGrades } from './gradebook.js';
import { gradeName, lessonById } from './school/index.js';
import { ask } from './dialog.js';
import { renderGiftsPage, giftRowSub, giftsToGive } from './gifts.js';
import { renderGuide } from './guide.js';
import { seasonParentHtml, refreshSeasonParent } from './season.js';

export const PARENT_TEXT = {
  pJoinHead: ['Lớp học của các bé', 'The kids\' classes'],
  pLinkHead: ['Lớp của tôi (mã lớp, học sinh, môn học)', 'My classes (code, students, subjects)'],
  pJoin: ['Vào lớp của cô / thầy', 'Join a teacher\'s class'],
  pJoinSub: ['Nhập mã lớp cô giáo gửi. Cô sẽ xem được kết quả thi, ảnh bài làm và chấm câu tự luận của bé; bé thấy đề cô giao.', 'Type the class code from the teacher. The teacher then sees the child\'s test results and answer photos and marks written answers; the child gets the teacher\'s tests.'],
  pJoinBtn: ['Vào lớp', 'Join'],
  pJoined: ['Bé đã vào lớp.', 'Joined the class.'],
  pLeaveClass: ['Rời lớp', 'Leave'],
  pLeaveAsk: ['Bé rời lớp này? Cô sẽ không xem được kết quả của bé nữa.', 'Leave this class? The teacher will no longer see the results.'],
  pClassCode: ['Mã lớp', 'Class code'],
  pClassCodeSub: ['Gửi mã này cho phụ huynh học sinh: phụ huynh vào mục Gia đình → Lớp học của các bé và nhập mã.', 'Give this code to the families: they open Family → The kids\' classes and type it.'],
  pNewCode: ['Đổi mã', 'New code'],
  pNewCodeAsk: ['Tạo mã mới? Mã cũ sẽ không dùng được nữa (học sinh đã vào lớp vẫn ở lại).', 'Make a new code? The old one stops working (students already in stay).'],
  pSince: ['từ {d}', 'since {d}'],
  pUnlink: ['Bỏ liên kết', 'Remove'],
  pUnlinkAsk: ['Bỏ học sinh này khỏi lớp?', 'Remove this student from the class?'],
  pNoLinked: ['Chưa có học sinh nào vào lớp bằng mã.', 'No student has joined with the code yet.'],
  pBack: ['Về chỗ của bé', 'Back to the game'],
  pLock: ['Khóa lại', 'Lock'],
  pToday: ['Hôm nay của {name}', '{name} today'],
  pPlayedOf: ['/ {m} phút đã chơi', '/ {m} min played'],
  pPlayedNoLimit: ['phút đã chơi · không giới hạn', 'min played · no limit'],
  pStarsAll: ['sao đã có', 'stars in all'],
  pLessonsDone: ['bài học đã xong', 'lessons done'],
  pTestsDone: ['bài thi đã làm', 'tests taken'],
  pToMark: ['{n} câu tự luận chờ Ba Mẹ chấm', '{n} written answers to mark'],
  pToMarkSub: ['Câu tự luận chưa chấm trong bài thi', 'Written test answers not marked yet'],
  pMarkNow: ['Chấm', 'Mark'],
  pAbout: ['Về {name}', 'About {name}'],
  kSetTitle: ['Cài đặt của {name}', '{name}\'s settings'], kSetSub: ['Hồ sơ, giờ chơi, giọng đọc, mức nói', 'Profile, play time, voices, speaking level'],
  kTabProfile: ['Hồ sơ', 'Profile'], kTabLearn: ['Học', 'Learning'], kTabSound: ['Âm thanh', 'Sound'], kTabLook: ['Giao diện', 'Look'],
  kSaved: ['Đã lưu', 'Saved'], kSavePw: ['Lưu mật khẩu', 'Save password'], kGProfile: ['Hồ sơ của bé', 'Profile'],
  kClassHead: ['Lớp học của cô', 'Teacher\'s class'],
  pLetPlay: ['Cho bé chơi', 'Let a child play'], pAddKidChip: ['Thêm bé', 'Add'],
  pAddFirst: ['Thêm bé đầu tiên', 'Add your first child'], pAddFirstSub: ['Tạo hồ sơ cho bé, rồi bấm "Cho bé chơi".', 'Make a profile for your child, then tap "Let a child play".'],
  pFamilyGroup: ['Gia đình', 'Family'], pAcctApp: ['Tài khoản & ứng dụng', 'Account & app'],
  pAcctAppSub: ['Hướng dẫn sử dụng, mật khẩu, ngôn ngữ, cài app', 'User guide, password, language, install'],
  pPickKid: ['Bấm tên một bé ở trên để xem.', 'Tap a child\'s name above.'],
  pProgress: ['Tiến độ học tập', 'Progress'],
  pProgressSub: ['Học mà chơi · Năng khiếu', 'Learn & play · Talents'],
  pTests: ['Bài thi & chấm bài', 'Tests & marking'],
  pTestsSub: ['Điểm, 3 lần làm gần nhất, bài làm', 'Scores, last 3 attempts, the work'],
  pMiss: ['Cần ôn thêm', 'Needs more practice'],
  pSpeak: ['Bài nói tiếng Anh', 'English speaking'], pSpeakSub: ['Nghe lại câu bé nói, chấm Đạt / Nói lại', 'Listen to what the child said, mark it'],
  rcWait: ['Chờ nghe', 'To listen'], rcAll: ['Tất cả', 'All'], rcNone: ['Chưa có câu nào chờ nghe.', 'Nothing to listen to.'], rcNoneAll: ['Bé chưa có bản ghi nào (bản ghi giữ 60 ngày).', 'No recordings yet (kept for 60 days).'],
  rcNote: ['Chữ xanh: máy nghe rõ. Chữ vàng: máy chưa nghe rõ. Ba Mẹ bấm ▶ nghe lại rồi chấm; điểm của Ba Mẹ thay cho máy.', 'Green: the machine heard it. Yellow: not clear. Press ▶ to listen, then mark; your mark replaces the machine\'s.'],
  rcNoAsr: ['Máy chưa nghe được câu này', 'The machine could not listen to this one'],
  rcRaw: ['Máy nghe thành:', 'The machine heard:'], rcGood: ['Đạt', 'Good'], rcAgain: ['Nói lại', 'Again'], rcMachine: ['Máy: {v}', 'Machine: {v}'], rcPass: ['đạt', 'passed'], rcNotPass: ['chưa đạt', 'not yet'],
  rcClear: ['Xoá {n} bản ghi đã chấm', 'Delete {n} marked recordings'], rcClearAsk: ['Xoá các bản ghi đã chấm? Không lấy lại được.', 'Delete the marked recordings? This cannot be undone.'],
  rcTries: ['{n} lần thử', '{n} tries'], rcErr: ['Không tải được bản ghi (cần mạng).', 'Could not load the recordings (needs the internet).'],
  pMissSub: ['Từ, phép tính, chính tả hay sai', 'Words, sums and spelling often wrong'],
  pSettings: ['Cài đặt cho bé', 'Settings for this child'],
  pProfile: ['Hồ sơ của bé', 'Child\'s profile'],
  pProfileSub: ['Tên, tuổi, lớp, nhân vật, mã hình', 'Name, age, grade, buddy, picture PIN'],
  pFamilyHead: ['Cả nhà · {u}', 'Whole family · {u}'],
  pKids: ['Các bé trong nhà', 'Children'],
  pKidsSub: ['{n} bé · thêm, sửa, xóa hồ sơ', '{n} · add, edit, delete profiles'],
  pAccount: ['Tài khoản & bảo mật', 'Account & security'],
  pMeHead: ['Thông tin của bạn', 'About you'],
  pMeName: ['Tên của bạn', 'Your name'],
  pMeNamePh: ['Ví dụ: Lan', 'e.g. Lan'],
  pMeGender: ['Xưng hô', 'How to call you'],
  pMeF: ['Mẹ (nữ)', 'Mum (female)'], pMeM: ['Ba (nam)', 'Dad (male)'],
  pMeF_c: ['Cô (nữ)', 'Female teacher'], pMeM_c: ['Thầy (nam)', 'Male teacher'],
  pMeNone: ['Không ghi', 'Not said'],
  pMeSaved: ['Đã lưu thông tin.', 'Saved.'],
  pMeAdd: ['Thêm tên và xưng hô của bạn', 'Add your name'],
  pMeAddSub: ['Để trang chào gọi đúng tên bạn', 'So the welcome page greets you by name'],
  pAccountSub: ['Đổi mật khẩu, đồng bộ, đăng xuất', 'Change password, sync, sign out'],
  pApp: ['Ứng dụng', 'App'],
  pAppSub: ['Chơi ngoại tuyến, cài lên máy, giới thiệu', 'Offline play, install, about'],
  pTabLearn: ['Học mà chơi', 'Learn & play'],
  pTabTalent: ['Năng khiếu', 'Talents'],
  pCoding: ['Năng khiếu · Lập trình', 'Talents · Coding'],
  pAllZones: ['Xem cả {n} vùng', 'Show all {n} zones'],
  pFewerZones: ['Thu gọn', 'Show fewer'],
  pNotPlayed: ['Chưa chơi', 'Not played'],
  pPlayedToday: ['Hôm nay đã chơi <b>{m} phút</b>', 'Played today: <b>{m} min</b>'],
  pChangeLimit: ['Đổi giới hạn', 'Change limit'],
  pNoTests: ['Bé chưa làm bài thi nào.', 'No tests taken yet.'],
  pOnlyFor: ['Chỉ áp dụng cho {name}', 'Only for {name}'],
  pGTime: ['Thời gian chơi', 'Play time'],
  pLimitOff: ['Tắt', 'Off'],
  pLimitNote: ['Phút mỗi ngày. Hết giờ, bé thấy màn hình nghỉ; Ba Mẹ có thể cho thêm 15 phút.', 'Minutes a day. When time is up the child sees a rest screen; a parent can add 15 minutes.'],
  pTodayMin: ['Hôm nay: {m} phút', 'Today: {m} min'],
  pGStudy: ['Học tập', 'Learning'],
  pExamStopSub: ['Tắt để bé làm tiếp sau khi hết giờ', 'Off: the child may go on after the time'],
  pUnlockSub: ['Bé vào được vùng chưa tới lượt', 'The child can open zones not reached yet'],
  pGSound: ['Âm thanh', 'Sound'],
  pVoiceVi: ['Giọng đọc tiếng Việt', 'Vietnamese voice'],
  pVoiceEn: ['Giọng đọc tiếng Anh', 'English voice'],
  pVoiceBest: ['Tự chọn giọng tốt nhất', 'Best voice found'],
  pVoiceOnline: ['Giọng {name} (hay nhất, cần mạng; mất mạng thì tự dùng giọng của máy)', '{name} (natural, needs the internet; offline the device\'s voice reads)'],
  pVoiceDevice: ['Giọng của máy này', 'This device\'s voice'],
  pVoiceServer: ['Giọng của máy chủ (Piper)', "The server's voice (Piper)"],
  pVoiceNone: ['Máy này chưa có giọng {lang}', 'This device has no {lang} voice'],
  pRate: ['Tốc độ đọc', 'Speed'],
  pLangVi: ['tiếng Việt', 'Vietnamese'], pLangEn: ['tiếng Anh', 'English'],
  pRateSlow: ['chậm', 'slow'], pRateFast: ['nhanh', 'fast'],
  pVoiceTry: ['Nghe thử', 'Listen'],
  pVoiceTryVi: ['Xin chào! Hôm nay chúng mình cùng học bài mới nhé.', 'Xin chào! Hôm nay chúng mình cùng học bài mới nhé.'],
  pVoiceTryEn: ['Hello! My name is Lan. What is your name?', 'Hello! My name is Lan. What is your name?'],
  pVoiceNote: ['Giọng lưu riêng cho máy này. Trên iPad / iPhone: tải thêm giọng hay hơn ở Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói (chọn giọng "Nâng cao"). Trên Windows nên dùng Edge: có giọng "Online (Natural)".',
    'Saved for this device only. On iPad / iPhone you can download better voices in Settings → Accessibility → Spoken Content → Voices (pick an "Enhanced" one). On Windows, Edge has the "Online (Natural)" voices.'],
  pGShow: ['Giao diện của bé & chia sẻ', "Kid's look & sharing"],
  pGView: ['Hiển thị', 'Display'], pGViewSub: ['Cho các trang người lớn trên máy này', 'For the grown-up pages on this device'],
  pBoard: ['Đưa bé lên bảng đua chung', 'Show on the shared leaderboard'],
  pBoardSub: ['Các gia đình cùng xem tên và điểm thi', 'Families see the name and test scores'],
  pFamily: ['Gia đình', 'Family'],
  pFamilySub: ['Tài khoản {u}', 'Account {u}'],
  pAddKid: ['Thêm bé', 'Add a child'],
  pKidsNote: ['Sửa tên, tuổi, lớp, nhân vật, mã hình hoặc xóa hồ sơ: chạm vào tên bé.', 'To edit or delete a profile, tap the child\'s name.'],
  pHasPin: ['có mã hình', 'picture PIN'],
  pHasPw: ['có mật khẩu riêng', 'own password'],
  pUser: ['Tên đăng nhập', 'Username'],
  pSync: ['Đồng bộ', 'Sync'],
  pPwHint: ['Mật khẩu mới (ít nhất 8 ký tự)', 'New password (8 characters or more)'],
  pSave: ['Lưu', 'Save'],
  pOffline: ['Chơi ngoại tuyến', 'Offline play'],
  pCareful: ['Cần cẩn thận', 'Careful'],
  pResetNote: ['Xóa sao, bài đã học và lịch sử thi của {name}, trên máy này và máy chủ. Không hoàn tác được.', 'Erases {name}\'s stars, lessons and test history, on this device and the server. Cannot be undone.'],
  pResetBtn: ['Xóa tiến độ của {name}…', 'Erase {name}\'s progress…'],
  pDeleteKidNote: ['Xóa hồ sơ của {name} cùng toàn bộ sao và tiến độ. Không hoàn tác được.', 'Deletes {name}\'s profile with all stars and progress. Cannot be undone.'],
  pDeleteKidBtn: ['Xóa hồ sơ của {name}…', 'Delete {name}\'s profile…'],
  pSwitchFail: ['Chưa đổi được bé, thử lại nhé.', 'Could not switch child, try again.'],
  // kid's quick menu (topbar) and the parent gate
  kmOpen: ['Mở menu của {name}', 'Open {name}\'s menu'],
  kmBoard: ['Bảng đua', 'Leaderboard'],
  kmNeedPw: ['cần mật khẩu', 'password'],
  pAdmin: ['Quản trị trang', 'Site admin'],
  pAdminSub: ['Gia đình, mã mời, ai đang online, thư viện đề', 'Families, invites, who is online, test library'],
  gateAcct: ['Tài khoản {u}', 'Account {u}'],
  // a teacher's class account; tests of the account
  pTeacher: ['Góc Giáo viên', 'Teacher\'s Corner'],
  pClassHead: ['Cả lớp · {u}', 'Whole class · {u}'],
  pStudents: ['Học sinh trong lớp', 'Students'],
  pStudentsSub: ['Bảng học sinh của tất cả các lớp, lọc theo lớp', 'All classes in one table, filter by class'],
  pOwnTests: ['Đề của nhà', 'Our tests'],
  pClassTests: ['Đề của lớp', 'Class tests'],
  pOwnTestsSub: ['Nhập đề từ giấy, giao bài, chia sẻ', 'Import paper tests, assign, share'],
  gateShow: ['Hiện mật khẩu', 'Show password'],
  gateHide: ['Ẩn mật khẩu', 'Hide password'],
  gateAutoLock: ['Góc Ba Mẹ tự khóa lại khi rời trang.', 'The Parents\' Corner locks again when you leave it.'],
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Small line icons (24×24, stroke = currentColor)
const ICON = {
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  school: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  chart: '<path d="M5 20V12M12 20V5M19 20v-9"/>',
  test: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
  kids: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M3 20c.5-4 3-6 6-6s5.5 2 6 6M15 14.5c3 0 5.5 2 6 5.5"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l3 3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.8M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
  reload: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-4-5-1.5S10 7 12 7zM12 7c1.5-3 5-4 5-1.5S14 7 12 7z"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM12 14v4M8 20h8M7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
};
export const icon = (name, size = 20) => `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;

const kidName = () => esc(state.name || '');
const ageLabel = id => AGES.find(a => a.id === id)?.label || '';
const pct = (a, b) => (b ? Math.min(100, Math.round(a / b * 100)) : 0);

// Header of every corner page: back arrow, title (+ subtitle), optional right part
export function head({ back, title, sub = '', right = '' }) {
  return `<header class="pbar">
    ${back ? `<a class="pbtn sq" href="${back}" aria-label="${back === '#/' ? t('pBack') : t('back')}">${icon('back')}</a>` : ''}
    <div class="pbar-t"><h1>${title}</h1>${sub ? `<small>${sub}</small>` : ''}</div>${right}
  </header>`;
}
export const row = ({ href, ico, tint, title, sub = '', badge = '' }) => `<a class="prow" href="${href}">
  ${ico ? `<span class="prow-ico tint-${tint}">${icon(ico, 18)}</span>` : ''}
  <span class="prow-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>
  ${badge ? `<span class="pbadge">${badge}</span>` : ''}<span class="prow-go">${icon('next', 16)}</span></a>`;
export const group = (title, body, cls = '') => `<section class="pgroup ${cls}">${title ? `<h2>${title}</h2>` : ''}<div class="plist">${body}</div></section>`;
const sw = (id, on) => `<input type="checkbox" class="sw" id="${id}" ${on ? 'checked' : ''} role="switch">`;
const swRow = (id, on, title, sub = '') => `<label class="pset"><span class="prow-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${sw(id, on)}</label>`;
// Grown-up pages (Parents' Corner, teacher, admin): language and light / dark. Light / dark is kept on this device,
// apart from the kid's own look (state.mode); app.js applyLook reads it. One group, the same in the three areas.
const AMODE = 'dkp-adult-mode';
export const adultMode = () => { try { return localStorage.getItem(AMODE) || 'light'; } catch { return 'light'; } };
export function viewGroup() {
  return group(t('pGView'), `<label class="pset"><b class="grow">${t('language')}</b>${sel('ad-lang', [['vi', 'Tiếng Việt'], ['en', 'English']], state.lang)}</label>
    <label class="pset"><b class="grow">${t('modeLabel')}</b>${sel('ad-mode', [['light', t('modeLight')], ['dark', t('modeDark')], ['auto', t('modeAuto')]], adultMode())}</label>
    <small class="pnote-s">${t('pGViewSub')}</small>`);
}
// H.route() redraws, so the language and the colours follow at once
export function bindView(H) {
  const keepY = fn => { const y = window.scrollY; fn(); H.route(); window.scrollTo(0, y); };
  const l = document.getElementById('ad-lang'), m = document.getElementById('ad-mode');
  if (l) l.onchange = () => keepY(() => { state.lang = l.value; save(); });
  if (m) m.onchange = () => keepY(() => { try { localStorage.setItem(AMODE, m.value); } catch (e) { /* private mode */ } });
}
const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
const syncLine = () => `<span class="pdot ${acct.pending ? 'wait' : 'ok'}"></span>${acct.pending ? t('syncPending') : t('syncOk')}`;
const offlineText = () => (navigator.serviceWorker?.controller ? t('offlineReady') : ('serviceWorker' in navigator && isSecureContext ? t('offlinePrep') : t('offlineNot')));
const limitText = () => (state.limit ? `${t('dailyLimit')} ${state.limit} ${t('minutes')}` : t('noLimit'));

// The first page of a teacher's class account (instead of 'who is playing?'): the teacher's work, then the students
// who learn on this device (rows with data-kid; app.js opens them as on the kid picker), add a student, sign out.
// students not in any of the teacher's classes (all of them while there is no class yet)
function looseKids(kids, kidRow) {
  const ids = new Set((acct.rooms || []).map(r => r.id));
  const loose = kids.filter(k => !ids.has(k.room));
  if (!loose.length) return '';
  return group(ids.size ? t('tNoClassKids') : t('tStudentsTitle'),
    `<div class="pset"><span class="prow-t"><small>⚠ ${t('tLoose', { n: loose.length })}</small></span></div>`
    + `<div class="pset"><span class="prow-t"><small>${t(ids.size ? 'tNoClassHow' : 'tNoClassFirst')}</small></span></div>`);
}

export function teacherStartHtml(kids, online) {
  const kidRow = k => `<button class="prow" data-kid="${k.id}"><span class="prow-ico tint-green">${icon('user', 18)}</span>
    <span class="prow-t"><b>${esc(k.name)}</b><small>${k.lock === 'text' ? '🔑 ' : k.hasPin ? '🔒 ' : ''}${tr(gradeName(k.grade ?? 2))}</small></span><span class="prow-go">${icon('next', 16)}</span></button>`;
  return `<div class="ppage">
  <header class="pbar"><div class="pbar-t"><h1>${t('tWelcome', { who: esc(grownTitle(state.lang)) })}</h1><small>${t('signedInAs', { u: esc(acct.user.username) })}</small></div></header>
  ${acct.user.name ? '' : group(t('pMeHead'), row({ href: '#/ba-me/gia-dinh/thong-tin', ico: 'user', tint: 'gold', title: t('pMeAdd'), sub: t('pMeAddSub') }))}
  ${(acct.rooms || []).map(r => {
    // one class: the page that manages it (code, subjects, students and their accounts);
    // old profiles still inside the teacher's account (before own accounts) stay playable until they get one
    const old = kids.filter(k => k.room === r.id);
    return group(`🏫 ${esc(r.name)} · ${esc(tr(gradeName(r.grade)))}`,
      row({ href: `#/ba-me/lop-hoc/${r.id}`, ico: 'sliders', tint: 'purple', title: t('tManage'),
        sub: t('tManageSub', { code: esc(r.code || ''), s: r.students, c: r.courses, h: r.linked || 0 }) })
      + (old.length ? `<div class="pset"><span class="prow-t"><small>⚠ ${t('tOldKids', { n: old.length })}</small></span></div>` : ''));
  }).join('')}
  ${looseKids(kids, kidRow)}
  ${group(acct.rooms?.length ? '' : t('rmClasses'), row({ href: '#/ba-me/lop-hoc/moi', ico: 'plus', tint: 'purple', title: t('rmNew'), sub: t('tNewSub') }))}

  ${group(t('tWork'), row({ href: '#/ba-me/chuong-trinh', ico: 'pen', tint: 'blue', title: t('tCourses'), sub: t('tCoursesSub') })
    + row({ href: '#/ba-me/de', ico: 'test', tint: 'orange', title: t('tTests'), sub: t('tTestsSub') })
    + row({ href: '#/ba-me', ico: 'chart', tint: 'grey', title: t('pTeacher'), sub: t('tCornerSub') }))}
  ${online ? '' : `<p class="pnote-s">📴 ${t('offlineMode')}</p>`}
  ${group(t('pAccount'), `<button class="prow" data-act="logout"><span class="prow-ico tint-red">${icon('out', 18)}</span><span class="prow-t"><b>${t('logout')}</b></span></button>`)}
  </div>`;
}

// H: helpers from app.js { app, toast, route, go, requireLogout, starRow, zoneStars, schoolH, lessonsDone, install, switchKid }
export function renderParentPage(H, sub, arg) {
  const pages = { 'huong-dan': (h, id) => renderGuide(h, { head, icon }, id), qua: h => renderGiftsPage(h, { head }), 'tien-do': progressPage, thi: testsPage, 'on-them': missPage, noi: speakPage, 'cai-dat': settingsPage, 'gia-dinh': familyPage, 'tai-khoan': accountPage, de: ownTestsPage, lop: studentPage, 'chuong-trinh': (h, arg) => renderCoursePages(h, { head, row, group, icon }, arg),
    'lop-hoc': (h, arg) => renderRoomPages(h, { head, row, group, icon }, arg), 'hoc-sinh': h => renderStudentsPage(h, { head, row, group, icon }), diem: h => renderMyGrades(h, { head, row, group, icon }) };
  (pages[sub] || hubPage)(H, arg);
  if (!pages[sub] && !isClass()) refreshSeasonParent(H.app);
  window.scrollTo(0, 0);
  if (sub === 'gia-dinh' && arg) document.getElementById(`p-${arg}`)?.scrollIntoView();
}

// the admin (Dev) account is also a family: its corner leads to the admin page
const testsRow = () => row({ href: '#/ba-me/de', ico: 'test', tint: 'orange', title: isClass() ? t('pClassTests') : t('pOwnTests'), sub: t('pOwnTestsSub') });
const adminGroup = () => (isAdmin() ? group(t('pAdmin'), row({ href: '#/quan-tri', ico: 'shield', tint: 'blue', title: t('pAdmin'), sub: t('pAdminSub') })) : '');

// ───── A. main page ─────
// a family's own corner (not a teacher's class account, not a student's own account)
export const isFamily = () => !!acct.user && !isClass() && !acct.user.student;
const hubRight = () => `${isFamily() && acct.kids.length ? `<a class="pbtn primary" href="#/ai-choi">🎮 ${t('pLetPlay')}</a>` : ''}<button class="pbtn lockb" data-act="plock">${icon('lock', 16)}${t('pLock')}</button>`;
// the children to look at (not to play: 'Let a child play' does that), and adding one
const kidChips = cur => `<div class="kid-chips" role="tablist">${acct.kids.map(k => `<button class="kid-chip ${k.id === cur ? 'on' : ''}" data-kid="${k.id}" role="tab" aria-selected="${k.id === cur}">
    <span class="kc-av">${art.hero('mini', characterById(k.hero))}</span>${esc(k.name)}</button>`).join('')}
    ${acct.user?.maxKids && acct.kids.length >= acct.user.maxKids ? '' : `<a class="kid-chip add" href="#/be-moi"><span class="kc-av">${icon('plus', 16)}</span>${t('pAddKidChip')}</a>`}</div>`;
const familyGroup = () => group(t('pFamilyGroup'), testsRow()
  + row({ href: '#/ba-me/tai-khoan', ico: 'key', tint: 'grey', title: t('pAcctApp'), sub: t('pAcctAppSub') }));
function bindHub(H, cur) {
  const plock = $('[data-act="plock"]'); if (plock) plock.onclick = () => { sfx.tap(); H.go('#/'); };
  $$('.kid-chip[data-kid]').forEach(b => b.onclick = () => { if (+b.dataset.kid !== cur) H.switchKid(+b.dataset.kid); });
}
// a family's corner with no child loaded: none made yet, or the child could not be opened (offline)
function familyHubEmpty(H) {
  H.app.innerHTML = `<div class="ppage">
  ${head({ title: t('parents'), right: hubRight() })}
  ${acct.kids.length ? `${kidChips(null)}<p class="pempty">${t('pPickKid')}</p>`
    : `<a class="pnote" href="#/be-moi"><span class="prow-ico tint-green">${icon('plus', 18)}</span>
    <span class="prow-t"><b>${t('pAddFirst')}</b><small>${t('pAddFirstSub')}</small></span><span class="pnote-go">${t('pAddKidChip')}</span></a>`}
  ${familyGroup()}
  ${adminGroup()}
  <p class="pfoot">${syncLine()} · ${offlineText()}</p></div>`;
  bindHub(H, null);
}
function hubPage(H) {
  const played = Math.round(playToday().ms / 60000);
  const lim = state.limit ? state.limit + playToday().bonus : 0;
  const pending = examPending();
  const tests = Object.values(state.exams || {}).filter(r => r && r.name).length;
  const cur = acct.kidId;
  const fam = isFamily();
  if (fam && !state.setup) return familyHubEmpty(H);
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: fam ? (parentPicked() ? '' : H.kidHash()) : '#/', title: isClass() ? t('pTeacher') : t('parents'), right: isClass() || acct.user?.student ? '' : hubRight() })}
  ${fam ? kidChips(cur) : acct.kids.length > 1 ? `<div class="kid-chips" role="tablist">${acct.kids.map(k => `<button class="kid-chip ${k.id === cur ? 'on' : ''}" data-kid="${k.id}" role="tab" aria-selected="${k.id === cur}">
    <span class="kc-av">${art.hero('mini', characterById(k.hero))}</span>${esc(k.name)}</button>`).join('')}</div>` : ''}
  <section class="ptoday">
    <div class="pt-top"><span>${t('pToday', { name: kidName() })}</span><small>${tr(gradeName(state.grade ?? 2))} · ${ageLabel(state.age)} ${t('years')}</small></div>
    <div class="pt-big"><b>${played}</b><span>${lim ? t('pPlayedOf', { m: lim }) : t('pPlayedNoLimit')}</span></div>
    ${lim ? `<div class="pt-bar"><i style="width:${pct(played, lim)}%"></i></div>` : ''}
    <div class="pt-stats"><span><b>${totalStars()}</b><small>${t('pStarsAll')}</small></span>
      <span><b>${H.lessonsDone()}</b><small>${t('pLessonsDone')}</small></span>
      <span><b>${tests}</b><small>${t('pTestsDone')}</small></span></div>
  </section>
  ${pending ? `<a class="pnote" href="#/ba-me/thi"><span class="prow-ico tint-gold">${icon('pen', 18)}</span>
    <span class="prow-t"><b>${t('pToMark', { n: pending })}</b><small>${t('pToMarkSub')}</small></span><span class="pnote-go">${t('pMarkNow')}</span></a>` : ''}
  ${isClass() ? '' : seasonParentHtml()}
  ${!isClass() && giftsToGive() ? `<a class="pnote" href="#/ba-me/qua"><span class="prow-ico tint-gold">${icon('gift', 18)}</span>
    <span class="prow-t"><b>${t('gfReached')}: ${giftsToGive()}</b><small>${t('gfSub')}</small></span><span class="pnote-go">${t('gfGive')}</span></a>` : ''}
  ${group(t('pAbout', { name: kidName() }), [
    row({ href: '#/ba-me/tien-do', ico: 'chart', tint: 'blue', title: t('pProgress'), sub: t('pProgressSub') }),
    row({ href: '#/ba-me/thi', ico: 'test', tint: 'orange', title: t('pTests'), sub: t('pTestsSub'), badge: pending || '' }),
    row({ href: '#/ba-me/on-them', ico: 'warn', tint: 'red', title: t('pMiss'), sub: t('pMissSub') }),
    ...(isClass() ? [] : [row({ href: '#/ba-me/noi', ico: 'mic', tint: 'purple', title: t('pSpeak'), sub: t('pSpeakSub') })]),
    ...(isClass() ? [] : [row({ href: '#/ba-me/qua', ico: 'gift', tint: 'gold', title: t('gfTitle'), sub: giftRowSub(), badge: giftsToGive() || '' })]),
    ...(fam ? [row({ href: `#/ba-me/be/${cur}`, ico: 'sliders', tint: 'green', title: t('kSetTitle', { name: kidName() }), sub: t('kSetSub') })]
      : [row({ href: '#/ba-me/cai-dat', ico: 'sliders', tint: 'green', title: t('pSettings'), sub: `${limitText()} · ${state.lang === 'vi' ? 'Tiếng Việt' : 'English'}` }),
        row({ href: `#/be/${cur}`, ico: 'user', tint: 'purple', title: t('pProfile'), sub: t('pProfileSub') })]),
  ].join(''))}
  ${fam ? familyGroup() : `${group(t(isClass() ? 'pClassHead' : 'pFamilyHead', { u: esc(acct.user.username) }), [
    ...(acct.user?.student ? [] : [row({ href: isClass() ? '#/ba-me/hoc-sinh' : '#/ba-me/gia-dinh', ico: 'kids', tint: 'grey', title: t(isClass() ? 'pStudents' : 'pKids'), sub: t(isClass() ? 'pStudentsSub' : 'pKidsSub', { n: acct.kids.length }) })]),
    testsRow(),
    row({ href: '#/ba-me/gia-dinh/tai-khoan', ico: 'key', tint: 'grey', title: t('pAccount'), sub: t('pAccountSub') }),
    row({ href: '#/ba-me/gia-dinh/ung-dung', ico: 'phone', tint: 'grey', title: t('pApp'), sub: t('pAppSub') }),
  ].join(''))}`}
  ${adminGroup()}
  <p class="pfoot">${syncLine()} · ${offlineText()}</p>
  </div>`;
  bindHub(H, cur);
  // the machine's suggestion for this child's speaking level (THIET-KE-BAI-NOI.md section 7), under the day's box
  if (cur != null && !isClass() && !acct.user?.student) {
    bindHints(H.app, () => H.toast(t('slSaved')));
    speakLevels.get([cur]).then(r => {
      const v = r.kids[0], box = $('.ptoday');
      if (v?.hint && box && acct.kidId === cur) box.insertAdjacentHTML('afterend', hintHtml(v, kidName()));
    }).catch(() => {});
  }
}

// ───── B. progress ─────
let allZones = false;
function progressPage(H, tab) {
  const talent = tab === 'nang-khieu';
  const played = Math.round(playToday().ms / 60000);
  const zones = ZONES.filter(z => z.ready);
  // the first 4 zones, plus every zone the child has played in
  const shown = allZones ? zones : zones.filter((z, i) => i < 4 || H.zoneStars(z.id) > 0);
  const zoneRow = z => {
    const ls = levelsOfZone(z.id), st = H.zoneStars(z.id), mx = ls.length * 3;
    const any = ls.some(l => state.stars[l.id] || state.skipped?.[l.id] || state.stats[l.id]);
    return `<details class="pzone"><summary><span class="prow-t"><b>${tr(z.skill)}</b><small>${tr(z.name)}</small></span>
      ${any ? `<span class="pz-bar"><i style="width:${pct(st, mx)}%"></i></span><span class="pz-n">★ ${st}/${mx}</span>` : `<span class="pz-none">${t('pNotPlayed')}</span>`}</summary>
      <table>${ls.map((l, i) => {
        const s = state.stats[l.id];
        return `<tr><td>${z.id}-${i + 1}</td><td>${tr(l.title)}</td><td>${!state.stars[l.id] && state.skipped?.[l.id] ? `⏩ ${t('skipped')}` : H.starRow(state.stars[l.id] || 0)}</td>
          <td class="muted small">${s ? `${s.runs || 0} ${t('attempts')} · ${s.hints || 0} ${t('hintsUsed')}` : t('notStarted')}</td></tr>`;
      }).join('')}</table></details>`;
  };
  const codeStars = zones.reduce((a, z) => a + H.zoneStars(z.id), 0);
  const codeMax = zones.reduce((a, z) => a + levelsOfZone(z.id).length * 3, 0);
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: '#/ba-me', title: t('pProgress'), sub: `${kidName()} · ${tr(gradeName(state.grade ?? 2)).toLowerCase()}` })}
  <div class="ptabs" role="tablist"><a role="tab" aria-selected="${!talent}" class="${talent ? '' : 'on'}" href="#/ba-me/tien-do">${t('pTabLearn')}</a>
    <a role="tab" aria-selected="${talent}" class="${talent ? 'on' : ''}" href="#/ba-me/tien-do/nang-khieu">${t('pTabTalent')}</a></div>
  ${talent ? `<section class="pgroup"><h2 class="split">${t('pCoding')}<span>★ ${codeStars} / ${codeMax}</span></h2>
    <div class="plist">${shown.map(zoneRow).join('')}
    ${shown.length < zones.length || allZones ? `<button class="pmore" data-act="allzones">${allZones ? t('pFewerZones') : t('pAllZones', { n: zones.length })} ${icon('down', 14)}</button>` : ''}
    ${ZONES.filter(z => !z.ready).map(z => `<div class="pzone soon"><span class="prow-t"><b>${tr(z.skill)}</b><small>${tr(z.name)} · ${t('comingSoon')}</small></span></div>`).join('')}</div></section>`
    : `<section class="pgroup school-prog"><div class="plist">${schoolProgressHtml({ starRow: H.starRow }) || `<p class="pempty">${t('comingSoon')}</p>`}</div></section>`}
  <div class="pcard pline">${icon('clock', 22)}<span>${t('pPlayedToday', { m: played })}${state.limit ? ` / ${state.limit + playToday().bonus}` : ''}</span>
    <a href="#/ba-me/cai-dat">${t('pChangeLimit')}</a></div>
  </div>`;
  const more = $('[data-act="allzones"]');
  if (more) more.onclick = () => { allZones = !allZones; sfx.tap(); progressPage(H, tab); };
}

// ───── tests and marking ─────
function testsPage(H) {
  const html = examParentsHtml();
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: '#/ba-me', title: t('pTests'), sub: kidName() })}
  <section class="pgroup ptests"><div class="plist">${html || `<p class="pempty">${t('pNoTests')}</p>`}</div></section></div>`;
  bindExamParents({ ...H.schoolH(), route: H.route });
}

// ───── needs more practice ─────
function missPage(H) {
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: '#/ba-me', title: t('pMiss'), sub: kidName() })}
  <section class="pgroup"><div class="plist pmiss">${H.mistakesHtml()}</div></section></div>`;
}

// ───── English recordings: listen again and mark (THIET-KE-BAI-NOI.md section 3) ─────
// One row per sentence: the sentence with the words the machine heard (green) or not (yellow), ▶, Good / Again.
// 'To listen' = not marked by a grown-up and not passed by the machine. Grouped by lesson and play, newest first.
const waits = r => r.mark == null && r.pass !== 1;
function speakPage(H, arg) {
  const kid = acct.kidId, all = arg === 'tat-ca';
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: '#/ba-me', title: t('pSpeak'), sub: kidName() })}
  <div class="chips rc-tabs"><a class="chip ${all ? '' : 'on'}" href="#/ba-me/noi">${t('rcWait')}</a><a class="chip ${all ? 'on' : ''}" href="#/ba-me/noi/tat-ca">${t('rcAll')}</a></div>
  <p class="pnote-s">${t('rcNote')}</p>
  <div class="rc-list"><p class="pempty">…</p></div></div>`;
  if (kid == null) return;
  let list = [];
  const audio = new Audio();
  const draw = () => {
    const show = list.filter(r => all || waits(r)), box = $('.rc-list');
    if (!box) return;
    if (!show.length) { box.innerHTML = `<p class="pempty">${t(all ? 'rcNoneAll' : 'rcNone')}</p>`; return; }
    const groups = new Map();
    for (const r of show) { const k = `${r.ref}|${r.att}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
    const marked = list.filter(r => r.mark != null).length;
    box.innerHTML = [...groups.values()].map(rs => {
      const l = lessonById(rs[0].ref.replace(/\.\d+$/, '')), ex = state.exams?.[rs[0].ref];
      const day = new Date(rs[0].created).toLocaleDateString(state.lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'numeric' });
      return group(`${esc(l ? tr(l.title) : ex?.name ? `🏰 ${ex.name}` : rs[0].ref)} · ${day}`, rs.sort((a, b) => a.q - b.q).map(r => `<div class="rc-row" data-id="${r.id}">
        <p class="rc-say">${r.words ? r.words.map(w => `<span class="${w.ok ? 'rc-ok' : 'rc-weak'}">${esc(w.w)}</span>`).join(' ') : esc(r.say || '')}</p>
        ${r.heard != null ? `<p class="rc-raw">🎧 ${t('rcRaw')} <b lang="en">"${esc(String(r.heard).trim() || '…')}"</b></p>` : ''}
        <small class="rc-meta">${r.words ? t('rcMachine', { v: t(r.pass ? 'rcPass' : 'rcNotPass') }) : t('rcNoAsr')}${r.tries > 1 ? ` · ${t('rcTries', { n: r.tries })}` : ''}</small>
        <div class="rc-acts"><button class="pbtn" data-play="${r.id}" aria-label="▶">▶</button>
          <button class="pbtn ${r.mark === 1 ? 'primary' : ''}" data-mark="1">✅ ${t('rcGood')}</button>
          <button class="pbtn ${r.mark === 0 ? 'primary' : ''}" data-mark="0">🔁 ${t('rcAgain')}</button></div></div>`).join(''));
    }).join('') + (marked ? `<button class="pbtn rc-clear" data-act="clear">${t('rcClear', { n: marked })}</button>` : '');
  };
  recordings.list(kid).then(r => { list = r.list || []; draw(); })
    .catch(() => { const box = $('.rc-list'); if (box) box.innerHTML = `<p class="pempty">${t('rcErr')}</p>`; });
  H.app.onclick = async e => {
    const p = e.target.closest('[data-play]');
    if (p) { sfx.tap(); audio.src = `/api/audio/${p.dataset.play}`; audio.play().catch(() => {}); return; }
    const m = e.target.closest('[data-mark]');
    if (m) {
      const r = list.find(x => x.id === m.closest('.rc-row').dataset.id); if (!r) return;
      const want = r.mark === +m.dataset.mark ? null : +m.dataset.mark;   // a second tap takes the mark back
      sfx.tap();
      try { await recordings.mark(r.id, want); r.mark = want; draw(); } catch (err) { H.toast(H.errText ? H.errText(err) : t('rcErr')); }
      return;
    }
    if (e.target.closest('[data-act="clear"]')) {
      if (!(await ask(t('rcClearAsk')))) return;
      for (const r of list.filter(x => x.mark != null)) { try { await recordings.drop(r.id); list = list.filter(x => x !== r); } catch { /* kept for next time */ } }
      draw();
    }
  };
}

// ───── C. settings ─────
// The child's settings in groups: 'hoc' (time, study, speaking level), 'am-thanh' (voices, sounds), 'giao-dien' (look).
// They change the child loaded on this device (state): a family's corner loads the child it shows first.
export function kidTabHtml(tab, { speak = true } = {}) {
  const played = Math.round(playToday().ms / 60000);
  if (tab === 'hoc') return `<section class="pgroup"><h2>${t('pGTime')}</h2><div class="plist pad">
    <div class="pset-h"><b>${t('dailyLimit')}</b><small>${t('pTodayMin', { m: played })}</small></div>
    <div class="plimit" role="radiogroup" aria-label="${t('dailyLimit')}">${[0, 15, 20, 30, 45, 60].map(m => `<button role="radio" aria-checked="${state.limit === m}" class="${state.limit === m ? 'on' : ''}" data-limit="${m}">${m ? m : t('pLimitOff')}</button>`).join('')}</div>
    <small class="pnote-s">${t('pLimitNote')}</small></div></section>
  ${group(t('pGStudy'), `<label class="pset col"><b>${t('enUnit')}</b>${sel('s-unit', [[0, t('allUnits')], ...UNITS.map(u => [u.n, `Unit ${u.n} · ${tr(u.topic)}`])], state.enUnit)}</label>
    ${swRow('s-examstop', state.examStop !== false, t('examStopSet'), t('pExamStopSub'))}
    ${swRow('s-unlock', state.unlockAll, t('unlockAll'), t('pUnlockSub'))}`)}
  ${speak ? `<section class="pgroup"><h2>🎤 ${t('slTitle')}</h2><div class="plist pad kset-speak"><p class="pempty">…</p></div></section>` : ''}`;
  if (tab === 'am-thanh') return group(t('pGSound'), `${swRow('s-voice', state.voice, t('voiceOn'), hasVoice() ? '' : `<span class="warn-t">${t('noVoice')}</span>`)}${swRow('s-sound', state.sound, t('soundOn'))}
    ${['vi', 'en'].map(voiceBox).join('')}<small class="pnote-s">${t('pVoiceNote')}</small>`);
  if (tab === 'giao-dien') return group(t('pGShow'), `<label class="pset col"><b>${t('look')}</b>${sel('s-theme', [['auto', t('lookAuto')], ...THEMES.map(th => [th.id, tr(th.name)])], state.theme)}</label>
    <label class="pset col"><b>${t('modeLabel')}</b>${sel('s-mode', [['light', t('modeLight')], ['dark', t('modeDark')], ['auto', t('modeAuto')]], state.mode || 'light')}</label>
    ${swRow('s-board', !state.boardOff, t('pBoard'), t('pBoardSub'))}`);
  return '';
}
// saved at once; route() redraws through the router, so the look follows at once
export function bindKidTab(H, kidId = null) {
  const keepY = fn => { const y = window.scrollY; fn(); save(); H.toast(t('kSaved')); H.route(); window.scrollTo(0, y); };
  $$('[data-limit]').forEach(b => b.onclick = () => { sfx.tap(); keepY(() => { state.limit = +b.dataset.limit; }); });
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = e => keepY(() => fn(e.target)); };
  on('s-unit', el => state.enUnit = +el.value);
  on('s-examstop', el => state.examStop = el.checked);
  on('s-unlock', el => state.unlockAll = el.checked);
  on('s-voice', el => state.voice = el.checked);
  on('s-sound', el => state.sound = el.checked);
  on('s-theme', el => state.theme = el.value);
  on('s-mode', el => state.mode = el.value);
  on('s-board', el => state.boardOff = !el.checked);
  if ($('.pvoice')) bindVoices(H);
  const sp = $('.kset-speak');
  if (sp && kidId != null) speakBox(H, sp, kidId);
}
// the child's speaking level (THIET-KE-BAI-NOI.md section 7): the level picker, saved at once, and the machine's suggestion
function speakBox(H, box, kidId) {
  const draw = v => {
    if (!document.body.contains(box)) return;
    box.innerHTML = `${pickerHtml('kid', v.level ? { level: v.level, pct: v.pct } : null, v.inherit)}
      <small class="pnote-s">${t('slNote')}${byLine(v) ? ` ${byLine(v)}.` : ''}</small>${hintHtml(v, kidName())}`;
  };
  bindPickers(box, (k, lv) => speakLevels.set(kidId, lv.level, lv.pct).then(v => { draw(v); H.toast(t('slSaved')); }, e => H.toast(H.errText(e))));
  bindHints(box, v => { draw(v); H.toast(t('slSaved')); });
  speakLevels.get([kidId]).then(r => { if (r.kids[0]) draw(r.kids[0]); else box.innerHTML = `<p class="pempty">${t('slNoKid')}</p>`; })
    .catch(e => { box.innerHTML = `<p class="pempty">${esc(H.errText(e))}</p>`; });
}
// a student's own account (and the old page): all the settings on one page
function settingsPage(H) {
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: '#/ba-me', title: t('pSettings'), sub: t('pOnlyFor', { name: kidName() }) })}
  ${viewGroup()}
  ${kidTabHtml('hoc', { speak: false })}${kidTabHtml('am-thanh')}${kidTabHtml('giao-dien')}
  </div>`;
  bindKidTab(H);
  bindView(H);
}

// one language's voice: which voice, how fast, and a button to hear it
const rateTxt = x => `${(+x).toFixed(2).replace(/0$/, '').replace('.', ',')}×`;
function voiceBox(lang) {
  const p = speechPref(lang), list = voiceList(lang), name = t(lang === 'vi' ? 'pLangVi' : 'pLangEn');
  const nat = onlineVoice(lang), best = list[0] ? ` (${list[0].name})` : '';
  // '' = the natural voice when the server has one, else the device's best; 'server' was the old name of the same
  const opts = nat
    ? [['', `⭐ ${t('pVoiceOnline', { name: nat })}`], ['device', `📱 ${t('pVoiceDevice')}${best}`], ...list.map(v => [v.name, `${v.name} · ${v.lang}`])]
    : [['', `⭐ ${t('pVoiceBest')}${best}`], ...list.map(v => [v.name, `${v.name} · ${v.lang}`]), ...(serverVoice() ? [['server', `🖥️ ${t('pVoiceServer')}`]] : [])];
  if (nat && p.voice === 'server') p.voice = '';
  return `<div class="pset col pvoice" data-lang="${lang}"><b>${t(lang === 'vi' ? 'pVoiceVi' : 'pVoiceEn')}</b>
    ${list.length || serverVoice() ? '' : `<small class="warn-t">${t('pVoiceNone', { lang: name })}</small>`}
    <select data-vsel aria-label="${t(lang === 'vi' ? 'pVoiceVi' : 'pVoiceEn')}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === (p.voice || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <div class="pvoice-rate"><span>${t('pRate')}</span>
      <button type="button" class="pbtn pvoice-step" data-vstep="-1" aria-label="${t('pRateSlow')}">−</button>
      <b data-vrate-v>${rateTxt(p.rate || 1)}</b>
      <button type="button" class="pbtn pvoice-step" data-vstep="1" aria-label="${t('pRateFast')}">+</button>
      <button type="button" class="pbtn" data-vtry>▶ ${t('pVoiceTry')}</button></div></div>`;
}
const voicePage = () => /^#\/ba-me\/(cai-dat|be\/\d+\/am-thanh)$/.test(location.hash);
function bindVoices(H) {
  $$('.pvoice').forEach(box => {
    const lang = box.dataset.lang, test = () => (lang === 'vi' ? speakVi(t('pVoiceTryVi'), { force: true }) : speakEn(t('pVoiceTryEn'), { force: true }));
    $('[data-vsel]', box).onchange = e => { setSpeechPref(lang, { voice: e.target.value }); test(); };
    // − / + in steps of 0.05 (a slider was too coarse); the test sentence plays a moment after the last tap
    let wait;
    $$('[data-vstep]', box).forEach(b => b.onclick = () => {
      const x = Math.round(Math.min(1.4, Math.max(0.6, (speechPref(lang).rate || 1) + 0.05 * +b.dataset.vstep)) * 100) / 100;
      setSpeechPref(lang, { rate: x }); $('[data-vrate-v]', box).textContent = rateTxt(x);
      clearTimeout(wait); wait = setTimeout(test, 600);
    });
    $('[data-vtry]', box).onclick = () => { const none = !voiceList(lang).length && !serverVoice(); if (!test() || none) H.toast(t('pVoiceNone', { lang: t(lang === 'vi' ? 'pLangVi' : 'pLangEn') })); };
  });
  // the server's answer (natural voices or not) may come after the page is drawn
  if (!onlineVoice('vi') && !serverVoice()) serverReady.then(() => { if (onlineVoice('vi') && voicePage()) H.route(); });
  // the voice list often arrives late (Safari, Chrome): draw again once it is there
  if (window.speechSynthesis && !voiceList('vi').length && !voiceList('en').length) {
    const again = () => { window.speechSynthesis.removeEventListener?.('voiceschanged', again); if (voicePage()) H.route(); };
    window.speechSynthesis.addEventListener?.('voiceschanged', again);
  }
}

// ───── D. family, account, app, careful ─────
function familyPage(H) {
  const u = esc(acct.user.username);
  H.app.innerHTML = `<div class="ppage">
  ${head({ back: state.setup ? '#/ba-me' : '#/ai-choi', title: t('pFamily'), sub: t('pFamilySub', { u }) })}
  ${isClass() ? group(t('pStudents'), row({ href: '#/ba-me/hoc-sinh', ico: 'kids', tint: 'grey', title: t('pStudents'), sub: t('pStudentsSub') })) : `<section class="pgroup" id="p-be"><h2>${t('pKids')}</h2><div class="plist">
    ${acct.kids.map(k => `<a class="prow kid" href="#/be/${k.id}"><span class="kid-av">${art.hero('mini', characterById(k.hero))}</span>
      <span class="prow-t"><b>${esc(k.name)}</b><small>${ageLabel(k.age)} ${t('years')} · ${tr(gradeName(k.grade ?? 2)).toLowerCase()}${k.lock === 'text' ? ` · 🔑 ${t('pHasPw')}` : k.hasPin ? ` · 🔒 ${t('pHasPin')}` : ''}</small></span>
      <span class="prow-go">${icon('next', 16)}</span></a>`).join('')}
    ${acct.user?.student && acct.kids.length ? '' : `<a class="prow add" href="#/be-moi"><span class="kid-av dash">${icon('plus', 18)}</span><b>${t('pAddKid')}</b></a>`}</div>
    <p class="pnote-s">${t('pKidsNote')}</p></section>`}
  <section class="pgroup" id="p-lop"><h2>${t(isClass() ? 'pLinkHead' : 'pJoinHead')}</h2><div class="plist ${isClass() ? '' : 'pad '}plinks"><p class="pempty">…</p></div></section>
  ${group(isClass() ? t('pClassTests') : t('pOwnTests'), testsRow() + (isClass() || isAdmin() ? row({ href: '#/ba-me/chuong-trinh', ico: 'test', tint: 'blue', title: t('ceTitle'), sub: t('ceRowSub') }) : ''))}
  ${adminGroup()}
  ${accountSections(H)}
  ${!state.setup ? '' : `<section class="pgroup danger"><h2>${t('pCareful')}</h2><div class="plist pad">
    <small>${t('pResetNote', { name: kidName() })}</small>
    <button class="pbtn danger" id="reset">${t('pResetBtn', { name: kidName() })}</button></div></section>`}
  </div>`;
  const rs = $('#reset');
  if (rs) rs.onclick = async () => {
    if (!(await ask(t('resetConfirm', { name: state.name })))) return;
    resetProgress();
    try { await resetKidOnServer(); } catch (e) { H.toast(H.errText(e)); }
    H.route();
  };
  bindAccount(H);
  linksBox(H);
}

// the grown-up's name, the account (password, sign out) and the app: the family page and #/ba-me/tai-khoan
const accountSections = H => `  <section class="pgroup" id="p-thong-tin"><h2>${t('pMeHead')}</h2><div class="plist">
    <form class="pset col me-form"><label for="me-name"><b>${t('pMeName')}</b></label>
      <div class="pw-line"><input id="me-name" maxlength="40" autocomplete="name" value="${esc(acct.user.name || '')}" placeholder="${t('pMeNamePh')}"></div>
      <b>${t('pMeGender')}</b>
      <div class="me-g" role="radiogroup">${[['f', isClass() ? 'pMeF_c' : 'pMeF'], ['m', isClass() ? 'pMeM_c' : 'pMeM'], ['', 'pMeNone']].map(([v, k]) =>
        `<label class="me-gi"><input type="radio" name="me-g" value="${v}" ${(acct.user.gender || '') === v ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>
      <div class="pw-line"><small class="muted grow me-prev"></small><button class="pbtn primary">${t('pSave')}</button></div></form></div></section>
  <section class="pgroup" id="p-tai-khoan"><h2>${t('pAccount')}</h2><div class="plist">
    <div class="pset"><b class="grow">${t('pUser')}</b><span class="muted">${esc(acct.user.username)}</span></div>
    <div class="pset"><b class="grow">${t('pSync')}</b><span class="psync">${syncLine()}</span></div>
    <form class="pset col pw-form2"><label for="newpw"><b>${t('changePassword')}</b></label>
      <div class="pw-line"><input id="newpw" type="password" autocomplete="new-password" placeholder="${t('pPwHint')}">
      <button class="pbtn primary">${t('pSave')}</button></div></form>
    <button class="prow plain" data-act="logout">${icon('out', 18)}<b>${t('logout')}</b></button></div></section>
  <section class="pgroup" id="p-ung-dung"><h2>${t('pApp')}</h2><div class="plist">
    <div class="pset"><b class="grow">${t('pOffline')}</b><span class="muted small">${offlineText()}</span></div>
    ${H.install() ? `<button class="prow plain accent" id="install"><b>📲 ${t('install')}</b></button>` : ''}
    <details class="prow-d"><summary><b>${t('aboutTitle')}</b><span class="prow-go">${icon('down', 16)}</span></summary><p>${t('about')}</p></details></div></section>`;
function bindAccount(H) {
  const ins = $('#install'); if (ins) ins.onclick = () => H.install(true);
  $('.pw-form2').onsubmit = async e => {
    e.preventDefault();
    const pw = $('#newpw').value;
    try { if (pw.length < 8) throw { code: 'bad_password' }; await changePassword(pw); $('#newpw').value = ''; H.toast(t('passwordChanged')); }
    catch (err) { H.toast(H.errText(err)); }
  };
  $('[data-act="logout"]').onclick = () => H.requireLogout();
  // the grown-up's name and gender: a preview of the greeting while typing
  const mf = $('.me-form');
  const vals = () => [$('#me-name').value.trim(), mf.querySelector('[name="me-g"]:checked')?.value || ''];
  const prev = () => { const [n, g] = vals(); const keep = { ...acct.user }; Object.assign(acct.user, { name: n, gender: g });
    $('.me-prev').textContent = t('tWelcome', { who: grownTitle(state.lang) }); Object.assign(acct.user, keep); };
  mf.oninput = prev; prev();
  mf.onsubmit = async e => {
    e.preventDefault();
    try { await saveProfile(...vals()); H.toast(t('pMeSaved')); } catch (err) { H.toast(H.errText(err)); }
  };
}
// #/ba-me/tai-khoan: a family's account & app (THIET-KE-GOC-BA-ME.md)
function accountPage(H) {
  H.app.innerHTML = `<div class="ppage">${head({ back: '#/ba-me', title: t('pAcctApp'), sub: esc(acct.user.username) })}
  ${isFamily() ? group('', row({ href: '#/ba-me/huong-dan', ico: 'book', tint: 'blue', title: t('gdTitle'), sub: t('gdRowSub') })) : ''}
  ${viewGroup()}${accountSections(H)}</div>`;
  bindView(H); bindAccount(H);
}

// ───── đợt 3: classes ─────
// The family: which class each kid is in, and a box to join one with the teacher's code.
// The class: its code (for the parents) and the students linked from their families.
const since = at => new Date(at).toLocaleDateString(state.lang === 'vi' ? 'vi-VN' : 'en-GB');
export const kidLinksBox = (H, kid) => linksBox(H, kid);
async function linksBox(H, onlyKid = null) {
  const box = $('.plinks');
  if (!box) return;
  const fail = e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));
  const draw = d => {
    if (!document.body.contains(box)) return;
    if (isClass()) {
      linked.list = d.students;
      box.innerHTML = roomRows({ row });
      return;
    }
    // a family: its children's classes, and joining one with a class code
    {
      const kidName = id => acct.kids.find(k => k.id === id)?.name || '?';
      const links = onlyKid == null ? d.links : d.links.filter(l => l.kid === onlyKid);
      box.innerHTML = `${links.length ? row({ href: '#/ba-me/diem', ico: 'chart', tint: 'blue', title: t('gbMine'), sub: t('gbMineSub') }) : ''}${links.map(l => `<div class="prow"><span class="prow-t"><b>${esc(kidName(l.kid))}</b>
          <small>🏫 ${esc(l.cls)} · ${esc(l.teacherName ? `${{ f: 'cô', m: 'thầy' }[l.teacherGender] || ''} ${l.teacherName}`.trim() : l.teacher || '')} · ${t('pSince', { d: since(l.since) })}</small></span>
          <button class="pbtn" data-l-end="${l.id}">${t('pLeaveClass')}</button></div>`).join('')}
        <form class="pset col pjoin"><b>${t('pJoin')}</b><small>${t('pJoinSub')}</small>
          <div class="pw-line">${acct.kids.length > 1 && onlyKid == null ? sel('j-kid', acct.kids.map(k => [k.id, esc(k.name)]), acct.kidId ?? acct.kids[0]?.id) : ''}
          <input id="j-code" autocomplete="off" placeholder="abcd-1234" maxlength="20" aria-label="${t('pClassCode')}">
          <button class="pbtn primary">${t('pJoinBtn')}</button></div></form>`;
      $('.pjoin', box).onsubmit = async e => {
        e.preventDefault();
        const kid = onlyKid ?? +($('#j-kid', box)?.value ?? acct.kids[0]?.id), code = $('#j-code', box).value.trim();
        if (!code || !kid) return;
        try { draw(await classes.join(kid, code)); H.toast(t('pJoined')); } catch (er) { fail(er); }
      };
    }
    $$('[data-l-end]', box).forEach(b => b.onclick = async () => {
      if (!(await ask(t(isClass() ? 'pUnlinkAsk' : 'pLeaveAsk')))) return;
      try { const r = await classes.leave(+b.dataset.lEnd); draw(isClass() ? { ...d, ...r } : r); } catch (e) { fail(e); }
    });
  };
  try { draw(isClass() ? await classes.mine() : await classes.links()); }
  catch (e) { if (e.code === 'parent') H.route(); else box.innerHTML = `<p class="pempty">${esc(H.errText(e))}</p>`; }
}

// The teacher looks at a linked student's tests and marks the written answers (with the photos)
async function studentPage(H, id) {
  const draw = d => {
    H.app.innerHTML = `<div class="ppage">
    ${head({ back: '#/ba-me/gia-dinh/lop', title: t('pTests'), sub: d ? `🏠 ${esc(d.kid.name)} · ${tr(gradeName(d.kid.grade)).toLowerCase()}` : '' })}
    <section class="pgroup ptests"><div class="plist">${!d ? '<p class="pempty">…</p>' : examParentsHtml(d.exams, d.kid.grade) || `<p class="pempty">${t('pNoTests')}</p>`}</div></section></div>`;
    if (d) bindExamParents({ ...H.schoolH(), route: H.route, errText: H.errText }, document, { exams: d.exams, grade: d.kid.grade,
      onMark: async (exam, body) => { const r = await classes.mark(d.kid.id, { exam, ...body }); draw({ ...d, exams: r.exams }); } });
  };
  draw(null);
  try { draw(await classes.student(+id)); }
  catch (e) { if (e.code === 'parent') H.route(); else { H.toast(H.errText(e)); H.go('#/ba-me/gia-dinh/lop'); } }
}

// ───── E. tests of this account: imported from paper, assigned to the kids ─────
let own = null;   // { tests, used, quota, assigned } of the last look
export function ownTestsPage(H, arg) {
  if (arg === 'nhap') return renderImport(H, null, OWN_AT);
  if (arg) return renderImport(H, arg, OWN_AT);
  const title = isClass() ? t('pClassTests') : t('pOwnTests');
  if (own && own.user !== acct.user.username) own = null;   // another account signed in on this device
  const draw = () => {
    H.app.innerHTML = `<div class="ppage admin-page">
    ${head({ back: isClass() ? '' : state.setup || isFamily() ? '#/ba-me' : '#/ba-me/gia-dinh', title, sub: esc(acct.user.username) })}
    ${own ? `${libraryHtml(own.tests, OWN_AT, own)}${assignedHtml(own.assigned)}` : '<p class="pempty">…</p>'}
    </div>`;
    if (own) bindLibrary(H, load, own.tests);
    H.afterDraw?.(H.app);   // the teacher's Tests tab adds the mixed-test maker under the title
  };
  const load = async () => {
    try {
      const [l, a] = await Promise.all([adminLib.list(true), assign.list()]);
      own = { user: acct.user.username, tests: l.tests, used: l.used, quota: l.quota, assigned: a.assigned };
      if (location.hash.startsWith(R.tests)) draw();
    } catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); }
  };
  draw(); load();
}
