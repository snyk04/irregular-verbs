import { verbs } from './verbs.js';

export const fields = [
  { label: 'V1' },
  { label: 'V2' },
  { label: 'V3' },
  { label: 'RU' },
];

export const quizModes = ['standard', 'random'];
export const defaultMode = 'standard';

export function normalize(value) {
  return String(value ?? '').normalize('NFC').toLowerCase().trim().replace(/ё/g, 'е').replace(/\s+/g, ' ');
}

export function isCorrect(value, options) {
  const answer = normalize(value);
  if (!answer) return false;
  const allowed = options.map(normalize);
  if (allowed.includes(answer)) return true;
  // Accept a list of valid alternatives; reject any unknown answer.
  const parts = answer.split(/[,;/]/).map(normalize).filter(Boolean);
  return parts.length > 1 && parts.every(part => allowed.includes(part));
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createQuiz(count, mode = defaultMode, random = Math.random) {
  if (!Number.isInteger(count) || count < 1 || count > verbs.length) throw new RangeError('Invalid quiz length');
  if (!quizModes.includes(mode)) throw new RangeError('Invalid quiz mode');
  const selected = shuffled(verbs, random).slice(0, count);
  if (mode === 'standard') return selected.map(verb => ({ verb, clue: 0 }));
  // A single clue must identify the expected verb. Avoid ambiguous translations,
  // e.g. "делать" for both make and do, even when listed as alternate meanings.
  return selected.map(verb => {
    const possible = fields.map((_, i) => i).filter(i =>
      !verbs.some(other => other !== verb && other[i].some(value => normalize(value) === normalize(verb[i][0])))
    );
    const clue = possible[Math.floor(random() * possible.length)] ?? 0;
    return { verb, clue };
  });
}

export function grade(question, answers) {
  const details = question.verb.map((options, index) => ({
    index, expected: options[0], alternatives: options.slice(1),
    answer: index === question.clue ? options[0] : String(answers[index] ?? ''),
    given: index === question.clue,
    correct: index === question.clue || isCorrect(answers[index], options),
  }));
  const correct = details.filter(field => !field.given && field.correct).length;
  return { question, details, correct, total: 3, perfect: correct === 3 };
}

export function summarize(results) {
  const correct = results.reduce((sum, result) => sum + result.correct, 0);
  const total = results.length * 3;
  const perfect = results.filter(result => result.perfect).length;
  return { correct, total, perfect, count: results.length, percent: total ? Math.round(correct / total * 100) : 0 };
}
