import { ArrowLeft, Check, Lock, Play, Unlock } from 'lucide-react';
import worldMapForestImg from '../assets/images/world_map_forest_1796676918657.jpg';
import { LEVELS, LEVEL_ORDER } from '../game/levels';
import { isLevelUnlocked } from '../game/rules';
import { LevelId, ProgressStats } from '../types/game';
import { BotanicalDivider, ChapterSymbolSvg, ExplorerPinSvg } from './GardenIcons';

interface WorldMapScreenProps {
  selectedLevel: LevelId;
  progress: ProgressStats;
  unlockAllLevels: boolean;
  onToggleUnlockAll: () => void;
  onSelectLevel: (levelId: LevelId) => void;
  onEnterLevel: (levelId: LevelId) => void;
  onBackToTitle: () => void;
}

interface MapCoordinate {
  xPct: number;
  yPct: number;
  explorerOffsetXPct: number;
  explorerOffsetYPct: number;
}

const MAP_LOCATIONS: Record<LevelId, MapCoordinate> = {
  1: { xPct: 24, yPct: 71, explorerOffsetXPct: -6, explorerOffsetYPct: -4 },
  2: { xPct: 35, yPct: 37, explorerOffsetXPct: -6, explorerOffsetYPct: 2 },
  3: { xPct: 64, yPct: 61, explorerOffsetXPct: -6, explorerOffsetYPct: -2 },
  4: { xPct: 83, yPct: 29, explorerOffsetXPct: -6, explorerOffsetYPct: 2 },
};

