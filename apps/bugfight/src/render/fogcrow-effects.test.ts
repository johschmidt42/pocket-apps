import { describe, expect, it, vi } from "vitest";
import { fogCrowEffects, isFogCrowEvent } from "./fogcrow-effects.ts";
import type { Particles } from "./particles.ts";

describe("the effects of the Fog Crow", () => {
  it("knows its events", () => {
    expect(isFogCrowEvent({ type: "fogcrow-thud", x: 0, y: 0 })).toBe(true);
    expect(isFogCrowEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws up earth at the place of the event, and her landing shakes more than a blow", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const thud = fogCrowEffects({ type: "fogcrow-thud", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    expect(fogCrowEffects({ type: "fogcrow-peck", x: 0, y: 0 }, particles)).toBeLessThan(thud);
    burst.mockClear();
    fogCrowEffects({ type: "fogcrow-aim", x: 0, y: 0 }, particles);
    expect(burst).not.toHaveBeenCalled();
  });
});
