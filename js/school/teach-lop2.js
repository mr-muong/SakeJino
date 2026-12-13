// "Bíp giảng bài": short animated teaching before a grade-2 lesson (our own scenes and words, following the
// textbook topic only). Key = lesson id. Each step: { say: [vi, en], show: () => html } (built from pics.js).
import { it, tray, many, eq, row, col, arrow, bubble, card, big, weight, scale, jar, can } from './pics.js';
import { UNITS } from '../words.js';

const S = (vi, en, show) => ({ say: [vi, en], show });
// A speaker button inside a scene: tapping it reads `text` aloud in Vietnamese (the passage, not Bíp's line)
const readBtn = (text, delay = 0) => `<button class="btn icon p-read" style="--d:${delay}s" data-read="${text.replace(/"/g, '&quot;')}" aria-label="🔊">🔊</button>`;

export const TEACH = {
  // ───── Toán · CĐ2 Phép cộng, phép trừ trong phạm vi 20 ─────
  'h2-toan-2b7': [
    S('Có 8 quả táo đỏ và 5 quả táo xanh. Cộng lại là bao nhiêu quả?', 'There are 8 red apples and 5 green apples. How many altogether?',
      () => col(row(tray(many(8, '🍎')), tray(many(5, '🍏', 'pop', 1)), ''), eq('8 + 5 = <b>?</b>', 1.8))),
    S('Khay bên trái có 10 ô, còn trống 2 ô. Lấy 2 quả từ khay bên phải bỏ sang cho đủ 10.', 'The left tray has 10 spaces and 2 are empty. Move 2 apples across to make 10.',
      () => col(row(tray([...many(8, '🍎', 'none'), it('🍏', 'arrive', 0.9), it('🍏', 'arrive', 1.3)]), arrow('2', 0.2),
        tray([it('🍏', 'leave', 0.6), it('🍏', 'leave', 1), ...many(3, '🍏', 'none')])))),
    S('Khay trái đủ 10 quả. Khay phải còn 3 quả. 10 với 3 là 13.', 'The left tray has 10. The right tray has 3 left. 10 and 3 make 13.',
      () => col(row(tray([...many(8, '🍎', 'none'), ...many(2, '🍏', 'none')], { label: '10' }), tray(many(3, '🍏', 'none'), { label: '3' })),
        eq('8 + 5 = 10 + 3 = <b>13</b>', 0.6))),
    S('Mẹo: tách số sau để làm tròn 10 với số trước. 9 cộng 4: tách 4 thành 1 và 3, 9 với 1 là 10, thêm 3 là 13.', 'Tip: split the second number to make 10 first. 9 plus 4: split 4 into 1 and 3; 9 and 1 make 10, plus 3 is 13.',
      () => col(eq('9 + 4'), row(card('9 + <span class="hl">1</span> = 10', 'cap', 0.8), card('10 + 3 = 13', 'cap', 1.6)), big('🧠', 'pop', 2.4))),
  ],
  'h2-toan-2b11': [
    S('Có 13 cái bánh: một khay đầy 10 cái và 3 cái lẻ. Bíp ăn 5 cái thì còn mấy cái?', 'There are 13 cakes: a full tray of 10 and 3 more. If Bip eats 5, how many are left?',
      () => col(row(tray(many(10, '🧁')), tray(many(3, '🧁', 'pop', 1.3))), eq('13 − 5 = <b>?</b>', 1.9))),
    S('Ăn 3 cái lẻ trước.', 'Eat the 3 extra ones first.',
      () => col(row(tray(many(10, '🧁', 'none')), tray([it('🧁', 'eat', 0.4), it('🧁', 'eat', 0.8), it('🧁', 'eat', 1.2)])), bubble('😋 3', 1.5))),
    S('Còn phải ăn thêm 2 cái nữa, lấy ở khay 10 cái.', 'Two more to eat, from the tray of 10.',
      () => col(row(tray([...many(8, '🧁', 'none'), it('🧁', 'eat', 0.4), it('🧁', 'eat', 0.8)]), tray([])), bubble('😋 3 + 2 = 5', 1.2))),
    S('Khay còn 8 cái. Vậy 13 trừ 5 bằng 8.', '8 are left on the tray. So 13 take away 5 is 8.',
      () => col(tray(many(8, '🧁', 'none'), { label: '8' }), eq('13 − 5 = <b>8</b>', 0.4))),
  ],
  'h2-toan-2b10': [
    S('Ôi, chú bọ làm sai một phép tính: 7 cộng 6 bằng 12.', 'Oh no, a bug wrote a wrong sum: 7 plus 6 equals 12.',
      () => col(row(eq('7 + 6 = <b>12</b>'), it('🐞', 'wiggle', 0.5)))),
    S('Kiểm tra bằng cách đếm: 7 thêm 3 là 10, thêm 3 nữa là 13. Không phải 12!', 'Check by counting: 7 and 3 make 10, and 3 more make 13. Not 12!',
      () => col(row(tray([...many(7, '🔵', 'none'), ...many(3, '🟢', 'arrive', 0.5, 0.2)]), tray(many(3, '🟢', 'pop', 1.5, 0.2))), eq('7 + 6 = <b>13</b>', 2.3))),
    S('Sửa 12 thành 13. Đúng rồi thì chú bọ bay mất!', 'Change 12 to 13. When it is right, the bug flies away!',
      () => col(row(eq('7 + 6 = <b>13</b> ✓'), it('🐞', 'fly', 0.6)))),
    S('Mẹo: thử lại bằng phép trừ. 13 trừ 6 bằng 7, khớp với số đầu. Phép tính đúng!', 'Tip: check with take-away. 13 minus 6 is 7, the first number. The sum is right!',
      () => col(eq('13 − 6 = <b>7</b>'), big('👍', 'pop', 0.8))),
  ],
  'h2-toan-2b14': [
    S('Mỗi mảnh ghép có một phép tính. Ô trên bảng ghi kết quả.', 'Each jigsaw piece has a sum. The squares on the board show answers.',
      () => row(card('6 + 7', 'cap', 0, '🧩'), arrow('', 0.6, '➡'), card('13', '', 1, '⬜'))),
    S('Tính 6 cộng 7: 6 thêm 4 là 10, thêm 3 là 13. Kéo mảnh vào ô số 13.', 'Work out 6 plus 7: 6 and 4 make 10, plus 3 is 13. Drag the piece onto 13.',
      () => col(row(card('6 + 7 = 13', 'cap moved', 0.3, '🧩'), it('✅', 'pop', 1.2)), bubble('6 + 4 = 10, 10 + 3 = 13', 0.8))),
    S('Ghép đủ các mảnh là hiện ra bức tranh!', 'Place every piece and a picture appears!',
      () => col(big('🦒', 'pop', 0.3), many(5, '⭐', 'pop', 0.9).join(''))),
  ],

  // ───── Toán · CĐ3 Khối lượng (kg), dung tích (lít) ─────
  'h2-toan-3b15': [
    S('Đây là cái cân đĩa. Hai đĩa nặng bằng nhau thì đòn cân nằm ngang.', 'This is a pan balance. When both sides weigh the same, the beam is level.',
      () => scale({ from: 0, to: 0 })),
    S('Đặt bao gạo lên đĩa bên trái. Đĩa trái nặng hơn nên chúc xuống.', 'Put a bag of rice on the left pan. It is heavier, so it goes down.',
      () => scale({ from: 0, to: -14, left: it('🌾', 'drop', 0) })),
    S('Đặt quả cân 1 ki-lô-gam và 2 ki-lô-gam lên đĩa phải. Cân nằm ngang: bao gạo nặng 3 ki-lô-gam.', 'Put 1 kg and 2 kg weights on the right pan. The beam is level: the rice weighs 3 kilograms.',
      () => scale({ from: -14, to: 0, left: '🌾', right: weight(1, 0.1) + weight(2, 0.5), delay: 0.8, label: '🌾 = 1 + 2 = 3 kg' })),
    S('Ki-lô-gam là đơn vị đo độ nặng, viết tắt là kg.', 'The kilogram measures how heavy things are. We write kg.',
      () => row(big('kg', 'pop'), weight(1, 0.6), weight(2, 0.9), weight(5, 1.2))),
  ],
  'h2-toan-3b16': [
    S('Lít dùng để đo nước, sữa, dầu ăn. Lít viết tắt là chữ l.', 'Litres measure water, milk or oil. We write l.',
      () => row(big('🥛', 'pop'), big('🧴', 'pop', 0.3), big('🛢️', 'pop', 0.6), big('l', 'pop', 1))),
    S('Rót một can 1 lít vào cái bình: nước dâng lên tới vạch 1 lít.', 'Pour a 1-litre can into the jar: the water rises to the 1 l mark.',
      () => jar({ from: 0, to: 1, pour: true, delay: 0.6 })),
    S('Rót thêm 2 can nữa. 1 lít cộng 1 lít cộng 1 lít là 3 lít.', 'Pour 2 more cans. 1 l plus 1 l plus 1 l makes 3 l.',
      () => col(jar({ from: 1, to: 3, pour: true, delay: 0.6 }), eq('1 l + 1 l + 1 l = <b>3 l</b>', 2.4))),
    S('Trong trò chơi, bé rót nước qua lại giữa các can để được đúng số lít cần tìm.', 'In the game, pour water between the cans to get exactly the litres you need.',
      () => row(can(5, 5, 0.3, 2), arrow('3 l', 0.5, '➡'), can(3, 0, 0.3, 3))),
  ],
  'h2-toan-3b17': [
    S('Quả cân có thể đặt ở cả hai đĩa!', 'Weights can go on both pans!',
      () => scale({ from: 0, to: 0, left: '🌾' + weight(1, 0.3), right: weight(3, 0.7) })),
    S('Bao gạo cùng quả cân 1 ki-lô-gam nặng bằng quả cân 3 ki-lô-gam, vì cân nằm ngang.', 'The rice and the 1 kg weight weigh the same as the 3 kg weight: the beam is level.',
      () => scale({ from: 8, to: 0, left: '🌾' + weight(1, 0, ''), right: weight(3, 0, ''), label: '🌾 + 1 = 3' })),
    S('Vậy bao gạo nặng 3 trừ 1, bằng 2 ki-lô-gam.', 'So the rice weighs 3 minus 1: 2 kilograms.',
      () => col(eq('🌾 = 3 − 1 = <b>2 kg</b>'), big('🎉', 'pop', 0.8))),
  ],
  'h2-toan-3b17d': [
    S('Can to có 8 lít nước. Còn can 5 lít và can 3 lít đang rỗng. Chia đôi cho hai bạn, mỗi bạn 4 lít.', 'The big can holds 8 litres. The 5 l and 3 l cans are empty. Share it: 4 litres each.',
      () => row(can(8, 8, 0), can(5, 0, 0), can(3, 0, 0))),
    S('Không có vạch đo, chỉ rót đầy hoặc rót hết. Rót can 8 sang can 5: can 8 còn 3 lít.', 'There are no marks: pour until one can is full or empty. Pour 8 into 5: the 8 l can has 3 left.',
      () => row(can(8, 8, 0.4, 3), arrow('', 0.3, '➡'), can(5, 0, 0.4, 5), can(3, 0, 0))),
    S('Mẹo: sau mỗi lần rót, đếm số lít trong từng can. Thử từng bước, đi lùi được thì cứ thử lại!', 'Tip: after each pour, count the litres in each can. Try step by step; you can always start again!',
      () => col(row(card('8 → 3', 'cap', 0.2), card('5 → 5', 'cap', 0.5), card('3 → 0', 'cap', 0.8)), big('🤔', 'bob', 1.2))),
  ],

  // ───── Tiếng Việt · Em lớn lên từng ngày ─────
  'h2-tv-1b8': [
    S('Từ chỉ sự vật là tên gọi của người, con vật, đồ vật, cây cối. Ví dụ: con mèo, quả bóng, cái cây.', 'Words for things name people, animals, objects and plants: cat, ball, tree.',
      () => row(card('con mèo', 'vat', 0, '🐱'), card('quả bóng', 'vat', 0.4, '⚽'), card('cái cây', 'vat', 0.8, '🌳'), card('cô giáo', 'vat', 1.2, '👩‍🏫'))),
    S('Từ chỉ hoạt động là việc làm, như chạy, nhảy, đá bóng.', 'Action words tell what someone does: run, jump, kick a ball.',
      () => col(it('🐈', 'run'), row(card('chạy', 'hd', 0.3, '🏃'), card('nhảy dây', 'hd', 0.7, '🤸'), card('đá bóng', 'hd', 1.1, '⚽')))),
    S('Hỏi "Đây là ai, con gì, cái gì?" thì ra từ chỉ sự vật. Hỏi "Đang làm gì?" thì ra từ chỉ hoạt động.', 'Ask "Who or what is it?" for a thing word. Ask "What is it doing?" for an action word.',
      () => row(col(bubble('Con gì? 🤔'), card('con mèo', 'vat', 0.4, '🐱')), col(bubble('Làm gì? 🤔', 0.8), card('chạy', 'hd', 1.2, '🏃')))),
    S('Con mèo, là sự vật, đang chạy, là hoạt động. Giờ bé kéo từ vào đúng giỏ nhé!', 'The cat is the thing; running is the action. Now drag each word into the right basket!',
      () => col(row(card('Con mèo', 'vat', 0, '🐱'), card('đang chạy', 'hd', 0.5, '🏃')), row(it('🧺', 'pop', 1), it('🧺', 'pop', 1.2)))),
  ],
  'h2-tv-1b4': [
    S('Các từ bị xáo trộn rồi: trường, Bố, em, đưa, đến.', 'The words are all mixed up: trường, Bố, em, đưa, đến.',
      () => row(card('trường', '', 0, ''), card('Bố', 'cap', 0.2), card('em', '', 0.4), card('đưa', '', 0.6), card('đến', '', 0.8)).replace(/p-card /g, 'p-card wiggle ')),
    S('Câu bắt đầu bằng "Ai?". Chữ viết hoa "Bố" đứng đầu câu.', 'The sentence starts with "Who?". The capital word "Bố" goes first.',
      () => col(card('Bố', 'cap moved', 0.2), bubble('Ai? → Bố 👨', 0.8))),
    S('Tiếp theo là "làm gì?": đưa em đến trường.', 'Then "doing what?": đưa em đến trường.',
      () => row(card('Bố', 'cap', 0), card('đưa', 'hd moved', 0.3), card('em', 'moved', 0.6), card('đến', 'moved', 0.9), card('trường.', 'moved', 1.2), it('🏫', 'pop', 1.6))),
    S('Đọc lại cả câu: Bố đưa em đến trường. Nghe hay và đủ ý là đúng!', 'Read the whole sentence: Bố đưa em đến trường. If it sounds right, it is!',
      () => col(eq('Bố đưa em đến trường.', 0.2), row(it('👨', 'bob'), it('🧒', 'bob', 0.3), it('🏫', 'pop', 0.6)))),
  ],
  'h2-tv-1b1': [
    S('Đọc chậm cả đoạn văn một lần. Bấm cái loa để nghe đọc.', 'Read the whole passage slowly once. Tap the speaker to hear it.',
      () => col(`<p class="p-text">Sáng nay, Nam dậy sớm. Nam tưới cây trong vườn. Bông hoa hồng nở đỏ thắm.</p>`, row(it('🧒', 'bob'), it('🌹', 'pop', 0.6), readBtn('Sáng nay, Nam dậy sớm. Nam tưới cây trong vườn. Bông hoa hồng nở đỏ thắm.', 1)))),
    S('Đọc câu hỏi, tìm từ quan trọng: "Nam tưới cây ở đâu?"', 'Read the question and find the key words: "Where does Nam water the plants?"',
      () => col(eq('Nam <span class="hl">tưới cây</span> ở <span class="hl">đâu</span>?'), big('🔎', 'bob', 0.5))),
    S('Tìm trong đoạn văn câu có chữ "tưới cây". Câu trả lời nằm ngay đó: trong vườn!', 'Find "tưới cây" in the passage. The answer is right there: in the garden!',
      () => col(`<p class="p-text">Sáng nay, Nam dậy sớm. Nam <mark style="--d:1.2s">tưới cây</mark> <mark style="--d:1.8s">trong vườn</mark>. Bông hoa hồng nở đỏ thắm.</p>`,
        `<span class="p-glass" style="--d:0s">🔎</span>`, card('trong vườn ✓', 'dd', 2.4, '🏡'))),
  ],
};
TEACH['h2-toan-3b17'] = [...TEACH['h2-toan-3b17'], ...TEACH['h2-toan-3b17d']];
delete TEACH['h2-toan-3b17d'];

