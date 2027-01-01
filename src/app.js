import { verbs } from './verbs.js';
import { fields, createQuiz, grade, summarize, quizModes, defaultMode } from './quiz.js';
import { translations, resolveLanguage, languageKey, defaultLanguage } from './i18n.js';

const app = document.querySelector('#app');
const languageSelect = document.querySelector('#language-select');
let language = defaultLanguage;
try {
  language = resolveLanguage(localStorage.getItem(languageKey));
} catch {
  // The quiz remains usable if browser storage is unavailable.
}
let t = translations[language];
let screen = 'menu';
let count = 10;
let mode = defaultMode;
let questions = [];
let results = [];
let cursor = 0;

function updatePageLanguage() {
  document.documentElement.lang = language;
  document.title = t.title;
  document.querySelector('meta[name="description"]').content = t.description;
  document.querySelector('#home-link').setAttribute('aria-label', t.homeLabel);
  document.querySelector('#header-note').textContent = t.headerNote;
  document.querySelector('#footer-note').textContent = t.footerNote;
  languageSelect.value = language;
  languageSelect.setAttribute('aria-label', t.languageLabel);
}

function getAnswers(form) {
  return Object.fromEntries([...new FormData(form)].map(([name, value]) => [Number(name.slice(6)), value]));
}

languageSelect.addEventListener('change', () => {
  const draft = screen === 'quiz' ? getAnswers(document.querySelector('#answer-form')) : {};
  language = resolveLanguage(languageSelect.value);
  t = translations[language];
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // Fall back to the current page's language.
  }
  updatePageLanguage();
  if (screen === 'quiz') question(draft, false);
  else if (screen === 'results') showResults(false);
  else menu();
});

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const arrow = '<span aria-hidden="true">→</span>';

function menu() {
  screen = 'menu';
  app.innerHTML = `
    <section class="welcome">
      <div class="intro">
        <div class="eyebrow"><span class="live-dot"></span> ${t.welcomeEyebrow}</div>
        <h1>${t.welcomeTitle}</h1>
        <p class="lead">${t.welcomeLead}</p>
        <div class="hero-forms" aria-hidden="true">
          <span>go <small>V1</small></span><b>→</b><span>went <small>V2</small></span><b>→</b><span>gone <small>V3</small></span>
        </div>
      </div>
      <section class="panel setup" aria-labelledby="setup-title">
        <div class="panel-icon" aria-hidden="true">↗</div>
        <h2 id="setup-title">${t.setupTitle}</h2>
        <div class="setup-label" id="mode-label">${t.modeLabel}</div>
        <div class="mode-grid" role="group" aria-labelledby="mode-label">
          ${quizModes.map(value => `<button type="button" class="choice mode-choice ${mode === value ? 'selected' : ''}" data-mode="${value}" aria-pressed="${mode === value}"><strong>${t.modes[value].name}</strong><span>${t.modes[value].description}</span></button>`).join('')}
        </div>
        <div class="setup-label" id="count-label">${t.countLabel}</div>
        <div class="choice-grid" role="group" aria-labelledby="count-label">
          ${[10, 20, 30].map(n => `<button type="button" class="choice ${count === n ? 'selected' : ''}" data-count="${n}" aria-pressed="${count === n}"><strong>${n}</strong><span>${t.countNames[n]}</span></button>`).join('')}
        </div>
        <button class="primary" id="start">${t.start} ${arrow}</button>
        <div class="setup-note"><span aria-hidden="true">✓</span> ${t.setupNote}</div>
      </section>
    </section>
    <section class="info-strip" aria-label="${t.infoLabel}">
      <div><strong>${verbs.length}</strong><span>${t.verbCount}</span></div>
      <div><strong>${t.threeForms}</strong><span>${t.formsDescription}</span></div>
      <div><strong>${t.noTimer}</strong><span>${t.ownPace}</span></div>
    </section>`;
  app.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    app.querySelectorAll('[data-mode]').forEach(option => {
      const selected = option.dataset.mode === mode;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
  }));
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
  questions = createQuiz(count, mode);
  results = [];
  cursor = 0;
  question();
}

