import { describe, expect, it, vi } from "vitest";
import { isSpinnerEvent, spinnerEffects, type SpinnerEvent } from "./spinners-effects.ts";

const AT = { x: 12, y: 34 };

function effectOf(type: SpinnerEvent["type"]) {
  const burst = vi.fn();
  const shake = spinnerEffects({ type, ...AT }, { burst } as never);
  return { shake, bursts: burst.mock.calls.length };
}

describe("the effects of the spiders of the cave", () => {
  it("knows their events", () => {
    expect(isSpinnerEvent({ type: "whip-crack", ...AT })).toBe(true);
    expect(isSpinnerEvent({ type: "foam-burst", ...AT })).toBe(false);
  });

  it("has no particles for the warnings: the figures and the view show them", () => {
    for (const type of ["whip-coil", "glue-swell", "glue-dry"] as const)
      expect(effectOf(type)).toEqual({ shake: 0, bursts: 0 });
  });

  it("throws dust and drops, and a crack shakes the picture a little", () => {
    for (const type of ["whip-touch", "whip-crack", "glue-spit", "glue-cut"] as const)
      expect(effectOf(type).bursts).toBe(1);
    expect(effectOf("whip-crack").shake).toBeGreaterThan(0);
  });
});
