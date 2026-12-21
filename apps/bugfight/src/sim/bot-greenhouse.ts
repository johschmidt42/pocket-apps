import { HEAT } from "../content/heat.ts";
import { POISON } from "../content/poison.ts";
import { clamp } from "./curves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { Nozzle, PestControl, RoofDrop } from "./greenhouse-hazards-state.ts";
import { heatPart, middayHeatOf, spotOf, spotRadius } from "./heat.ts";
import {
  aimOf,
  anglesOf,
  cloudRadius,
  cloudThickness,
  pestControlOf,
  sprayOf,
  tipOf,
  turned,
} from "./poison.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

// What the bot does in the two hazard levels of the greenhouse: it keeps out of the clouds of poison and out of the ways
// of the clouds that a nozzle is about to spray, and it keeps out of the burning spots and shoots the drops whose spots
// come down to it.

/** It looks at these times ahead, in seconds. */
const LOOK = [0, 0.15, 0.35, 0.6, 0.9];
/** It wants this much room to each cloud and each spot. */
const ROOM = 46;
const WAYS = 16;
/** It never goes lower than this. */
const LOWEST = -400;
/** It stands this far under the spot of the drop that it shoots. */
const UNDER_SPOT = 80;

/** Where a cloud of a pattern is after `age` seconds, from a tip in a direction. */
function cloudAt(tip: Point, way: Point, speed: number, age: number): Point {
  const { drag, drift } = POISON.cloud;
  const far = (speed / drag) * (1 - Math.exp(-drag * age));
  return { x: tip.x + way.x * far + drift.x * age, y: tip.y + way.y * far + drift.y * age };
}

/** The clouds that a warning nozzle sprays soon, at `ahead` seconds from now. */
function comingClouds(state: GameState, nozzle: Nozzle, ahead: number): Circle[] {
  const group = state.wave.poison;
  const spray = group === undefined ? undefined : sprayOf(group, nozzle);
  if (spray === undefined || (nozzle.phase !== "warning" && nozzle.phase !== "spraying")) return [];
  const waited = nozzle.phase === "warning" ? nozzle.ticks * TICK_SECONDS : POISON.warn;
  const age = ahead - (POISON.warn - waited);
  if (age <= 0) return [];
  const aim = aimOf(spray.rail);
  const speed = POISON.cloud.speed[spray.pattern];
  const radius = cloudRadius({ ticks: age / TICK_SECONDS }) * POISON.cloud.harmPart;
  const places =
    spray.pattern === "sweep"
      ? [0, 0.25, 0.5, 0.75, 1].map(
          (part) => spray.place + ((spray.to ?? spray.place) - spray.place) * part,
        )
      : [spray.place];
  return places.flatMap((place) =>
    anglesOf(spray.pattern).map((angle) => ({
      ...cloudAt(tipOf(spray.rail, place, 1), turned(aim, angle), speed, age),
      radius,
    })),
  );
}

/** The circles of poison that can hurt Seven at `ahead` seconds from now. */
function poisonAt(state: GameState, control: PestControl, ahead: number): Circle[] {
  const { drag, drift, harmPart } = POISON.cloud;
  const slow = (1 - Math.exp(-drag * ahead)) / drag;
  const now = control.clouds
    .filter((cloud) => cloudThickness(control, cloud) > 0.15)
    .map((cloud) => ({
      x: cloud.x + cloud.speedX * slow + drift.x * ahead,
      y: cloud.y + cloud.speedY * slow + drift.y * ahead,
      radius: cloudRadius({ ticks: cloud.ticks + ahead / TICK_SECONDS }) * harmPart,
    }));
  return [...now, ...control.nozzles.flatMap((nozzle) => comingClouds(state, nozzle, ahead))];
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
 * Where the bot flies in the levels of the poison and of the heat, and if it fires. Undefined in other levels. `want`:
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
    ...(control === null ? [] : poisonAt(state, control, ahead)),
    ...spotsAt(state, drops, ahead),
  ]);
  const drop = dropToShoot(drops);
  const goal =
    drop === undefined
      ? want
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
  return {
    x: clamp(player.x + best.x * step, -FIELD.width / 2, FIELD.width / 2),
    y: Math.max(player.y + best.y * step, LOWEST),
    fire: under ? true : undefined,
  };
}
