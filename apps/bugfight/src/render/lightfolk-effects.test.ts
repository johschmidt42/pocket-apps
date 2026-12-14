import { describe, expect, it, vi } from "vitest";
import { isLightfolkEvent, lightfolkEffects, type LightfolkEvent } from "./lightfolk-effects.ts";

const AT = { x: 12, y: 34 };

/** The particles that fly, and the shake. */
function effectOf(event: LightfolkEvent) {
  const burst = vi.fn();
  const shake = lightfolkEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  return { shake, particles: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the meal moths and the silverfish", () => {
  it("knows their events", () => {
    expect(isLightfolkEvent({ type: "moth-line", ...AT })).toBe(true);
    expect(isLightfolkEvent({ type: "spout", ...AT, size: 1 })).toBe(false);
  });

  it("gives more dust when a flare draws many moths", () => {
    const lure = (count: number) => effectOf({ type: "moth-lure", ...AT, count }).particles;
    expect(lure(9)).toBeGreaterThan(lure(3));
    expect(lure(30)).toBe(lure(10));
  });

  it("shows more for an attack than for its warning", () => {
    const gather = effectOf({ type: "moth-gather", ...AT });
    const line = effectOf({ type: "moth-line", ...AT });
    expect(line.particles).toBeGreaterThan(gather.particles);
    expect(line.shake).toBeGreaterThan(gather.shake);
    const glint = effectOf({ type: "silverfish-glint", ...AT });
    const rush = effectOf({ type: "silverfish-rush", ...AT });
    expect(rush.particles).toBeGreaterThan(glint.particles);
    expect(rush.shake).toBeGreaterThan(glint.shake);
  });

  it("scatters glitter on a flight and silver scales after a hit", () => {
    expect(effectOf({ type: "silverfish-flee", ...AT }).particles).toBeGreaterThan(0);
    expect(effectOf({ type: "silverfish-scales", ...AT }).particles).toBeGreaterThan(10);
  });
});
