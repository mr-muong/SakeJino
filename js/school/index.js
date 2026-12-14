// Door 1 "Học mà chơi": all grades, with ids and lookups. Grade data lives in school/lop-<n>.js.
import { grade as lop2 } from './lop-2.js';
import { grade as lop3 } from './lop-3.js';

// Grades 1-12 of school, and 13 = university student. Only grades with content are in GRADES; any other is "coming soon".
export const UNI = 13;
export const PRE = 0;   // preschool (mầm non)
export const gradeName = n => (n === UNI ? ['Sinh viên', 'University student'] : n === PRE ? ['Mầm non', 'Preschool'] : [`Lớp ${n}`, `Grade ${n}`]);
// What a parent types in the kid's profile: a number 1-12, or "sinh viên" / "đại học" / "university" -> 13. null if not understood.
export function parseGrade(text) {
  const s = String(text ?? '').trim().toLowerCase().normalize('NFC').replace(/^(lớp|lop|grade)\s*/, '');
  if (/^(sinh\s*vi[eê]n|sv|đh|dh|đại\s*học|dai\s*hoc|university|uni|college|student)$/.test(s)) return UNI;
  // a class name like "2A" or "2C6": the grade is the number in front
  const n = Number(/^\d{1,2}(?=[a-zđ]\w*$)/.test(s) ? s.match(/^\d{1,2}/)[0] : s);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}
const SOON = n => ({ id: n, name: gradeName(n), soon: true, subjects: [] });
export const GRADES = [SOON(1), lop2, lop3, SOON(4), SOON(5)];

const LESSONS = new Map();  // id -> lesson level def
const TOPICS = new Map();   // id -> topic
for (const g of GRADES) {
  for (const s of g.subjects) {
    for (const tp of s.topics) {
      tp.id = `h${g.id}-${s.id}-${tp.n}`;
      tp.grade = g.id; tp.subject = s.id;
      tp.lessons = tp.lessons.map((l, i) => {
        const parts = Array.isArray(l.gen) ? l.gen : [l.gen];
        return { id: `${tp.id}${l.key}`, school: true, grade: g.id, subject: s.id, topic: tp.id, num: l.on ? 'Ôn' : l.bai || i + 1, bai: l.bai, ltc: l.ltc, on: l.on,
          title: l.title, gen: parts[0], parts, unit: l.unit, theme: 'school', aid: tp.aid };
      });
      for (const l of tp.lessons) LESSONS.set(l.id, l);
      // Review: the topic's lessons one after another, shorter (at most 2 rounds each)
      if (tp.lessons.length) tp.review = { id: `${tp.id}-on`, school: true, review: true, topic: tp.id, title: [`Ôn tập: ${tp.name[0]}`, `Review: ${tp.name[1]}`] };
      TOPICS.set(tp.id, tp);
    }
  }
}

export const gradeById = n => GRADES.find(g => g.id === n) || (Number.isInteger(n) && n >= PRE && n <= UNI ? SOON(n) : undefined);
export const subjectOf = (g, id) => gradeById(g)?.subjects.find(s => s.id === id);
export const lessonById = id => LESSONS.get(id);
export const topicById = id => TOPICS.get(id);
export const allLessons = () => [...LESSONS.values()];
export const allTopics = () => [...TOPICS.values()];
export const topicsOf = (g, subj, term) => (subjectOf(g, subj)?.topics || []).filter(tp => !term || tp.term === term);

// One part of a lesson as a playable level (a lesson can have several parts)
export const partOf = (l, k) => ({ ...l, id: l.parts.length > 1 ? `${l.id}~${k + 1}` : l.id, gen: l.parts[k] });
// A review part: one game of the lesson (its practice game when it has one after the reading) with fewer rounds
const reviewGen = l => l.parts.find(g => g.kind !== 'vread') || l.parts[0];
export const reviewPart = l => { const g = reviewGen(l); return { ...l, id: `${l.id}~on`, gen: { ...g, ...(g.rounds > 2 ? { rounds: Math.max(2, g.sets?.length || 0) } : {}) } }; };
// The lessons a topic review goes through: not the "Luyện tập chung" ones (they already mix the topic),
// lessons with a practice game before reading-only ones, at most 5, spread over the topic
export function reviewLessons(tp) {
  let ls = tp.lessons.filter(l => !l.ltc && !l.on);
  const practice = ls.filter(l => l.parts.some(g => g.kind !== 'vread'));
  if (practice.length >= 3) ls = practice;
  if (ls.length <= 5) return ls;
  return Array.from({ length: 5 }, (_, i) => ls[Math.round(i * (ls.length - 1) / 4)]);
}
