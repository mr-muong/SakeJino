// Mini-game 'vread': read a short passage, answer three questions.
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, frame, starsFrom, esc, pair } from './kit.js';
import { toggleRead } from '../sound.js';

// ───────── Reading ─────────
export function vread(def, lv, H) {
  let q = 0, mistakes = 0, busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="vr-scene" aria-hidden="true"><span class="vr-sun">☀️</span><span class="vr-cloud c1">☁️</span><span class="vr-cloud c2">☁️</span>
      ${(lv.scene || SCENES[lv.title2] || [lv.emoji]).map((e, i) => `<span class="vr-prop p${i}" style="--i:${i}">${e}</span>`).join('')}<i class="vr-ground"></i></div>
    <article class="vr-text"><h2>${lv.emoji} ${esc(lv.title2)} <button class="btn icon" data-act="readvi" aria-label="${H.t('listen')}">🔊</button></h2><p>${esc(lv.text)}</p></article>
    <div class="vr-q"></div>`);
  // read in short pieces, each in its own language (a teacher's passage: a dialogue, notes, translations in brackets)
  $('[data-act="readvi"]', game).onclick = e => { if (!toggleRead(e.currentTarget, `${lv.title2}.\n${lv.text}`, { lang: lv.en ? 'en' : 'vi' })) H.toast(H.t('noVoice')); };
  const draw = () => {
    const it = lv.qs[q];
    $('.vr-q', game).innerHTML = `<p class="vr-ask"><span class="pill">${q + 1}/${lv.qs.length}</span> ${esc(it.q)}</p>
      <div class="vr-opts">${it.options.map(o => `<button class="btn vr-opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    busy = false;
  };
  draw();
  game.addEventListener('click', e => {
    const b = e.target.closest('.vr-opt');
    if (!b || busy) return;
    const it = lv.qs[q];
    if (b.dataset.o !== it.answer) {
      mistakes++; H.logResult('v', `${lv.title2}: ${it.q}`, false); nope(b); b.disabled = true;
      say(H.tr(['Chưa đúng. Đọc lại đoạn văn để tìm nhé.', 'Not quite. Look for it in the passage.']));
      return;
    }
    H.logResult('v', `${lv.title2}: ${it.q}`, true); H.sfx.collect(); busy = true;
    b.classList.add('ok'); say(`✅ ${esc(it.answer)}`, 'good', false);
    q++;
    if (q === lv.qs.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.tr(['Đọc hiểu giỏi lắm!', 'Great reading!'])}</p>`, H.tr(['Đọc hiểu giỏi lắm!', 'Great reading!'])), 900); return; }
    setTimeout(() => { if (game.isConnected) { say('', 'info', false); draw(); } }, 1100);
  });
  return () => {};
}

// Pictures for the little animated scene above each passage
const SCENES = {
  'Cây cầu tre': ['🌉', '🚶', '🌊'],
  'Chú mèo Mướp': ['🐱', '🐭', '🧶'],
  'Vườn rau của bà': ['👵', '🥬', '🥕'],
  'Ngày hội thể thao': ['🏃', '🏅', '🚩'],
  'Cơn mưa mùa hạ': ['🌧️', '🐸', '☂️'],
  'Bạn mới': ['🧒', '🤝', '👧'],
  'Kiến và ve sầu': ['🐜', '🦗', '❄️'],
  'Về quê': ['🪁', '🐃', '🌾'],
};

