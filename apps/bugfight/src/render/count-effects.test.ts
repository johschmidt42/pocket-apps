import { describe, expect, it, vi } from "vitest";
import { COUNT_CHIPS, countEffects, isCountEvent } from "./count-effects.ts";
import type { Particles } from "./particles.ts";

function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

describe("the effects of the Count", () => {
  it("knows his events", () => {
    expect(isCountEvent({ type: "count-slam", x: 0, y: 0 })).toBe(true);
    expect(isCountEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws stone and dust at his crash, and it shakes more than a dive", () => {
    const { burst, particles } = fakeParticles();
    const crash = countEffects({ type: "count-crash", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    expect(countEffects({ type: "count-dive", x: 0, y: 0 }, particles)).toBeLessThan(crash);
    burst.mockClear();
    expect(countEffects({ type: "count-shadow", x: 0, y: 0 }, particles)).toBe(0);
    expect(burst).not.toHaveBeenCalled();
  });

  it("has chips in three colors: his fur and his silk", () => {
    expect(COUNT_CHIPS.colors).toHaveLength(3);
  });
});
