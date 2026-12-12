// UI text in two languages. To add a language, add a column.
// Words in {braces} (hero, item, rock, ...) come from the selected character, see characters.js.
import { state } from './store.js';
import { characterById } from './characters.js';

const S = {
  appName: ['Đảo Khám Phá', 'Discovery Isle'],
  tagline: ['Học lập trình cùng {hero}', 'Learn to code with {hero}'],
  chooseHero: ['Chọn bạn đồng hành', 'Choose your buddy'],
  heroNote: ['Đổi lúc nào cũng được, sao vẫn giữ nguyên.', 'Change any time, your stars stay.'],
  changeHero: ['Đổi nhân vật', 'Change buddy'],
  needStars: ['Cần {n} sao', 'Needs {n} stars'],
  hello: ['Xin chào!', 'Hello!'],
  helloName: ['Chào {name}!', 'Hi {name}!'],
  chooseLang: ['Chọn ngôn ngữ', 'Choose a language'],
  chooseAge: ['Bạn bao nhiêu tuổi?', 'How old are you?'],
  ageNote: ['Giao diện sẽ hợp với tuổi của bạn. Ba Mẹ đổi được trong Góc Ba Mẹ.', 'The look will suit your age. Parents can change it in the Parents\' Corner.'],
  yourName: ['Tên của bạn (không bắt buộc)', 'Your name (optional)'],
  start: ['Bắt đầu phiêu lưu', 'Start the adventure'],
  years: ['tuổi', 'yrs'],

  stars: ['sao', 'stars'],
  parents: ['Góc Ba Mẹ', 'Parents\' Corner'],
  archipelago: ['Quần đảo', 'Archipelago'],
  comingSoon: ['Sắp mở', 'Coming soon'],
  locked: ['Chưa mở', 'Locked'],
  lockedHint: ['Hoàn thành vùng trước để mở', 'Finish the previous zone to unlock'],
  zone: ['Vùng', 'Zone'],
  level: ['Màn', 'Level'],
  beepHome: ['{home}', '{home}'],
  nextHome: ['Thêm {n} sao để xây tiếp', '{n} more stars to keep building'],
  homeDone: ['{Home} đã xây xong!', '{Home} is complete!'],

  back: ['Quay lại', 'Back'],
  run: ['Chạy', 'Run'],
  stop: ['Dừng', 'Stop'],
  step: ['Từng bước', 'Step'],
  reset: ['Về chỗ cũ', 'Reset'],
  clear: ['Xóa hết', 'Clear'],
  hint: ['Gợi ý', 'Hint'],
  listen: ['Nghe', 'Listen'],
  program: ['Chương trình của bạn', 'Your program'],
  blocks: ['Khối', 'Blocks'],
  emptyProgram: ['Chạm mũi tên bên dưới để thêm lệnh', 'Tap the arrows below to add commands'],
  repeat: ['Lặp', 'Repeat'],
  times: ['lần', 'times'],
  loopEmpty: ['Chạm mũi tên để đặt vào đây', 'Tap an arrow to put it here'],
  doneLoop: ['Xong khối Lặp', 'Done with Repeat'],
  tapToRemove: ['Chạm hoặc kéo khối vào chương trình · Chạm vào khối, hoặc kéo ra ngoài, để xóa', 'Tap or drag blocks into the program · Tap a block, or drag it out, to remove it'],
  full: ['{Hero} chỉ nhớ được {n} khối thôi!', '{Hero} can only remember {n} blocks!'],
  noNest: ['Khối Lặp lồng nhau sẽ có ở đảo sau nhé!', 'Repeat inside Repeat comes on a later island!'],
  speedSlow: ['Chậm', 'Slow'], speedNormal: ['Vừa', 'Normal'], speedFast: ['Nhanh', 'Fast'],

  winTitle: ['Tuyệt vời!', 'Awesome!'],
  newPuzzle: ['Bài khác', 'New puzzle'],
  wrongLetter: ['Ối, chưa tới chữ này! Chữ tiếp theo là {L}.', 'Oops, not this letter yet! The next letter is {L}.'],
  incompleteWord: ['Còn {n} chữ cái chưa nhặt.', '{n} letters still to collect.'],
  incompleteNum: ['{Hero} chưa tới số {n}.', '{Hero} hasn\'t reached {n} yet.'],
  spelled: ['Ghép đúng từ với {n} khối lệnh.', 'You spelled the word with {n} blocks.'],
  reachedNum: ['{Hero} đã tới số {n} với {b} khối lệnh.', '{Hero} reached {n} using {b} blocks.'],
  predictTap: ['Đọc chương trình, rồi chạm vào ô mà {hero} sẽ dừng lại.', 'Read the program, then tap the square where {hero} will stop.'],
  predictRight: ['Đoán đúng rồi!', 'You got it!'],
  predictNum: ['{Hero} dừng ở số {n}.', '{Hero} stops at {n}.'],
  predictWrong: ['Chưa đúng. {Hero} dừng ở ô có viền xanh. Thử bài khác nhé!', 'Not quite. {Hero} stopped at the square with the green border. Try a new one!'],
  enUnit: ['Tiếng Anh: Unit đang học', 'English: current unit'],
  allUnits: ['Ôn tất cả các Unit', 'All units'],
  winMsg: ['{Hero} đã nhặt đủ {itemS} với {n} khối lệnh.', '{Hero} got all the {items} using {n} blocks.'],
  win3: ['Lời giải gọn nhất rồi!', 'That\'s the shortest solution!'],
  winMore: ['Có cách dùng {n} khối thôi. Thử lấy 3 sao nhé?', 'It can be done in {n} blocks. Go for 3 stars?'],
  next: ['Màn tiếp theo', 'Next level'],
  again: ['Chơi lại', 'Play again'],
  toMap: ['Về bản đồ', 'Back to map'],
  zoneDone: ['Bạn đã xong cả vùng! Vùng mới đã mở.', 'You finished the zone! A new zone is open.'],
  fixIt: ['Xem bước nào làm {hero} bị kẹt, rồi sửa lại nhé.', 'Find the step that went wrong and fix it.'],
  incomplete: ['{Hero} còn {n} {itemS} chưa nhặt.', '{Hero} still has {n} {items} to collect.'],
  addMore: ['Thêm lệnh để đi tiếp nhé.', 'Add more commands to keep going.'],
  tryAgain: ['Sửa chương trình', 'Fix the program'],
  noVoice: ['Máy này chưa có giọng đọc cho ngôn ngữ này.', 'This device has no voice for this language.'],
  hintTitle: ['Gợi ý {n}/3', 'Hint {n}/3'],
  showSolution: ['Phần đầu lời giải', 'Start of the solution'],
  moreHint: ['Gợi ý tiếp', 'Another hint'],
  close: ['Đóng', 'Close'],

  timeUp: ['{tired}', '{tired}'],
  timeUpMsg: ['Hôm nay chơi đủ giờ rồi. Hẹn bạn ngày mai nhé!', 'That\'s enough play for today. See you tomorrow!'],
  parentMore: ['Ba Mẹ cho thêm 15 phút', 'Parent: add 15 minutes'],

  gateTitle: ['Dành cho Ba Mẹ', 'For parents'],
  gatePw: ['Nhập mật khẩu của Ba Mẹ.', 'Enter the parent password.'],

  // Accounts
  switchKid: ['Đổi người chơi', 'Switch player'],
  switchKidShort: ['Đổi bé', 'Switch'],
  authLead: ['Đăng nhập tài khoản gia đình để lưu sao và tiến độ của từng bé.', 'Sign in with your family account to save each child\'s stars and progress.'],
  login: ['Đăng nhập', 'Sign in'],
  register: ['Tạo tài khoản gia đình', 'Create family account'],
  invite: ['Mã mời', 'Invite code'],
  username: ['Tên đăng nhập', 'Username'],
  password: ['Mật khẩu', 'Password'],
  password2: ['Nhập lại mật khẩu', 'Repeat password'],
  inviteNote: ['Trang chỉ dành cho gia đình được mời. Mật khẩu ít nhất 8 ký tự; tên đăng nhập gồm chữ không dấu, số, dấu . _ -', 'Invited families only. Password: at least 8 characters; username: letters, digits, . _ -'],
  loginNote: ['Đăng nhập một lần, máy sẽ nhớ. Bé không cần biết mật khẩu.', 'Sign in once and this device remembers. Children don\'t need the password.'],
  whoPlays: ['Ai đang chơi?', 'Who\'s playing?'],
  welcomeFamily: ['Chào gia đình!', 'Welcome!'],
  noKids: ['Thêm hồ sơ cho bé để bắt đầu. Mỗi bé có sao và tiến độ riêng.', 'Add a profile for your child to start. Each child has their own stars and progress.'],
  addKid: ['Thêm bé', 'Add a child'],
  editKid: ['Sửa hồ sơ', 'Edit profile'],
  kidName: ['Tên của bé', 'Child\'s name'],
  offlineMode: ['Đang không có mạng: vẫn chơi được, sao sẽ được lưu lên khi có mạng.', 'Offline: you can still play; stars are saved when the network is back.'],
  signedInAs: ['Gia đình: {u}', 'Family: {u}'],
  logout: ['Đăng xuất', 'Sign out'],
  logoutConfirm: ['Đăng xuất khỏi máy này? Cần mật khẩu để đăng nhập lại.', 'Sign out on this device? You will need the password to sign in again.'],
  pinTitle: ['Mã hình (không bắt buộc)', 'Picture code (optional)'],
  pinNote: ['3 hình bé chạm để vào hồ sơ của mình, để anh chị em không chơi nhầm.', '3 pictures your child taps to open their profile, so siblings don\'t mix them up.'],
  pinOn: ['Đã đặt', 'Set'],
  pinOff: ['Không có mã', 'No code'],
  pinSet: ['Đặt mã hình', 'Set picture code'],
  pinRemove: ['Bỏ mã', 'Remove code'],
  pinChoose: ['Chọn 3 hình', 'Pick 3 pictures'],
  pinEnter: ['chạm mã hình của bạn', 'tap your picture code'],
  save: ['Lưu', 'Save'],
  cancel: ['Hủy', 'Cancel'],
  family: ['Gia đình', 'Family'],
  deleteKid: ['Xóa', 'Delete'],
  deleteConfirm: ['Xóa hồ sơ của {name} cùng toàn bộ sao và tiến độ? Không hoàn tác được.', 'Delete {name}\'s profile with all stars and progress? This cannot be undone.'],
  syncPending: ['Đang chờ mạng để lưu lên máy chủ', 'Waiting for the network to save to the server'],
  syncOk: ['Đã lưu lên máy chủ', 'Saved on the server'],
  newPassword: ['Mật khẩu mới', 'New password'],
  changePassword: ['Đổi mật khẩu', 'Change password'],
  passwordChanged: ['Đã đổi mật khẩu. Các máy khác cần đăng nhập lại.', 'Password changed. Other devices must sign in again.'],
  mistakes: ['Bé hay sai', 'Often wrong'],
  mistakesNone: ['Chưa có lỗi nào được ghi lại.', 'No mistakes recorded yet.'],
  mWords: ['Từ tiếng Anh', 'English words'],
  mSums: ['Phép tính', 'Maths'],
  err: {
    bad_invite: ['Mã mời không đúng.', 'Wrong invite code.'],
    bad_login: ['Sai tên đăng nhập hoặc mật khẩu.', 'Wrong username or password.'],
    taken: ['Tên đăng nhập này đã có người dùng.', 'That username is taken.'],
    bad_username: ['Tên đăng nhập 3–32 ký tự: chữ không dấu, số, dấu . _ -', 'Username: 3–32 letters, digits, . _ -'],
    bad_password: ['Mật khẩu cần ít nhất 8 ký tự.', 'Password needs at least 8 characters.'],
    pw_mismatch: ['Hai mật khẩu chưa giống nhau.', 'The passwords don\'t match.'],
    slow_down: ['Thử sai nhiều quá. Đợi 15 phút rồi thử lại.', 'Too many tries. Wait 15 minutes and try again.'],
    offline: ['Cần có mạng để làm việc này.', 'This needs a network connection.'],
    server: ['Máy chủ đang gặp lỗi, thử lại sau nhé.', 'Server problem, please try again later.'],
    bad_pin: ['Chưa đúng mã hình.', 'Wrong picture code.'],
    parent: ['Cần mật khẩu của Ba Mẹ.', 'Parent password needed.'],
    bad_name: ['Hãy nhập tên của bé.', 'Please enter a name.'],
    too_many: ['Đã đủ số hồ sơ tối đa.', 'Profile limit reached.'],
    login: ['Phiên đăng nhập đã hết, hãy đăng nhập lại.', 'Session ended, please sign in again.'],
  },
  gateOk: ['Vào', 'Enter'],
  gateWrong: ['Chưa đúng, thử lại nhé.', 'Not quite, try again.'],

  progress: ['Tiến độ theo kỹ năng', 'Progress by skill'],
  today: ['Hôm nay đã chơi', 'Played today'],
  minutes: ['phút', 'min'],
  settings: ['Cài đặt', 'Settings'],
  language: ['Ngôn ngữ', 'Language'],
  ageGroup: ['Độ tuổi của bé', 'Child\'s age group'],
  look: ['Giao diện', 'Look'],
  lookAuto: ['Theo độ tuổi', 'Match age'],
  dailyLimit: ['Giới hạn mỗi ngày', 'Daily limit'],
  noLimit: ['Không giới hạn', 'No limit'],
  voiceOn: ['Giọng đọc hướng dẫn', 'Read instructions aloud'],
  soundOn: ['Âm thanh', 'Sound effects'],
  unlockAll: ['Mở khóa mọi vùng', 'Unlock every zone'],
  offlineReady: ['✓ Sẵn sàng chơi ngoại tuyến', '✓ Ready to play offline'],
  offlineNot: ['Chưa chơi ngoại tuyến được (cần mở bằng https)', 'Offline play not available yet (needs https)'],
  offlinePrep: ['Đang chuẩn bị chơi ngoại tuyến…', 'Preparing offline play…'],
  resetAll: ['Xóa tiến độ của bé đang chơi', 'Erase this child\'s progress'],
  resetConfirm: ['Xóa toàn bộ sao và tiến độ của {name}? Không hoàn tác được.', 'Erase all of {name}\'s stars and progress? This cannot be undone.'],
  attempts: ['lần chạy', 'runs'],
  hintsUsed: ['gợi ý', 'hints'],
  notStarted: ['Chưa chơi', 'Not started'],
  aboutTitle: ['Về Đảo Khám Phá', 'About Discovery Isle'],
  about: [
    'Đảo Khám Phá dạy tư duy lập trình qua trò chơi: tuần tự, vòng lặp, gỡ lỗi, điều kiện, chia nhỏ vấn đề. Không quảng cáo. Tiến độ của từng bé lưu trên máy chủ của gia đình, không chia sẻ cho ai. Mỗi ngày 15–20 phút là đủ; Ba Mẹ ngồi cùng con ở vài màn đầu sẽ giúp con hiểu nhanh hơn.',
    'Discovery Isle teaches computational thinking through play: sequencing, loops, debugging, conditions and decomposition. No ads. Each child\'s progress is kept on the family\'s own server and shared with no one. 15–20 minutes a day is plenty; sitting with your child for the first few levels helps a lot.',
  ],
  install: ['Cài như ứng dụng', 'Install as app'],
};

