import { BIKER_BEE, BIKER_POST, BLACK_BIKER as BOSS } from "../content/blackbiker.ts";
import { ramAimSeconds, ramEnd } from "./blackbiker-attacks.ts";
import { bikerAfter, bikerPhase, bikerPostOf, blackBikerOf } from "./blackbiker-body.ts";
import { bikerBeesOf } from "./blackbiker-gang.ts";
import { onRoad, roadLength } from "./blackbiker-roads.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import type { BlackBiker, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Black Biker: as a player, it reads the dust. It keeps off the next part of the road, off
 * the line of the ram (it likes a place with the post between them), off the burning sparks, off the gang, and out of the
 * way of the splinters. Else it flies under the body, as with each enemy.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [80, 170, 280, 400];
/** It keeps this far from the middle of a road and of a line: the wings and the body of the biker, and a reserve. */
const ROAD_KEEP = BOSS.radius + 78;
/** It looks this far ahead on the road, in seconds. Before the start, it sees all of the first part. */
const AHEAD_SECONDS = 1;
const ROAD_PART = 70;
/** As a player, the bot needs this time to see that an aim is fixed. */
const SEES_SECONDS = 0.1;
/** With this many drops this near, it looks for a way through all of them. */
const MANY_DROPS = 2;
const NEAR_DROPS = 170;
/** The speed with which the bot counts, in field units per second. */
const SPEED = 720;

/** The next part of its road, as short lines. */
function roadDangers(boss: BlackBiker): Danger[] {
  const { straight, curve } = bikerPhase(boss);
  const near = boss.state === "revving" && !bikerAfter(boss, bikerPhase(boss).revSeconds * 0.45);
  if (near || boss.road.length === 0) return [];
  const reach = AHEAD_SECONDS * ((straight + curve) / 2);
  const parts: Danger[] = [];
  const add = (road: BlackBiker["road"], from: number, to: number) => {
    const end = Math.min(to, roadLength(road));
    for (let way = from; way < end; way += ROAD_PART)
      parts.push({ from: onRoad(road, way), to: onRoad(road, way + ROAD_PART), keep: ROAD_KEEP });
  };
  add(boss.road, boss.along, boss.along + reach);
  const rest = boss.along + reach - roadLength(boss.road);
  if (rest > 0 && boss.nextRoad.length > 0) add(boss.nextRoad, 0, rest);
  return parts;
}

/** All areas that the attacks of the Black Biker will hit soon. */
function dangersOf(state: GameState, boss: BlackBiker): Danger[] {
  const dangers: Danger[] = [];
  if (boss.state === "revving" || boss.state === "racing") dangers.push(...roadDangers(boss));
  if (
    boss.state === "aiming" &&
    bikerAfter(boss, ramAimSeconds(boss) - BOSS.ram.lockSeconds + SEES_SECONDS)
  )
    dangers.push({ from: boss, to: ramEnd(boss), keep: ROAD_KEEP });
  if (boss.state === "ramming" || boss.state === "skidding")
    dangers.push({ from: boss, to: { x: boss.toX, y: boss.toY }, keep: ROAD_KEEP });
  if (boss.state === "parking" || boss.state === "burning")
    dangers.push({ from: boss, to: { x: boss.x, y: BOSS.burnout.y }, keep: BOSS.hover.keep });
  for (const ember of boss.embers)
    dangers.push({ from: ember, to: ember, keep: BOSS.race.emberRadius + 34 });
  for (const bee of bikerBeesOf(state)) {
    dangers.push({ from: bee, to: bee, keep: BIKER_BEE.radius + 62 });
    if (bee.state !== "aiming" && bee.state !== "darting") continue;
    const end = { x: bee.x + bee.aimX * 900, y: bee.y + bee.aimY * 900 };
    dangers.push({ from: bee, to: end, keep: BIKER_BEE.radius + 46 });
  }
  return dangers;
}

/** While the ram aims, the place under the post, so that the post lies between the biker and Seven; else null. */
export function behindPost(state: GameState, boss: BlackBiker): Point | null {
  const post = bikerPostOf(state);
  if (boss.state !== "aiming" || post?.state !== "lying" || boss.y < post.y + 60) return null;
  const from = { x: post.x - boss.x, y: post.y - boss.y };
  const far = Math.max(Math.hypot(from.x, from.y), 1);
  const beyond = BIKER_POST.thick + 150;
  return { x: post.x + (from.x / far) * beyond, y: post.y + (from.y / far) * beyond };
}

/** The place that the bot wants in the fight with the Black Biker; `undefined` if the usual place is good. */
export function fightBlackBiker(state: GameState, usual: Point): Point | undefined {
  const boss = blackBikerOf(state);
  if (boss === undefined) return undefined;
  const { player } = state;
  const cover = behindPost(state, boss);
  const want = cover ?? usual;
  const dangers = dangersOf(state, boss);
  const near = state.drops.filter(
    (drop) => Math.hypot(drop.x - player.x, drop.y - player.y) < NEAR_DROPS,
  );
  if (dangers.length === 0 && near.length < MANY_DROPS) return cover ?? undefined;
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceToLine(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(drop.radius + 40 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  // The danger at a place and on the way to it, where the drops will be then.
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / SPEED,
      );
    return dangerAt(place, far / SPEED) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1));
  };
  if (dangerOf(want) === 0) return cover ?? undefined;
  let best = want;
  let least = Infinity;
  const places = [want, { x: player.x, y: player.y }];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const far of DISTANCES)
      places.push({ x: player.x + Math.cos(angle) * far, y: player.y + Math.sin(angle) * far });
  }
  for (const place of places) {
    const score = dangerOf(place) * 100 + Math.hypot(place.x - want.x, place.y - want.y);
    if (score >= least) continue;
    least = score;
    best = place;
  }
  return best;
}
