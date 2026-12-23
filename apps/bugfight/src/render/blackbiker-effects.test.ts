import { describe, expect, it, vi } from "vitest";
import { BIKER_CHIPS, bikerEffects, isBikerEvent } from "./blackbiker-effects.ts";
import type { Particles } from "./particles.ts";

describe("the effects of the Black Biker", () => {
  it("knows its events", () => {
    expect(isBikerEvent({ type: "blackbiker-crash", x: 0, y: 0 })).toBe(true);
    expect(isBikerEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws up dust at the place of the event, and its crash shakes more than a gust", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const crash = bikerEffects({ type: "blackbiker-crash", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    burst.mockClear();
    expect(bikerEffects({ type: "blackbiker-gust", x: 0, y: 0 }, particles)).toBeLessThan(crash);
    expect(burst).not.toHaveBeenCalled();
  });

  it("has no pink: only its splinters hurt", () => {
    for (const color of BIKER_CHIPS.colors) expect(color.getHexString()).not.toBe("ff2e88");
  });
});
