import { describe, expect, it, vi } from "vitest";
import { isLonglegsEvent, longlegsEffects, type LonglegsEvent } from "./longlegs-effects.ts";

const AT = { x: 12, y: 34 };

/** The pieces that fly, and the shake. */
function effectOf(type: LonglegsEvent["type"]) {
  const burst = vi.fn();
  const shake = longlegsEffects({ type, ...AT } as LonglegsEvent, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  const places = new Set(burst.mock.calls.map((call) => call[0] as number));
  return { shake, places: places.size, pieces: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the cellar spiders and the millipedes", () => {
  it("knows their events", () => {
    expect(isLonglegsEvent({ type: "whirl-start", ...AT })).toBe(true);
    expect(isLonglegsEvent({ type: "whirl-spin", ...AT })).toBe(false);
  });

  it("shows a stone that flies off without a shake: it did no harm", () => {
    const ping = effectOf("whirl-ping");
    expect(ping.shake).toBe(0);
    expect(ping.pieces).toBeGreaterThan(0);
    expect(effectOf("whirl-start").pieces).toBeGreaterThan(ping.pieces);
  });

  it("shows more when the loop closes than when it flies or lies", () => {
    expect(effectOf("loop-shut").pieces).toBeGreaterThan(effectOf("loop-throw").pieces);
    expect(effectOf("loop-land").pieces).toBe(0);
  });

  it("raises dust along the whole rope when it slaps the floor", () => {
    expect(effectOf("rope-slap").places).toBe(5);
    expect(effectOf("rope-torn").pieces).toBeGreaterThan(effectOf("loop-shut").pieces);
  });

  it("shakes the most when a millipede falls apart", () => {
    const falls = effectOf("millipede-falls");
    expect(falls.shake).toBeGreaterThan(effectOf("millipede-roll").shake);
    expect(falls.pieces).toBeGreaterThan(effectOf("millipede-spray").pieces);
  });
});
