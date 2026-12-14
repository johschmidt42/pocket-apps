import { MEAL_MOTH, SILVERFISH } from "../content/lightfolk.ts";
import { ticksOf, type Circle } from "./enemy-helpers.ts";
import { laneEnds } from "./joints.ts";
import { headOf } from "./shoals.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Shoal } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets out of the way of the two kinds of the cellar: it keeps out of the dust of the meal moths, and
 * out of the lane of a shoal of silverfish that warns or rushes.
 */

/** The bot keeps this far from the edge of the dust and of a fish. */
const DUST_MARGIN = 26;
const LANE_MARGIN = 24;
/** It looks at the lane in these steps, this far to both sides of its own place. */
const STEP = 45;
const NEAR = 190;

/** The circles on a lane near the bot, as long as the shoal did not pass. */
function laneZones(state: GameState, shoal: Shoal): Circle[] {
  const { lane } = shoal;
  if (lane === null) return [];
  const { player, attacks } = state;
  const { drift } = attacks.silverfish;
  const { from, to } = laneEnds(lane, headOf(shoal), drift);
  const fish = state.enemies.filter(
    (enemy) => enemy.kind === "silverfish" && enemy.shoal === shoal.number,
  );
  const passed = fish.every((enemy) =>
    lane.axis === "x" ? enemy.y < player.y - 60 : (enemy.x - player.x) * lane.sign > 60,
  );
  if (shoal.state === "rushing" && passed) return [];
  const radius = SILVERFISH.radius + PLAYER_HIT_RADIUS + LANE_MARGIN;
  const zones: Circle[] = [];
  for (let way = -NEAR; way <= NEAR; way += STEP) {
    const place =
      lane.axis === "x" ? { x: from.x, y: player.y + way } : { x: player.x + way, y: to.y };
    zones.push({ ...place, radius });
  }
  return zones;
}

/** The circles that the bot keeps out of. */
export function lightfolkZones(state: GameState): Circle[] {
  const { mealmoth, silverfish } = state.attacks;
  const dust = mealmoth.dust
    .filter(({ age }) => age < ticksOf(MEAL_MOTH.dust.harmTo))
    .map(({ x, y }) => ({ x, y, radius: MEAL_MOTH.dust.radius + PLAYER_HIT_RADIUS + DUST_MARGIN }));
  return [...dust, ...silverfish.shoals.flatMap((shoal) => laneZones(state, shoal))];
}
