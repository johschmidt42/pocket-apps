import {
  CAMPAIGN,
  viewOfLevel,
  wavesOfLevel,
  type CampaignLevel,
  type PartId,
} from "../content/campaign.ts";
import { FIRST_WAVE, type Wave } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { createCompanion } from "./companion.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { Input } from "./input.ts";
import { createState, type GameState, type RoundRules } from "./state.ts";
import { step } from "./step.ts";

/**
 * Whole games for the tests (`play*.test.ts`). These tests take the most time of all: they are in several files, so that
 * the CI plays them on all its cores at the same time (2026-12-14: one file took 8 minutes of the 10 that the CI has).
 */

/** Three games with each primary weapon and the gas: the seeds 1, 2 and 3. */
export const WEAPON_SEEDS = (
  ["lens", "seeds", "dandelion", "spray"] satisfies WeaponName[]
).flatMap((weapon) => [1, 2, 3].map((seed) => ({ weapon, seed })));

/** What a player has at the end of chapter 2: the fire power 4 and the double barrel. */
export const DOUBLE = { level: 4, barrel: "double" } as const;

/** The parts of the "Kernspucker" in a test game: the fire power, and the ways with their steps. */
export type Gun = Partial<
  Pick<
    GameState["player"],
    | "level"
    | "barrel"
    | "barrelStep"
    | "core"
    | "coreStep"
    | "coat"
    | "coatStep"
    | "drum"
    | "drumStep"
    | "top"
    | "topStep"
    | "trigger"
    | "triggerStep"
    | "talismans"
    | "upgrades"
  >
> & {
  /** Optional. True: the little firefly flies with Seven (the gift of chapter 3). */
  firefly?: boolean;
};

/**
 * The last steps of the ways, with the firefly. Since 103.0, the chili and the resin are much weaker, and the chapters 6 to 9
 * are not balanced for it yet: the user plays them first. Until then, the bot plays the hard levels there with these
 * steps. They are more than a player has at the start of these chapters.
 */
export const LAST_STEPS = {
  ...{ core: "split", coreStep: 4, barrel: "double", barrelStep: 4 },
  ...{ coat: "chili", coatStep: 4, top: "fan", topStep: 4, firefly: true },
} as const satisfies Gun;

/** Seven gets these parts, and the firefly. */
export function giveGun({ player }: GameState, { firefly = false, ...parts }: Gun): void {
  Object.assign(player, parts);
  if (firefly) player.companion = createCompanion(player);
}

/** How tough the enemies of this chapter are, as in the campaign. */
export function toughnessOf(chapter: PartId) {
  const { toughness = 1, tougher = {} } = CAMPAIGN.find((part) => part.id === chapter) ?? {};
  return { toughness, tougher };
}

/** Plays a game until it is over or the time ends. Returns the state and the seconds that the game took. */
export function play(
  seed: number,
  input: (state: GameState) => Input,
  mostSeconds: number,
  weapon: WeaponName = "seeds",
  wave: Wave = FIRST_WAVE,
  gun: Gun = {},
  rules: RoundRules = {},
) {
  const state = createState(seed, wave, rules);
  giveGun(state, gun);
  // The game starts with the weapon. With the gas, the primary weapon is the burning glass.
  state.player.primary = weapon === "spray" ? "lens" : weapon;
  state.player.weapon = weapon;
  while (state.over === null && state.tick < mostSeconds * TICKS_PER_SECOND) {
    step(state, input(state));
  }
  return { state, seconds: state.tick / TICKS_PER_SECOND };
}

/**
 * True if at least `least` of these games are won. It stops as soon as the result is sure: after enough wins, or when the
 * games that are left cannot be enough.
 */
export function winsEnough<T>(games: readonly T[], least: number, won: (game: T) => boolean) {
  let wins = 0;
  for (const [index, game] of games.entries()) {
    if (wins + games.length - index < least) return false;
    if (won(game)) wins += 1;
    if (wins >= least) return true;
  }
  return false;
}

/** The levels with waves of a chapter, with their id for the name of the test. */
export function waveLevelsOf(chapter: PartId): { id: string; level: CampaignLevel }[] {
  const levels = CAMPAIGN.find((part) => part.id === chapter)?.levels ?? [];
  return levels.filter((level) => level.kind === "waves").map((level) => ({ id: level.id, level }));
}

/**
 * The bot plays a level with waves as the campaign does: with the drops and the tougher enemies of its chapter, the
 * "Kernspucker" with these parts, the chestnut rocket and no gas.
 */
export function playLevel(chapter: PartId, level: CampaignLevel, seed: number, gun: Gun) {
  const [first = {}, ...next] = wavesOfLevel(level);
  const state = createState(seed, first, {
    next,
    drops: 1,
    ...toughnessOf(chapter),
    view: viewOfLevel(level),
  });
  Object.assign(state.player, {
    primary: "seeds",
    weapon: "seeds",
    special: "rocket",
    hasGas: false,
  });
  giveGun(state, gun);
  const bot = createBot();
  while (state.over === null && state.tick < 400 * TICKS_PER_SECOND) step(state, bot(state));
  return {
    won: state.over === "won",
    seconds: state.tick / TICKS_PER_SECOND,
    spots: state.player.spots,
  };
}
