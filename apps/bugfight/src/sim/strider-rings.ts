import { distanceOf } from "./geometry.ts";
import { STRIDER } from "../content/swimmers.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { isWrapped } from "./cocoons.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Spout, type StriderRing } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The rings of the water striders (`striders.ts`). A ring does no harm. Where two rings cross, the water shoots up in
// spouts. The time of each knock is such that the crossings pass through the place where Seven was. The ring of the last
// strider alone is a high wave: it hurts, but it has a gap. See `STRIDER` in `content/swimmers.ts`.

/** A spout is not nearer to the edge of the field than this. */
const EDGE = 12;
/** Two crossings nearer than this, at nearly the same time, are one spout: there, three rings meet. */
const SAME = { distance: 46, ticks: 10 };
/** The ring of a dead strider fades for this time. */
export const RING_FADE_SECONDS = 0.35;

/** A knock to come: who, where, and when (in ticks from now). */
export type Knock = { owner: number; x: number; y: number; ticks: number };

/** The radius of a ring that started `ticks` ago. */
export function ringSize(ticks: number, hurts = false): number {
  return Math.max(ticks, 0) * TICK_SECONDS * (hurts ? STRIDER.wave.speed : STRIDER.ring.speed);
}

/**
 * The knocks of a concert: each strider knocks at such a time that all rings reach `goal` (the place of Seven) together.
 * The one that is the farthest from him knocks first, after `first` ticks.
 */
export function knocksFor(
  singers: (Point & { id: number })[],
  goal: Point,
  first: number,
): Knock[] {
  const far = singers.map(({ x, y }) => Math.hypot(x - goal.x, y - goal.y));
  const most = Math.max(...far);
  return singers.map(({ id, x, y }, index) => {
    const lag = Math.min(
      (most - (far[index] ?? most)) / STRIDER.ring.speed,
      STRIDER.mostLagSeconds,
    );
    return { owner: id, x, y, ticks: first + ticksOf(lag) };
  });
}

/** The points where two circles cross: none, or two. */
export function crossings(
  one: Point,
  oneRadius: number,
  other: Point,
  otherRadius: number,
): Point[] {
  const dx = other.x - one.x;
  const dy = other.y - one.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return [];
  const along = (distance * distance + oneRadius ** 2 - otherRadius ** 2) / (2 * distance);
  const height = oneRadius ** 2 - along ** 2;
  if (height <= 0) return [];
  const aside = Math.sqrt(height);
  const x = one.x + (dx * along) / distance;
  const y = one.y + (dy * along) / distance;
  return [1, -1].map((side) => ({
    x: x - (side * dy * aside) / distance,
    y: y + (side * dx * aside) / distance,
  }));
}

/**
 * The spouts of a concert: each `everySeconds`, one at each place where two rings cross then: two rings of the concert, or
 * one of them and an older ring that is still on its way (`older`). One of these moments is the one at which the rings meet
 * at `goal`. Their `ticks` count up to 0, the moment when the water shoots up.
 */
export function spoutsOf(knocks: Knock[], goal: Point, older: Knock[] = []): Spout[] {
  const { speed } = STRIDER.ring;
  const every = ticksOf(STRIDER.spout.everySeconds);
  const spouts: Spout[] = [];
  knocks.forEach((one, index) => {
    const way = Math.hypot(one.x - goal.x, one.y - goal.y) / speed;
    const meet = one.ticks + Math.round(way * TICKS_PER_SECOND);
    const start = meet - Math.floor((meet - ticksOf(STRIDER.spout.markSeconds)) / every) * every;
    for (const other of [...knocks.slice(index + 1), ...older]) {
      const last = Math.min(one.ticks, other.ticks) + ticksOf(STRIDER.ring.reach / speed);
      for (let at = start; at < last; at += every) {
        if (at > Math.max(one.ticks, other.ticks)) addSpouts(spouts, one, other, at);
      }
    }
  });
  // The spout at the goal is a large one. Each `largeEvery`-th moment after it, the lowest spout is a large one too: thus
  // they wander away from the goal, and none of them comes between the striders.
  const meet = -(
    spouts.toSorted((one, other) => distanceOf(one, goal) - distanceOf(other, goal))[0]?.ticks ?? 0
  );
  const step = every * STRIDER.spout.largeEvery;
  for (const at of [meet, meet + step, meet + 2 * step]) {
    const [lowest] = spouts
      .filter((spout) => Math.abs(spout.ticks + at) < SAME.ticks)
      .toSorted((one, other) => one.y - other.y);
    if (lowest !== undefined) lowest.size = STRIDER.spout.large;
  }
  return spouts;
}

