import { GardenObjectId, GardenObjectMeta, LevelDefinition, LevelId } from '../types/game';

export const GARDEN_OBJECTS: Record<GardenObjectId, GardenObjectMeta> = {
  flower: {
    id: 'flower',
    keyNumber: 1,
    label: 'Glowing Flower',
    shortLabel: 'Flower',
    verbs: ['touch', 'visit', 'greet'],
    accentHex: '#e67e73',
    description: 'A warm rose-coral blossom swaying by the mossy path.',
  },
  firefly: {
    id: 'firefly',
    keyNumber: 2,
    label: 'Firefly',
    shortLabel: 'Firefly',
    verbs: ['tap', 'greet', 'touch'],
    accentHex: '#e5a93c',
    description: 'A golden lantern firefly hovering beside the reed post.',
  },
  mushroom: {
    id: 'mushroom',
    keyNumber: 3,
    label: 'Magical Mushroom',
    shortLabel: 'Mushroom',
    verbs: ['touch', 'tap', 'visit'],
    accentHex: '#c96f85',
    description: 'A spotted storybook mushroom glowing softly underneath.',
  },
  fountain: {
    id: 'fountain',
    keyNumber: 4,
    label: 'Fountain',
    shortLabel: 'Fountain',
    verbs: ['visit', 'touch', 'listen to'],
    accentHex: '#4b9ea6',
    description: 'A gentle limestone water basin with rising mist droplets.',
  },
  leaf: {
    id: 'leaf',
    keyNumber: 5,
    label: 'Floating Leaf',
    shortLabel: 'Leaf',
    verbs: ['tap', 'touch', 'greet'],
    accentHex: '#4f9c6b',
    description: 'An oversized emerald leaf drifting gently above a stone.',
  },
};

export const GARDEN_OBJECT_ORDER: GardenObjectId[] = [
  'flower',
  'firefly',
  'mushroom',
  'fountain',
  'leaf',
];

export const LEVELS: Record<LevelId, LevelDefinition> = {
  1: {
    id: 1,
    name: 'First Garden',
    subtitle: 'Listening & Rule Recognition',
    focusArea: 'Listening & Rule Recognition',
    description:
      'Listen carefully for "Simon says". Touch the garden friend only when Simon asks!',
    totalRounds: 5,
    baseResponseTimeMs: 9000,
    baseStepGapMs: 1000,
    minSequenceLength: 1,
    maxSequenceLength: 1,
    invalidCommandChance: 0.2,
    availableObjects: ['flower', 'firefly', 'mushroom', 'fountain', 'leaf'],
  },
  2: {
    id: 2,
    name: 'Firefly Trail',
    subtitle: 'Working Memory Sequences',
    focusArea: 'Working Memory',
    description:
      'Watch and listen to the sequence of garden friends, then visit them in the same order.',
    totalRounds: 5,
    baseResponseTimeMs: 12000,
    baseStepGapMs: 1150,
    minSequenceLength: 2,
    maxSequenceLength: 3,
    invalidCommandChance: 0,
    availableObjects: ['flower', 'firefly', 'mushroom', 'fountain', 'leaf'],
  },
  3: {
    id: 3,
    name: 'Quiet Grove',
    subtitle: 'Inhibitory Control',
    focusArea: 'Inhibitory Control',
    description:
      'Some instructions leave out "Simon says". Pause and keep your hands still when Simon stays quiet!',
    totalRounds: 6,
    baseResponseTimeMs: 6500,
    baseStepGapMs: 950,
    minSequenceLength: 1,
    maxSequenceLength: 1,
    invalidCommandChance: 0.45,
    availableObjects: ['flower', 'firefly', 'mushroom', 'fountain', 'leaf'],
  },
  4: {
    id: 4,
    name: 'Floating Isles',
    subtitle: 'Combined Cognitive Play',
    focusArea: 'Memory, Listening & Inhibition',
    description:
      'Remember multi-step paths and check whether Simon says so before making a move.',
    totalRounds: 6,
    baseResponseTimeMs: 13500,
    baseStepGapMs: 1100,
    minSequenceLength: 2,
    maxSequenceLength: 3,
    invalidCommandChance: 0.35,
    availableObjects: ['flower', 'firefly', 'mushroom', 'fountain', 'leaf'],
  },
};

export const LEVEL_ORDER: LevelId[] = [1, 2, 3, 4];
