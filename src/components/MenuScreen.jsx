import React from 'react';
import Hero from './Hero';
import Button from './Button';
import Icon from './Icon';
import { TEXTS, GAME_CONFIG } from '../constants/texts';
import { lengthLabel, categoryLabel, categoryOf } from '../game/categories';

const STEPS = [
  [TEXTS.STEP_1_TITLE, TEXTS.STEP_1_BODY],
  [TEXTS.STEP_2_TITLE, TEXTS.STEP_2_BODY],
  [TEXTS.STEP_3_TITLE, TEXTS.STEP_3_BODY],
  [TEXTS.STEP_4_TITLE, TEXTS.STEP_4_BODY]
];

const MenuScreen = ({
  mode, onMode, selectedTime, onPreset, onStart, onHowTo, daily, profile
}) => {
  const isDaily = mode === 'daily';
  const category = categoryOf({ mode, duration: selectedTime });
  const note = { classic: TEXTS.NOTE_QUEST, flow: TEXTS.NOTE_FLOW, daily: TEXTS.NOTE_DAILY }[mode];
  const startLabel = !isDaily ? TEXTS.START_GAME_BUTTON : daily.used ? TEXTS.PRACTICE_BUTTON : TEXTS.START_DAILY_BUTTON;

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
              <button type="button" className="seg" aria-pressed={mode === 'classic'} onClick={() => onMode('classic')}>
                {TEXTS.MODE_QUEST}
              </button>
              <button type="button" className="seg" aria-pressed={mode === 'flow'} onClick={() => onMode('flow')}>
                {TEXTS.MODE_FLOW}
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
                      aria-pressed={selectedTime === time}
                      onClick={() => onPreset(time)}
                    >
                      {lengthLabel(time)}
                    </button>
                  ))}
                </div>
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
                  {daily.today ? `${TEXTS.DAILY_DONE}: ${daily.today.score.toLocaleString()} pts` : daily.used ? 'Try used' : 'Not played yet'}
                </span>
                <span className="hint">{daily.used ? TEXTS.DAILY_USED : TEXTS.DAILY_FRESH}</span>
              </div>
            </div>
          )}

          <Button variant="primary" size="lg" onClick={onStart} data-autofocus>
            {startLabel}
          </Button>
        </div>

        <p className="hint mode-note">{note}</p>

        <button type="button" className="link" onClick={onHowTo}>
          <Icon name="help" size={15} /> {TEXTS.HOW_TO_BUTTON}
        </button>

        {profile.runs > 0 && (
          <dl className="profile" aria-label="Your records">
            <div><dt>Best · {categoryLabel(category)}</dt><dd>{profile.bests[category].toLocaleString()}</dd></div>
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
