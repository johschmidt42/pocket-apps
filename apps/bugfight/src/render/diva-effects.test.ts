import { describe, expect, it, vi } from "vitest";
import { divaEffects, isDivaEvent } from "./diva-effects.ts";
import type { Particles } from "./particles.ts";

describe("the effects of the Diva", () => {
  it("knows its events", () => {
    expect(isDivaEvent({ type: "diva-land", x: 0, y: 0 })).toBe(true);
    expect(isDivaEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws up petals at the place of the event, and a landing shakes more than a beat", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const land = divaEffects({ type: "diva-land", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    burst.mockClear();
    expect(divaEffects({ type: "diva-beat", x: 0, y: 0, beat: 1 }, particles)).toBeLessThan(land);
    expect(burst).not.toHaveBeenCalled();
  });
});