// ───── Toán · CĐ5–6 (Bài 25, 26, 29, 30) ─────
const svg = (body, h = 130) => `<svg class="p-svg" viewBox="0 0 300 ${h}" role="img">${body}</svg>`;
const pt = (x, y, n, dl = 0) => `<g class="p-gpop" style="--d:${dl}s"><circle cx="${x}" cy="${y}" r="7" fill="#e11d48"/><text x="${x}" y="${y - 13}" text-anchor="middle" font-weight="800" font-size="19">${n}</text></g>`;
const seg = (x1, y1, x2, y2, dl = 0, c = '#2563eb') => `<line class="p-gdraw" style="--d:${dl}s" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;

Object.assign(TEACH, {
  'h2-toan-5b25': [
    S('Đây là một điểm. Người ta đặt tên điểm bằng chữ in hoa, như điểm A.', 'This is a point. We name points with capital letters, like point A.',
      () => svg(pt(150, 70, 'A', 0.3))),
    S('Nối điểm A với điểm B bằng thước, ta được đoạn thẳng AB. Đoạn thẳng có hai đầu.', 'Join A and B with a ruler: you get segment AB. A segment has two ends.',
      () => svg(pt(50, 80, 'A') + pt(250, 50, 'B', 0.3) + seg(50, 80, 250, 50, 0.8))),
    S('Kéo dài đoạn thẳng mãi về hai phía, ta được một đường thẳng. Đường thẳng không có đầu.', 'Make the segment longer and longer both ways: you get a straight line. It has no ends.',
      () => svg(seg(0, 95, 300, 35, 0.2) + pt(100, 75, 'A', 0.1) + pt(200, 55, 'B', 0.1) + `<text x="20" y="120" class="p-gpop" style="--d:1.4s" font-size="22">⬅</text><text x="262" y="25" class="p-gpop" style="--d:1.4s" font-size="22">➡</text>`)),
    S('Còn đây là đường cong: nó uốn lượn, không thẳng.', 'And this is a curved line: it bends, it is not straight.',
      () => svg(`<path class="p-gdraw" style="--d:.2s" d="M20 100 C 80 10, 150 10, 180 70 S 260 120, 285 40" stroke="#16a34a" stroke-width="4" fill="none"/>`)),
    S('Ba điểm cùng nằm trên một đường thẳng gọi là ba điểm thẳng hàng. Đặt thước thử là biết!', 'Three points on one straight line are "in a row". Check with a ruler!',
      () => svg(pt(50, 100, 'A') + pt(150, 70, 'B', 0.3) + pt(250, 40, 'C', 0.6) + `<line class="p-gpop" style="--d:1.2s" x1="30" y1="106" x2="270" y2="34" stroke="#f59e0b" stroke-width="14" stroke-opacity=".35" stroke-linecap="round"/>`)
        + row(card('A, B, C thẳng hàng ✓', 'cap', 1.8))),
  ],
  'h2-toan-5b26': [
    S('Đường gấp khúc gồm nhiều đoạn thẳng nối tiếp nhau, như đường đi của chú kiến.', 'A broken line is made of segments joined end to end, like an ant\'s path.',
      () => svg(seg(30, 100, 110, 40, 0.2) + seg(110, 40, 190, 100, 0.8) + seg(190, 100, 270, 40, 1.4) + pt(30, 100, 'A') + pt(110, 40, 'B', 0.6) + pt(190, 100, 'C', 1.2) + pt(270, 40, 'D', 1.8))),
    S('Độ dài đường gấp khúc là tổng độ dài các đoạn thẳng: 3 cm cộng 4 cm cộng 2 cm bằng 9 cm.', 'Its length is the sum of the segments: 3 cm + 4 cm + 2 cm = 9 cm.',
      () => col(svg(seg(30, 100, 110, 40) + seg(110, 40, 190, 100) + seg(190, 100, 270, 40) + `<text x="55" y="60" font-weight="800">3 cm</text><text x="160" y="60" font-weight="800">4 cm</text><text x="240" y="90" font-weight="800">2 cm</text>`),
        eq('3 + 4 + 2 = <b>9</b> (cm)', 0.6))),
    S('Hình có bốn cạnh và bốn đỉnh là hình tứ giác. Hình vuông, hình chữ nhật cũng là hình tứ giác.', 'A shape with four sides and four corners is a four-sided shape (quadrilateral). Squares and rectangles are too.',
      () => row(svg(`<polygon class="p-gpop" points="40,100 90,30 170,45 140,110" fill="#fde68a" stroke="#a16207" stroke-width="3"/><rect class="p-gpop" style="--d:.5s" x="190" y="35" width="80" height="70" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="3"/>`),
        card('4 cạnh · 4 đỉnh', 'cap', 1))),
  ],
  'h2-toan-6b29': [
    S('Một ngày có 24 giờ, tính từ 12 giờ đêm hôm trước đến 12 giờ đêm hôm sau.', 'A day has 24 hours, from midnight to the next midnight.',
      () => col(big('🌅🌞🌙', 'pop'), eq('1 ngày = <b>24</b> giờ', 0.6))),
    S('Buổi sáng từ 1 đến 10 giờ, trưa 11, 12 giờ, chiều từ 13 đến 18 giờ, tối từ 19 đến 21 giờ, đêm từ 22 đến 24 giờ.', 'Morning 1–10, noon 11–12, afternoon 13–18, evening 19–21, night 22–24.',
      () => row(card('Sáng 1–10', 'cap', 0, '🌅'), card('Trưa 11–12', 'cap', 0.4, '☀️'), card('Chiều 13–18', 'cap', 0.8, '🌇'), card('Tối 19–21', 'cap', 1.2, '🌆'), card('Đêm 22–24', 'cap', 1.6, '🌙'))),
    S('15 giờ còn gọi là 3 giờ chiều: lấy 15 trừ 12 bằng 3.', '15:00 is also 3 in the afternoon: 15 take away 12 is 3.',
      () => col(eq('15 − 12 = <b>3</b>'), card('15 giờ = 3 giờ chiều', 'cap', 0.8, '🌇'))),
    S('Một giờ có 60 phút. Kim dài chỉ số 6 là 30 phút, gọi là giờ rưỡi. Kim dài chỉ số 3 là 15 phút.', 'An hour has 60 minutes. The long hand on 6 is 30 minutes (half past). On 3 it is 15 minutes.',
      () => col(eq('1 giờ = <b>60</b> phút'), row(card('8 giờ 30 phút', 'cap', 0.6, '🕣'), card('8 giờ 15 phút', 'cap', 1, '🕗')))),
  ],
  'h2-toan-6b30': [
    S('Tờ lịch tháng cho biết mỗi ngày là thứ mấy. Cột đầu là các ngày cùng một thứ.', 'A month page shows the weekday of each date. Each column is one weekday.',
      () => col(big('🗓️', 'pop'), row(card('Thứ Hai', 'cap', 0.4), card('Thứ Ba', 'cap', 0.6), card('…', 'cap', 0.8), card('Chủ nhật', 'cap', 1)))),
    S('Một tuần có 7 ngày. Ngày 5 là thứ Hai thì 7 ngày sau, ngày 12, cũng là thứ Hai.', 'A week has 7 days. If the 5th is a Monday, the 12th (7 days later) is a Monday too.',
      () => col(eq('5 + 7 = <b>12</b>'), card('Thứ Hai → Thứ Hai', 'cap', 0.8))),
    S('Tháng có 30 hoặc 31 ngày, riêng tháng Hai có 28 hoặc 29 ngày. Đếm ngày cuối cùng trên tờ lịch là biết!', 'Months have 30 or 31 days; February has 28 or 29. Look at the last date on the page!',
      () => row(card('30', 'cap', 0), card('31', 'cap', 0.3), card('28 / 29', 'cap', 0.6, '❄️'))),
  ],
  // ───── Tiếng Việt · Bài 26 (iên / yên / uyên) ─────
  'h2-tv-4b26': [
    S('Hôm nay mình học viết vần iên, yên và uyên.', 'Today: the rhymes iên, yên and uyên.',
      () => row(card('iên', 'cap', 0), card('yên', 'cap', 0.3), card('uyên', 'cap', 0.6))),
    S('Khi không có âm đầu, ta viết yê: yên, yến.', 'With no first consonant we write yê: yên, yến.',
      () => row(card('bình yên', 'cap', 0, '😌'), card('chim yến', 'cap', 0.4, '🐦'))),
    S('Có âm đầu thì viết iê: kiến, tiền, tiên.', 'After a consonant we write iê: kiến, tiền, tiên.',
      () => row(card('con kiến', 'cap', 0, '🐜'), card('đồng tiền', 'cap', 0.4, '🪙'), card('cô tiên', 'cap', 0.8, '🧚'))),
    S('Đứng sau u thì lại viết yê: khuyên, thuyền.', 'After u we write yê again: khuyên, thuyền.',
      () => row(card('lời khuyên', 'cap', 0, '🗣️'), card('con thuyền', 'cap', 0.4, '⛵'))),
  ],
});

// ───── Tiếng Anh · new words of each unit (Unit 1–16): one step per word, then Bíp says it in English ─────
const KEY = { 1: ['pasta', 'popcorn', 'pizza'], 2: ['kite', 'bike', 'kitten'], 3: ['sail', 'sand', 'sea'], 4: ['rainbow', 'river', 'road'],
  5: ['question', 'square', 'quiz'], 6: ['box', 'fox', 'ox'], 7: ['jam', 'juice', 'jelly'], 8: ['village', 'van', 'volleyball'], 9: ['yogurt', 'yam', 'yoyo'], 10: ['zoo', 'zebu', 'zebra'], 11: ['sliding', 'riding', 'driving'],
  12: ['grapes', 'cake', 'table'], 13: ['eleven', 'thirteen', 'fifteen'], 14: ['brother', 'sister', 'grandmother'], 15: ['shirt', 'shoes', 'shorts'], 16: ['tent', 'teapot', 'blanket'] };
for (const [n, keys] of Object.entries(KEY)) {
  const u = UNITS.find(x => x.n === +n); if (!u) continue;
  const words = keys.map(k => u.words.find(w => w[0] === k)).filter(Boolean);
  const topic = TEACH_TA_TOPIC(n);
  TEACH[`h2-ta-${topic}u${n}a`] = [
    S(`Unit ${n}: ${u.topic[0]}. Mình học ${words.length} từ mới, đều có âm "${u.sound}".`, `Unit ${n}: ${u.topic[1]}. ${words.length} new words, all with the sound "${u.sound}".`,
      () => row(...words.map(([en, , e], i) => card(en, 'cap', i * 0.4, e)))),
    ...words.map(([en, vi, e]) => ({ ...S(`"${en}" nghĩa là ${vi}. Nghe Bíp đọc nhé!`, `"${en}" means ${vi}. Listen!`, () => col(big(e, 'pop'), card(en, 'cap en-word', 0.5))), en })),
  ];
}
function TEACH_TA_TOPIC(n) { return n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 6 : n <= 14 ? 7 : 8; }
