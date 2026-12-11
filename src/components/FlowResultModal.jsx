import React, { useEffect, useRef } from 'react';
import Modal from './Modal';
import Button from './Button';
import { TEXTS } from '../constants/texts';

const NAMES = {
  ' ': 'space',
  '.': 'period',
  ',': 'comma',
  "'": 'apostrophe',
  '?': 'question mark',
  '!': 'exclamation mark',
  ':': 'colon',
  '-': 'hyphen'
};

const nameKey = (char) => NAMES[char] ?? (/^[A-Z]$/.test(char) ? `capital ${char}` : char);

export const describeSlips = (slips) =>
  slips.map(([char, count]) => `${nameKey(char)} ×${count}`).join(', ');

/**
 * Flow mode's answer to the riddle: how the passage just typed went, then the
 * choice to type it again or take a new one. R repeats, Enter moves on.
 */
const FlowResultModal = ({ open, report, onRepeat, onNext, onEnd }) => {
  const actions = useRef({});
  actions.current = { onRepeat, onNext };

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key?.toLowerCase() === 'r') {
        event.preventDefault();
        actions.current.onRepeat();
      } else if (event.key === 'Enter' && event.target?.tagName !== 'BUTTON') {
        // A focused button handles Enter by itself
        event.preventDefault();
        actions.current.onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open || !report) return null;
  const { wpm, accuracy, delta, slips, bonus } = report;

  // No button takes focus on opening, so a habitual space cannot press one
  return (
    <Modal
      open
      closable={false}
      wide
      tone="good"
      eyebrow={TEXTS.FLOW_EYEBROW}
      title={TEXTS.REPORT_TITLE}
      describedBy="reportNote"
      footer={(
        <>
          <Button variant="quiet" className="btn--start" onClick={onEnd}>{TEXTS.END_RUN_BUTTON}</Button>
          <Button variant="secondary" icon="restart" onClick={onRepeat}>
            {TEXTS.REPEAT_PASSAGE} <kbd>R</kbd>
          </Button>
          <Button variant="primary" onClick={onNext}>
            {TEXTS.NEW_PASSAGE} <kbd>Enter</kbd>
          </Button>
        </>
      )}
    >
      <dl className="report__stats">
        <div><dt>{TEXTS.WPM_LABEL}</dt><dd>{wpm || '–'}</dd></div>
        <div><dt>{TEXTS.ACCURACY_LABEL}</dt><dd>{accuracy}%</dd></div>
        {delta !== null && (
          <div className={delta >= 0 ? 'report__up' : 'report__down'}>
            <dt>{TEXTS.REPORT_VS}</dt>
            <dd>{delta > 0 ? `+${delta}` : delta}</dd>
          </div>
        )}
      </dl>
      <p className="report__note" id="reportNote">
        {slips.length ? `${TEXTS.REPORT_SLIPS}: ${describeSlips(slips)}` : `${TEXTS.REPORT_CLEAN} +${bonus}`}
      </p>
    </Modal>
  );
};

export default FlowResultModal;
