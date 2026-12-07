import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptDifficulty,
  buildRoundInstruction,
  computeAccuracyPercentage,
  computeAverageResponseMs,
  createInitialAdaptiveState,
  evaluateInteraction,
  evaluateWaitTimeout,
  getHighestUnlockedLevel,
  getNextRecommendedLevel,
  isLevelUnlocked,
} from './rules';
import { RoundInstruction } from '../types/game';

test('buildRoundInstruction generates valid Simon says instruction in Level 1', () => {
  const adaptive = createInitialAdaptiveState();
  const instr = buildRoundInstruction(1, 1, adaptive, 'balanced', () => 0.1);
  assert.equal(instr.isSimonSays, true);
  assert.equal(instr.isSequence, false);
  assert.equal(instr.targetSequence.length, 1);
  assert.ok(instr.text.startsWith('Simon says,'));
});

test('buildRoundInstruction generates sequence instructions in Level 2', () => {
  const adaptive = createInitialAdaptiveState();
  const instr = buildRoundInstruction(2, 3, adaptive, 'balanced', () => 0.4);
  assert.equal(instr.isSimonSays, true);
  assert.equal(instr.isSequence, true);
  assert.ok(instr.targetSequence.length >= 2);
});

test('evaluateInteraction accepts matching single-step and detects wrong object', () => {
  const instr: RoundInstruction = {
    id: 'test-1',
    levelId: 1,
    roundNumber: 1,
    isSimonSays: true,
    isSequence: false,
    targetSequence: ['flower'],
    text: 'Simon says, touch the glowing flower.',
    spokenText: 'Simon says, touch the glowing flower.',
    responseWindowMs: 8000,
    stepPreviewMs: 1000,
  };

  const ok = evaluateInteraction(instr, 'flower', 0);
  assert.equal(ok.status, 'round_complete');

  const wrong = evaluateInteraction(instr, 'mushroom', 0);
  assert.equal(wrong.status, 'wrong_object');
  if (wrong.status === 'wrong_object') {
    assert.equal(wrong.expectedObject, 'flower');
  }
});

test('evaluateInteraction enforces inhibitory control when Simon does not say it', () => {
  const instr: RoundInstruction = {
    id: 'test-2',
    levelId: 3,
    roundNumber: 2,
    isSimonSays: false,
    isSequence: false,
    targetSequence: ['mushroom'],
    text: 'Touch the magical mushroom.',
    spokenText: 'Touch the magical mushroom.',
    responseWindowMs: 5000,
    stepPreviewMs: 950,
  };

  const acted = evaluateInteraction(instr, 'mushroom', 0);
  assert.equal(acted.status, 'acted_without_simon');

  const waited = evaluateWaitTimeout(instr);
  assert.equal(waited.correct, true);
  assert.equal(waited.outcomeType, 'correct_wait');
});

test('evaluateInteraction validates multi-step sequences in order', () => {
  const instr: RoundInstruction = {
    id: 'test-3',
    levelId: 2,
    roundNumber: 2,
    isSimonSays: true,
    isSequence: true,
    targetSequence: ['firefly', 'fountain', 'leaf'],
    text: 'Simon says, visit the firefly, the fountain, then the floating leaf.',
    spokenText: 'Simon says, visit the firefly, the fountain, then the floating leaf.',
    responseWindowMs: 12000,
    stepPreviewMs: 1100,
  };

  const step1 = evaluateInteraction(instr, 'firefly', 0);
  assert.equal(step1.status, 'step_ok');
  if (step1.status === 'step_ok') {
    assert.equal(step1.nextStepIndex, 1);
  }

  const badStep2 = evaluateInteraction(instr, 'leaf', 1);
  assert.equal(badStep2.status, 'wrong_object');

  const step2 = evaluateInteraction(instr, 'fountain', 1);
  assert.equal(step2.status, 'step_ok');

  const step3 = evaluateInteraction(instr, 'leaf', 2);
  assert.equal(step3.status, 'round_complete');
});

test('adaptDifficulty gently eases or raises challenge without sudden jumps', () => {
  let state = createInitialAdaptiveState();
  state = adaptDifficulty(state, { correct: true, responseTimeMs: 1800 });
  assert.equal(state.consecutiveCorrect, 1);
  assert.equal(state.levelOffset, 0);

  state = adaptDifficulty(state, { correct: true, responseTimeMs: 1600 });
  assert.equal(state.levelOffset, 1);
  assert.equal(state.extraTimeMs, -750);

  state = adaptDifficulty(state, { correct: false, responseTimeMs: null });
  assert.equal(state.extraTimeMs, 250);
  state = adaptDifficulty(state, { correct: false, responseTimeMs: null });
  assert.equal(state.levelOffset, 0);
});

test('computeAccuracyPercentage and computeAverageResponseMs compute clean rounded integers', () => {
  assert.equal(computeAccuracyPercentage(0, 0), 0);
  assert.equal(computeAccuracyPercentage(4, 5), 80);
  assert.equal(computeAverageResponseMs([]), 0);
  assert.equal(computeAverageResponseMs([1200, 1800, 1500]), 1500);
});

test('chapter unlock helpers progress sequentially and honor unlockAllLevels', () => {
  assert.equal(isLevelUnlocked(1, [], false), true);
  assert.equal(isLevelUnlocked(2, [], false), false);
  assert.equal(isLevelUnlocked(2, [1], false), true);
  assert.equal(isLevelUnlocked(3, [1], false), false);
  assert.equal(isLevelUnlocked(4, [], true), true);

  assert.equal(getHighestUnlockedLevel([], false), 1);
  assert.equal(getHighestUnlockedLevel([1, 2], false), 3);
  assert.equal(getHighestUnlockedLevel([], true), 4);

  assert.equal(getNextRecommendedLevel([]), 1);
  assert.equal(getNextRecommendedLevel([1]), 2);
  assert.equal(getNextRecommendedLevel([1, 2, 3, 4]), 4);
});

