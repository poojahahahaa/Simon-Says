import { useCallback, useEffect, useRef, useState } from 'react';
import { triggerHaptic } from './audio/haptics';
import { soundEngine } from './audio/soundEngine';
import { EducatorModal } from './components/EducatorModal';
import { GameHud } from './components/GameHud';
import { GardenCanvas } from './components/GardenCanvas';
import { LevelCompleteModal, PauseModal } from './components/LevelModal';
import { ProgressModal } from './components/ProgressModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapScreen } from './components/WorldMapScreen';
import { GARDEN_OBJECT_ORDER, LEVELS, LEVEL_ORDER } from './game/levels';
import {
  adaptDifficulty,
  buildRoundInstruction,
  computeAccuracyPercentage,
  createInitialAdaptiveState,
  evaluateInteraction,
  evaluateWaitTimeout,
  getNextRecommendedLevel,
  isLevelUnlocked,
} from './game/rules';
import {
  loadProgress,
  loadSettings,
  resetProgress,
  saveProgress,
  saveSettings,
} from './game/storage';
import {
  AdaptiveState,
  GardenObjectId,
  GameScreenState,
  GameSettings,
  LevelId,
  ProgressStats,
  RoundInstruction,
  RoundPhase,
  SessionSummary,
} from './types/game';

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ProgressStats>(() => loadProgress());
  const [screenState, setScreenState] = useState<GameScreenState>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });

  const [selectedLevel, setSelectedLevel] = useState<LevelId>(() =>
    getNextRecommendedLevel(loadProgress().completedLevels)
  );
  const [activeLevel, setActiveLevel] = useState<LevelId>(1);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [phase, setPhase] = useState<RoundPhase>('intro');
  const [instruction, setInstruction] = useState<RoundInstruction | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [sequencePreviewIndex, setSequencePreviewIndex] = useState<number | null>(null);
  const [cueTarget, setCueTarget] = useState<GardenObjectId | null>(null);
  const [pulseSignal, setPulseSignal] = useState<{ id: GardenObjectId; seq: number } | null>(null);
  const [celebrationSignal, setCelebrationSignal] = useState<{
    targetId?: GardenObjectId;
    seq: number;
  } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'positive' | 'gentle';
    text: string;
  } | null>(null);

  const [score, setScore] = useState<number>(0);
  const [levelCorrectCount, setLevelCorrectCount] = useState<number>(0);
  const [adaptiveState, setAdaptiveState] = useState<AdaptiveState>(() =>
    createInitialAdaptiveState()
  );

  const [hoveredObject, setHoveredObject] = useState<GardenObjectId | null>(null);
  const [focusedObject, setFocusedObject] = useState<GardenObjectId | null>(null);

  const [activeModal, setActiveModal] = useState<
    'none' | 'settings' | 'progress' | 'educator'
  >('none');

  const [session, setSession] = useState<SessionSummary>(() => ({
    sessionStartedAt: Date.now(),
    levelsAttempted: [],
    challengesCompleted: 0,
    roundsPlayed: 0,
    correctCount: 0,
    inhibitSuccessCount: 0,
    sequenceSuccessCount: 0,
    responseTimesMs: [],
    settingsSnapshot: loadSettings(),
  }));

  const timerFillRef = useRef<HTMLDivElement | null>(null);
  const dwellRingRef = useRef<SVGCircleElement | null>(null);
  const roundStartTimestampRef = useRef<number>(0);
  const roundAttemptedMistakeRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);
  const rafTimerRef = useRef<number>(0);
  const remainingWindowMsRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    if (rafTimerRef.current) {
      cancelAnimationFrame(rafTimerRef.current);
      rafTimerRef.current = 0;
    }
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Sync body[data-state] for accessibility and testability
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Sync settings to sound engine and storage
  useEffect(() => {
    soundEngine.updateSettings(settings);
    saveSettings(settings);
    setSession((prev) => ({ ...prev, settingsSnapshot: settings }));
  }, [settings]);

  const recordOutcome = useCallback(
    (
      instr: RoundInstruction,
      correct: boolean,
      outcomeType: 'correct_action' | 'correct_wait' | 'wrong_object' | 'acted_without_simon' | 'missed_prompt',
      responseTimeMs: number | null
    ) => {
      setAdaptiveState((prev) => adaptDifficulty(prev, { correct, responseTimeMs }));

      setProgress((prev) => {
        const next: ProgressStats = {
          ...prev,
          totalRoundsPlayed: prev.totalRoundsPlayed + 1,
          totalCorrectResponses: prev.totalCorrectResponses + (correct ? 1 : 0),
          responseTimesMs:
            responseTimeMs !== null
              ? [...prev.responseTimesMs, responseTimeMs].slice(-100)
              : prev.responseTimesMs,
        };
        saveProgress(next);
        return next;
      });

      setSession((prev) => ({
        ...prev,
        roundsPlayed: prev.roundsPlayed + 1,
        correctCount: prev.correctCount + (correct ? 1 : 0),
        inhibitSuccessCount:
          prev.inhibitSuccessCount + (outcomeType === 'correct_wait' ? 1 : 0),
        sequenceSuccessCount:
          prev.sequenceSuccessCount +
          (correct && instr.isSequence && instr.isSimonSays ? 1 : 0),
        responseTimesMs:
          responseTimeMs !== null
            ? [...prev.responseTimesMs, responseTimeMs]
            : prev.responseTimesMs,
      }));
    },
    []
  );

  const finishLevel = useCallback(
    (lvlId: LevelId, finalCorrectCount: number) => {
      clearScheduledTimers();
      soundEngine.playLevelComplete();
      triggerHaptic('chapter', settings.hapticsEnabled);
      setCelebrationSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1 }));

      const total = LEVELS[lvlId].totalRounds;
      const accuracy = computeAccuracyPercentage(finalCorrectCount, total);

      setProgress((prev) => {
        const completed = prev.completedLevels.includes(lvlId)
          ? prev.completedLevels
          : ([...prev.completedLevels, lvlId] as LevelId[]);
        const prevBest = prev.levelBestAccuracy[lvlId] ?? 0;
        const next: ProgressStats = {
          ...prev,
          completedLevels: completed,
          levelBestAccuracy: {
            ...prev.levelBestAccuracy,
            [lvlId]: Math.max(prevBest, accuracy),
          },
        };
        saveProgress(next);
        return next;
      });

      setSession((prev) => ({
        ...prev,
        challengesCompleted: prev.challengesCompleted + 1,
      }));

      setPhase('complete');
      setScreenState('level_complete');
    },
    [clearScheduledTimers, settings.hapticsEnabled]
  );

  const beginRound = useCallback(
    (lvlId: LevelId, nextRound: number, currentCorrectCount: number, adaptSnapshot: AdaptiveState) => {
      clearScheduledTimers();
      setFeedbackBanner(null);
      setCurrentStepIndex(0);
      setSequencePreviewIndex(null);
      setCueTarget(null);
      roundAttemptedMistakeRef.current = false;

      const instr = buildRoundInstruction(lvlId, nextRound, adaptSnapshot, settings.difficulty);
      setInstruction(instr);
      setRoundNumber(nextRound);

      if (timerFillRef.current) {
        timerFillRef.current.style.transform = 'scaleX(1)';
      }

      soundEngine.playInstructionCue(instr.isSimonSays);
      soundEngine.speakInstruction(instr.spokenText);

      if (instr.isSequence) {
        setPhase('presenting_sequence');
        const stepMs = instr.stepPreviewMs;
        instr.targetSequence.forEach((objId, idx) => {
          scheduleTimer(() => {
            setSequencePreviewIndex(idx);
            setCueTarget(objId);
            soundEngine.playObjectChime(objId);
          }, 350 + idx * stepMs);

          scheduleTimer(() => {
            setCueTarget(null);
          }, 350 + idx * stepMs + Math.round(stepMs * 0.72));
        });

        const totalPreviewTime = 450 + instr.targetSequence.length * stepMs;
        scheduleTimer(() => {
          setSequencePreviewIndex(null);
          setCueTarget(null);
          setPhase('awaiting_input');
          remainingWindowMsRef.current = instr.responseWindowMs;
          roundStartTimestampRef.current = performance.now();
        }, totalPreviewTime);
      } else {
        if (lvlId === 1 && nextRound === 1 && instr.isSimonSays) {
          setCueTarget(instr.targetSequence[0]);
          scheduleTimer(() => setCueTarget(null), 1300);
        }
        setPhase('awaiting_input');
        remainingWindowMsRef.current = instr.responseWindowMs;
        roundStartTimestampRef.current = performance.now();
      }

      void currentCorrectCount;
    },
    [clearScheduledTimers, scheduleTimer, settings.difficulty]
  );

  const advanceAfterRound = useCallback(
    (lvlId: LevelId, currentRound: number, updatedCorrectCount: number) => {
      const total = LEVELS[lvlId].totalRounds;
      if (currentRound >= total) {
        finishLevel(lvlId, updatedCorrectCount);
      } else {
        setAdaptiveState((latestAdapt) => {
          beginRound(lvlId, currentRound + 1, updatedCorrectCount, latestAdapt);
          return latestAdapt;
        });
      }
    },
    [beginRound, finishLevel]
  );

  useEffect(() => {
    if (screenState !== 'playing' || phase !== 'awaiting_input' || !instruction || activeModal !== 'none') {
      if (rafTimerRef.current) {
        cancelAnimationFrame(rafTimerRef.current);
        rafTimerRef.current = 0;
      }
      return;
    }

    lastTickRef.current = performance.now();

    const stepTimer = (now: number) => {
      const dt = Math.min(100, now - lastTickRef.current);
      lastTickRef.current = now;
      remainingWindowMsRef.current = Math.max(0, remainingWindowMsRef.current - dt);

      const ratio = Math.max(0, Math.min(1, remainingWindowMsRef.current / instruction.responseWindowMs));
      if (timerFillRef.current) {
        timerFillRef.current.style.transform = `scaleX(${ratio})`;
      }

      if (remainingWindowMsRef.current <= 0) {
        const result = evaluateWaitTimeout(instruction);
        setPhase('feedback');
        setFeedbackBanner({
          tone: result.correct ? 'positive' : 'gentle',
          text: result.feedbackMessage,
        });

        let nextCorrectCount = levelCorrectCount;
        if (result.correct) {
          soundEngine.playSuccess();
          triggerHaptic('success', settings.hapticsEnabled);
          setCelebrationSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1 }));
          setScore((s) => s + 10);
          nextCorrectCount += 1;
          setLevelCorrectCount(nextCorrectCount);
        } else {
          soundEngine.playGentleTryAgain();
          triggerHaptic('gentle', settings.hapticsEnabled);
        }

        recordOutcome(instruction, result.correct, result.outcomeType, null);

        scheduleTimer(() => {
          advanceAfterRound(activeLevel, roundNumber, nextCorrectCount);
        }, 1600);
        return;
      }

      rafTimerRef.current = requestAnimationFrame(stepTimer);
    };

    rafTimerRef.current = requestAnimationFrame(stepTimer);
    return () => {
      if (rafTimerRef.current) {
        cancelAnimationFrame(rafTimerRef.current);
        rafTimerRef.current = 0;
      }
    };
  }, [
    screenState,
    phase,
    instruction,
    activeModal,
    levelCorrectCount,
    activeLevel,
    roundNumber,
    settings.hapticsEnabled,
    recordOutcome,
    scheduleTimer,
    advanceAfterRound,
  ]);

  const startLevel = useCallback(
    (lvlId: LevelId) => {
      soundEngine.unlock(true);
      soundEngine.playChapterTransition();
      triggerHaptic('tap', settings.hapticsEnabled);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      clearScheduledTimers();
      setActiveLevel(lvlId);
      setSelectedLevel(lvlId);
      setScore(0);
      setLevelCorrectCount(0);
      setFocusedObject(null);
      setScreenState('playing');
      setActiveModal('none');

      setSession((prev) => ({
        ...prev,
        levelsAttempted: prev.levelsAttempted.includes(lvlId)
          ? prev.levelsAttempted
          : [...prev.levelsAttempted, lvlId],
      }));

      beginRound(lvlId, 1, 0, adaptiveState);
    },
    [adaptiveState, beginRound, clearScheduledTimers, settings.hapticsEnabled]
  );

  // Handle ?autostart=1 on initial mount
  const autostartRanRef = useRef(false);
  useEffect(() => {
    if (autostartRanRef.current) return;
    autostartRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      soundEngine.unlock(false);
      clearScheduledTimers();
      setActiveLevel(1);
      setSelectedLevel(1);
      setScreenState('playing');
      beginRound(1, 1, 0, adaptiveState);
    }
  }, [adaptiveState, beginRound, clearScheduledTimers]);

  const handleSelectObject = useCallback(
    (id: GardenObjectId) => {
      if (screenState !== 'playing' || phase !== 'awaiting_input' || !instruction || activeModal !== 'none') {
        return;
      }

      soundEngine.playObjectChime(id);
      triggerHaptic('tap', settings.hapticsEnabled);
      setPulseSignal((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));

      const evaluation = evaluateInteraction(instruction, id, currentStepIndex);

      if (evaluation.status === 'step_ok') {
        setCurrentStepIndex(evaluation.nextStepIndex);
        setFeedbackBanner({ tone: 'positive', text: evaluation.feedbackMessage });
        return;
      }

      if (evaluation.status === 'round_complete') {
        clearScheduledTimers();
        const elapsed = Math.round(performance.now() - roundStartTimestampRef.current);
        setPhase('feedback');
        setFeedbackBanner({ tone: 'positive', text: evaluation.feedbackMessage });
        soundEngine.playSuccess();
        triggerHaptic('success', settings.hapticsEnabled);
        setCelebrationSignal((prev) => ({ targetId: id, seq: (prev?.seq ?? 0) + 1 }));

        const earnedFirstTry = !roundAttemptedMistakeRef.current;
        const nextCorrectCount = levelCorrectCount + (earnedFirstTry ? 1 : 0);
        if (earnedFirstTry) {
          setLevelCorrectCount(nextCorrectCount);
        }
        setScore((s) => s + (instruction.isSequence ? 20 : 10));
        recordOutcome(instruction, earnedFirstTry, 'correct_action', elapsed);

        scheduleTimer(() => {
          advanceAfterRound(activeLevel, roundNumber, nextCorrectCount);
        }, 1450);
        return;
      }

      if (evaluation.status === 'acted_without_simon') {
        clearScheduledTimers();
        const elapsed = Math.round(performance.now() - roundStartTimestampRef.current);
        setPhase('feedback');
        setFeedbackBanner({ tone: 'gentle', text: evaluation.feedbackMessage });
        soundEngine.playGentleTryAgain();
        triggerHaptic('gentle', settings.hapticsEnabled);
        recordOutcome(instruction, false, 'acted_without_simon', elapsed);

        scheduleTimer(() => {
          advanceAfterRound(activeLevel, roundNumber, levelCorrectCount);
        }, 2100);
        return;
      }

      if (evaluation.status === 'wrong_object') {
        soundEngine.playGentleTryAgain();
        triggerHaptic('gentle', settings.hapticsEnabled);
        if (!roundAttemptedMistakeRef.current) {
          roundAttemptedMistakeRef.current = true;
          recordOutcome(instruction, false, 'wrong_object', null);
        }
        setFeedbackBanner({ tone: 'gentle', text: evaluation.feedbackMessage });
        setCueTarget(evaluation.expectedObject);
        scheduleTimer(() => setCueTarget(null), 1200);
      }
    },
    [
      screenState,
      phase,
      instruction,
      activeModal,
      currentStepIndex,
      settings.hapticsEnabled,
      clearScheduledTimers,
      levelCorrectCount,
      recordOutcome,
      scheduleTimer,
      advanceAfterRound,
      activeLevel,
      roundNumber,
    ]
  );

  // Keyboard navigation across Title, Map, Paused, and Playing states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeModal !== 'none') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setActiveModal('none');
        }
        return;
      }

      if (screenState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(getNextRecommendedLevel(progress.completedLevels));
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          setSettings((prev) => ({ ...prev, muted: !prev.muted }));
        }
        return;
      }

      if (screenState === 'map') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setScreenState('title');
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedLevel((prev) => {
            const idx = LEVEL_ORDER.indexOf(prev);
            return LEVEL_ORDER[(idx + 1) % LEVEL_ORDER.length];
          });
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedLevel((prev) => {
            const idx = LEVEL_ORDER.indexOf(prev);
            return LEVEL_ORDER[(idx - 1 + LEVEL_ORDER.length) % LEVEL_ORDER.length];
          });
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (isLevelUnlocked(selectedLevel, progress.completedLevels, settings.unlockAllLevels)) {
            startLevel(selectedLevel);
          }
        }
        return;
      }

      if (screenState === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreenState('playing');
        }
        return;
      }

      if (screenState !== 'playing') return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        soundEngine.stopSpeech();
        setScreenState('paused');
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        startLevel(activeLevel);
        return;
      }

      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const objId = GARDEN_OBJECT_ORDER[idx];
        setFocusedObject(objId);
        handleSelectObject(objId);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedObject((prev) => {
          const cur = prev ? GARDEN_OBJECT_ORDER.indexOf(prev) : -1;
          return GARDEN_OBJECT_ORDER[(cur + 1) % GARDEN_OBJECT_ORDER.length];
        });
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedObject((prev) => {
          const cur = prev ? GARDEN_OBJECT_ORDER.indexOf(prev) : 0;
          return GARDEN_OBJECT_ORDER[(cur - 1 + GARDEN_OBJECT_ORDER.length) % GARDEN_OBJECT_ORDER.length];
        });
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && focusedObject) {
        e.preventDefault();
        handleSelectObject(focusedObject);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeModal,
    screenState,
    selectedLevel,
    activeLevel,
    focusedObject,
    progress.completedLevels,
    settings.unlockAllLevels,
    startLevel,
    handleSelectObject,
  ]);

  const handleReturnToTitle = () => {
    clearScheduledTimers();
    soundEngine.stopSpeech();
    setInstruction(null);
    setFeedbackBanner(null);
    setCueTarget(null);
    setScreenState('title');
  };

  const handleOpenWorldMap = () => {
    soundEngine.unlock(true);
    clearScheduledTimers();
    soundEngine.stopSpeech();
    setScreenState('map');
  };

  const recommendedLevel = getNextRecommendedLevel(progress.completedLevels);

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GardenCanvas
        screenState={screenState}
        activeLevel={screenState === 'title' || screenState === 'map' ? selectedLevel : activeLevel}
        visualIntensity={settings.visualIntensity}
        focusedObject={focusedObject}
        cueTarget={cueTarget}
        pulseSignal={pulseSignal}
        celebrationSignal={celebrationSignal}
        explorerListening={phase === 'presenting_sequence' || phase === 'awaiting_input'}
        canDwellSelect={screenState === 'playing' && phase === 'awaiting_input' && activeModal === 'none'}
        gazeDwellEnabled={settings.gazeDwellEnabled}
        gazeDwellMs={settings.gazeDwellMs}
        modalOpen={activeModal !== 'none'}
        dwellRingRef={dwellRingRef}
        onSelectObject={handleSelectObject}
        onHoverObject={setHoveredObject}
      />

      {screenState === 'title' && (
        <TitleScreen
          recommendedLevel={recommendedLevel}
          progress={progress}
          onStartPlaying={startLevel}
          onOpenWorldMap={handleOpenWorldMap}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenProgress={() => setActiveModal('progress')}
          onOpenEducator={() => setActiveModal('educator')}
        />
      )}

      {screenState === 'map' && (
        <WorldMapScreen
          selectedLevel={selectedLevel}
          progress={progress}
          unlockAllLevels={settings.unlockAllLevels}
          onToggleUnlockAll={() =>
            setSettings((prev) => ({ ...prev, unlockAllLevels: !prev.unlockAllLevels }))
          }
          onSelectLevel={(lvl) => {
            soundEngine.unlock(true);
            soundEngine.playInstructionCue(true);
            setSelectedLevel(lvl);
          }}
          onEnterLevel={startLevel}
          onBackToTitle={() => setScreenState('title')}
        />
      )}

      {(screenState === 'playing' || screenState === 'paused') && (
        <GameHud
          levelId={activeLevel}
          roundNumber={roundNumber}
          totalRounds={LEVELS[activeLevel].totalRounds}
          score={score}
          phase={phase}
          instruction={instruction}
          instructionMode={settings.instructionMode}
          difficulty={settings.difficulty}
          adaptiveOffset={adaptiveState.levelOffset}
          currentStepIndex={currentStepIndex}
          sequencePreviewIndex={sequencePreviewIndex}
          feedbackBanner={feedbackBanner}
          hoveredObject={hoveredObject}
          focusedObject={focusedObject}
          muted={settings.muted}
          musicEnabled={settings.musicEnabled}
          gazeDwellEnabled={settings.gazeDwellEnabled}
          isPaused={screenState === 'paused' || activeModal !== 'none'}
          timerFillRef={timerFillRef}
          dwellRingRef={dwellRingRef}
          onSelectObject={handleSelectObject}
          onReplayAudio={() => {
            if (instruction) {
              soundEngine.playInstructionCue(instruction.isSimonSays);
              soundEngine.speakInstruction(instruction.spokenText);
            }
          }}
          onToggleMute={() => setSettings((prev) => ({ ...prev, muted: !prev.muted }))}
          onToggleMusic={() =>
            setSettings((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
          }
          onPause={() => {
            soundEngine.stopSpeech();
            setScreenState('paused');
          }}
          onRestart={() => startLevel(activeLevel)}
          onOpenSettings={() => setActiveModal('settings')}
        />
      )}

      {screenState === 'paused' && activeModal === 'none' && (
        <PauseModal
          levelId={activeLevel}
          onResume={() => setScreenState('playing')}
          onRestart={() => startLevel(activeLevel)}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenWorldMap={handleOpenWorldMap}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {screenState === 'level_complete' && activeModal === 'none' && (
        <LevelCompleteModal
          levelId={activeLevel}
          correctCount={levelCorrectCount}
          totalRounds={LEVELS[activeLevel].totalRounds}
          score={score}
          onNextLevel={() => startLevel((activeLevel + 1) as LevelId)}
          onReplayLevel={() => startLevel(activeLevel)}
          onOpenWorldMap={handleOpenWorldMap}
          onOpenProgress={() => setActiveModal('progress')}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onTestAudio={() => {
            soundEngine.unlock(true);
            soundEngine.playSuccess();
            soundEngine.speakInstruction('Simon says, touch the glowing flower.');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'progress' && (
        <ProgressModal
          progress={progress}
          onResetProgress={() => setProgress(resetProgress())}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'educator' && (
        <EducatorModal session={session} onClose={() => setActiveModal('none')} />
      )}
    </main>
  );
}
