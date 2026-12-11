<p align="center">
  <img src="public/logo.png" alt="KeyQuest" width="120" />
</p>

<h1 align="center">KeyQuest</h1>

<p align="center">
  <strong>Type fast. Think faster.</strong><br />
  A typing and riddle game. Type a line, a dialogue or a story, then answer a question about it, or switch to longer fun passages with no questions.
</p>
 
<p align="center">
  React 18 · Vite · 100% static · No backend, no accounts, no keys
</p>

<p align="center">
  <strong><a href="https://muhit-1.github.io/KeyQuest">▶ Play it</a></strong>
</p>

---

## Contents

- [What it is](#what-it-is)
- [Screenshots](#screenshots)
- [Features](#features)
- [How to play](#how-to-play)
- [Game rules](#game-rules)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Design system](#design-system)
- [Configuration](#configuration)
- [Adding passages](#adding-passages)
- [Data and storage](#data-and-storage)
- [Deployment](#deployment)
- [Security](#security)
- [Scripts](#scripts)
- [Accessibility](#accessibility)
- [Roadmap](#roadmap)
- [License](#license)

---

## What it is

KeyQuest is a browser typing game with a twist: every round is a passage (a line, a dialogue, a fact or a short story) that you type word for word. In **Quest**, finishing it opens a riddle: a question about what you just read. A right answer earns points, a wrong one costs a life. In **Flow** there are no riddles: the passages are longer and just for fun, and after each one a short report lets you repeat it or take a new one. In both, flawless words build a combo multiplier.

**It is a static site by design.** It is built to live on GitHub Pages: no server, no database, no environment variables. Scores, records and the daily streak live in your browser's `localStorage`, and an export/import button moves them between devices. A shared online leaderboard would need a backend, so it is deliberately not part of this project.

---

## Screenshots

| Start | Typing |
|---|---|
| <img src="docs/screenshots/01-start.jpg" alt="Start screen" width="420" /> | <img src="docs/screenshots/02-typing.jpg" alt="Typing" width="420" /> |

| Riddle | Run complete |
|---|---|
| <img src="docs/screenshots/03-riddle.jpg" alt="Riddle result" width="420" /> | <img src="docs/screenshots/04-over.jpg" alt="End screen" width="420" /> |

| Flow, in the dark theme |
|---|
| <img src="docs/screenshots/05-flow-dark.jpg" alt="Flow mode in the dark theme" width="420" /> |

On phones the board still fits at 375px, and dialogs become bottom sheets.

---

## Features

| | |
|---|---|
| **Quest, Flow and Daily** | Quest: facts, stories, book and film lines and puzzles, each with a riddle. Flow: sitcom and cartoon scenes, rap, songs and drama, all written for the game, with no riddles. Both come in 1, 2 or 5 minutes, and every mode and length has its own best score and scoreboard. Daily: one shared Quest challenge a day (same passages for everyone, UTC), one scored try, with a streak counter. |
| **Flow report** | Speed, accuracy, the keys you slipped on and how you compare with your usual speed, then **Repeat passage** (`R`) or **New passage** (`Enter`). The end screen offers the same choice. |
| **Light and dark** | Follows your device, with a sun/moon button in the top bar that remembers your choice. The dark theme is a deep teal-blue with the same fonts and keycaps. |
| **Caps Lock** | A warning when your Caps Lock is on, and a **caps** key on the on-screen keyboard. |
| **Passages, not words** | 50 original passages in five kinds: dialogues, facts, puzzles, stories and quotes. Type them exactly, spaces and punctuation included. |
| **A question about what you read** | The passage is hidden when the riddle opens. You can peek, but it is worth half and skips the speed bonus. |
| **Answers are shuffled** | Options are shuffled every time, so there is no "always pick 1". |
| **Combo multiplier** | Flawless words in a row raise your multiplier up to ×4. A wrong key resets it. A passage with no wrong key earns a perfect bonus. |
| **Lives** | Two lives: a wrong riddle answer costs one instead of ending the run. |
| **Rising difficulty** | A run opens with short passages (under 140 characters) and moves to longer ones. A 1 minute run stays on short ones. |
| **Live speed and accuracy** | WPM and accuracy sit under the passage while you type, and are the big numbers on the end screen. |
| **Real stats** | WPM, accuracy, best combo, riddles solved, perfect passages. Bests are tracked per run length and celebrated. |
| **Physical + on-screen input** | Type on your keyboard or tap the keycap deck (letters, space and punctuation); the next key glows. |
| **Synthesised sound** | A soft mechanical-keyboard click, a pentatonic note that climbs with your combo, chimes for wins, a low thud for misses. One shared audio engine, mute toggle remembered. |
| **Compact top bar** | Time, lives and score on the left; sound, pause, restart and quit as icon-only buttons on the right. |
| **Pause** | `Esc` or the Pause button. The run also pauses itself when you leave the tab. |
| **Share** | Share text (native share sheet or clipboard) and a downloadable 1200×630 result card. |
| **Export / import** | Move your scoreboard and records between devices as a JSON file. |
| **Polish** | Score pop-ups, combo callouts, round banners, confetti on wins, animated score count-up. All skipped under reduced motion. |

---

## How to play

1. **Pick a mode.** Quest or Flow (choose a length), or the Daily challenge.
2. **Type the passage.** Use your keyboard or tap the keys. Capital and small letters are different keys: hold Shift, or tap the on-screen **shift** key once for a capital. Spaces and punctuation count too. The clock starts with your first key.
3. **Quest and Daily: answer the riddle**, a question about the passage, with a click or the `1`–`4` keys. The clock stops while you think. **Flow:** read the report, then repeat the passage or take a new one.
4. **Keep going** until time or lives run out, then share or save your score.

### Controls

| Input | Action |
|---|---|
| `A`–`Z`, `Space`, `. , ' ? ! : -` | Type the passage (case matters) |
| `Shift` | Capital letters (hold it, or tap the on-screen key once) |
| `Caps Lock` | Works as usual; the game warns you when it is on |
| `1`–`4` | Answer a riddle |
| `R` | Flow: repeat the passage |
| `Esc` | Pause or resume a run; close a dialog |
| `Enter` | Start / play again; continue after a riddle; new passage in Flow |
| `M` | Mute (menus and end screen) |

---

## Game rules

### Scoring

| Event | Points |
|---|---|
| Word completed | **+2 × combo** (×1 to ×4) |
| Passage with no wrong key | **+15** bonus |
| Riddle answered correctly | **+30** |
| Riddle answered within 8 seconds | **+10** bonus |
| Riddle answered after peeking | **+15**, no speed bonus |
| Wrong key | **−2** (score never drops below 0) and the combo resets |
| Wrong riddle answer | −1 life and the combo resets |

### Combo

Every 5 flawless words in a row raise the multiplier by one, up to ×4. Riddles keep the combo alive; any wrong key or wrong answer resets it.

### The clock and lives

- Runs are 1, 2 or 5 minutes. Nothing adds time, so scores of the same length are comparable.
- On every passage the clock starts with your first key, so you can read before you type. It is stopped during riddles and when the game is paused, and it counts real elapsed time, so pausing cannot stretch it.
- In Quest you start with **2 lives**. A wrong riddle answer costs one. Flow has no lives. The run ends when time or lives run out, or when every passage has been used.
- The clock turns red and ticks in the last 10 seconds.

### Rounds

- One passage per round, then one question about it. Each passage is used at most once per run.
- Rounds 1–2 use passages up to 140 characters, rounds 3–4 up to 230, and from round 5 anything goes. A 1 minute run uses only passages up to 140.
- A character only counts when it matches exactly (`a` and `A` are different keys). A wrong key never advances you and never changes the text on screen.

### Daily challenge

The Daily follows Quest rules. The seed is the UTC date, so everyone gets the same passages and answer order for 120 seconds. Playing on consecutive days builds a streak; missing a day resets it.

You get **one scored try** a day, spent by your first key. That run cannot be restarted; quitting it, or closing the tab, records the score you had. Later replays are practice: nothing is saved. (This is a static site, so the limit lives in your browser and is not tamper-proof.)

---

## Getting started

### Prerequisites

- Node.js 22.12 or newer (24 recommended)
- npm

### Install and run

```bash
npm install
npm start
```

The game opens at `http://localhost:3000`.

### Build

```bash
npm run build
```

The `build/` folder is the whole site: about **77 kB gzipped** of JavaScript and 7 kB of CSS.

---

## Project structure

```
KeyQuest/
├── index.html                 Vite entry, meta tags, fonts
├── vite.config.js             Vite + Vitest config, build-time CSP meta tag
├── eslint.config.js           ESLint flat config
├── public/                    logo, manifest, _headers, theme.js (picks the theme before first paint)
├── docs/screenshots/          README images
└── src/
    ├── main.jsx               Entry
    ├── App.jsx                Wires store, screens and dialogs together
    ├── index.css              The entire design system
    ├── constants/texts.js     All copy, GAME_CONFIG and links
    ├── data/passages.json     Quest and Daily passages and their questions
    ├── data/flow.json         Flow passages (typing only)
    ├── game/                  Pure game logic (no React, no DOM)
    │   ├── reducer.js           State machine: keys, ticks, riddles, lives, results
    │   ├── categories.js        Mode + run length: what keeps its own best and board
    │   ├── charset.js           Which characters are typeable, key ids, word splitting
    │   ├── store.js             Reducer + timers + storage, synchronous event stream
    │   ├── rounds.js            Passage preparation, length bands, shuffling, sessions
    │   ├── scoring.js           Combo multiplier, WPM, accuracy
    │   └── rng.js               Seeded random (daily challenge), UTC day helpers
    ├── hooks/                 Context, sound/timer/shortcut effects, theme, Caps Lock, count-up
    ├── components/            Screens, dialogs, Button, Modal, Keyboard, FxLayer ...
    ├── utils/
    │   ├── audio.js             Web Audio synth engine
    │   ├── leaderboard.js       Local scoreboard + export / import
    │   ├── profile.js           Lifetime records + daily streak
    │   ├── share.js             Share text and result card
    │   ├── security.js          Input validation
    │   └── storage.js           Safe localStorage helpers
    └── test/                  Vitest setup and helpers (specs sit next to the code)
```

---

## How it works

Game logic is a **pure reducer** (`game/reducer.js`): `reduce(state, action)` touches no DOM, timers, storage or randomness. The **store** (`game/store.js`) feeds it the impure inputs (seeded random rounds, the clock, `localStorage`) and exposes two things:

- state, read by React with `useSyncExternalStore`
- a **synchronous event stream** (`hit`, `miss`, `word`, `riddle_result`, `over` ...) that drives sound, key-flash visuals and particles

Because events are synchronous, fast typing can never drop a sound or a flash the way batched React state could. It also makes the whole game unit-testable without rendering anything.

The keyboard listener is bound once and reads fresh values through refs, and the audio engine builds one `AudioContext` for the whole session.

---

## Design system

Plain CSS custom properties, no UI library. One radius scale, one control-height scale and a single `Button`/`Modal` component keep every control consistent.

| Token | Value | Used for |
|---|---|---|
| `--ink` | `#0a2a36` | Primary text |
| `--deep` | `#0e5f7d` | Primary teal, headings, active states |
| `--teal` / `--cyan` | `#1789ab` / `#2bb3d1` | Keycaps, accents, focus ring |
| `--paper` | `#eaf0f3` | Page base |
| `--alert` / `--good` / `--hot` | `#d93a2f` / `#12855f` / `#e07a1f` | Errors, correct, combo |
| `--r-sm … --r-xl` | 10 / 14 / 20 / 26 px | Corner radii |
| `--h-sm / --h-md / --h-lg` | 36 / 44 / 60 px | Control heights |

Fonts: **Archivo** (display), **DM Sans** (body), **Martian Mono** (numbers, keys, labels). The deck's key size is `clamp()`-based, so ten keys always fit from 320px up to large desktops, and the keys are shorter on desktop so the whole board fits one screen.

---

## Configuration

Tunables live in `GAME_CONFIG` in [`src/constants/texts.js`](src/constants/texts.js):

| Key | Default | Meaning |
|---|---|---|
| `INITIAL_TIME` | `60` | Default run length (seconds) |
| `TIME_PRESETS` | `[60, 120, 300]` | Run lengths (seconds); each has its own best and board |
| `DAILY_DURATION` | `120` | Daily challenge length |
| `POINTS_PER_WORD` / `POINTS_PERFECT_PASSAGE` | `2` / `15` | Per word, and the no-mistake bonus |
| `POINTS_PER_RIDDLE` / `POINTS_PEEKED_RIDDLE` | `30` / `15` | Riddle points, with and without peeking |
| `POINTS_QUICK_RIDDLE` / `QUICK_RIDDLE_MS` | `10` / `8000` | Speed bonus |
| `POINTS_PENALTY_WRONG_KEY` | `2` | Penalty per wrong key |
| `STARTING_LIVES` | `2` | Lives per run |
| `COMBO_STEP` / `COMBO_MAX_BONUS` | `5` / `3` | Flawless words per level; max bonus (so ×4) |

---

## Adding passages

Append to `src/data/passages.json`:

```json
{
  "id": 51,
  "category": "Dialogue",
  "passage": "Ana: Is the library open today? Ben: Only until noon. Ana: Then I will run.",
  "question": "Until when is the library open?",
  "options": ["Noon", "Midnight", "Dinner time", "Sunrise"],
  "correctAnswer": 0,
  "why": "Optional one-line explanation shown after answering."
}
```

- `passage` may contain only **letters, spaces and `. , ' ? ! : -`**, because those are the keys on the on-screen keyboard. No digits, quotes, dashes or accents. Use single spaces.
- Keep a few passages under 140 characters: the first rounds of every run draw from them.
- The question must be answerable from the passage alone. `correctAnswer` is a zero-based index, and options are shuffled at play time.
- `category` is one of Dialogue, Fact, Puzzle, Story, Quote or Movie. It is for editors only: players never see it. `id` must be unique.
- Flow passages go in `src/data/flow.json` with just `id`, `category` and `passage`, at least 250 characters long. Do not paste song lyrics or show scripts: those are copyrighted.

`npm test` validates every passage: typeable characters, spacing, length, four distinct options and a valid answer.

---

## Data and storage

All keys are written to `localStorage`; nothing leaves your device.

| Key | Contents |
|---|---|
| `keyquest_leaderboard` | `{ id, name, score, time, wpm, accuracy, category, mode }` entries, up to 50 per category (`60`, `120`, `300` for Quest, `flow-60`, `flow-120`, `flow-300`, `daily`) |
| `keyquest_profile` | Lifetime runs, best WPM, best combo, words typed, best score per category, characters and time typed (for "vs usual") |
| `keyquest_daily` | Last daily date, streak, recent daily results and the day whose try was used |
| `keyquest_player_name` | Name pre-filled when saving |
| `keyquest_muted` | Sound on/off |
| `keyquest_theme` | `light` or `dark`, once you have chosen |

Reads are validated and every call degrades gracefully if storage is unavailable. **Export** (in the Scores dialog) writes everything to `keyquest-scores.json`; **Import** merges a file into this browser without overwriting anything, and rejects anything that is not a KeyQuest export. Scores saved before run lengths had separate boards stay under an **Older** tab.

The scoreboard is deliberately **not authoritative**. It is a personal record, not a competitive ranking.

---

## Deployment

The output of `npm run build` is a static site that uses relative URLs, so it works from `https://user.github.io/KeyQuest/` or any other path.

**GitHub Pages (automatic):** every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `build/`. One-time setup: repository **Settings → Pages → Source → GitHub Actions**. You can also re-run it from the Actions tab (**Run workflow**).

**Netlify / Cloudflare Pages:** build command `npm run build`, publish directory `build`. `public/_headers` is picked up automatically.

GitHub Pages cannot set response headers, so the production build injects a Content-Security-Policy `<meta>` tag instead (see `vite.config.js`).

---

## Security

KeyQuest sends nothing anywhere and stores nothing off-device. What remains:

- **Input validation.** Player names are checked against an allow-list pattern with a length cap.
- **Import hardening.** Imported files are size-limited, shape-checked, and every entry is re-validated; invalid entries are dropped.
- **CSP.** A `<meta>` CSP in production builds (`default-src 'self'`, scripts from self only, no inline script) and a matching `public/_headers` for hosts that support it.
- **Dependencies.** `npm audit` is clean and runs as a hard gate in CI.

See [SECURITY.md](./SECURITY.md) and [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md).

---

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Dev server at `localhost:3000` |
| `npm run build` | Production build into `build/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run lint` | ESLint over `src/` |
| `npm run security:check` | Lint + audit |

CI (`.github/workflows/ci.yml`) runs lint, tests and a build on every push and pull request. Deploys happen in `deploy.yml`.

---

## Accessibility

- Every dialog traps focus, closes with `Esc` (except the riddle, which must be answered), makes the page behind it inert and returns focus when closed.
- A live region announces the passage at the start of each round, time warnings and riddle results.
- Controls are real buttons with names; icon-only buttons carry labels. The on-screen keys are a visual aid for touch and mouse, while screen-reader and keyboard users type directly.
- Visible focus rings, `prefers-reduced-motion` support, and no information carried by colour alone.

---

## Roadmap

Ideas that fit a static site:

- Offline play via a service worker (installable PWA)
- More passages and a language pack
- Practice mode for a single category
- Retype your slips for bonus points
- Story chapters: each passage unlocks the next part of a story

---

## License

MIT. See [LICENSE](LICENSE) if present, otherwise treat as MIT.

---

<p align="center">
  <sub>KeyQuest, built by <a href="https://github.com/muhit-1"><strong>Muhit</strong></a></sub>
</p>
