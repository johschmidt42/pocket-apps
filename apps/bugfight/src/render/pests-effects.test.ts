import { describe, expect, it, vi } from "vitest";
import { isPestEvent, pestEffects, type PestEvent } from "./pests-effects.ts";

const AT = { x: 12, y: 34 };

/** The particles that fly, and the shake. */
function effectOf(event: PestEvent) {
  const burst = vi.fn();
  const shake = pestEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  return { shake, particles: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the pests of the greenhouse", () => {
  it("knows their events", () => {
    expect(isPestEvent({ type: "gnat-crumbs", ...AT })).toBe(true);
    expect(isPestEvent({ type: "foam-burst", ...AT })).toBe(true);
    expect(isPestEvent({ type: "spout", ...AT, size: 1 })).toBe(false);
  });

  it("throws up soil where the gnats come out", () => {
    for (const type of ["gnat-column", "gnat-crumbs", "gnat-rise"] as const)
      expect(effectOf({ type, ...AT }).particles).toBeGreaterThan(0);
  });

  it("splashes tomato juice: most of it when a tomato bursts over its own team", () => {
    const floor = effectOf({ type: "tomato-burst", ...AT, team: false });
    const team = effectOf({ type: "tomato-burst", ...AT, team: true });
    expect(team.particles).toBeGreaterThan(floor.particles);
    expect(team.shake).toBeGreaterThan(floor.shake);
    for (const type of ["tomato-touch", "tomato-smash", "tomato-hit", "tomato-return"] as const)
      expect(effectOf({ type, ...AT }).particles).toBeGreaterThan(0);
    for (const type of ["tomato-new", "tomato-windup"] as const)
      expect(effectOf({ type, ...AT })).toEqual({ particles: 0, shake: 0 });
  });

  it("shakes the picture harder when a pounce lands", () => {
    const land = effectOf({ type: "hopper-land", ...AT, pounce: false });
    const pounce = effectOf({ type: "hopper-land", ...AT, pounce: true });
    expect(pounce.particles).toBeGreaterThan(land.particles);
    expect(land.shake).toBe(0);
    expect(pounce.shake).toBeGreaterThan(0);
    expect(effectOf({ type: "hopper-leap", ...AT }).particles).toBeGreaterThan(0);
  });

  it("scatters foam when a ball comes, catches a stone and bursts", () => {
    const puff = effectOf({ type: "foam-puff", ...AT });
    const caught = effectOf({ type: "foam-catch", ...AT });
    const burst = effectOf({ type: "foam-burst", ...AT });
    expect(caught.particles).toBeGreaterThan(0);
    expect(burst.particles).toBeGreaterThan(puff.particles);
  });
});
