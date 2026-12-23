import { describe, expect, it, vi } from "vitest";
import { hopperEffects, isHopperEvent } from "./hoppers-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the locusts and the click beetles", () => {
  it("knows their events", () => {
    expect(isHopperEvent({ type: "click-snap", ...AT })).toBe(true);
    expect(isHopperEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { type: "locusts-warn", shakes: false },
    { type: "locusts-come", shakes: true },
    { type: "locust-land", shakes: false },
    { type: "locust-spit", shakes: false },
    { type: "locust-leave", shakes: false },
    { type: "click-aim", shakes: false },
    { type: "click-dive", shakes: false },
    { type: "click-crash", shakes: true },
    { type: "click-topple", shakes: true },
    { type: "click-back", shakes: true },
    { type: "click-tick", shakes: false },
    { type: "click-snap", shakes: true },
  ] as const)("shows $type at its place", ({ type, shakes }) => {
    const burst = vi.fn();
    const shake = hopperEffects({ type, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
    expect(shake > 0).toBe(shakes);
  });
});
