import React from 'react';
import Button from './Button';
import Icon from './Icon';
import logo from '../assets/keyquest-logo.png';
import { TEXTS, GAME_CONFIG } from '../constants/texts';
import { PHASE } from '../game/reducer';

const Hearts = ({ lives }) => (
  <span className="hearts" role="img" aria-label={`${Math.max(lives, 0)} of ${GAME_CONFIG.STARTING_LIVES} lives left`}>
    {Array.from({ length: GAME_CONFIG.STARTING_LIVES }, (_, i) => (
      <Icon key={i} name="heart" size={18} className={i < lives ? 'heart heart--on' : 'heart'} />
    ))}
  </span>
);

/** Top bar: score, lives, clock and the run controls. */
const Rail = ({
  state, best, displayedTime, muted,
  onToggleMute, onScores, onHowTo, onPause, onRestart, onQuit
}) => {
  const inRun = state.phase === PHASE.PLAYING || state.phase === PHASE.RIDDLE;
  const isOver = state.phase === PHASE.OVER;
  const clockLow = state.phase === PHASE.PLAYING && state.timeLeft <= 10;

  return (
    <header className="rail">
      <div className="stats">
        <div className="stat">
          <span className="stat__k">{TEXTS.SCORE_LABEL}</span>
          <span className="stat__v">{state.score.toLocaleString()}</span>
        </div>
        <div className={`stat__div${inRun ? ' stat--optional' : ''}`} />
        <div className={`stat stat--muted${inRun ? ' stat--optional' : ''}`}>
          <span className="stat__k">{TEXTS.BEST_LABEL}</span>
          <span className="stat__v">{best.toLocaleString()}</span>
        </div>
        {inRun && (
          <>
            <div className="stat__div" />
            <div className="stat">
              <span className="stat__k">{TEXTS.LIVES_LABEL}</span>
              <Hearts lives={state.lives} />
            </div>
          </>
        )}
      </div>

      <div className="mark">
        <img className="mark__logo" src={logo} alt="" />
        <span className="mark__text">{TEXTS.MARK_A}<em>{TEXTS.MARK_B}</em></span>
      </div>

      <div className="railR">
        <div className={`clock${clockLow ? ' clock--low' : ''}`}>
          <span className="clock__k">{TEXTS.TIME_LABEL}</span>
          <span className="clock__v">{isOver ? '–' : `${displayedTime}s`}</span>
        </div>
        <div className="stat__div" />
        <div className="acts">
          <Button
            variant="quiet"
            size="sm"
            iconOnly
            icon={muted ? 'volumeOff' : 'volume'}
            label={muted ? TEXTS.UNMUTE_BUTTON : TEXTS.MUTE_BUTTON}
            aria-pressed={muted}
            onClick={onToggleMute}
            silent
          />
          {!inRun && (
            <>
              <Button variant="quiet" size="sm" iconOnly icon="help" label={TEXTS.HOW_TO_BUTTON} onClick={onHowTo} />
              <Button variant="ghost" size="sm" icon="trophy" onClick={onScores}>{TEXTS.SCORES_BUTTON}</Button>
            </>
          )}
          {inRun && (
            <>
              {state.phase === PHASE.PLAYING && (
                <Button variant="secondary" size="sm" icon="pause" onClick={onPause}>{TEXTS.PAUSE_BUTTON}</Button>
              )}
              <Button variant="secondary" size="sm" icon="restart" className="rail-extra" onClick={onRestart}>{TEXTS.RESTART_BUTTON}</Button>
              <Button variant="secondary" size="sm" icon="exit" className="rail-extra" onClick={onQuit}>{TEXTS.QUIT_BUTTON}</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Rail;