function question(draft = {}, focus = true) {
  screen = 'quiz';
  const current = questions[cursor];
  app.innerHTML = `
    <section class="quiz-wrap">
      <div class="quiz-top"><button type="button" class="text-button" id="exit">← ${t.back}</button><span>${t.position(cursor + 1, questions.length)}</span></div>
      <div class="progress" role="progressbar" aria-label="${t.progress}" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="${cursor}"><span style="width:${cursor / questions.length * 100}%"></span></div>
      <section class="panel question-panel">
        <div class="eyebrow">${t.quizEyebrow}</div>
        <h1 class="question-title">${t.quizTitle}</h1>
        <form id="answer-form" autocomplete="off">
          <div class="fields">
            ${fields.map((field, index) => `
              <label class="field ${index === current.clue ? 'provided' : ''}">
                <span class="field-label"><span class="field-code">${field.label}</span> ${t.fields[index].name}${index === current.clue ? `<span class="given-label">${t.given}</span>` : ''}</span>
                ${index === current.clue 
                  ? `<input value="${escapeHTML(current.verb[index][0])}" lang="${index === 3 ? 'ru' : 'en'}" readonly tabindex="-1" aria-label="${t.fields[index].name}, ${t.given}">`
                  : `<input name="field-${index}" value="${escapeHTML(draft[index] ?? '')}" placeholder="${t.fields[index].placeholder}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" ${index !== 3 ? 'lang="en"' : 'lang="ru"'}>`}
              </label>`).join('')}
          </div>
          <div class="question-actions"><button type="button" class="text-button" id="skip">${t.skip}</button><button class="primary next" type="submit">${cursor + 1 === questions.length ? t.finish : t.next} ${arrow}</button></div>
          <p class="keyboard-hint"><kbd>Enter</kbd> — ${t.keyboardHint}</p>
        </form>
      </section>
    </section>`;
  const form = document.querySelector('#answer-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    advance(getAnswers(form));
  });
  document.querySelector('#skip').addEventListener('click', () => advance({}));
  document.querySelector('#exit').addEventListener('click', backHome);
  if (focus) form.querySelector('input:not([readonly])').focus({ preventScroll: true });
}

function advance(values) {
  results.push(grade(questions[cursor], values));
  cursor++;
  if (cursor < questions.length) question();
  else showResults();
}

function backHome() {
  if (screen === 'quiz' && !window.confirm(t.exitConfirm)) return;
  menu();
}

function showResults(scroll = true) {
  screen = 'results';
  const s = summarize(results);
  const mistakes = results.filter(result => !result.perfect);
  const heading = s.percent === 100 ? t.excellent : s.percent >= 70 ? t.good : t.keepPracticing;
  app.innerHTML = `
    <section class="results-wrap">
      <div class="results-heading"><div class="eyebrow"><span class="live-dot"></span> ${t.completed}</div><h1>${heading}</h1><p>${t.resultsDescription}</p></div>
      <section class="panel score-panel">
        <div class="score-ring" style="--score:${s.percent}%"><div><strong>${s.percent}%</strong><span>${t.accuracy}</span></div></div>
        <div class="score-stats">
          <div><span>${t.correctAnswers}</span><strong>${s.correct}<small> / ${s.total}</small></strong></div>
          <div><span>${t.perfectVerbs}</span><strong>${s.perfect}<small> / ${s.count}</small></strong></div>
        </div>
      </section>
      <div class="result-actions"><button class="secondary" id="menu">← ${t.back}</button><button class="primary" id="retry">${t.retry} ${arrow}</button></div>
      <section class="review" aria-labelledby="review-title">
        <div class="review-heading"><h2 id="review-title">${t.review}</h2><span>${t.mistakeCount(mistakes.length, s.count)}</span></div>
        ${!mistakes.length ? `<div class="panel all-correct">✓ ${t.allCorrect}</div>` : ''}
        ${[...mistakes, ...results.filter(result => result.perfect)].map(result => `
          <article class="panel review-card">
            <div class="review-card-top"><strong>${escapeHTML(result.question.verb[0][0])}</strong><span class="status ${result.perfect ? 'good' : 'bad'}">${result.correct}/3</span></div>
            <div class="review-fields">${result.details.map(detail => `
              <div class="review-field ${detail.given ? 'given' : detail.correct ? 'good' : 'bad'}"><span class="review-label">${fields[detail.index].label}</span><span class="review-answer">${escapeHTML(detail.answer || '—')}</span>${!detail.correct ? `<span class="expected">${t.expected}: ${escapeHTML([detail.expected, ...detail.alternatives].join(' / '))}</span>` : ''}</div>
            `).join('')}</div>
          </article>`).join('')}
      </section>
    </section>`;
  document.querySelector('#menu').addEventListener('click', menu);
  document.querySelector('#retry').addEventListener('click', start);
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
}

document.querySelector('#home-link').addEventListener('click', backHome);
updatePageLanguage();
menu();
