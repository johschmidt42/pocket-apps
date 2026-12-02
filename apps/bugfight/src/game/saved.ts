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
    sevenColor: info.sevenColor,
  };
}

/** True if two setups are the same: then the data file needs no change. */
export function sameSetup(one: SavedSetup, two: SavedSetup): boolean {
  return JSON.stringify(one) === JSON.stringify(two);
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
