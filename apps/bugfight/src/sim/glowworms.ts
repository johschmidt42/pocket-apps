import { GLOWWORM, type GlowwormGroup } from "../content/enemies.ts";
import { nextInRow, rowX, setState, ticksOf, type RowAttack } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { lureFirefly } from "./fireflies.ts";
import type { Enemy, Firefly, GameState, Glowworm } from "./state.ts";

/**
 * The females of the fireflies. Each one climbs up its tall blade of grass and glows. In turn, one flashes and lures
 * the nearest males of the swarm: they circle around her for a time (`followLure()` in `fireflies.ts`).
 */

/** The bot keeps this distance from a male that a female lured. */
export const GLOWWORM_KEEP = 90;

/** A female starts this far under the bottom edge, on the lower part of her blade. */
const BELOW_FIELD = -FIELD.height / 2 - 60;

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

/** Moves one female for one tick: she climbs up her blade, glows at its tip, and flashes when she calls. */
export function moveGlowworm(_state: GameState, female: Glowworm, group: GlowwormGroup): void {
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
    case "calling":
      if (female.stateTicks >= ticksOf(GLOWWORM.flashSeconds)) setState(female, "glowing");
      return;
  }
}

/** How bright the tail of a female glows: always a little, and fully in her flash. */
export function glowOf(female: Glowworm, time: number): number {
  switch (female.state) {
    case "waiting":
      return 0;
    case "calling":
      return 1;
    case "climbing":
    case "glowing":
      return 0.55 + 0.1 * Math.sin(time * 2.2 + female.slot);
  }
}

/** The first call: the female at the left calls after a time. */
export function firstGlowwormCall(): RowAttack {
  return { ticks: ticksOf(GLOWWORM.firstCallSeconds), slot: 0 };
}

/**
 * The females call in turn. When it is time, the next female at the tip of her blade flashes and lures the nearest
 * males that circle no female yet. A female that is not ready lets the next one go. `free` are the females that are
 * not wrapped.
 */
export function startGlowwormCalls(
  state: GameState,
  free: Glowworm[],
  group: GlowwormGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const ready = nextInRow(state.attacks.glowworm, group.count, GLOWWORM.callEverySeconds, (slot) =>
    free.find((female) => female.slot === slot && female.state === "glowing"),
  );
  if (ready === undefined) return;
  setState(ready, "calling");
  const males = state.enemies
    .filter(
      (enemy): enemy is Firefly =>
        enemy.kind === "firefly" &&
        enemy.state === "flying" &&
        enemy.lure === null &&
        enemy.pull === 0,
    )
    .sort(
      (a, b) => Math.hypot(a.x - ready.x, a.y - ready.y) - Math.hypot(b.x - ready.x, b.y - ready.y),
    )
    .slice(0, GLOWWORM.callCount);
  for (const male of males) lureFirefly(male, ready);
  events.push({ type: "glowworm-call", x: ready.x, y: ready.y });
}
