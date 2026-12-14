import { GIANT_MOSQUITO as BOSS, HATCHLING, LILY_PAD } from "../content/giantmosquito.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  fromLine,
  giantMosquitoKeep,
  giantMosquitoOf,
  legLanes,
  openNeedles,
  openTime,
} from "./giantmosquito.ts";
import { ringTouches } from "./mosquito-song.ts";
import { padAt, ticksLeft } from "./mosquito-stabs.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type GiantMosquito } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the giant mosquito. It looks at many places around it. For each one, it flies there in its
 * mind and looks what hits it on the way and after it: the marks of her needle, the rings of her whine, her legs, her
 * needles and her children. It takes the best safe place near its goal. Its goal is under her; it lures her needle into a
 * leaf of a water lily, and in the mist it stays under the one with the mirror image.
 */

/** The speed of the bot, as in `bot.ts`. */
const SPEED = 700;
/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** The bot looks in this many directions, at these distances. */
const DIRECTIONS = 16;
const REACHES = [16, 34, 54, 78, 110, 160, 240];
/** It looks this far ahead, in this step (seconds). */
const AHEAD = 0.48;
const STEP = 0.06;
const TIMES = Array.from({ length: Math.round(AHEAD / STEP) + 1 }, (_, index) => index * STEP);
/** The bot keeps this far more from each danger than it must. */
const MARGIN = 6;
/** The bot stays with its last choice, if no other place is better than this. Else it turns back and forth between two. */
const STAY = 45;
/** It looks again after this time, as the eye of a player: else no attack would ever hit it. */
const LOOK_SECONDS = 0.25;
/** The cost of a hit: a later one is a little less bad, because something can change until then. */
const HIT = 2200;

/** True if something hits this place in this time from now (seconds). */
type Danger = (at: Point, seconds: number) => boolean;

