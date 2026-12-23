// The cube course: belts from easy to hard (3×3, then 4×4 and bigger), each with its lessons.
// kinds: tap = find small cubes, follow = do the turns shown, solve = reach the goal from a set-up cube.
// A 'solve' round is a solution; the cube starts from the finished picture turned back (tools/kiem-tra-khoi.mjs checks
// that every round starts unfinished and that its solution reaches the goal).
const FLOWER = 'F2 R2 B2 L2';                 // from the solved cube: the four white petals around yellow
const SPELL = "R U R' U'";                     // 'phải lên, trên trái, phải xuống, trên phải'
// the corner is home on the third beat, so a solution leaves out the last 'trên phải'
const home = (...parts) => parts.join(' ').replace(/ U'$/, '');
const lv = (id, kind, title, say, more) => ({ id: `rb-${id}`, key: id, kind, title, say, ...more });

export const BELTS = [
  { id: 1, icon: '🌱', size: 3, name: ['Làm quen', 'First steps'], sub: ['Tâm, cạnh, góc và cách xoay', 'Centres, edges, corners and turning'], levels: [
    lv('1-1', 'tap', ['Sáu ô tâm', 'Six centres'], ['Ô ở giữa mỗi mặt là ô tâm, nó không bao giờ đổi chỗ. Chạm đủ 6 ô tâm nhé! Kéo để xem mặt sau.', 'The middle of each face is a centre and it never moves. Tap all 6! Drag to see the back.'], { what: 'centre', n: 6 }),
    lv('1-2', 'tap', ['Khối cạnh', 'Edges'], ['Khối cạnh có 2 màu, nằm giữa hai góc. Chạm 5 khối cạnh khác nhau.', 'An edge has 2 colours and sits between two corners. Tap 5 different edges.'], { what: 'edge', n: 5 }),
    lv('1-3', 'tap', ['Khối góc', 'Corners'], ['Khối góc có 3 màu. Cả khối có 8 góc, con tìm đủ 8 nhé!', 'A corner has 3 colours. There are 8 of them: find them all!'], { what: 'corner', n: 8 }),
    lv('1-4', 'follow', ['Xoay từng mặt', 'Turn each face'], ['Nút nào sáng thì bấm nút đó. Nhìn xem mặt nào đang xoay.', 'Press the button that lights up. Watch which face turns.'], { rounds: ["R L' U F D' B"] }),
    lv('1-5', 'solve', ['Xoay một lần', 'One turn'], ['Có một mặt bị xoay lệch. Xoay lại một lần cho đủ màu!', 'One face is turned. Turn it back to finish the colours!'], { goal: 'solved', rounds: ["R'", 'U', "F'", 'L'] }),
    lv('1-6', 'solve', ['Xoay hai lần', 'Two turns'], ['Lần này hai mặt bị lệch. Mặt nào xoay sau thì trả lại trước.', 'Two faces are turned now. Undo the last one first.'], { goal: 'solved', rounds: ["U' R'", 'F U', "L U'"] }),
  ] },
  { id: 2, icon: '🌼', size: 3, name: ['Bông hoa và dấu cộng', 'The flower and the cross'], sub: ['4 cánh trắng quanh tâm vàng, rồi dấu cộng trắng', 'Four white petals around yellow, then the white cross'], levels: [
    lv('2-1', 'solve', ['Cánh hoa cuối', 'The last petal'], ['Tâm vàng là nhụy, 4 cạnh trắng là cánh hoa. Đưa cánh còn thiếu lên.', 'Yellow is the middle, 4 white edges are the petals. Bring up the missing one.'], { goal: 'flower', from: FLOWER, focus: 'edges', rounds: ["F'", 'R', "L'"] }),
    lv('2-2', 'solve', ['Cánh ở dưới đáy', 'A petal at the bottom'], ['Cánh trắng nằm dưới đáy thì xoay mặt đó hai lần.', 'When the petal is at the bottom, turn that face twice.'], { goal: 'flower', from: FLOWER, focus: 'edges', rounds: ['F2', 'R2', 'L2 F2'] }),
    lv('2-3', 'solve', ['Nhường chỗ', 'Make room'], ['Đừng làm rơi cánh đã có. Xoay mặt trên để chỗ trống đến đón cánh mới.', 'Do not drop a petal. Turn the top so the empty place meets the new petal.'], { goal: 'flower', from: FLOWER, focus: 'edges', rounds: ["U R", "F' U L'", "U2 F'"] }),
    lv('2-4', 'solve', ['Cánh bị lật', 'A flipped petal'], ['Cánh này quay lưng ra ngoài. Hạ nó xuống, xoay trên, rồi đưa lên lại.', 'This petal looks the wrong way. Take it down, turn the top, bring it up again.'], { goal: 'flower', from: FLOWER, focus: 'edges', rounds: ["F U' R", "R U' B"] }),
    lv('2-5', 'solve', ['Bông hoa đủ cánh', 'The whole flower'], ['Tự làm cả bông hoa: tìm từng cạnh trắng rồi đưa lên.', 'Make the whole flower: find each white edge and bring it up.'], { goal: 'flower', from: FLOWER, focus: 'edges', rounds: ["R F' U L' B", "F2 U' R L2 U B'"] }),
    lv('2-6', 'solve', ['Hoa thành dấu cộng', 'Flower to cross'], ['Màu bên cạnh cánh hoa đã khớp với tâm. Xoay mặt đó hai lần để cánh xuống đáy.', 'The side of the petal matches the centre. Turn that face twice to send it down.'], { goal: 'cross', focus: 'edges', rounds: ['F2 R2', 'F2 R2 B2 L2'] }),
    lv('2-7', 'solve', ['Khớp màu rồi mới hạ', 'Match, then send down'], ['Xoay mặt trên cho màu bên của cánh hoa khớp ô tâm, rồi xoay hai lần.', 'Turn the top until the side colour meets its centre, then turn twice.'], { goal: 'cross', focus: 'edges', rounds: ["U F2", "U' R2 U F2", "U F2 U R2 U' L2"] }),
  ] },
  { id: 3, icon: '🧱', size: 3, name: ['Xong mặt trắng', 'The white face'], sub: ['Câu thần chú 4 nhịp để đưa góc vào nhà', 'A four-beat spell to bring the corners home'], levels: [
    lv('3-1', 'follow', ['Câu thần chú', 'The spell'], ['Phải lên, trên trái, phải xuống, trên phải. Làm theo và đọc to lên nhé!', 'Right up, top left, right down, top right. Do it and say it aloud!'], { rounds: [SPELL, `${SPELL} ${SPELL}`] }),
    lv('3-2', 'solve', ['Đưa một góc về nhà', 'One corner home'], ['Góc trắng đang ở ngay trên nhà của nó. Đọc câu thần chú một lần.', 'The white corner is right above its home. Say the spell once.'], { goal: 'white', focus: 'white', rounds: [home(SPELL)] }),
    lv('3-3', 'solve', ['Đọc lại cho tới khi đúng', 'Say it again'], ['Góc chưa đúng chiều thì đọc tiếp câu thần chú, tới khi trắng nằm dưới đáy.', 'If the corner looks the wrong way, keep saying the spell until white is at the bottom.'], { goal: 'white', focus: 'white', rounds: [home(SPELL, SPELL, SPELL), home(SPELL, SPELL, SPELL, SPELL, SPELL)] }),
    lv('3-4', 'solve', ['Gọi góc đến', 'Call the corner'], ['Xoay mặt trên để góc trắng đứng ngay trên nhà của nó, rồi đọc câu thần chú.', 'Turn the top until the white corner is above its home, then say the spell.'], { goal: 'white', focus: 'white', rounds: [home('U', SPELL), home("U'", SPELL), home('U2', SPELL, SPELL, SPELL)] }),
    lv('3-5', 'solve', ['Hai góc', 'Two corners'], ['Xong một góc thì quay cả khối, để góc tiếp theo ở bên phải phía trước.', 'After one corner, turn the whole cube so the next one is at the front right.'], { goal: 'white', focus: 'white', rounds: [home(SPELL, 'y', SPELL), home('U', SPELL, "y'", 'U', SPELL)], whole: true }),
    lv('3-6', 'follow', ['Phép màu 6 lần', 'The magic of six'], ['Đọc câu thần chú đủ 6 lần. Điều gì xảy ra với cả khối?', 'Say the spell 6 times. What happens to the cube?'], { rounds: [Array(6).fill(SPELL).join(' ')] }),
  ] },
  { id: 4, icon: '🏗️', size: 3, soon: true, name: ['Tầng giữa', 'The middle layer'], sub: ['Đưa 4 cạnh vào tầng hai', 'Four edges into the second layer'] },
  { id: 5, icon: '👑', size: 3, soon: true, name: ['Tầng cuối 3×3', 'The last layer'], sub: ['Dấu cộng vàng, mặt vàng, xong cả khối', 'Yellow cross, yellow face, the whole cube'] },
  { id: 6, icon: '⚡', size: 3, soon: true, name: ['Giải nhanh 3×3', 'Faster 3×3'], sub: ['Đua thời gian, xoay ít bước hơn', 'Against the clock, with fewer turns'] },
  { id: 7, icon: '🚀', size: 4, soon: true, name: ['Khối 4×4', 'The 4×4'], sub: ['Gom ô tâm, ghép cạnh, rồi giải như 3×3', 'Group the centres, pair the edges, then solve it like a 3×3'] },
  { id: 8, icon: '🌌', size: 5, soon: true, name: ['Khối 5×5 đến 7×7', 'From 5×5 to 7×7'], sub: ['Cùng một cách, nhiều lớp hơn', 'The same way, with more layers'] },
];
export const CUBE_LEVELS = BELTS.flatMap(b => (b.levels || []).map(l => ({ ...l, belt: b.id, size: b.size })));
export const cubeLevel = key => CUBE_LEVELS.find(l => l.key === key);
