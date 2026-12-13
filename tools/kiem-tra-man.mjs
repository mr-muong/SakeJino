// Kiểm tra mọi màn chơi: giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc dùng Lặp.
// Chạy: node tools/kiem-tra-man.mjs
import { LEVELS, ZONES } from '../js/levels.js';
import { parseGrid, simulate, shortestPath, countBlocks, describe, referenceSolution, endPoint, editDistance, loopOnlyCost, fixCount } from '../js/engine.js';
import { materialize } from '../js/gen.js';
import { MINI_KINDS, beltOk, minSwaps, fewestNotes, pyramidSolve, sudokuCount, jugSolve, jugMoves, weighWays, labLength, LAB_RANGE, applyRule, ruleName, signPaths, numberWord } from '../js/mini.js';
import { CHARACTERS } from '../js/characters.js';
import { SPELL, spellOptions, WORD_KINDS, PATTERNS, OPPOSITES, SAMES } from '../js/vietnamese.js';
import { cellName, shapeCells, perimeter, COMPASS } from '../js/grid.js';

// Vietnamese: the letter right after the initial, without tone marks (for the ngh / gh / k rule)
const baseAfter = (w, head) => w.slice(head.length).normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0];
const RULE_SETS = { ngngh: ['ngh', 'ng'], ggh: ['gh', 'g'], ck: ['k', 'c'] };

let fail = 0;
const bad = (id, msg) => { fail++; console.log(`  ✗ ${id}: ${msg}`); return null; };

