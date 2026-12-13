// Mini-game 'dayhours' (grade 2, "Ngày – giờ"): a day has 24 hours; the parts of the day; 13 giờ = 1 giờ chiều.
//   modes: 'part' (8 giờ là buổi nào?), 'pm' (15 giờ còn gọi là mấy giờ chiều?), 'when' (an activity: what time is it, in 24 hours?)
// gen: { modes: [...], rounds }
import { quizScreen, pair } from './kit.js';
import { quizProblem } from './shared.js';

// Parts of the day as the grade-2 book counts them
export const PARTS = [['Buổi sáng', 'Morning', 1, 10, '🌅'], ['Buổi trưa', 'Noon', 11, 12, '☀️'], ['Buổi chiều', 'Afternoon', 13, 18, '🌇'],
  ['Buổi tối', 'Evening', 19, 21, '🌆'], ['Ban đêm', 'Night', 22, 24, '🌙']];
export const partOf = h => PARTS.findIndex(p => h >= p[2] && h <= p[3]);
const pmName = h => (h <= 18 ? ['chiều', 'in the afternoon'] : ['tối', 'in the evening']);
// [activity vi, en, picture, hour in 24, how kids say it]
const ACTS = [['Bé đi ngủ', 'Going to bed', '🛏️', 21], ['Cả nhà ăn cơm tối', 'Family dinner', '🍲', 19], ['Bé tan học về nhà', 'Home from school', '🏠', 17],
  ['Bé đá bóng với bạn', 'Football with friends', '⚽', 16], ['Bé học bài buổi chiều', 'Homework', '📚', 15], ['Bé xem phim hoạt hình', 'Cartoons', '📺', 20],
  ['Bé ngủ trưa dậy', 'Up from a nap', '😴', 14]];

function round(r, mode) {
  if (mode === 'part') {
    const h = r.int(1, 24), k = partOf(h);
    const others = r.shuffle(PARTS.map((_, i) => i).filter(i => i !== k)).slice(0, 2);
    const options = r.shuffle([k, ...others]);
    return { mode, h, pic: PARTS[k][4], options: options.map(i => [PARTS[i][0], PARTS[i][1]]), answer: options.indexOf(k), log: `${h} giờ: ${PARTS[k][0].toLowerCase()}`,
      ask: [`${h} giờ là thuộc buổi nào trong ngày?`, `${h} o'clock is in which part of the day?`],
      why: ['Sáng: 1 – 10 giờ. Trưa: 11 – 12 giờ. Chiều: 13 – 18 giờ. Tối: 19 – 21 giờ. Đêm: 22 – 24 giờ.', 'Morning 1–10, noon 11–12, afternoon 13–18, evening 19–21, night 22–24.'] };
  }
  if (mode === 'pm') {
    const h = r.int(13, 21), [vi, en] = pmName(h), right = h - 12;
    const wrong = [h - 10, h - 11, right + 1, right - 1].filter(x => x > 0 && x !== right && x <= 12);
    const opts = r.shuffle([right, ...r.shuffle([...new Set(wrong)]).slice(0, 3)]);
    return { mode, h, pic: PARTS[partOf(h)][4], options: opts.map(x => [`${x} giờ ${vi}`, `${x} o'clock ${en}`]), answer: opts.indexOf(right), log: `${h} giờ = ${right} giờ ${vi}`,
      ask: [`${h} giờ còn gọi là mấy giờ ${vi}?`, `What is ${h}:00 ${en}, said the short way?`],
      why: ['Lấy số giờ trừ đi 12: 15 giờ là 3 giờ chiều, 20 giờ là 8 giờ tối.', 'Take 12 away: 15:00 is 3 in the afternoon, 20:00 is 8 in the evening.'] };
  }
  const [vi, en, pic, h] = r.pick(ACTS), [pvi, pen] = pmName(h), short = h - 12;
  const wrong = [short, h - 10, h + 1, h - 1].filter(x => x !== h && x > 0 && x <= 24);
  const opts = r.shuffle([h, ...r.shuffle([...new Set(wrong)]).slice(0, 3)]);
  return { mode, h, pic, options: opts.map(x => [`${x} giờ`, `${x}:00`]), answer: opts.indexOf(h), log: `${vi}: ${short} giờ ${pvi} = ${h} giờ`,
    ask: [`${vi} lúc ${short} giờ ${pvi}. Đó là mấy giờ (cách gọi 24 giờ)?`, `${en} at ${short} o'clock ${pen}. What is it on the 24-hour clock?`],
    why: ['Giờ chiều và tối: cộng thêm 12. 7 giờ tối là 19 giờ.', 'Afternoon and evening: add 12. 7 in the evening is 19:00.'] };
}

function genDayhours(def, r) {
  const g = def.gen, modes = g.modes || ['part', 'pm', 'when'], n = g.rounds || 4;
  const rounds = Array.from({ length: n }, (_, i) => round(r, modes[i % modes.length]));
  return {
    kind: 'dayhours', rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair('Một ngày có 24 giờ. Đọc câu hỏi rồi chọn đáp án đúng.', 'A day has 24 hours. Read the question and pick the right answer.'),
    hints: [pair('Một ngày bắt đầu từ 12 giờ đêm hôm trước đến 12 giờ đêm hôm sau.', 'A day goes from midnight to the next midnight.'),
      pair('13 giờ là 1 giờ chiều, 14 giờ là 2 giờ chiều… cứ trừ đi 12.', '13:00 is 1 pm, 14:00 is 2 pm… just take away 12.')],
  };
}

// A 24-hour strip: the parts of the day as coloured blocks, the asked hour marked
function picture(rd) {
  const cells = Array.from({ length: 24 }, (_, i) => {
    const h = i + 1, k = partOf(h);
    return `<span class="dh-h dh-p${k} ${h === rd.h ? 'on' : ''}">${h}</span>`;
  }).join('');
  return `<div class="dh-pic"><span class="dh-big">${rd.pic}</span><div class="dh-strip">${cells}</div></div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  for (const rd of lv.rounds) {
    const pick = rd.options[rd.answer][0];
    if (rd.mode === 'part' && pick !== PARTS[partOf(rd.h)][0]) return bad(id, `sai buổi: ${rd.log}`);
    if (rd.mode === 'pm' && !pick.startsWith(`${rd.h - 12} giờ`)) return bad(id, `sai giờ: ${rd.log}`);
    if (rd.mode === 'when' && pick !== `${rd.h} giờ`) return bad(id, `sai giờ: ${rd.log}`);
  }
  return `ngày – giờ: ${lv.expr}`;
}

export const css = `
.dh-pic { display: grid; justify-items: center; gap: .5rem; }
.dh-big { font-size: 3rem; animation: p-bob 1.6s ease-in-out infinite; }
.dh-strip { display: grid; grid-template-columns: repeat(12, 1fr); gap: 3px; width: min(100%, 30rem); }
.dh-h { font-size: .8rem; font-weight: 800; text-align: center; padding: .25rem 0; border-radius: 6px; color: #1f2937; }
.dh-p0 { background: #fde68a; } .dh-p1 { background: #fdba74; } .dh-p2 { background: #fca5a5; } .dh-p3 { background: #c4b5fd; } .dh-p4 { background: #94a3b8; color: #fff; }
.dh-h.on { outline: 3px solid #e11d48; transform: scale(1.18); animation: p-pop .5s both; }
`;

export default { kind: 'dayhours', icon: '🕰️', gen: genDayhours, screen: quizScreen(picture, ['Bé biết một ngày có 24 giờ rồi!', 'You know a day has 24 hours!']), check, css };
