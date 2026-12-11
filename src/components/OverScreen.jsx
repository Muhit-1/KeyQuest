import React, { useEffect, useRef } from 'react';
import Button from './Button';
import Icon from './Icon';
import { isModalOpen } from './Modal';
import { TEXTS } from '../constants/texts';
import { END } from '../game/reducer';
import { useCountUp } from '../hooks/useCountUp';
import { dayKey } from '../game/rng';
import { categoryOf, categoryLabel } from '../game/categories';
import { buildShareText, renderShareCard, downloadBlob, shareResult } from '../utils/share';

const HEADLINES = {
  [END.TIME]: TEXTS.OVER_TIME_UP,
  [END.LIVES]: TEXTS.OVER_OUT_OF_LIVES,
  [END.CLEARED]: TEXTS.OVER_ALL_CLEAR,
  [END.LEFT]: TEXTS.OVER_LEFT
};

// Time can run out mid-word: ignore keys still in flight before R means "repeat"
export const REPEAT_ARM_MS = 800;

const OverScreen = ({ result, records, saved, onSave, onPlayAgain, onRepeat, onMenu, notify }) => {
  const shownScore = useCountUp(result.score, 900);
  const isDaily = result.mode === 'daily';
  const streak = records?.daily?.streak ?? 0;
  const today = result.day || dayKey();
  const riddlesTotal = result.riddlesSolved + result.riddlesMissed;
  const isFlow = result.mode === 'flow';
  const repeatRef = useRef(onRepeat);
  repeatRef.current = onRepeat;

  useEffect(() => {
    if (!isFlow) return undefined;
    const shownAt = Date.now();
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isModalOpen()) return;
      if (event.key?.toLowerCase() !== 'r' || Date.now() - shownAt < REPEAT_ARM_MS) return;
      event.preventDefault();
      repeatRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFlow]);

  const handleShare = async () => {
    const text = buildShareText(result, today, streak);
    const card = await renderShareCard(result, today, streak);
    const outcome = await shareResult(text, card);
    if (outcome === 'copied') notify('Result copied. Paste it anywhere.');
    else if (outcome === 'shared') notify('Shared.');
    else notify('Sharing is not available here.');
  };

  const handleCard = async () => {
    const blob = await renderShareCard(result, today, streak);
    if (!blob) {
      notify('Could not create the card in this browser.');
      return;
    }
    downloadBlob(blob, `keyquest-${today}.png`);
    notify('Result card downloaded.');
  };

  const stats = [
    ['Words', result.wordsCleared],
    ['Best combo', result.bestStreak],
    isFlow
      ? ['Passages', result.passagesCleared]
      : ['Riddles', `${result.riddlesSolved}/${riddlesTotal}`],
    ['Perfect', result.perfectPassages ?? 0]
  ];

  return (
    <main className="stage">
      <div className="over rise">
        <p className="eyebrow">{isDaily ? TEXTS.DAILY_COMPLETE : TEXTS.RUN_COMPLETE}</p>
        <h2>{HEADLINES[result.reason] || TEXTS.OVER_TIME_UP}</h2>
        <div className="big" aria-label={`${result.score} points`}>{shownScore.toLocaleString()}</div>
        <p className="over__sub">points</p>

        <dl className="speedrow">
          <div>
            <dd aria-label={`${result.wpm} words per minute`}>{result.wpm}</dd>
            <dt>Speed · WPM</dt>
          </div>
          <div>
            <dd aria-label={`${result.accuracy} percent accuracy`}>{result.accuracy}%</dd>
            <dt>Accuracy</dt>
          </div>
        </dl>

        <div className="badges">
          {records?.isNewBest && <span className="badge"><Icon name="star" size={13} /> {TEXTS.NEW_HIGH_SCORE} · {categoryLabel(categoryOf(result))}</span>}
          {records?.isNewBestWpm && <span className="badge"><Icon name="bolt" size={13} /> {TEXTS.NEW_BEST_WPM}</span>}
          {isDaily && streak > 0 && (
            <span className="badge badge--hot"><Icon name="flame" size={13} /> {streak} day streak</span>
          )}
        </div>

        <dl className="stats-grid">
          {stats.map(([name, value]) => (
            <div key={name}><dd>{value}</dd><dt>{name}</dt></div>
          ))}
        </dl>

        <div className={`over__acts${isFlow ? ' over__acts--pair' : ''}`}>
          {isFlow ? (
            <>
              <Button variant="secondary" size="lg" icon="restart" onClick={onRepeat}>
                {TEXTS.REPEAT_PASSAGE} <kbd>R</kbd>
              </Button>
              <Button variant="primary" size="lg" onClick={onPlayAgain} data-autofocus>
                {TEXTS.NEW_PASSAGE} <kbd>Enter</kbd>
              </Button>
            </>
          ) : (
            <Button variant="primary" size="lg" onClick={onPlayAgain} data-autofocus>{TEXTS.PLAY_AGAIN_BUTTON}</Button>
          )}
        </div>
        {result.practice && <p className="note">{TEXTS.PRACTICE_NOTE}</p>}
        <div className="over__acts over__acts--row">
          {!result.practice && (
            <>
              <Button variant="secondary" icon={saved ? 'check' : 'trophy'} onClick={onSave} disabled={saved}>
                {saved ? TEXTS.SAVED_BUTTON : TEXTS.SAVE_SCORE_BUTTON}
              </Button>
              <Button variant="secondary" icon="share" onClick={handleShare}>{TEXTS.SHARE_BUTTON}</Button>
              <Button variant="secondary" icon="download" onClick={handleCard}>{TEXTS.CARD_BUTTON}</Button>
            </>
          )}
          <Button variant="quiet" onClick={onMenu}>{TEXTS.BACK_TO_MENU_BUTTON}</Button>
        </div>
      </div>
    </main>
  );
};

export default OverScreen;
