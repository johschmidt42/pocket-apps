import { describe, expect, it, vi } from "vitest";
import { hunterEffects, isHunterEvent, type HunterEvent } from "./hunters-effects.ts";

const AT = { x: 12, y: 34 };

/** The particles that fly, their colors, and the shake. */
function effectOf(event: HunterEvent) {
  const burst = vi.fn();
  const shake = hunterEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number; colors: unknown[] });
  return {
    shake,
    particles: looks.reduce((sum, { count }) => sum + count, 0),
    colors: looks[0]?.colors,
  };
}

describe("the effects of the hunters of the sunflower field", () => {
  it("knows their events", () => {
    expect(isHunterEvent({ type: "crabspider-leap", ...AT })).toBe(true);
    expect(isHunterEvent({ type: "cicada-sing", ...AT })).toBe(true);
    expect(isHunterEvent({ type: "foam-burst", ...AT })).toBe(false);
  });

  it("has no particles for the warnings: the figures and the view show them", () => {
    for (const type of [
      "crabspider-rear",
      "robberfly-aim",
      "robberfly-lock",
      "cicada-swell",
      "cicada-sing",
    ] as const)
      expect(effectOf({ type, ...AT })).toMatchObject({ particles: 0, shake: 0 });
  });

  it("throws pollen with a leap, and shakes the picture a little at its end", () => {
    expect(effectOf({ type: "crabspider-leap", ...AT }).particles).toBeGreaterThan(0);
    expect(effectOf({ type: "crabspider-snap", ...AT }).shake).toBeGreaterThan(0);
    expect(effectOf({ type: "crabspider-exposed", ...AT }).particles).toBeGreaterThan(0);
  });

  it("scatters scraps of a petal in its color, more when it curls", () => {
    const hit = effectOf({ type: "petal-hit", ...AT, tint: 0 });
    const curl = effectOf({ type: "petal-curl", ...AT, tint: 2 });
    expect(curl.particles).toBeGreaterThan(hit.particles);
    expect(curl.colors).not.toEqual(hit.colors);
  });

  it("blows air behind a strike, at its end, and when a cicada takes off; a stopped song breaks", () => {
    for (const type of [
      "robberfly-strike",
      "robberfly-turn",
      "cicada-flee",
      "cicada-hush",
    ] as const)
      expect(effectOf({ type, ...AT }).particles).toBeGreaterThan(0);
  });
});