/** The place of the bot on its way to `to` after some seconds. */
function onWay(from: Point, to: Point, seconds: number): Point {
  const way = Math.hypot(to.x - from.x, to.y - from.y);
  const part = way < 1 ? 1 : Math.min((seconds * SPEED) / way, 1);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/** The marks that strike soon and near. A mark that still follows Seven says nothing yet. */
function markDangers(boss: GiantMosquito, player: Point): Danger[] {
  const { radius, strikeSeconds, lockSeconds } = BOSS.stab;
  const keep = radius + PLAYER_HIT_RADIUS + MARGIN;
  return boss.marks
    .filter((mark) => {
      const left = ticksLeft(mark) * TICK_SECONDS;
      if (left < -strikeSeconds || left > AHEAD) return false;
      if (mark.kind === "stab" && left > lockSeconds) return false;
      return Math.hypot(mark.x - player.x, mark.y - player.y) < 420;
    })
    .map((mark) => {
      const from = ticksLeft(mark) * TICK_SECONDS;
      return (at, seconds) =>
        seconds > from - STEP &&
        seconds < from + strikeSeconds + STEP &&
        Math.hypot(at.x - mark.x, at.y - mark.y) < keep;
    });
}

/** The lanes of her legs: they slap at a known time. */
function legDangers(boss: GiantMosquito): Danger[] {
  if (boss.state !== "raising" && boss.state !== "slapping") return [];
  const { raiseSeconds, nextSeconds, half, slapSeconds } = BOSS.legs;
  const raise = ticksOf(boss.fired === 0 ? raiseSeconds : nextSeconds);
  const wait = boss.state === "raising" ? raise - boss.stateTicks : -boss.stateTicks;
  return legLanes(boss).map(({ from, to, after }) => {
    const start = (wait + after) * TICK_SECONDS;
    return (at, seconds) =>
      seconds > start - STEP &&
      seconds < start + slapSeconds + STEP &&
      fromLine(at, from, to) < half + PLAYER_HIT_RADIUS + MARGIN;
  });
}

/** Her six needles before they fly: the bot must not stay at the place to which they all point. */
function needleDangers(boss: GiantMosquito): Danger[] {
  if (boss.state !== "opening") return [];
  const left = openTime(boss) - boss.stateTicks * TICK_SECONDS;
  if (left > BOSS.needles.lockSeconds) return [];
  const { speed, radius } = BOSS.needles;
  const { from, to } = openNeedles(boss);
  return from.map((start) => {
    const far = Math.max(Math.hypot(to.x - start.x, to.y - start.y), 1);
    return (at, seconds) => {
      const way = Math.max(seconds - left, 0) * speed;
      const x = start.x + ((to.x - start.x) / far) * way;
      const y = start.y + ((to.y - start.y) / far) * way;
      return Math.hypot(at.x - x, at.y - y) < radius + PLAYER_HIT_RADIUS + MARGIN;
    };
  });
}

/** An enemy of the fight: its body, and the lane of a young mosquito that stings. */
function bodyDanger(enemy: Enemy): Danger | null {
  const within =
    (keep: number): Danger =>
    (at) =>
      Math.hypot(at.x - enemy.x, at.y - enemy.y) < keep;
  if (enemy.kind === "giantmosquito") {
    const keep = giantMosquitoKeep(enemy);
    return keep === null ? null : within(keep - 40);
  }
  if (enemy.kind !== "hatchling") return within(80);
  const keep = HATCHLING.radius + PLAYER_HIT_RADIUS + MARGIN;
  if (enemy.state !== "warning" && enemy.state !== "stinging") return within(keep);
  const wait =
    enemy.state === "warning" ? HATCHLING.warnSeconds - enemy.stateTicks * TICK_SECONDS : 0;
  return (at, seconds) => {
    const way = Math.max(seconds - wait, 0) * HATCHLING.speed;
    const x = enemy.x + enemy.aimX * way;
    const y = enemy.y + enemy.aimY * way;
    return Math.hypot(at.x - x, at.y - y) < keep;
  };
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: GiantMosquito): Danger[] {
  const { speed } = BOSS.whine;
  return [
    ...markDangers(boss, state.player),
    ...legDangers(boss),
    ...needleDangers(boss),
    ...boss.rings.map(
      (ring): Danger =>
        (at, seconds) =>
          ringTouches(ring, at, ring.radius + speed[ring.pitch] * seconds, 8),
    ),
    ...state.drops.map((drop): Danger => {
      const keep = drop.radius + PLAYER_HIT_RADIUS + MARGIN;
      return (at, seconds) =>
        Math.hypot(at.x - drop.x - drop.speedX * seconds, at.y - drop.y - drop.speedY * seconds) <
        keep;
    }),
    ...state.enemies.map(bodyDanger).filter((danger) => danger !== null),
  ];
}

/** The cost of the hits on the way to a place and at it. */
function costOf(player: Point, to: Point, dangers: readonly Danger[]): number {
  if (Math.abs(to.x) > FIELD.width / 2 - EDGE || Math.abs(to.y) > FIELD.height / 2 - EDGE)
    return 3 * HIT;
  let cost = 0;
  for (const seconds of TIMES) {
    const at = onWay(player, to, seconds);
    if (dangers.some((hits) => hits(at, seconds))) cost += HIT * (1 - seconds / 2);
  }
  return cost;
}

/** The place in the middle of the gap of the ring that comes to the bot next. */
function gapPlace(boss: GiantMosquito, player: Point): Point | null {
  const { speed } = BOSS.whine;
  const next = boss.rings
    .map((ring) => {
      const far = Math.hypot(player.x - ring.x, player.y - ring.y);
      return { ring, far, seconds: (far - ring.radius) / speed[ring.pitch] };
    })
    .filter(({ seconds }) => seconds > -0.1)
    .toSorted((a, b) => a.seconds - b.seconds)[0];
  if (next === undefined || next.seconds > 1.6) return null;
  return { x: next.ring.gapX, y: BOSS.whine.gapY };
}

/** A leaf near the bot: there it waits for her needle. */
function lurePlace(boss: GiantMosquito, player: Point): Point | null {
  const mark = boss.marks.findLast(({ kind }) => kind === "stab");
  if (boss.state !== "aiming" || mark === undefined) return null;
  const left = ticksLeft(mark) * TICK_SECONDS - BOSS.stab.lockSeconds;
  if (left <= 0) return null;
  const near = boss.pads.find((pad) => {
    const far = Math.hypot(pad.x - player.x, pad.y - player.y);
    return padAt(boss, pad) === pad && (far - LILY_PAD.radius * 0.6) / BOSS.stab.follow < left;
  });
  return near ?? null;
}

/** The goal of the bot: a gap, a leaf, or the place under her. */
function goalOf(state: GameState, boss: GiantMosquito, want: Point): Point {
  const { player } = state;
  const place = gapPlace(boss, player) ?? lurePlace(boss, player);
  if (place !== null) return place;
  const under = boss.state === "dancing" || boss.state === "posing" || boss.state === "drinking";
  return { x: under ? boss.x : want.x, y: -300 };
}

/**
 * Makes the part of a bot that fights the giant mosquito. It remembers the place to which it flies. It returns `undefined`
 * without her.
 */
export function createMosquitoPilot(): (state: GameState, want: Point) => Point | undefined {
  let last: Point | null = null;
  let now: Point | null = null;
  let waitTicks = 0;
  const look = (state: GameState, boss: GiantMosquito, want: Point): Point => {
    const { player } = state;
    const goal = goalOf(state, boss, want);
    const dangers = dangersOf(state, boss);
    const wayOf = (place: Point) =>
      0.5 * Math.hypot(place.x - goal.x, place.y - goal.y) +
      0.4 * Math.hypot(place.x - player.x, place.y - player.y);
    const places: Point[] = [goal, player];
    for (let direction = 0; direction < DIRECTIONS; direction++) {
      const angle = (direction / DIRECTIONS) * 2 * Math.PI;
      for (const reach of REACHES)
        places.push({
          x: player.x + Math.cos(angle) * reach,
          y: player.y + Math.sin(angle) * reach,
        });
    }
    if (costOf(player, goal, dangers) === 0) {
      last = null;
      return goal;
    }
    let best = last ?? player;
    let least = wayOf(best) - STAY + costOf(player, best, dangers);
    for (const place of places) {
      const way = wayOf(place);
      // A place that is farther than the best one is not looked at.
      if (way >= least) continue;
      const cost = way + costOf(player, place, dangers);
      if (cost >= least) continue;
      best = place;
      least = cost;
    }
    last = { x: best.x, y: best.y };
    return last;
  };
  return (state, want) => {
    const boss = giantMosquitoOf(state);
    if (boss === undefined) return undefined;
    waitTicks -= 1;
    if (now === null || waitTicks <= 0) {
      now = look(state, boss, want);
      waitTicks = ticksOf(LOOK_SECONDS);
    }
    return now;
  };
}
