import { describe, expect, test } from "vitest";
import { cryPicture } from "./cry-shapes.ts";

const ROAR = { seconds: 0.6, length: 1.8, x: 0, y: 200 };

/** The distances of the points of a shard from the mouth. */
const distances = (points: string) =>
  points.split(" ").map((point) => {
    const [x = 0, y = 0] = point.split(",").map(Number);
    return Math.hypot(x, y);
  });

describe("the picture of the cry of a boss", () => {
  test("fades in at its start and out at its end", () => {
    expect(cryPicture({ ...ROAR, seconds: 0 }).strength).toBe(0);
    expect(cryPicture(ROAR).strength).toBe(1);
    expect(cryPicture({ ...ROAR, seconds: 1.65 }).strength).toBeCloseTo(0.5);
    expect(cryPicture({ ...ROAR, seconds: 2 }).strength).toBe(0);
  });

  test("sends rings one after the other: an older ring is larger and wider", () => {
    const rings = cryPicture(ROAR).rings;
    expect(rings.map((ring) => ring.id)).toEqual([0, 1]);
    const [older, newer] = rings;
    expect(older!.radius).toBeGreaterThan(newer!.radius);
    expect(older!.band).toBeGreaterThan(newer!.band);
    // A ring comes fast, and fades at the end of its life.
    expect(cryPicture({ ...ROAR, seconds: 0 }).rings[0]!.opacity).toBe(0);
    expect(newer!.opacity).toBe(1);
    expect(cryPicture({ ...ROAR, seconds: 1.25 }).rings[0]!.opacity).toBeLessThan(0.2);
    // At the end of the cry, no new ring starts.
    expect(cryPicture({ ...ROAR, seconds: 1.79 }).rings.every((ring) => ring.id <= 3)).toBe(true);
  });

  test("has a band of streaks around each ring, and sharp spikes that stand out of it", () => {
    const [ring] = cryPicture(ROAR).rings;
    expect(ring!.streaks).toHaveLength(64);
    expect(ring!.spikes).toHaveLength(18);
    for (const streak of ring!.streaks) {
      const [inner = 0, , outer = 0] = distances(streak.points);
      expect(inner).toBeLessThan(ring!.radius);
      expect(outer).toBeGreaterThan(ring!.radius);
    }
    for (const spike of ring!.spikes) {
      const [, , outer = 0] = distances(spike.points);
      expect(outer).toBeGreaterThan(ring!.radius + ring!.band);
    }
  });

  test("lets its spikes flicker", () => {
    const spikes = cryPicture(ROAR).rings[0]!.spikes;
    expect(cryPicture({ ...ROAR, seconds: 0.62 }).rings[0]!.spikes).not.toEqual(spikes);
  });
});
