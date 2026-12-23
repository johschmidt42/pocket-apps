import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_SHIELD as SHIELD,
  KNIGHT_SQUIRE as SQUIRE,
} from "../content/greenknight.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { alongLine } from "./geometry.ts";
import { isKnightWeak } from "./greenknight-armor.ts";
import {
  greenKnightOf,
  greenKnightTargets,
  isInField,
  isKnightHarmless,
  knightBody,
  landsIn,
  onLane,
  rideIn,
  swordCircles,
  windSecondsOf,
} from "./greenknight-body.ts";
import { shieldOf } from "./greenknight-court.ts";
import {
  PLAYER_HIT_RADIUS,
  type Drop,
  type GameState,
  type GreenKnight,
  type KnightSquire,
} from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Green Knight: it gets out of the lane of his ride, out of the shadow of his leap and out
 * of the arc of his sword, and it flies through the gates of his fences. It fires at his blade to parry a swing, and it
 * flies under him in his weak moments, as a player does.
 */

/** The bot flies at this speed, in field units per second (as in `bot.ts`). */
const SPEED = 700;
/** The places that the bot looks at: in so many directions, at these distances. */
const DIRECTIONS = 16;
const REACHES = [60, 130, 220, 340];
/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** It looks this far ahead, in this step (seconds). */
const AHEAD = 0.54;
const STEP = 0.06;
const TIMES = Array.from({ length: Math.round(AHEAD / STEP) + 1 }, (_, index) => index * STEP);
/** The bot keeps this far more from each danger than it must. */
const MARGIN = 8;
/** The bot stays with its last choice, if no other place is better than this. */
const STAY = 45;
/** It looks again after this time, or at once when he does something new. */
const LOOK_SECONDS = 0.2;
/** The cost of a hit: a later one is a little less bad, because something can change until then. */
const HIT = 2200;
/** The bot fights from this height. */
const LOW = -320;

/** True if something hits this place in this time from now (seconds). */
type Danger = (at: Point, seconds: number) => boolean;

const near = (at: Point, place: Point, keep: number) =>
  Math.hypot(at.x - place.x, at.y - place.y) < keep;

const KEEP = PLAYER_HIT_RADIUS + MARGIN;

/** His ride: his body and his lances pass along the lane. */
function rideDanger(boss: GreenKnight): Danger | null {
  const { lane } = boss;
  const starts = rideIn(boss);
  if (lane === null || starts === null) return null;
  const { rideSpeed } = BOSS.phases[boss.phase];
  // How far he came along his lane.
  const done = onLane(lane, boss).along;
  return (at, seconds) => {
    if (seconds < starts - STEP) return false;
    const { along, across } = onLane(lane, at);
    const middle = done + rideSpeed * Math.max(seconds - starts, 0);
    const ahead = along - middle;
    return across < BOSS.ride.width + KEEP && ahead > -230 && ahead < 350 + rideSpeed * STEP;
  };
}

/** The place of his landing. */
function landingDanger(boss: GreenKnight): Danger | null {
  const starts = landsIn(boss);
  if (starts === null) return null;
  const { x, y } = boss;
  return (at, seconds) =>
    seconds >= starts - STEP && near(at, { x, y }, BOSS.leap.radius + KEEP + 6);
}

/** The arc of his sword. */
function swordDanger(boss: GreenKnight): Danger | null {
  if (boss.state !== "winding" && boss.state !== "swinging") return null;
  const starts =
    boss.state === "swinging" ? 0 : windSecondsOf(boss) - boss.stateTicks * TICK_SECONDS;
  const { to, radius, arc } = BOSS.sword;
  return (at, seconds) => {
    if (seconds < starts - STEP) return false;
    const angle = Math.atan2(at.y - boss.y, at.x - boss.x) - boss.swingAt;
    const off = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    return near(at, boss, to + radius + KEEP) && off < arc + 0.22;
  };
}

/** His body where it is, and where it is soon. */
function bodyDanger(boss: GreenKnight): Danger | null {
  if (boss.state === "riding" || boss.state === "soaring" || !isInField(boss, -300)) return null;
  const lands = boss.state === "hopping" || boss.state === "tumbling" || boss.state === "raging";
  if (isKnightHarmless(boss) && !lands) return null;
  const goal = lands ? { ...boss, x: boss.toX, y: boss.toY } : boss;
  const speed = lands
    ? { x: 0, y: 0 }
    : { x: (boss.x - boss.prevX) / TICK_SECONDS, y: (boss.y - boss.prevY) / TICK_SECONDS };
  const circles = knightBody(goal);
  return (at, seconds) =>
    circles.some((circle) =>
      near(
        at,
        { x: circle.x + speed.x * seconds, y: circle.y + speed.y * seconds },
        circle.radius + KEEP + (lands ? 30 : 0),
      ),
    );
}

/** A squire: where it sits, or where its leap ends. */
function squireDanger(squire: KnightSquire): Danger {
  const keep = SQUIRE.radius + KEEP + 6;
  if (squire.state !== "hopping") return (at) => near(at, squire, keep);
  const left = SQUIRE.hopSeconds - squire.stateTicks * TICK_SECONDS;
  const goal = { x: squire.toX, y: squire.toY };
  return (at, seconds) => seconds > left - 0.14 && near(at, goal, keep + 10);
}

