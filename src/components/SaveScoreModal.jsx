import React, { useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import { TEXTS, GAME_CONFIG } from '../constants/texts';

const SaveScoreModal = ({ open, score, defaultName = '', onSave, onSkip }) => {
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState(null);

  // Start each opening fresh (adjusting state during render, not in an effect)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(defaultName);
      setError(null);
    }
  }

  const submit = () => {
    const result = onSave(name);
    if (result && !result.success) setError(result.error);
  };

  return (
    <Modal
      open={open}
      onClose={onSkip}
      eyebrow={TEXTS.SAVE_EYEBROW}
      title={TEXTS.SAVE_SCORE_TITLE}
      footer={(
        <>
          <Button variant="quiet" onClick={onSkip}>{TEXTS.SKIP_BUTTON}</Button>
          <Button variant="primary" onClick={submit} disabled={!name.trim()}>{TEXTS.SAVE_BUTTON}</Button>
        </>
      )}
    >
      <div className="save">
        <div className="save__score">{score.toLocaleString()}</div>
        <p className="sub">{TEXTS.SAVE_SUB}</p>
        <label className="sr-only" htmlFor="playerName">Your name</label>
        <input
          id="playerName"
          className="field"
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(null); }}
          placeholder={TEXTS.ENTER_NAME_PLACEHOLDER}
          maxLength={GAME_CONFIG.MAX_PLAYER_NAME_LENGTH}
          autoComplete="nickname"
          data-autofocus
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'nameError' : undefined}
          onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) submit(); }}
        />
        {error && <p className="err" id="nameError" role="alert">{error}</p>}
        <p className="note">{TEXTS.BOARD_LOCAL_NOTE}</p>
      </div>
    </Modal>
  );
};

export default SaveScoreModal;