/** Adds the spouts at the places where two rings cross at the tick `at`. Two of them at one place are one spout. */
function addSpouts(spouts: Spout[], one: Knock, other: Knock, at: number): void {
  const places = crossings(one, ringSize(at - one.ticks), other, ringSize(at - other.ticks));
  for (const { x, y } of places) {
    if (Math.abs(x) > FIELD.width / 2 - EDGE || Math.abs(y) > FIELD.height / 2 - EDGE) continue;
    const same = spouts.find(
      (spout) =>
        Math.abs(spout.ticks + at) < SAME.ticks &&
        Math.hypot(spout.x - x, spout.y - y) < SAME.distance,
    );
    if (same === undefined) {
      spouts.push({ owners: [one.owner, other.owner], x, y, ticks: -at, size: 1 });
    } else {
      same.owners = [...new Set([...same.owners, one.owner, other.owner])];
    }
  }
}

/** A dead strider: its rings fade, and its spouts that did not come yet stay away. */
export function breakRings(state: GameState, owner: number): void {
  const attack = state.attacks.strider;
  attack.spouts = attack.spouts.filter(
    (spout) => spout.ticks >= 0 || !spout.owners.includes(owner),
  );
  // A knock that did not come yet never comes.
  attack.rings = attack.rings.filter((ring) => ring.owner !== owner || ring.ticks >= 0);
  for (const ring of attack.rings) {
    if (ring.owner === owner) ring.fadeTicks ??= ticksOf(RING_FADE_SECONDS);
  }
}

/** True when the ring is gone: it faded, or it is out of its reach. */
function isOver(ring: StriderRing): boolean {
  if (ring.fadeTicks !== null) return ring.fadeTicks <= 0;
  return ringSize(ring.ticks, ring.gap !== null) > STRIDER.ring.reach;
}

/** The large spout throws drops to all sides. One of them flies at Seven: he must fly into a gap between two of them. */
function splash(state: GameState, { x, y }: Point): void {
  const { drops, dropSpeed, dropRadius, radius, large } = STRIDER.spout;
  const target = aimPointOf(state, null);
  const toSeven = Math.atan2(target.y - y, target.x - x);
  for (let index = 0; index < drops; index++) {
    const angle = toSeven + (index / drops) * 2 * Math.PI;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const from = { x: x + direction.x * radius * large, y: y + direction.y * radius * large };
    state.drops.push({
      x: from.x,
      y: from.y,
      prevX: from.x,
      prevY: from.y,
      speedX: direction.x * dropSpeed,
      speedY: direction.y * dropSpeed,
      radius: dropRadius,
    });
  }
}

/** Moves the rings and the spouts for one tick: the knocks, and the water that shoots up. */
export function moveRings(state: GameState, events: SimEvent[]): void {
  const attack = state.attacks.strider;
  for (const ring of attack.rings) {
    ring.ticks += 1;
    if (ring.fadeTicks !== null) ring.fadeTicks -= 1;
    if (ring.ticks !== 0) continue;
    const owner = state.enemies.find((enemy) => enemy.id === ring.owner);
    // In silk, it cannot knock.
    if (owner === undefined || isWrapped(state, owner)) {
      breakRings(state, ring.owner);
      ring.fadeTicks = 0;
      continue;
    }
    events.push({ type: "strider-tap", x: ring.x, y: ring.y, hurts: ring.gap !== null });
  }
  attack.rings = attack.rings.filter((ring) => !isOver(ring));
  for (const spout of attack.spouts) {
    spout.ticks += 1;
    if (spout.ticks !== 0) continue;
    events.push({ type: "spout", x: spout.x, y: spout.y, size: spout.size });
    if (spout.size > 1) splash(state, spout);
  }
  attack.spouts = attack.spouts.filter(({ ticks }) => ticks < ticksOf(STRIDER.spout.seconds));
}

/** The spouts whose foam shows on the water now, and those that are up. */
export function shownSpouts(state: GameState): Spout[] {
  const mark = ticksOf(STRIDER.spout.markSeconds);
  return state.attacks.strider.spouts.filter((spout) => spout.ticks > -mark);
}

/** The angle from the middle of the gap of a ring to the point, without a sign (radians). */
export function fromGap(ring: StriderRing, point: Point): number {
  const angle = Math.atan2(point.y - ring.y, point.x - ring.x) - (ring.gap ?? 0);
  return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
}

/** True while the water of the striders hurts Seven: a spout under him, or the wave of the last one. */
export function striderWaterHurts(state: GameState): boolean {
  const { player, attacks } = state;
  const { spout, wave } = STRIDER;
  const inSpout = attacks.strider.spouts.some(
    ({ x, y, ticks, size }) =>
      ticks >= 0 &&
      Math.hypot(player.x - x, player.y - y) < spout.radius * size + PLAYER_HIT_RADIUS,
  );
  const inWave = attacks.strider.rings.some((ring) => {
    if (ring.gap === null || ring.ticks < 0 || ring.fadeTicks !== null) return false;
    const distance = Math.hypot(player.x - ring.x, player.y - ring.y);
    const near = Math.abs(distance - ringSize(ring.ticks, true)) < wave.half + PLAYER_HIT_RADIUS;
    return near && fromGap(ring, player) > wave.gap / 2;
  });
  return inSpout || inWave;
}
