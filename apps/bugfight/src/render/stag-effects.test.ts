import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import { isStagEvent, stagEffects } from "./stag-effects.ts";

describe("the effects of the stag beetle", () => {
  it("knows his events", () => {
    expect(isStagEvent({ type: "stag-stamp", x: 0, y: 0 })).toBe(true);
    expect(isStagEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event, and shakes the more the harder it is", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const stamp = stagEffects({ type: "stag-stamp", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledTimes(2);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    expect(stagEffects({ type: "stag-open", x: 0, y: 0 }, particles)).toBe(0);
    expect(stagEffects({ type: "stag-toss", x: 0, y: 0 }, particles)).toBeLessThan(stamp);
  });
});
