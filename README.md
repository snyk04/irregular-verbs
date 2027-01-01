# Verb Lab — Irregular Verbs

A minimalist practice tool for English irregular verbs: V1, V2, V3, and Russian translations.

## Getting Started

Python 3 and Node.js are only required for local development and testing. There are no dependencies.

```sh
npm start
```

Open http://localhost:8000. Press Ctrl+C to stop the server.

```sh
npm test
```

## MVP

- English (default) and Russian interface languages, switchable at any time and remembered in the browser. Verb translations remain Russian.
- 10, 20, or 30 randomly selected verbs with no duplicates within a quiz.
- Two quiz modes: Standard (default), which always provides V1, and Random, which provides an unambiguous hint from V1, V2, V3, or the translation. Recall the remaining three fields in either mode.
- Mistakes are revealed at the end of the quiz. Unfamiliar verbs can be skipped.
- Results include the percentage of correct fields, the number of fully correct verbs, and a breakdown of answers.
- Predefined translation synonyms and common verb form variants are accepted.
- All data and quiz state are handled in the browser, with no registration or backend required. Unfinished sessions are not preserved on page reload.

## Project Structure

- `index.html` — HTML shell.
- `styles.css` — responsive styling.
- `src/verbs.js` — verb dictionary with accepted answers.
- `src/quiz.js` — quiz generation and scoring.
- `src/app.js` — user interface and quiz state.
- `src/i18n.js` — interface translations and language selection defaults.
- `tests/quiz.test.js` — automated tests for quiz logic.
- `tests/i18n.test.js` — automated tests for language defaults and translation coverage.

## GitHub Desktop and GitHub Pages

1. If the folder is not already a Git repository, run `git init -b main` inside it or create a repository in GitHub Desktop using this folder as its root.
2. Add the local repository to GitHub Desktop and make the initial commit.
3. Click Publish repository. Use a public repository for free GitHub Pages hosting.
4. On GitHub, go to Settings → Pages → Build and deployment → Deploy from a branch.
5. Select main and /(root), then click Save.

The static files are ready to publish without a build step. All paths are relative, so the application also works when hosted in a GitHub Pages subdirectory.
