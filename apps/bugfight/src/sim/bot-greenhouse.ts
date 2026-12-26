import { HEAT } from "../content/heat.ts";
import { clamp } from "./curves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { PestControl, RoofDrop } from "./greenhouse-hazards-state.ts";
import { heatPart, middayHeatOf, spotOf, spotRadius } from "./heat.ts";
import { isSick, pestControlOf } from "./poison.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

// What the bot does in the two hazard levels of the greenhouse: in the pest control, it flies under the nearest pest that is not
// sick and sprays it, off the shots. In the midday heat, it keeps out of the burning spots and shoots the drops whose spots come
// down to it.

/** It looks at these times ahead, in seconds. */
const LOOK = [0, 0.15, 0.35, 0.6, 0.9];
/** It wants this much room to each cloud and each spot. */
const ROOM = 46;
const WAYS = 16;
/** It never goes lower than this. */
const LOWEST = -400;
/** It stands this far under the spot of the drop that it shoots. */
const UNDER_SPOT = 80;

/** In the pest control, it sprays from this far under a pest. */
const UNDER_PEST = 205;
/** A pest or a can in this box over it is in the reach of the gas. */
const GAS_BOX = { x: 95, y: 300 };
/** With this pressure or less, it lets go of the sprayer. */
const LOW_PRESSURE = 0.06;

/** The shots of the enemies at `ahead` seconds from now. */
function dropsAt(state: GameState, ahead: number): Circle[] {
  return state.drops.map((drop) => ({
    x: drop.x + drop.speedX * ahead,
    y: drop.y + drop.speedY * ahead,
    radius: drop.radius,
  }));
}

/** The bodies of the pests: it does not fly into them. */
function bodiesOf(state: GameState): Circle[] {
  return state.enemies
    .filter(({ state: now }) => now !== "waiting")
    .map(({ x, y }) => ({ x, y, radius: 24 }));
}

/** Where it sprays from: under the nearest pest that is not sick yet, or under a can. */
function placeToSpray(state: GameState, control: PestControl): Point | undefined {
  const { player } = state;
  const pests = state.enemies.filter(
    (enemy) => enemy.state !== "waiting" && Math.abs(enemy.x) < 740 && !isSick(control, enemy.id),
  );
  const target = [...pests, ...control.cans.filter(({ y }) => y < 400)].toSorted(
    (one, other) => distanceOf(one, player) - distanceOf(other, player),
  )[0];
  if (target === undefined) return undefined;
  return { x: target.x, y: clamp(target.y - UNDER_PEST, LOWEST, 200) };
}

/** True if the gas reaches a pest or a can now. */
function reachesPest(state: GameState, control: PestControl): boolean {
  const { player } = state;
  return [...state.enemies.filter(({ id }) => !isSick(control, id)), ...control.cans].some(
    ({ x, y }) => Math.abs(x - player.x) < GAS_BOX.x && y > player.y && y - player.y < GAS_BOX.y,
  );
}

/** The burning spots, and the hot ones that burn soon. */
function spotsAt(state: GameState, drops: readonly RoofDrop[], ahead: number): Circle[] {
  return drops
    .filter((drop) => drop.heat === 3 || (drop.heat === 2 && heatPart(state, drop) > 0.6 - ahead))
    .map((drop) => ({ ...spotOf(drop), radius: HEAT.spot.burning * HEAT.scorchPart }));
}

/** How dangerous the way in a direction is: how near it comes to the circles. */
function dangerOf(from: Point, way: Point, speed: number, circles: readonly Circle[][]): number {
  let danger = 0;
  LOOK.forEach((seconds, index) => {
    const x = clamp(from.x + way.x * speed * seconds, -770, 770);
    const y = clamp(from.y + way.y * speed * seconds, -420, 420);
    for (const circle of circles[index] ?? []) {
      const room = Math.hypot(circle.x - x, circle.y - y) - circle.radius - PLAYER_HIT_RADIUS;
      if (room < ROOM) danger += ((ROOM - room) / ROOM) ** 2 * (room < 0 ? 6 : 1) * (1.2 - seconds);
    }
  });
  return danger;
}

/** The drop that the bot shoots: the lowest one whose spot comes down to it, if it can stand under that spot. */
function dropToShoot(drops: readonly RoofDrop[]): RoofDrop | undefined {
  return drops
    .filter((drop) => {
      const spot = spotOf(drop);
      const coming = (drop.heat >= 2 && spot.y < 140) || (drop.heat >= 1 && spot.y < -40);
      return coming && spot.y - spotRadius(drop) - UNDER_SPOT > LOWEST;
    })
    .toSorted((one, other) => one.y - other.y)[0];
}

/**
 * Where the bot flies in the levels of the pest control and of the heat, and if it fires. Undefined in other levels. `want`:
 * where it wants to go for the enemies. `speed`: the speed of the bot.
 */
export function fightGreenhouse(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean | undefined }) | undefined {
  const control = pestControlOf(state);
  const heat = middayHeatOf(state);
  if (control === null && heat === null) return undefined;
  const { player } = state;
  const drops = heat?.drops ?? [];
  const circles = LOOK.map((ahead) => [
    ...(control === null ? [] : [...dropsAt(state, ahead), ...bodiesOf(state)]),
    ...spotsAt(state, drops, ahead),
  ]);
  const drop = dropToShoot(drops);
  const goal =
    drop === undefined
      ? ((control === null ? undefined : placeToSpray(state, control)) ?? want)
      : {
          x: drop.x,
          y: Math.min(want.y, spotOf(drop).y - spotRadius(drop) - UNDER_SPOT),
        };
  let best = { x: 0, y: 0 };
  let least = Infinity;
  for (let index = 0; index <= WAYS; index++) {
    const turn = (index / WAYS) * 2 * Math.PI;
    const way = index === WAYS ? { x: 0, y: 0 } : { x: Math.cos(turn), y: Math.sin(turn) };
    const near = { x: player.x + way.x * 60, y: player.y + way.y * 60 };
    const cost = dangerOf(player, way, speed, circles) * 900 + distanceOf(near, goal);
    if (cost >= least) continue;
    least = cost;
    best = way;
  }
  const calm = dangerOf(player, { x: 0, y: 0 }, speed, circles) === 0;
  const close = distanceOf(goal, player);
  const step = calm ? Math.min(60, close) : 60;
  const under =
    drop !== undefined && Math.abs(drop.x - player.x) < HEAT.drop.radius && drop.y > player.y;
  const gas =
    control === null
      ? undefined
      : reachesPest(state, control) && player.gauges.spray.pressure > LOW_PRESSURE;
  return {
    x: clamp(player.x + best.x * step, -FIELD.width / 2, FIELD.width / 2),
    y: Math.max(player.y + best.y * step, LOWEST),
    fire: under ? true : gas,
  };
}
