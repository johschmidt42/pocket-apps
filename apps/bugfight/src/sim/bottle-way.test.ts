import { describe, expect, it } from "vitest";
import { searchWay } from "./bottle-way.ts";

const CALM = { x: 0, y: 0, prizes: [], seconds: 1, sideSpeed: 600 };

describe("the search for a way", () => {
  it("stays where it is when nothing comes", () => {
    const { way, hits } = searchWay({ ...CALM, hurdles: [] });
    expect(hits).toBe(0);
    expect(way).toHaveLength(24);
    expect(Math.max(...way.map(Math.abs))).toBeLessThan(15);
  });

  it("flies around a thing that comes", () => {
    const hurdle = { x: 0, y: 400, speedX: 0, speedY: -500, keep: 80 };
    const { way, hits } = searchWay({ ...CALM, hurdles: [hurdle] });
    expect(hits).toBe(0);
    // The thing passes after 0.8 seconds.
    expect(Math.abs(way[19] ?? 0)).toBeGreaterThanOrEqual(75);
  });

  it("sees a wall, and takes the way with the fewest hits", () => {
    const wall = Array.from({ length: 17 }, (_, index) => ({
      ...{ x: -800 + index * 100, y: 300, speedX: 0, speedY: -500 },
      keep: 80,
    }));
    expect(searchWay({ ...CALM, hurdles: wall }).hits).toBeGreaterThan(0);
  });

  it("makes a detour for grains, but not through a thing", () => {
    const prize = { x: 200, y: 400, speed: 500, worth: 20 };
    const { way } = searchWay({ ...CALM, hurdles: [], prizes: [prize] });
    expect(Math.abs((way[19] ?? 0) - 200)).toBeLessThan(60);
    const guard = { x: 200, y: 400, speedX: 0, speedY: -500, keep: 100 };
    const safe = searchWay({ ...CALM, hurdles: [guard], prizes: [prize] });
    expect(safe.hits).toBe(0);
    expect(Math.abs((safe.way[19] ?? 0) - 200)).toBeGreaterThanOrEqual(85);
  });
});
