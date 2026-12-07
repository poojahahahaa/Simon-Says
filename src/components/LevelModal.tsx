import { ArrowRight, Compass, Home, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { computeAccuracyPercentage } from '../game/rules';
import { LevelId } from '../types/game';
import { BotanicalDivider } from './GardenIcons';

interface PauseModalProps {
  levelId: LevelId;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onOpenWorldMap: () => void;
  onReturnToTitle: () => void;
}

export function PauseModal({
  levelId,
  onResume,
  onRestart,
  onOpenSettings,
  onOpenWorldMap,
  onReturnToTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#060d15]/76"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-md bg-[#0d1a28] border border-[#6ee7f2]/32 rounded-2xl p-6 sm:p-7 shadow-2xl text-center text-[#eef4f8]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6ee7f2]">
          Chapter {levelId} · {LEVELS[levelId].name}
        </p>
        <h2 id="pause-title" className="mt-1 font-display text-3xl font-bold text-[#f6f1df]">
          Forest Paused
        </h2>
        <BotanicalDivider className="w-36 h-4 text-[#6ee7f2] mx-auto my-2" />
        <p className="text-sm text-[#9ec6d4]">
          Take a quiet breath beneath the starlit canopy. Ready to continue?
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] font-semibold cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current text-[#f1c264]" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#132436] hover:bg-[#1a3149] text-[#eef4f8] font-medium text-sm border border-[#6ee7f2]/22 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#f1c264]" />
            Restart Chapter
          </button>
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#132436] hover:bg-[#1a3149] text-[#eef4f8] font-medium text-sm border border-[#6ee7f2]/22 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#6ee7f2]" />
            World Map
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#132436] hover:bg-[#1a3149] text-[#eef4f8] font-medium text-sm border border-[#6ee7f2]/22 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#6ee7f2]" />
            Settings & Accessibility
          </button>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-transparent hover:bg-[#132436]/75 text-[#9ec6d4] font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

interface LevelCompleteModalProps {
  levelId: LevelId;
  correctCount: number;
  totalRounds: number;
  score: number;
  onNextLevel: () => void;
  onReplayLevel: () => void;
  onOpenWorldMap: () => void;
  onOpenProgress: () => void;
  onReturnToTitle: () => void;
}

export function LevelCompleteModal({
  levelId,
  correctCount,
  totalRounds,
  score,
  onNextLevel,
  onReplayLevel,
  onOpenWorldMap,
  onOpenProgress,
  onReturnToTitle,
}: LevelCompleteModalProps) {
  const isFinalLevel = levelId === 4;
  const accuracy = computeAccuracyPercentage(correctCount, totalRounds);

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#060d15]/76"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-title"
    >
      <div className="w-full max-w-md bg-[#0d1a28] border border-[#6ee7f2]/32 rounded-2xl p-6 sm:p-7 shadow-2xl text-center text-[#eef4f8]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#f1c264]">
          {isFinalLevel ? 'All Four Chapters Explored' : `Chapter ${levelId} Complete`}
        </p>
        <h2 id="complete-title" className="mt-1 font-display text-3xl font-bold text-[#f6f1df]">
          {LEVELS[levelId].name}
        </h2>
        <BotanicalDivider className="w-36 h-4 text-[#6ee7f2] mx-auto my-2" />
        <p className="text-sm text-[#9ec6d4]">
          {isFinalLevel
            ? 'You explored every path of the enchanted forest with thoughtful listening and steady focus.'
            : `Lovely listening! Next on the map: ${LEVELS[(levelId + 1) as LevelId].name}.`}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-[#6ee7f2]/18 py-3.5">
          <div>
            <div className="text-[11px] font-medium text-[#9ec6d4]">Correct</div>
            <div className="mt-0.5 text-xl font-display font-bold text-[#6ee7f2] tabular-nums">
              {correctCount}/{totalRounds}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#9ec6d4]">Accuracy</div>
            <div className="mt-0.5 text-xl font-display font-bold text-[#f6f1df] tabular-nums">
              {accuracy}%
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#9ec6d4]">Score</div>
            <div className="mt-0.5 text-xl font-display font-bold text-[#f1c264] tabular-nums">
              {score}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {!isFinalLevel ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] font-semibold cursor-pointer"
            >
              Continue to {LEVELS[(levelId + 1) as LevelId].name}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onOpenProgress}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] font-semibold cursor-pointer"
            >
              Open Progress Journal
            </button>
          )}
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#132436] hover:bg-[#1a3149] text-[#eef4f8] font-medium text-sm border border-[#6ee7f2]/22 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#6ee7f2]" />
            View World Map
          </button>
          <button
            type="button"
            onClick={onReplayLevel}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#132436] hover:bg-[#1a3149] text-[#eef4f8] font-medium text-sm border border-[#6ee7f2]/22 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#f1c264]" />
            Play Chapter Again
          </button>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-transparent hover:bg-[#132436]/75 text-[#9ec6d4] font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
