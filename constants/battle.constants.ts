export type FatigueConfig = {
  /** Last round without fatigue (normal enemy). 1 round = both sides have acted. */
  start: number;
  /** Last round without fatigue when the enemy is a boss. */
  bossStart: number;
  /** Fatigue damage grows by this % of the battle-start HP every round. */
  stepPercent: number;
};

export const FATIGUE_CONFIG = {
  easy: { start: 10, bossStart: 15, stepPercent: 2 },
  hard: { start: 8, bossStart: 12, stepPercent: 3 },
} as const satisfies Record<string, FatigueConfig>;

/** Difficulty used by both the battle engine and the UI, until the game lets the player choose one. */
export const ACTIVE_FATIGUE: FatigueConfig = FATIGUE_CONFIG.easy;

/** How many rounds before the first fatigue the player is warned. */
export const FATIGUE_WARNING_ROUNDS = 2;