/** The place of the shield after it bounced off the edge of the field at `edge`. */
function bounced(place: number, edge: number): number {
  const most = edge - SHIELD.radius;
  return Math.abs(place) > most ? Math.sign(place) * (2 * most - Math.abs(place)) : place;
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: GreenKnight): Danger[] {
  const dangers: Danger[] = [];
  for (const danger of [rideDanger(boss), landingDanger(boss), swordDanger(boss), bodyDanger(boss)])
    if (danger !== null) dangers.push(danger);
  for (const enemy of state.enemies)
    if (enemy.kind === "knightsquire") dangers.push(squireDanger(enemy));
  const shield = shieldOf(state);
  if (shield?.state === "flying")
    dangers.push((at, seconds) =>
      near(
        at,
        {
          x: bounced(shield.x + shield.aimX * SHIELD.speed * seconds, FIELD.width / 2),
          y: bounced(shield.y + shield.aimY * SHIELD.speed * seconds, FIELD.height / 2),
        },
        SHIELD.radius + KEEP,
      ),
    );
  for (const drop of state.drops) {
    const keep = drop.radius + KEEP;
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

/** The middle of the widest gap in a row of shots, between the two edges. */
function gateOf(places: readonly number[], edge: number): number {
  const sorted = [-edge, ...places, edge].sort((one, two) => one - two);
  let best = 0;
  let widest = 0;
  for (const [number, place] of sorted.entries()) {
    const gap = (sorted[number + 1] ?? place) - place;
    if (gap <= widest) continue;
    widest = gap;
    best = place + gap / 2;
  }
  return best;
}

/** The gate of the fence that comes next to Seven: from the top its place, from a side its height. Null: no such fence. */
function nextGates(state: GameState): { x: number | null; y: number | null } {
  const { player } = state;
  const next = (coming: Drop[], far: (drop: Drop) => number): Drop[] => {
    const least = Math.min(...coming.map(far));
    return coming.filter((drop) => far(drop) < least + 6);
  };
  const fences = state.drops.filter(({ look }) => look === "knightsound");
  const above = next(
    fences.filter((drop) => drop.speedX === 0 && drop.y > player.y - 40),
    ({ y }) => y - player.y,
  );
  const beside = next(
    fences.filter((drop) => drop.speedY === 0 && (player.x - drop.x) * drop.speedX > -40 * 400),
    ({ x }) => Math.abs(player.x - x),
  );
  return {
    x:
      above.length === 0
        ? null
        : gateOf(
            above.map(({ x }) => x),
            FIELD.width / 2,
          ),
    y:
      beside.length === 0
        ? null
        : gateOf(
            beside.map(({ y }) => y),
            FIELD.height / 2,
          ),
  };
}

/** The place where the bot wants to be. */
function goalOf(state: GameState, boss: GreenKnight): Point {
  const { player } = state;
  const gates = nextGates(state);
  if (gates.x !== null || gates.y !== null)
    return { x: gates.x ?? player.x, y: gates.y ?? (gates.x === null ? player.y : LOW) };
  const help = state.loot.find(({ kind }) => kind === "drop");
  if (help !== undefined) return { x: help.x, y: Math.max(help.y, LOW) };
  const low = Math.min(LOW, Math.max(boss.y - 390, -400));
  if (!isInField(boss)) return { x: clamp(player.x, -350, 350), y: LOW + 60 };
  if (isKnightWeak(boss)) return { x: boss.x, y: Math.min(LOW, boss.y - 220) };
  // His blade is drawn back: from under it, the stones parry the swing.
  if (boss.state === "winding" || boss.state === "swinging") {
    const blade = swordCircles(boss)[2] ?? boss;
    return { x: clamp(blade.x, -720, 720), y: low };
  }
  // Round his shield: under the part of him that it does not cover.
  const shield = shieldOf(state);
  const circles = knightBody(boss);
  if (shield?.state === "held") {
    const free = circles.find(({ x }) => Math.abs(x - shield.x) > SHIELD.radius + 14);
    if (free !== undefined) return { x: clamp(free.x, -720, 720), y: LOW };
  }
  return { x: clamp(boss.x, -700, 700), y: LOW };
}

/** What the bot does: where it flies, and if it fires. */
export type GreenKnightPlan = Point & { fire: boolean };

/**
 * Makes the part of a bot that fights the Green Knight. It remembers the place to which it flies. It returns `undefined`
 * without him.
 */
export function createGreenKnightPilot(): (state: GameState) => GreenKnightPlan | undefined {
  let last: Point | null = null;
  let now: Point | null = null;
  let waitTicks = 0;
  let seen = "";
  const look = (state: GameState, boss: GreenKnight): Point => {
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
    const boss = greenKnightOf(state);
    if (boss === undefined) return undefined;
    waitTicks -= 1;
    // It looks again when he does something new, and when the lane of his ride is fixed.
    const locked = boss.state === "leveling" && (rideIn(boss) ?? 1) <= BOSS.ride.lockSeconds;
    const stopped = (landsIn(boss) ?? 1) <= BOSS.leap.stopSeconds;
    const doing = `${boss.state}-${String(locked)}-${String(stopped)}-${String(state.enemies.length)}`;
    if (now === null || waitTicks <= 0 || doing !== seen) {
      now = look(state, boss);
      waitTicks = ticksOf(LOOK_SECONDS);
      seen = doing;
    }
    const { player } = state;
    const over =
      greenKnightTargets(boss).some(
        ({ x, y, radius }) => y > player.y && Math.abs(x - player.x) < radius + 10,
      ) ||
      state.enemies.some(
        ({ x, y, kind }) => kind !== "greenknight" && y > player.y && Math.abs(x - player.x) < 40,
      );
    return { ...now, fire: over };
  };
}
