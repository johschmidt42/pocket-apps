import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import { isWaspQueenEvent, waspQueenEffects } from "./waspqueen-effects.ts";

describe("the effects of the wasp queen", () => {
  it("knows her events", () => {
    expect(isWaspQueenEvent({ type: "wasp-queen-lunge", x: 0, y: 0 })).toBe(true);
    expect(isWaspQueenEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event, and shakes the more the harder it is", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const emerge = waspQueenEffects({ type: "wasp-queen-emerge", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledTimes(3);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    expect(waspQueenEffects({ type: "wasp-queen-feint", x: 0, y: 0 }, particles)).toBe(0);
    expect(waspQueenEffects({ type: "wasp-queen-cut", x: 0, y: 0 }, particles)).toBeLessThan(
      emerge,
    );
  });
});
