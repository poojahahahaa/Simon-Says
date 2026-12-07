import { X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { computeAccuracyPercentage, computeAverageResponseMs } from '../game/rules';
import { SessionSummary } from '../types/game';
import { BotanicalDivider } from './GardenIcons';

interface EducatorModalProps {
  session: SessionSummary;
  onClose: () => void;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function EducatorModal({ session, onClose }: EducatorModalProps) {
  const elapsedMs = Date.now() - session.sessionStartedAt;
  const accuracy = computeAccuracyPercentage(session.correctCount, session.roundsPlayed);
  const avgMs = computeAverageResponseMs(session.responseTimesMs);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060d15]/76"
      role="dialog"
      aria-modal="true"
      aria-labelledby="educator-title"
    >
      <div className="w-full max-w-xl bg-[#0d1a28] border border-[#6ee7f2]/32 rounded-2xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-[#eef4f8]">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#6ee7f2]/18">
          <div>
            <h2 id="educator-title" className="font-display text-2xl font-bold text-[#f6f1df]">
              Parent & Educator Session Summary
            </h2>
            <p className="text-sm text-[#9ec6d4] mt-0.5">
              Informative overview of today's playful cognitive session (non-clinical).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session summary"
            className="w-9 h-9 rounded-xl bg-[#142638] hover:bg-[#1c354d] flex items-center justify-center text-[#eef4f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4 border-b border-[#6ee7f2]/18 pb-4">
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Session Duration</div>
            <div className="mt-1 text-xl font-display font-bold text-[#f6f1df] tabular-nums">
              {formatDuration(elapsedMs)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Levels Attempted</div>
            <div className="mt-1 text-xl font-display font-bold text-[#f6f1df] tabular-nums">
              {session.levelsAttempted.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#9ec6d4]">Challenges Completed</div>
            <div className="mt-1 text-xl font-display font-bold text-[#6ee7f2] tabular-nums">
              {session.challengesCompleted}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-b border-[#6ee7f2]/18 pb-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ec6d4]">
            Session Performance Summary
          </h3>
          <div className="grid grid-cols-2 gap-y-2 text-sm">
            <span className="text-[#9ec6d4]">Rounds completed</span>
            <span className="font-semibold text-[#f3efe0] text-right tabular-nums">
              {session.roundsPlayed}
            </span>
            <span className="text-[#9ec6d4]">Session accuracy</span>
            <span className="font-semibold text-[#6ee7f2] text-right tabular-nums">
              {session.roundsPlayed > 0 ? `${accuracy}%` : '—'}
            </span>
            <span className="text-[#9ec6d4]">Calm pause wins (no "Simon says")</span>
            <span className="font-semibold text-[#f3efe0] text-right tabular-nums">
              {session.inhibitSuccessCount}
            </span>
            <span className="text-[#9ec6d4]">Sequence trails recalled</span>
            <span className="font-semibold text-[#f3efe0] text-right tabular-nums">
              {session.sequenceSuccessCount}
            </span>
            <span className="text-[#9ec6d4]">Average response time</span>
            <span className="font-semibold text-[#f1c264] text-right tabular-nums">
              {avgMs > 0 ? `${(avgMs / 1000).toFixed(1)}s` : '—'}
            </span>
          </div>
          {session.levelsAttempted.length > 0 && (
            <div className="pt-2 text-xs text-[#9ec6d4]">
              Chapters visited:{' '}
              <span className="font-semibold text-[#f3efe0]">
                {session.levelsAttempted.map((id) => LEVELS[id].name).join(' · ')}
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ec6d4]">
            Settings Used During Session
          </h3>
          <div className="grid grid-cols-2 gap-y-1.5 text-sm">
            <span className="text-[#9ec6d4]">Sound intensity</span>
            <span className="font-medium text-[#f3efe0] text-right tabular-nums">
              {session.settingsSnapshot.muted
                ? 'Muted'
                : `${session.settingsSnapshot.soundIntensity}%`}
            </span>
            <span className="text-[#9ec6d4]">Gaze dwell selection</span>
            <span className="font-medium text-[#6ee7f2] text-right">
              {session.settingsSnapshot.gazeDwellEnabled
                ? `${(session.settingsSnapshot.gazeDwellMs / 1000).toFixed(2)}s`
                : 'Click Only'}
            </span>
            <span className="text-[#9ec6d4]">Visual intensity</span>
            <span className="font-medium text-[#f3efe0] text-right capitalize">
              {session.settingsSnapshot.visualIntensity}
            </span>
            <span className="text-[#9ec6d4]">Difficulty mode</span>
            <span className="font-medium text-[#f3efe0] text-right capitalize">
              {session.settingsSnapshot.difficulty}
            </span>
            <span className="text-[#9ec6d4]">Instruction presentation</span>
            <span className="font-medium text-[#f3efe0] text-right capitalize">
              {session.settingsSnapshot.instructionMode === 'both'
                ? 'Audio & Text'
                : session.settingsSnapshot.instructionMode}
            </span>
          </div>
        </div>

        <BotanicalDivider className="w-36 h-4 text-[#6ee7f2] mx-auto my-4" />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] text-sm font-semibold cursor-pointer"
          >
            Back to Forest
          </button>
        </div>
      </div>
    </div>
  );
}
