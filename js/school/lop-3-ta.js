// Door 1, grade 3, English (Tiếng Anh 3 Global Success): topics follow the book map, like lop-2.js.
// Each unit has three lessons (new words, sentence pattern, sound), then a Review after units 5, 10, 15 and 20.
// Book unit n has the word / sentence id 100 + n (words.js UNITS3, games/order.js UNIT_SENTENCES; Starter = 100).
// `unit: -(100 + n)` = only that unit's words; `unit: 100 + n` = Starter and units 1..n of book 3.

const L = (key, vi, en, gen, extra = {}) => ({ key, title: [vi, en], gen, ...extra });

// [unit, three new words of the title, sentence pattern of the title, focus sounds]
const UNITS = [
  [1, 'hello, hi, bye', 'Hello. I’m Lan.', ['h', 'b'], ['thanks']],
  [2, 'name, old, years', 'What’s your name?', ['m', 'n']],
  [3, 'friend, teacher, this', 'This is my friend.', ['th']],
  [4, 'ear, eye, hair', 'What’s this? – It’s a nose.', ['h', 'ear'], ['mouth', 'touch']],
  [5, 'dancing, painting, running', 'What’s your hobby?', ['p', 'r']],
  [6, 'school, library, gym', 'Let’s go to the library!', ['pl', 'cl']],
  [7, 'stand, sit, speak', 'May I come in?', ['sp', 'st']],
  [8, 'book, pencil, ruler', 'Do you have a pencil?', ['oo', 'e'], ['ruler']],
  [9, 'black, blue, brown', 'What colour is it?', ['bl', 'br']],
  [10, 'chess, football, volleyball', 'What do you do at break time?', ['f', 'v']],
  [11, 'father, mother, sister', 'Who’s this? – It’s my father.', ['o', 'ure']],
  [12, 'doctor, nurse, farmer', 'What’s her job?', ['er', 'or']],
  [13, 'house, bedroom, kitchen', 'Where’s the lamp?', ['ou', 'ow']],
  [14, 'bed, door, window', 'There’s a bed in the room.', ['oo', 'oor']],
  [15, 'bread, meat, rice', 'Would you like some milk?', ['ea']],
  [16, 'cat, parrot, rabbit', 'Do you have any pets?', ['o']],
  [17, 'kite, plane, teddy', 'She has a teddy bear.', ['i', 'oy'], ['train', 'kite']],
  [18, 'reading, writing, listen', 'What are you doing?', ['n', 'ng']],
  [19, 'cycling, skating, skipping', 'What’s she doing?', ['pl', 'fl']],
  [20, 'elephant, horse, peacock', 'What can you see?', ['a'], ['peacock']],
];

// [.., not]: words with those letters but another sound (thanks, mouth, train …) are left out of the sound lesson
const unitLessons = ([n, words, sentence, sounds, not = []]) => {
  const unit = -(100 + n);
  const sv = sounds.join(' và '), se = sounds.join(' and ');
  return [
    L(`u${n}a`, `Unit ${n} · Từ mới: ${words}`, `Unit ${n} · New words: ${words}`,
      [{ kind: 'listen', rounds: 4, choices: 4 }, { kind: 'guess', mode: 'scramble', len: [3, 8] }], { unit }),
    L(`u${n}b`, `Unit ${n} · Mẫu câu: ${sentence}`, `Unit ${n} · Sentence: ${sentence}`,
      [{ kind: 'order', what: 'sentence', pool: 100 + n }, { kind: 'order', what: 'sentence', pool: 100 + n }, { kind: 'speak', rounds: 4, pool: 100 + n }], { unit }),
    L(`u${n}c`, `Unit ${n} · Âm ${sv}`, `Unit ${n} · The sound${sounds.length > 1 ? 's' : ''} ${se}`,
      [{ kind: 'guess', mode: 'fill', len: [3, 10], hide: 1, decoys: 2, sound: sounds, not }, { kind: 'listen', rounds: 3, choices: 4, sound: sounds, not }], { unit }),
  ];
};

const review = (k, from, to) => L(`r${k}`, `Review ${k} · Ôn tập Unit ${from}–${to}`, `Review ${k} · Units ${from}–${to}`,
  [{ kind: 'listen', rounds: 4, choices: 4 }, { kind: 'guess', mode: 'fix', len: [3, 6] }, { kind: 'crossword' }], { unit: 100 + to });

const units = (from, to) => UNITS.filter(([n]) => n >= from && n <= to).flatMap(unitLessons);

export const ta3Topics = [
  { n: 1, term: 1, icon: '👋', book: true, name: ['Unit 1–5: Chào hỏi, tên, bạn bè, cơ thể, sở thích', 'Units 1–5: Hello, names, friends, bodies, hobbies'], lessons: [
    L('s0', 'Starter · Số đếm: one … ten', 'Starter · Numbers: one … ten',
      [{ kind: 'listen', rounds: 4, choices: 4 }, { kind: 'order', what: 'sentence', pool: 100 }, { kind: 'speak', rounds: 4, pool: 100 }], { unit: -100 }),
    ...units(1, 5), review(1, 1, 5),
  ] },
  { n: 2, term: 1, icon: '🏫', book: true, name: ['Unit 6–10: Trường học, đồ dùng, màu sắc, giờ ra chơi', 'Units 6–10: School, school things, colours, break time'], lessons: [
    ...units(6, 10), review(2, 6, 10),
  ] },
  { n: 3, term: 2, icon: '👨‍👩‍👧', book: true, name: ['Unit 11–15: Gia đình, nghề nghiệp, ngôi nhà, phòng ngủ, bữa ăn', 'Units 11–15: Family, jobs, house, bedroom, dining table'], lessons: [
    ...units(11, 15), review(3, 11, 15),
  ] },
  { n: 4, term: 2, icon: '🦁', book: true, name: ['Unit 16–20: Thú cưng, đồ chơi, vui chơi, ngoài trời, sở thú', 'Units 16–20: Pets, toys, playing, outdoors, the zoo'], lessons: [
    ...units(16, 20), review(4, 16, 20),
  ] },
];
