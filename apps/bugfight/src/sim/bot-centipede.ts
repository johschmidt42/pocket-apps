import { CENTIPEDE, CENTIPEDE_SEGMENT } from "../content/centipede.ts";
import { burstMark, isCentipedeCalm, isCentipedeUntouchable } from "./centipede.ts";
import { headOf } from "./centipede-body.ts";
import { placeOn } from "./centipede-ways.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { PLAYER_HIT_RADIUS, type Centipede, type GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the giant centipede: it leaves the ring through the gap, gets away from the mark of the
 * burst, keeps off the way in front of the head and off the body, and dodges the venom. Else it flies under the head and
 * shoots. It looks at some places around it and takes the best one.
 */

/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** The bot looks at places in this many directions, in these distances. */
const DIRECTIONS = 16;
const DISTANCES = [45, 100, 180];
/** The bot keeps off the way of the head that it crawls in this time, in seconds. */
const LOOK_AHEAD_SECONDS = 0.75;
/** The bot likes to fly this far under the head. */
const UNDER = 330;
/** The bot keeps this much more than needed from a body and from a drop. */
const BODY_MARGIN = 38;
const DROP_MARGIN = 22;
/** The bot looks where a drop is after these times, in seconds. */
const DROP_TIMES = [0.05, 0.15, 0.28, 0.42];

/** The circles that hurt Seven now or soon: the body, the way in front of the head, the mark of the burst. */
function dangers(state: GameState, boss: Centipede): Circle[] {
  const circles: Circle[] = [];
  const mark = burstMark(boss);
  if (mark !== null) circles.push({ ...mark, radius: CENTIPEDE.dive.reach + 30 });
  for (const enemy of state.enemies) {
    if (enemy.kind === "centipedesegment" && enemy.state === "crawling")
      circles.push({ x: enemy.x, y: enemy.y, radius: CENTIPEDE_SEGMENT.radius });
  }
  if (isCentipedeCalm(boss)) return circles;
  const ahead = boss.state === "tensing" ? 1400 : Math.max(boss.speed, 250) * LOOK_AHEAD_SECONDS;
  const end = boss.track.at(-1)?.at ?? 0;
  for (let way = 0; way <= ahead && boss.crawled + way <= end; way += 45) {
    const at = placeOn(boss.track, boss.crawled + way);
    if (at.up > 0.4) circles.push({ x: at.x, y: at.y, radius: CENTIPEDE.radius });
  }
  return circles;
}

/** How bad a place is: near a body, a drop or an edge. 0 is free. */
function harmAt(state: GameState, circles: readonly Circle[], place: Point): number {
  let harm = 0;
  for (const { x, y, radius } of circles) {
    const free = Math.hypot(place.x - x, place.y - y) - radius - PLAYER_HIT_RADIUS;
    if (free < BODY_MARGIN) harm += 400 + (BODY_MARGIN - free) * 12;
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

/** The way out of the ring: along the middle of the gap. `undefined` out of the ring. */
function wayOut(player: Point, boss: Centipede): Point | undefined {
  const { ring } = boss;
  if (ring === null) return undefined;
  const reach = ring.radius + CENTIPEDE.radius + 25;
  if (Math.hypot(player.x - boss.markX, player.y - boss.markY) > reach) return undefined;
  const far = ring.radius + 150;
  return { x: boss.markX + Math.cos(ring.gap) * far, y: boss.markY + Math.sin(ring.gap) * far };
}

/** The place that the bot wants in the fight with the giant centipede; `undefined` without it. */
export function fightCentipede(state: GameState): Point | undefined {
  const boss = headOf(state);
  if (boss === undefined || isCentipedeUntouchable(boss)) return undefined;
  const { player } = state;
  const out = wayOut(player, boss);
  if (out !== undefined) return out;
  const maxX = FIELD.width / 2 - EDGE;
  const maxY = FIELD.height / 2 - EDGE;
  const wish = {
    x: boss.up > 0.5 ? Math.min(Math.max(boss.x, -maxX), maxX) : player.x,
    y: Math.min(Math.max(boss.y - UNDER, -maxY + 60), -120),
  };
  const circles = dangers(state, boss);
  let best: Point = player;
  let least = Infinity;
  const look = (place: Point) => {
    if (Math.abs(place.x) > maxX || Math.abs(place.y) > maxY) return;
    const harm =
      harmAt(state, circles, place) + Math.hypot(place.x - wish.x, (place.y - wish.y) * 0.6) * 0.6;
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
