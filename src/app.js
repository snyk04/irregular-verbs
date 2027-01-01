import { verbs } from './verbs.js';
import { fields, createQuiz, grade, summarize } from './quiz.js';

const app = document.querySelector('#app');
let screen = 'menu';
let count = 10;
let questions = [];
let results = [];
let cursor = 0;

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const arrow = '<span aria-hidden="true">→</span>';

function menu() {
  screen = 'menu';
  app.innerHTML = `
    <section class="welcome">
      <div class="intro">
        <div class="eyebrow"><span class="live-dot"></span> Тренажёр английского</div>
        <h1>Неправильные<br>глаголы.<br><em>Правильная практика.</em></h1>
        <p class="lead">Одна форма известна. Три — за тобой.<br class="desktop-break"> Проверь свои знания и разберись в ошибках.</p>
        <div class="hero-forms" aria-hidden="true">
          <span>go <small>V1</small></span><b>→</b><span>went <small>V2</small></span><b>→</b><span>gone <small>V3</small></span>
        </div>
      </div>
      <section class="panel setup" aria-labelledby="setup-title">
        <div class="panel-icon" aria-hidden="true">↗</div>
        <h2 id="setup-title">Начать практику</h2>
        <p>Выбери количество глаголов в тесте.</p>
        <div class="choice-grid" role="group" aria-label="Количество глаголов">
          ${[10, 20, 30].map(n => `<button type="button" class="choice ${count === n ? 'selected' : ''}" data-count="${n}" aria-pressed="${count === n}"><strong>${n}</strong><span>${n === 10 ? 'Быстро' : n === 20 ? 'Стандарт' : 'Подробно'}</span></button>`).join('')}
        </div>
        <button class="primary" id="start">Начать тест ${arrow}</button>
        <div class="setup-note"><span aria-hidden="true">✓</span> Результат и разбор ошибок в конце</div>
      </section>
    </section>
    <section class="info-strip" aria-label="Как работает тест">
      <div><strong>${verbs.length}</strong><span>неправильных глаголов</span></div>
      <div><strong>3 формы</strong><span>V1, V2, V3 и перевод</span></div>
      <div><strong>Без таймера</strong><span>практикуйся в своём темпе</span></div>
    </section>`;
  app.querySelectorAll('[data-count]').forEach(button => button.addEventListener('click', () => {
    count = Number(button.dataset.count);
    app.querySelectorAll('[data-count]').forEach(option => {
      const selected = Number(option.dataset.count) === count;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
  }));
  document.querySelector('#start').addEventListener('click', start);
}

function start() {
  questions = createQuiz(count);
  results = [];
  cursor = 0;
  question();
}

function question() {
  screen = 'quiz';
  const current = questions[cursor];
  app.innerHTML = `
    <section class="quiz-wrap">
      <div class="quiz-top"><button type="button" class="text-button" id="exit">← В меню</button><span>Глагол <strong>${cursor + 1}</strong> из ${questions.length}</span></div>
      <div class="progress" role="progressbar" aria-label="Прогресс теста" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="${cursor}"><span style="width:${cursor / questions.length * 100}%"></span></div>
      <section class="panel question-panel">
        <div class="eyebrow">Вспомни три оставшихся поля</div>
        <h1 class="question-title">Заполни пропуски</h1>
        <form id="answer-form" autocomplete="off">
          <div class="fields">
            ${fields.map((field, index) => `
              <label class="field ${index === current.clue ? 'provided' : ''}">
                <span class="field-label"><span class="field-code">${field.label}</span> ${field.name}${index === current.clue ? '<span class="given-label">Дано</span>' : ''}</span>
                ${index === current.clue 
                  ? `<input value="${escapeHTML(current.verb[index][0])}" readonly tabindex="-1" aria-label="${field.name}, дано">`
                  : `<input name="field-${index}" placeholder="${field.placeholder}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" ${index !== 3 ? 'lang="en"' : ''}>`}
              </label>`).join('')}
          </div>
          <div class="question-actions"><button type="button" class="text-button" id="skip">Пропустить</button><button class="primary next" type="submit">${cursor + 1 === questions.length ? 'Завершить тест' : 'Далее'} ${arrow}</button></div>
          <p class="keyboard-hint"><kbd>Enter</kbd> — следующий глагол</p>
        </form>
      </section>
    </section>`;
  const form = document.querySelector('#answer-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([name, value]) => [Number(name.slice(6)), value]));
    advance(values);
  });
  document.querySelector('#skip').addEventListener('click', () => advance({}));
  document.querySelector('#exit').addEventListener('click', backHome);
  form.querySelector('input:not([readonly])').focus({ preventScroll: true });
}

function advance(values) {
  results.push(grade(questions[cursor], values));
  cursor++;
  if (cursor < questions.length) question();
  else showResults();
}

function backHome() {
  if (screen === 'quiz' && !window.confirm('Выйти из теста? Прогресс текущего теста будет потерян.')) return;
  menu();
}

function showResults() {
  screen = 'results';
  const s = summarize(results);
  const mistakes = results.filter(result => !result.perfect);
  const heading = s.percent === 100 ? 'Отличная работа!' : s.percent >= 70 ? 'Хорошая работа!' : 'Есть куда расти!';
  app.innerHTML = `
    <section class="results-wrap">
      <div class="results-heading"><div class="eyebrow"><span class="live-dot"></span> Тест завершён</div><h1>${heading}</h1><p>Вот как прошла твоя практика.</p></div>
      <section class="panel score-panel">
        <div class="score-ring" style="--score:${s.percent}%"><div><strong>${s.percent}%</strong><span>точность</span></div></div>
        <div class="score-stats">
          <div><span>Правильные ответы</span><strong>${s.correct}<small> / ${s.total}</small></strong></div>
          <div><span>Глаголы без ошибок</span><strong>${s.perfect}<small> / ${s.count}</small></strong></div>
        </div>
      </section>
      <div class="result-actions"><button class="secondary" id="menu">← В меню</button><button class="primary" id="retry">Новый тест ${arrow}</button></div>
      <section class="review" aria-labelledby="review-title">
        <div class="review-heading"><h2 id="review-title">Разбор ответов</h2><span>${mistakes.length} из ${s.count} с ошибками</span></div>
        ${!mistakes.length ? '<div class="panel all-correct">✓ Все глаголы заполнены верно!</div>' : ''}
        ${[...mistakes, ...results.filter(result => result.perfect)].map(result => `
          <article class="panel review-card">
            <div class="review-card-top"><strong>${escapeHTML(result.question.verb[0][0])}</strong><span class="status ${result.perfect ? 'good' : 'bad'}">${result.correct}/3</span></div>
            <div class="review-fields">${result.details.map(detail => `
              <div class="review-field ${detail.given ? 'given' : detail.correct ? 'good' : 'bad'}"><span class="review-label">${fields[detail.index].label}</span><span class="review-answer">${escapeHTML(detail.answer || '—')}</span>${!detail.correct ? `<span class="expected">Верно: ${escapeHTML([detail.expected, ...detail.alternatives].join(' / '))}</span>` : ''}</div>
            `).join('')}</div>
          </article>`).join('')}
      </section>
    </section>`;
  document.querySelector('#menu').addEventListener('click', menu);
  document.querySelector('#retry').addEventListener('click', start);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.querySelector('#home-link').addEventListener('click', backHome);
menu();
