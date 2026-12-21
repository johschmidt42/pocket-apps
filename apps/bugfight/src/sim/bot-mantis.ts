import { MANTIS as BOSS, MANTIS_NYMPH } from "../content/mantis.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { alongLine } from "./geometry.ts";
import { isMantisHarmless, mantisFactor } from "./mantis.ts";
import { oothecasOf } from "./mantis-brood.ts";
import { bodyCircles, inLane, mantisOf, mantisTargets, strikeIn } from "./mantis-lanes.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Mantis } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the praying mantis: it gets out of the lane of her strike when it shows, keeps off her
 * body, her nymphs and her shots, and breaks her egg cases. In her weak moments it flies under her and fires; while she
 * prays it waits out of her reach, as a player does.
 */

/** The bot flies at this speed, in field units per second (as in `bot.ts`). */
const SPEED = 700;
/** The places that the bot looks at: in so many directions, at these distances. */
const DIRECTIONS = 16;
const REACHES = [60, 130, 220, 330];
/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** It looks this far ahead, in this step (seconds). */
const AHEAD = 0.48;
const STEP = 0.06;
const TIMES = Array.from({ length: Math.round(AHEAD / STEP) + 1 }, (_, index) => index * STEP);
/** The bot keeps this far more from each danger than it must. */
const MARGIN = 8;
/** The bot stays with its last choice, if no other place is better than this. */
const STAY = 45;
/** It looks again after this time, or at once when the boss does something new. */
const LOOK_SECONDS = 0.24;
/** The cost of a hit: a later one is a little less bad, because something can change until then. */
const HIT = 2200;
/** The bot fights from this height. */
const LOW = -320;

/** True if something hits this place in this time from now (seconds). */
type Danger = (at: Point, seconds: number) => boolean;

const near = (at: Point, place: Point, keep: number) =>
  Math.hypot(at.x - place.x, at.y - place.y) < keep;

/** Her strike: the lane hurts from the moment it starts, for the time that her arms are out. */
function laneDanger(boss: Mantis): Danger | null {
  const { lane } = boss;
  const starts = strikeIn(boss);
  if (lane === null || starts === null) return null;
  const { outSeconds, holdSeconds } = BOSS.strike;
  return (at, seconds) =>
    seconds >= starts - STEP &&
    seconds <= starts + outSeconds + holdSeconds + STEP &&
    inLane(lane, at, PLAYER_HIT_RADIUS + MARGIN);
}

/** Her body: where it is, where it goes in her walk, and where it lands. */
function bodyDanger(boss: Mantis): Danger {
  const keep = PLAYER_HIT_RADIUS + MARGIN;
  if (boss.state === "leaping") {
    const left = BOSS.leap.seconds - boss.stateTicks * TICK_SECONDS;
    const landed = { ...boss, x: boss.toX, y: boss.toY };
    const circles = bodyCircles(landed);
    return (at, seconds) =>
      seconds > left - 0.15 && circles.some((circle) => near(at, circle, circle.radius + keep));
  }
  const speed = {
    x: (boss.x - boss.prevX) / TICK_SECONDS,
    y: (boss.y - boss.prevY) / TICK_SECONDS,
  };
  const circles = bodyCircles(boss);
  // At the end of her lunge she lies low: her body is there when her lane ends.
  const lane = boss.lane;
  const lunge =
    lane !== null && boss.state === "cocking"
      ? bodyCircles({
          ...boss,
          x: boss.x + lane.aimX * Math.max(lane.length - BOSS.strike.reach, 0),
          y: boss.y + lane.aimY * Math.max(lane.length - BOSS.strike.reach, 0),
          aimX: lane.aimX,
          aimY: lane.aimY,
        })
      : [];
  const starts = strikeIn(boss) ?? Infinity;
  return (at, seconds) => {
    if (isMantisHarmless(boss)) return false;
    const moved = boss.state === "striking" ? Math.min(seconds, BOSS.strike.outSeconds) : seconds;
    const now = circles.some((circle) =>
      near(
        at,
        { x: circle.x + speed.x * moved, y: circle.y + speed.y * moved },
        circle.radius + keep,
      ),
    );
    return (
      now || (seconds >= starts && lunge.some((circle) => near(at, circle, circle.radius + keep)))
    );
  };
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: Mantis): Danger[] {
  const dangers: Danger[] = [bodyDanger(boss)];
  const lane = laneDanger(boss);
  if (lane !== null) dangers.push(lane);
  for (const enemy of state.enemies) {
    if (enemy.kind === "mantisnymph") {
      const keep = MANTIS_NYMPH.radius + PLAYER_HIT_RADIUS + MARGIN + 6;
      const speed = enemy.delayTicks > 0 ? 0 : MANTIS_NYMPH.speed;
      dangers.push((at, seconds) =>
        near(
          at,
          { x: enemy.x + enemy.aimX * speed * seconds, y: enemy.y + enemy.aimY * speed * seconds },
          keep,
        ),
      );
    }
  }
  for (const drop of state.drops) {
    const keep = drop.radius + PLAYER_HIT_RADIUS + MARGIN;
    dangers.push((at, seconds) =>
      near(at, { x: drop.x + drop.speedX * seconds, y: drop.y + drop.speedY * seconds }, keep),
    );
  }
  return dangers;
}

