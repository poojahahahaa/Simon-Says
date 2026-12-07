import { Compass, Play, SlidersHorizontal } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { LevelId, ProgressStats } from '../types/game';
import { BotanicalDivider } from './GardenIcons';

interface TitleScreenProps {
  recommendedLevel: LevelId;
  progress: ProgressStats;
  onStartPlaying: (levelId: LevelId) => void;
  onOpenWorldMap: () => void;
  onOpenSettings: () => void;
  onOpenProgress: () => void;
  onOpenEducator: () => void;
}

export function TitleScreen({
  recommendedLevel,
  progress,
  onStartPlaying,
  onOpenWorldMap,
  onOpenSettings,
  onOpenProgress,
  onOpenEducator,
}: TitleScreenProps) {
  const hasPlayed = progress.totalRoundsPlayed > 0;
  const targetLevelName = LEVELS[recommendedLevel].name;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-5 sm:p-8">
      {/* Top atmospheric corner utility links */}
      <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-2 sm:gap-4">
        <div className="text-[11px] sm:text-xs text-[#cde8f2]/85 tracking-wide text-center sm:text-left [text-shadow:0_1px_8px_rgba(6,12,20,0.95)]">
          {progress.completedLevels.length > 0
            ? `${progress.completedLevels.length} of 4 Forest Chapters Explored`
            : 'An Enchanted First-Person Forest Adventure'}
        </div>

        <nav aria-label="Secondary menu" className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#eef4f8] hover:text-[#6ee7f2] underline-offset-4 hover:underline transition-colors cursor-pointer [text-shadow:0_1px_8px_rgba(6,12,20,0.95)]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6ee7f2]" />
            <span className="sm:hidden">Settings</span>
            <span className="hidden sm:inline">Settings &amp; Accessibility</span>
          </button>
          <span aria-hidden="true" className="text-[#6ee7f2]/45">
            ·
          </span>
          <button
            type="button"
            onClick={onOpenProgress}
            className="whitespace-nowrap text-[#eef4f8] hover:text-[#6ee7f2] underline-offset-4 hover:underline transition-colors cursor-pointer [text-shadow:0_1px_8px_rgba(6,12,20,0.95)]"
          >
            Progress
          </button>
          <span aria-hidden="true" className="text-[#6ee7f2]/45">
            ·
          </span>
          <button
            type="button"
            onClick={onOpenEducator}
            className="whitespace-nowrap text-[#eef4f8] hover:text-[#6ee7f2] underline-offset-4 hover:underline transition-colors cursor-pointer [text-shadow:0_1px_8px_rgba(6,12,20,0.95)]"
          >
            Educator
          </button>
        </nav>
      </div>

      {/* Upper negative-space game title centerpiece + CTA framing the 3D forest portal & hands below */}
      <div className="flex-1 flex flex-col items-center justify-start pt-4 sm:pt-7 pb-3">
        <div className="text-center max-w-xl mx-auto px-4">
          <h1
            className="font-display text-5xl sm:text-7xl font-bold tracking-wide text-[#f7f2e2] leading-none"
            style={{
              textShadow: '0 4px 28px rgba(6, 12, 22, 0.95), 0 0 22px rgba(110, 231, 242, 0.24)',
            }}
          >
            SIMON SAYS
          </h1>
          <BotanicalDivider className="w-44 h-4 text-[#6ee7f2] mx-auto my-2.5 drop-shadow" />
          <p
            className="text-sm sm:text-base text-[#dbeaf2] font-medium"
            style={{ textShadow: '0 2px 12px rgba(6, 12, 22, 0.96)' }}
          >
            Step into the starlit grove · {targetLevelName}
          </p>
        </div>

        {/* Floating primary action tucked smoothly under the title so the hands + orb shine below */}
        <div className="pointer-events-auto flex flex-col items-center gap-2 mt-5 sm:mt-6">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={() => onStartPlaying(recommendedLevel)}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-2.5 rounded-full bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/65 text-[#f7f9fb] font-display font-semibold text-lg shadow-[0_8px_24px_rgba(8,20,30,0.65)] transition-transform hover:scale-[1.02] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current text-[#f1c264]" />
              {hasPlayed ? 'Continue' : 'Enter the Forest'}
            </button>

            <button
              type="button"
              onClick={onOpenWorldMap}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#0b1622]/88 hover:bg-[#132538] border border-[#f1c264]/45 text-[#f3efe0] font-medium text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4 text-[#f1c264]" />
              World Map
            </button>
          </div>

          <p
            className="text-xs text-[#c7dce6]/90 text-center px-3"
            style={{ textShadow: '0 1px 6px rgba(6, 12, 20, 0.96)' }}
          >
            Look &amp; dwell or click to cast · WASD to step · Enter or Space to begin
          </p>
        </div>
      </div>
    </div>
  );
}
