// Mini-game 'secret'
// One file per game: generator (gen, pure: same seed -> same puzzle), screen, check, own text and CSS. Registered in index.js.
import { $, dragDrop, frame, starsFrom, rounds, pair } from './kit.js';
import { applyRule, ruleName } from './shared.js';

function genSecret(def, r) {
  const g = def.gen;
  const pool = g.rules || ['+2', '+3', '+5', '+10', '-1', '-2', '-3'];
  const rounds = [];
  for (const rule of r.shuffle(pool).slice(0, g.rounds || 2)) {
    // decoys look alike: same kind of rule with another number, and the other kind
    const like = pool.filter(x => x !== rule);
    const extra = rule[0] === 'x' ? [`+${rule.slice(1)}`, `+${+rule.slice(1) * 2}`] : [rule[0] === '+' ? `-${rule.slice(1)}` : `+${rule.slice(1)}`, 'x2'];
    const cards = r.shuffle([rule, ...r.shuffle([...new Set([...extra, ...like])].filter(x => x !== rule)).slice(0, 3)]);
    const min = rule[0] === '-' ? +rule.slice(1) : 0;
    const inputs = Array.from({ length: 10 }, (_, i) => i + 1).filter(x => x >= min);
    rounds.push({ rule, cards, inputs });
  }
  return {
    kind: 'secret', rounds, expr: rounds.map(x => ruleName(x.rule)).join(', '),
    say: pair('Máy bí mật giấu một luật. Kéo số vào máy để xem số đi ra (thử ít nhất 2 số), rồi kéo thẻ luật đúng vào ô "Luật".',
      'The secret machine hides a rule. Drag numbers into the machine to see what comes out (try at least 2), then drag the right rule card into the "Rule" box.'),
    hints: [pair('So sánh số vào và số ra: lớn hơn bao nhiêu? Hay gấp mấy lần?', 'Compare in and out: how much bigger? Or how many times bigger?'),
      pair('Thử số 1 và số 10: luật cộng và luật nhân cho ra số rất khác nhau.', 'Try 1 and 10: an add rule and a times rule give very different answers.')],
  };
}

// ───────── Secret machine: test numbers, then guess the rule ─────────
function secret(def, lv, H) {
  let round = 0, mistakes = 0, tests = [], busy = false;
  const { game, say, nope } = frame(def, lv, H, `
    <div class="secret-top">
      <div class="smachine" data-drop="in"><span class="gear">⚙️</span><b>?</b><span class="gear">⚙️</span></div>
      <div class="srule" data-drop="rule">${H.t('ruleWord')}: <b>?</b></div>
    </div>
    <table class="stable"><thead><tr><th>${H.t('inWord')}</th><th></th><th>${H.t('outWord')}</th></tr></thead><tbody></tbody></table>
    <p class="center game-help">${H.t('secretFeed')}</p>
    <div class="tray s-ins"></div>
    <div class="tray s-rules"></div>
    <p class="center muted round-n"></p>`);
  const draw = () => {
    const rd = lv.rounds[round];
    $('tbody', game).innerHTML = tests.map(([a, b]) => `<tr><td>${a}</td><td>→</td><td><b>${b}</b></td></tr>`).join('') || `<tr><td colspan="3" class="muted">…</td></tr>`;
    $('.s-ins', game).innerHTML = rd.inputs.map(n => `<span class="chip-num" data-drag="n${n}">${n}</span>`).join('');
    $('.s-rules', game).innerHTML = rd.cards.map(c => `<span class="chip-num rule" data-drag="r${c}">${ruleName(c)}</span>`).join('');
    $('.srule b', game).textContent = '?';
    $('.round-n', game).textContent = `${round + 1} / ${lv.rounds.length}`;
  };
  draw();
  return dragDrop(game, (el, tgt) => {
    if (busy) return;
    const rd = lv.rounds[round], src = el.dataset.drag, to = tgt.dataset.drop;
    if (src[0] === 'n' && to === 'in') {
      const x = +src.slice(1), y = applyRule(rd.rule, x);
      busy = true; const m = $('.smachine', game); m.classList.add('work'); H.sfx.tap();
      setTimeout(() => {
        busy = false; m.classList.remove('work');
        if (!game.isConnected) return;
        if (!tests.some(t => t[0] === x)) tests.push([x, y]);
        $('.smachine b', game).textContent = y; H.sfx.drop(); draw();
      }, 700);
      return;
    }
    if (src[0] === 'r' && to === 'rule') {
      const c = src.slice(1);
      if (tests.length < 2) { H.sfx.oops(); say(H.t('secretMore'), 'warn'); return; }
      if (c !== rd.rule) {
        mistakes++; nope(tgt); H.logResult('m', `? = ${ruleName(rd.rule)}`, false);
        const t = tests.find(([a, b]) => applyRule(c, a) !== b);
        say(t ? H.t('secretNo', { r: ruleName(c), a: t[0], w: applyRule(c, t[0]), b: t[1] }) : H.t('secretNoTest', { r: ruleName(c) }));
        return;
      }
      H.logResult('m', `? = ${ruleName(rd.rule)}`, true); H.sfx.collect();
      $('.srule b', game).textContent = ruleName(rd.rule);
      say(`🔓 ${H.t('secretOk', { r: ruleName(rd.rule) })}`, 'good', false);
      busy = true; round++;
      if (round === lv.rounds.length) { setTimeout(() => H.win(def, starsFrom(mistakes), mistakes, `<p>${H.t('secretDone')}</p>`, H.t('secretDone')), 900); return; }
      setTimeout(() => { busy = false; tests = []; if (game.isConnected) { $('.smachine b', game).textContent = '?'; say('', 'info', false); draw(); } }, 1500);
    }
  });
}

