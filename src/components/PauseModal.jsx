import React from 'react';
import Modal from './Modal';
import Button from './Button';
import { TEXTS } from '../constants/texts';

const PauseModal = ({ open, onResume, onRestart, onQuit }) => (
  <Modal
    open={open}
    onClose={onResume}
    eyebrow={TEXTS.PAUSED_EYEBROW}
    title={TEXTS.PAUSED_TITLE}
    footer={(
      <>
        <Button variant="quiet" icon="exit" onClick={onQuit}>{TEXTS.QUIT_BUTTON}</Button>
        <Button variant="secondary" icon="restart" onClick={onRestart}>{TEXTS.RESTART_BUTTON}</Button>
        <Button variant="primary" icon="play" onClick={onResume} data-autofocus>{TEXTS.RESUME_BUTTON}</Button>
      </>
    )}
  >
    <p className="sub">{TEXTS.PAUSED_BODY}</p>
  </Modal>
);

export default PauseModal;
