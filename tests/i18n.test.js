import test from 'node:test';
import assert from 'node:assert/strict';
import { translations, resolveLanguage, defaultLanguage } from '../src/i18n.js';
import { fields, quizModes } from '../src/quiz.js';

test('English is the default; only English and Russian are supported', () => {
  assert.equal(defaultLanguage, 'en');
  assert.deepEqual(Object.keys(translations), ['en', 'ru']);
  for (const value of [undefined, null, '', 'uk', 'fr', 'constructor', '__proto__']) {
    assert.equal(resolveLanguage(value), 'en');
  }
  assert.equal(resolveLanguage('en'), 'en');
  assert.equal(resolveLanguage('ru'), 'ru');
});

test('both languages have the same nonempty interface messages and field labels', () => {
  function check(a, b) {
    assert.deepEqual(Object.keys(a), Object.keys(b));
    for (const key of Object.keys(a)) {
      assert.equal(typeof a[key], typeof b[key]);
      if (typeof a[key] === 'object') check(a[key], b[key]);
      else if (typeof a[key] === 'string') {
        assert.ok(a[key].trim());
        assert.ok(b[key].trim());
      }
    }
  }
  check(translations.en, translations.ru);
  for (const t of Object.values(translations)) {
    assert.equal(t.fields.length, fields.length);
    assert.deepEqual(Object.keys(t.modes), quizModes);
    assert.match(t.position(2, 10), /2.*10/);
    assert.match(t.mistakeCount(3, 10), /3.*10/);
  }
});
