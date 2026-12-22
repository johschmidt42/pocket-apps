import { SETTINGS } from "../content/rounds.ts";
import type { Screen } from "./flow.ts";
import type { GameInfo } from "./game.ts";
import type { Records, SavedSetup } from "../schema.ts";

/**
 * What the data file keeps of a running game: the choices of the setup, and the records after each game. Pure
 * functions: `ui/game-stage.tsx` calls them and writes the data file.
 */

/** The choices of the setup that the data file keeps. */
export function setupOf(info: GameInfo): SavedSetup {
  return {
    round: info.round,
    scene: info.scene,
    primary: info.primary,
    special: info.special,
    specialStep: info.specialStep,
    sevenColor: info.sevenColor,
    firePower: info.firePower,
    talismans: info.talismans,
    gear: info.freeGear,
    upgrades: info.freeUpgrades,
  };
}

/** The fields of a round that are one name each: what it fights, and its boss. */
const ROUND_CHOICES = ["fight", "boss"] as const;

/**
 * True if two setups are the same: then the data file needs no change. It compares field by field. The game keeps its
 * round until the player changes it: the same object is the same round, without a look at its waves.
 */
export function sameSetup(one: SavedSetup, two: SavedSetup): boolean {
  if (
    one.scene !== two.scene ||
    one.primary !== two.primary ||
    one.special !== two.special ||
    one.specialStep !== two.specialStep ||
    one.sevenColor !== two.sevenColor ||
    one.firePower !== two.firePower ||
    one.talismans.join() !== two.talismans.join() ||
    JSON.stringify(one.gear) !== JSON.stringify(two.gear) ||
    JSON.stringify(one.upgrades) !== JSON.stringify(two.upgrades)
  ) {
    return false;
  }
  if (one.round === two.round) return true;
  if (ROUND_CHOICES.some((choice) => one.round[choice] !== two.round[choice])) return false;
  // The waves are lists of names: their text is the same if they are the same.
  const sameWaves = JSON.stringify(one.round.waves) === JSON.stringify(two.round.waves);
  return (
    sameWaves &&
    SETTINGS.every((setting) => one.round.settings[setting] === two.round.settings[setting])
  );
}

/**
 * The records after a change of the screen. A game ends when the screen changes to "won" or "lost": it counts, and
 * its pollen can be the new best. Other changes keep the records.
 */
export function recordsAfter(records: Records, from: Screen, to: Screen, pollen: number): Records {
  if (from === to || (to !== "won" && to !== "lost")) return records;
  return {
    games: records.games + 1,
    wins: records.wins + (to === "won" ? 1 : 0),
    bestPollen: Math.max(records.bestPollen, pollen),
  };
}