// Check one concrete level. Returns a one-line summary, or null after reporting a problem.
const usedKinds = (prog, acc = new Set()) => { for (const b of prog || []) { acc.add(b.t.startsWith('if') ? 'if' + (b.c || '') : b.t); if (b.body) usedKinds(b.body, acc); } return acc; };
// Mini-games (no map): each kind has one right answer, and the numbers are right.
const evalSum = text => { const m = text.match(/^(\d+) ([+−]) (\d+)$/); return m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]; };
// change can be given with notes smaller than the note the customer gave
const NOTES_OK = (change, given) => [1, 2, 5, 10, 20, 50].filter(v => v < given).length > 0 && change > 0;
function checkMini(lv, id) {
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  const inRange = x => Number.isInteger(x) && x >= 0 && x <= 100;
  switch (lv.kind) {
    case 'order': {
      if (lv.cards.some((c, i) => c.id !== i)) return bad(id, 'thẻ sai số thứ tự');
      if (lv.numbers) { const v = lv.cards.map(c => +c.big); if (new Set(v).size !== v.length) return bad(id, 'số trùng'); }
      if (lv.words) { if (new Set(lv.cards.map(c => c.big)).size !== lv.cards.length) return bad(id, 'câu có hai từ giống nhau'); if (lv.cards.map(c => c.big).join(' ') !== lv.sentence) return bad(id, 'câu sai'); }
      if (lv.start && (minSwaps(lv.start) !== lv.gen.swaps || lv.start.every((x, i) => x === i))) return bad(id, 'thứ tự sai ban đầu không đúng số lần đổi');
      return `xếp thẻ: ${lv.cards.map(c => c.big).join(' ')}${lv.start ? `  (bắt đầu ${lv.start.join('')})` : ''}`;
    }
    case 'guess': {
      const w = lv.word;
      if (lv.mode === 'fix') {
        const diff = [...w].filter((c, i) => lv.shown[i] !== c).length;
        if (diff !== 1 || lv.shown[lv.bad] === w[lv.bad] || !lv.tiles.includes(w[lv.bad])) return bad(id, 'chữ sai không đúng');
        return `sửa chữ: ${lv.shown} → ${w}`;
      }
      const need = lv.holes.map(i => w[i]).sort().join('');
      const have = [...lv.tiles];
      for (const c of need) { const i = have.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ để điền'); have.splice(i, 1); }
      return `đoán chữ (${lv.mode}): ${[...w].map((c, i) => (lv.holes.includes(i) ? '_' : c)).join('')} = ${w}  thẻ ${lv.tiles.join('')}`;
    }
    case 'jigsaw': {
      const ans = lv.pieces.map(p => p.answer);
      if (new Set(ans).size !== ans.length) return bad(id, 'hai mảnh cùng đáp số');
      if (lv.words) { if (new Set(lv.pieces.map(p => p.label)).size !== lv.pieces.length) return bad(id, 'hai mảnh cùng từ'); }
      else for (const p of lv.pieces) if (evalSum(p.label) !== p.answer || !inRange(p.answer)) return bad(id, `sai phép ${p.label}`);
      if (lv.pieces.length !== lv.size * lv.size) return bad(id, 'thiếu mảnh');
      return `ghép hình ${lv.size}×${lv.size} ${lv.picture}: ${lv.pieces.map(p => p.expr).join(', ')}`;
    }
    case 'fixsum': {
      const wrong = lv.rows.map((r, i) => (evalSum(r.text) !== r.c ? i : -1)).filter(i => i >= 0);
      if (wrong.length !== 1 || wrong[0] !== lv.bug) return bad(id, 'phải có đúng một phép sai');
      if (evalSum(lv.rows[lv.bug].text) !== lv.right || lv.choices.filter(c => c === lv.right).length !== 1) return bad(id, 'đáp án đúng không có trong thẻ');
      if (lv.rows.some(r => !inRange(r.c))) return bad(id, 'số ngoài 0–100');
      return `sửa phép tính: ${lv.rows.map(r => `${r.text}=${r.c}`).join(', ')}  thẻ ${lv.choices}`;
    }
    case 'sort': {
      const y = lv.items.filter(i => i.yes).length, n = lv.items.length - y;
      if (y < 2 || n < 2) return bad(id, 'mỗi giỏ cần ít nhất 2 thẻ');
      if (lv.gen.rule === 'equals') for (const it of lv.items) { const c = evalSum(it.big); if ((c === +lv.rule[0].match(/\d+/)[0]) !== it.yes || !inRange(c)) return bad(id, `sai: ${it.big}`); }
      if (lv.gen.rule === 'compare') for (const it of lv.items) if ((+it.big > +lv.rule[0].match(/\d+/)[0]) !== it.yes) return bad(id, `sai: ${it.big}`);
      return `phân loại "${lv.rule[0]}": ✅ ${lv.items.filter(i => i.yes).map(i => i.big).join(' ')} | ❌ ${lv.items.filter(i => !i.yes).map(i => i.big).join(' ')}`;
    }
    case 'rules': {
      const exits = Object.keys(lv.want).filter(d => lv.want[d].length);
      const biggest = exits.reduce((a, d) => (lv.want[d].length > lv.want[a].length ? d : a), exits[0]);
      const rules = exits.filter(d => d !== biggest).flatMap(d => lv.want[d].map(c => ({ c, d })));
      if (rules.length !== lv.minRules || !beltOk(lv, rules, biggest)) return bad(id, 'lời giải mẫu không đúng');
      if (lv.rows < lv.minRules) return bad(id, 'thiếu dòng luật');
      for (const k of lv.kinds) if (!lv.queue.includes(k.emoji)) return bad(id, `băng chuyền thiếu ${k.emoji}`);
      return `băng chuyền ${lv.queue.join('')}: ${rules.map(r => `Nếu ${r.c} thì ${r.d}`).join(', ')}, còn lại ${biggest}`;
    }
    case 'pay': {
      if (!(lv.target > 0 && lv.target <= 100) || lv.minNotes !== fewestNotes(lv.target)) return bad(id, 'số tiền sai');
      if (lv.mode === 'change' && lv.given - lv.price !== lv.target) return bad(id, 'tiền thối sai');
      return `${lv.mode === 'change' ? `thối ${lv.given} − ${lv.price} = ${lv.target}` : `trả ${lv.price}`} nghìn, ít nhất ${lv.minNotes} tờ`;
    }
    case 'pattern': {
      if (!lv.gaps.length || lv.gaps.some(g => !lv.tray.includes(lv.seq[g]))) return bad(id, 'thiếu hạt / số để điền');
      if (lv.numbers) {
        const v = lv.seq.map(Number);
        if (v.some((x, i) => i && x - v[i - 1] !== lv.step) || v.some(x => !inRange(x))) return bad(id, 'dãy số sai');
        if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'thẻ trùng');
      } else {
        const u = lv.unit.length;
        if (lv.seq.some((x, i) => x !== lv.unit[i % u])) return bad(id, 'chuỗi không lặp đúng');
        if (lv.gaps[0] < u) return bad(id, 'ô trống nằm trong đoạn lặp đầu tiên');
      }
      return `chuỗi: ${lv.seq.map((x, i) => (lv.gaps.includes(i) ? '_' : x)).join(' ')}  thẻ ${lv.tray.join(' ')}`;
    }
    case 'machine': {
      if (lv.mode === 'rule') {
        if (lv.pairs.some(([a, b]) => b - a !== lv.k)) return bad(id, 'cặp số sai');
        if (lv.ruleCards.filter(c => c === lv.rule).length !== 1) return bad(id, 'luật đúng không duy nhất');
        // no other rule card fits all the pairs
        const val = c => (c[0] === '+' ? +c.slice(1) : -c.slice(1));
        if (lv.ruleCards.some(c => c !== lv.rule && lv.pairs.every(([a, b]) => a + val(c) === b))) return bad(id, 'hai luật cùng đúng');
        if (!lv.nums.includes(lv.answer) || lv.answer !== lv.ask + lv.k || !inRange(lv.answer)) return bad(id, 'đáp số sai');
        return `máy đoán luật ${lv.rule}: ${lv.pairs.map(p => p.join('→')).join(', ')}, ${lv.ask}→${lv.answer}`;
      }
      if (lv.answers.some((a, i) => a !== lv.inputs[i] + lv.k || !inRange(a) || !lv.nums.includes(a))) return bad(id, 'đáp số máy sai');
      if (new Set(lv.nums).size !== lv.nums.length) return bad(id, 'thẻ trùng');
      return `máy ${lv.expr}`;
    }
    case 'group': {
      if (lv.boxes * lv.per !== lv.total || !lv.nums.includes(lv.answer) || new Set(lv.nums).size !== lv.nums.length) return bad(id, 'phép nhân / chia sai');
      if (lv.answer !== (lv.mode === 'divide' ? lv.per : lv.total)) return bad(id, 'đáp án sai');
      return `nhóm ${lv.expr}  thẻ ${lv.nums}`;
    }
    case 'compound': {
      for (const r of lv.rounds) if (r.a + r.b !== r.word || !lv.tray.includes(r.a) || !lv.tray.includes(r.b)) return bad(id, `ghép từ sai ${r.word}`);
      if (new Set(lv.tray).size !== lv.tray.length) return bad(id, 'nửa từ trùng');
      return `ghép từ: ${lv.rounds.map(r => `${r.a}+${r.b}`).join(', ')}`;
    }
    case 'pyramid': {
      for (let i = 1; i < lv.rows.length; i++) lv.rows[i].forEach((v, j) => { if (v !== lv.rows[i - 1][j] + lv.rows[i - 1][j + 1]) throw new Error('tháp cộng sai'); });
      if (lv.rows.flat().some(v => !inRange(v) || v <= 0)) return bad(id, 'số ngoài 1–100');
      if (!pyramidSolve(lv.rows, lv.holes)) return bad(id, 'tháp không suy ra được');
      if (lv.holes.some(([i, j]) => !lv.tray.includes(lv.rows[i][j]))) return bad(id, 'thiếu thẻ');
      return `tháp: ${[...lv.rows].reverse().map(r => r.join(' ')).join(' / ')}  trống ${lv.holes.length}`;
    }
    case 'sudoku': {
      const ok = g => g.every(r => new Set(r).size === 4) && [0, 1, 2, 3].every(x => new Set(g.map(r => r[x])).size === 4)
        && [0, 2].every(by => [0, 2].every(bx => new Set([g[by][bx], g[by][bx + 1], g[by + 1][bx], g[by + 1][bx + 1]]).size === 4));
      if (!ok(lv.sol)) return bad(id, 'lời giải sai luật');
      if (sudokuCount(lv.puzzle) !== 1) return bad(id, 'không duy nhất một lời giải');
      return `ô số 4×4: ${lv.blanks} ô trống`;
    }
    case 'balance': {
      for (const r of lv.rounds) {
        const sum = r.left.reduce((a, b) => a + b, 0);
        if (sum !== r.known + r.answer || r.answer <= 0 || sum > 100 || !r.choices.includes(r.answer) || new Set(r.choices).size !== r.choices.length) return bad(id, `cân sai ${r.expr}`);
      }
      return `cân: ${lv.rounds.map(r => r.expr).join(' | ')}`;
    }
    case 'crossword': {
      const { across: a, down: d, cells } = lv;
      if ([...a.en].some((c, i) => cells[`${a.x + i},${a.y}`] !== c) || [...d.en].some((c, i) => cells[`${d.x},${d.y + i}`] !== c)) return bad(id, 'ô chữ lệch');
      const need = Object.keys(cells).filter(k => !lv.shown.includes(k)).map(k => cells[k]);
      const tray = [...lv.tray];
      for (const c of need) { const i = tray.indexOf(c); if (i < 0) return bad(id, 'thiếu chữ'); tray.splice(i, 1); }
      return `ô chữ: ${a.en} / ${d.en}`;
    }
    case 'cipher': {
      for (const c of lv.code) {
        if (evalSum(c.sum) !== c.n || lv.key.find(k => k.n === c.n)?.c !== c.c) return bad(id, `mật mã sai ${c.sum}`);
      }
      if (new Set(lv.key.map(k => k.n)).size !== lv.key.length || new Set(lv.key.map(k => k.c)).size !== lv.key.length) return bad(id, 'bảng mã trùng');
      if (lv.code.map(c => c.c).join('') !== lv.word) return bad(id, 'từ sai');
      return `mật thư: ${lv.word} (${lv.code.map(c => c.sum).join(', ')})`;
    }
    case 'place': {
      for (const r of lv.rounds) {
        if (r.h * 100 + r.t * 10 + r.o !== r.n || r.n < 100 || r.n > 999) return bad(id, `số sai ${r.n}`);
        const want = lv.mode === 'expand' ? [r.h * 100, r.t * 10, r.o] : [r.h, r.t, r.o];
        if (want.some((w, i) => r.answers[i] !== w)) return bad(id, `đáp án sai ${r.n}`);
        const tray = [...r.tray];
        for (const a of r.answers) { const i = tray.indexOf(a); if (i < 0) return bad(id, `thiếu thẻ ${a}`); tray.splice(i, 1); }
        if (lv.mode === 'expand' && new Set(r.tray).size !== r.tray.length) return bad(id, 'thẻ trùng');
      }
      return `trăm-chục-đơn vị (${lv.mode}): ${lv.rounds.map(r => `${r.n} = ${r.answers.join(' + ')} [${r.tray}]`).join(' | ')}`;
    }
    case 'clock': {
      for (const r of lv.rounds) {
        const tot = r.h * 60 + r.m + r.add, ah = ((Math.floor(tot / 60) - 1) % 12) + 1, am = tot % 60;
        if (r.answer !== `${ah}:${am}`) return bad(id, `giờ sai ${r.h}:${r.m}+${r.add}`);
        if (r.choices.filter(c => c.k === r.answer).length !== 1 || new Set(r.choices.map(c => c.k)).size !== r.choices.length || r.choices.length < 3) return bad(id, 'đáp án đồng hồ không duy nhất');
        if (r.choices.some(c => { const [x, y] = c.k.split(':').map(Number); return x < 1 || x > 12 || y % 15; })) return bad(id, 'giờ lựa chọn sai');
      }
      return `đồng hồ: ${lv.expr}`;
    }
    case 'jugs': {
      const plan = jugSolve(lv.caps, lv.start, lv.target, lv.tap);
      if (!plan || plan.length !== lv.min) return bad(id, 'số bước ít nhất sai');
      // replay the model answer move by move
      let st = [...lv.start];
      for (const mv of lv.plan) {
        const next = jugMoves(lv.caps, st, lv.tap).find(([m]) => m.a === mv.a && m.i === mv.i && m.j === mv.j);
        if (!next) return bad(id, 'bước mẫu không làm được');
        st = next[1];
      }
      if (!st.includes(lv.target) || lv.caps.includes(lv.target) || lv.start.includes(lv.target)) return bad(id, 'đích sai');
      return `đong nước: can ${lv.caps.join(', ')} L${lv.tap ? '' : ' (không vòi)'} → ${lv.target} L, ít nhất ${lv.min} bước`;
    }
    case 'weigh': {
      for (const r of lv.rounds) {
        const ways = weighWays(r.weights, r.target);
        const one = ways.some(w => !w.includes(-1));
        if (!ways.length || (lv.both && one) || (!lv.both && !one)) return bad(id, `cân ${r.target} kg không đúng kiểu`);
        if (r.weights.includes(r.target)) return bad(id, 'một quả cân đã bằng đích');
        if (r.way.reduce((a, s, k) => a + s * r.weights[k], 0) !== r.target) return bad(id, 'cách mẫu sai');
      }
      return `cân gạo${lv.both ? ' (hai đĩa)' : ''}: ${lv.expr}`;
    }
    case 'builder': return `tự thiết kế ${lv.w}×${lv.h}, cần ${lv.items} món, đường ≥ ${lv.minPath}`;
    case 'listen': {
      for (const r of lv.rounds) {
        if (r.choices.filter(c => c.en === r.word.en).length !== 1) return bad(id, 'đáp án nghe không duy nhất');
        if (new Set(r.choices.map(c => c.emoji)).size !== r.choices.length) return bad(id, 'hình trùng');
      }
      return `nghe: ${lv.rounds.map(r => r.word.en).join(', ')}`;
    }
    case 'lab': {
      for (const rd of lv.rounds) {
        const { s, k, n } = rd.answer;
        if (labLength(s, k, n) !== rd.target) return bad(id, 'đáp án phòng thử nghiệm sai');
        if (labLength(rd.start.s, rd.start.k, rd.start.n) === rd.target) return bad(id, 'chưa đổi gì đã đúng');
        for (const key of ['s', 'k', 'n']) {
          const [lo, hi] = LAB_RANGE[key];
          if (rd.answer[key] < lo || rd.answer[key] > hi || rd.start[key] < lo || rd.start[key] > hi) return bad(id, `núm ${key} ra ngoài khoảng`);
          if (rd.free !== 'all' && rd.free !== key && rd.answer[key] !== rd.start[key]) return bad(id, `núm ${key} bị khóa mà đáp án cần đổi`);
        }
      }
      return `phòng thử nghiệm: ${lv.rounds.map(x => `${x.free}→${x.target}`).join(', ')}`;
    }
    case 'box': {
      for (const rd of lv.rounds) {
        const val = x => { const [p, op, q] = rd.left.map(v => (v === '?' ? x : v)); return op === '+' ? p + q : p - q; };
        if (val(rd.ans) !== rd.right) return bad(id, `hộp bí ẩn sai: ${rd.expr}`);
        if (!rd.nums.includes(rd.ans) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ số thiếu hoặc trùng');
        if (rd.nums.filter(x => val(x) === rd.right).length !== 1) return bad(id, 'nhiều thẻ cùng đúng');
        if (rd.nums.some(x => !inRange(x))) return bad(id, 'số ngoài 0–100');
      }
      return `hộp bí ẩn: ${lv.rounds.map(x => `${x.left.join(' ')} = ${x.right}`).join(' | ')}`;
    }
    case 'piggy': {
      let m = lv.start;
      for (const d of lv.days) {
        if (d.op === '-' && d.v >= m) return bad(id, 'heo đất bị âm hoặc hết tiền');
        m = d.op === 'x2' ? m * 2 : d.op === '+' ? m + d.v : m - d.v;
      }
      if (m !== lv.total) return bad(id, `tổng heo đất sai ${m} ≠ ${lv.total}`);
      if (!lv.nums.includes(m) || new Set(lv.nums).size !== lv.nums.length) return bad(id, 'thẻ đáp án thiếu hoặc trùng');
      return `heo đất: ${lv.expr}`;
    }
    case 'secret': {
      for (const rd of lv.rounds) {
        if (!rd.cards.includes(rd.rule) || new Set(rd.cards).size !== rd.cards.length) return bad(id, 'thẻ luật thiếu hoặc trùng');
        if (rd.inputs.some(x => applyRule(rd.rule, x) < 0)) return bad(id, 'máy cho ra số âm');
        for (const c of rd.cards) if (c !== rd.rule && rd.inputs.every(x => applyRule(c, x) === applyRule(rd.rule, x))) return bad(id, `luật ${c} không phân biệt được`);
      }
      return `máy bí mật: ${lv.rounds.map(x => `${ruleName(x.rule)} [${x.cards.map(ruleName).join(' ')}]`).join(' | ')}`;
    }
    case 'signs': {
      for (const rd of lv.rounds) {
        const paths = signPaths(rd.start, rd.stages);
        const v = rd.way.reduce((x, i, k) => applyRule(rd.stages[k][i], x), rd.start);
        if (v !== rd.goal) return bad(id, 'đường mẫu không tới đúng số');
        if (paths.every(p => p.v === rd.goal)) return bad(id, 'đường nào cũng đúng');
        if (paths.some(p => p.low < 0)) return bad(id, 'có đường đi qua số âm');
      }
      return `biển báo: ${lv.rounds.map(x => `${x.start} [${x.stages.map(st => st.map(ruleName).join('/')).join(' ')}] → ${x.goal}`).join(' | ')}`;
    }
    case 'cashier': {
      for (const rd of lv.rounds) {
        if (rd.goods.reduce((a, g) => a + g.price, 0) !== rd.total) return bad(id, 'tổng tiền sai');
        if (rd.given - rd.total !== rd.change || rd.change <= 0) return bad(id, 'tiền thối sai');
        if (!NOTES_OK(rd.change, rd.given)) return bad(id, 'không thối được bằng tờ tiền nhỏ hơn tiền khách đưa');
      }
      return `thu ngân: ${lv.expr}`;
    }
    case 'bars': {
      for (const rd of lv.rounds) {
        if (rd.b !== (rd.mode === 'more' ? rd.a + rd.d : rd.a - rd.d) || rd.b <= 0) return bad(id, 'sơ đồ sai');
        if (!rd.nums.includes(rd.b) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ đáp án thiếu hoặc trùng');
      }
      return `sơ đồ: ${lv.expr}`;
    }
    case 'vspell': {
      for (const rd of lv.rounds) {
        if (rd.options.filter(o => o === rd.answer).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.length < 2) return bad(id, `lựa chọn sai: ${rd.full}`);
        if (!rd.phrase.includes('~') || rd.full !== rd.phrase.replace('~', rd.answer)) return bad(id, `cụm từ sai: ${rd.phrase}`);
        const rule = RULE_SETS[rd.set];
        if (rule) {
          const long = rd.answer.startsWith(rule[0]);
          const front = 'iee'.includes(baseAfter(rd.answer, long ? rule[0] : rule[1]));
          if (long !== front) return bad(id, `từ "${rd.answer}" trái luật ${rule.join('/')}`);
        }
      }
      return `chính tả ${lv.sets.join('+')}: ${lv.rounds.map(x => `${x.full} [${x.options.join('|')}]`).join(', ')}`;
    }
    case 'vsort': {
      const keys = lv.baskets.map(b => b.k);
      if (keys.some(k => !lv.items.some(i => i.g === k))) return bad(id, 'có giỏ không có thẻ nào');
      if (new Set(lv.items.map(i => i.text)).size !== lv.items.length) return bad(id, 'thẻ trùng');
      const lists = lv.set === 'pattern' ? Object.entries(PATTERNS).map(([k, p]) => [k, p.sentences]) : Object.entries(WORD_KINDS).map(([k, p]) => [k, p.words]);
      for (const it of lv.items) { const owners = lists.filter(([, l]) => l.includes(it.text)).map(([k]) => k); if (owners.length !== 1 || owners[0] !== it.g) return bad(id, `"${it.text}" thuộc ${owners}`); }
      return `phân loại ${lv.set}: ${lv.items.map(i => `${i.text}→${i.g}`).join(', ')}`;
    }
    case 'punct': {
      for (const rd of lv.rounds) {
        if (!lv.options.includes(rd.mark)) return bad(id, 'thiếu dấu để kéo');
        if (rd.mark === ',' ? !/[.?!]$/.test(rd.after) : rd.after !== '') return bad(id, `câu sai: ${rd.full}`);
      }
      if (new Set(lv.rounds.map(r => r.full)).size !== lv.rounds.length) return bad(id, 'câu trùng');
      return `dấu câu: ${lv.rounds.map(r => r.full).join(' ')}`;
    }
    case 'pairs': {
      for (const rd of lv.rounds) {
        const vals = Object.values(rd.match);
        if ([...vals].sort().join() !== [...rd.right].sort().join() || new Set(vals).size !== vals.length) return bad(id, 'thẻ nối không khớp');
        if (rd.left.some(w => rd.right.includes(w))) return bad(id, 'một từ nằm cả hai bên');
        const book = rd.mode === 'opp' ? OPPOSITES : SAMES;
        for (const [a, b] of Object.entries(rd.match)) if (!book.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return bad(id, `cặp lạ ${a}–${b}`);
        // no left word may also fit another card (e.g. to–nhỏ and lớn–bé in one opposite round)
        for (const a of rd.left) for (const b of rd.right) if (b !== rd.match[a] && book.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return bad(id, `hai cách nối: ${a}–${b}`);
      }
      return `nối từ: ${lv.expr}`;
    }
    case 'vread': {
      for (const q of lv.qs) if (q.options.filter(o => o === q.answer).length !== 1 || new Set(q.options).size !== q.options.length || q.options.length < 3) return bad(id, `câu hỏi sai: ${q.q}`);
      return `đọc hiểu "${lv.title2}": ${lv.qs.map(q => q.q).join(' / ')}`;
    }
    case 'coord': {
      for (const rd of lv.rounds) {
        if (rd.label !== cellName(rd.x, rd.y, lv.h) || rd.x < 0 || rd.x >= lv.w || rd.y < 0 || rd.y >= lv.h) return bad(id, 'tên ô sai');
        if (rd.mode === 'name' && (rd.options.filter(o => o === rd.label).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.length < 3)) return bad(id, `lựa chọn sai ${rd.options}`);
      }
      return `tọa độ: ${lv.rounds.map(r => `${r.mode} ${r.label}${r.options ? ` [${r.options}]` : ''}`).join(', ')}`;
    }
    case 'gridword': {
      for (const rd of lv.rounds) {
        if (rd.path.map(p => rd.grid[p.y][p.x]).join('') !== rd.word) return bad(id, `chữ không khớp ${rd.word}`);
        if (new Set(rd.path.map(p => p.label)).size !== rd.path.length) return bad(id, 'ô trùng');
        if (rd.path.some(p => p.label !== cellName(p.x, p.y, lv.h))) return bad(id, 'tên ô sai');
      }
      return `ô chữ: ${lv.rounds.map(r => `${r.word}=${r.path.map(p => p.label).join('-')}`).join(', ')}`;
    }
    case 'fence': {
      for (const rd of lv.rounds) {
        const cells = shapeCells(rd);
        const ans = rd.mode === 'perim' ? perimeter(cells) : cells.length;
        if (ans !== rd.answer || rd.options.filter(o => o === ans).length !== 1 || new Set(rd.options).size !== rd.options.length || rd.options.some(o => o <= 0)) return bad(id, `đáp án sai ${rd.mode} ${rd.w}×${rd.h}`);
        if (rd.mode === 'perim' && !rd.cut && ans !== 2 * (rd.w + rd.h)) return bad(id, 'chu vi hình chữ nhật sai');
      }
      return `rào vườn: ${lv.rounds.map(r => `${r.mode} ${r.w}×${r.h}${r.cut ? `-${r.cut.w}×${r.cut.h}` : ''}=${r.answer} [${r.options}]`).join(', ')}`;
    }
    case 'compass': {
      for (const rd of lv.rounds) {
        let x = rd.start.x, y = rd.start.y;
        for (const [d, m] of rd.moves) { x += COMPASS[d][0] * m; y += COMPASS[d][1] * m; if (x < 0 || y < 0 || x >= lv.w || y >= lv.h) return bad(id, 'đi ra ngoài lưới'); }
        if (x !== rd.end.x || y !== rd.end.y || (x === rd.start.x && y === rd.start.y)) return bad(id, 'đích sai');
      }
      return `chỉ đường: ${lv.expr}`;
    }
    case 'numword': {
      for (const rd of lv.rounds) {
        if (numberWord(rd.n) !== rd.word) return bad(id, 'chữ số tiếng Anh sai');
        if (!rd.nums.includes(rd.n) || new Set(rd.nums).size !== rd.nums.length) return bad(id, 'thẻ số thiếu hoặc trùng');
      }
      return `số bằng chữ: ${lv.expr}`;
    }
  }
  return bad(id, 'loại trò chơi lạ ' + lv.kind);
}

// Leaf Isle: fewest Forward / Turn blocks (no loops) that win a turtle level, by search over (x, y, facing, items taken).
const ROUND = ['up', 'right', 'down', 'left'], STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
function turtleShortest(lv) {
  const map = parseGrid(lv.grid, lv.tokens);
  const items = map.batteries.map(b => `${b.x},${b.y}`);
  const all = (1 << items.length) - 1;
  const free = (x, y) => { const c = map.cell(x, y); return c !== null && !'#~T'.includes(c); };
  const start = [map.start.x, map.start.y, ROUND.indexOf(lv.face || 'right'), 0];
  const seen = new Set([start.join()]);
  let q = [start];
  for (let d = 0; q.length && d < 80; d++) {
    const next = [];
    for (const [x, y, f, m] of q) {
      if (m === all) return d;
      for (const mv of ['fwd', 'tl', 'tr']) {
        let nx = x, ny = y, nf = f, nm = m;
        if (mv === 'fwd') { nx += STEP[ROUND[f]][0]; ny += STEP[ROUND[f]][1]; if (!free(nx, ny)) continue; const i = items.indexOf(`${nx},${ny}`); if (i >= 0) nm |= 1 << i; }
        else nf = (f + (mv === 'tl' ? 3 : 1)) % 4;
        const k = [nx, ny, nf, nm].join();
        if (!seen.has(k)) { seen.add(k); next.push([nx, ny, nf, nm]); }
      }
    }
    q = next;
  }
  return null;
}
function checkTurtle(lv, id, palette) {
  if (palette.includes('jump')) return checkJump(lv, id, palette);
  const ref = referenceSolution(lv);
  const run = simulate(lv, ref);
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result} ${run.crash || ''}, còn ${run.remaining})`);
  for (const k of usedKinds(ref)) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  if (lv.maxBlocks && run.blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${run.blocks} khối > giới hạn ${lv.maxBlocks}`);
  const sp = turtleShortest(lv);
  if (sp == null) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (lv.loops && sp <= lv.maxBlocks) return bad(id, `không cần Lặp: đi tới / rẽ chỉ mất ${sp} khối ≤ ${lv.maxBlocks}`);
  // a "Repeat until" level must not be won by just going forward
  if (palette.includes('until') && ref.some(b => b.body?.some(c => c.t === 'if')) && simulate(lv, [{ t: 'until', body: [{ t: 'fwd' }] }]).result === 'win') return bad(id, 'chỉ Lặp tới đích [Đi tới] đã thắng');
  const map = parseGrid(lv.grid, lv.tokens);
  return `${map.w}×${map.h} rẽ hướng (nhìn ${lv.face || 'right'})  3 sao = ${run.blocks} khối, ${run.steps.length} bước  ${describe(ref, 'Lặp', null, { if: 'Nếu', until: 'Lặp tới đích' })}  không Lặp cần ${sp} khối`;
}

// Jump levels (zone 10): the model answer wins within the limit, and the level really needs the jump block.
function checkJump(lv, id, palette) {
  const ref = lv.solution;
  const run = simulate(lv, ref);
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result} ${run.crash || ''})`);
  for (const k of usedKinds(ref)) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  if (run.blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${run.blocks} khối > giới hạn ${lv.maxBlocks}`);
  const sp = turtleShortest(lv);
  if (sp != null && sp <= lv.maxBlocks) return bad(id, `không cần nhảy: đi bộ mất ${sp} khối`);
  const map = parseGrid(lv.grid, lv.tokens);
  const items = map.batteries.length + map.picks.length;
  if (lv.loops !== false && palette.includes('loop') && items <= lv.maxBlocks) return bad(id, `chỉ nhảy tới từng món (${items} khối) cũng đủ`);
  return `${map.w}×${map.h} nhảy tới ô  3 sao = ${run.blocks} khối  ${describe(ref, 'Lặp', null, { h: map.h })}  đi bộ: ${sp == null ? 'không tới được' : sp + ' khối'}`;
}

