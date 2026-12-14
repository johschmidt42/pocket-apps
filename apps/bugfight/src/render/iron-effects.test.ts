import { describe, expect, it, vi } from "vitest";
import { ironEffects, ironFallsApart, ironStroke, isIronEvent } from "./iron-effects.ts";
import type { Particles } from "./particles.ts";

/** Particles that only count the bursts. */
function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

describe("the effects of the Iron Woodlouse", () => {
  it("knows its events", () => {
    expect(isIronEvent({ type: "iron-slam", x: 0, y: 0 })).toBe(true);
    expect(isIronEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event, and shakes the more the harder it lands", () => {
    const { burst, particles } = fakeParticles();
    const slam = ironEffects({ type: "iron-slam", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    expect(ironEffects({ type: "iron-turn", x: 0, y: 0 }, particles)).toBe(0);
    expect(ironEffects({ type: "iron-brick", x: 0, y: 0 }, particles)).toBeLessThan(slam);
  });

  it("shakes more at each stroke of its death, and falls apart without a ball of fire", () => {
    const { burst, particles } = fakeParticles();
    const first = ironStroke(5, 6, 0.1, particles);
    expect(ironStroke(5, 6, 0.9, particles)).toBeGreaterThan(first);
    burst.mockClear();
    ironFallsApart(7, 8, particles);
    expect(burst).toHaveBeenCalledTimes(3);
    expect(burst).not.toHaveBeenCalledWith(7, 8, expect.objectContaining({ look: "spark" }));
  });
});