// Check for tools/kiem-tra-man.mjs: returns a one-line summary, or bad(id, message).
export function check(lv, id, bad) {
  for (const rd of lv.rounds) {
    if (!rd.cards.includes(rd.rule) || new Set(rd.cards).size !== rd.cards.length) return bad(id, 'thẻ luật thiếu hoặc trùng');
    if (rd.inputs.some(x => applyRule(rd.rule, x) < 0)) return bad(id, 'máy cho ra số âm');
    for (const c of rd.cards) if (c !== rd.rule && rd.inputs.every(x => applyRule(c, x) === applyRule(rd.rule, x))) return bad(id, `luật ${c} không phân biệt được`);
  }
  return `máy bí mật: ${lv.rounds.map(x => `${ruleName(x.rule)} [${x.cards.map(ruleName).join(' ')}]`).join(' | ')}`;
}

// Words on this game's screen, [Vietnamese, English] (added to i18n.js at start).
export const text = {
  ruleWord: ['Luật', 'Rule'],
  inWord: ['Vào', 'In'],
  outWord: ['Ra', 'Out'],
  secretFeed: ['Kéo số vào máy ⚙️ để thử. Kéo thẻ luật vào ô "Luật" khi đã đoán ra.', 'Drag numbers into the machine ⚙️ to test it. Drag a rule card into "Rule" when you know.'],
  secretMore: ['Thử ít nhất 2 số đã rồi hãy đoán!', 'Test at least 2 numbers before you guess!'],
  secretNo: ['Nếu luật là {r} thì {a} phải ra {w}, nhưng máy cho ra {b}.', 'If the rule were {r}, {a} would give {w}, but the machine gave {b}.'],
  secretNoTest: ['Chưa phải luật {r}. Thử thêm một số khác để xem!', 'It is not {r}. Test another number and see!'],
  secretOk: ['Đúng rồi, luật là {r}!', 'Yes, the rule is {r}!'],
  secretDone: ['Bé là thám tử giải mã máy bí mật!', 'You are a secret-machine detective!'],
};

// Look of this game (added to the page once, after css/style.css).
export const css = `
/* secret machine */
.secret-top { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; align-items: center; }
.smachine { display: flex; align-items: center; gap: .5rem; padding: .8rem 1.2rem; border-radius: 1rem; background: #334155; color: #fff; border: 3px solid var(--line); font-size: 2rem; }
.smachine b { min-width: 3rem; text-align: center; background: #0f172a; border-radius: .5rem; padding: 0 .4rem; color: #fde047; }
.smachine.work .gear { animation: spin .7s linear infinite; }
.smachine.drop-hot { outline: 3px solid var(--accent); }
.gear { display: inline-block; }
.srule { padding: .6rem 1rem; border-radius: .8rem; border: 3px dashed var(--line); background: #fef9c3; font-weight: 800; font-size: 1.2rem; }
.srule.drop-hot { outline: 3px solid var(--accent); }
.stable { margin: .7rem auto; border-collapse: collapse; font-size: 1.2rem; }
.stable th, .stable td { padding: .2rem .8rem; text-align: center; }
.stable th { font-size: .85rem; color: var(--muted); }
.game-help { font-size: .9rem; color: var(--muted); margin: .2rem 0; }
`;

export default { kind: 'secret', icon: '🕵️', gen: genSecret, screen: secret, check, text, css };