/** The cost of the hits on the way to a place and at it. */
function costOf(player: Point, to: Point, dangers: readonly Danger[]): number {
  if (Math.abs(to.x) > FIELD.width / 2 - EDGE || Math.abs(to.y) > FIELD.height / 2 - EDGE)
    return 3 * HIT;
  let cost = 0;
  for (const seconds of TIMES) {
    const at = alongLine({ from: player, to }, seconds * SPEED);
    if (dangers.some((hits) => hits(at, seconds))) cost += HIT * (1 - seconds / 2);
  }
  return cost;
}

/** The lowest circle of her body or her arms that the stones hit: under it the bot fires. */
function lowestTarget(boss: Mantis): Point {
  const circles = mantisTargets(boss);
  return circles.reduce((low, circle) => (circle.y < low.y ? circle : low), {
    x: boss.x,
    y: boss.y,
  });
}

/** The place where the bot wants to be. */
function goalOf(state: GameState, boss: Mantis): Point {
  const help = state.loot.find(({ kind }) => kind === "drop");
  if (help !== undefined) return { x: help.x, y: Math.max(help.y, LOW) };
  // Her weak moments first: then each stone counts.
  if (mantisFactor(boss) >= BOSS.damage.display) {
    const target = lowestTarget(boss);
    return { x: clamp(target.x, -700, 700), y: LOW };
  }
  // An egg case: break it before it hatches.
  const egg = oothecasOf(state)[0];
  if (egg !== undefined) return { x: egg.x, y: LOW };
  return { x: clamp(boss.x, -700, 700), y: LOW };
}

/** What the bot does: where it flies, and if it fires. */
export type MantisPlan = Point & { fire: boolean };

/**
 * Makes the part of a bot that fights the praying mantis. It remembers the place to which it flies. It returns
 * `undefined` without her.
 */
export function createMantisPilot(): (state: GameState) => MantisPlan | undefined {
  let last: Point | null = null;
  let now: Point | null = null;
  let waitTicks = 0;
  let seen = "";
  const look = (state: GameState, boss: Mantis): Point => {
    const { player } = state;
    const goal = goalOf(state, boss);
    const dangers = dangersOf(state, boss);
    if (costOf(player, goal, dangers) === 0) {
      last = null;
      return goal;
    }
    const wayOf = (place: Point) =>
      0.5 * Math.hypot(place.x - goal.x, place.y - goal.y) +
      0.4 * Math.hypot(place.x - player.x, place.y - player.y);
    const around = Array.from({ length: DIRECTIONS }, (_, direction) => {
      const angle = (direction / DIRECTIONS) * 2 * Math.PI;
      return REACHES.map((reach) => ({
        x: player.x + Math.cos(angle) * reach,
        y: player.y + Math.sin(angle) * reach,
      }));
    }).flat();
    let best = last ?? { x: player.x, y: player.y };
    let least = wayOf(best) - STAY + costOf(player, best, dangers);
    for (const place of [goal, { x: player.x, y: player.y }, ...around]) {
      const way = wayOf(place);
      if (way >= least) continue;
      const cost = way + costOf(player, place, dangers);
      if (cost >= least) continue;
      best = place;
      least = cost;
    }
    last = best;
    return best;
  };
  return (state) => {
    const boss = mantisOf(state);
    if (boss === undefined) return undefined;
    waitTicks -= 1;
    // It looks again when she does something new, and when the aim of her strike is fixed.
    const locked = boss.state === "cocking" && (strikeIn(boss) ?? 1) <= BOSS.strike.lockSeconds;
    const doing = `${boss.state}-${String(locked)}-${String(state.enemies.length)}`;
    if (now === null || waitTicks <= 0 || doing !== seen) {
      now = look(state, boss);
      waitTicks = ticksOf(LOOK_SECONDS);
      seen = doing;
    }
    const { player } = state;
    const over =
      mantisTargets(boss).some(
        ({ x, y, radius }) => y > player.y && Math.abs(x - player.x) < radius + 10,
      ) ||
      state.enemies.some(
        ({ x, y, kind }) => kind !== "mantis" && y > player.y && Math.abs(x - player.x) < 40,
      );
    return { ...now, fire: over };
  };
}
