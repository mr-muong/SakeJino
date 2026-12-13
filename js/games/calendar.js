// Mini-game 'calendar': read a month page (grade 2: days of the week, dates, a week later, days in a month).
//   modes: 'weekday' (date -> day of the week), 'first' (first Saturday… is the …th), 'next' (same day next week), 'count' (days in the month)
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { quizScreen, pair } from './kit.js';
import { quizProblem, numberOptions } from './shared.js';

// Monday first, like Vietnamese calendars
export const WEEK = [['Thứ Hai', 'Monday'], ['Thứ Ba', 'Tuesday'], ['Thứ Tư', 'Wednesday'], ['Thứ Năm', 'Thursday'], ['Thứ Sáu', 'Friday'], ['Thứ Bảy', 'Saturday'], ['Chủ nhật', 'Sunday']];
const SHORT = [['T2', 'Mon'], ['T3', 'Tue'], ['T4', 'Wed'], ['T5', 'Thu'], ['T6', 'Fri'], ['T7', 'Sat'], ['CN', 'Sun']];
const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// day of the week (0 = Monday) of a date; days in a month
export const weekdayOf = (y, m, d) => (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;
export const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

function genCalendar(def, r) {
  const g = def.gen;
  const year = g.year || 2026, month = r.int(0, 11);
  const days = daysIn(year, month), first = weekdayOf(year, month, 1);
  const mVi = `tháng ${month + 1}`, mEn = MONTH_EN[month];
  const rounds = (g.modes || ['weekday', 'first', 'next', 'count']).map(mode => {
    if (mode === 'weekday') {
      const d = r.int(2, days), w = weekdayOf(year, month, d);
      const wrong = r.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3).map(k => (w + k) % 7);
      const opts = r.shuffle([w, ...wrong]);
      return { mode, mark: d, options: opts.map(k => WEEK[k]), answer: opts.indexOf(w), log: `ngày ${d}/${month + 1}: ${WEEK[w][0]}`,
        ask: [`Ngày ${d} ${mVi} là thứ mấy?`, `What day of the week is ${mEn} ${d}?`],
        why: [`Tìm số ${d} trên tờ lịch rồi nhìn lên hàng chữ trên cùng của cột đó.`, `Find ${d} on the page, then look up to the top of its column.`] };
    }
    if (mode === 'first') {
      const w = r.int(0, 6), d = 1 + ((w - first + 7) % 7);
      const o = numberOptions(r, d, [d + 7, d + 1, d - 1, d + 6]);
      return { mode, mark: 0, w, options: o.options, answer: o.answer, log: `${WEEK[w][0]} đầu tiên ${mVi}: ngày ${d}`,
        ask: [`${WEEK[w][0]} đầu tiên của ${mVi} là ngày mấy?`, `What date is the first ${WEEK[w][1]} of ${mEn}?`],
        why: [`Nhìn cột ${SHORT[w][0]}: số nhỏ nhất trong cột đó.`, `Look at the ${SHORT[w][1]} column: its smallest number.`] };
    }
    if (mode === 'next') {
      const d = r.int(1, days - 7), w = weekdayOf(year, month, d);
      const o = numberOptions(r, d + 7, [d + 1, d + 6, d + 8, d + 10]);
      return { mode, mark: d, options: o.options, answer: o.answer, log: `${d} + 7 = ${d + 7}`,
        ask: [`Ngày ${d} là ${WEEK[w][0]}. ${WEEK[w][0]} tuần sau là ngày mấy?`, `${mEn} ${d} is a ${WEEK[w][1]}. What date is the next ${WEEK[w][1]}?`],
        why: ['Một tuần có 7 ngày: cộng thêm 7, hoặc nhìn ô ngay bên dưới.', 'A week has 7 days: add 7, or look at the cell just below.'] };
    }
    const opts = [28, 29, 30, 31];
    return { mode, mark: 0, options: opts, answer: opts.indexOf(days), log: `${mVi} có ${days} ngày`,
      ask: [`${mVi[0].toUpperCase() + mVi.slice(1)} có bao nhiêu ngày?`, `How many days are there in ${mEn}?`],
      why: ['Nhìn số cuối cùng trên tờ lịch.', 'Look at the last number on the page.'] };
  });
  return {
    kind: 'calendar', year, month, rounds, expr: rounds.map(x => x.log).join(', '),
    say: pair(`Đây là tờ lịch [m] năm [y]. Hàng trên cùng là các ngày trong tuần, từ Thứ Hai đến Chủ nhật. Trả lời từng câu hỏi nhé.`,
      `This is the calendar page for [me] [y]. The top row shows the days of the week, Monday to Sunday. Answer each question.`, { m: mVi, me: mEn, y: year }),
    hints: [pair('Mỗi cột là một thứ: tìm số ngày rồi nhìn lên đầu cột.', 'Each column is one day of the week: find the date, then look up to the top.'),
      pair('Một tuần có 7 ngày: cùng thứ của tuần sau thì cộng 7.', 'A week has 7 days: the same day next week is 7 more.')],
  };
}

function picture(rd, H, lv) {
  const first = weekdayOf(lv.year, lv.month, 1), days = daysIn(lv.year, lv.month);
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<span class="cl-empty"></span>');
  for (let d = 1; d <= days; d++) cells.push(`<span class="cl-day ${d === rd.mark ? 'mark' : ''} ${(first + d - 1) % 7 === 6 ? 'sun' : ''}">${d}</span>`);
  const title = H.tr([`Tháng ${lv.month + 1} / ${lv.year}`, `${MONTH_EN[lv.month]} ${lv.year}`]);
  return `<div class="cl-page"><div class="cl-title">${title}</div><div class="cl-grid">${SHORT.map((s, i) => `<b class="cl-head ${i === 6 ? 'sun' : ''}">${H.tr(s)}</b>`).join('')}${cells.join('')}</div></div>`;
}

export function check(lv, id, bad) {
  const p = quizProblem(lv); if (p) return bad(id, p);
  const days = daysIn(lv.year, lv.month), first = weekdayOf(lv.year, lv.month, 1);
  for (const rd of lv.rounds) {
    const a = rd.options[rd.answer];
    if (rd.mode === 'weekday' && a !== WEEK[weekdayOf(lv.year, lv.month, rd.mark)]) return bad(id, 'thứ sai');
    if (rd.mode === 'first' && (weekdayOf(lv.year, lv.month, a) !== rd.w || a > 7)) return bad(id, 'ngày đầu tiên sai');
    if (rd.mode === 'next' && (a !== rd.mark + 7 || a > days)) return bad(id, 'tuần sau sai');
    if (rd.mode === 'count' && a !== days) return bad(id, 'số ngày sai');
  }
  return `lịch ${lv.month + 1}/${lv.year} (ngày 1 là ${WEEK[first][0]}): ${lv.expr}`;
}

export const css = `
.cl-page { max-width: 420px; margin: 0 auto; border: 3px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--card); }
.cl-title { background: #ef4444; color: #fff; font-weight: 800; text-align: center; padding: .35rem; font-size: 1.1rem; }
.cl-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; padding: .4rem; }
.cl-head { text-align: center; font-size: .8rem; color: var(--muted); padding: .15rem 0; }
.cl-day { text-align: center; padding: .3rem 0; border-radius: 8px; font-weight: 700; }
.cl-head.sun, .cl-day.sun { color: #ef4444; }
.cl-day.mark { background: var(--primary); color: #fff; }
`;

export default { kind: 'calendar', icon: '📅', gen: genCalendar, screen: quizScreen(picture, ['Bé xem lịch giỏi quá!', 'You read calendars really well!']), check, css };
