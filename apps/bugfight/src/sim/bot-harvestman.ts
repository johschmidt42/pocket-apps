import { HARVESTMAN, HARVESTMAN_FOOT } from "../content/harvestman.ts";
import { clamp } from "./curves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { isHarvestmanCalm, plungeMark } from "./harvestman.ts";
import { bodyOfFeet } from "./harvestman-feet.ts";
import { lostCircles, stampMarks, sweepAngle } from "./harvestman-legs.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Harvestman } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the harvestman: it leaves the marks of the feet and of the plunge, flies out of the band
 * of a sweep, keeps off the standing feet and the lost legs, and dodges the drops. Else it flies under the body and
 * shoots. It looks at some places around it and takes the best one.
 */

/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** The bot looks at places in this many directions, in these distances. */
const DIRECTIONS = 16;
const DISTANCES = [45, 100, 180];
/** The bot likes to fly this far under the body. */
const UNDER = 330;
/** The bot keeps this much more than needed from a circle and from a drop. */
const MARGIN = 26;
const DROP_MARGIN = 22;
/** The bot looks where a drop is after these times, in seconds. */
const DROP_TIMES = [0.05, 0.15, 0.28, 0.42];

/** The circles that hurt Seven now or soon. */
function dangers(boss: Harvestman): Circle[] {
  // A mark that still follows Seven follows the bot too: it waits until the mark stands still.
  const circles: Circle[] = stampMarks(boss).filter(({ fixed }) => fixed);
  const plunge = plungeMark(boss);
  if (plunge?.fixed === true) circles.push({ ...plunge, radius: plunge.radius + 10 });
  else if (boss.state === "sitting")
    circles.push({ x: boss.x, y: boss.y, radius: HARVESTMAN.radius });
  for (const leg of boss.legs) {
    if (leg.lost !== null) {
      circles.push(...lostCircles(leg.lost));
      circles.push(
        ...lostCircles({ ...leg.lost, x: leg.lost.toX, y: leg.lost.toY, angle: leg.lost.toAngle }),
      );
    } else if (leg.lift < 0.5) {
      circles.push({ x: leg.x, y: leg.y, radius: HARVESTMAN_FOOT.radius });
    }
  }
  return circles;
}

/** True if the low leg of a sweep still comes over this place. */
function inBand(boss: Harvestman, place: Point): boolean {
  return boss.sweeps.some((sweep) => {
    const far = Math.hypot(place.x - sweep.x, place.y - sweep.y);
    if (far < sweep.inner - MARGIN - 14 || far > sweep.outer + MARGIN + 14) return false;
    // The angle of the place, in the range of the sweep: it goes through the bottom of the field.
    let angle = Math.atan2(place.y - sweep.y, place.x - sweep.x);
    if (angle > Math.PI / 2) angle -= 2 * Math.PI;
    const now = sweepAngle(sweep);
    return sweep.toAngle < sweep.fromAngle ? angle < now + 0.15 : angle > now - 0.15;
  });
}

/** How bad a place is: near a foot, a drop or a mark, or in the band of a sweep. 0 is free. */
function harmAt(
  state: GameState,
  boss: Harvestman,
  circles: readonly Circle[],
  place: Point,
): number {
  let harm = inBand(boss, place) ? 700 : 0;
  for (const { x, y, radius } of circles) {
    const free = Math.hypot(place.x - x, place.y - y) - radius - PLAYER_HIT_RADIUS;
    if (free < MARGIN) harm += 400 + (MARGIN - free) * 12;
  }
  for (const drop of state.drops) {
    for (const time of DROP_TIMES) {
      const x = drop.x + drop.speedX * time;
      const y = drop.y + drop.speedY * time;
      const free = Math.hypot(place.x - x, place.y - y) - drop.radius - PLAYER_HIT_RADIUS;
      if (free < DROP_MARGIN) harm += (260 + (DROP_MARGIN - free) * 10) / (1 + time * 4);
    }
  }
  return harm;
}

/** The place that the bot wants in the fight with the harvestman; `undefined` without it, and while it is calm. */
export function fightHarvestman(state: GameState): Point | undefined {
  const boss = bodyOfFeet(state);
  if (boss === undefined || isHarvestmanCalm(boss)) return undefined;
  const { player } = state;
  const maxX = FIELD.width / 2 - EDGE;
  const maxY = FIELD.height / 2 - EDGE;
  const wish = {
    x: clamp(boss.x, -maxX, maxX),
    y: clamp(boss.y - UNDER, -maxY + 40, -130),
  };
  const circles = dangers(boss);
  let best: Point = player;
  let least = Infinity;
  const look = (place: Point) => {
    if (Math.abs(place.x) > maxX || Math.abs(place.y) > maxY) return;
    // The way there counts too: it does not go through the middle of a mark.
    const middle = { x: (place.x + player.x) / 2, y: (place.y + player.y) / 2 };
    const harm =
      harmAt(state, boss, circles, place) +
      harmAt(state, boss, circles, middle) * 0.4 +
      Math.hypot(place.x - wish.x, (place.y - wish.y) * 0.5) * 0.6;
    if (harm < least) {
      least = harm;
      best = place;
    }
  };
  look({ x: player.x, y: player.y });
  for (let index = 0; index < DIRECTIONS; index++) {
    const angle = (index * 2 * Math.PI) / DIRECTIONS;
    for (const distance of DISTANCES)
      look({
        x: player.x + Math.cos(angle) * distance,
        y: player.y + Math.sin(angle) * distance,
      });
  }
  return best;
}
