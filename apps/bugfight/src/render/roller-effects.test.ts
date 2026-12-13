import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import { isRollEvent, rollEffects } from "./roller-effects.ts";

describe("the effects of the ball rollers", () => {
  it("knows their events", () => {
    expect(isRollEvent({ type: "ball-push", x: 0, y: 0 })).toBe(true);
    expect(isRollEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("raises dust at the place of the event, and shakes the more the harder the knock is", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    expect(rollEffects({ type: "ball-push", x: 12, y: 34 }, particles)).toBe(0);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    const soft = rollEffects({ type: "ball-knock", x: 0, y: 0, speed: 60 }, particles);
    const hard = rollEffects({ type: "ball-knock", x: 0, y: 0, speed: 900 }, particles);
    expect(hard).toBeGreaterThan(soft);
    const bowled = rollEffects({ type: "bowled", x: 0, y: 0, chain: 1 }, particles);
    expect(rollEffects({ type: "strike", x: 0, y: 0 }, particles)).toBeGreaterThan(bowled);
  });
});
