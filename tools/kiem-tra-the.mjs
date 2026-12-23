// Checks of the collection book (THIET-KE-SUU-TAP.md): the card catalog (js/cards-data.js + the game set in js/cards.js)
// and how cards are given (chest, topics, tests, games, the first sorting of old progress), and the gifts' progress.
// Run: node tools/kiem-tra-the.mjs
const { cardSources, settleCards, SETS, allCards, award, cubeCard, openChest, examCard, backfillCards, ownedCount, has, gameLevel } = await import('../js/cards.js');
const { state, recordWin, useKid } = await import('../js/store.js');
const { allTopics } = await import('../js/school/index.js');
const { LEVELS } = await import('../js/levels.js');
const { progress, checkGifts } = await import('../js/gifts.js');
const { GAMES } = await import('../js/games/index.js');

let bad = 0, n = 0;
const ok = (cond, msg) => { n++; if (cond) console.log(`  ✓ ${msg}`); else { bad++; console.log(`  ✗ ${msg}`); } };

// ── the catalog ──
const keys = allCards().map(c => c.key);
ok(new Set(keys).size === keys.length, `thẻ: ${keys.length} thẻ, không trùng mã`);
ok(keys.length >= 300, 'thẻ: sổ có ít nhất 300 thẻ');
const NEW_EMOJI = cp => cp >= 0x1FA00 || [[0x1F6D5, 0x1F6D7], [0x1F6FA, 0x1F6FC], [0x1F7E0, 0x1F7EB], [0x1F90C, 0x1F90F], [0x1F971, 0x1F971],
  [0x1F972, 0x1F972], [0x1F977, 0x1F978], [0x1F9A3, 0x1F9A4], [0x1F9AB, 0x1F9AD], [0x1F9A5, 0x1F9AA], [0x1F9AE, 0x1F9AF], [0x1F9BA, 0x1F9BF],
  [0x1F9C3, 0x1F9CA], [0x1F9CB, 0x1F9CB], [0x1F9CD, 0x1F9CF], [0x1F90D, 0x1F90F], [0x1F93F, 0x1F93F], [0x1F94D, 0x1F94F]].some(([a, b]) => cp >= a && cp <= b);
