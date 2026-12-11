import React from 'react';
import Button from './Button';
import Icon from './Icon';
import logo from '../assets/keyquest-logo.png';
import { TEXTS, GAME_CONFIG } from '../constants/texts';
import { PHASE } from '../game/reducer';

export const formatClock = (seconds) => {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const Hearts = ({ lives }) => (
  <span className="hearts" role="img" aria-label={`${Math.max(lives, 0)} of ${GAME_CONFIG.STARTING_LIVES} lives left`}>
    {Array.from({ length: GAME_CONFIG.STARTING_LIVES }, (_, i) => (
      <Icon key={i} name="heart" size={18} className={i < lives ? 'heart heart--on' : 'heart'} />
    ))}
  </span>
);

/**
 * Top bar. Left: the numbers that matter (time, lives, score). Middle: the
 * logo. Right: icon-only controls.
 */
const Rail = ({
  state, best, scoredDaily = false, muted, onToggleMute, theme, onToggleTheme, onScores, onHowTo, onPause, onRestart, onQuit
}) => {
  const inRun = state.phase !== PHASE.MENU && state.phase !== PHASE.OVER;
  const clockLow = state.phase === PHASE.PLAYING && state.timeLeft <= 10;

  return (
    <header className="rail">
      <div className="stats">
        {inRun ? (
          <>
            <div className={`stat clock${clockLow ? ' clock--low' : ''}`}>
              <span className="stat__k">{TEXTS.TIME_LABEL}</span>
              <span className="stat__v clock__v" aria-label={`${state.timeLeft} seconds left`}>{formatClock(state.timeLeft)}</span>
            </div>
            <div className="stat__div" />
            {/* Flow has no riddles, so nothing can cost a life */}
            {state.mode !== 'flow' && (
              <>
                <div className="stat">
                  <span className="stat__k">{TEXTS.LIVES_LABEL}</span>
                  <Hearts lives={state.lives} />
                </div>
                <div className="stat__div" />
              </>
            )}
            <div className="stat">
              <span className="stat__k">{TEXTS.SCORE_LABEL}</span>
              <span className="stat__v">{state.score.toLocaleString()}</span>
            </div>
          </>
        ) : (
          <>
            <div className="stat">
              <span className="stat__k">{TEXTS.SCORE_LABEL}</span>
              <span className="stat__v">{state.score.toLocaleString()}</span>
            </div>
            <div className="stat__div" />
            <div className="stat stat--muted">
              <span className="stat__k">{TEXTS.BEST_LABEL}</span>
              <span className="stat__v">{best.toLocaleString()}</span>
            </div>
          </>
        )}
      </div>

      <div className="mark">
        <img className="mark__logo" src={logo} alt="" />
        <span className="mark__text">{TEXTS.MARK_A}<em>{TEXTS.MARK_B}</em></span>
      </div>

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
            <Button
              variant="quiet"
              size="sm"
              iconOnly
              icon={theme === 'dark' ? 'sun' : 'moon'}
              label={theme === 'dark' ? TEXTS.LIGHT_BUTTON : TEXTS.DARK_BUTTON}
              onClick={onToggleTheme}
            />
            <Button variant="quiet" size="sm" iconOnly icon="help" label={TEXTS.HOW_TO_BUTTON} onClick={onHowTo} />
            <Button variant="ghost" size="sm" icon="trophy" onClick={onScores}>{TEXTS.SCORES_BUTTON}</Button>
          </>
        )}
        {inRun && (
          <>
            {state.phase === PHASE.PLAYING && (
              <Button variant="secondary" size="sm" iconOnly icon="pause" label={TEXTS.PAUSE_BUTTON} onClick={onPause} />
            )}
            {/* The scored daily try cannot be restarted, and ending it is confirmed in the pause dialog */}
            {!scoredDaily && (
              <Button variant="secondary" size="sm" iconOnly icon="restart" label={TEXTS.RESTART_BUTTON} className="rail-extra" onClick={onRestart} />
            )}
            <Button variant="secondary" size="sm" iconOnly icon="exit" label={TEXTS.QUIT_BUTTON} className="rail-extra" onClick={scoredDaily ? onPause : onQuit} />
          </>
        )}
      </div>
    </header>
  );
};

export default Rail;
