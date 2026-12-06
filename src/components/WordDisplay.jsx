import React from 'react';
import Icon from './Icon';
import { TEXTS, GAME_CONFIG } from '../constants/texts';
import { MAX_MULTIPLIER } from '../game/scoring';

/**
 * The word to type, as underlined slots. It is ALWAYS shown spelled correctly:
 * a wrong key never replaces a letter, it only turns the current slot red.
 */
const WordDisplay = ({
  currentWord = '', typedText = '', hasError = false, nextWord = '',
  streak = 0, multiplier = 1, showClueHint = false
}) => {
  const slotClass = (index) => {
    const classes = ['slot'];
    if (index < typedText.length) classes.push('done');
    if (index === typedText.length) {
      classes.push('now');
      if (hasError) classes.push('bad');
    }
    return classes.join(' ');
  };

  const intoLevel = multiplier >= MAX_MULTIPLIER ? GAME_CONFIG.COMBO_STEP : streak % GAME_CONFIG.COMBO_STEP;

  return (
    <>
      <div
        className={`target${hasError ? ' target--hurt' : ''}`}
        role="group"
        aria-label={`Type the word ${currentWord}. ${typedText.length} of ${currentWord.length} letters typed.`}
      >
        {[...currentWord].map((char, index) => (
          <span className={slotClass(index)} key={`${currentWord}-${index}`} aria-hidden="true">
            {char}
          </span>
        ))}
      </div>

      <div className="meta-row">
        <span className="count">
          <b>{typedText.length}</b> / {currentWord.length} {TEXTS.CHARACTERS_LABEL}
        </span>
        <span className={`combo combo--x${multiplier}`} title="Flawless words in a row raise your multiplier">
          <Icon name="flame" size={14} />
          <span>{TEXTS.COMBO_LABEL} ×{multiplier}</span>
          <span className="combo__pips" aria-hidden="true">
            {Array.from({ length: GAME_CONFIG.COMBO_STEP }, (_, i) => (
              <i key={i} className={i < intoLevel ? 'on' : ''} />
            ))}
          </span>
        </span>
      </div>

      {nextWord && (
        <div className="queue">
          <span className="queue__k">{TEXTS.UP_NEXT_LABEL}</span>
          <span className="queue__v">{nextWord}</span>
        </div>
      )}
      {showClueHint && <p className="clue-hint">{TEXTS.CLUE_HINT}</p>}
    </>
  );
};

export default WordDisplay;