// ───────── Reading ─────────
// Our own short passages. Each question: [question, right answer, wrong, wrong]. level 1 = shorter.
export const PASSAGES = [
  { title: 'Cây cầu tre', emoji: '🌉', level: 1,
    text: 'Làng em có một con sông nhỏ. Ngày trước, muốn sang bên kia sông, mọi người phải đi đò. Mùa hè năm ngoái, các bác trong làng cùng nhau dựng một cây cầu tre. Bây giờ, sáng nào em cũng đi qua cầu để đến trường. Em rất yêu cây cầu nhỏ ấy.',
    qs: [['Làng em có gì?', 'Một con sông nhỏ', 'Một ngọn núi cao', 'Một cái hồ lớn'], ['Ngày trước, mọi người sang sông bằng cách nào?', 'Đi đò', 'Đi xe buýt', 'Bơi qua sông'],
      ['Cây cầu được làm bằng gì?', 'Bằng tre', 'Bằng sắt', 'Bằng đá'], ['Em đi qua cầu để làm gì?', 'Để đến trường', 'Để đi chợ', 'Để câu cá']] },
  { title: 'Chú mèo Mướp', emoji: '🐱', level: 1,
    text: 'Nhà em nuôi một chú mèo tên là Mướp. Bộ lông của Mướp màu vàng, có những vằn đen. Ban ngày, Mướp hay nằm sưởi nắng ở bậu cửa. Ban đêm, Mướp đi rình bắt chuột. Cả nhà ai cũng quý Mướp.',
    qs: [['Chú mèo tên là gì?', 'Mướp', 'Mun', 'Miu'], ['Bộ lông của Mướp thế nào?', 'Màu vàng, có vằn đen', 'Trắng muốt', 'Đen tuyền'],
      ['Ban ngày Mướp hay làm gì?', 'Nằm sưởi nắng', 'Bắt chuột', 'Đi học'], ['Ban đêm Mướp làm gì?', 'Rình bắt chuột', 'Ngủ trong chăn', 'Đi chợ']] },
  { title: 'Vườn rau của bà', emoji: '🥬', level: 1,
    text: 'Sau nhà bà có một mảnh vườn nhỏ. Bà trồng rau cải, rau muống và mấy luống hành. Chiều nào em cũng giúp bà tưới rau. Rau lớn nhanh, xanh mơn mởn. Bữa cơm nhà bà lúc nào cũng có rau tươi.',
    qs: [['Mảnh vườn ở đâu?', 'Sau nhà bà', 'Trước cổng trường', 'Bên bờ sông'], ['Bà trồng rau gì?', 'Rau cải và rau muống', 'Cà chua và bí đỏ', 'Su hào và cà rốt'],
      ['Em giúp bà làm gì?', 'Tưới rau', 'Nhổ cỏ', 'Hái quả'], ['Rau trong vườn thế nào?', 'Xanh mơn mởn', 'Vàng úa', 'Khô héo']] },
  { title: 'Ngày hội thể thao', emoji: '🏅', level: 1,
    text: 'Sáng thứ bảy, trường em tổ chức ngày hội thể thao. Lớp em thi kéo co với lớp bên cạnh. Cả lớp nắm chặt sợi dây và kéo thật đều tay. Cuối cùng, lớp em đã thắng. Ai cũng reo hò vui sướng.',
    qs: [['Ngày hội thể thao vào hôm nào?', 'Sáng thứ bảy', 'Chiều chủ nhật', 'Sáng thứ hai'], ['Lớp em thi môn gì?', 'Kéo co', 'Nhảy dây', 'Đá cầu'],
      ['Kết quả thế nào?', 'Lớp em thắng', 'Lớp em thua', 'Hai lớp hòa'], ['Các bạn cảm thấy thế nào?', 'Vui sướng', 'Buồn bã', 'Sợ hãi']] },
  { title: 'Cơn mưa mùa hạ', emoji: '🌦️', level: 2,
    text: 'Trời đang nắng, bỗng mây đen kéo đến, bầu trời tối sầm lại. Gió thổi mạnh, cây cối nghiêng ngả. Rồi mưa rơi lộp độp trên mái nhà. Đàn gà vội vàng chạy vào chuồng. Một lúc sau, mưa tạnh, cầu vồng hiện ra rực rỡ.',
    qs: [['Trước khi mưa, bầu trời thế nào?', 'Tối sầm lại', 'Sáng rực', 'Có cầu vồng'], ['Tiếng mưa rơi trên mái nhà được tả thế nào?', 'Lộp độp', 'Líu lo', 'Ầm ầm'],
      ['Khi trời mưa, đàn gà làm gì?', 'Chạy vào chuồng', 'Ra sân tắm mưa', 'Bay lên cây'], ['Mưa tạnh thì có gì?', 'Cầu vồng', 'Tuyết rơi', 'Sấm sét']] },
  { title: 'Bạn mới', emoji: '🤝', level: 2,
    text: 'Lớp em vừa có một bạn mới tên là Minh. Minh chuyển từ Huế ra. Hôm đầu tiên, Minh còn rụt rè, ít nói. Cô giáo xếp Minh ngồi cạnh em. Em cho Minh mượn bút và rủ bạn chơi đá cầu. Bây giờ, chúng em đã là đôi bạn thân.',
    qs: [['Bạn mới tên là gì?', 'Minh', 'Nam', 'Huế'], ['Minh chuyển từ đâu đến?', 'Từ Huế', 'Từ Hà Nội', 'Từ Đà Lạt'],
      ['Hôm đầu tiên Minh thế nào?', 'Rụt rè, ít nói', 'Ồn ào, nghịch ngợm', 'Buồn ngủ'], ['Bây giờ hai bạn thế nào?', 'Là đôi bạn thân', 'Không nói chuyện với nhau', 'Ngồi xa nhau']] },
  { title: 'Kiến và ve sầu', emoji: '🐜', level: 2,
    text: 'Suốt mùa hè, đàn kiến chăm chỉ tha từng hạt thóc về tổ. Còn ve sầu chỉ mải ca hát trên cành cây. Mùa đông đến, trời lạnh giá, cánh đồng không còn gì để ăn. Đàn kiến có thức ăn nên sống ấm no. Ve sầu đói rét, lúc ấy mới hiểu ra: phải biết lo xa.',
    qs: [['Mùa hè, đàn kiến làm gì?', 'Tha thóc về tổ', 'Ca hát trên cây', 'Đi ngủ'], ['Ve sầu làm gì vào mùa hè?', 'Mải ca hát', 'Tha thóc về tổ', 'Xây nhà'],
      ['Mùa đông thế nào?', 'Lạnh giá, không còn gì ăn', 'Ấm áp, nhiều hoa quả', 'Mưa rất nhiều'], ['Câu chuyện khuyên em điều gì?', 'Phải biết lo xa', 'Chỉ nên ca hát', 'Nên ngủ thật nhiều']] },
  { title: 'Về quê', emoji: '🪁', level: 2,
    text: 'Chủ nhật, cả nhà em về quê thăm ông bà. Quê em có cánh đồng lúa rộng mênh mông. Ông dẫn em ra đồng thả diều. Bà nấu nồi chè đỗ đen thật ngon. Chiều về, em không muốn rời quê chút nào.',
    qs: [['Cả nhà em về quê vào hôm nào?', 'Chủ nhật', 'Thứ hai', 'Thứ tư'], ['Quê em có gì?', 'Cánh đồng lúa rộng', 'Biển xanh', 'Đồi chè'],
      ['Ông dẫn em đi làm gì?', 'Thả diều', 'Câu cá', 'Cưỡi trâu'], ['Bà nấu món gì?', 'Chè đỗ đen', 'Bánh chưng', 'Cơm rang']] },
];

