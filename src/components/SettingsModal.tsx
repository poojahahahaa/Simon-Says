import { Eye, Music, Smartphone, Volume2, X } from 'lucide-react';
import { detectHapticCapabilities } from '../audio/haptics';
import {
  DifficultyMode,
  GameSettings,
  InstructionMode,
  VisualIntensity,
} from '../types/game';
import { BotanicalDivider } from './GardenIcons';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onTestAudio: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onChange,
  onTestAudio,
  onClose,
}: SettingsModalProps) {
  const hapticsInfo = detectHapticCapabilities();

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060d15]/78"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-lg bg-[#0d1a28] border border-[#6ee7f2]/32 rounded-2xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-[#eef4f8]">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#6ee7f2]/18">
          <div>
            <h2 id="settings-title" className="font-display text-2xl font-bold text-[#f6f1df]">
              Forest Settings & Accessibility
            </h2>
            <p className="text-sm text-[#9ec6d4] mt-0.5">
              Customize audio, music, gaze dwell timing, gentle motion, and haptics.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-xl bg-[#142638] hover:bg-[#1c354d] flex items-center justify-center text-[#eef4f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* 1. Master Volume + Mute */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="master-slider" className="text-sm font-semibold text-[#f3efe0]">
                Master Volume
              </label>
              <span className="text-sm font-medium text-[#9ec6d4] tabular-nums">
                {settings.muted ? 'Muted' : `${settings.masterVolume}%`}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="master-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.muted ? 0 : settings.masterVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    ...settings,
                    masterVolume: val,
                    muted: val === 0,
                  });
                }}
                className="garden-slider flex-1"
              />
              <button
                type="button"
                onClick={() => update('muted', !settings.muted)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  settings.muted
                    ? 'bg-[#7a372a] text-[#fff2ec] border-[#d67b5d]'
                    : 'bg-[#142638] text-[#eef4f8] border-[#6ee7f2]/25'
                }`}
              >
                {settings.muted ? 'Unmute All' : 'Mute All'}
              </button>
            </div>
          </div>

          {/* 2. Sound Effects & Background Music */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#6ee7f2]/14">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sound-slider" className="text-xs font-semibold text-[#f3efe0]">
                  Sound Effects & Wind
                </label>
                <span className="text-xs font-medium text-[#9ec6d4] tabular-nums">
                  {settings.soundIntensity}%
                </span>
              </div>
              <input
                id="sound-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.soundIntensity}
                onChange={(e) => update('soundIntensity', Number(e.target.value))}
                className="garden-slider w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="music-slider" className="text-xs font-semibold text-[#f3efe0]">
                  Forest Music
                </label>
                <button
                  type="button"
                  onClick={() => update('musicEnabled', !settings.musicEnabled)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                    settings.musicEnabled
                      ? 'bg-[#194b5b] text-[#e6fbff] border border-[#6ee7f2]/45'
                      : 'bg-[#142638] text-[#8ca8b8]'
                  }`}
                >
                  <Music className="w-3 h-3" />
                  {settings.musicEnabled ? `${settings.musicIntensity}%` : 'Off'}
                </button>
              </div>
              <input
                id="music-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!settings.musicEnabled}
                value={settings.musicIntensity}
                onChange={(e) => update('musicIntensity', Number(e.target.value))}
                className="garden-slider w-full disabled:opacity-45"
              />
            </div>
          </div>

          {/* 3. First-Person Gaze Dwell Selection */}
          <div className="pt-2 border-t border-[#6ee7f2]/14 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#f3efe0] flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-[#6ee7f2]" />
                  Gaze Dwell Selection
                </div>
                <p className="text-xs text-[#9ec6d4]">
                  Hold center reticle steady on a forest friend to select hands-free.
                </p>
              </div>
              <button
                type="button"
                onClick={() => update('gazeDwellEnabled', !settings.gazeDwellEnabled)}
                aria-pressed={settings.gazeDwellEnabled}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  settings.gazeDwellEnabled
                    ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/60'
                    : 'bg-[#142638] text-[#c7dce6] border-[#6ee7f2]/25'
                }`}
              >
                {settings.gazeDwellEnabled ? 'Enabled' : 'Click Only'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="dwell-slider" className="text-xs font-semibold text-[#d4e7f0]">
                  Dwell Hold Time
                </label>
                <span className="text-xs font-medium text-[#6ee7f2] tabular-nums">
                  {(settings.gazeDwellMs / 1000).toFixed(2)}s
                </span>
              </div>
              <input
                id="dwell-slider"
                type="range"
                min={600}
                max={1600}
                step={50}
                disabled={!settings.gazeDwellEnabled}
                value={settings.gazeDwellMs}
                onChange={(e) => update('gazeDwellMs', Number(e.target.value))}
                className="garden-slider w-full disabled:opacity-45"
              />
            </div>
          </div>

          {/* 4. Visual Intensity */}
          <div>
            <p className="text-sm font-semibold text-[#f3efe0] mb-2">Visual Intensity</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'calm', label: 'Calm', hint: 'Soft glow, still leaves' },
                  { id: 'balanced', label: 'Balanced', hint: 'Gentle forest breeze' },
                  { id: 'lively', label: 'Lively', hint: 'More glowing fireflies' },
                ] as Array<{ id: VisualIntensity; label: string; hint: string }>
              ).map((opt) => {
                const active = settings.visualIntensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('visualIntensity', opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/65'
                        : 'bg-[#122233] hover:bg-[#182d42] text-[#eef4f8] border-[#6ee7f2]/20'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className={`text-[11px] mt-0.5 ${active ? 'text-[#c9f4fb]' : 'text-[#9ec6d4]'}`}>
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Game Difficulty */}
          <div>
            <p className="text-sm font-semibold text-[#f3efe0] mb-2">Game Difficulty</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'gentle', label: 'Gentle', hint: 'Extra listening time' },
                  { id: 'balanced', label: 'Balanced', hint: 'Steady forest pace' },
                  { id: 'adaptive', label: 'Adaptive', hint: 'Adjusts smoothly with play' },
                ] as Array<{ id: DifficultyMode; label: string; hint: string }>
              ).map((opt) => {
                const active = settings.difficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('difficulty', opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/65'
                        : 'bg-[#122233] hover:bg-[#182d42] text-[#eef4f8] border-[#6ee7f2]/20'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className={`text-[11px] mt-0.5 ${active ? 'text-[#c9f4fb]' : 'text-[#9ec6d4]'}`}>
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Instruction Presentation */}
          <div>
            <p className="text-sm font-semibold text-[#f3efe0] mb-2">Instruction Presentation</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'audio', label: 'Audio Only', hint: 'Spoken cues & chimes' },
                  { id: 'text', label: 'Text Only', hint: 'Clear written prompts' },
                  { id: 'both', label: 'Audio & Text', hint: 'Spoken + written together' },
                ] as Array<{ id: InstructionMode; label: string; hint: string }>
              ).map((opt) => {
                const active = settings.instructionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('instructionMode', opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/65'
                        : 'bg-[#122233] hover:bg-[#182d42] text-[#eef4f8] border-[#6ee7f2]/20'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className={`text-[11px] mt-0.5 ${active ? 'text-[#c9f4fb]' : 'text-[#9ec6d4]'}`}>
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Truthful Haptics & Chapter Access */}
          <div className="pt-2 border-t border-[#6ee7f2]/14 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#f3efe0] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#f1c264]" />
                  Gentle Haptic Vibration
                </div>
                <p className="text-xs text-[#9ec6d4]">
                  {hapticsInfo.anySupported
                    ? 'Device or gamepad vibration supported when enabled.'
                    : 'Not supported on this browser or desktop device.'}
                </p>
              </div>
              <button
                type="button"
                disabled={!hapticsInfo.anySupported}
                onClick={() => update('hapticsEnabled', !settings.hapticsEnabled)}
                aria-pressed={settings.hapticsEnabled && hapticsInfo.anySupported}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                  settings.hapticsEnabled && hapticsInfo.anySupported
                    ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/60'
                    : 'bg-[#142638] text-[#c7dce6] border-[#6ee7f2]/25'
                }`}
              >
                {!hapticsInfo.anySupported
                  ? 'Unavailable'
                  : settings.hapticsEnabled
                  ? 'Enabled'
                  : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#f3efe0]">
                  Unlock All Forest Chapters
                </div>
                <p className="text-xs text-[#9ec6d4]">
                  Allows jumping directly to any chapter on the World Map.
                </p>
              </div>
              <button
                type="button"
                onClick={() => update('unlockAllLevels', !settings.unlockAllLevels)}
                aria-pressed={settings.unlockAllLevels}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  settings.unlockAllLevels
                    ? 'bg-[#194b5b] text-[#effbfe] border-[#6ee7f2]/60'
                    : 'bg-[#142638] text-[#c7dce6] border-[#6ee7f2]/25'
                }`}
              >
                {settings.unlockAllLevels ? 'Unlocked' : 'Sequential'}
              </button>
            </div>
          </div>
        </div>

        <BotanicalDivider className="w-36 h-4 text-[#6ee7f2] mx-auto mt-5 mb-3" />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onTestAudio}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#142638] hover:bg-[#1c354d] text-[#eef4f8] text-sm font-medium border border-[#6ee7f2]/25 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[#f1c264]" />
            Test Voice & Chime
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-[#194b5b] hover:bg-[#226174] border border-[#6ee7f2]/55 text-[#effbfe] text-sm font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
