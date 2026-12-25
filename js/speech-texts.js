// What a level, lesson or test will read aloud: [text, kind, lang] with kind 'auto' (speak), 'en' (speakEn), 'vi'
// (speakVi) or 'read' (toggleRead: a long text, sentence by sentence). The page sends them to the server when it opens
// (sound.js warmSpeech), so the natural voice is ready before the kid needs it; tools/tao-giong.mjs uses the same list
// to make every lesson's voice ahead of time. A game that reads something new must be listed in BY_KIND below
// (tools/tao-giong.mjs --check only counts what is listed here).

const MARKS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const WORD_KEYS = new Set(['word', 'pickWord', 'en', 'sentence', 'small', 'full', 'text', 'label', 'read']);
const vi = x => (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' ? x[0] : typeof x === 'string' ? x : null);
const pick = (x, ui) => (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' ? x[ui === 'en' ? 1 : 0] : typeof x === 'string' ? x : null);

// a line worth reading: not a placeholder left unfilled ({story})
export const readable = text => typeof text === 'string' && /[A-Za-zÀ-ỹ0-9]/.test(text) && text.length <= 600 && !/[{}]/.test(text);
// a question is shown as HTML and read as plain text
export const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();

// games that read their own fields: what they read, exactly as their screen builds it -> [text, kind, lang?]
export const eqSay = eq => `${eq.replace('−', 'trừ').replace('×', 'nhân')}.`;   // a coding level's sum, read when it is solved
const rounds = lv => lv.rounds || [];
const BY_KIND = {
  vread: lv => [[`${lv.title2}.\n${lv.text}`, 'read', lv.en ? 'en' : 'vi']],
  vspell: (lv, ui) => rounds(lv).flatMap(r => [[r.full, 'vi'], [`${ui === 'en' ? 'Not quite: it is spelled' : 'Chưa đúng: viết là'} ${r.answer}.`, 'auto']]),
  guess: lv => [[lv.word, 'auto']],
  group: lv => (lv.expr ? [[lv.expr.replace('×', 'nhân').replace(':', 'chia'), 'auto']] : []),
  punct: lv => rounds(lv).map(r => [r.full, 'vi']),
  vsort: (lv, ui) => (lv.items || []).flatMap(x => { const b = (lv.baskets || []).find(k => k.k === x.g); return [[x.text, 'vi'], ...(b ? [[`"${x.text}" → ${pick(b.name, ui)}`, 'auto']] : [])]; }),
  gridword: lv => rounds(lv).map(r => [r.word.toLowerCase(), 'vi']),
  pairs: lv => rounds(lv).filter(r => r.mode !== 'own').flatMap(r => Object.entries(r.match).map(([a, b]) => [`${a}, ${b}`, 'vi'])),
  numword: lv => rounds(lv).map(r => [r.word, 'en']),
  compass: lv => rounds(lv).map(r => [r.text, 'en']),
  read: lv => (lv.text ? lv.text.lines.flatMap(l => l.split(' ')).map(w => [w.replace(/[^A-Za-z'’-]/g, ''), 'en']) : rounds(lv).map(r => [r.s, 'en'])),
  speak: lv => rounds(lv).map(r => [r.s, 'en']),
  write: lv => rounds(lv).map(r => [r.q || (lv.mode === 'sentence' ? r.toks.join(' ') : r.en), 'en']),
  order: lv => (lv.words && lv.sentence ? [lv.sentence, ...(lv.vi ? lv.alts || [] : [])].map(s => [s + (lv.mark || '.'), lv.vi ? 'vi' : 'en']) : []),
};

// fill: puts the character's words in place of {hero}, {item}… (i18n.js fill)
export function levelTexts(lv, { lang = null, ui = 'vi', fill = s => s } = {}) {
  const out = [];
  const add = (text, kind = 'auto', l = lang) => {
    if (typeof text !== 'string') return;
    text = fill(text);
    if (kind === 'read' ? /[A-Za-zÀ-ỹ]/.test(text) : readable(text)) out.push([text, kind, l]);
  };
  // a word or a short line of a game: the Vietnamese voice when it has Vietnamese marks, else the English one
  const word = x => { if (typeof x !== 'string' || !/[A-Za-zÀ-ỹ]{2}/.test(x)) return; add(x, lang === 'en' || !MARKS.test(x) ? 'en' : 'vi'); };
  const walk = (o, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 6) return;
    if (Array.isArray(o)) { o.forEach(x => walk(x, depth + 1)); return; }
    const own = !!BY_KIND[o.kind];
    for (const [k, v] of Object.entries(o)) {
      if (k === 'say' || k === 'intro') add(pick(v, ui));
      else if (k === 'hints' && Array.isArray(v)) v.forEach(h => add(pick(h, ui)));
      else if (own && (k === 'rounds' || k === 'items' || k === 'text' || k === 'sentence')) continue;   // BY_KIND has them
      else if (WORD_KEYS.has(k) && typeof v === 'string') word(v);
      else if (typeof v === 'object') walk(v, depth + 1);
    }
  };
  if (!lv || typeof lv !== 'object') return out;
  const say = pick(lv.say, ui);
  if (say) add(`${lv.sayFix ? pick(lv.sayFix, ui) + ' ' : ''}${say}`);   // the line read when a level opens: first
  const rs = Array.isArray(lv.rounds) ? lv.rounds : [];
  const line = x => { const s = pick(x, ui); return s ? plain(s) : null; };
  for (const r of rs) add(line(r?.ask));            // the questions, in the order they come
  for (const [text, kind, l] of BY_KIND[lv.kind]?.(lv, ui) || []) add(text, kind, l ?? lang);
  if (lv.equation) add(eqSay(lv.equation));
  walk(lv);
  for (const r of rs) add(line(r?.why));            // why an answer was wrong: only some kids hear these
  return out;
}
export { vi as viText };
