import {
  AdaptiveState,
  DifficultyMode,
  GardenObjectId,
  LevelId,
  RoundInstruction,
  RoundOutcome,
} from '../types/game';
import { GARDEN_OBJECTS, GARDEN_OBJECT_ORDER, LEVELS } from './levels';

export function createInitialAdaptiveState(): AdaptiveState {
  return {
    levelOffset: 0,
    extraTimeMs: 0,
    sequenceBonus: 0,
    invalidChanceDelta: 0,
    activeObjectCount: 5,
    consecutiveCorrect: 0,
    consecutiveNeedsSupport: 0,
  };
}

function pickRandom<T>(items: T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function capitalizeFirst(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getDifficultyModifiers(difficulty: DifficultyMode, adaptive: AdaptiveState) {
  if (difficulty === 'gentle') {
    return {
      timeMultiplier: 1.35,
      stepDurationMs: 1350,
      sequenceDelta: -1,
      invalidDelta: -0.1,
      objectPoolCount: 4,
    };
  }
  if (difficulty === 'balanced') {
    return {
      timeMultiplier: 1.0,
      stepDurationMs: 1050,
      sequenceDelta: 0,
      invalidDelta: 0,
      objectPoolCount: 5,
    };
  }
  // Adaptive mode combines subtle adjustments
  return {
    timeMultiplier: Math.max(0.8, 1.0 + adaptive.extraTimeMs / 10000),
    stepDurationMs: Math.max(800, 1050 - adaptive.levelOffset * 90),
    sequenceDelta: adaptive.sequenceBonus,
    invalidDelta: adaptive.invalidChanceDelta,
    objectPoolCount: adaptive.activeObjectCount,
  };
}

export function buildRoundInstruction(
  levelId: LevelId,
  roundNumber: number,
  adaptive: AdaptiveState,
  difficulty: DifficultyMode,
  rng: () => number = Math.random
): RoundInstruction {
  const level = LEVELS[levelId];
  const mods = getDifficultyModifiers(difficulty, adaptive);

  const poolSize = Math.max(
    3,
    Math.min(GARDEN_OBJECT_ORDER.length, mods.objectPoolCount)
  );
  const pool = level.availableObjects.slice(0, poolSize);

  // Determine whether this round is a valid "Simon says" instruction
  let isSimonSays = true;
  if (levelId === 1) {
    // Round 1 & 2 are always valid to build confidence; later rounds may introduce a gentle wait check
    if (roundNumber >= 3) {
      const chance = Math.max(0, level.invalidCommandChance + mods.invalidDelta);
      isSimonSays = roundNumber === 4 ? false : rng() >= chance;
    }
  } else if (levelId === 2) {
    // Level 2 focuses purely on sequence memory
    isSimonSays = true;
  } else {
    const chance = Math.max(0.15, Math.min(0.6, level.invalidCommandChance + mods.invalidDelta));
    // Ensure a balanced mix in Levels 3 & 4
    if (roundNumber === 1) {
      isSimonSays = true;
    } else if (roundNumber === 2) {
      isSimonSays = false;
    } else {
      isSimonSays = rng() >= chance;
    }
  }

  // Determine sequence length
  const rawMin = level.minSequenceLength;
  const rawMax = level.maxSequenceLength;
  let seqLength = rawMin;

  if (rawMax > rawMin) {
    const progressRatio = (roundNumber - 1) / Math.max(1, level.totalRounds - 1);
    const interpolated = Math.round(rawMin + progressRatio * (rawMax - rawMin));
    seqLength = Math.max(
      2,
      Math.min(4, interpolated + mods.sequenceDelta)
    );
  }

  const isSequence = seqLength > 1;
  const targetSequence: GardenObjectId[] = [];
  for (let i = 0; i < seqLength; i++) {
    // Avoid immediate duplicate back-to-back in 2-step sequences for visual clarity
    const candidates =
      i > 0 && pool.length > 1
        ? pool.filter((id) => id !== targetSequence[i - 1])
        : pool;
    targetSequence.push(pickRandom(candidates, rng));
  }

  let text = '';
  let spokenText = '';

  if (!isSequence) {
    const target = GARDEN_OBJECTS[targetSequence[0]];
    const verb = pickRandom(target.verbs, rng);
    const objectPhrase = `the ${target.label.toLowerCase()}`;
    if (isSimonSays) {
      text = `Simon says, ${verb} ${objectPhrase}.`;
      spokenText = text;
    } else {
      text = `${capitalizeFirst(verb)} ${objectPhrase}.`;
      spokenText = text;
    }
  } else {
    const labels = targetSequence.map((id) => `the ${GARDEN_OBJECTS[id].label.toLowerCase()}`);
    const joined =
      labels.length === 2
        ? `${labels[0]}, then ${labels[1]}`
        : `${labels.slice(0, -1).join(', ')}, then ${labels[labels.length - 1]}`;

    if (isSimonSays) {
      text = `Simon says, visit ${joined}.`;
      spokenText = text;
    } else {
      text = `Visit ${joined}.`;
      spokenText = text;
    }
  }

  const baseWindow = isSimonSays
    ? level.baseResponseTimeMs * mods.timeMultiplier + (seqLength - 1) * 1800
    : Math.min(5200, level.baseResponseTimeMs * 0.68 * mods.timeMultiplier);

  return {
    id: `L${levelId}-R${roundNumber}-${Math.round(rng() * 100000)}`,
    levelId,
    roundNumber,
    isSimonSays,
    isSequence,
    targetSequence,
    text,
    spokenText,
    responseWindowMs: Math.round(baseWindow),
    stepPreviewMs: mods.stepDurationMs,
  };
}

export type InteractionEvaluation =
  | {
      status: 'step_ok';
      nextStepIndex: number;
      feedbackMessage: string;
    }
  | {
      status: 'round_complete';
      feedbackMessage: string;
    }
  | {
      status: 'wrong_object';
      expectedObject: GardenObjectId;
      feedbackMessage: string;
    }
  | {
      status: 'acted_without_simon';
      feedbackMessage: string;
    };

export function evaluateInteraction(
  instruction: RoundInstruction,
  clickedId: GardenObjectId,
  currentStepIndex: number
): InteractionEvaluation {
  if (!instruction.isSimonSays) {
    return {
      status: 'acted_without_simon',
      feedbackMessage:
        'Good try! That instruction did not begin with "Simon says", so let us wait calmly next time.',
    };
  }

  const expectedId = instruction.targetSequence[currentStepIndex];
  if (clickedId !== expectedId) {
    const expectedName = GARDEN_OBJECTS[expectedId].label.toLowerCase();
    const clickedName = GARDEN_OBJECTS[clickedId].label.toLowerCase();
    return {
      status: 'wrong_object',
      expectedObject: expectedId,
      feedbackMessage: `That was the ${clickedName}. Let's look gently for the ${expectedName}!`,
    };
  }

  const nextStep = currentStepIndex + 1;
  if (nextStep >= instruction.targetSequence.length) {
    return {
      status: 'round_complete',
      feedbackMessage: instruction.isSequence
        ? 'Wonderful remembering! You followed the whole garden trail.'
        : 'Wonderful listening! You found the right garden friend.',
    };
  }

  return {
    status: 'step_ok',
    nextStepIndex: nextStep,
    feedbackMessage: `Lovely! Now find the next friend (${nextStep + 1} of ${instruction.targetSequence.length}).`,
  };
}

export function evaluateWaitTimeout(instruction: RoundInstruction): {
  correct: boolean;
  outcomeType: 'correct_wait' | 'missed_prompt';
  feedbackMessage: string;
} {
  if (!instruction.isSimonSays) {
    return {
      correct: true,
      outcomeType: 'correct_wait',
      feedbackMessage: 'Nice waiting! You noticed Simon did not say it.',
    };
  }

  const firstTarget = GARDEN_OBJECTS[instruction.targetSequence[0]].label.toLowerCase();
  return {
    correct: false,
    outcomeType: 'missed_prompt',
    feedbackMessage: `Take your time! Simon asked for the ${firstTarget}. Let's try the next round.`,
  };
}

/**
 * Adjusts 1 or 2 parameters smoothly based on recent performance without sudden jumps.
 */
export function adaptDifficulty(
  current: AdaptiveState,
  outcome: Pick<RoundOutcome, 'correct' | 'responseTimeMs'>
): AdaptiveState {
  const next: AdaptiveState = { ...current };

  if (outcome.correct) {
    next.consecutiveCorrect += 1;
    next.consecutiveNeedsSupport = 0;

    // Gentle step up after 2 consecutive successes
    if (next.consecutiveCorrect >= 2) {
      next.consecutiveCorrect = 0;
      if (next.extraTimeMs > -1500) {
        next.extraTimeMs = Math.max(-1500, next.extraTimeMs - 750);
      } else if (next.sequenceBonus < 1) {
        next.sequenceBonus = 1;
      } else if (next.invalidChanceDelta < 0.12) {
        next.invalidChanceDelta = Number((next.invalidChanceDelta + 0.06).toFixed(2));
      }
      if (next.levelOffset < 2) {
        next.levelOffset += 1;
      }
      if (next.activeObjectCount < 5) {
        next.activeObjectCount += 1;
      }
    }
  } else {
    next.consecutiveNeedsSupport += 1;
    next.consecutiveCorrect = 0;

    // Gentle support step after 2 misses (or immediate small time cushion)
    next.extraTimeMs = Math.min(3500, next.extraTimeMs + 1000);
    if (next.consecutiveNeedsSupport >= 2) {
      next.consecutiveNeedsSupport = 0;
      if (next.sequenceBonus > 0) {
        next.sequenceBonus = 0;
      } else if (next.invalidChanceDelta > -0.1) {
        next.invalidChanceDelta = Number((next.invalidChanceDelta - 0.06).toFixed(2));
      } else if (next.activeObjectCount > 4) {
        next.activeObjectCount -= 1;
      }
      if (next.levelOffset > -2) {
        next.levelOffset -= 1;
      }
    }
  }

  return next;
}

export function computeAccuracyPercentage(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export function computeAverageResponseMs(times: number[]): number {
  if (times.length === 0) return 0;
  const sum = times.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / times.length);
}

export function isLevelUnlocked(
  levelId: LevelId,
  completedLevels: LevelId[],
  unlockAllLevels = false
): boolean {
  if (unlockAllLevels || levelId === 1) return true;
  if (completedLevels.includes(levelId)) return true;
  const prevLevel = (levelId - 1) as LevelId;
  return completedLevels.includes(prevLevel);
}

export function getHighestUnlockedLevel(
  completedLevels: LevelId[],
  unlockAllLevels = false
): LevelId {
  if (unlockAllLevels) return 4;
  for (let id = 4; id >= 1; id--) {
    if (isLevelUnlocked(id as LevelId, completedLevels, false)) {
      return id as LevelId;
    }
  }
  return 1;
}

export function getNextRecommendedLevel(completedLevels: LevelId[]): LevelId {
  for (const id of [1, 2, 3, 4] as LevelId[]) {
    if (!completedLevels.includes(id)) {
      return id;
    }
  }
  return 4;
}