function check(lv, id) {
  if (MINI_KINDS.has(lv.kind)) return checkMini(lv, id);
  const map = parseGrid(lv.grid, lv.tokens);
  const rows = lv.grid.map(r => r.length);
  if (new Set(rows).size !== 1) return bad(id, 'các hàng không đều độ dài ' + rows);
  for (const k of ['title', 'say']) if (!Array.isArray(lv[k]) || lv[k].length !== 2) return bad(id, `thiếu bản dịch ${k}`);
  for (const h of lv.hints) if (!Array.isArray(h) || h.length !== 2) return bad(id, 'gợi ý thiếu bản dịch');
  const zone = ZONES.find(z => z.id === lv.zone);
  if (!zone) return bad(id, 'vùng không tồn tại');
  const palette = lv.blocks || zone.blocks;
  if (lv.turtle) return checkTurtle(lv, id, palette);
  if (lv.kind === 'predict') {
    const end = endPoint(lv, lv.program, lv.fn);
    if (end.crash) return bad(id, 'chương trình đoán đích bị đụng');
    if (lv.end && (end.x !== lv.end.x || end.y !== lv.end.y)) return bad(id, 'đáp án đoán đích sai');
    return `đoán đích: ${describe(lv.program)}${lv.fn ? '   ⭐ = ' + describe(lv.fn, 'Lặp', lv.labels) : ''}${lv.expr ? '   ' + lv.expr : ''}`;
  }
  if (lv.kind === 'findbug') {
    if (simulate(lv, lv.program).result === 'win') return bad(id, 'chương trình có bọ lại thắng');
    if (simulate(lv, lv.fixed).result !== 'win') return bad(id, 'chương trình đã sửa không thắng');
    if (editDistance(lv.program, lv.fixed) !== 1) return bad(id, 'bọ phải là đúng một khối');
    return `tìm bọ ở khối ${lv.bugPath}: ${describe(lv.program, 'Lặp', lv.labels)}`;
  }
  if (!map.batteries.length && !lv.word && !map.picks.length && !lv.price) return bad(id, 'không có vật phẩm');
  // Big paint pictures (> 18 cells) are too many for the exact search: use the moves of the model answer instead.
  const big = map.batteries.length > 18;
  const ref = referenceSolution(lv);
  const run = simulate(lv, ref, { fn: lv.solutionFn });
  const sp = big ? (run.result === 'win' ? run.steps.map(st => st.cmd) : null) : shortestPath(lv);
  if (!sp) return bad(id, 'KHÔNG GIẢI ĐƯỢC');
  if (run.result !== 'win') return bad(id, `lời giải mẫu không thắng (${run.result}, còn ${run.remaining})`);
  for (const k of usedKinds([...ref, ...(lv.solutionFn || [])])) if (!palette.includes(k)) return bad(id, `lời giải dùng khối ${k} không có trong bảng khối`);
  // The Repeat count picker offers 2-9 (2-15 when the solution needs more): a count above 15 cannot be chosen.
  const loopMax = bs => Math.max(0, ...(bs || []).map(b => Math.max(b.t === 'loop' ? b.n : 0, loopMax(b.body))));
  if (loopMax([...ref, ...(lv.solutionFn || [])]) > 15) return bad(id, 'lời giải cần Lặp hơn 15 lần, bảng chọn không có');
  const blocks = run.blocks;
  if (lv.maxBlocks && blocks > lv.maxBlocks) return bad(id, `lời giải mẫu ${blocks} khối > giới hạn ${lv.maxBlocks}`);
  let note = '';
  if (lv.bugged) {
    if (simulate(lv, lv.bugged, { fn: lv.buggedFn }).result === 'win') return bad(id, 'chương trình có bọ lại thắng');
    const d = fixCount(lv, ref, lv.solutionFn);
    if (d !== lv.fixes) return bad(id, `số chỗ sửa ${lv.fixes} khác khoảng cách thật ${d}`);
    note = `sửa ${d} chỗ từ: ${describe(lv.bugged, 'Lặp', lv.labels)}${lv.buggedFn ? '   ⭐ = ' + describe(lv.buggedFn, 'Lặp', lv.labels) : ''}`;
  } else if (lv.ifs || lv.fnLevel || lv.kind === 'times') {
    // the new block must really be needed: without it, the shortest path takes more blocks than allowed
    const without = palette.includes('loop') ? loopOnlyCost(sp) : sp.length;
    if (without <= lv.maxBlocks) return bad(id, `không cần ${lv.ifs ? 'Nếu' : '⭐'}: chỉ Lặp + mũi tên mất ${without} khối ≤ ${lv.maxBlocks}`);
    note = `giới hạn ${lv.maxBlocks}, không có ${lv.ifs ? 'Nếu' : '⭐'} cần ${without} khối`;
  } else if (lv.loops) {
    if (sp.length <= lv.maxBlocks) return bad(id, `đi thẳng không cần Lặp chỉ mất ${sp.length} khối ≤ ${lv.maxBlocks}`);
    note = `giới hạn ${lv.maxBlocks}, đường ngắn nhất ${sp.length} bước`;
  }
  const extra = lv.word || lv.pickWord || (lv.price ? `${lv.price} nghìn = ${lv.equation}` : lv.equation) || '';
  return `${map.w}×${map.h}  3 sao = ${String(blocks).padStart(2)} khối  ${extra ? extra + '  ' : ''}${describe(ref, 'Lặp', lv.labels)}${lv.solutionFn ? '   ⭐ = ' + describe(lv.solutionFn, 'Lặp', lv.labels) : ''}  ${note}`;
}

