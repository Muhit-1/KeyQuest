import React from 'react';
import Modal from './Modal';
import Button from './Button';
import { GAME_CONFIG } from '../constants/texts';

const KEYS = [
  ['A – Z · Space', 'Type the passage, punctuation included'],
  ['Shift', 'Capital letters: hold it, or tap it once on screen'],
  ['Caps Lock', 'Works as usual; the game warns you when it is on'],
  ['1 – 4', 'Answer the riddle'],
  ['Esc', 'Pause or resume'],
  ['Enter', 'Start, continue after a riddle, or new Flow passage'],
  ['R', 'Repeat the passage (Flow)'],
  ['M', 'Mute (menus and end screen)'],
  ['Sun / moon', 'Light or dark theme']
];

const HowToModal = ({ open, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    eyebrow="Guide"
    title="How to play"
    wide
    footer={<Button variant="primary" onClick={onClose} data-autofocus>Got it</Button>}
  >
    <section className="guide">
      <h3>The loop</h3>
      <ol className="guide__list">
        <li><b>Type the passage.</b> It can be a line, a dialogue or a short story. Use your keyboard or tap the keys on screen. Capital and small letters are different keys: tap <b>shift</b> on screen (or hold Shift) for a capital.</li>
        <li><b>Pick your style.</b> In <b>Quest</b> a question about what you just read follows each passage: answer with a click or the 1–4 keys. In <b>Flow</b> the passages are longer, and each one ends with a short report: repeat it (R) or take a new one (Enter).</li>
        <li><b>Beat the clock.</b> Pick 1, 2 or 5 minutes. The clock starts with your first key on each passage and is stopped during riddles.</li>
      </ol>

      <h3>Scoring</h3>
      <table className="guide__table">
        <tbody>
          <tr><th>Word typed</th><td>+{GAME_CONFIG.POINTS_PER_WORD} × combo</td></tr>
          <tr><th>Passage with no wrong key</th><td>+{GAME_CONFIG.POINTS_PERFECT_PASSAGE} bonus</td></tr>
          <tr><th>Riddle solved</th><td>+{GAME_CONFIG.POINTS_PER_RIDDLE}</td></tr>
          <tr><th>Riddle solved in {GAME_CONFIG.QUICK_RIDDLE_MS / 1000}s</th><td>+{GAME_CONFIG.POINTS_QUICK_RIDDLE} bonus</td></tr>
          <tr><th>Riddle solved after peeking</th><td>+{GAME_CONFIG.POINTS_PEEKED_RIDDLE}, no bonus</td></tr>
          <tr><th>Wrong key</th><td>−{GAME_CONFIG.POINTS_PENALTY_WRONG_KEY} and combo resets</td></tr>
        </tbody>
      </table>

      <h3>Combo and lives</h3>
      <p>
        Every {GAME_CONFIG.COMBO_STEP} flawless words in a row raise your multiplier, up to ×{1 + GAME_CONFIG.COMBO_MAX_BONUS}.
        A wrong key resets it, and it will not move on until you type the right one. You start with{' '}
        {GAME_CONFIG.STARTING_LIVES} lives in Quest: a wrong riddle answer costs one and the run ends when they are gone.
        Passages get longer as rounds go by. Quest, Flow and each run length keep their own best scores.
      </p>

      <h3>Daily challenge</h3>
      <p>
        Once a day (UTC) everyone gets the same passages. You have one scored try; later replays are practice.
        Play daily to build a streak and share your result.
      </p>

      <h3>Controls</h3>
      <dl className="guide__keys">
        {KEYS.map(([key, what]) => (
          <div key={key}><dt><kbd>{key}</kbd></dt><dd>{what}</dd></div>
        ))}
      </dl>
    </section>
  </Modal>
);

export default HowToModal;
