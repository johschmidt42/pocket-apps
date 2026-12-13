import { GLOWWORM, type GlowwormGroup } from "../content/enemies.ts";
import { nextInRow, rowX, setState, ticksOf, type RowAttack } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { bringFireflies, lureFirefly } from "./fireflies.ts";
import type { Enemy, Firefly, GameState, Glowworm } from "./state.ts";

/**
 * The females of the fireflies. Each one climbs up its tall blade of grass and glows in a bud of two leaves: no weapon
 * hurts her there (`isBud()`). In turn, one opens her bud, flashes and lures the nearest males of the swarm: they circle
 * around her for a time and spit together (`followLure()` and `spitAroundHer()` in `fireflies.ts`). Each call also brings
 * new males. Thus the swarm ends only after the last female.
 */

/** The bot keeps this distance from a male that a female lured. */
export const GLOWWORM_KEEP = 90;

/** A female starts this far under the bottom edge, on the lower part of her blade. */
const BELOW_FIELD = -FIELD.height / 2 - 60;

/** Her leaves close in this time, at the end of her call. */
const CLOSE_SECONDS = 0.4;

/** Adds the females of a wave to the list. They wait under the bottom edge. */
export function addGlowworms(group: GlowwormGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, GLOWWORM.rowWidth, slot);
    enemies.push({
      kind: "glowworm",
      id: enemies.length + 1,
      x,
      y: BELOW_FIELD,
      prevX: x,
      prevY: BELOW_FIELD,
      hitPoints: GLOWWORM.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * GLOWWORM.climbGapSeconds),
      gasTicks: 0,
      slot,
    });
  }
}

/** True while the leaves are closed around her: no weapon hurts her. */
export function isBud(female: Glowworm): boolean {
  return female.state !== "opening" && female.state !== "calling";
}

/** How far her leaves are open, from 0 (a closed bud) to 1. They close in the last part of her call. */
export function openingOf(female: Glowworm): number {
  const part = female.stateTicks / ticksOf(GLOWWORM.openSeconds);
  if (female.state === "opening") return Math.min(part, 1);
  if (female.state !== "calling") return 0;
  const rest = (ticksOf(GLOWWORM.flashSeconds) - female.stateTicks) / ticksOf(CLOSE_SECONDS);
  return Math.min(Math.max(rest, 0), 1);
}

/**
 * Moves one female for one tick: she climbs up her blade, glows at its tip, opens her leaves, and flashes when she
 * calls.
 */
export function moveGlowworm(
  state: GameState,
  female: Glowworm,
  group: GlowwormGroup,
  events: SimEvent[],
): void {
  switch (female.state) {
    case "waiting":
      if (female.stateTicks >= female.delayTicks) setState(female, "climbing");
      return;
    case "climbing": {
      // Up the blade: fast at first, slow at the end.
      const climbTicks = ticksOf(GLOWWORM.climbSeconds);
      const rest = 1 - Math.min(female.stateTicks / climbTicks, 1);
      female.y = BELOW_FIELD + (group.top - BELOW_FIELD) * (1 - rest * rest);
      if (female.stateTicks >= climbTicks) setState(female, "glowing");
      return;
    }
    case "glowing":
      return;
    case "opening":
      if (female.stateTicks < ticksOf(GLOWWORM.openSeconds)) return;
      setState(female, "calling");
      if (state.over === null) call(state, female, events);
      return;
    case "calling":
      if (female.stateTicks >= ticksOf(GLOWWORM.flashSeconds)) setState(female, "glowing");
      return;
  }
}

/** Her light through the closed leaves. */
const BUD_LIGHT = 0.3;

/** How bright the tail of a female glows: a little through the leaves of her bud, and fully in her call. */
export function glowOf(female: Glowworm, time: number): number {
  switch (female.state) {
    case "waiting":
      return 0;
    case "opening":
      return BUD_LIGHT + (1 - BUD_LIGHT) * openingOf(female);
    case "calling":
      return 1;
    case "climbing":
    case "glowing":
      return BUD_LIGHT + 0.06 * Math.sin(time * 2.2 + female.slot);
  }
}

/** The first call: the female at the left calls after a time. */
export function firstGlowwormCall(): RowAttack {
  return { ticks: ticksOf(GLOWWORM.firstCallSeconds), slot: 0 };
}

/**
 * The females call in turn. When it is time, the next female at the tip of her blade opens her leaves. A female that is
 * not ready lets the next one go. `free` are the females that are not wrapped.
 */
export function startGlowwormCalls(state: GameState, free: Glowworm[], group: GlowwormGroup): void {
  if (state.over !== null) return;
  const ready = nextInRow(state.attacks.glowworm, group.count, GLOWWORM.callEverySeconds, (slot) =>
    free.find((female) => female.slot === slot && female.state === "glowing"),
  );
  if (ready !== undefined) setState(ready, "opening");
}

/** She flashes: she lures the nearest males that circle no female yet, and new males fly in to the swarm. */
function call(state: GameState, female: Glowworm, events: SimEvent[]): void {
  const males = state.enemies
    .filter(
      (enemy): enemy is Firefly =>
        enemy.kind === "firefly" &&
        enemy.state === "flying" &&
        enemy.lure === null &&
        enemy.pull === 0,
    )
    .sort(
      (a, b) =>
        Math.hypot(a.x - female.x, a.y - female.y) - Math.hypot(b.x - female.x, b.y - female.y),
    )
    .slice(0, GLOWWORM.callCount);
  for (const male of males) lureFirefly(male, female);
  bringFireflies(state, GLOWWORM.callBrings);
  events.push({ type: "glowworm-call", x: female.x, y: female.y });
}
