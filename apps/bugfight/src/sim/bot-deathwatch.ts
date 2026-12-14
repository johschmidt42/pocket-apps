import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { clamp } from "./curves.ts";
import { circlesOf, headAt, isInReach, PLACES } from "./deathwatch-barrel.ts";
import {
  handCircles,
  handsAhead,
  hourOf,
  hourVector,
  strikeTouches,
  toGap,
} from "./deathwatch-clock.ts";
import { discAhead, discOf } from "./deathwatch-flight.ts";
import { deathwatchOf, isDeathwatchHarmless, isDeathwatchUntouchable } from "./deathwatch.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import { PLAYER_HIT_RADIUS, type Deathwatch, type GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Deathwatch: it stays under the head, or under the place of the knocks. It looks at some
 * places around it and takes the best one: between the hands of the clock, in the gap of a ring of shock, off the way of the
 * pendulum. It does not shoot at the beetle while that plays dead.
 */

/** The bot stays this far from the edges of the field. */
const EDGE = 22;
/** The bot looks at places in this many directions, in these distances. */
const DIRECTIONS = 16;
const DISTANCES = [35, 85, 160, 260, 420];
/** It flies so fast (`bot.ts`), and it looks at the dangers so long after it is at a place, in seconds. */
const SPEED = 700;
const LOOKS = [0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.65, 0.85, 1.1];
/** It keeps this much more than needed from a danger. */
const MARGIN = 20;

/** A place on its left is so much worse: else the bot changes its mind in each tick, and stays in the middle. */
const LEFT = 45;

/** All that hurts at a time from now, as circles. */
function dangersAt(state: GameState, boss: Deathwatch, time: number): Circle[] {
  const ahead = Math.round(time / TICK_SECONDS);
  const circles: Circle[] = [];
  if (boss.barrel !== null) circles.push(...circlesOf(boss.barrel));
  if (boss.clock !== null && !isDeathwatchUntouchable(boss)) {
    const { long, short } = boss.state === "striking" ? boss.clock : handsAhead(boss.clock, ahead);
    circles.push(...handCircles(long, BOSS.clock.long), ...handCircles(short, BOSS.clock.short));
  }
  for (const enemy of state.enemies)
    if (enemy.kind === "deathwatchpart" && enemy.role === "cork")
      circles.push({
        x: enemy.x + enemy.speedX * time,
        y: enemy.y + enemy.speedY * time,
        radius: BOSS.cork.radius,
      });
  const disc = discOf(state);
  if (disc !== undefined) circles.push({ ...discAhead(disc, ahead), radius: BOSS.pendulum.radius });
  if (!isDeathwatchHarmless(boss)) circles.push({ x: boss.x, y: boss.y, radius: BOSS.radius });
  return circles;
}

/** How bad a place is at this time from now. */
function harmAt(
  state: GameState,
  boss: Deathwatch,
  circles: readonly Circle[],
  place: Point,
  time: number,
): number {
  let harm = 0;
  const near = (free: number, weight: number) => {
    if (free < MARGIN) harm += (weight + (MARGIN - free) * 12) / (1 + time * 2);
  };
  for (const { x, y, radius } of circles)
    near(Math.hypot(place.x - x, place.y - y) - radius * 0.85 - PLAYER_HIT_RADIUS, 420);
  for (const drop of state.drops) {
    const x = drop.x + drop.speedX * time;
    const y = drop.y + drop.speedY * time;
    near(Math.hypot(place.x - x, place.y - y) - drop.radius - PLAYER_HIT_RADIUS, 420);
  }
  for (const { radius, gap } of boss.rings) {
    const ring = { radius: radius + BOSS.clock.ring.speed * time, gap };
    if (strikeTouches(ring, place, PLAYER_HIT_RADIUS + 8)) harm += 460 / (1 + time * 2);
  }
  return harm;
}

/** How bad a place is for the way of its ram. */
function harmOfRam(boss: Deathwatch, place: Point): number {
  if (boss.state !== "humming" && boss.state !== "ramming") return 0;
  const from = { x: boss.x, y: boss.y };
  const far = distanceToLine({ from, to: { x: boss.toX, y: boss.toY } }, place);
  const free = far - BOSS.radius - PLAYER_HIT_RADIUS - 25;
  return free < 0 ? 600 - free * 4 : 0;
}

/** It keeps so far from the middle of the way of the ram. */
const BESIDE_RAM = BOSS.radius + PLAYER_HIT_RADIUS + 45;

/** The place beside the way of the ram, on the side on which the bot is. Near the edge, it is the side of the middle. */
function besideRam(boss: Deathwatch, player: Point): Point | undefined {
  if (boss.state !== "humming" && boss.state !== "ramming") return undefined;
  const far = Math.max(Math.hypot(boss.toX - boss.x, boss.toY - boss.y), 1);
  const across = { x: -(boss.toY - boss.y) / far, y: (boss.toX - boss.x) / far };
  const off = (player.x - boss.x) * across.x + (player.y - boss.y) * across.y;
  const edge = FIELD.width / 2 - 200;
  const side = Math.abs(player.x) > edge ? -Math.sign(player.x * across.x) : off < 0 ? -1 : 1;
  const way = side * BESIDE_RAM - off;
  if (way * side < 0) return player;
  return { x: player.x + across.x * way, y: player.y + across.y * way };
}

