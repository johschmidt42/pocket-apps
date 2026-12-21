import { describe, expect, it, vi } from "vitest";
import { ATLAS_MOTH_CHIPS, atlasMothEffects, isAtlasMothEvent } from "./atlasmoth-effects.ts";
import type { Particles } from "./particles.ts";

function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

describe("the effects of the Atlas Moth", () => {
  it("knows its events", () => {
    expect(isAtlasMothEvent({ type: "atlasmoth-slam", x: 0, y: 0 })).toBe(true);
    expect(isAtlasMothEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws up dust at the place of the event, and its fall shakes more than a beat", () => {
    const { burst, particles } = fakeParticles();
    const crash = atlasMothEffects({ type: "atlasmoth-crash", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    const beat = atlasMothEffects({ type: "atlasmoth-beat", x: 0, y: 0, side: 1 }, particles);
    expect(beat).toBeLessThan(crash);
    burst.mockClear();
    expect(atlasMothEffects({ type: "atlasmoth-hiss", x: 0, y: 0 }, particles)).toBe(0);
    expect(burst).not.toHaveBeenCalled();
  });

  it("has no pink: only its clouds of scales hurt", () => {
    for (const color of ATLAS_MOTH_CHIPS.colors) expect(color.getHexString()).not.toBe("ff2e88");
  });
});
