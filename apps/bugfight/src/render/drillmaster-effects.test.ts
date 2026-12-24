import { describe, expect, it, vi } from "vitest";
import { DRILL_CHIPS, drillEffects, isDrillEvent } from "./drillmaster-effects.ts";
import type { Particles } from "./particles.ts";

describe("the effects of the Drillmaster", () => {
  it("knows his events", () => {
    expect(isDrillEvent({ type: "drillmaster-burst", x: 0, y: 0 })).toBe(true);
    expect(isDrillEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws wood at the place of the event, and his burst shakes more than a spit", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const shake = drillEffects({ type: "drillmaster-burst", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    burst.mockClear();
    expect(drillEffects({ type: "drillmaster-spit", x: 0, y: 0 }, particles)).toBeLessThan(shake);
    expect(burst).not.toHaveBeenCalled();
  });

  it("has no pink: only his splinters hurt", () => {
    for (const color of DRILL_CHIPS.colors) expect(color.getHexString()).not.toBe("ff2e88");
  });
});