/** Where its head is, or will be: the bot waits under it. */
function aimOf(boss: Deathwatch): Point {
  const { barrel } = boss;
  if (barrel === null) return boss;
  if (boss.state === "knocking" || boss.state === "peeking" || boss.state === "lovesick")
    return headAt(barrel, boss.place, 1);
  // While it listens, the bot knocks at the place that is easiest to reach.
  const place = PLACES.findIndex((_, index) => isInReach(barrel, index));
  return boss.state === "listening" ? headAt(barrel, place, 0.5) : { x: barrel.x, y: barrel.y };
}

/** The bot waits this far below the beetle on the clock, and it waits for the rings of shock on this circle. */
const UNDER = 330;
const RING_SIDE = 375;

/** The bot looks so far ahead for the long hand, in seconds, and keeps so many hours away from it. */
const HAND_LOOKS = [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6];
const HOURS_FREE = 1.1;
/** At the lower edge of the field, the bot is below the tip of the long hand: it waits there while the hand passes the 6. */
const UNDER_TIP = -426;
const PASSES = 1.6;

/** The place under the clock to which the long hand does not come soon, as near to the middle as possible. */
function besideHand(boss: Deathwatch, player: Point): Point | undefined {
  const { clock } = boss;
  if (clock === null || boss.state !== "ticking") return undefined;
  const hands = HAND_LOOKS.map((time) => handsAhead(clock, time / TICK_SECONDS).long);
  if (hands.slice(0, 5).some((hand) => Math.abs((((hand % 12) + 12) % 12) - 6) < PASSES))
    return { x: BOSS.clock.x, y: UNDER_TIP };
  const now = hourOf(player);
  let best = 6;
  let least = Infinity;
  for (let hour = 3.6; hour < 8.5; hour += 0.3) {
    let harm = Math.abs(hour - 6) * 0.6 + Math.abs(hour - now) * 0.25;
    for (const [index, hand] of hands.entries()) {
      const apart = Math.abs(((((hand - hour + 6) % 12) + 12) % 12) - 6);
      if (apart < HOURS_FREE) harm += (HOURS_FREE - apart + 1) * (2 - index * 0.15);
    }
    if (harm >= least) continue;
    least = harm;
    best = hour;
  }
  const at = hourVector(best);
  return { x: BOSS.clock.x + at.x * RING_SIDE, y: BOSS.clock.y + at.y * RING_SIDE };
}

/** The place in the gap of the ring that comes next, or of the next ring that the clock strikes. */
function gapPlace(boss: Deathwatch, player: Point): Point | undefined {
  const { clock } = boss;
  if (clock === null || boss.state !== "striking") return undefined;
  const far = Math.hypot(player.x - BOSS.clock.x, player.y - BOSS.clock.y);
  const next = boss.rings.find(({ radius }) => radius < far + 40);
  if (next === undefined && clock.strikes === 0) return undefined;
  const hour = hourOf(player);
  const at = hourVector(hour + toGap(next?.gap ?? clock.gap, hour));
  return { x: BOSS.clock.x + at.x * RING_SIDE, y: BOSS.clock.y + at.y * RING_SIDE };
}

/** The place that the bot wants in the fight with the Deathwatch; `undefined` without it, and while it waits. */
export function fightDeathwatch(state: GameState): (Point & { fire: boolean }) | undefined {
  const boss = deathwatchOf(state);
  if (boss === undefined || boss.state === "waiting") return undefined;
  const { player } = state;
  const maxX = FIELD.width / 2 - EDGE;
  const maxY = FIELD.height / 2 - EDGE;
  const aim = aimOf(boss);
  const wish = gapPlace(boss, player) ??
    besideHand(boss, player) ??
    besideRam(boss, player) ?? {
      x: clamp(aim.x, -maxX, maxX),
      y: clamp(aim.y - (boss.clock === null ? 280 : UNDER), -maxY + 60, -150),
    };
  // It does not wake a beetle that plays dead.
  const asleep = boss.state === "falling" || boss.state === "feigning";
  const fire =
    !asleep && !isDeathwatchUntouchable(boss) && Math.abs(player.x - aim.x) < BOSS.radius + 25;
  const times = LOOKS.map((time) => ({ time, circles: dangersAt(state, boss, time) }));
  let best: Point = player;
  let least = Infinity;
  const look = (place: Point) => {
    if (Math.abs(place.x) > maxX || Math.abs(place.y) > maxY) return;
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const arrive = far / SPEED;
    let harm = Math.abs(place.x - wish.x) * 0.8 + Math.abs(place.y - wish.y) * 0.3;
    if (place.x < player.x) harm += LEFT;
    if (harm < least) harm += harmOfRam(boss, place);
    for (const { time, circles } of times) {
      if (harm >= least) return;
      // Before it arrives, it is on its way.
      const part = arrive === 0 ? 1 : Math.min(time / arrive, 1);
      const at = {
        x: player.x + (place.x - player.x) * part,
        y: player.y + (place.y - player.y) * part,
      };
      harm += harmAt(state, boss, circles, at, time);
    }
    if (harm >= least) return;
    least = harm;
    best = place;
  };
  look({ x: player.x, y: player.y });
  const gap = Math.max(Math.hypot(wish.x - player.x, wish.y - player.y), 1);
  const step = Math.min(gap, 120) / gap;
  look({ x: player.x + (wish.x - player.x) * step, y: player.y + (wish.y - player.y) * step });
  for (let index = 0; index < DIRECTIONS; index++) {
    const angle = (index * 2 * Math.PI) / DIRECTIONS;
    for (const distance of DISTANCES)
      look({
        x: player.x + Math.cos(angle) * distance,
        y: player.y + Math.sin(angle) * distance,
      });
  }
  return { ...best, fire };
}
