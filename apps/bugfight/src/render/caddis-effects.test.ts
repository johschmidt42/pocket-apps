import { describe, expect, it, vi } from "vitest";
import { caddisEffects, isCaddisEvent } from "./caddis-effects.ts";
import type { Particles } from "./particles.ts";

describe("the effects of the Master Builder", () => {
  it("knows its events", () => {
    expect(isCaddisEvent({ type: "caddis-knock", x: 0, y: 0 })).toBe(true);
    expect(isCaddisEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("the burst of its house is the hardest one, at the place of the event", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const clack = caddisEffects({ type: "caddis-clack", x: 1, y: 2 }, particles);
    burst.mockClear();
    const bang = caddisEffects({ type: "caddis-burst", x: 12, y: 34 }, particles);
    expect(bang).toBeGreaterThan(clack * 4);
    expect(burst).toHaveBeenCalledTimes(5);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
  });
});
