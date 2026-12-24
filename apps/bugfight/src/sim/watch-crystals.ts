import {
  WATCH_CRYSTAL as CRYSTAL,
  WATCHMAN,
  type SplinterPattern,
  type WatchCrystalGroup,
} from "../content/watchman.ts";
import { arrivalLeft } from "./arrival.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop, pushFan } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, WatchCrystal } from "./state.ts";

/**
 * The large crystals in the hall of the Blind Watchman (`watchman.ts`): the tool of the player. They stop each stone. Some
 * stones make one ring: then the Watchman hears only it. When he runs into it, it breaks, and later a new one grows at
 * the same place. A crystal never hurts Seven, but its splinters do.
 */

/** Adds the crystals of a boss fight to the list: they wait out of the field. */
export function addWatchCrystals(group: WatchCrystalGroup, enemies: Enemy[]): void {
  for (let place = 0; place < Math.min(group.count, CRYSTAL.places.length); place++) {
    const { x } = placeOfCrystal(place);
    enemies.push({
      kind: "watchcrystal",
      id: enemies.length + 1,
      ...{ x, y: FIELD.height, prevX: x, prevY: FIELD.height },
      hitPoints: CRYSTAL.hitPoints,
      ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ place, load: 0, ringTicks: 0, rang: 0, pulses: 0, pulse: 0 },
    });
  }
}

/** The place of the crystal with this number. */
export function placeOfCrystal(place: number): Point {
  return CRYSTAL.places[place] ?? { x: 0, y: 0 };
}

/** All crystals of the hall. */
export function watchCrystalsOf(state: GameState): WatchCrystal[] {
  return state.enemies.filter((enemy): enemy is WatchCrystal => enemy.kind === "watchcrystal");
}

/** The crystals that stand now. */
export function standingCrystals(state: GameState): WatchCrystal[] {
  return watchCrystalsOf(state).filter((crystal) => crystal.state === "standing");
}

/** The crystal that he hears: of all crystals that ring, the one that began last. */
export function loudestCrystal(state: GameState): WatchCrystal | undefined {
  let loudest: WatchCrystal | undefined;
  for (const crystal of standingCrystals(state))
    if (crystal.ringTicks > 0 && crystal.rang >= (loudest?.rang ?? 0)) loudest = crystal;
  return loudest;
}

/** A crystal rings for this time. */
export function ringCrystal(
  state: GameState,
  crystal: WatchCrystal,
  seconds: number,
  events: SimEvent[],
): void {
  crystal.load = 0;
  crystal.ringTicks = ticksOf(seconds);
  crystal.rang = state.tick;
  events.push({ type: "watchman-ring", x: crystal.x, y: crystal.y });
}

/** A stone hits a crystal. Some of them in a short time make it ring. */
export function chimeCrystal(crystal: WatchCrystal, damage: number): void {
  crystal.load = Math.min(crystal.load + CRYSTAL.load * clamp(damage / 6, 0, 1), 1);
}

/** How far a new crystal grew, from 0 to 1. */
export function crystalGrown(crystal: WatchCrystal): number {
  if (crystal.state === "gone") return 0;
  if (crystal.state !== "growing") return 1;
  return smooth(crystal.stateTicks / ticksOf(CRYSTAL.growSeconds));
}

/** Moves a crystal for one tick: with the ground of the arrival, its ring, and its growth after it broke. */
export function moveWatchCrystal(
  state: GameState,
  crystal: WatchCrystal,
  events: SimEvent[],
): void {
  const seconds = crystal.stateTicks * TICK_SECONDS;
  switch (crystal.state) {
    case "waiting":
      setState(crystal, "standing");
      return;
    case "standing": {
      // Only the first crystals come with the ground. A new one stands at its place (`rang` is more than 0 by then).
      const coming = !state.round.again && crystal.rang === 0 && seconds < WATCHMAN.entrySeconds;
      crystal.y = placeOfCrystal(crystal.place).y + (coming ? arrivalLeft(seconds) : 0);
      crystal.ringTicks = Math.max(crystal.ringTicks - 1, 0);
      if (crystal.load >= 1) ringCrystal(state, crystal, CRYSTAL.ringSeconds, events);
      crystal.load = Math.max(crystal.load - CRYSTAL.calm * TICK_SECONDS, 0);
      return;
    }
    case "gone":
      pulseStump(state, crystal, events);
      if (seconds < CRYSTAL.goneSeconds) return;
      setState(crystal, "growing");
      events.push({ type: "watchman-sprout", x: crystal.x, y: crystal.y });
      return;
    case "growing":
      if (seconds < CRYSTAL.growSeconds) return;
      setState(crystal, "standing");
      events.push({ type: "watchman-grown", x: crystal.x, y: crystal.y });
  }
}

