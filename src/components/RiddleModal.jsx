import React, { useEffect, useRef, useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import Icon from './Icon';
import { TEXTS, GAME_CONFIG } from '../constants/texts';

export const RESULT_AUTO_MS = 4500;

/**
 * The riddle: a question about the passage that was just typed. The passage is
 * hidden; peeking is allowed but worth less. The store owns the result; this
 * component only shows it. After an answer the player can continue at once
 * (button / Enter), or the game moves on by itself after a few seconds.
 * Mount it with a new `key` each round so the peek state starts fresh.
 */
const RiddleModal = ({ open, round, result, lives, onAnswer, onContinue }) => {
  const continueRef = useRef(onContinue);
  continueRef.current = onContinue;
  const [peeked, setPeeked] = useState(false);
  const [showing, setShowing] = useState(false);
  const peekedRef = useRef(false);
  peekedRef.current = peeked;

  const answer = (index) => onAnswer(index, peekedRef.current);
  const answerRef = useRef(answer);
  answerRef.current = answer;
  const togglePeek = () => {
    setShowing((value) => !value);
    setPeeked(true);
  };

  // Number keys answer; Enter/Space are left to the focused Continue button
  useEffect(() => {
    if (!open || result || !round) return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const index = Number.parseInt(event.key, 10) - 1;
      if (Number.isInteger(index) && index >= 0 && index < round.options.length) {
        event.preventDefault();
        answerRef.current(index);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, result, round]);

  // Auto-continue, never left pending after the modal closes
  useEffect(() => {
    if (!open || !result) return undefined;
    const id = setTimeout(() => continueRef.current?.(), RESULT_AUTO_MS);
    return () => clearTimeout(id);
  }, [open, result]);

  if (!open || !round) return null;

  const optionClass = (index) => {
    const classes = ['opt'];
    if (!result) return classes.join(' ');
    if (index === result.correctIndex) classes.push('is-right');
    else if (index === result.index) classes.push('is-wrong');
    else classes.push('is-dim');
    return classes.join(' ');
  };

  const gameEnds = result && result.livesLeft <= 0;

  return (
    <Modal
      open
      closable={false}
      wide
      tone={result ? (result.correct ? 'good' : 'bad') : 'default'}
      eyebrow={`${TEXTS.RIDDLE_EYEBROW} · ${round.category}`}
      title={TEXTS.RIDDLE_TITLE}
      describedBy="riddleQuestion"
      headerExtra={(
        <div className="modal__chips">
          <span className="chip chip--glass"><Icon name="pause" size={13} /> {TEXTS.RIDDLE_PAUSED}</span>
          <span className="chip chip--glass" role="img" aria-label={`${lives} ${lives === 1 ? 'life' : 'lives'} left`}>
            {Array.from({ length: GAME_CONFIG.STARTING_LIVES }, (_, i) => (
              <Icon key={i} name="heart" size={13} className={i < lives ? 'heart heart--on' : 'heart'} />
            ))}
          </span>
        </div>
      )}
      footer={result && (
        <Button variant="primary" onClick={onContinue} data-autofocus>
          {gameEnds ? TEXTS.RIDDLE_RESULTS : TEXTS.RIDDLE_CONTINUE}
        </Button>
      )}
    >
      <h3 className="riddle__q" id="riddleQuestion">{round.question}</h3>

      {!result && (
        <div className="peek">
          <Button
            variant="ghost"
            size="sm"
            icon={showing ? 'eyeOff' : 'eye'}
            aria-expanded={showing}
            onClick={togglePeek}
          >
            {showing ? TEXTS.PEEK_HIDE_BUTTON : TEXTS.PEEK_BUTTON}
          </Button>
          {showing ? (
            <p className="peek__text">{round.passage}</p>
          ) : (
            <span className="peek__note">{TEXTS.PEEK_NOTE}</span>
          )}
        </div>
      )}

      <div className="opts" role="group" aria-label="Answers">
        {round.options.map((option, index) => (
          <button
            key={option.text}
            type="button"
            className={optionClass(index)}
            onClick={() => answer(index)}
            disabled={Boolean(result)}
            aria-label={`${index + 1}. ${option.text}${result && index === result.correctIndex ? ' (correct answer)' : ''}`}
          >
            <span className="opt__n">{index + 1}</span>
            <span className="opt__t">{option.text}</span>
            {result && index === result.correctIndex && <Icon name="check" size={18} className="opt__ico" />}
            {result && index === result.index && !result.correct && <Icon name="close" size={18} className="opt__ico" />}
          </button>
        ))}
      </div>

      {result && (
        <div className={`verdict ${result.correct ? 'verdict--ok' : 'verdict--no'}`} role="status">
          <div className="verdict__t">{result.correct ? TEXTS.RIDDLE_CORRECT : TEXTS.RIDDLE_WRONG}</div>
          <p>
            {result.correct
              ? `+${result.points} points${result.timeGained ? ` and +${result.timeGained} seconds` : ''}${result.peeked ? ' (you peeked)' : ''}.`
              : gameEnds
                ? 'That was your last life.'
                : `You lose a life. ${result.livesLeft} left.`}
            {result.quick && (
              <span className="chip chip--hot verdict__quick"><Icon name="bolt" size={12} /> Quick thinker</span>
            )}
          </p>
          {round.why && <p className="verdict__why">{round.why}</p>}
          <div className="verdict__bar" aria-hidden="true"><i style={{ animationDuration: `${RESULT_AUTO_MS}ms` }} /></div>
        </div>
      )}
    </Modal>
  );
};

export default RiddleModal;
