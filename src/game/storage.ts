import { GameSettings, LevelId, ProgressStats } from '../types/game';

const SETTINGS_KEY = 'simon_says_garden_settings_v2';
const PROGRESS_KEY = 'simon_says_garden_progress_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 85,
  soundIntensity: 75,
  musicIntensity: 55,
  musicEnabled: true,
  muted: false,
  hapticsEnabled: true,
  unlockAllLevels: false,
  gazeDwellEnabled: true,
  gazeDwellMs: 950,
  visualIntensity: 'balanced',
  difficulty: 'adaptive',
  instructionMode: 'both',
};

export const DEFAULT_PROGRESS: ProgressStats = {
  completedLevels: [],
  totalRoundsPlayed: 0,
  totalCorrectResponses: 0,
  responseTimesMs: [],
  levelBestAccuracy: {},
};

function clampPercent(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function loadSettings(): GameSettings {
  try {
    const raw =
      window.localStorage.getItem(SETTINGS_KEY) ??
      window.localStorage.getItem('simon_says_garden_settings_v1');
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      masterVolume: clampPercent(parsed.masterVolume, DEFAULT_SETTINGS.masterVolume),
      soundIntensity: clampPercent(parsed.soundIntensity, DEFAULT_SETTINGS.soundIntensity),
      musicIntensity: clampPercent(parsed.musicIntensity, DEFAULT_SETTINGS.musicIntensity),
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_SETTINGS.hapticsEnabled,
      unlockAllLevels:
        typeof parsed.unlockAllLevels === 'boolean'
          ? parsed.unlockAllLevels
          : DEFAULT_SETTINGS.unlockAllLevels,
      gazeDwellEnabled:
        typeof parsed.gazeDwellEnabled === 'boolean'
          ? parsed.gazeDwellEnabled
          : DEFAULT_SETTINGS.gazeDwellEnabled,
      gazeDwellMs:
        typeof parsed.gazeDwellMs === 'number' && !Number.isNaN(parsed.gazeDwellMs)
          ? Math.max(600, Math.min(1600, Math.round(parsed.gazeDwellMs)))
          : DEFAULT_SETTINGS.gazeDwellMs,
      visualIntensity:
        parsed.visualIntensity === 'calm' ||
        parsed.visualIntensity === 'balanced' ||
        parsed.visualIntensity === 'lively'
          ? parsed.visualIntensity
          : DEFAULT_SETTINGS.visualIntensity,
      difficulty:
        parsed.difficulty === 'gentle' ||
        parsed.difficulty === 'balanced' ||
        parsed.difficulty === 'adaptive'
          ? parsed.difficulty
          : DEFAULT_SETTINGS.difficulty,
      instructionMode:
        parsed.instructionMode === 'audio' ||
        parsed.instructionMode === 'text' ||
        parsed.instructionMode === 'both'
          ? parsed.instructionMode
          : DEFAULT_SETTINGS.instructionMode,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadProgress(): ProgressStats {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressStats>;
    return {
      completedLevels: Array.isArray(parsed.completedLevels)
        ? (parsed.completedLevels.filter((v): v is LevelId => [1, 2, 3, 4].includes(v)) as LevelId[])
        : [],
      totalRoundsPlayed:
        typeof parsed.totalRoundsPlayed === 'number' ? parsed.totalRoundsPlayed : 0,
      totalCorrectResponses:
        typeof parsed.totalCorrectResponses === 'number' ? parsed.totalCorrectResponses : 0,
      responseTimesMs: Array.isArray(parsed.responseTimesMs)
        ? parsed.responseTimesMs.filter((n): n is number => typeof n === 'number').slice(-100)
        : [],
      levelBestAccuracy:
        parsed.levelBestAccuracy && typeof parsed.levelBestAccuracy === 'object'
          ? parsed.levelBestAccuracy
          : {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressStats): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetProgress(): ProgressStats {
  const clean = { ...DEFAULT_PROGRESS };
  saveProgress(clean);
  return clean;
}
