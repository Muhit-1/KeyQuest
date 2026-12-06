import React, { useCallback, useEffect, useRef, useState } from 'react';
import Rail from './components/Rail';
import MenuScreen from './components/MenuScreen';
import WordDisplay from './components/WordDisplay';
import Keyboard from './components/Keyboard';
import RiddleModal from './components/RiddleModal';
import PauseModal from './components/PauseModal';
import OverScreen from './components/OverScreen';
import ScoreBoardModal from './components/ScoreBoardModal';
import SaveScoreModal from './components/SaveScoreModal';
import HowToModal from './components/HowToModal';
import FxLayer from './components/FxLayer';
import Announcer from './components/Announcer';
import Footer from './components/Footer';
import { StoreContext, useGameState } from './hooks/GameContext';
import { useGameEffects, useGlobalShortcuts } from './hooks/useGameEffects';
import { createGameStore, clampDuration } from './game/store';
import { PHASE } from './game/reducer';
import { multiplierFor, calcWpm } from './game/scoring';
import { getBestScore, getPlayerName, saveScore } from './utils/leaderboard';
import { getDaily, getProfile } from './utils/profile';
import { validatePlayerName } from './utils/security';
import { isMuted, setMuted, onMuteChange } from './utils/audio';
import { TEXTS, GAME_CONFIG } from './constants/texts';