export const AGES = [
  { id: 'mam', label: '5–6', name: ['Mầm', 'Sprout'] },
  { id: 'choi', label: '7–8', name: ['Chồi', 'Bud'] },
  { id: 'la', label: '9–10', name: ['Lá', 'Leaf'] },
  { id: 'cay', label: '11–12', name: ['Cây', 'Tree'] },
  { id: 'teen', label: '13+', name: ['Thiếu niên', 'Teen'] },
];

export const THEMES = [
  { id: 'mam', name: ['Kẹo ngọt', 'Candy'] },
  { id: 'choi', name: ['Hoạt hình', 'Cartoon'] },
  { id: 'la', name: ['Phiêu lưu', 'Adventure'] },
  { id: 'cay', name: ['Hiện đại', 'Modern'] },
  { id: 'teen', name: ['Đêm công nghệ', 'Tech night'] },
];

const idx = () => (state.lang === 'en' ? 1 : 0);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Replace {hero}, {item}, ... with the selected character's words. {Hero} gives a capitalised word.
export function fill(s, who = characterById(state.hero)) {
  const v = who.vocab[idx()];
  return s.replace(/\{(\w+)\}/g, (m, k) => {
    if (k in v) return v[k];
    const low = k.charAt(0).toLowerCase() + k.slice(1);
    return low in v ? cap(v[low]) : m;
  });
}

// tr(['Xin chào', 'Hello']) -> text in the current language, with character words filled in
export const tr = pair => (Array.isArray(pair) ? fill(pair[idx()] ?? pair[0]) : pair);

export function t(keyPath, vars = {}) {
  const val = keyPath.split('.').reduce((o, k) => (o ? o[k] : undefined), S);
  if (!(Array.isArray(val) && typeof val[0] === 'string')) return keyPath;
  let s = val[idx()] ?? val[0];
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return fill(s);
}

export const raw = key => S[key];
