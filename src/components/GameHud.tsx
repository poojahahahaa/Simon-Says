import { ChevronDown, ChevronUp, Music, Pause, RotateCcw, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { GARDEN_OBJECTS, GARDEN_OBJECT_ORDER, LEVELS } from '../game/levels';
import {
  DifficultyMode,
  GardenObjectId,
  InstructionMode,
  LevelId,
  RoundInstruction,
  RoundPhase,
} from '../types/game';
import { CornerVine, GardenObjectIcon } from './GardenIcons';

interface GameHudProps {
  levelId: LevelId;
  roundNumber: number;
  totalRounds: number;
  score: number;
  phase: RoundPhase;
  instruction: RoundInstruction | null;
  instructionMode: InstructionMode;
  difficulty: DifficultyMode;
  adaptiveOffset: number;
  currentStepIndex: number;
  sequencePreviewIndex: number | null;
  feedbackBanner: { tone: 'positive' | 'gentle'; text: string } | null;
  hoveredObject: GardenObjectId | null;
  focusedObject: GardenObjectId | null;
  muted: boolean;
  musicEnabled: boolean;
  gazeDwellEnabled: boolean;
  isPaused: boolean;
  timerFillRef: React.RefObject<HTMLDivElement | null>;
  dwellRingRef: React.RefObject<SVGCircleElement | null>;
  onSelectObject: (id: GardenObjectId) => void;
  onReplayAudio: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
}

const RETICLE_RADIUS = 18;
const RETICLE_CIRCUMFERENCE = 2 * Math.PI * RETICLE_RADIUS;

export function GameHud({
  levelId,
  roundNumber,
  totalRounds,
  score,
  phase,
  instruction,
  instructionMode,
  difficulty,
  adaptiveOffset,
  currentStepIndex,
  sequencePreviewIndex,
  feedbackBanner,
  hoveredObject,
  focusedObject,
  muted,
  musicEnabled,
  gazeDwellEnabled,
  isPaused,
  timerFillRef,
  dwellRingRef,
  onSelectObject,
  onReplayAudio,
  onToggleMute,
  onToggleMusic,
  onPause,
  onRestart,
  onOpenSettings,
}: GameHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const level = LEVELS[levelId];
  const showTextInstruction = instructionMode === 'text' || instructionMode === 'both';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* First-Person Center Gaze Reticle & Dwell Progress Ring */}
      {!isPaused && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
          aria-hidden="true"
        >
          <div className="relative w-11 h-11 flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
              <circle
                cx="22"
                cy="22"
                r={RETICLE_RADIUS}
                fill="none"
                stroke={hoveredObject ? 'rgba(110, 231, 242, 0.36)' : 'rgba(241, 194, 100, 0.16)'}
                strokeWidth="2"
              />
              <circle
                ref={dwellRingRef}
                cx="22"
                cy="22"
                r={RETICLE_RADIUS}
                fill="none"
                stroke="#6ee7f2"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={RETICLE_CIRCUMFERENCE}
                strokeDashoffset={RETICLE_CIRCUMFERENCE}
                style={{ opacity: 0, transition: 'opacity 120ms ease' }}
              />
            </svg>
            <span
              className={`absolute w-1.5 h-1.5 rounded-full transition-transform ${
                hoveredObject
                  ? 'bg-[#6ee7f2] scale-150 shadow-[0_0_8px_rgba(110,231,242,0.9)]'
                  : 'bg-[#f4e4b2]/80'
              }`}
            />
          </div>

          {hoveredObject && (
            <div className="mt-0.5 px-2.5 py-0.5 rounded-lg bg-[#0b1622]/85 border border-[#6ee7f2]/35 text-[11px] font-medium text-[#e4f9fc] whitespace-nowrap shadow-md">
              {GARDEN_OBJECTS[hoveredObject].shortLabel}
              {phase === 'awaiting_input' && (
                <span className="text-[#8adbe8] ml-1.5">
                  {gazeDwellEnabled ? '· Hold or Click' : '· Click'}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top perimeter minimal HUD */}
      <div className="flex flex-wrap md:flex-nowrap items-start justify-between gap-2.5 sm:gap-4">
        {/* Top-left: Chapter indicator & round progress */}
        <div className="pointer-events-auto bg-[#0b1622]/86 border border-[#6ee7f2]/24 rounded-xl px-3.5 py-2 min-w-[162px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f1c264]">
              Chapter {levelId}
            </span>
            <span className="text-xs font-medium text-[#9ec6d4] tabular-nums">
              {score} pts
            </span>
          </div>
          <div className="text-sm sm:text-base font-display font-semibold text-[#f3efe0] leading-tight mt-0.5">
            {level.name}
          </div>
          <div
            className="mt-1.5 flex items-center gap-1"
            aria-label={`Round ${roundNumber} of ${totalRounds}`}
          >
            {Array.from({ length: totalRounds }).map((_, idx) => {
              const r = idx + 1;
              const done = r < roundNumber;
              const current = r === roundNumber;
              return (
                <span
                  key={r}
                  className={`h-1.5 rounded-full transition-all ${
                    done
                      ? 'w-3.5 bg-[#6ee7f2]'
                      : current
                      ? 'w-4.5 bg-[#f1c264]'
                      : 'w-2 bg-[#e8f4f8]/20'
                  }`}
                />
              );
            })}
            <span className="ml-1 text-[11px] font-medium text-[#9ec6d4] tabular-nums">
              {roundNumber}/{totalRounds}
            </span>
          </div>
          {difficulty === 'adaptive' && (
            <p className="mt-1 text-[10px] text-[#8ab2c0]">
              Adaptive {adaptiveOffset > 0 ? '· Steadier' : adaptiveOffset < 0 ? '· Relaxed' : '· Balanced'}
            </p>
          )}
        </div>

        {/* Top-center: Slender readable instruction prompt without blocking the enchanted forest */}
        <div className="pointer-events-auto w-full order-last md:order-none md:flex-1 md:max-w-lg md:mx-auto">
          {instruction && (
            <div
              data-testid="instruction-banner"
              className="relative bg-[#0b1622]/88 border border-[#6ee7f2]/28 rounded-2xl px-4 sm:px-5 py-2.5 sm:py-3 text-center"
            >
              <CornerVine className="absolute top-1.5 left-1.5 w-3.5 h-3.5 pointer-events-none" />
              <CornerVine className="absolute top-1.5 right-1.5 w-3.5 h-3.5 scale-x-[-1] pointer-events-none" />

              <div className="flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#f1c264]">
                <span>
                  {phase === 'presenting_sequence'
                    ? 'Watch & Listen'
                    : phase === 'feedback'
                    ? 'Forest Reflection'
                    : instructionMode === 'audio'
                    ? 'Listen Carefully'
                    : 'Listen & Follow'}
                </span>
                {instruction.isSequence && phase === 'awaiting_input' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#7ae8f5]">
                      Step {Math.min(currentStepIndex + 1, instruction.targetSequence.length)} of{' '}
                      {instruction.targetSequence.length}
                    </span>
                  </>
                )}
              </div>

              <p className="mt-0.5 font-display text-lg sm:text-xl font-semibold text-[#f5f2e6] leading-snug">
                {showTextInstruction
                  ? instruction.text
                  : 'Listen to the spoken cue and look around the forest.'}
              </p>

              {instruction.isSequence && (
                <div className="mt-1.5 flex items-center justify-center gap-1.5">
                  {instruction.targetSequence.map((objId, idx) => {
                    const isPreviewing = phase === 'presenting_sequence' && sequencePreviewIndex === idx;
                    const isCompleted = phase === 'awaiting_input' && idx < currentStepIndex;
                    return (
                      <span
                        key={`${objId}-${idx}`}
                        className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold tabular-nums border transition-colors ${
                          isCompleted
                            ? 'bg-[#1a4d5c] text-[#e6fbff] border-[#6ee7f2]'
                            : isPreviewing
                            ? 'bg-[#f1c264] text-[#0c1622] border-[#ffe39c]'
                            : 'bg-[#112232] text-[#9ec6d4] border-[#6ee7f2]/25'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="mt-2 flex items-center gap-2.5">
                <div className="flex-1 h-1 rounded-full bg-[#e6f6fa]/12 overflow-hidden">
                  <div
                    ref={timerFillRef}
                    className="h-full bg-[#6ee7f2] rounded-full origin-left"
                    style={{ transform: 'scaleX(1)' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={onReplayAudio}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#122536] hover:bg-[#1a344b] text-[#eef5f8] text-[11px] font-medium border border-[#6ee7f2]/25 transition-colors cursor-pointer whitespace-nowrap"
                  aria-label="Hear instruction again"
                >
                  <Volume2 className="w-3 h-3 text-[#f1c264]" />
                  Repeat
                </button>
              </div>
            </div>
          )}

          {feedbackBanner && (
            <div
              data-testid="feedback-banner"
              className={`mt-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-center border ${
                feedbackBanner.tone === 'positive'
                  ? 'bg-[#102935]/92 text-[#d6f8fc] border-[#6ee7f2]/45'
                  : 'bg-[#261f1a]/92 text-[#f6e3be] border-[#f1c264]/45'
              }`}
            >
              {feedbackBanner.text}
            </div>
          )}
        </div>

        {/* Top-right: Compact utility icons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMusic();
            }}
            aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
            title={musicEnabled ? 'Music On' : 'Music Off'}
            className={`w-9 h-9 rounded-xl bg-[#0b1622]/86 hover:bg-[#15283a] border border-[#6ee7f2]/25 flex items-center justify-center transition-colors cursor-pointer ${
              musicEnabled ? 'text-[#6ee7f2]' : 'text-[#738a98]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            className="w-9 h-9 rounded-xl bg-[#0b1622]/86 hover:bg-[#15283a] border border-[#6ee7f2]/25 flex items-center justify-center text-[#f3efe0] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#e88a68]" /> : <Volume2 className="w-4 h-4 text-[#f1c264]" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Open settings"
            title="Settings"
            className="w-9 h-9 rounded-xl bg-[#0b1622]/86 hover:bg-[#15283a] border border-[#6ee7f2]/25 flex items-center justify-center text-[#f3efe0] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#6ee7f2]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart chapter (R)"
            title="Restart (R)"
            className="w-9 h-9 rounded-xl bg-[#0b1622]/86 hover:bg-[#15283a] border border-[#6ee7f2]/25 flex items-center justify-center text-[#f3efe0] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#f1c264]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game (P or Escape)"
            title="Pause (P)"
            className="w-9 h-9 rounded-xl bg-[#0b1622]/86 hover:bg-[#15283a] border border-[#6ee7f2]/25 flex items-center justify-center text-[#f3efe0] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#f1c264]" />
          </button>
        </div>
      </div>

      {/* Bottom-center: Compact slender midnight-teal object bar */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0b1622]/82 hover:bg-[#142738] border border-[#6ee7f2]/22 text-[10px] text-[#a7cad6] cursor-pointer"
          aria-expanded={!dockCollapsed}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3 text-[#6ee7f2]" />
              Show Friends (1–5)
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3 text-[#6ee7f2]" />
              Hide Bar · Look to Aim, Hold/Click or 1–5
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 bg-[#0b1622]/86 border border-[#6ee7f2]/24 rounded-2xl p-1"
            role="group"
            aria-label="Garden objects"
          >
            {GARDEN_OBJECT_ORDER.map((id) => {
              const meta = GARDEN_OBJECTS[id];
              const isHighlighted = focusedObject === id || hoveredObject === id;
              const disabled = phase !== 'awaiting_input';
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectObject(id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-default ${
                    isHighlighted
                      ? 'bg-[#194b5a] text-[#effbfe] border-[#6ee7f2]/70'
                      : 'bg-[#112130] hover:bg-[#182e42] text-[#dce8ee] border-[#6ee7f2]/18'
                  }`}
                  aria-label={`Select ${meta.label} (Key ${meta.keyNumber})`}
                >
                  <GardenObjectIcon id={id} className="w-3.5 h-3.5 shrink-0" />
                  <span>{meta.shortLabel}</span>
                  <span
                    className={`text-[10px] font-semibold tabular-nums px-1 py-0.5 rounded ${
                      isHighlighted ? 'bg-[#0a1824]/55 text-[#6ee7f2]' : 'bg-[#0a1824]/55 text-[#9ec6d4]'
                    }`}
                  >
                    {meta.keyNumber}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
