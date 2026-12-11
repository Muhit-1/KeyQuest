import { useEffect } from 'react';
import { sounds, unlockAudio } from '../utils/audio';
import { isModalOpen } from '../components/Modal';
import { PHASE } from '../game/reducer';

/**
 * Everything that happens *because of* a game event: sound, screen-reader
 * announcements, the countdown timer, and auto-pause when the tab is hidden.
 */
export const useGameEffects = (store, phase, paused, announce) => {
  // Sound + announcements, driven by the store's synchronous event stream
  useEffect(() => store.onEvent((event, state) => {
    const passage = state.round?.passage ?? '';
    switch (event.type) {
      case 'start':
        sounds.roundStart();
        announce(`Run started. Type this: ${passage}`);
        break;
      case 'hit':
        sounds.key(event.progress, state.streak);
        break;
      case 'miss':
        sounds.miss();
        break;
      case 'word':
        sounds.word(event.mult);
        if (event.levelUp) sounds.combo(event.mult + 1);
        // Announcing every word would drown the screen reader: only the end of a passage
        if (event.roundDone && state.mode === 'flow') {
          announce(`Passage clear: ${state.report.wpm} words per minute, ${state.report.accuracy} percent accuracy.`);
        } else if (event.roundDone) {
          setTimeout(() => sounds.riddleOpen(), 220);
          announce(`${event.perfect ? 'Perfect passage. ' : 'Passage complete. '}Riddle time: ${state.round.question}`);
        }
        break;
      case 'tick':
        if (event.timeLeft <= 10) sounds.tick(event.timeLeft);
        if ([30, 20, 10, 5].includes(event.timeLeft)) announce(`${event.timeLeft} seconds left.`);
        break;
      case 'riddle_result':
        if (event.correct) {
          sounds.riddleCorrect(event.quick);
          announce(`Correct, plus ${event.points} points.`);
        } else {
          sounds.riddleWrong();
          announce(`Not quite. ${event.livesLeft} ${event.livesLeft === 1 ? 'life' : 'lives'} left.`);
        }
        break;
      case 'round':
        sounds.roundStart();
        announce(`Round ${event.roundNo}. Type this: ${passage}`);
        break;
      case 'pause':
        sounds.pause();
        announce('Paused.');
        break;
      case 'resume':
        sounds.resume();
        announce('Resumed.');
        break;
      case 'over':
        sounds.over(Boolean(state.records?.isNewBest));
        announce(`Run over. You scored ${state.score} points.`);
        break;
      default:
        break;
    }
  }), [store, announce]);

  // Countdown: the store measures real elapsed time, this only asks it to look often
  useEffect(() => {
    if (phase !== PHASE.PLAYING || paused) return undefined;
    const id = setInterval(() => store.tick(), 100);
    return () => clearInterval(id);
  }, [store, phase, paused]);

  // Closing the tab must not throw away today's scored daily run
  useEffect(() => {
    const onLeave = () => store.leave();
    window.addEventListener('pagehide', onLeave);
    return () => window.removeEventListener('pagehide', onLeave);
  }, [store]);

  // Browsers keep audio locked until a gesture
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Leaving the tab pauses the run: the clock must be fair
  useEffect(() => {
    const onHide = () => { if (document.hidden) store.pause(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [store]);
};

/** Esc pauses a run; Enter starts or restarts; M toggles sound. */
export const useGlobalShortcuts = ({ store, phase, onStart, onToggleMute }) => {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isModalOpen()) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'Escape' && phase === PHASE.PLAYING) {
        store.pause();
        return;
      }
      if (phase !== PHASE.MENU && phase !== PHASE.OVER) return;

      if (event.key === 'Enter' && document.activeElement === document.body) {
        event.preventDefault();
        onStart();
      } else if (event.key.toLowerCase() === 'm') {
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, phase, onStart, onToggleMute]);
};
