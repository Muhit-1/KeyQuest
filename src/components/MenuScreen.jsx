import React from 'react';
import Hero from './Hero';
import Button from './Button';
import Icon from './Icon';
import { TEXTS, GAME_CONFIG } from '../constants/texts';

const STEPS = [
  [TEXTS.STEP_1_TITLE, TEXTS.STEP_1_BODY],
  [TEXTS.STEP_2_TITLE, TEXTS.STEP_2_BODY],
  [TEXTS.STEP_3_TITLE, TEXTS.STEP_3_BODY],
  [TEXTS.STEP_4_TITLE, TEXTS.STEP_4_BODY]
];

const MenuScreen = ({
  mode, onMode, selectedTime, customTime, customInvalid,
  onPreset, onCustom, onStart, onHowTo, daily, profile
}) => {
  const isDaily = mode === 'daily';

  return (
    <main className="stage">
      <div className="rise menu">
        <p className="eyebrow">{TEXTS.EYEBROW}</p>
        <Hero />
        <p className="lede">{TEXTS.LEDE}</p>

        <ol className="steps">
          {STEPS.map(([title, body], index) => (
            <li className="step" key={title}>
              <span className="step__n">{index + 1}</span>
              <span>
                <b>{title}</b>
                <small>{body}</small>
              </span>
            </li>
          ))}
        </ol>

        <div className="controls">
          <div className="controls__group">
            <span className="setup__k">{TEXTS.MODE_LABEL}</span>
            <div className="segs" role="group" aria-label={TEXTS.MODE_LABEL}>
              <button type="button" className="seg" aria-pressed={!isDaily} onClick={() => onMode('classic')}>
                {TEXTS.MODE_CLASSIC}
              </button>
              <button type="button" className="seg" aria-pressed={isDaily} onClick={() => onMode('daily')}>
                <Icon name="calendar" size={15} /> {TEXTS.MODE_DAILY}
              </button>
            </div>
          </div>

          {!isDaily && (
            <div className="controls__group">
              <span className="setup__k">{TEXTS.RUN_LENGTH_LABEL}</span>
              <div className="controls__row">
                <div className="segs" role="group" aria-label={TEXTS.RUN_LENGTH_LABEL}>
                  {GAME_CONFIG.TIME_PRESETS.map((time) => (
                    <button
                      key={time}
                      type="button"
                      className="seg"
                      aria-pressed={selectedTime === time && !customTime}
                      onClick={() => onPreset(time)}
                    >
                      {time}s
                    </button>
                  ))}
                </div>
                <label className={`custom${customInvalid ? ' custom--bad' : ''}`} htmlFor="customSec">
                  <span className="sr-only">
                    {TEXTS.CUSTOM_TIME_LABEL} {TEXTS.RUN_LENGTH_LABEL}, {GAME_CONFIG.MIN_CUSTOM_TIME} to {GAME_CONFIG.MAX_CUSTOM_TIME} {TEXTS.SECONDS_LABEL}
                  </span>
                  <input
                    id="customSec"
                    type="number"
                    inputMode="numeric"
                    min={GAME_CONFIG.MIN_CUSTOM_TIME}
                    max={GAME_CONFIG.MAX_CUSTOM_TIME}
                    value={customTime}
                    onChange={onCustom}
                    placeholder={TEXTS.CUSTOM_TIME_LABEL}
                    title={`${GAME_CONFIG.MIN_CUSTOM_TIME}–${GAME_CONFIG.MAX_CUSTOM_TIME} ${TEXTS.SECONDS_LABEL}`}
                    aria-invalid={customInvalid}
                  />
                </label>
              </div>
            </div>
          )}

          {isDaily && (
            <div className="controls__group">
              <span className="setup__k">{TEXTS.DAILY_LABEL} · {daily.date} UTC</span>
              <div className="controls__row">
                <span className="chip chip--hot">
                  <Icon name="flame" size={14} /> {daily.streak} day streak
                </span>
                <span className="chip">
                  {daily.today ? `${TEXTS.DAILY_DONE}: ${daily.today.score.toLocaleString()} pts` : 'Not played yet'}
                </span>
                <span className="hint">{TEXTS.DAILY_BLURB}</span>
              </div>
            </div>
          )}

          <Button variant="primary" size="lg" onClick={onStart} data-autofocus>
            {isDaily ? TEXTS.START_DAILY_BUTTON : TEXTS.START_GAME_BUTTON}
          </Button>
        </div>

        <button type="button" className="link" onClick={onHowTo}>
          <Icon name="help" size={15} /> {TEXTS.HOW_TO_BUTTON}
        </button>

        {profile.runs > 0 && (
          <dl className="profile" aria-label="Your records">
            <div><dt>Best score</dt><dd>{profile.bestScore.toLocaleString()}</dd></div>
            <div><dt>Best WPM</dt><dd>{profile.bestWpm}</dd></div>
            <div><dt>Best combo</dt><dd>{profile.bestStreak}</dd></div>
            <div><dt>Runs</dt><dd>{profile.runs}</dd></div>
          </dl>
        )}
      </div>
    </main>
  );
};

export default MenuScreen;