const tooNew = allCards().filter(c => [...c.emoji].some(ch => NEW_EMOJI(ch.codePointAt(0))));
ok(!tooNew.length, `thẻ: emoji có trên iPad cũ (Unicode 11)${tooNew.length ? `; mới quá: ${tooNew.map(c => `${c.key} ${c.emoji}`).join(', ')}` : ''}`);
const empty = allCards().filter(c => !c.emoji || !c.name[0] || !c.name[1] || !c.fact[0] || !c.fact[1] || ![0, 1, 2].includes(c.rare));
ok(!empty.length, `thẻ: đủ hình, tên, câu hai thứ tiếng, độ hiếm${empty.length ? `; thiếu: ${empty.map(c => c.key).join(', ')}` : ''}`);
for (const s of SETS) ok(s.list.length > 0 && /^#[0-9a-f]{6}$/i.test(s.color) && s.name[0] && s.icon, `bộ ${s.id}: ${s.list.length} thẻ, màu, tên`);
const kinds = new Set(GAMES.map(g => g.kind).filter(k => k !== 'own'));
const missing = [...kinds].filter(k => !keys.includes(`game.${k}`));
ok(!missing.length, `bộ trò chơi: mỗi loại trò chơi có một thẻ${missing.length ? `; thiếu: ${missing.join(', ')}` : ''}`);

// ── giving cards ──
useKid(1, {}, 'Test');
const chestCard = openChest();
ok(chestCard && chestCard.set && chestCard.set.src === 'chest' && state.chests.length === 1, 'rương ngày: mở được, ra một thẻ của bộ chủ đề');
ok(openChest() === null, 'rương ngày: mỗi ngày một lần');
ok(award('test:1', ['ta']) && award('test:1', ['ta']) === null, 'một nguồn chỉ cho một thẻ');
const tp = allTopics().find(x => x.subject === 'tv' && x.lessons.length >= 2);
const before = ownedCount();
for (const l of tp.lessons) recordWin(l.id, 3, 0);
const tvGot = Object.entries(state.cards).filter(([k, v]) => k.startsWith('tv.') && v.src.startsWith('topic')).length;
ok(tvGot === 2, `học xong một chủ đề Tiếng Việt: một thẻ bộ Tiếng Việt, cả chủ đề 3 sao thêm một thẻ (được ${tvGot})`);
ok(ownedCount() > before + 2, 'thắng bài lần đầu: có thẻ của loại trò chơi');
const kind = tp.lessons[0].parts[0].kind;
ok(gameLevel(kind) >= 1, `thẻ trò chơi ${kind}: lên cấp đồng`);
recordWin(`${tp.id}-on`, 3, 0);
ok(Object.values(state.cards).some(v => v.src === `review:${tp.id}`), 'mở rương ôn tập: một thẻ của môn');
const ex = examCard('h2-tv-k1-gk', 10);
ok(ex && ex.set.id === 'exam' && ex.rare === 2 && examCard('h2-tv-k1-gk', 10) === null, 'bài thi 10 điểm: một thẻ quý bộ Lâu đài, một lần');
ok(examCard('h2-tv-k1-ck', 4) === null, 'bài thi dưới 5 điểm: không có thẻ');
const zone = LEVELS.filter(l => l.zone === 1);
for (const l of zone) recordWin(l.id, 1, 0);
ok(Object.values(state.cards).some(v => v.src === 'zone:1'), 'qua hết vùng 1: một thẻ bộ Robot');

// ── the first sorting of old progress ──
useKid(2, { stars: Object.fromEntries(tp.lessons.map(l => [l.id, 2])), exams: { 'h2-toan-k1-gk': { name: 'x', best: 9 } } }, 'Cũ');
const got = backfillCards();
ok(got >= 3 && Object.values(state.cards).some(v => v.src === `topic:${tp.id}`) && Object.values(state.cards).some(v => v.src === 'exam:h2-toan-k1-gk'),
  `bé đã học trước khi có sổ: nhận thẻ cho chủ đề, đề thi, trò chơi đã xong (${got} thẻ)`);
ok(backfillCards() === 0, 'chỉ làm một lần');
state.gifts = [{ id: 9, name: 'x', goal: { type: 'cards', n: 1 }, from: 0, status: 'open', at: 1 }];
ok(progress(state.gifts[0])[0] === 0, 'thẻ nhận cho bài học trước khi có sổ không tính vào quà');

// ── gifts ──
const t0 = Date.now() - 1000;
state.gifts = [{ id: 1, name: 'Sở thú', goal: { type: 'cards', n: 2 }, from: t0, status: 'open', at: t0 },
  { id: 2, name: 'Kem', goal: { type: 'set', n: 1, set: 'exam' }, from: t0, status: 'open', at: t0 }];
award('test:g1', ['bien']); award('test:g2', ['rung']); examCard('h2-ta-k1-gk', 6);
const [a1, b1] = progress(state.gifts[0]);
ok(b1 === 2 && a1 >= 2, 'quà: đếm thẻ mới từ lúc đặt quà');
ok(checkGifts().length >= 1 && state.gifts[0].status === 'reached', 'quà: đủ điều kiện thì chuyển sang chờ trao');
state.gifts.push({ id: 3, name: 'Sách', goal: { type: 'cards', n: 1 }, from: Date.now() + 5000, status: 'open', at: 1 });
ok(progress(state.gifts[2])[0] === 0, 'quà: thẻ có trước khi đặt quà không tính');

// ── the turning cube ──
const { CUBE_LEVELS, BELTS } = await import('../js/talent/cube-levels.js');
const { keepTime, clock } = await import('../js/talent/cube-race.js');
const { mergeProgress } = await import('../server/merge.mjs');
const { seasonScore } = await import('../server/seasons.mjs');
useKid(4, { cardsInit: 1 }, 'Rubik');
const cubeSrc = () => Object.entries(state.cards).filter(([, v]) => v.src.startsWith('cube:')).map(([k, v]) => `${k.split('.')[0]}|${v.src}`);
const t9 = Date.now() - 1000;
for (const l of CUBE_LEVELS.filter(x => x.belt === 1)) recordWin(l.id, 2, 0);
ok(cubeSrc().join() === 'rubik|cube:belt1', 'Rubik: xong cấp 1 được một thẻ bộ Rubik');
for (const l of CUBE_LEVELS) recordWin(l.id, 3, 0);
for (const n of [2, 3, 4, 5]) cubeCard(n, 170);
const rb = SETS.find(s => s.id === 'rubik'), belts = BELTS.filter(b => b.levels).length;
ok(rb.list.every(c => has(c.key)) && cubeSrc().length === belts * 2 + 6, `Rubik: đủ chỗ lấy hết ${rb.list.length} thẻ của bộ`);
const sc = seasonScore({ cards: state.cards }, { start: t9, end: Date.now() + 1000 });
ok(sc.bad === 0 && sc.cards === cubeSrc().length && sc.sets === 1, 'Rubik: máy chủ nhận các thẻ này trong mùa thi đua');
ok(keepTime('3', 90000, 5) && !keepTime('3', 95000, 6) && keepTime('3', 80000, 7) && state.cubeTimes['3'].best === 80000 && state.cubeTimes['3'].n === 3, 'Rubik: giữ kỷ lục và các lần gần đây');
const mt = mergeProgress({ cubeTimes: { 3: { best: 70000, n: 1, runs: [[4, 70000]] } } }, { cubeTimes: state.cubeTimes }).cubeTimes['3'];
ok(mt.best === 70000 && mt.runs.map(r => r[0]).join() === '7,6,5,4' && mt.n === 4, 'Rubik: hai máy gộp kỷ lục, không mất lần nào');
ok(clock(65432) === '1:05.4' && clock(9900) === '0:09.9' && clock(600000) === '10:00.0', 'Rubik: đồng hồ ghi đúng phút giây');

// ── where the missing cards are (the set page of a school subject) ──
useKid(3, { grade: 2, cardsInit: 1 }, 'Tìm thẻ');
const maths = SETS.find(s => s.id === 'toan');
const src0 = cardSources(maths), t1 = src0[0];
ok(src0.length === 14 && src0.every(x => x.left.length === 3), 'còn lấy thẻ ở đâu: bé mới có 14 chủ đề Toán lớp 2, mỗi chủ đề 3 chỗ');
for (const l of t1.tp.lessons) state.stars[l.id] = 2;
settleCards(maths);
ok(Object.values(state.cards).some(v => v.src === `topic:${t1.tp.id}`), 'chủ đề đã xong mà thiếu thẻ: mở trang bộ thì nhận bù');
ok(cardSources(maths)[0].left.map(x => x.kind).join() === 'review,topic3', 'học xong chủ đề: còn rương ôn tập và 3 sao');
for (const l of t1.tp.lessons) state.stars[l.id] = 3;
state.stars[`${t1.tp.id}-on`] = 1;
ok(cardSources(maths).length === 13 && cardSources(SETS.find(s => s.id === 'bien')).length === 0, 'chủ đề lấy đủ 3 thẻ thì không hiện nữa; bộ của rương ngày không có danh sách');

console.log(bad ? `\n${bad} / ${n} kiểm tra sổ thẻ bị lỗi.` : `\nTất cả ${n} kiểm tra sổ thẻ đều ổn.`);
process.exit(bad ? 1 : 0);
