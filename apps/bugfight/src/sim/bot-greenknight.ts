import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_SHIELD as SHIELD,
  KNIGHT_SQUIRE as SQUIRE,
} from "../content/greenknight.ts";
import { createPilot, type Danger, isUnderTarget, LOOK_STEP, near } from "./bot-pilot.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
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

/** The bot keeps this far more from each danger than it must. */
const MARGIN = 8;
/** The bot fights from this height. */
const LOW = -320;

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
    if (seconds < starts - LOOK_STEP) return false;
    const { along, across } = onLane(lane, at);
    const middle = done + rideSpeed * Math.max(seconds - starts, 0);
    const ahead = along - middle;
    return across < BOSS.ride.width + KEEP && ahead > -230 && ahead < 350 + rideSpeed * LOOK_STEP;
  };
}

/** The place of his landing. */
function landingDanger(boss: GreenKnight): Danger | null {
  const starts = landsIn(boss);
  if (starts === null) return null;
  const { x, y } = boss;
  return (at, seconds) =>
    seconds >= starts - LOOK_STEP && near(at, { x, y }, BOSS.leap.radius + KEEP + 6);
}

/** The arc of his sword. */
function swordDanger(boss: GreenKnight): Danger | null {
  if (boss.state !== "winding" && boss.state !== "swinging") return null;
  const starts =
    boss.state === "swinging" ? 0 : windSecondsOf(boss) - boss.stateTicks * TICK_SECONDS;
  const { to, radius, arc } = BOSS.sword;
  return (at, seconds) => {
    if (seconds < starts - LOOK_STEP) return false;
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
  const pilot = createPilot<GreenKnight>({
    bossOf: greenKnightOf,
    goalOf,
    dangersOf,
    reaches: [60, 130, 220, 340],
    ahead: 0.54,
    lookSeconds: 0.2,
    // It looks again when he does something new, and when the lane of his ride is fixed.
    doing: (state, boss) => {
      const locked = boss.state === "leveling" && (rideIn(boss) ?? 1) <= BOSS.ride.lockSeconds;
      const stopped = (landsIn(boss) ?? 1) <= BOSS.leap.stopSeconds;
      return `${boss.state}-${String(locked)}-${String(stopped)}-${String(state.enemies.length)}`;
    },
  });
  return (state) => {
    const boss = greenKnightOf(state);
    const place = pilot(state);
    if (boss === undefined || place === undefined) return undefined;
    return { ...place, fire: isUnderTarget(state, greenKnightTargets(boss), "greenknight") };
  };
}
