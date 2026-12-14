import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import {
  isRoachKingEvent,
  roachKingEffects,
  roachKingSkin,
  type RoachKingEvent,
} from "./roachking-effects.ts";

describe("the effects of the Cockroach King", () => {
  it("knows his events and the switch of his light", () => {
    expect(isRoachKingEvent({ type: "roachking-plop", x: 0, y: 0 })).toBe(true);
    expect(isRoachKingEvent({ type: "lamp-switch", x: 0, y: 0, on: true })).toBe(true);
    expect(isRoachKingEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event. The run against the boiler shakes the most", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const shake = (type: Exclude<RoachKingEvent["type"], "lamp-switch">) =>
      roachKingEffects({ type, x: 12, y: 34 }, particles);
    const most = shake("roachking-boiler");
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "spark" }));
    for (const type of ["roachking-bounce", "roachking-plop", "roachking-steam"] as const)
      expect(shake(type)).toBeLessThan(most);
    expect(shake("roachking-order")).toBe(0);
  });

  it("a hit tears shreds off his blue bag. In phase 3, it knocks chips off his shell", () => {
    const blue = roachKingSkin(1).colors[0]!;
    const brown = roachKingSkin(3).colors[0]!;
    expect(blue.b).toBeGreaterThan(blue.r);
    expect(brown.r).toBeGreaterThan(brown.b);
  });
});
