// What a level, lesson or test will read aloud: [text, kind, lang] with kind 'auto' (speak), 'en' (speakEn) or 'vi'
// (speakVi). The page sends them to the server when it opens (sound.js warmSpeech), so the natural voice is ready
// before the kid needs it; tools/tao-giong.mjs uses the same list to make every lesson's voice ahead of time.

const MARKS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const WORD_KEYS = new Set(['word', 'pickWord', 'en', 'sentence', 'small', 'full', 'text', 'label', 'read']);
const vi = x => (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' ? x[0] : typeof x === 'string' ? x : null);
const pick = (x, ui) => (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' ? x[ui === 'en' ? 1 : 0] : typeof x === 'string' ? x : null);

// a line worth reading: not a placeholder ({story}) or a block list of a coding level ('Lặp 3 [Đi tới]')
export const readable = text => typeof text === 'string' && /[A-Za-zÀ-ỹ0-9]/.test(text) && text.length <= 600 && !/[{}[\]]/.test(text);

export function levelTexts(lv, { lang = null, ui = 'vi' } = {}) {
  const out = [];
  const add = (text, kind = 'auto') => { if (readable(text)) out.push([text, kind, lang]); };
  // a word or a short line of a game: the Vietnamese voice when it has Vietnamese marks, else the English one
  const word = x => { if (typeof x !== 'string' || !/[A-Za-zÀ-ỹ]{2}/.test(x)) return; add(x, lang === 'en' || !MARKS.test(x) ? 'en' : 'vi'); };
  const walk = (o, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 6) return;
    if (Array.isArray(o)) { o.forEach(x => walk(x, depth + 1)); return; }
    for (const [k, v] of Object.entries(o)) {
      if (k === 'say' || k === 'intro') add(pick(v, ui));
      else if (k === 'hints' && Array.isArray(v)) v.forEach(h => add(pick(h, ui)));
      else if (WORD_KEYS.has(k) && typeof v === 'string') word(v);
      else if (typeof v === 'object') walk(v, depth + 1);
    }
  };
  if (!lv || typeof lv !== 'object') return out;
  const say = pick(lv.say, ui);
  if (say) add(`${lv.sayFix ? pick(lv.sayFix, ui) + ' ' : ''}${say}`);   // the line read when a level opens: first
  walk(lv);
  return out;
}
export { vi as viText };
