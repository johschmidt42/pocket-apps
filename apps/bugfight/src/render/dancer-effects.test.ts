import { describe, expect, it, vi } from "vitest";
import { dancerEffects, isDancerEvent, type DancerEvent } from "./dancer-effects.ts";

const AT = { x: 12, y: 34 };

/** The particles that fly, and the shake. */
function effectOf(event: DancerEvent) {
  const burst = vi.fn();
  const shake = dancerEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  return { shake, count: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the dancers", () => {
  it("knows their events", () => {
    expect(isDancerEvent({ type: "skin-tear", ...AT })).toBe(true);
    expect(isDancerEvent({ type: "spout", ...AT, size: 1 })).toBe(false);
  });

  it("shakes only for the ball of light: a step aside and a moult are small", () => {
    const small: DancerEvent[] = [
      { type: "damselfly-dodge", ...AT, toX: 99, toY: 34 },
      { type: "mayfly-moult", ...AT },
      { type: "skin-tear", ...AT },
    ];
    for (const event of small) {
      const { shake, count } = effectOf(event);
      expect(shake).toBe(0);
      expect(count).toBeGreaterThan(0);
    }
    const gather = effectOf({ type: "mayfly-gather", ...AT });
    const ring = effectOf({ type: "mayfly-ring", ...AT });
    expect(gather.shake).toBeGreaterThan(ring.shake);
    expect(gather.count).toBeGreaterThan(ring.count);
  });
});
