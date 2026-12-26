import { FROGHOPPER, FUNGUS_GNAT } from "../content/pests.ts";
import { groupOf } from "../content/waves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { pounceGoal } from "./froghoppers.ts";
import { columnsOf, isInSoil } from "./fungusgnats.ts";
import { smashZones } from "./potatobeetles.ts";
import type { Enemy, Fungusgnat, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets along with the pests of the greenhouse: it stays under the rows of the fungus gnats, out of
 * the lanes of their columns, and off the mark of a tomato that the potato beetles smash.
 */

/** The bot stays this far under the lowest row of the gnats: there, it has time to get out of a dive. */
const UNDER_ROWS = 330;
/** It keeps this far from the middle of the lane of a column: the sway of the column, a gnat, and a margin. */
const LANE_KEEP = FUNGUS_GNAT.rise.sway + FUNGUS_GNAT.radius + 50;
/** A gnat that rose this far past the bot is no danger. */
const PASSED = 40;
/** It keeps this far from the side edges of the field. */
const EDGE_KEEP = 70;

/** It keeps this far from the goal of a pounce. */
const POUNCE_KEEP = FROGHOPPER.radius + 75;

const isGnat = (enemy: Enemy): enemy is Fungusgnat => enemy.kind === "fungusgnat";

/** The middles of the lanes of the columns that come out of the soil or rise under the bot now. */
function lanesOf(state: GameState): number[] {
  const rising = state.enemies
    .filter(isGnat)
    .filter((gnat) => gnat.state === "rising" && gnat.y < state.player.y + PASSED)
    .map((gnat) => gnat.columnX);
  return [...columnsOf(state).map((column) => column.x), ...rising];
}

/** The place that the bot wants because of the fungus gnats, or `undefined` if there are none. */
export function fightPests(state: GameState, want: Point): Point | undefined {
  const group = groupOf(state.wave, "fungusgnat");
  const out = state.enemies.filter(isGnat).some((gnat) => !isInSoil(gnat));
  const lanes = lanesOf(state);
  if (group === undefined || (!out && lanes.length === 0)) return undefined;
  const rows = Math.min(FUNGUS_GNAT.rows, Math.max(group.count, 1));
  const ceiling = group.top - (rows - 1) * FUNGUS_GNAT.rowGap - UNDER_ROWS;
  let x = want.x;
  for (const lane of lanes) {
    if (Math.abs(x - lane) >= LANE_KEEP) continue;
    const side = state.player.x >= lane ? 1 : -1;
    const wanted = lane + side * (LANE_KEEP + 10);
    x = Math.abs(wanted) < FIELD.width / 2 - EDGE_KEEP ? wanted : lane - side * (LANE_KEEP + 10);
  }
  return { x, y: Math.min(want.y, ceiling) };
}

/** The circles that the bot keeps out of: the goal of each pounce, and the way of each tomato that is smashed. */
export function pestZones(state: GameState): Circle[] {
  const pounces = state.enemies.flatMap((enemy) => {
    const goal = enemy.kind === "froghopper" ? pounceGoal(enemy) : null;
    return goal === null ? [] : [{ ...goal, radius: POUNCE_KEEP }];
  });
  return [...pounces, ...smashZones(state)];
}
