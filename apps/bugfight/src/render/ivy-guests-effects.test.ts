import { describe, expect, it, vi } from "vitest";
import { isIvyGuestEvent, ivyGuestEffects } from "./ivy-guests-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the ivy bees and the crane flies", () => {
  it("knows their events", () => {
    expect(isIvyGuestEvent({ type: "ivyball-burst", ...AT })).toBe(true);
    expect(isIvyGuestEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "ivyball-bounce" }, bursts: 2, shakes: true },
    { event: { type: "ivyball-peel", bees: 4 }, bursts: 1, shakes: true },
    { event: { type: "ivyball-burst" }, bursts: 3, shakes: true },
    { event: { type: "ivybee-shoot" }, bursts: 1, shakes: false },
    { event: { type: "cranefly-leg" }, bursts: 1, shakes: true },
    { event: { type: "cranefly-spread" }, bursts: 0, shakes: false },
    { event: { type: "cranefly-shake" }, bursts: 1, shakes: false },
    { event: { type: "cranefly-dart" }, bursts: 1, shakes: false },
    { event: { type: "cranefly-kick" }, bursts: 2, shakes: false },
  ] as const)("shows $event.type at its place", ({ event, bursts, shakes }) => {
    const burst = vi.fn();
    const shake = ivyGuestEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledTimes(bursts);
    expect(burst.mock.calls.every(([x, y]) => x === 12 && y === 34)).toBe(true);
    expect(shake > 0).toBe(shakes);
  });
});