function genVread(def, r) {
  const g = def.gen;
  const pool = PASSAGES.filter(p => !g.level || p.level <= g.level);
  const p = g.passage || r.pick(g.level === 2 ? PASSAGES.filter(x => x.level === 2) : pool);
  const qs = r.shuffle(p.qs).slice(0, g.qs || 3).map(q => ({ q: q[0], answer: q[1], options: r.shuffle(q.slice(1)) }));
  return {
    kind: 'vread', title2: p.title, emoji: p.emoji, scene: p.scene, text: p.text, qs, expr: p.title,
    say: pair('Đọc đoạn văn (bấm 🔊 để nghe), rồi trả lời từng câu hỏi bên dưới.', 'Read the passage (press 🔊 to hear it), then answer each question below.'),
    hints: [pair('Câu trả lời luôn có trong đoạn văn. Tìm câu có từ giống trong câu hỏi.', 'The answer is always in the passage. Find the sentence with the same words as the question.'),
      pair('Đọc lại chậm từng câu, lấy ngón tay dò theo dòng chữ.', 'Read each sentence again slowly, following the line with your finger.')],
  };
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const q of lv.qs) if (q.options.filter(o => o === q.answer).length !== 1 || new Set(q.options).size !== q.options.length || q.options.length < (lv.own ? 2 : 3)) return bad(id, `câu hỏi sai: ${q.q}`);
  return `đọc hiểu "${lv.title2}": ${lv.qs.map(q => q.q).join(' / ')}`;
}

// Look of this game (added to the page once, after css/style.css).
export const css = `
.vr-scene { position: relative; height: 6.5rem; border-radius: 14px; overflow: hidden; background: linear-gradient(#bfe6ff, #eaf7ff); margin-bottom: .6rem; }
.vr-ground { position: absolute; left: 0; right: 0; bottom: 0; height: 1.6rem; background: #9fdf7f; }
.vr-sun { position: absolute; top: .3rem; right: 1rem; font-size: 2rem; animation: vr-spin 14s linear infinite; }
.vr-cloud { position: absolute; font-size: 2rem; opacity: .9; animation: vr-drift 18s linear infinite; }
.vr-cloud.c1 { top: .4rem; } .vr-cloud.c2 { top: 1.6rem; animation-duration: 26s; animation-delay: -9s; }
.vr-prop { position: absolute; bottom: .7rem; left: calc(18% + var(--i) * 24%); font-size: 2.6rem; line-height: 1; animation: vr-bob 2s ease-in-out calc(var(--i) * .4s) infinite; }
.vr-prop.p0 { font-size: 3.2rem; }
@keyframes vr-drift { from { left: -15%; } to { left: 110%; } }
@keyframes vr-spin { to { transform: rotate(360deg); } }
@keyframes vr-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.vr-text { background: color-mix(in srgb, var(--card) 92%, #fde68a); border-radius: 16px; padding: .8rem 1rem; border: 2px solid var(--line); }
.vr-text h2 { display: flex; align-items: center; gap: .5rem; margin: 0 0 .4rem; }
.vr-text p { font-size: clamp(1.05rem, 3.6vw, 1.25rem); line-height: 1.7; margin: 0; white-space: pre-line; }
.vr-ask { font-size: clamp(1.05rem, 3.8vw, 1.3rem); font-weight: 800; margin: 1rem 0 .5rem; }
.vr-opts { display: grid; gap: .5rem; }
.vr-opt { justify-content: flex-start; text-align: left; font-size: clamp(1rem, 3.6vw, 1.2rem); padding: .7em 1em; }
.vr-opt.ok { background: #22c55e; color: #fff; border-color: #16a34a; }
.vr-opt:disabled { opacity: .45; }
`;

export default { kind: 'vread', icon: '📖', gen: genVread, screen: vread, check, css };
