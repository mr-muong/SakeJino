// Admin (Dev) area #/quan-tri: the only place of the admin account (made on the server: server/quan-tri.mjs; it has no kids).
// Overview, waiting approvals, accounts (families, teachers, students, invites), the shared library, system. THIET-KE-QUAN-TRI.md
// Drawn in the adult look of the Parents' Corner (same classes: .ppage .pgroup .plist .prow .pset .pbtn).
import { makeDemo } from './teacher/demo.js';
import { acct, admin, adminLib, shared, startView, changePassword } from './account.js';
import { IMPORT_TEXT, libraryHtml, bindLibrary, renderImport, asksHtml } from './admin-import.js';
import { t, tr } from './i18n.js';
import { pickerHtml, bindPickers } from './speak-ui.js';
import { gradeName } from './school/index.js';
import { icon, head as pageHead, viewGroup, bindView } from './parents.js';
import { sharedAdminHtml, bindSharedAdmin, tplFilterHtml, tplLibHtml } from './shared-tpl.js';
import { renderTplView, playTplLesson } from './admin-tpl.js';
import { renderSeasons } from './admin-season.js';
import { shell } from './adult/shell.js';
import { ask, askText } from './dialog.js';

export const ADMIN_TEXT = {
  ...IMPORT_TEXT,
  aTitle: ['Quản trị', 'Admin'],
  aNavHome: ['Tổng quan', 'Overview'],
  aNavUsers: ['Người dùng', 'Users'], aNavMe: ['Tài khoản', 'Account'],
  // the admin's own account page (same layout as the teacher's: js/teacher/index.js accountPage)
  aMeUser: ['Tên đăng nhập', 'Username'], aMePw: ['Đổi mật khẩu', 'Change password'], aMePwHint: ['Ít nhất 8 ký tự', 'At least 8 characters'],
  aMeSave: ['Lưu', 'Save'], aMePwDone: ['Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.', 'Password changed. Other devices sign in again.'],
  aMeLogout: ['Đăng xuất', 'Sign out'], aMeApp: ['Ứng dụng', 'App'], aMeVersion: ['Phiên bản', 'Version'],
  aNavWait: ['Chờ duyệt', 'To approve'],
  aNavLib: ['Thư viện', 'Library'],
  aNavSys: ['Hệ thống', 'System'],
  aTabFam: ['Gia đình', 'Families'], aTabTeach: ['Giáo viên', 'Teachers'], aTabStud: ['Học sinh', 'Students'], aTabInv: ['Mã mời', 'Invites'],
  aTabTests: ['Đề', 'Tests'], aTabCourse: ['Khung giáo trình', 'Course templates'], aTabFrame: ['Khung sổ điểm', 'Grade-book frames'],
  aColAcct: ['Tài khoản', 'Account'], aColKids: ['Bé', 'Kids'], aColStudents: ['Học sinh', 'Students'], aColName: ['Tên', 'Name'],
  aColTeacher: ['Giáo viên', 'Teacher'], aColRoom: ['Lớp', 'Class'], aColRooms: ['Lớp', 'Classes'], aNoRoom: ['Chưa vào lớp', 'In no class'],
  aGradeN: ['khối {g}', 'grade {g}'], aFGroup: ['Gom theo', 'Group by'], aGByRoom: ['Lớp', 'Class'], aGByTeacher: ['Giáo viên', 'Teacher'], aGNone: ['Không gom', 'No groups'],
  aFSort: ['Xếp theo', 'Sort by'], aSortName: ['Tên', 'Name'], aSortSeen: ['Vào gần đây', 'Last seen'], aSortNew: ['Mới tạo', 'Newest'],
  aSOnline: ['Đang online', 'Online now'], aSWeek: ['Có vào trong 7 ngày', 'Active in 7 days'], aSIdle: ['Hơn 30 ngày không vào', 'Away over 30 days'],
  aSNever: ['Chưa vào lần nào', 'Never signed in'], aSLocked: ['Đang khóa', 'Locked'],
  aSearchStud: ['Tài khoản, tên, giáo viên, lớp', 'Account, name, teacher, class'], aSearchAcct: ['Tài khoản, tên bé, lớp', 'Account, kid, class'],
  aShown: ['Đang hiện {n} / {m}.', 'Showing {n} of {m}.'], aClearF: ['Bỏ lọc', 'Clear filters'], aColSeen: ['Lần vào cuối', 'Last seen'], aColState: ['Trạng thái', 'State'],
  aOnlineNow: ['đang online', 'online'], aOffline: ['không online', 'offline'],
  aSearch: ['Tìm', 'Search'], aNoMatch: ['Không có dòng nào khớp.', 'Nothing matches.'], aNoAccts: ['Chưa có tài khoản nào.', 'No accounts yet.'],
  aFAll: ['Tất cả', 'All'], aFGrade: ['Lớp', 'Grade'], aFSubject: ['Môn', 'Subject'], aFTerm: ['Học kì', 'Term'], aFState: ['Trạng thái', 'State'], aFOwner: ['Người tạo', 'Made by'],
  aStShared: ['Dùng chung', 'Shared'], aStAsked: ['Chờ duyệt', 'Waiting'], aStPrivate: ['Riêng của tài khoản', 'Private'], aStHidden: ['Đang ẩn', 'Hidden'],
  aDetail: ['Tài khoản', 'Account'], aInfo: ['Thông tin', 'About'], aKindRow: ['Loại', 'Kind'], aCreated: ['Ngày tạo', 'Created'],
  aDevices: ['{n} máy đang online', '{n} devices online'], aStudentOf: ['học sinh của {u}', 'student of {u}'],
  aKidsH: ['Các bé', 'Kids'], aStudentsH: ['Học sinh', 'Students'], aNoKids: ['Chưa có bé hay học sinh nào.', 'No kids or students yet.'],
  aViewHint: ['"Xem như bé" mở phần chơi đúng như bé thấy, chỉ để xem, không lưu gì.', '"View as kid" opens the kids\' side as the kid sees it, read-only.'],
  aLimits: ['Giới hạn', 'Limits'], aActions: ['Thao tác', 'Actions'], aNoAcct: ['Không tìm thấy tài khoản này.', 'Account not found.'],
  aStatStud: ['Tài khoản học sinh', 'Student accounts'],
  // the overview's server health
  aHealth: ['Tình trạng máy chủ', 'Server health'], aHealthOk: ['mọi thứ ổn', 'all good'], aHealthBad: ['{n} việc cần xem', '{n} to look at'],
  aHVoice: ['Giọng đọc', 'Voice'],
  aHVoiceOk: ['Giọng tự nhiên {vi} / {en} đang đọc', 'Natural voices {vi} / {en} reading'],
  aHVoiceFail: ['Giọng tự nhiên đang lỗi, Piper đọc thay (giọng máy hơn). {e}', 'The natural voice fails, Piper reads instead. {e}'],
  aHVoicePiper: ['Chỉ có giọng dự phòng Piper (chưa có giọng tự nhiên)', 'Only the backup voice Piper'],
  aHVoiceNone: ['Máy chủ không đọc được: trình duyệt tự đọc bằng giọng của máy bé', 'The server cannot read: browsers use their own voice'],
  aHScanDown: ['không trả lời: Ba Mẹ / cô không nhập đề từ ảnh được', 'not answering: tests cannot be read from photos'],
  aHBackupAt: ['mới nhất {d} · {n} bản', 'newest {d} · {n} copies'],
  aHStarted: ['chạy từ {d}', 'up since {d}'],
  // storage tab
  aTabDisk: ['Dung lượng', 'Storage'], aDkSee: ['xem dung lượng', 'see storage'],
  aDkMeasuring: ['Đang đo dung lượng các thư mục (vài giây)…', 'Measuring the folders (a few seconds)…'],
  aDkDisk: ['Ổ đĩa', 'Disk'], aDkAt: ['đo lúc {d}', 'measured {d}'], aDkFresh: ['Đo lại', 'Measure again'],
  aDkSite: ['SakeJino', 'SakeJino'], aDkOther: ['Khác', 'Other'], aDkFree: ['Còn trống', 'Free'],
  aDkSiteSub: ['SakeJino dùng {n} tất cả. Kết quả đo giữ 10 phút; bấm "Đo lại" để đo mới.', 'SakeJino uses {n} in all. A measure is kept 10 minutes.'],
  aDkUser: ['Dữ liệu người dùng', 'User data'], aDkVoice: ['Giọng đọc', 'Voice'], aDkBackup: ['Sao lưu', 'Backups'], aDkCode: ['Mã nguồn và trang', 'Code and site'], aDkLogs: ['Nhật ký', 'Logs'],
  aDkFiles: ['{n} tệp', '{n} files'], aDkTests: ['{n} đề', '{n} tests'], aDkPhotos: ['{n} ảnh', '{n} photos'],
  aDkTop: ['Ảnh bài làm theo tài khoản (nhiều nhất)', 'Answer photos by account (most)'],
  aDk_db: ['Cơ sở dữ liệu', 'Database'], aDkF_db: ['dkp.db', 'dkp.db'], aDkS_db: ['tài khoản, tiến độ, điểm, đề, giáo trình', 'accounts, progress, marks, tests, courses'],
  aDk_photos: ['Ảnh bài làm của bé', 'Kids\' answer photos'], aDkF_photos: ['data/photos', 'data/photos'], aDkS_photos: ['tự xóa sau 60 ngày; giới hạn mỗi tài khoản ở tab Mặc định', 'removed after 60 days; per-account limit in Defaults'],
  aDk_libImg: ['Ảnh trong đề thư viện', 'Pictures in library tests'], aDkF_libImg: ['data/library-img', 'data/library-img'],
  aDk_scanTmp: ['Đề đang đọc dở từ ảnh', 'Tests being read from photos'], aDkF_scanTmp: ['data/scan-tmp', 'data/scan-tmp'], aDkS_scanTmp: ['tự xóa khi xong hoặc bỏ dở', 'removed when done or left'],
  aDk_otherData: ['Tệp khác trong data', 'Other files in data'], aDkF_otherData: ['data', 'data'], aDkS_otherData: ['cài đặt và tệp nhỏ', 'settings and small files'],
  aDk_ttsCache: ['Câu đã đọc sẵn', 'Ready-made sentences'], aDkF_ttsCache: ['data/tts-cache', 'data/tts-cache'],
  aDkCacheSub: ['{n} / {max} câu, tự xóa câu cũ · giọng tự nhiên (.mp3) {mp3} · Piper (.wav) {wav}', '{n} / {max} sentences, old ones removed · natural (.mp3) {mp3} · Piper (.wav) {wav}'],
  aDk_piper: ['Chương trình giọng Piper', 'Piper voice program'], aDkF_piper: ['tts', 'tts'], aDkS_piper: ['Python, gói giọng và 2 giọng; cài một lần', 'Python, packages and 2 voices; installed once'],
  aDk_backups: ['Bản sao cơ sở dữ liệu', 'Database copies'], aDkF_backups: ['data/backups', 'data/backups'],
  aDkBackupSub: ['{d} bản hằng ngày (giữ 14) · {m} bản tạo tay (giữ 5)', '{d} daily (keep 14) · {m} manual (keep 5)'],
  aDk_repo: ['Mã nguồn tải từ GitHub', 'Code from GitHub'], aDkF_repo: ['repo', 'repo'],
  aDk_site: ['Trang đang chạy', 'The running site'], aDkF_site: ['site', 'site'],
  aDk_server: ['Máy chủ web', 'Web server'], aDkF_server: ['server', 'server'],
  aDk_logs: ['Nhật ký', 'Logs'], aDkF_logs: ['logs', 'logs'], aDkS_logs: ['cập nhật, tạo giọng', 'updates, voice making'],
  // system
  aTabServer: ['Máy chủ', 'Server'], aTabVoice: ['Giọng đọc', 'Voice'], aTabData: ['Dữ liệu và sao lưu', 'Data and backups'], aTabDefaults: ['Mặc định', 'Defaults'],
  aSecAgo: ['{n} giây trước', '{n} s ago'], aMinAgo: ['{n} phút trước', '{n} min ago'], aHourAgo: ['{n} giờ trước', '{n} h ago'], aDayAgo: ['{n} ngày trước', '{n} days ago'],
  aLogNone: ['(chưa có nhật ký)', '(no log yet)'],
  aSrvVersion: ['Phiên bản đang chạy', 'Running version'], aSrvStarted: ['Máy chủ khởi động lúc', 'Server started'], aSrvNode: ['Node', 'Node'],
  aScanSrv: ['Đọc đề từ ảnh (doc-scan)', 'Paper-test reader (doc-scan)'], aScanNone: ['chưa nối', 'not set up'],
  aScanUp: ['đang chạy ({ms} ms)', 'running ({ms} ms)'], aScanDown: ['không trả lời', 'not answering'],
  aUpdLog: ['Nhật ký cập nhật', 'Update log'], aUpdSub: ['Máy chủ tự lấy bản mới từ GitHub mỗi 2 phút; dòng cuối là lần gần nhất.', 'The server takes new versions from GitHub every 2 minutes; the last line is the latest.'],
  aVoState: ['Tình trạng', 'State'], aVoEngine: ['Giọng trực tuyến', 'Online voice'], aVoOnline: ['Giọng trực tuyến lúc này', 'Online voice now'],
  aVoOnlineOk: ['dùng được', 'working'], aVoOnlineOff: ['không dùng (chỉ Piper)', 'off (Piper only)'],
  aVoResting: ['đang nghỉ tới {t} sau 2 lần lỗi (Piper đọc thay)', 'resting until {t} after 2 failures (Piper reads)'],
  aVoPiper: ['Giọng dự phòng Piper (không cần mạng)', 'Backup voice Piper (offline)'], aVoPiperOk: ['có', 'installed'], aVoPiperNo: ['chưa cài', 'not installed'],
  aVoLastErr: ['Lỗi gần nhất của giọng trực tuyến', 'Last online voice error'],
  aVoCache: ['Câu đã đọc sẵn', 'Texts made'], aVoCacheVal: ['{n} / tối đa {max} · {s}', '{n} / at most {max} · {s}'],
  aVoMade: ['Từ lúc máy chủ chạy', 'Since the server started'], aVoMadeVal: ['đã tạo {n} câu · {w} câu đang chờ', '{n} made · {w} waiting'],
  aVoRetry: ['Dùng lại giọng trực tuyến ngay', 'Use the online voice again now'], aVoRetried: ['Lần đọc tới sẽ thử giọng trực tuyến.', 'The next text tries the online voice.'],
  aVoTry: ['Nghe thử', 'Try it'], aVoTryText: ['Chào các bạn nhỏ! Hôm nay mình cùng học nhé.', 'Hello! Let us learn together today.'],
  aVoTryVi: ['Đọc tiếng Việt', 'Read in Vietnamese'], aVoTryEn: ['Đọc tiếng Anh', 'Read in English'],
  aVoTryOk: ['Đọc bằng {v}, mất {ms} ms (câu đã có sẵn thì nhanh hơn).', 'Read by {v} in {ms} ms (texts made before come faster).'],
  aVoTryFail: ['Không đọc được ({e}).', 'Could not read ({e}).'],
  aVoJob: ['Tạo sẵn giọng cho mọi bài', 'Make every lesson\'s voice ahead'], aVoJobOn: ['đang chạy', 'running'], aVoJobOff: ['không chạy', 'not running'],
  aVoJobSub: ['Đọc trước mọi câu của các bài (giọng trực tuyến) để bé nghe ngay. Chạy lâu, nên chạy lúc ít người dùng; câu đã có thì bỏ qua.',
    'Makes the online voice of every lesson text so kids hear it at once. Takes long; best when few use the site. Texts already made are skipped.'],
  aVoJobLast: ['Ghi nhật ký lần cuối', 'Last log line'], aVoJobErrs: ['Số câu lỗi', 'Texts failed'], aVoJobErrLast: ['Lỗi gần nhất', 'Latest errors'],
  aVoJobStart: ['Bắt đầu tạo', 'Start'], aVoJobStop: ['Dừng', 'Stop'], aVoJobStopAsk: ['Dừng việc tạo giọng? Câu đã tạo vẫn giữ.', 'Stop making voices? What is made stays.'],
  aVoJobNoTool: ['Máy chủ này không có công cụ tạo giọng.', 'This server has no voice tool.'],
  aBackupSub: ['Máy chủ tự sao lưu mỗi ngày và giữ 14 bản; bản "tạo tay" giữ 5 bản gần nhất.', 'The server backs up daily and keeps 14; hand-made ones keep the last 5.'],
  aBackupManual: ['tạo tay', 'by hand'], aBackupNone: ['Chưa có bản sao lưu.', 'No backups yet.'],
  aBackupNow: ['Sao lưu ngay', 'Back up now'], aBackupDone: ['Đã sao lưu.', 'Backed up.'],
  aLockedArea: ['Khu quản trị đang khóa', 'The admin area is locked'], aUnlockArea: ['Mở khóa', 'Unlock'],
  aWaiting: ['Đang chờ duyệt', 'Waiting for you'],
  aWaitNone: ['Không có gì chờ duyệt.', 'Nothing waiting.'],
  aWaitTests: ['{n} đề xin chia sẻ', '{n} tests asking to be shared'],
  aWaitTpls: ['{n} khung mẫu đề xuất', '{n} templates proposed'],
  aStatFam: ['Gia đình', 'Families'],
  aStatCls: ['Giáo viên', 'Teachers'],
  aStatKids: ['Hồ sơ bé / học sinh', 'Kid / student profiles'],
  aStatOnline: ['Đang online', 'Online now'],
  aStatLib: ['Đề trong thư viện', 'Library tests'],
  aServerOk: ['Máy chủ', 'Server'],
  aViewAs: ['Xem như bé', 'View as kid'],
  aOwnAccts: ['Sinh viên có tài khoản riêng ({n})', 'Students with their own account ({n})'],
  aOwnN: ['{n} tài khoản sinh viên', '{n} student accounts'],
  aSub: ['Tài khoản {u}', 'Account {u}'],
  aOnline: ['Đang online', 'Online now'],
  aOnlineNone: ['Chưa có ai trong 2 phút qua.', 'Nobody in the last 2 minutes.'],
  aParentView: ['Ba Mẹ', 'Parent'],
  aParent: ['Ba Mẹ (chưa chọn bé)', 'Parent (no kid yet)'],
  aTeacher: ['Giáo viên (chưa chọn học sinh)', 'Teacher (no student yet)'],
  aAgo: ['{n} giây trước', '{n} s ago'],
  aFamilies: ['Gia đình và lớp học', 'Families and classes'],
  aKidsOf: ['{n}/{max} bé', '{n}/{max} kids'],
  aLastSeen: ['vào lần cuối {d}', 'last seen {d}'],
  aNever: ['chưa vào', 'never'],
  aLocked: ['Đã khóa', 'Locked'],
  aAdminRow: ['quản trị', 'admin'],
  aMax: ['Số bé tối đa', 'Most kids'],
  aMaxDefault: ['Mặc định ({n})', 'Default ({n})'],
  aLock: ['Khóa tài khoản', 'Lock account'],
  aUnlock: ['Mở khóa', 'Unlock'],
  aLockConfirm: ['Khóa "{u}"? Mọi máy của gia đình này bị đăng xuất và không đăng nhập lại được cho tới khi mở khóa.',
    'Lock "{u}"? Every device of this family is signed out and cannot sign in until unlocked.'],
  aDelAcct: ['Xóa tài khoản', 'Delete account'],
  aDelNote: ['Xóa hẳn tài khoản này: hồ sơ các bé, tiến độ, điểm thi, ảnh bài làm, bản thu âm và đề đã nhập. Không lấy lại được. Chỉ muốn tạm ngưng thì dùng "Khóa tài khoản".',
    'Deletes this account for good: child profiles, progress, test marks, photos, recordings and its own tests. This cannot be undone. To stop it for a while, use "Lock account".'],
  aDelAsk: ['Xóa hẳn "{u}" ({n} bé)? Không lấy lại được.\nGõ lại tên đăng nhập để xác nhận:', 'Delete "{u}" ({n} kids) for good? This cannot be undone.\nType the username to confirm:'],
  aDelWrong: ['Tên gõ chưa đúng, chưa xóa gì.', 'The name does not match. Nothing was deleted.'],
  aDelDone: ['Đã xóa tài khoản {u}.', 'Account {u} deleted.'],
  aResetPw: ['Đặt lại mật khẩu', 'Reset password'],
  aResetConfirm: ['Tạo mật khẩu tạm cho "{u}"? Mật khẩu cũ hết dùng được, mọi máy phải đăng nhập lại.',
    'Make a temporary password for "{u}"? The old one stops working and every device signs in again.'],
  aTempPw: ['Mật khẩu tạm của {u}', 'Temporary password for {u}'],
  aTempPwNote: ['Chỉ hiện lần này. Gửi cho Ba Mẹ qua tin nhắn riêng và nhắc đổi lại trong Góc Ba Mẹ → Gia đình.',
    'Shown only now. Send it to the parent privately and ask them to change it in Parents\' Corner → Family.'],
  aCopy: ['Chép', 'Copy'],
  aCopied: ['Đã chép.', 'Copied.'],
  aInvites: ['Mã mời', 'Invite codes'],
  aNewInvite: ['Tạo mã mời mới', 'New invite code'],
  aUses: ['Số lần dùng', 'Uses'],
  aDays: ['Hết hạn sau (ngày, 0 = không hạn)', 'Expires after (days, 0 = never)'],
  aNote: ['Ghi chú (ví dụ: nhà bé Na)', 'Note (e.g. Na\'s family)'],
  aMake: ['Tạo mã', 'Make code'],
  aRevoke: ['Thu hồi', 'Revoke'],
  aRevokeConfirm: ['Thu hồi mã {c}? Mã không dùng được nữa (gia đình đã đăng ký vẫn giữ nguyên).', 'Revoke {c}? It stops working (families already signed up keep their account).'],
  aInvOpen: ['còn dùng được', 'open'], aInvUsed: ['đã dùng hết', 'used up'], aInvExpired: ['hết hạn', 'expired'], aInvRevoked: ['đã thu hồi', 'revoked'],
  aUsed: ['đã dùng {u}/{m}', 'used {u}/{m}'],
  aUntil: ['hạn {d}', 'until {d}'],
  aNoInvites: ['Chưa có mã mời nào.', 'No invite codes yet.'],
  aLegacy: ['Mã mời chung cũ (trong config.json)', 'Old shared invite code (config.json)'],
  aLegacySub: ['Tắt đi để chỉ còn đăng ký bằng mã mời tạo ở đây.', 'Turn it off so only codes made here can sign up.'],
  aSettings: ['Mặc định', 'Defaults'],
  aDefMax: ['Số bé tối đa của mỗi gia đình', 'Most kids per family'],
  aDefMaxSub: ['Áp dụng cho gia đình chưa đặt riêng', 'For families without their own limit'],
  aServer: ['Máy chủ', 'Server'],
  aVoice: ['Giọng đọc của máy chủ', 'Server voice'],
  aVoiceOn: ['đang chạy', 'running'], aVoiceOff: ['chưa cài', 'not installed'],
  aDb: ['Dữ liệu', 'Data'],
  aPhotos: ['Ảnh bài làm', 'Answer photos'],
  aAudio: ['Bản ghi bài nói', 'Speaking recordings'], aAsr: ['Nghe bài nói (Whisper)', 'Speech recognition (Whisper)'], aAsrOff: ['chưa cài', 'not installed'],
  aPhotoMB: ['Chỗ lưu ảnh bài làm mỗi tài khoản', 'Answer photo room per account'],
  aPhotoSub: ['Ảnh tự xóa sau 60 ngày; mỗi đề giữ ảnh của 3 lần làm gần nhất.', 'Photos go after 60 days; each test keeps the last 3 attempts.'],
  aBackups: ['Sao lưu', 'Backups'],
  aTemplates: ['Khung mẫu máy chủ đọc được', 'Ready-made courses found'],
  aBackupsVal: ['{n} bản, mới nhất {d}', '{n} copies, newest {d}'],
  aDisk: ['Ổ đĩa còn trống', 'Disk free'],
  aSaved: ['Đã lưu.', 'Saved.'],

  // đợt 2: classes and pages per day
  aClassRow: ['lớp học', 'class'],
  aMaxClass: ['Số học sinh tối đa', 'Most students'],
  aStudentsOf: ['{n}/{max} học sinh', '{n}/{max} students'],
  aKind: ['Mã cho', 'Code for'], aKindFamily: ['Gia đình', 'A family'], aKindClass: ['Giáo viên (lớp học)', 'A teacher (class)'],
  aInvClass: ['giáo viên', 'teacher'],
  aScan: ['Trang đọc đề mỗi ngày', 'Pages read per day'],
  aDefClass: ['Số học sinh tối đa của mỗi lớp', 'Most students per class'],
  aScanFamily: ['Trang đọc đề mỗi ngày của gia đình', 'Pages per day for a family'],
  aScanClass: ['Trang đọc đề mỗi ngày của lớp', 'Pages per day for a class'],
  aScanSub: ['Máy chủ đọc mỗi trang mất 20–30 giây. 0 = không cho đọc (vẫn soạn tay được).', 'Each page takes the server 20–30 s. 0 = no reading (typing in still works).'],
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const day = ms => (ms ? new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const when = ms => (ms ? new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : t('aNever'));
const size = b => (b == null ? '—' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${(b / 1e6).toFixed(1)} MB`);
const LOCK = { text: '🔑', pic: '🔒', none: '' };
const SUBJ = { toan: ['Toán', 'Maths'], tv: ['Tiếng Việt', 'Vietnamese'], ta: ['Tiếng Anh', 'English'] };
const tt = pair => (pair ? tr(pair) : '');

let data = null, lib = [], sh = null, timer = null;
const waitingN = () => (data ? (data.shareAsks?.length || 0) + (data.sharedAsks || 0) : 0);

// The admin area (THIET-KE-QUAN-TRI.md). H0: helpers from app.js { app, toast, route, go, errText, requireLogout, modal, closeModal }
// parts: what follows #/quan-tri/ ('', 'duyet', 'nguoi-dung/<tab>', 'tk/<id>', 'thu-vien/<tab>', 'nhap', 'de/<id>', 'mau/<id>', 'he-thong/<tab>', 'tai-khoan')
// the last item is always the grown-up's own account (sign out lives there), as in the teacher area
const NAV = [['', 'home', 'aNavHome'], ['duyet', 'warn', 'aNavWait'], ['nguoi-dung', 'kids', 'aNavUsers'], ['thu-vien', 'book', 'aNavLib'], ['mua', 'trophy', 'aNavSeason'], ['he-thong', 'sliders', 'aNavSys'], ['tai-khoan', 'user', 'aNavMe']];
const OLD = { 'noi-dung': '#/quan-tri/thu-vien', khung: '#/quan-tri/thu-vien/khung-mon', 'cai-dat': '#/quan-tri/he-thong' };
const ACCT_TABS = [['gia-dinh', 'aTabFam'], ['giao-vien', 'aTabTeach'], ['hoc-sinh', 'aTabStud'], ['ma-moi', 'aTabInv']];
const LIB_TABS = [['de', 'aTabTests'], ['khung-mon', 'aTabCourse'], ['khung-so', 'aTabFrame']];
export function renderAdmin(H0, sub = '', arg = '') {
  clearInterval(timer);
  sub = sub || ''; arg = arg || '';
  if (OLD[sub]) { location.replace(OLD[sub]); return; }
  // old links: the user lists were 'tai-khoan/<tab>' before 'tai-khoan' became the admin's own account
  if (sub === 'tai-khoan' && ACCT_TABS.some(([k]) => k === arg)) { location.replace(`#/quan-tri/nguoi-dung/${arg}`); return; }
  if (sub === 'choi') return playTplLesson(H0, arg);   // a lesson of a course template, played as a kid would
  const cur = { tk: 'nguoi-dung', nhap: 'thu-vien', de: 'thu-vien', mau: /~ask$/.test(arg) ? 'duyet' : 'thu-vien' }[sub] ?? sub;
  if (!NAV.some(([k]) => k === cur)) { location.replace('#/quan-tri'); return; }
  const H = shell(H0, '#/quan-tri', NAV.map(([k, ic, l]) => [k, ic, t(l), k === 'duyet' ? waitingN() || '' : '']), cur, t('aTitle'));
  if (sub === 'nhap' || (sub === 'de' && arg)) return renderImport(H, sub === 'de' ? arg : null);
  if (sub === 'mau') return renderTplView(H, arg);
  if (sub === 'mua') return renderSeasons(H, arg);
  const HASH = location.hash.replace(/\/$/, '');
  const here = () => location.hash.replace(/\/$/, '') === HASH;
  const draw = () => {
    H.app.innerHTML = `<div class="ppage admin-page admin-main">${head(sub, arg)}${body(sub, arg)}</div>`;
    bindAll(H, load, sub, arg);
  };
  const load = async () => {
    try {
      const had = data ? waitingN() : -1;
      [data, lib, sh] = await Promise.all([admin.overview(), adminLib.list().then(r => r.tests).catch(() => lib),
        shared.admin().catch(() => sh || { asks: [], shared: [], teachers: [] })]);
      // the System page always; the overview's health list at most once a minute (it asks the machine about the voice job)
      if (sub === 'he-thong' && arg === 'dung-luong') disk = await admin.disk().catch(() => disk);
      if ((sub === 'he-thong' && arg !== 'mac-dinh' && arg !== 'dung-luong') || ((!sub || sub === 'tai-khoan') && Date.now() - sysAt > 60000)) { sys = await admin.system().catch(() => sys); sysAt = Date.now(); }
      if (!here()) return;
      // the number of things waiting sits on the navigation: redraw the frame when it changes
      if ((had === -1 ? 0 : had) !== waitingN()) return renderAdmin(H0, sub, arg);
      draw();
    } catch (e) { if (e.code === 'parent') H.route(); else H.toast(H.errText(e)); }
  };
  if (data && sh) draw(); else H.app.innerHTML = `<div class="ppage admin-page admin-main">${head(sub, arg)}<p class="pempty">…</p></div>`;
  load();
  // 'who is online' stays fresh while the overview is open
  if (!sub) timer = setInterval(() => { if (!here()) clearInterval(timer); else if (!document.hidden && !document.querySelector('.modal')) load(); }, 20000);
}

const TITLE = { '': 'aTitle', duyet: 'aNavWait', 'nguoi-dung': 'aNavUsers', 'thu-vien': 'aNavLib', 'he-thong': 'aNavSys', 'tai-khoan': 'aNavMe', tk: 'aDetail' };
// the page header shared by every grown-up area (parents.js head): back (only below a menu page), title, subtitle
function head(sub, arg) {
  const f = sub === 'tk' && data ? famById(+arg) : null;
  return pageHead({ back: sub === 'tk' ? `#/quan-tri/nguoi-dung/${f ? tabOf(f) : ''}` : '', title: f ? esc(f.username) : t(TITLE[sub] || 'aTitle'),
    sub: f ? kindName(f) : t('aSub', { u: esc(acct.user?.username) }) });
}
// the admin's own account: the same groups and rows as the teacher's account page
function meHtml() {
  const u = acct.user || {};
  const group = (title, inner) => `<section class="pgroup"><h2>${title}</h2><div class="plist">${inner}</div></section>`;
  return group(t('aNavMe'), `<div class="pset"><b class="grow">${t('aMeUser')}</b><span class="muted">${esc(u.username)}</span></div>
      <form class="pset col a-mepw"><label for="a-newpw"><b>${t('aMePw')}</b></label>
      <div class="pw-line"><input id="a-newpw" type="password" autocomplete="new-password" placeholder="${t('aMePwHint')}"><button class="pbtn primary">${t('aMeSave')}</button></div></form>
      <button class="prow plain" data-a="logout">${icon('out', 18)}<b>${t('aMeLogout')}</b></button>`)
    + viewGroup()
    + group(t('aMeApp'), `<div class="pset"><b class="grow">${t('aMeVersion')}</b><span class="muted">${esc(sys?.version || '—')}</span></div>`);
}
const tabsHtml = (base, tabs, cur) => `<div class="ptabs co-tabs a-tabs" role="tablist" style="--n:${tabs.length}">${tabs.map(([k, l]) =>
  `<a role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" href="${base}/${k}">${t(l)}</a>`).join('')}</div>`;

function body(sub, arg) {
  if (!data) return '';
  if (sub === 'duyet') return waitHtml();
  if (sub === 'nguoi-dung') return accountsHtml(ACCT_TABS.some(([k]) => k === arg) ? arg : 'gia-dinh');
  if (sub === 'tai-khoan') return meHtml();
  if (sub === 'tk') return detailHtml(famById(+arg));
  if (sub === 'thu-vien') return libHtml(LIB_TABS.some(([k]) => k === arg) ? arg : 'de');
  if (sub === 'he-thong') return systemHtml(SYS_TABS.some(([k]) => k === arg) ? arg : 'may-chu');
  return overviewHtml();
}

// ── accounts: every account the overview lists, students (own accounts) sit under their teacher ──
const allFams = () => data.families.flatMap(f => [f, ...(f.students || [])]);
const famById = id => allFams().find(f => f.id === id) || null;
const studentsAll = () => data.families.flatMap(f => (f.students || []).map(s => ({ ...s, teacherName: f.username })));
const tabOf = f => (f.role === 'class' ? 'giao-vien' : f.teacher ? 'hoc-sinh' : 'gia-dinh');
const kindName = f => t(f.role === 'class' ? 'aTabTeach' : f.teacher ? 'aTabStud' : 'aTabFam');
const kidsOf = f => f.kids.length + (f.students || []).reduce((n, s) => n + s.kids.length, 0);
function stateCell(f) {
  return f.locked ? `<span class="a-bad">${t('aLocked')}</span>` : f.devices ? `<span class="a-good">● ${t('aOnlineNow')}</span>` : '<span class="muted">—</span>';
}
// filters of the account tabs (kept while the admin moves between tabs and accounts)
const accF = { q: '', state: '', teacher: '', room: '', group: 'room', sort: 'name' };
const DAY = 86400000;
// state of an account for the filter: online now, active in the last 7 days, not seen for 30 days, never signed in, locked
function accState(f, now) {
  if (f.locked) return 'locked';
  if (f.devices) return 'online';
  if (!f.seen) return 'never';
  return now - f.seen <= 7 * DAY ? 'week' : now - f.seen > 30 * DAY ? 'idle' : 'month';
}
const ACC_STATES = [['online', 'aSOnline'], ['week', 'aSWeek'], ['idle', 'aSIdle'], ['never', 'aSNever'], ['locked', 'aSLocked']];
const roomLabel = r => (r ? `${esc(r.name)}${r.grade ? ` <small class="muted">· ${tt(gradeName(r.grade))}</small>` : ''}` : `<span class="muted">${t('aNoRoom')}</span>`);
function accRowsOf(tab) {
  const d = data;
  if (tab === 'gia-dinh') return d.families.filter(f => f.role === 'family');
  if (tab === 'giao-vien') return d.families.filter(f => f.role === 'class');
  return studentsAll();
}
function accList(tab) {
  const now = data.now || Date.now(), q = accF.q.trim().toLowerCase();
  const hay = f => `${f.username} ${f.kids.map(k => k.name).join(' ')} ${f.teacherName || ''} ${f.room?.name || ''} ${(f.rooms || []).map(r => r.name).join(' ')}`.toLowerCase();
  const list = accRowsOf(tab).filter(f => (!accF.state || accState(f, now) === accF.state) && (!q || hay(f).includes(q))
    && (tab !== 'hoc-sinh' || ((!accF.teacher || String(f.teacher) === accF.teacher)
      && (!accF.room || (accF.room === 'none' ? !f.room : String(f.room?.id) === accF.room)))));
  const name = f => (tab === 'hoc-sinh' && f.kids[0]?.name) || f.username;
  const by = { name: (a, b) => name(a).localeCompare(name(b), 'vi'), seen: (a, b) => (b.seen || 0) - (a.seen || 0), created: (a, b) => (b.created || 0) - (a.created || 0) }[accF.sort] || (() => 0);
  return list.sort(by);
}
function accountsHtml(tab) {
  const tabs = tabsHtml('#/quan-tri/nguoi-dung', ACCT_TABS, tab);
  if (!ACCT_TABS.some(([k]) => k === tab) || tab === 'ma-moi') return tabs + invitesHtml();
  const all = accRowsOf(tab), now = data.now || Date.now();
  const sel = (k, label, vals, any = t('aFAll')) => `<label><small>${label}</small><select data-af="${k}">${any === null ? '' : `<option value="">${any}</option>`}${vals.map(([v, l]) =>
    `<option value="${esc(v)}" ${accF[k] === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  // the state filter shows how many accounts each state has
  const cnt = s => all.filter(f => accState(f, now) === s).length;
  const filters = [`<label class="a-fq"><small>${t('aSearch')}</small><input type="search" data-af="q" value="${esc(accF.q)}" placeholder="${t(tab === 'hoc-sinh' ? 'aSearchStud' : 'aSearchAcct')}"></label>`,
    sel('state', t('aFState'), ACC_STATES.map(([v, k]) => [v, `${t(k)} (${cnt(v)})`]))];
  if (tab === 'hoc-sinh') {
    const teachers = data.families.filter(f => f.role === 'class' && (f.students || []).length);
    const rooms = teachers.filter(f => !accF.teacher || String(f.id) === accF.teacher).flatMap(f => (f.rooms || []).map(r => [r.id, teachers.length > 1 && !accF.teacher ? `${esc(r.name)} · ${esc(f.username)}` : esc(r.name)]));
    filters.push(sel('teacher', t('aColTeacher'), teachers.map(f => [f.id, `${esc(f.username)} (${f.students.length})`])),
      sel('room', t('aColRoom'), [...rooms, ['none', t('aNoRoom')]]),
      sel('group', t('aFGroup'), [['room', t('aGByRoom')], ['teacher', t('aGByTeacher')], ['', t('aGNone')]], null));
  }
  filters.push(sel('sort', t('aFSort'), [['name', t('aSortName')], ['seen', t('aSortSeen')], ['created', t('aSortNew')]], null));
  return `${tabs}<section class="pgroup"><h2 class="split">${t(ACCT_TABS.find(([k]) => k === tab)[1])}<span>${all.length}</span></h2>
    ${all.length ? `<div class="a-filters a-accf">${filters.join('')}</div><div data-a="accbox">${accTableHtml(tab)}</div>` : `<div class="plist"><p class="pempty">${t('aNoAccts')}</p></div>`}</section>`;
}
// the table under the filters; students come in groups (class or teacher) with a header line each
function accTableHtml(tab) {
  const list = accList(tab), total = accRowsOf(tab).length;
  const tr2 = f => `<tr data-href="#/quan-tri/tk/${f.id}" class="${f.locked ? 'off' : ''}" tabindex="0">${cellsOf(tab, f).map(c => `<td>${c}</td>`).join('')}</tr>`;
  const seen = f => (f.seen ? when(f.seen) : t('aNever'));
  const heads = {
    'gia-dinh': [t('aColAcct'), t('aColKids'), t('aColSeen'), t('aColState')],
    'giao-vien': [t('aColAcct'), t('aColRooms'), t('aColStudents'), t('aColSeen'), t('aColState')],
    'hoc-sinh': [t('aColAcct'), t('aColName'), accF.group === 'room' ? t('aColTeacher') : t('aColRoom'), t('aColSeen'), t('aColState')],
  }[tab];
  function cellsOf(tb, f) {
    if (tb === 'gia-dinh') return [`<b>${esc(f.username)}</b>`, `${f.kids.length}/${f.maxKids}${f.kids.length ? ` <small class="muted">${f.kids.map(k => esc(k.name)).join(', ')}</small>` : ''}`, seen(f), stateCell(f)];
    if (tb === 'giao-vien') return [`<b>${esc(f.username)}</b>`, (f.rooms || []).length ? `${f.rooms.length} <small class="muted">${f.rooms.map(r => esc(r.name)).join(', ')}</small>` : '<span class="muted">0</span>',
      `${kidsOf(f)}/${f.maxKids}${f.students?.length ? ` <small class="muted">${t('aOwnN', { n: f.students.length })}</small>` : ''}`, seen(f), stateCell(f)];
    const name = f.kids.map(k => esc(k.name)).join(', ') || '—';
    return [`<b>${esc(f.username)}</b>`, name, accF.group === 'room' ? esc(f.teacherName) : roomLabel(f.room), seen(f), stateCell(f)];
  }
  if (!list.length) return `<div class="plist"><p class="pempty">${t('aNoMatch')}</p></div>`;
  let body = '';
  if (tab === 'hoc-sinh' && accF.group) {
    const key = f => (accF.group === 'room' ? `${f.teacher}|${f.room?.id ?? 'none'}` : String(f.teacher));
    const groups = new Map();
    for (const f of list) { const k = key(f); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); }
    // groups in a steady order: teacher name, then class grade and name, students without a class last
    const g0 = rows => rows[0];
    const order = [...groups.values()].sort((a, b) => g0(a).teacherName.localeCompare(g0(b).teacherName, 'vi')
      || (!g0(a).room) - (!g0(b).room) || (g0(a).room?.grade || 0) - (g0(b).room?.grade || 0) || (g0(a).room?.name || '').localeCompare(g0(b).room?.name || '', 'vi'));
    body = order.map(rows => {
      const f = rows[0], on = rows.filter(x => x.devices).length;
      const title = accF.group === 'room' ? `${f.room ? esc(f.room.name) : t('aNoRoom')}${f.room?.grade ? ` · ${tt(gradeName(f.room.grade))}` : ''} <small>· ${esc(f.teacherName)}</small>` : esc(f.teacherName);
      return `<tbody><tr class="a-grp"><th colspan="${heads.length}">${title}<span>${rows.length}${on ? ` · <span class="a-good">● ${on}</span>` : ''}</span></th></tr>${rows.map(tr2).join('')}</tbody>`;
    }).join('');
  } else body = `<tbody>${list.map(tr2).join('')}</tbody>`;
  return `${list.length < total ? `<p class="pnote-s">${t('aShown', { n: list.length, m: total })} <button class="pbtn a-mini" data-a="accclear">${t('aClearF')}</button></p>` : ''}
    <div class="plist ce-tablewrap"><table class="co-table ce-table a-table"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead>${body}</table></div>`;
}
function invitesHtml() {
  const d = data;
  const st = { open: 'aInvOpen', used: 'aInvUsed', expired: 'aInvExpired', revoked: 'aInvRevoked' };
  const invites = d.invites.length ? d.invites.map(i => `<div class="prow ainv ${i.state}">
      <span class="prow-t"><b><code>${esc(i.code)}</code>${i.note ? ` · ${esc(i.note)}` : ''}</b>
        <small>${i.kind === 'class' ? `${t('aInvClass')} · ` : ''}${t(st[i.state])} · ${t('aUsed', { u: i.used, m: i.maxUses })}${i.expires ? ` · ${t('aUntil', { d: day(i.expires) })}` : ''}</small></span>
      ${i.state === 'open' ? `<button class="pbtn" data-a="copy" data-code="${esc(i.code)}">${t('aCopy')}</button>
        <button class="pbtn" data-a="revoke" data-inv="${i.id}" data-code="${esc(i.code)}">${t('aRevoke')}</button>` : ''}</div>`).join('')
    : `<p class="pempty">${t('aNoInvites')}</p>`;
  return `<section class="pgroup"><h2>${t('aNewInvite')}</h2>
    <form class="plist pad ainv-form">
      <label><small>${t('aKind')}</small><select id="inv-kind"><option value="family">${t('aKindFamily')}</option><option value="class">${t('aKindClass')}</option></select></label>
      <div class="a-grid"><label><small>${t('aUses')}</small><input id="inv-uses" type="number" min="1" max="100" value="1"></label>
        <label><small>${t('aDays')}</small><input id="inv-days" type="number" min="0" max="365" value="14"></label></div>
      <label><small>${t('aNote')}</small><input id="inv-note" maxlength="60"></label>
      <button class="pbtn primary">${icon('plus', 16)} ${t('aMake')}</button></form></section>
  <section class="pgroup"><h2 class="split">${t('aInvites')}<span>${d.invites.length}</span></h2><div class="plist">${invites}
      ${d.settings.legacyInvite === null ? '' : `<label class="pset"><span class="prow-t"><b>${t('aLegacy')}</b><small>${t('aLegacySub')}</small></span>
        <input type="checkbox" class="sw" data-a="legacy" role="switch" ${d.settings.legacyInvite ? 'checked' : ''}></label>`}</div></section>`;
}
// one account: what it is, its kids / students (view as a kid), limits and actions
function detailHtml(f) {
  if (!f) return `<div class="plist"><p class="pempty">${t('aNoAcct')}</p></div>`;
  const d = data, isCls = f.role === 'class', isStud = !!f.teacher;
  const teacher = isStud ? d.families.find(x => x.id === f.teacher) : null;
  const info = [
    [t('aKindRow'), `${kindName(f)}${teacher ? ` · ${t('aStudentOf', { u: `<a href="#/quan-tri/tk/${teacher.id}">${esc(teacher.username)}</a>` })}` : ''}`],
    [t('aCreated'), f.created ? day(f.created) : '—'],
    [t('aColSeen'), f.seen ? when(f.seen) : t('aNever')],
    [t('aColState'), f.locked ? `<span class="a-bad">${t('aLocked')}</span>` : f.devices ? `<span class="a-good">${t('aDevices', { n: f.devices })}</span>` : t('aOffline')],
    [t('aPhotos'), size(f.photoBytes)],
  ].map(([k, v]) => `<div class="pset"><b class="grow">${k}</b><span>${v}</span></div>`).join('');
  const studs = f.students || [];
  const kidsSec = `<section class="pgroup"><h2 class="split">${t(isCls ? 'aStudentsH' : 'aKidsH')}<span>${kidsOf(f)}</span></h2><div class="plist">
      ${f.kids.map(k => kidRow(k)).join('')}
      ${studs.map(st => st.kids.map(k => kidRow(k, st.username, st.id)).join('')).join('')}
      ${kidsOf(f) ? '' : `<p class="pempty">${t('aNoKids')}</p>`}</div>${kidsOf(f) ? `<p class="pnote-s">${t('aViewHint')}</p>` : ''}</section>`;
  const opts = (vals, own, def) => [['', t('aMaxDefault', { n: def })], ...vals.map(n => [n, n])]
    .map(([v, l]) => `<option value="${v}" ${String(own ?? '') === String(v) ? 'selected' : ''}>${l}</option>`).join('');
  const limits = isStud ? '' : `<section class="pgroup"><h2>${t('aLimits')}</h2><div class="plist">
      <label class="pset"><span class="prow-t"><b>${t(isCls ? 'aMaxClass' : 'aMax')}</b></span>
        <select data-a="max">${opts([1, 2, 3, 4, 5, 6, 8, 10, 12, 20, 30, 40, 50, 60], f.ownMax, isCls ? d.settings.defaultMaxClass : d.settings.defaultMaxKids)}</select></label>
      <label class="pset"><span class="prow-t"><b>${t('aScan')}</b></span>
        <select data-a="scan">${opts([0, 5, 10, 20, 30, 60, 100, 200], f.ownScan, isCls ? d.settings.scanClass : d.settings.scanFamily)}</select></label></div></section>`;
  return `<div class="a-detail" data-fam="${f.id}">
    <section class="pgroup"><h2>${t('aInfo')}</h2><div class="plist">${info}</div></section>
    ${kidsSec}${limits}
    <section class="pgroup"><h2>${t('aActions')}</h2><div class="plist pad a-btns">
      <button class="pbtn" data-a="lock">${icon('lock', 16)} ${f.locked ? t('aUnlock') : t('aLock')}</button>
      <button class="pbtn" data-a="resetpw">${icon('key', 16)} ${t('aResetPw')}</button>
      ${isCls ? `<button class="pbtn" data-a="demo">📦 ${t('dmMake')}</button>` : ''}</div></section>
    ${f.role === 'family' ? `<section class="pgroup danger"><h2>${t('aDelAcct')}</h2><div class="plist pad"><small>${t('aDelNote')}</small>
      <button class="pbtn danger" data-a="delacct">${t('aDelAcct')}</button></div></section>` : ''}</div>`;
}
// a kid of an account, with 'view as kid'; user / fam: the student's own account (opens its page)
function kidRow(k, user, fam) {
  return `<div class="pset akid"><span class="prow-t"><b>${LOCK[k.lock] ? LOCK[k.lock] + ' ' : ''}${esc(k.name)}</b><small>${tr(gradeName(+k.grade))}${user ? ` · <a href="#/quan-tri/tk/${fam}">${esc(user)}</a>` : ''}</small></span>
    <button class="pbtn" data-a="view" data-kid="${k.id}" data-name="${esc(k.name)}">${icon('eye', 16)} ${t('aViewAs')}</button></div>`;
}

// ── waiting for the admin: tests asking to be shared, proposed shared templates ──
function waitHtml() {
  const tests = asksHtml(data.shareAsks), tpls = sh && sh.asks.length ? sharedAdminHtml(sh, 'asks') : '';
  return tests + tpls || `<section class="pgroup"><div class="plist"><p class="pempty">${t('aWaitNone')}</p></div></section>`;
}

// ── the shared library: tests (filters), course templates, grade-book frames ──
const libF = { q: '', grade: '', subject: '', term: '', state: '', owner: '' };
// filters of the two template tabs (course frames, grade-book frames)
const tplF = { course: { q: '', src: '', grade: '', who: '', group: 'src', sort: 'name' }, frame: { q: '', src: '', grade: '', who: '', group: 'src', sort: 'name' } };
const testState = x => (x.hidden ? 'hidden' : x.share === 'all' || x.share === 'ok' ? 'shared' : x.share === 'asked' ? 'asked' : 'private');
function libList() {
  const q = libF.q.trim().toLowerCase();
  return lib.filter(x => (!libF.grade || String(x.grade) === libF.grade) && (!libF.subject || x.subject === libF.subject)
    && (!libF.term || String(x.term) === libF.term) && (!libF.state || testState(x) === libF.state)
    && (!libF.owner || (x.owner || acct.user?.username) === libF.owner)
    && (!q || `${x.title} ${x.level || ''} ${x.owner || ''}`.toLowerCase().includes(q)));
}
function libHtml(tab) {
  const tabs = tabsHtml('#/quan-tri/thu-vien', LIB_TABS, tab);
  if (tab !== 'de') {
    if (!sh) return tabs;
    const kind = tab === 'khung-mon' ? 'course' : 'frame';
    return `${tabs}<section class="pgroup a-libf">${tplFilterHtml(sh, kind, tplF[kind])}</section><div data-a="tplbox" data-k="${kind}">${tplLibHtml(sh, kind, tplF[kind])}</div>`;
  }
  const uniq = a => [...new Set(a)].sort((x, y) => (x > y ? 1 : -1));
  const sel = (k, label, vals) => `<label><small>${label}</small><select data-f="${k}"><option value="">${t('aFAll')}</option>${vals.map(([v, l]) =>
    `<option value="${esc(v)}" ${libF[k] === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const filters = `<div class="a-filters">
    <label class="a-fq"><small>${t('aSearch')}</small><input type="search" data-f="q" value="${esc(libF.q)}"></label>
    ${sel('grade', t('aFGrade'), uniq(lib.map(x => x.grade)).map(g => [g, g]))}
    ${sel('subject', t('aFSubject'), uniq(lib.map(x => x.subject)).map(s => [s, tt(SUBJ[s]) || s]))}
    ${sel('term', t('aFTerm'), uniq(lib.map(x => x.term)).map(s => [s, s]))}
    ${sel('state', t('aFState'), [['shared', t('aStShared')], ['asked', t('aStAsked')], ['private', t('aStPrivate')], ['hidden', t('aStHidden')]])}
    ${sel('owner', t('aFOwner'), uniq(lib.map(x => x.owner || acct.user?.username)).map(o => [o, o]))}</div>`;
  return `${tabs}<section class="pgroup a-libf">${filters}</section><div data-a="libbox">${libraryHtml(libList())}</div>`;
}

// ── overview ──
function overviewHtml() {
  const d = data, s = d.server || {};
  const stat = (n, label, href = '') => `<${href ? `a href="${href}"` : 'div'} class="co-card a-stat"><b>${n}</b><small>${label}</small></${href ? 'a' : 'div'}>`;
  const fams = d.families.filter(f => f.role === 'family'), teachers = d.families.filter(f => f.role === 'class');
  const kidsN = d.families.reduce((n, f) => n + kidsOf(f), 0);
  const asks = d.shareAsks?.length || 0, tpls = d.sharedAsks || 0;
  const ago = ms => t('aAgo', { n: Math.max(0, Math.round((d.now - ms) / 1000)) });
  const online = d.online.length ? d.online.map(o => `<div class="prow"><span class="prow-ico tint-green">${icon(o.kid ? 'user' : 'kids', 18)}</span>
      <span class="prow-t"><b>${o.kid ? esc(o.kid) : o.parentView ? t('aParentView') : o.role === 'class' ? t('aTeacher') : t('aParent')} · <span class="muted">${esc(o.family)}</span></b>
      <small>${esc(o.place || '—')}</small></span><small class="muted">${ago(o.seen)}</small></div>`).join('')
    : `<p class="pempty">${t('aOnlineNone')}</p>`;
  const wait = (text, href) => `<a class="prow" href="${href}"><span class="prow-ico tint-orange">${icon('warn', 18)}</span><span class="prow-t"><b>${text}</b></span><span class="prow-go">${icon('next', 16)}</span></a>`;
  return `<div class="co-cards a-stats">${stat(fams.length, t('aStatFam'), '#/quan-tri/nguoi-dung/gia-dinh')}${stat(teachers.length, t('aStatCls'), '#/quan-tri/nguoi-dung/giao-vien')}
      ${stat(studentsAll().length, t('aStatStud'), '#/quan-tri/nguoi-dung/hoc-sinh')}${stat(kidsN, t('aStatKids'))}
      ${stat(d.online.length, t('aStatOnline'))}${stat(lib.length, t('aStatLib'), '#/quan-tri/thu-vien')}</div>
    <section class="pgroup"><h2 class="split">${t('aWaiting')}<span>${asks + tpls}</span></h2><div class="plist">
      ${asks + tpls ? `${asks ? wait(t('aWaitTests', { n: asks }), '#/quan-tri/duyet') : ''}${tpls ? wait(t('aWaitTpls', { n: tpls }), '#/quan-tri/duyet') : ''}` : `<p class="pempty">${t('aWaitNone')}</p>`}</div></section>
    <section class="pgroup"><h2 class="split">${t('aOnline')}<span>${d.online.length}</span></h2><div class="plist">${online}</div></section>
    ${healthHtml(s)}`;
}
// The overview's server health: one line per part, green / orange / red, each opening its tab of the System page
function healthHtml(s) {
  const rows = [];
  const add = (lvl, title, sub, tab) => rows.push({ lvl, html: `<a class="prow" href="#/quan-tri/he-thong/${tab}"><span class="prow-ico tint-${{ ok: 'green', warn: 'orange', bad: 'red', off: 'grey' }[lvl]}">${icon(lvl === 'ok' ? 'shield' : 'warn', 18)}</span>
    <span class="prow-t"><b>${title}</b><small>${sub}</small></span><span class="prow-go">${icon('next', 16)}</span></a>` });
  const v = sys?.voice, sc = sys?.scan;
  // the voice: is the natural (online) voice reading, or the backup Piper?
  if (!v) add(s.tts ? 'ok' : 'bad', t('aHVoice'), s.tts ? t('aVoiceOn') : t('aVoiceOff'), 'giong-doc');
  else if (!v.ok) add('bad', t('aHVoice'), t('aHVoiceNone'), 'giong-doc');
  else if (!v.engine) add('warn', t('aHVoice'), t('aHVoicePiper'), 'giong-doc');
  else if (v.restUntil || v.fails) add('warn', t('aHVoice'), t('aHVoiceFail', { e: esc((v.lastError || '').slice(0, 90)) }), 'giong-doc');
  else add('ok', t('aHVoice'), t('aHVoiceOk', { vi: esc(v.voices?.vi), en: esc(v.voices?.en) }), 'giong-doc');
  if (v?.job?.running) add('ok', t('aVoJob'), t('aVoJobOn'), 'giong-doc');
  // the paper-test reader
  if (sc) add(!sc.configured ? 'off' : sc.up ? 'ok' : 'bad', t('aScanSrv'), !sc.configured ? t('aScanNone') : sc.up ? t('aScanUp', { ms: sc.ms }) : t('aHScanDown'), 'may-chu');
  // backups: the newest should be from today or yesterday
  const newest = sys?.data?.backups?.[0]?.at;
  const days = newest ? Math.floor((Date.now() - newest) / 86400000) : null;
  add(newest == null ? (s.backups ? 'ok' : 'bad') : days <= 1 ? 'ok' : 'bad', t('aBackups'), newest ? t('aHBackupAt', { d: when(newest), n: sys.data.backups.length }) : s.backups != null ? t('aBackupsVal', { n: s.backups, d: s.lastBackup }) : t('aBackupNone'), 'du-lieu');
  // the disk
  if (s.diskFree != null) add(s.diskFree < 2e9 ? 'bad' : s.diskFree < 10e9 ? 'warn' : 'ok', t('aDisk'), `${size(s.diskFree)} / ${size(s.diskSize)}`, 'dung-luong');
  if (sys?.version) add('ok', t('aSrvVersion'), `${esc(sys.version)}${sys.started ? ` · ${t('aHStarted', { d: when(sys.started) })}` : ''}`, 'may-chu');
  const bad = rows.filter(r => r.lvl === 'bad' || r.lvl === 'warn').length;
  return `<section class="pgroup"><h2 class="split">${t('aHealth')}<span class="${bad ? 'a-bad' : 'a-good'}">${bad ? t('aHealthBad', { n: bad }) : t('aHealthOk')}</span></h2>
    <div class="plist">${rows.map(r => r.html).join('')}</div></section>`;
}

// ── system: defaults and the server ──
// ── system (THIET-KE-QUAN-TRI.md): the server, its voice, data and backups, defaults ──
const SYS_TABS = [['may-chu', 'aTabServer'], ['giong-doc', 'aTabVoice'], ['du-lieu', 'aTabData'], ['dung-luong', 'aTabDisk'], ['mac-dinh', 'aTabDefaults']];
let sys = null, sysAt = 0;   // GET /api/admin/system, and when
let disk = null;             // GET /api/admin/system/disk (the server keeps a measure 10 minutes)
const ago = ms => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 90 ? t('aSecAgo', { n: s }) : s < 5400 ? t('aMinAgo', { n: Math.round(s / 60) }) : s < 129600 ? t('aHourAgo', { n: Math.round(s / 3600) }) : t('aDayAgo', { n: Math.round(s / 86400) }); };
const row2 = (k, v, cls = '') => `<div class="pset"><b class="grow">${k}</b><span class="${cls}">${v}</span></div>`;
const logBox = lines => (lines.length ? `<pre class="a-log">${lines.map(esc).join('\n')}</pre>` : `<p class="pempty">${t('aLogNone')}</p>`);
function systemHtml(tab) {
  const tabs = tabsHtml('#/quan-tri/he-thong', SYS_TABS, tab);
  if (tab === 'mac-dinh') return tabs + defaultsHtml();
  if (tab === 'dung-luong') return tabs + diskHtml();
  if (!sys) return `${tabs}<p class="pempty">…</p>`;
  const v = sys.voice || {}, sc = sys.scan || {}, dd = sys.data || {}, s = data.server || {};
  if (tab === 'giong-doc') {
    const job = v.job || {}, c = v.cache || {};
    const online = !v.engine ? `<span class="a-bad">${t('aVoOnlineOff')}</span>` : v.restUntil ? `<span class="a-bad">${t('aVoResting', { t: new Date(v.restUntil).toLocaleTimeString('vi-VN') })}</span>` : `<span class="a-good">${t('aVoOnlineOk')}</span>`;
    return `${tabs}<section class="pgroup"><h2>${t('aVoState')}</h2><div class="plist">
      ${row2(t('aVoice'), v.ok ? t('aVoiceOn') : t('aVoiceOff'), v.ok ? 'a-good' : 'a-bad')}
      ${row2(t('aVoEngine'), v.engine ? `${esc(v.engine)} · ${esc(v.voices?.vi)} / ${esc(v.voices?.en)}` : '—')}
      ${row2(t('aVoOnline'), online)}
      ${row2(t('aVoPiper'), v.piper ? t('aVoPiperOk') : t('aVoPiperNo'), v.piper ? 'a-good' : 'a-bad')}
      ${v.lastError ? row2(t('aVoLastErr'), `<small>${esc(v.lastError)}</small>`) : ''}
      ${row2(t('aVoCache'), c.files != null ? `${t('aVoCacheVal', { n: c.files, max: c.max, s: size(c.bytes) })} · <a href="#/quan-tri/he-thong/dung-luong">${t('aDkSee')}</a>` : '—')}
      ${row2(t('aVoMade'), t('aVoMadeVal', { n: v.made ?? 0, w: v.waiting ?? 0 }))}</div>
      <div class="a-btns tv-acts">${v.engine ? `<button class="pbtn" data-sys="retry">${icon('reload', 16)} ${t('aVoRetry')}</button>` : ''}</div></section>
    <section class="pgroup"><h2>${t('aVoTry')}</h2><div class="plist pad a-try">
      <input data-a="try-text" maxlength="300" value="${esc(t('aVoTryText'))}">
      <div class="a-btns"><button class="pbtn" data-try="vi">🔊 ${t('aVoTryVi')}</button><button class="pbtn" data-try="en">🔊 ${t('aVoTryEn')}</button></div>
      <p class="pnote-s" data-a="try-out"></p></div></section>
    <section class="pgroup"><h2 class="split">${t('aVoJob')}<span class="${job.running ? 'a-good' : 'muted'}">${job.running ? t('aVoJobOn') : t('aVoJobOff')}</span></h2>
      <p class="pnote-s">${t('aVoJobSub')}</p>
      <div class="plist">${job.log?.at ? row2(t('aVoJobLast'), ago(job.log.at)) : ''}${row2(t('aVoJobErrs'), String(job.errors?.count ?? 0), job.errors?.count ? 'a-bad' : '')}</div>
      ${logBox(job.log?.lines || [])}${job.errors?.lines?.length ? `<b class="a-sub">${t('aVoJobErrLast')}</b>${logBox(job.errors.lines)}` : ''}
      <div class="a-btns tv-acts">${job.running ? `<button class="pbtn" data-sys="stop">${t('aVoJobStop')}</button>`
        : job.canRun ? `<button class="pbtn primary" data-sys="start">${t('aVoJobStart')}</button>` : `<span class="muted">${t('aVoJobNoTool')}</span>`}</div></section>`;
  }
  if (tab === 'du-lieu') {
    const bk = dd.backups || [];
    return `${tabs}<section class="pgroup"><h2>${t('aDb')}</h2><div class="plist">
      ${row2(t('aDb'), size(dd.dbBytes))}
      ${row2(t('aPhotos'), dd.photos != null ? `${dd.photos} · ${size(dd.photoBytes)}` : '—')}
      ${row2(t('aAudio'), dd.audio != null ? `${dd.audio} · ${size(dd.audioBytes)}` : '—')}
      ${row2(t('aDisk'), s.diskFree != null ? `${size(s.diskFree)} / ${size(s.diskSize)} · <a href="#/quan-tri/he-thong/dung-luong">${t('aDkSee')}</a>` : '—', s.diskFree != null && s.diskFree < 5e9 ? 'a-bad' : '')}</div></section>
    <section class="pgroup"><h2 class="split">${t('aBackups')}<span>${bk.length}</span></h2><p class="pnote-s">${t('aBackupSub')}</p>
      <div class="plist">${bk.map(b => `<div class="pset"><b class="grow">${esc(b.name)}${b.manual ? ` <small class="muted">· ${t('aBackupManual')}</small>` : ''}</b><span class="muted">${size(b.bytes)} · ${when(b.at)}</span></div>`).join('') || `<p class="pempty">${t('aBackupNone')}</p>`}</div>
      <div class="a-btns tv-acts"><button class="pbtn primary" data-sys="backup">${t('aBackupNow')}</button></div></section>`;
  }
  const up = sys.started ? ago(sys.started) : '—';
  return `${tabs}<section class="pgroup"><h2>${t('aServer')}</h2><div class="plist">
      ${row2(t('aSrvVersion'), `<code>${esc(sys.version || '—')}</code>`)}
      ${row2(t('aSrvStarted'), sys.started ? `${when(sys.started)} (${up})` : '—')}
      ${row2(t('aSrvNode'), `${esc(sys.node)} · ${esc(sys.platform)}`)}
      ${row2(t('aVoice'), v.ok ? (v.restUntil ? t('aVoResting', { t: new Date(v.restUntil).toLocaleTimeString('vi-VN') }) : t('aVoiceOn')) : t('aVoiceOff'), v.ok && !v.restUntil ? 'a-good' : 'a-bad')}
      ${row2(t('aScanSrv'), !sc.configured ? t('aScanNone') : sc.up ? t('aScanUp', { ms: sc.ms }) : t('aScanDown'), sc.configured && sc.up ? 'a-good' : 'a-bad')}
      ${row2(t('aAsr'), sys.asr?.ok ? esc(sys.asr.model) : t('aAsrOff'), sys.asr?.ok ? 'a-good' : 'a-bad')}
      ${row2(t('aDisk'), s.diskFree != null ? `${size(s.diskFree)} / ${size(s.diskSize)} · <a href="#/quan-tri/he-thong/dung-luong">${t('aDkSee')}</a>` : '—')}
      ${row2(t('aTemplates'), s.templates ?? '—')}</div></section>
    <section class="pgroup"><h2>${t('aUpdLog')}</h2><p class="pnote-s">${t('aUpdSub')}</p>${logBox(sys.update?.lines || [])}</section>`;
}
// ── Storage: the size of each folder of the site, in groups (THIET-KE-QUAN-TRI.md) ──
const DK_GROUP = { user: 'aDkUser', voice: 'aDkVoice', backup: 'aDkBackup', code: 'aDkCode', logs: 'aDkLogs' };
function diskHtml() {
  if (!disk) return `<p class="pempty">${t('aDkMeasuring')}</p>`;
  const d = disk, tot = d.total || 1, pct = n => Math.max(n ? 0.5 : 0, Math.round(n / tot * 1000) / 10);
  const bar = n => `<span class="dk-bar"><i style="width:${pct(n)}%"></i></span>`;
  const files = n => t('aDkFiles', { n: n.toLocaleString('vi-VN') });
  // one line: plain name, folder name, size, files, share of the site; sub: a second line (what it is, limits)
  const line = (x, sub = '') => `<div class="pset dk-row"><span class="prow-t"><b>${t(`aDk_${x.id}`)}</b>
      <small>${esc(t(`aDkF_${x.id}`))}${x.files ? ` · ${files(x.files)}` : ''}${sub ? ` · ${sub}` : ''}</small></span>
    ${bar(x.bytes)}<b class="dk-size">${size(x.bytes)}</b></div>`;
  const subOf = x => {
    if (x.id === 'ttsCache') return t('aDkCacheSub', { n: x.files, max: x.max || '—', mp3: size(x.mp3.bytes), wav: size(x.wav.bytes) });
    if (x.id === 'backups') return t('aDkBackupSub', { d: x.daily, m: x.manual });
    if (x.id === 'libImg') return t('aDkTests', { n: x.tests });
    return t(`aDkS_${x.id}`) === `aDkS_${x.id}` ? '' : t(`aDkS_${x.id}`);
  };
  const site = d.total, free = d.disk.free, all = d.disk.size;
  const diskBar = all ? `<div class="dk-disk"><span style="width:${Math.max(0.5, site / all * 100)}%" class="dk-site"></span><span style="width:${Math.max(0, (all - free - site) / all * 100)}%" class="dk-other"></span></div>
      <div class="dk-legend"><span><i class="dk-site"></i>${t('aDkSite')} ${size(site)}</span><span><i class="dk-other"></i>${t('aDkOther')} ${size(all - free - site)}</span><span><i></i>${t('aDkFree')} ${size(free)}</span></div>` : '';
  const photo = d.groups.find(g => g.id === 'user')?.items.find(x => x.id === 'photos');
  return `<section class="pgroup"><h2 class="split">${t('aDkDisk')}<span>${t('aDkAt', { d: when(d.at) })} <button class="pbtn a-mini" data-a="disk-fresh">${icon('reload', 14)} ${t('aDkFresh')}</button></span></h2>
      <div class="plist pad">${diskBar}<p class="pnote-s">${t('aDkSiteSub', { n: size(site) })}</p></div></section>
    ${d.groups.filter(g => g.items.length).map(g => `<section class="pgroup"><h2 class="split">${t(DK_GROUP[g.id])}<span>${size(g.bytes)}</span></h2>
      <div class="plist">${g.items.map(x => line(x, subOf(x))).join('')}</div></section>`).join('')}
    ${photo?.top?.length ? `<section class="pgroup"><h2 class="split">${t('aDkTop')}<span>${photo.top.length}</span></h2><div class="plist">
      ${photo.top.map(r => `<a class="prow" href="#/quan-tri/tk/${r.id}"><span class="prow-t"><b>${esc(r.username)}</b><small>${t('aDkPhotos', { n: r.n })}</small></span>
        <b class="dk-size">${size(r.bytes)}</b><span class="prow-go">${icon('next', 16)}</span></a>`).join('')}</div></section>` : ''}`;
}
function defaultsHtml() {
  const d = data;
  return `<section class="pgroup"><h2>${t('aSettings')}</h2><div class="plist">
    <label class="pset"><span class="prow-t"><b>${t('aDefMax')}</b><small>${t('aDefMaxSub')}</small></span>
      <select data-a="defmax">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => `<option ${n === d.settings.defaultMaxKids ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aDefClass')}</b></span>
      <select data-a="defclass">${[20, 25, 30, 35, 40, 45, 50, 60].map(n => `<option ${n === d.settings.defaultMaxClass ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aScanFamily')}</b><small>${t('aScanSub')}</small></span>
      <select data-a="scanfam">${[0, 5, 10, 20, 30, 60].map(n => `<option ${n === d.settings.scanFamily ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aScanClass')}</b></span>
      <select data-a="scancls">${[0, 20, 30, 60, 100, 200].map(n => `<option ${n === d.settings.scanClass ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="pset"><span class="prow-t"><b>${t('aPhotoMB')}</b><small>${t('aPhotoSub')}</small></span>
      <select data-a="photomb">${[...new Set([50, 100, 200, 300, 500, 1000, d.settings.photoMB])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === d.settings.photoMB ? 'selected' : ''}>${n} MB</option>`).join('')}</select></label>
    <div class="pset"><span class="prow-t"><b>🎤 ${t('slDefault')}</b><small>${t('slDefaultNote')}</small></span>
      ${pickerHtml('site', { level: d.settings.speakLevel, pct: d.settings.speakPct }, null)}</div></div></section>`;
}
// the System page's own buttons; reload: draw again
function bindSystem(H, reload) {
  const busy = async (b, fn) => { b.disabled = true; try { sys = await fn(); reload(); } catch (e) { b.disabled = false; H.toast(H.errText(e)); } };
  const fr = $('[data-a="disk-fresh"]');
  if (fr) fr.onclick = async () => { fr.disabled = true; try { disk = await admin.disk(true); reload(); } catch (e) { fr.disabled = false; H.toast(H.errText(e)); } };
  $$('[data-sys]').forEach(b => b.onclick = async () => {
    const a = b.dataset.sys;
    if (a === 'backup') return busy(b, () => admin.backup()).then(() => H.toast(t('aBackupDone')));
    if (a === 'stop' && !(await ask(t('aVoJobStopAsk')))) return;
    busy(b, () => admin.voice(a)).then(() => a === 'retry' && H.toast(t('aVoRetried')));
  });
  // try the voice: what a kid would hear for this text
  let audio = null;
  $$('[data-try]').forEach(b => b.onclick = async () => {
    const out = $('[data-a="try-out"]'), text = $('[data-a="try-text"]').value.trim();
    if (!text) return;
    out.textContent = '…'; b.disabled = true;
    const t0 = Date.now();
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: b.dataset.try, text, speed: 1 }) });
      if (!r.ok) throw new Error(String(r.status));
      const voice = r.headers.get('X-Voice') || '';
      const url = URL.createObjectURL(await r.blob());
      audio?.pause(); audio = new Audio(url); audio.play().catch(() => {});
      out.textContent = t('aVoTryOk', { ms: Date.now() - t0, v: voice || '?' });
    } catch (e) { out.textContent = t('aVoTryFail', { e: e.message }); }
    b.disabled = false;
  });
}

// 'view as a kid' starts at once: the admin account has no kids, so no password is asked again
async function viewAsk(H, id) {
  try { await startView(id); } catch (err) { H.toast(H.errText(err)); }
}

function bindAll(H, load, sub, arg) {
  const fail = e => (e.code === 'parent' ? H.route() : H.toast(H.errText(e)));
  const act = async (fn, msg) => { try { const r = await fn(); if (r && r.families) data = r; if (msg) H.toast(msg); await load(); } catch (e) { fail(e); } };
  // the admin's own account page: password and sign out
  const lo = $('[data-a="logout"]');
  if (lo) lo.onclick = () => H.requireLogout();
  bindView(H);
  const pf = $('.a-mepw');
  if (pf) pf.onsubmit = async e => {
    e.preventDefault();
    const pw = $('#a-newpw').value;
    try { if (pw.length < 8) throw { code: 'bad_password' }; await changePassword(pw); $('#a-newpw').value = ''; H.toast(t('aMePwDone')); } catch (er) { fail(er); }
  };
  $$('[data-a="view"]').forEach(b => b.onclick = e => { e.preventDefault(); viewAsk(H, +b.dataset.kid, b.dataset.name); });
  // account tables: a row opens the account; the search box hides rows that do not match
  $$('.a-table tr[data-href]').forEach(r => {
    r.onclick = e => { if (!e.target.closest('a, button')) H.go(r.dataset.href); };
    r.onkeydown = e => { if (e.key === 'Enter') H.go(r.dataset.href); };
  });
  const ab = $('[data-a="accbox"]');
  if (ab) {
    const bindRows = () => {
      $$('tr[data-href]', ab).forEach(r => {
        r.onclick = e => { if (!e.target.closest('a, button')) H.go(r.dataset.href); };
        r.onkeydown = e => { if (e.key === 'Enter') H.go(r.dataset.href); };
      });
      const cl = $('[data-a="accclear"]', ab);
      if (cl) cl.onclick = () => { Object.assign(accF, { q: '', state: '', teacher: '', room: '' }); load(); };
    };
    $$('[data-af]').forEach(el => el[el.tagName === 'INPUT' ? 'oninput' : 'onchange'] = () => {
      accF[el.dataset.af] = el.value;
      // a class belongs to one teacher: picking another teacher clears the class; the class list follows the teacher
      if (el.dataset.af === 'teacher') { accF.room = ''; return load(); }
      ab.innerHTML = accTableHtml(sub === 'nguoi-dung' ? (arg || 'gia-dinh') : ''); bindRows();
    });
    bindRows();
  }
  // one account's page
  const box = $('.a-detail');
  if (box) {
    const f = famById(+box.dataset.fam);
    const sel = $('[data-a="max"]', box);
    if (sel) sel.onchange = () => act(() => admin.family(f.id, { maxKids: sel.value ? +sel.value : null }), t('aSaved'));
    const sc = $('[data-a="scan"]', box);
    if (sc) sc.onchange = () => act(() => admin.family(f.id, { scanQuota: sc.value === '' ? null : +sc.value }), t('aSaved'));
    $('[data-a="lock"]', box).onclick = async () => { if (f.locked || (await ask(t('aLockConfirm', { u: f.username })))) act(() => admin.family(f.id, { locked: !f.locked })); };
    const del = $('[data-a="delacct"]', box);
    if (del) del.onclick = async () => {
      const typed = await askText(t('aDelAsk', { u: f.username, n: kidsOf(f) }), '', { ok: t('aDelAcct'), danger: true, max: 60 });
      if (typed == null) return;
      if (typed.trim().toLowerCase() !== f.username.toLowerCase()) return H.toast(t('aDelWrong'));
      const back = `#/quan-tri/nguoi-dung/${tabOf(f)}`;
      try { data = await admin.removeFamily(f.id, typed.trim()); H.toast(t('aDelDone', { u: f.username })); location.replace(back); } catch (e) { fail(e); }
    };
    const dm = $('[data-a="demo"]', box);
    if (dm) dm.onclick = () => makeDemo(H, f.id, f.username, () => load());
    $('[data-a="resetpw"]', box).onclick = async () => {
      if (!(await ask(t('aResetConfirm', { u: f.username })))) return;
      try { const r = await admin.resetPassword(f.id); showTemp(H, f.username, r.password); } catch (e) { fail(e); }
    };
  }
  // invites
  const inv = $('.ainv-form');
  if (inv) inv.onsubmit = e => {
    e.preventDefault();
    act(() => admin.invite({ kind: $('#inv-kind').value, maxUses: +$('#inv-uses').value || 1, days: +$('#inv-days').value || 0, note: $('#inv-note').value.trim() }));
  };
  $$('[data-a="copy"]').forEach(b => b.onclick = () => copy(H, b.dataset.code));
  $$('[data-a="revoke"]').forEach(b => b.onclick = async () => { if ((await ask(t('aRevokeConfirm', { c: b.dataset.code })))) act(() => admin.revoke(+b.dataset.inv)); });
  const lg = $('[data-a="legacy"]'); if (lg) lg.onchange = () => act(() => admin.settings({ legacyInvite: lg.checked }), t('aSaved'));
  // system defaults
  const on = (k, fn) => { const el = $(`[data-a="${k}"]`); if (el) el.onchange = fn; };
  on('defmax', e => act(() => admin.settings({ defaultMaxKids: +e.target.value }), t('aSaved')));
  on('defclass', e => act(() => admin.settings({ defaultMaxClass: +e.target.value }), t('aSaved')));
  on('scanfam', e => act(() => admin.settings({ scanFamily: +e.target.value }), t('aSaved')));
  on('scancls', e => act(() => admin.settings({ scanClass: +e.target.value }), t('aSaved')));
  on('photomb', e => act(() => admin.settings({ photoMB: +e.target.value }), t('aSaved')));
  bindPickers(H.app, (k, v) => act(() => admin.settings({ speakLevel: v.level, ...(v.pct ? { speakPct: v.pct } : {}) }), t('aSaved')));
  if (sub === 'he-thong') bindSystem(H, () => { if (location.hash.startsWith('#/quan-tri/he-thong')) { $('.admin-main').innerHTML = head(sub, arg) + body(sub, arg); bindAll(H, load, sub, arg); } });
  // the library: filters redraw only the list
  const lb = $('[data-a="libbox"]');
  const bindLib = () => bindLibrary(H, load, lib);
  if (lb) {
    $$('[data-f]').forEach(el => el[el.tagName === 'INPUT' ? 'oninput' : 'onchange'] = () => {
      libF[el.dataset.f] = el.value; lb.innerHTML = libraryHtml(libList()); bindLib();
    });
  }
  if (lb || sub === 'duyet') bindLib();
  if (sub === 'duyet' || (sub === 'thu-vien' && arg && arg !== 'de')) bindSharedAdmin(H, load);
  // the template tabs: filters redraw only the list
  const tb = $('[data-a="tplbox"]');
  if (tb) {
    const f = tplF[tb.dataset.k];
    const redraw = () => { tb.innerHTML = tplLibHtml(sh, tb.dataset.k, f); bindSharedAdmin(H, load); bindClear(); };
    const bindClear = () => { const c = $('[data-tf-clear]', tb); if (c) c.onclick = () => { Object.assign(f, { q: '', src: '', grade: '', who: '' }); load(); }; };
    $$('[data-tf]').forEach(el => el[el.tagName === 'INPUT' ? 'oninput' : 'onchange'] = () => { f[el.dataset.tf] = el.value; redraw(); });
    bindClear();
  }
}

function copy(H, text) {
  navigator.clipboard?.writeText(text).then(() => H.toast(t('aCopied')), () => H.toast(text));
}
function showTemp(H, user, pw) {
  const w = H.modal(`<div class="pgate"><div class="pg-head"><span class="pg-ico">${icon('key', 22)}</span><div><h2>${t('aTempPw', { u: esc(user) })}</h2></div></div>
    <p class="a-temp"><code>${esc(pw)}</code></p><small class="pg-note">${t('aTempPwNote')}</small>
    <div class="pg-btns"><button class="pbtn" data-m="copy">${t('aCopy')}</button><button class="pbtn primary" data-m="close">OK</button></div></div>`, { cls: 'adult-modal' });
  $('[data-m="copy"]', w).onclick = () => copy(H, pw);
  $('[data-m="close"]', w).onclick = () => H.closeModal();
}
