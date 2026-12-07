import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { LEVELS, LEVEL_ORDER } from '../game/levels';
import { computeAccuracyPercentage, computeAverageResponseMs } from '../game/rules';
import { ProgressStats } from '../types/game';
import { BotanicalDivider } from './GardenIcons';

interface ProgressModalProps {
  progress: ProgressStats;
  onResetProgress: () => void;
  onClose: () => void;
}

export function ProgressModal({
  progress,
  onResetProgress,
  onClose,
}: ProgressModalProps) {
  const accuracy = computeAccuracyPercentage(
    progress.totalCorrectResponses,
    progress.totalRoundsPlayed
  );
  const avgMs = computeAverageResponseMs(progress.responseTimesMs);
  const avgSeconds = avgMs > 0 ? `${(avgMs / 1000).toFixed(1)}s` : '—';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060d15]/76"
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-title"
    >
      <div className="w-full max-w-xl bg-[#0d1a28] border border-[#6ee7f2]/32 rounded-2xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-[#eef4f8]">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#6ee7f2]/18">
          <div>
            <h2 id="progress-title" className="font-display text-2xl font-bold text-[#f6f1df]">
              Explorer's Progress Journal
            </h2>
            <p className="text-sm text-[#9ec6d4] mt-0.5">
              Every round helps build calm listening and playful memory.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress dashboard"
            className="w-9 h-9 rounded-xl bg-[#142638] hover:bg-[#1c354d] flex items-center justify-center text-[#eef4f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-[#6ee7f2]/18 pb-4">
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Levels Completed</div>
            <div className="mt-1 text-2xl font-display font-bold text-[#f6f1df] tabular-nums">
              {progress.completedLevels.length}/4
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Rounds Played</div>
            <div className="mt-1 text-2xl font-display font-bold text-[#f6f1df] tabular-nums">
              {progress.totalRoundsPlayed}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Correct Responses</div>
            <div className="mt-1 text-2xl font-display font-bold text-[#6ee7f2] tabular-nums">
              {progress.totalCorrectResponses}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Avg Response</div>
            <div className="mt-1 text-2xl font-display font-bold text-[#f1c264] tabular-nums">
              {avgSeconds}
            </div>
          </div>
        </div>

        <div className="mt-4 py-2">
          <div className="flex items-center justify-between text-sm font-semibold text-[#f3efe0]">
            <span>Overall Accuracy</span>
            <span className="tabular-nums text-[#6ee7f2]">{accuracy}%</span>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-[#e6f6fa]/12 overflow-hidden">
            <div
              className="h-full bg-[#6ee7f2] rounded-full transition-all"
              style={{ width: `${accuracy}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#9ec6d4]">
            {progress.totalRoundsPlayed === 0
              ? 'Play your first round in the forest to begin recording your trail.'
              : accuracy >= 80
              ? 'Wonderful focus and steady listening across the enchanted forest.'
              : 'Every calm pause and try makes listening even stronger.'}
          </p>
        </div>

        <BotanicalDivider className="w-36 h-4 text-[#6ee7f2] mx-auto my-2" />

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ec6d4] mb-2">
            Forest Chapters
          </h3>
          <div className="divide-y divide-[#6ee7f2]/14">
            {LEVEL_ORDER.map((lvlId) => {
              const lvl = LEVELS[lvlId];
              const completed = progress.completedLevels.includes(lvlId);
              const best = progress.levelBestAccuracy[lvlId];
              return (
                <div
                  key={lvlId}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        completed ? 'text-[#6ee7f2]' : 'text-[#5b778a]/45'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f3efe0] truncate">
                        Level {lvlId}: {lvl.name}
                      </div>
                      <div className="text-xs text-[#9ec6d4]">{lvl.focusArea}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-[#f1c264] tabular-nums">
                      {typeof best === 'number' ? `${best}% best` : 'Not played yet'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#6ee7f2]/18 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#f0b494] bg-[#142638] hover:bg-[#1c354d] border border-[#6ee7f2]/22 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Saved Progress
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
