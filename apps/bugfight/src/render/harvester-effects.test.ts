import { describe, expect, it, vi } from "vitest";
import { harvesterEffects, isHarvesterEvent, type HarvesterEvent } from "./harvester-effects.ts";

const AT = { x: 12, y: 34 };

/** The particles that fly, and the shake. */
function effectOf(event: HarvesterEvent) {
  const burst = vi.fn();
  const shake = harvesterEffects(event, { burst } as never);
  const looks = burst.mock.calls.map((call) => call[2] as { count: number });
  return { shake, particles: looks.reduce((sum, { count }) => sum + count, 0) };
}

describe("the effects of the harvester", () => {
  it("knows its events", () => {
    expect(isHarvesterEvent({ type: "harvester-jams", ...AT })).toBe(true);
    expect(isHarvesterEvent({ type: "spout", ...AT, size: 1 })).toBe(false);
  });

  it("shakes the most when the reel breaks and when the machine stops", () => {
    const breaks = effectOf({ type: "harvester-breaks", ...AT });
    const jams = effectOf({ type: "harvester-jams", ...AT });
    expect(breaks.shake).toBeGreaterThan(jams.shake);
    expect(breaks.particles).toBeGreaterThan(jams.particles);
    expect(effectOf({ type: "harvester-stands", ...AT }).shake).toBeGreaterThan(jams.shake);
    expect(effectOf({ type: "harvester-coughs", ...AT }).shake).toBeGreaterThan(jams.shake);
  });

  it("shakes a little when the machine comes, hoots, wipes and blows", () => {
    for (const type of ["rumbles", "comes", "hoots", "wipes", "blows"] as const)
      expect(effectOf({ type: `harvester-${type}`, ...AT }).shake).toBeGreaterThan(0);
  });

  it("throws earth, sparks and chaff at its hits", () => {
    const more = { id: 1, index: 0 };
    for (const type of [
      ...(["clod-hit", "clod-breaks", "clinks", "tosses", "head-bursts", "takes"] as const),
      ...(["pours", "spreads", "dust", "bolt-pops", "fuse-hit", "fuse-blows", "rains"] as const),
    ])
      expect(effectOf({ type: `harvester-${type}`, ...AT, ...more }).particles).toBeGreaterThan(0);
  });

  it("only warns, without a shake, before a part works", () => {
    for (const type of ["wiper-warns", "pipe-rattles", "pipe-coughs", "disc-warns"] as const)
      expect(effectOf({ type: `harvester-${type}`, ...AT })).toEqual({ shake: 0, particles: 0 });
  });
});
