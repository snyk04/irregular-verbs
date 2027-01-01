import test from 'node:test';
import assert from 'node:assert/strict';
import { verbs } from '../src/verbs.js';
import { createQuiz, defaultMode, grade, isCorrect, normalize, summarize } from '../src/quiz.js';

test('dictionary has unique verbs and four populated fields', () => {
  assert.equal(new Set(verbs.map(v => v[0][0])).size, verbs.length);
  assert.ok(verbs.length >= 100);
  for (const verb of verbs) {
    assert.equal(verb.length, 4);
    assert.ok(verb.every(field => field.length > 0 && field.every(Boolean)));
  }
});

test('random tests contain unique verbs and an unambiguous clue', () => {
  for (const size of [10, 20, 30, verbs.length]) {
    for (let run = 0; run < 12; run++) {
      const questions = createQuiz(size, 'random');
      assert.equal(questions.length, size);
      assert.equal(new Set(questions.map(q => q.verb)).size, size);
      for (const q of questions) {
        assert.ok(q.clue >= 0 && q.clue < 4);
        assert.equal(verbs.filter(v => v[q.clue].some(a => normalize(a) === normalize(q.verb[q.clue][0]))).length, 1);
      }
    }
  }
});

test('standard is the default mode and always provides V1', () => {
  assert.equal(defaultMode, 'standard');
  for (const size of [10, 20, 30, verbs.length]) {
    const questions = createQuiz(size);
    assert.equal(questions.length, size);
    assert.equal(new Set(questions.map(q => q.verb)).size, size);
    assert.ok(questions.every(q => q.clue === 0));
    assert.deepEqual(questions.map(q => q.clue), createQuiz(size, 'standard').map(q => q.clue));
  }
});

test('random mode can provide any of the four fields', () => {
  const clues = new Set([0, 0.3, 0.6, 0.9].flatMap(value =>
    createQuiz(verbs.length, 'random', () => value).map(q => q.clue)));
  assert.deepEqual([...clues].sort(), [0, 1, 2, 3]);
});

test('invalid quiz modes are rejected', () => {
  assert.throws(() => createQuiz(10, 'unknown'), RangeError);
});

test('answer comparison accepts case, whitespace, alternatives and yo', () => {
  assert.ok(isCorrect('  GOTTEN ', ['got', 'gotten']));
  assert.ok(isCorrect('замёрзнуть', ['замерзнуть']));
  assert.ok(isCorrect('was / were', ['was', 'were']));
  assert.ok(!isCorrect('was / wrong', ['was', 'were']));
  assert.ok(!isCorrect('', ['go']));
});

test('only the three missing fields contribute to the score', () => {
  const verb = [['go'], ['went'], ['gone'], ['идти', 'ходить']];
  const q = { verb, clue: 0 };
  const full = grade(q, { 1: 'WENT', 2: 'gone', 3: 'ходить' });
  const partial = grade(q, { 1: 'went', 2: '', 3: 'wrong' });
  const empty = grade(q, {});
  assert.equal(full.correct, 3);
  assert.equal(full.perfect, true);
  assert.equal(partial.correct, 1);
  assert.equal(empty.correct, 0);
  assert.deepEqual(summarize([full, partial, empty]), { correct: 4, total: 9, perfect: 1, count: 3, percent: 44 });
});

test('invalid quiz counts are rejected', () => {
  for (const count of [0, -1, 1.5, verbs.length + 1]) assert.throws(() => createQuiz(count), RangeError);
});
