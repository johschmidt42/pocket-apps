import { describe, expect, it, vi } from "vitest";
import {
  creamRain,
  flylordEffects,
  flylordSkin,
  isFlylordEvent,
  type FlylordEvent,
} from "./flylord-effects.ts";
import type { Particles } from "./particles.ts";

function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

describe("the effects of the Lord of the Flies", () => {
  it("knows his events", () => {
    expect(isFlylordEvent({ type: "flylord-flop", x: 0, y: 0 })).toBe(true);
    expect(isFlylordEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event. His belly flop shakes the most", () => {
    const { burst, particles } = fakeParticles();
    const shake = (type: FlylordEvent["type"]) => flylordEffects({ type, x: 12, y: 34 }, particles);
    const most = shake("flylord-flop");
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "dot" }));
    for (const type of ["flylord-bounce", "flylord-splat", "flylord-burp"] as const)
      expect(shake(type)).toBeLessThan(most);
    expect(shake("flylord-spit")).toBe(0);
  });

  it("a hit splashes cream off his fat, and chips off his thin back", () => {
    expect(flylordSkin(1).look).toBe("dot");
    expect(flylordSkin(0).look).toBe("chip");
  });

  it("at his death, cream rains from many places around him", () => {
    const { burst, particles } = fakeParticles();
    creamRain(100, 50, particles);
    expect(burst.mock.calls.length).toBeGreaterThan(3);
    expect(burst).toHaveBeenCalledWith(100, 50, expect.objectContaining({ look: "dot" }));
  });
});