const samples = [];  // generated levels, for the text check below
for (const def of LEVELS) {
  if (!def.gen) { const r = check(def, def.id); if (r) console.log(`  ✓ ${def.id.padEnd(5)} ${r}`); continue; }
  // Generated: try many seeds (and every English unit for spelling)
  let ok = 0, first = null;
  for (let seed = 1; seed <= 150; seed++) {
    const unit = seed % 9;
    let lv;
    try { lv = materialize(def, seed, { unit }); } catch (e) { bad(def.id, e.message); break; }
    const r = check(lv, `${def.id} (seed ${seed})`);
    if (!r) break;
    ok++; first = first || r;
    if (seed <= 2) samples.push(lv);
  }
  if (ok === 150) console.log(`  ✓ ${def.id.padEnd(5)} [150 bài sinh ngẫu nhiên] ví dụ: ${first}`);
}
// Every {token} in level and zone texts must exist in every character's vocabulary, in both languages.
const texts = [];
for (const lv of [...LEVELS.filter(l => !l.gen), ...samples]) texts.push([lv.id, lv.title], [lv.id, lv.say], ...lv.hints.map(h => [lv.id, h]), ...(lv.sayFix ? [[lv.id, lv.sayFix]] : []));
for (const z of ZONES) for (const k of ['name', 'intro']) if (z[k]) texts.push([`zone ${z.id}`, z[k]]);
let tokenFail = 0;
for (const ch of CHARACTERS) {
  for (const li of [0, 1]) {
    const v = ch.vocab[li];
    for (const [where, pair] of texts) {
      for (const [, k] of pair[li].matchAll(/\{(\w+)\}/g)) {
        const low = k.charAt(0).toLowerCase() + k.slice(1);
        if (!(k in v) && !(low in v)) { tokenFail++; bad(where, `${ch.id}/${li ? 'en' : 'vi'}: thiếu từ {${k}}`); }
      }
    }
  }
  for (const k of ['rock', 'water', 'tree', 'edge']) if (!ch.crash[k]) bad(ch.id, `thiếu câu khi đụng ${k}`);
  if (ch.homeStages.length !== 6) bad(ch.id, 'cần đủ 6 giai đoạn nhà');
}
console.log(`  ${tokenFail ? '✗' : '✓'} Lời thoại đủ từ cho ${CHARACTERS.length} nhân vật × 2 ngôn ngữ`);

console.log(fail ? `\n${fail} lỗi` : `\nTất cả ${LEVELS.length} màn đều ổn.`);
process.exit(fail ? 1 : 0);
