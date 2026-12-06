<p align="center">
  <img src="public/logo.png" alt="KeyQuest" width="120" />
</p>

<h1 align="center">KeyQuest</h1>

<p align="center">
  <strong>Type fast. Think faster.</strong><br />
  A typing and riddle game. The words you type are clues: clear four, crack the riddle, keep the clock alive.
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
- [Adding riddles](#adding-riddles)
- [Data and storage](#data-and-storage)
- [Deployment](#deployment)
- [Security](#security)
- [Scripts](#scripts)
- [Accessibility](#accessibility)
- [Roadmap](#roadmap)
- [License](#license)

---

## What it is

KeyQuest is a browser typing game with a twist: each round shows four words, and those words are hints toward one answer. Clear them, a riddle opens, and a right answer earns points and extra seconds. Flawless words build a combo multiplier; a wrong riddle costs a life.

**It is a static site by design.** It is built to live on GitHub Pages: no server, no database, no environment variables. Scores, records and the daily streak live in your browser's `localStorage`, and an export/import button moves them between devices. A shared online leaderboard would need a backend, so it is deliberately not part of this project.

---

## Screenshots

| Start | Typing |
|---|---|
| <img src="docs/screenshots/01-start.jpg" alt="Start screen" width="420" /> | <img src="docs/screenshots/02-typing.jpg" alt="Typing" width="420" /> |

| Riddle | Run complete |
|---|---|
| <img src="docs/screenshots/03-riddle.jpg" alt="Riddle result" width="420" /> | <img src="docs/screenshots/04-over.jpg" alt="End screen" width="420" /> |

On phones the board still fits at 375px and dialogs become bottom sheets.

---

## Features

| | |
|---|---|
| **Classic and Daily** | Classic: pick 30/45/60 seconds or any value from 10 to 600. Daily: one shared challenge a day (same riddles and words for everyone, UTC) with a streak counter. |
| **Words are clues** | Each riddle's words point to its answer, and the answer itself is never among them. 80 riddles across TV, anime, games, science, geography, sport, food, myth and more. |
| **Answers are shuffled** | Options are shuffled every time, so there is no "always pick 1". |
| **Combo multiplier** | Flawless words in a row raise your multiplier up to ×4. A wrong key resets it. |
| **Lives** | Two lives: a wrong riddle answer costs one instead of ending the run. |
| **Rising difficulty** | Words get longer as rounds go by, and each round warms up shortest-first. |
| **Real stats** | WPM, accuracy, best combo, riddles solved. Lifetime bests are tracked and celebrated. |
| **Physical + on-screen input** | Type on your keyboard or tap the large keycap deck; the next key glows. |
| **Synthesised sound** | A soft mechanical-keyboard click, a pentatonic note that climbs with your combo, chimes for wins, a low thud for misses. One shared audio engine, mute toggle remembered. |
| **Pause** | `Esc` or the Pause button. The run also pauses itself when you leave the tab. |
| **Share** | Share text (native share sheet or clipboard) and a downloadable 1200×630 result card. |
| **Export / import** | Move your scoreboard and records between devices as a JSON file. |
| **Polish** | Score pop-ups, combo callouts, round banners, confetti on wins, animated score count-up. All skipped under reduced motion. |

---

## How to play

1. **Pick a mode.** Classic (choose a length) or the Daily challenge.
2. **Type four words.** Use your keyboard or tap the keys. Capitalisation does not matter.
3. **Answer the riddle** with a click or the `1`–`4` keys. The clock stops while you think.
4. **Keep going** until time or lives run out, then share or save your score.

### Controls

| Input | Action |
|---|---|
| `A`–`Z` | Type a letter |
| `Backspace` | Delete the last letter |
| `1`–`4` | Answer a riddle |
| `Esc` | Pause or resume a run; close a dialog |
| `Enter` | Start / play again; continue after a riddle |
| `M` | Mute (menus and end screen) |

---

## Game rules

### Scoring

| Event | Points |
|---|---|
| Word completed | **+5 × combo** (×1 to ×4) |
| Riddle answered correctly | **+20** |
| Riddle answered within 6 seconds | **+10** bonus |
| Wrong key | **−3** (score never drops below 0) and the combo resets |
| Wrong riddle answer | −1 life and the combo resets |

### Combo

Every 2 flawless words in a row raise the multiplier by one, up to ×4. Riddles keep the combo alive; any wrong key or wrong answer resets it.

### The clock and lives

- The clock counts down only while you type. It is paused during riddles and when the game is paused.
- A correct riddle adds **+10 seconds**, capped at your run length or 60 seconds, whichever is larger.
- You start with **2 lives**. A wrong riddle answer costs one. The run ends when time or lives run out, or when every riddle has been used.
- The clock turns red and ticks in the last 10 seconds.

### Rounds

- Four words per round, drawn from the riddle's word pool.
- The shortest allowed word grows from 3 letters (rounds 1–2) to 6 (round 7 onward). Within a round the words are ordered short to long.
- A word only completes when every letter matches. A wrong key never advances you and never changes the word on screen.

### Daily challenge

The seed is the UTC date, so everyone gets the same riddles, words and answer order for 60 seconds. Playing on consecutive days builds a streak; missing a day resets it. Replays are allowed and your best score of the day is kept.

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
├── public/                    logo, manifest, _headers
├── docs/screenshots/          README images
└── src/
    ├── main.jsx               Entry
    ├── App.jsx                Wires store, screens and dialogs together
    ├── index.css              The entire design system
    ├── constants/texts.js     All copy, GAME_CONFIG and links
    ├── data/riddles.json      The riddles
    ├── game/                  Pure game logic (no React, no DOM)
    │   ├── reducer.js           State machine: keys, ticks, riddles, lives, results
    │   ├── store.js             Reducer + timers + storage, synchronous event stream
    │   ├── rounds.js            Riddle preparation, word picking, shuffling, sessions
    │   ├── scoring.js           Combo multiplier, WPM, accuracy
    │   └── rng.js               Seeded random (daily challenge), UTC day helpers
    ├── hooks/                 Context, sound/timer/shortcut effects, count-up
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

Fonts: **Archivo** (display), **DM Sans** (body), **Martian Mono** (numbers, keys, labels). The deck's key size is `clamp()`-based, so ten keys always fit from 320px up to large desktops.

---

## Configuration

Tunables live in `GAME_CONFIG` in [`src/constants/texts.js`](src/constants/texts.js):

| Key | Default | Meaning |
|---|---|---|
| `INITIAL_TIME` | `30` | Default run length (seconds) |
| `TIME_PRESETS` | `[30, 45, 60]` | Preset buttons |
| `MIN_CUSTOM_TIME` / `MAX_CUSTOM_TIME` | `10` / `600` | Custom length bounds |
| `DAILY_DURATION` | `60` | Daily challenge length |
| `BONUS_TIME` / `MAX_TIME` | `10` / `60` | Riddle time bonus and its cap floor |
| `WORDS_PER_ROUND` | `4` | Words before each riddle |
| `POINTS_PER_WORD` / `POINTS_PER_RIDDLE` | `5` / `20` | Base points |
| `POINTS_QUICK_RIDDLE` / `QUICK_RIDDLE_MS` | `10` / `6000` | Speed bonus |
| `POINTS_PENALTY_WRONG_KEY` | `3` | Penalty per wrong key |
| `STARTING_LIVES` | `2` | Lives per run |
| `COMBO_STEP` / `COMBO_MAX_BONUS` | `2` / `3` | Flawless words per level; max bonus (so ×4) |

---

## Adding riddles

Append to `src/data/riddles.json`:

```json
{
  "id": 81,
  "category": "Science",
  "theme": "The Moon",
  "words": ["Orbit", "Crater", "Lunar", "Apollo", "Tides", "Phases", "Eclipse", "Gravity"],
  "question": "Phases, tides and Apollo landings: which world?",
  "options": ["The Moon", "Mars", "Venus", "Europa"],
  "correctAnswer": 0,
  "why": "Optional one-line explanation shown after answering."
}
```

- `words` must be **letters only** (no spaces, digits or punctuation) and at least 8 are recommended so rounds vary.
- **Never put the answer, or a word from the answer, in `words`.** The game strips it at runtime and the test suite fails if it finds one.
- `correctAnswer` is a zero-based index. Options are shuffled at play time, so the position in the file does not matter.
- Write options as readable text (`"Breaking Bad"`, not `"BreakingBad"`).
- `id` must be unique. `category` and `theme` are metadata.

`npm test` validates every riddle.

---

## Data and storage

All keys are written to `localStorage`; nothing leaves your device.

| Key | Contents |
|---|---|
| `keyquest_leaderboard` | Up to 100 `{ id, name, score, time, wpm, accuracy, mode }` entries |
| `keyquest_best_score` | Personal best score |
| `keyquest_profile` | Lifetime runs, best WPM, best combo, words typed |
| `keyquest_daily` | Last daily date, streak and recent daily results |
| `keyquest_player_name` | Name pre-filled when saving |
| `keyquest_muted` | Sound on/off |

Reads are validated and every call degrades gracefully if storage is unavailable. **Export** (in the Scores dialog) writes everything to `keyquest-scores.json`; **Import** merges a file into this browser without overwriting anything, and rejects anything that is not a KeyQuest export.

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
- A live region announces the current word, score changes, time warnings and riddle results.
- Controls are real buttons with names; icon-only buttons carry labels. The on-screen keys are a visual aid for touch and mouse, while screen-reader and keyboard users type directly.
- Visible focus rings, `prefers-reduced-motion` support, and no information carried by colour alone.

---

## Roadmap

Ideas that fit a static site:

- Offline play via a service worker (installable PWA)
- More riddle categories and a language pack
- Optional dark theme
- Practice mode for a single category

---

## License

MIT. See [LICENSE](LICENSE) if present, otherwise treat as MIT.

---

<p align="center">
  <sub>KeyQuest, built by <a href="https://github.com/muhit-1"><strong>Muhit</strong></a></sub>
</p>
