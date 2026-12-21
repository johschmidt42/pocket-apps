import { describe, expect, it, vi } from "vitest";
import {
  isWalkingLeafEvent,
  walkingLeafEffects,
  type WalkingLeafEvent,
} from "./walkingleaf-effects.ts";

const at = { x: 12, y: 34 };

/** The shake of the picture after this event, and the number of its bursts. */
function shown(event: WalkingLeafEvent) {
  const burst = vi.fn();
  const shake = walkingLeafEffects(event, { burst } as never);
  return { shake, burst, bursts: burst.mock.calls.length };
}

describe("the effects of the Walking Leaf", () => {
  it("knows its events, and not the events of the leaf blades", () => {
    expect(isWalkingLeafEvent({ type: "leaf-land", ...at })).toBe(true);
    expect(isWalkingLeafEvent({ type: "leaf-gust", ...at })).toBe(true);
    expect(isWalkingLeafEvent({ type: "leaf-cut", ...at })).toBe(false);
    expect(isWalkingLeafEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("her landing shakes the picture most, a found leaf less, an egg not at all", () => {
    const land = shown({ type: "leaf-land", ...at });
    expect(land.bursts).toBe(2);
    expect(land.burst).toHaveBeenCalledWith(12, 34, expect.anything());
    expect(shown({ type: "leaf-found", ...at }).shake).toBeLessThan(land.shake);
    expect(shown({ type: "leaf-egg", ...at })).toMatchObject({ shake: 0, bursts: 0 });
    for (const type of [
      "leaf-rustle",
      "leaf-throw",
      "leaf-egg-land",
      "leaf-hatch",
      "leaf-lift",
    ] as const)
      expect(shown({ type, ...at }).shake).toBeLessThan(land.shake);
  });
});