export function WorldMapScreen({
  selectedLevel,
  progress,
  unlockAllLevels,
  onToggleUnlockAll,
  onSelectLevel,
  onEnterLevel,
  onBackToTitle,
}: WorldMapScreenProps) {
  const selectedMeta = LEVELS[selectedLevel];
  const selectedUnlocked = isLevelUnlocked(
    selectedLevel,
    progress.completedLevels,
    unlockAllLevels
  );
  const selectedCompleted = progress.completedLevels.includes(selectedLevel);
  const selectedBest = progress.levelBestAccuracy[selectedLevel];
  const activeCoord = MAP_LOCATIONS[selectedLevel];
  const prevLevelName = selectedLevel > 1 ? LEVELS[(selectedLevel - 1) as LevelId].name : '';

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-6 bg-[#08121c]/92"
      role="region"
      aria-label="Enchanted Forest World Map"
    >
      {/* Top perimeter navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 max-w-6xl w-full mx-auto">
        <button
          type="button"
          onClick={onBackToTitle}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0e1c2b] hover:bg-[#162b40] border border-[#6ee7f2]/32 text-sm font-medium text-[#eef4f8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#6ee7f2]" />
          Title Screen
        </button>

        <div className="text-center">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f6f1df] tracking-wide">
            Enchanted Forest Map
          </h2>
          <p className="text-xs text-[#9ec6d4]">
            Choose a clearing along the starlit trail · Arrow keys or click to travel
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleUnlockAll}
          aria-pressed={unlockAllLevels}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
            unlockAllLevels
              ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/60'
              : 'bg-[#0e1c2b] hover:bg-[#162b40] text-[#cbe0ea] border-[#6ee7f2]/25'
          }`}
        >
          {unlockAllLevels ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {unlockAllLevels ? 'All Chapters Open' : 'Unlock All Chapters'}
        </button>
      </div>

      {/* Central Illustrated Cartography Canvas */}
      <div className="relative flex-1 my-3 max-w-6xl w-full mx-auto min-h-[280px] rounded-2xl overflow-hidden border border-[#6ee7f2]/32 shadow-2xl bg-[#0d1c29]">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 25% 70%, #19454e 0%, #112a38 48%, #0a1622 100%)',
          }}
        />
        <img
          src={worldMapForestImg}
          alt="Illustrated map of the Enchanted Forest showing First Garden, Firefly Trail, Quiet Grove, and Floating Isles"
          className="absolute inset-0 w-full h-full object-cover select-none opacity-85"
        />
        {/* Midnight twilight wash + vignette to match the enchanted forest palette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(12,34,48,0.22) 35%, rgba(8,18,28,0.78) 100%)',
          }}
        />

        {/* Luminous Dotted Trail SVG connecting the 4 destinations */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M 24 71 Q 26 52, 35 37 Q 49 46, 64 61 Q 77 48, 83 29"
            fill="none"
            stroke="#76ecff"
            strokeOpacity="0.65"
            strokeWidth="0.55"
            strokeDasharray="1.4 1.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Animated Marker gliding to the selected destination */}
        <div
          className="absolute pointer-events-none z-20 transition-all duration-500 ease-out"
          style={{
            left: `${activeCoord.xPct + activeCoord.explorerOffsetXPct}%`,
            top: `${activeCoord.yPct + activeCoord.explorerOffsetYPct}%`,
            transform: 'translate(-50%, -65%)',
          }}
          aria-hidden="true"
        >
          <ExplorerPinSvg className="w-11 h-12 sm:w-14 sm:h-16 drop-shadow-[0_6px_12px_rgba(0,0,0,0.72)]" />
        </div>

        {/* Interactive Map Destination Nodes */}
        {LEVEL_ORDER.map((id) => {
          const lvl = LEVELS[id];
          const coord = MAP_LOCATIONS[id];
          const isSelected = selectedLevel === id;
          const isCompleted = progress.completedLevels.includes(id);
          const unlocked = isLevelUnlocked(id, progress.completedLevels, unlockAllLevels);

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectLevel(id)}
              onDoubleClick={() => {
                if (unlocked) onEnterLevel(id);
              }}
              aria-pressed={isSelected}
              aria-label={`Chapter ${id}: ${lvl.name}, ${lvl.focusArea}${
                isCompleted ? ', completed' : unlocked ? ', available' : ', locked'
              }`}
              className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none"
              style={{ left: `${coord.xPct}%`, top: `${coord.yPct}%` }}
            >
              <div
                className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center border-2 transition-transform ${
                  isSelected
                    ? 'scale-110 bg-[#153948] border-[#6ee7f2] shadow-[0_0_24px_rgba(110,231,242,0.6)]'
                    : unlocked
                    ? 'bg-[#0e202e]/95 border-[#f1c264]/70 group-hover:scale-105 group-hover:border-[#6ee7f2]'
                    : 'bg-[#0e1822]/90 border-[#687e8a]/55 opacity-85 group-hover:opacity-100'
                }`}
              >
                {unlocked ? (
                  <ChapterSymbolSvg levelId={id} className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : (
                  <Lock className="w-5 h-5 text-[#9eb6c4]" />
                )}

                {isCompleted && (
                  <span
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#1f6270] border border-[#b6f7ff] flex items-center justify-center"
                    title="Completed"
                  >
                    <Check className="w-3 h-3 text-[#eefbfe]" />
                  </span>
                )}
              </div>

              <div
                className={`mt-1.5 px-2.5 py-1 rounded-lg border text-center transition-colors ${
                  isSelected
                    ? 'bg-[#0c1a27]/95 border-[#6ee7f2]/80 text-[#f3f9fc]'
                    : 'bg-[#0c1824]/88 border-[#6ee7f2]/25 text-[#d9eaf2]'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#f1c264] leading-none">
                  {id}. {isCompleted ? 'Completed' : unlocked ? 'Open' : 'Locked'}
                </div>
                <div className="text-xs sm:text-sm font-display font-semibold whitespace-nowrap mt-0.5 leading-tight">
                  {lvl.name}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Destination Footer */}
      <div className="max-w-4xl w-full mx-auto bg-[#0c1926]/95 border border-[#6ee7f2]/32 rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#f1c264]">
            <span>Chapter {selectedLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedMeta.focusArea}</span>
            {selectedCompleted && typeof selectedBest === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#6ee7f2] tabular-nums">Best {selectedBest}%</span>
              </>
            )}
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f6f1df] mt-0.5">
            {selectedMeta.name}
          </h3>
          <BotanicalDivider className="w-28 h-3 text-[#6ee7f2]/75 my-1" />
          <p className="text-sm text-[#c7dce6] leading-snug">
            {selectedUnlocked
              ? selectedMeta.description
              : `Complete ${prevLevelName} first to open this forest trail — or toggle "Unlock All Chapters" above.`}
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            data-start="true"
            disabled={!selectedUnlocked}
            onClick={() => onEnterLevel(selectedLevel)}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#194b5b] hover:bg-[#226174] disabled:bg-[#192836] disabled:text-[#7f96a6] disabled:border-[#5b7485]/30 border border-[#6ee7f2]/60 text-[#f5f9fb] font-display font-semibold text-base transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {selectedUnlocked ? (
              <>
                <Play className="w-4 h-4 fill-current text-[#f1c264]" />
                Enter Chapter
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Locked
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
