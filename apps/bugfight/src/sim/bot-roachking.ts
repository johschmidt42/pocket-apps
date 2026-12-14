import {
  ROACH_BONE as BONE,
  ROACH_KING as BOSS,
  ROACH_POTATO as POTATO,
} from "../content/roachking.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import { headOf } from "./roachkinghead.ts";
import { blowingSeconds, bonePlace, boneSeconds, insideSteam } from "./roachking-things.ts";
import { chargePath, flutterAt } from "./roachking-ways.ts";
import { isRoachKingOpen, isRoachKingUntouchable, roachKingOf } from "./roachking.ts";
import type { GameState, RoachKing } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Cockroach King: it goes to the half of the field that his antenna does not reach, off the
 * way of his body, his bones and his steam. Else it flies under him, under his head while it gives an order, or under the
 * ball of the big lamp when the switch is ready.
 */

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** Its height while it is safe. */
const HEIGHT = -270;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [70, 150, 260, 400];

/** True from the moment when he lifts his antenna until its sweep is over. */
const isWhipping = ({ state }: RoachKing): boolean => state === "winding" || state === "whipping";

/** How dangerous a place is: 0 is safe. Each danger adds the units that are missing to its border. */
function dangerAt(state: GameState, boss: RoachKing, place: Point): number {
  let sum = 0;
  const add = (keep: number, far: number) => {
    sum += Math.max(keep - far, 0);
  };
  add(0, FIELD.width / 2 - EDGE - Math.abs(place.x));
  add(0, FIELD.height / 2 - EDGE - Math.abs(place.y));
  if (isWhipping(boss)) add(70, -place.x * boss.side);
  for (const bone of boss.bones) {
    for (const later of [0, 0.2, 0.4]) {
      const at = bonePlace(bone, boneSeconds(bone) + later);
      add(BONE.radius + 60, Math.hypot(at.x - place.x, at.y - place.y));
    }
  }
  for (const { toX, toY } of boss.potatoes)
    add(POTATO.reach + 30, Math.hypot(toX - place.x, toY - place.y));
  for (const jet of boss.jets) {
    if (blowingSeconds(jet) > -0.85) sum += Math.max(insideSteam(jet, place) + 34, 0);
  }
  if (boss.state === "pawing" && !boss.wrong) {
    const head = headOf(state);
    const mark = { x: head?.markX ?? 0, y: head?.markY ?? 0 };
    const [first] = chargePath(boss, mark, 1);
    if (first !== undefined) add(BOSS.radius + 75, distanceToLine({ from: boss, to: first }, place));
  }
  if (boss.state === "charging") {
    let from: Point = boss;
    for (const to of boss.path.slice(boss.leg, boss.leg + 2)) {
      add(BOSS.radius + 75, distanceToLine({ from, to }, place));
      from = to;
    }
  }
  if (boss.state === "fluttering") {
    const now = boss.stateTicks * TICK_SECONDS;
    for (const later of [0, 0.15, 0.3, 0.45, 0.6]) {
      const at = flutterAt(boss, now + later);
      add(BOSS.radius + 90, Math.hypot(at.x - place.x, at.y - place.y));
    }
  } else if (boss.state !== "charging") {
    add(BOSS.radius + 130, Math.hypot(boss.x - place.x, boss.y - place.y));
  }
  for (const enemy of state.enemies) {
    if (enemy.kind === "roachkinghead" && enemy.state !== "waiting")
      add(140, Math.hypot(enemy.x - place.x, enemy.y - place.y));
    if (enemy.kind !== "cockroach" || enemy.duty === "servant") continue;
    const runs = enemy.state === "marching" || enemy.state === "peeking" ? 0.3 * 300 : 0;
    const to = { x: enemy.x + enemy.aimX * runs, y: enemy.y + enemy.aimY * runs };
    add(62, distanceToLine({ from: enemy, to }, place));
  }
  for (const drop of state.drops) {
    const to = { x: drop.x + drop.speedX * 0.3, y: drop.y + drop.speedY * 0.3 };
    add(drop.radius + 42, distanceToLine({ from: drop, to }, place));
  }
  return sum;
}

/** The place that the bot wants when nothing is dangerous. */
function goalOf(state: GameState, boss: RoachKing): Point {
  const head = headOf(state);
  const lamp = state.lamps.find(({ ball }) => ball !== null);
  const ready = lamp !== undefined && lamp.flareTicks === 0 && lamp.restTicks === 0;
  const busy = isRoachKingUntouchable(boss) || isRoachKingOpen(boss);
  if (ready && !busy && lamp.ball !== null) return { x: lamp.ball.x, y: HEIGHT };
  if (boss.beheaded && boss.state !== "dizzy" && head !== undefined && !boss.wary)
    return { x: head.x, y: HEIGHT };
  return { x: boss.x, y: HEIGHT };
}

/** The place that the bot wants in the fight with the Cockroach King. Without him, `undefined`. It always fires. */
export function fightRoachKing(state: GameState): (Point & { fire: boolean }) | undefined {
  const boss = roachKingOf(state);
  if (boss === undefined || boss.state === "waiting") return undefined;
  const { player } = state;
  const fire = !isRoachKingUntouchable(boss);
  const want = goalOf(state, boss);
  /** The danger at a place and on the way to it: it does not cross the way of the body. */
  const dangerOf = (place: Point) => {
    const on = (part: number) =>
      dangerAt(state, boss, {
        x: player.x + (place.x - player.x) * part,
        y: player.y + (place.y - player.y) * part,
      });
    return on(1) + (on(0.2) + on(0.5)) * 0.6;
  };
  const places = [want, { x: player.x, y: player.y }];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const far of DISTANCES)
      places.push({ x: player.x + Math.cos(angle) * far, y: player.y + Math.sin(angle) * far });
  }
  let best = want;
  let least = Infinity;
  for (const place of places) {
    const score = dangerOf(place) * 100 + Math.hypot(place.x - want.x, place.y - want.y);
    if (score >= least) continue;
    least = score;
    best = place;
  }
  return { ...best, fire };
}
