import { PLAYER } from "./tuning.ts";
import { LEAST_SPOTS } from "./upgrades.ts";

/**
 * The difficulty of the campaign, a setting (the user, 2026-12-26). The player can change it at any time: it counts from the
 * next level. "normal" is the game as it was before the setting.
 */
export const DIFFICULTIES = ["easy", "normal", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** The difficulty of a new save game, and of an old one from before the setting. */
export const DEFAULT_DIFFICULTY: Difficulty = "normal";

/**
 * - `leastSpots`: Seven starts each level with at least this many spots. All of them: then no workshop sells spots.
 * - `price`: the prices in the workshops, as a factor.
 * - `drops`: how often a drop comes by chance, as a factor. (Twice as often is about each 32nd dead enemy.)
 */
type DifficultyRules = { leastSpots: number; price: number; drops: number };

const RULES: Record<Difficulty, DifficultyRules> = {
  easy: { leastSpots: PLAYER.spots, price: 0.5, drops: 2 },
  normal: { leastSpots: LEAST_SPOTS, price: 1, drops: 1 },
  // He starts with the spots that he has left. The save game keeps at least one.
  hard: { leastSpots: 1, price: 1, drops: 1 },
};

/** The spots of Seven at the start of a level, when he has `spots` in the save game. */
export function startSpots(difficulty: Difficulty, spots: number): number {
  return Math.min(Math.max(spots, RULES[difficulty].leastSpots), PLAYER.spots);
}

/** True if Seven starts each level with all his spots: he cannot lose one for the next level, and he buys none. */
export function hasAllSpots(difficulty: Difficulty): boolean {
  return RULES[difficulty].leastSpots === PLAYER.spots;
}

/** What a thing with this price costs, in whole grains of pollen. */
export function priceIn(difficulty: Difficulty, price: number): number {
  return Math.ceil(price * RULES[difficulty].price);
}

/** The factor of the drops that come by chance. */
export function dropsOf(difficulty: Difficulty): number {
  return RULES[difficulty].drops;
}
