import React, { memo, useEffect, useMemo, useRef } from 'react';
import Icon from './Icon';
import { TEXTS, GAME_CONFIG } from '../constants/texts';
import { MAX_MULTIPLIER } from '../game/scoring';
import { wordsOf } from '../game/charset';

/**
 * One word of the passage, plus the space after it. `typed` is how many of its
 * characters are done, so a word that is untouched or finished never re-renders
 * while you type somewhere else.
 */
const Word = memo(({ text, hasSpace, typed, active, hasError }) => {
  const chars = hasSpace ? `${text} ` : text;
  return (
    <span className="w">
      {[...chars].map((char, index) => {
        let cls = 'c';
        if (index < typed) cls += ' done';
        else if (active && index === typed) cls += hasError ? ' now bad' : ' now';
        return <span className={cls} key={index}>{char}</span>;
      })}
    </span>
  );
});
Word.displayName = 'Word';

/**
 * The passage to type. It is ALWAYS shown spelled correctly: a wrong key never
 * changes a character, it only turns the current one red.
 */
const PassageDisplay = ({
  round, pos = 0, hasError = false, streak = 0, multiplier = 1, wpm = 0, accuracy = 100, showHint = false
}) => {
  const bodyRef = useRef(null);
  const passage = round?.passage ?? '';
  const words = useMemo(() => wordsOf(passage), [passage]);

  // Keep the current line in view inside the card (never scrolls the page)
  useEffect(() => {
    const body = bodyRef.current;
    const el = body?.querySelector('.c.now');
    if (!body || !el) return;
    const top = el.offsetTop;
    if (top < body.scrollTop || top + el.offsetHeight > body.scrollTop + body.clientHeight) {
      body.scrollTop = Math.max(0, top - body.clientHeight / 3);
    }
  }, [pos, passage]);

  const intoLevel = multiplier >= MAX_MULTIPLIER ? GAME_CONFIG.COMBO_STEP : streak % GAME_CONFIG.COMBO_STEP;
  const percent = passage.length ? (pos / passage.length) * 100 : 0;

  return (
    <div className="passage-wrap">
      <div
        className={`passage${hasError ? ' passage--hurt' : ''}`}
        role="group"
        aria-label={`Type this passage: ${passage}. ${pos} of ${passage.length} characters typed.`}
      >
        <div className="passage__hd">
          <span className="chip">{round?.category}</span>
          {showHint && <span className="passage__hint">{TEXTS.PASSAGE_HINT}</span>}
        </div>
        <div className="passage__body" ref={bodyRef} aria-hidden="true">
          {words.map((word, index) => {
            const hasSpace = index < words.length - 1;
            const length = word.text.length + (hasSpace ? 1 : 0);
            const typed = Math.min(Math.max(pos - word.start, 0), length);
            const active = pos >= word.start && pos < word.start + length;
            return (
              <Word
                key={`${round?.passageId}-${index}`}
                text={word.text}
                hasSpace={hasSpace}
                typed={typed}
                active={active}
                hasError={active && hasError}
              />
            );
          })}
        </div>
        <div className="passage__bar" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
      </div>

      <div className="meta-row">
        <span className="live" aria-label={`Speed ${wpm || 0} words per minute`}>
          <Icon name="bolt" size={14} />
          <b>{wpm || '–'}</b> {TEXTS.WPM_LABEL}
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
        <span className={`live${accuracy < 90 ? ' live--low' : ''}`} aria-label={`Accuracy ${accuracy} percent`}>
          <Icon name="check" size={14} />
          <b>{accuracy}%</b> {TEXTS.ACCURACY_LABEL}
        </span>
      </div>
    </div>
  );
};

export default PassageDisplay;
