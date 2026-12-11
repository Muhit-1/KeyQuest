import React, { useCallback, useEffect, useRef, useState } from 'react';
import Rail from './components/Rail';
import MenuScreen from './components/MenuScreen';
import PassageDisplay from './components/PassageDisplay';
import FlowResultModal from './components/FlowResultModal';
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
import { useCapsLock } from './hooks/useCapsLock';
import { useTheme } from './hooks/useTheme';
import { createGameStore } from './game/store';
import { categoryOf } from './game/categories';
import { PHASE } from './game/reducer';
import { multiplierFor, calcWpm, calcAccuracy } from './game/scoring';
import { getPlayerName, saveScore } from './utils/leaderboard';
import { getBest, getDaily, getProfile } from './utils/profile';
import { validatePlayerName } from './utils/security';
import { isMuted, setMuted, onMuteChange } from './utils/audio';
import { GAME_CONFIG } from './constants/texts';

const Game = ({ store }) => {
  const state = useGameState();
  const capsLock = useCapsLock();
  const [theme, toggleTheme] = useTheme();

  // Menu choices
  const [mode, setMode] = useState('classic');
  const [selectedTime, setSelectedTime] = useState(GAME_CONFIG.INITIAL_TIME);

  // Overlays and feedback
  const [showScores, setShowScores] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [savedRunId, setSavedRunId] = useState(null);
  const [playerName, setPlayerName] = useState(getPlayerName);
  const [muted, setMutedState] = useState(isMuted);
  const [toast, setToast] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const toastTimer = useRef(null);
  const announceTick = useRef(0);

  const { phase, paused } = state;
  const isMenu = phase === PHASE.MENU;
  const isPlaying = phase === PHASE.PLAYING;
  const isRiddle = phase === PHASE.RIDDLE;
  const isReport = phase === PHASE.REPORT;
  const isOver = phase === PHASE.OVER;
  const inRun = isPlaying || isRiddle || isReport;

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

  useEffect(() => onMuteChange(setMutedState), []);
  const toggleMute = useCallback(() => setMuted(!isMuted()), []);

  const startGame = useCallback(() => {
    store.start({ mode, duration: selectedTime });
  }, [store, mode, selectedTime]);

  const playAgain = useCallback(() => {
    store.start({ mode: state.mode, duration: state.duration });
  }, [store, state.mode, state.duration]);

  const repeatPassage = useCallback(() => {
    store.start({ mode: state.mode, duration: state.duration, repeat: true });
  }, [store, state.mode, state.duration]);

  useGameEffects(store, phase, paused, announce);
  useGlobalShortcuts({ store, phase, onStart: isOver ? playAgain : startGame, onToggleMute: toggleMute });

  const handleSave = (name) => {
    const validation = validatePlayerName(name);
    if (!validation.isValid) return { success: false, error: validation.error };
    const { result } = state;
    const saved = saveScore(validation.sanitized, result.score, { wpm: result.wpm, accuracy: result.accuracy, category: categoryOf(result) });
    if (!saved.success) return saved;
    setPlayerName(validation.sanitized);
    setSavedRunId(state.runId);
    setShowSave(false);
    notify('Saved to your scoreboard.');
    return saved;
  };

  // Derived values
  // Bests and boards are per run length: show the one being played or chosen
  const category = isMenu ? categoryOf({ mode, duration: selectedTime }) : categoryOf(state);
  const scoredDaily = inRun && state.mode === 'daily' && !state.practice && state.correctKeys + state.wrongKeys > 0;
  const menuData = isMenu ? { daily: getDaily(), profile: getProfile() } : null;

  const mult = multiplierFor(state.streak);
  const nextChar = state.round?.passage[state.pos] ?? '';
  const hintChar = isPlaying && !paused ? nextChar : '';
  const liveWpm = calcWpm(state.charsCleared, state.activeMs);
  const liveAccuracy = calcAccuracy(state.correctKeys, state.wrongKeys);

  return (
    <>
      <div className="shell">
        <Rail
          state={state}
          best={getBest(category)}
          scoredDaily={scoredDaily}
          muted={muted}
          onToggleMute={toggleMute}
          theme={theme}
          onToggleTheme={toggleTheme}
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
            onPreset={setSelectedTime}
            onStart={startGame}
            onHowTo={() => setShowHowTo(true)}
            daily={menuData.daily}
            profile={menuData.profile}
          />
        )}

        {inRun && (
          <main className="stage">
            <PassageDisplay
              round={state.round}
              pos={state.pos}
              hasError={state.hasError}
              streak={state.streak}
              multiplier={mult}
              wpm={liveWpm}
              accuracy={liveAccuracy}
              capsWarning={capsLock}
            />

            <Keyboard disabled={!isPlaying || paused} hintChar={hintChar} capsLock={capsLock} />
          </main>
        )}

        {isOver && state.result && (
          <OverScreen
            result={state.result}
            records={state.records}
            saved={savedRunId === state.runId}
            onSave={() => setShowSave(true)}
            onPlayAgain={playAgain}
            onRepeat={repeatPassage}
            onMenu={() => store.menu()}
            notify={notify}
          />
        )}

        <Footer />
      </div>

      <RiddleModal
        key={`${state.runId}-${state.roundNo}`}
        open={isRiddle}
        round={state.round}
        result={state.riddleResult}
        lives={state.lives}
        onAnswer={(index, peeked) => store.answer(index, peeked)}
        onContinue={() => store.next()}
      />
      <FlowResultModal
        open={isReport}
        report={state.report}
        onRepeat={() => store.repeat()}
        onNext={() => store.next()}
        onEnd={() => store.end()}
      />
      <PauseModal
        open={isPlaying && paused}
        scoredDaily={scoredDaily}
        onResume={() => store.resume()}
        onRestart={playAgain}
        onQuit={() => store.menu()}
      />
      <ScoreBoardModal open={showScores} category={category} onClose={() => setShowScores(false)} notify={notify} />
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