const Game = ({ store }) => {
  const state = useGameState();

  // Menu choices
  const [mode, setMode] = useState('classic');
  const [selectedTime, setSelectedTime] = useState(GAME_CONFIG.INITIAL_TIME);
  const [customTime, setCustomTime] = useState('');
  const [customInvalid, setCustomInvalid] = useState(false);

  // Overlays and feedback
  const [showScores, setShowScores] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [savedRunId, setSavedRunId] = useState(null);
  const [playerName, setPlayerName] = useState(getPlayerName);
  const [best, setBest] = useState(getBestScore);
  const [muted, setMutedState] = useState(isMuted);
  const [toast, setToast] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const toastTimer = useRef(null);
  const announceTick = useRef(0);

  const { phase, paused } = state;
  const isMenu = phase === PHASE.MENU;
  const isPlaying = phase === PHASE.PLAYING;
  const isRiddle = phase === PHASE.RIDDLE;
  const isOver = phase === PHASE.OVER;
  const inRun = isPlaying || isRiddle;

  // Each new screen starts at the top (phones scroll when the board is tall)
  useEffect(() => { window.scrollTo(0, 0); }, [phase]);

  const announce = useCallback((message) => {
    // A trailing zero-width space makes repeated identical messages be re-read
    announceTick.current += 1;
    setAnnouncement(message + (announceTick.current % 2 ? '​' : ''));
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    announce(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, [announce]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // The stored best only changes when a run ends
  useEffect(() => { setBest(getBestScore()); }, [state.records]);

  useEffect(() => onMuteChange(setMutedState), []);
  const toggleMute = useCallback(() => setMuted(!isMuted()), []);

  const startGame = useCallback(() => {
    store.start({ mode, duration: selectedTime });
  }, [store, mode, selectedTime]);

  const playAgain = useCallback(() => {
    store.start({ mode: state.mode, duration: state.duration });
  }, [store, state.mode, state.duration]);

  useGameEffects(store, phase, paused, announce);
  useGlobalShortcuts({ store, phase, onStart: isOver ? playAgain : startGame, onToggleMute: toggleMute });

  // Menu handlers
  const handlePreset = (time) => {
    setSelectedTime(time);
    setCustomTime('');
    setCustomInvalid(false);
  };
  const handleCustom = (event) => {
    const raw = event.target.value;
    setCustomTime(raw);
    const value = Number.parseInt(raw, 10);
    const ok = Number.isFinite(value) && value >= GAME_CONFIG.MIN_CUSTOM_TIME && value <= GAME_CONFIG.MAX_CUSTOM_TIME;
    setCustomInvalid(raw !== '' && !ok);
    if (ok) setSelectedTime(value);
  };

  const handleSave = (name) => {
    const validation = validatePlayerName(name);
    if (!validation.isValid) return { success: false, error: validation.error };
    const { result } = state;
    const saved = saveScore(validation.sanitized, result.score, { wpm: result.wpm, accuracy: result.accuracy, mode: result.mode });
    if (!saved.success) return saved;
    setPlayerName(validation.sanitized);
    setSavedRunId(state.runId);
    setShowSave(false);
    notify('Saved to your scoreboard.');
    return saved;
  };

  // Derived values
  const menuData = isMenu ? { daily: getDaily(), profile: getProfile() } : null;

  const word = state.round?.words[state.wordIdx] ?? '';
  const nextWord = state.round?.words[state.wordIdx + 1] ?? '';
  const mult = multiplierFor(state.streak);
  const liveWpm = calcWpm(state.charsCleared + state.typed.length, state.activeMs);
  const displayedTime = isMenu ? (mode === 'daily' ? GAME_CONFIG.DAILY_DURATION : clampDuration(selectedTime)) : state.timeLeft;
  const hintKey = isPlaying && !paused ? (word[state.typed.length] || '') : '';

  return (
    <>
      <div className="shell">
        <Rail
          state={state}
          best={best}
          displayedTime={displayedTime}
          muted={muted}
          onToggleMute={toggleMute}
          onScores={() => setShowScores(true)}
          onHowTo={() => setShowHowTo(true)}
          onPause={() => store.pause()}
          onRestart={playAgain}
          onQuit={() => store.menu()}
        />

        {isMenu && menuData && (
          <MenuScreen
            mode={mode}
            onMode={setMode}
            selectedTime={selectedTime}
            customTime={customTime}
            customInvalid={customInvalid}
            onPreset={handlePreset}
            onCustom={handleCustom}
            onStart={startGame}
            onHowTo={() => setShowHowTo(true)}
            daily={menuData.daily}
            profile={menuData.profile}
          />
        )}

        {inRun && (
          <main className="stage">
            <WordDisplay
              currentWord={word}
              typedText={state.typed}
              hasError={state.hasError}
              nextWord={nextWord}
              streak={state.streak}
              multiplier={mult}
              showClueHint={state.roundNo === 1 && state.wordIdx === 0 && state.typed === ''}
            />

            <Keyboard disabled={!isPlaying || paused} hintKey={hintKey} />

            <div className="run">
              <div className="rail-line">
                <i style={{ width: `${word.length ? (state.typed.length / word.length) * 100 : 0}%` }} />
              </div>
              <span className="run__k">
                {TEXTS.ROUND_LABEL} <b>{state.roundNo}</b> of {state.riddlesTotal}
                &nbsp;·&nbsp; {TEXTS.WORD_LABEL} <b>{Math.min(state.wordIdx + 1, state.round?.words.length ?? 0)}</b> of {state.round?.words.length ?? 0}
                &nbsp;·&nbsp; <b>{liveWpm || '–'}</b> WPM
              </span>
              <div className="pips">
                {state.round?.words.map((w, index) => (
                  <span className={`pip${index <= state.wordIdx ? ' on' : ''}`} key={`${w}-${index}`} />
                ))}
              </div>
            </div>
          </main>
        )}

        {isOver && state.result && (
          <OverScreen
            result={state.result}
            records={state.records}
            saved={savedRunId === state.runId}
            onSave={() => setShowSave(true)}
            onPlayAgain={playAgain}
            onMenu={() => store.menu()}
            notify={notify}
          />
        )}

        <Footer />
      </div>

      <RiddleModal
        open={isRiddle}
        round={state.round}
        result={state.riddleResult}
        lives={state.lives}
        onAnswer={(index) => store.answer(index)}
        onContinue={() => store.next()}
      />
      <PauseModal
        open={isPlaying && paused}
        onResume={() => store.resume()}
        onRestart={playAgain}
        onQuit={() => store.menu()}
      />
      <ScoreBoardModal open={showScores} onClose={() => setShowScores(false)} notify={notify} />
      <SaveScoreModal
        open={showSave}
        score={state.result?.score ?? 0}
        defaultName={playerName}
        onSave={handleSave}
        onSkip={() => setShowSave(false)}
      />
      <HowToModal open={showHowTo} onClose={() => setShowHowTo(false)} />

      <FxLayer />
      <Announcer message={announcement} />
      {toast && <div className="toast" aria-hidden="true">{toast}</div>}
    </>
  );
};

const App = () => {
  const [store] = useState(() => createGameStore());
  useEffect(() => () => store.dispose(), [store]);
  return (
    <StoreContext.Provider value={store}>
      <Game store={store} />
    </StoreContext.Provider>
  );
};

export default App;
