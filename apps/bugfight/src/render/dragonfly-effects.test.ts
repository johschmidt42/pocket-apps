import { describe, expect, it, vi } from "vitest";
import { ARM_START } from "../sim/dragonfly-body.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { createState, type Dragonfly } from "../sim/state.ts";
import {
  armHitPlace,
  dragonflyChips,
  dragonflyEffects,
  fallIntoWater,
  isDragonflyEvent,
} from "./dragonfly-effects.ts";
import type { Particles } from "./particles.ts";

function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

/** The larva with its arm out, in this direction. */
function larva(changes: Partial<Dragonfly>): Dragonfly {
  const boss = createState(1, BOSS_WAVES.dragonfly).enemies.find(
    (enemy): enemy is Dragonfly => enemy.kind === "dragonfly",
  )!;
  return Object.assign(boss, { x: 0, y: 200, state: "stuck", arm: 400 }, changes);
}

describe("the effects of the Emperor Dragonfly", () => {
  it("knows its events", () => {
    expect(isDragonflyEvent({ type: "dragonfly-strike", x: 0, y: 0 })).toBe(true);
    expect(isDragonflyEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event, and shakes the more the harder it is", () => {
    const { burst, particles } = fakeParticles();
    const surge = dragonflyEffects({ type: "dragonfly-surge", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledTimes(2);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "dot" }));
    const bubble = dragonflyEffects({ type: "dragonfly-bubble", x: 0, y: 0 }, particles);
    expect(bubble).toBeLessThan(surge);
  });

  it("splashes at its death, and its chips have the colors of its body", () => {
    const { burst, particles } = fakeParticles();
    fallIntoWater(5, 6, particles);
    expect(burst).toHaveBeenCalledTimes(3);
    expect(dragonflyChips(true).colors).not.toEqual(dragonflyChips(false).colors);
  });

  it("a stone hits the stuck arm where its way crosses the arm", () => {
    const boss = larva({ aimX: 0.8, aimY: -0.6 });
    const at = armHitPlace(boss, 200)!;
    expect(at.x).toBeCloseTo(200);
    expect(at.y).toBeCloseTo(50);
    // Past the end of the arm: the hooks.
    expect(armHitPlace(boss, 900)!.x).toBeCloseTo((ARM_START + 400) * 0.8);
    expect(armHitPlace(boss, 10)).toBeNull();
    expect(armHitPlace(larva({ aimX: 0, aimY: -1 }), 100)!.y).toBeCloseTo(200 - ARM_START - 400);
    expect(armHitPlace(larva({ state: "floating" }), 200)).toBeNull();
  });
});
