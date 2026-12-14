import { describe, expect, it, vi } from "vitest";
import { isSwimmerEvent, swimmerEffects, type SwimmerEvent } from "./swimmer-effects.ts";

const AT = { x: 12, y: 34 };

/** The drops that fly, and the shake. */
function effectOf(event: SwimmerEvent) {
  const burst = vi.fn();
  const shake = swimmerEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  return { shake, drops: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the swimmers", () => {
  it("knows their events", () => {
    expect(isSwimmerEvent({ type: "spout", ...AT, size: 1 })).toBe(true);
    expect(isSwimmerEvent({ type: "whirl-spin", ...AT })).toBe(false);
  });

  it("splashes more for a large spout and for the dive of many beetles", () => {
    const small = effectOf({ type: "spout", ...AT, size: 1 });
    const large = effectOf({ type: "spout", ...AT, size: 1.5 });
    expect(large.drops).toBeGreaterThan(small.drops);
    expect(large.shake).toBeGreaterThan(small.shake);
    const dive = (count: number) => effectOf({ type: "whirligig-dive", ...AT, count }).drops;
    expect(dive(6)).toBeGreaterThan(dive(1));
  });

  it("shakes more for the knock that hurts, and shows nothing new when a whirl starts to spin", () => {
    const tap = (hurts: boolean) => effectOf({ type: "strider-tap", ...AT, hurts });
    expect(tap(true).shake).toBeGreaterThan(tap(false).shake);
    expect(effectOf({ type: "whirligig-throw", ...AT }).drops).toBeGreaterThan(0);
    expect(effectOf({ type: "whirligig-spin", ...AT })).toEqual({ shake: 0, drops: 0 });
  });
});