/** The splinters of a crystal that breaks, in a pattern. All patterns have wide gaps. */
function splinters(
  state: GameState,
  at: Point,
  count: number,
  pattern: SplinterPattern,
  turn: number,
): void {
  const { speed, second, radius, fan, apart } = WATCHMAN.splinter;
  const step = (2 * Math.PI) / count;
  switch (pattern) {
    case "ring":
      for (let number = 0; number < count; number++)
        pushDrop(state, at, turn + number * step, speed, radius, "shard");
      return;
    case "double":
      // Two rings: the slow one flies in the gaps of the fast one.
      for (let number = 0; number < count; number++) {
        const slow = number % 2 === 1;
        pushDrop(state, at, turn + number * step, slow ? second : speed, radius, "shard");
      }
      return;
    case "fans": {
      // Close fans with wide lanes between them.
      const fans = Math.max(Math.round(count / fan), 3);
      for (let number = 0; number < fans; number++) {
        const angle = turn + (number / fans) * 2 * Math.PI;
        pushFan(state, at, angle, fan, apart, speed, radius, "shard");
      }
    }
  }
}

/** The time to the next ring of splinters of a stump, in seconds, or null when it is quiet. */
export function nextPulse(crystal: WatchCrystal): number | null {
  if (crystal.state !== "gone" || crystal.pulses === 0) return null;
  const at = CRYSTAL.pulseSeconds[CRYSTAL.pulseSeconds.length - crystal.pulses] ?? 0;
  return at - crystal.stateTicks * TICK_SECONDS;
}

/** The stump of a broken crystal hums on, and throws rings of splinters, each one turned by chance. */
function pulseStump(state: GameState, crystal: WatchCrystal, events: SimEvent[]): void {
  const left = nextPulse(crystal);
  if (left === null || left > 0) return;
  crystal.pulses -= 1;
  const { pulse } = crystal;
  const turn = random(state);
  for (let number = 0; number < pulse; number++) {
    const angle = ((number + turn) / pulse) * 2 * Math.PI;
    pushDrop(state, crystal, angle, CRYSTAL.pulseSpeed, WATCHMAN.splinter.radius, "shard");
  }
  events.push({ type: "watchman-pulse", x: crystal.x, y: crystal.y });
}

/** A ring of his echo hits a crystal: it answers with a few slow splinters to all sides. */
export function answerEcho(
  state: GameState,
  crystal: WatchCrystal,
  count: number,
  events: SimEvent[],
): void {
  const turn = random(state);
  for (let number = 0; number < count; number++) {
    const angle = ((number + turn) / count) * 2 * Math.PI;
    pushDrop(state, crystal, angle, CRYSTAL.answerSpeed, WATCHMAN.splinter.radius, "shard");
  }
  events.push({ type: "watchman-answer", x: crystal.x, y: crystal.y });
}

/** The Watchman breaks a crystal: its splinters fly in a pattern. `pulses`: the rings that its stump throws later. */
export function breakCrystal(
  state: GameState,
  crystal: WatchCrystal,
  count: number,
  pattern: SplinterPattern,
  { pulses, pulse }: { pulses: number; pulse: number },
  events: SimEvent[],
): void {
  const { player } = state;
  // The first splinters fly past Seven on both sides: he stands in a gap.
  const turn = Math.atan2(player.y - crystal.y, player.x - crystal.x) + Math.PI / count;
  splinters(state, crystal, count, pattern, turn);
  crystal.load = 0;
  crystal.ringTicks = 0;
  crystal.rang = state.tick;
  crystal.pulses = pulses;
  crystal.pulse = pulse;
  setState(crystal, "gone");
  events.push({ type: "watchman-shatter", x: crystal.x, y: crystal.y });
}

/** The first crystal that stands in his way from `from` to `to`, or undefined. `wide`: half of the width of his way. */
export function crystalInWay(
  state: GameState,
  from: Point,
  to: Point,
  wide: number,
): WatchCrystal | undefined {
  let first: WatchCrystal | undefined;
  let least = Infinity;
  for (const crystal of standingCrystals(state)) {
    if (distanceToLine({ from, to }, crystal) > wide + CRYSTAL.radius) continue;
    const far = Math.hypot(crystal.x - from.x, crystal.y - from.y);
    if (far >= least) continue;
    least = far;
    first = crystal;
  }
  return first;
}

/** True if a crystal stands between the start of a ring and this place: the ring does not find it there. */
export function isInShade(state: GameState, from: Point, at: Point): boolean {
  const far = Math.hypot(at.x - from.x, at.y - from.y);
  return standingCrystals(state).some(
    (crystal) =>
      Math.hypot(crystal.x - from.x, crystal.y - from.y) < far &&
      distanceToLine({ from, to: at }, crystal) < WATCHMAN.echo.shade,
  );
}

/** True while no weapon finds a crystal: it is broken, or it still grows. */
export function isCrystalGone(crystal: WatchCrystal): boolean {
  return crystal.state !== "standing";
}
