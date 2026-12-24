import {
  CAMPAIGN_LEVELS,
  dropFactorIn,
  wavesOfLevel,
  type CampaignLevel,
  type LevelId,
  type PartId,
} from "../content/campaign.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

/**
 * The tests of the fixed sum of pollen (`pollen-*.test.ts`). The bot plays each level to its end: these tests are in
 * several files, so that the CI plays them on several cores (2026-12-15: one file took 105 s).
 */

/**
 * The parts of the campaign in each file of the levels (`pollen-levels-<file>.test.ts`). A new part goes into a new
 * file, or into a short one: `pollen-budget.test.ts` checks that each part is in one file.
 */
export const POLLEN_FILES = {
  early: ["tutorial", "chapter1", "chapter2"],
  picnic: ["chapter3"],
  late: ["chapter4", "chapter5"],
  greenhouse: ["chapter6"],
  sunflowers: ["chapter7"],
  cave: ["chapter8"],
  autumn: ["chapter9"],
} as const satisfies Record<string, readonly PartId[]>;

export function levelOf(id: LevelId): CampaignLevel {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === id)?.level;
  if (level === undefined) throw new Error(`No level ${id}.`);
  return level;
}

/** A game of this level of the campaign, with its fixed sum of pollen. */
export function gameOf(id: LevelId, seed = 1): GameState {
  const level = levelOf(id);
  // As in the game: a lesson starts with its steps in an empty field, as the first wave.
  const waves = wavesOfLevel(level);
  const [first = {}, ...next] = level.kind === "lesson" ? [{}, ...waves] : waves;
  return createState(seed, first, {
    next,
    // Weak enemies: these tests are about the pollen, and the bot has no parts of the gun.
    toughness: 0.5,
    budget: level.pollen,
    drops: dropFactorIn(level),
    rareSpots: true,
  });
}

/** The bot plays the game with the highest fire power and cannot die. */
export function playToEnd(state: GameState, mostSeconds = 240): GameState {
  const bot = createBot();
  while (state.over === null && state.tick < mostSeconds * TICKS_PER_SECOND) {
    state.player.level = 10;
    state.player.immortal = true;
    step(state, bot(state));
  }
  return state;
}

/** The levels of these parts in which the enemies drop the pollen: no workshops and no hazard levels. */
export function levelsWithDrops(parts: readonly PartId[]): LevelId[] {
  return CAMPAIGN_LEVELS.flatMap(({ part, level }) =>
    !parts.includes(part.id) || level.kind === "workshop" || level.kind === "hazard"
      ? []
      : [level.id],
  );
}
