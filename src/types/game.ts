export type GardenObjectId = 'flower' | 'firefly' | 'mushroom' | 'fountain' | 'leaf';

export type LevelId = 1 | 2 | 3 | 4;

export type DifficultyMode = 'gentle' | 'balanced' | 'adaptive';

export type VisualIntensity = 'calm' | 'balanced' | 'lively';

export type InstructionMode = 'audio' | 'text' | 'both';

export type GameScreenState =
  | 'title'
  | 'map'
  | 'playing'
  | 'paused'
  | 'level_complete'
  | 'gameover';

export type RoundPhase =
  | 'intro'
  | 'presenting_sequence'
  | 'awaiting_input'
  | 'feedback'
  | 'complete';

export interface GameSettings {
  masterVolume: number; // 0 to 100
  soundIntensity: number; // 0 to 100 (sound effects & cues)
  musicIntensity: number; // 0 to 100 (optional background forest music)
  musicEnabled: boolean;
  muted: boolean;
  hapticsEnabled: boolean;
  unlockAllLevels: boolean;
  gazeDwellEnabled: boolean;
  gazeDwellMs: number; // 600 to 1600 ms
  visualIntensity: VisualIntensity;
  difficulty: DifficultyMode;
  instructionMode: InstructionMode;
}

export interface GardenObjectMeta {
  id: GardenObjectId;
  keyNumber: number;
  label: string;
  shortLabel: string;
  verbs: string[];
  accentHex: string;
  description: string;
}

export interface LevelDefinition {
  id: LevelId;
  name: string;
  subtitle: string;
  focusArea: string;
  description: string;
  totalRounds: number;
  baseResponseTimeMs: number;
  baseStepGapMs: number;
  minSequenceLength: number;
  maxSequenceLength: number;
  invalidCommandChance: number;
  availableObjects: GardenObjectId[];
}

export interface RoundInstruction {
  id: string;
  levelId: LevelId;
  roundNumber: number;
  isSimonSays: boolean;
  isSequence: boolean;
  targetSequence: GardenObjectId[];
  text: string;
  spokenText: string;
  responseWindowMs: number;
  stepPreviewMs: number;
}

export interface RoundOutcome {
  levelId: LevelId;
  roundNumber: number;
  isSimonSays: boolean;
  isSequence: boolean;
  correct: boolean;
  outcomeType:
    | 'correct_action'
    | 'correct_wait'
    | 'wrong_object'
    | 'acted_without_simon'
    | 'missed_prompt';
  responseTimeMs: number | null;
  timestamp: number;
}

export interface AdaptiveState {
  levelOffset: number; // -2 (gentler) to +2 (more challenging)
  extraTimeMs: number;
  sequenceBonus: number; // 0 or 1
  invalidChanceDelta: number;
  activeObjectCount: number; // 3 to 5
  consecutiveCorrect: number;
  consecutiveNeedsSupport: number;
}

export interface ProgressStats {
  completedLevels: LevelId[];
  totalRoundsPlayed: number;
  totalCorrectResponses: number;
  responseTimesMs: number[];
  levelBestAccuracy: Partial<Record<LevelId, number>>;
}

export interface SessionSummary {
  sessionStartedAt: number;
  levelsAttempted: LevelId[];
  challengesCompleted: number;
  roundsPlayed: number;
  correctCount: number;
  inhibitSuccessCount: number;
  sequenceSuccessCount: number;
  responseTimesMs: number[];
  settingsSnapshot: GameSettings;
}
