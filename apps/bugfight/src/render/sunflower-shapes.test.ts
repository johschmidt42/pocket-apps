import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  crack,
  FIELD_NEST_HOLES,
  FIELD_TILE,
  FIELD_TRAIL_LINES,
  fieldTrails,
  furrowAngle,
  furrowShift,
  GOLDEN_ANGLE,
  OPEN_BAND,
  rowPlaces,
  seedSpiral,
  sunflowerHeads,
} from "./sunflower-shapes.ts";
import { placeWorkers } from "./workers.ts";

const TILE = 1600;

describe("the head of a sunflower", () => {
  it("puts each seed one golden angle after the seed before, and farther out", () => {
    const seeds = seedSpiral({ x: 100, y: 200 }, 80, 300);
    expect(seeds).toHaveLength(300);
    expect(GOLDEN_ANGLE).toBeCloseTo((137.508 * Math.PI) / 180, 4);
    seeds.forEach((seed, index) => {
      expect(seed.angle).toBeCloseTo(index * GOLDEN_ANGLE, 6);
      const far = Math.hypot(seed.center.x - 100, seed.center.y - 200);
      expect(far).toBeCloseTo(80 * seed.part, 6);
      expect(seed.part).toBeGreaterThan(index === 0 ? 0 : seeds[index - 1]!.part);
      expect(seed.part).toBeLessThan(1);
    });
  });

  it("gives each ring of the disc the same number of seeds per area", () => {
    const seeds = seedSpiral({ x: 0, y: 0 }, 100, 400);
    // The inner half of the radius is a quarter of the area: it holds a quarter of the seeds.
    expect(seeds.filter((seed) => seed.part < 0.5)).toHaveLength(100);
  });

  it("turns the full head", () => {
    const [first] = seedSpiral({ x: 0, y: 0 }, 100, 10, Math.PI / 2);
    expect(first!.angle).toBeCloseTo(Math.PI / 2, 6);
    expect(first!.center.x).toBeCloseTo(0, 6);
    expect(first!.center.y).toBeGreaterThan(0);
  });
});

describe("the earth of the field", () => {
  it("gives the furrows the same place and direction at the top and at the bottom of the tile", () => {
    expect(furrowShift(0, TILE)).toBeCloseTo(furrowShift(TILE, TILE), 6);
    expect(furrowAngle(0, TILE)).toBeCloseTo(furrowAngle(TILE, TILE), 6);
  });

  it("lets the furrows go down the field with a gentle curve", () => {
    for (let y = 0; y < TILE; y += 50) {
      expect(Math.abs(furrowShift(y, TILE))).toBeLessThanOrEqual(48);
      // Straight down is a quarter turn. A furrow is never more than 20 degrees away from it.
      expect(Math.abs(furrowAngle(y, TILE) - Math.PI / 2)).toBeLessThan(0.35);
      // The direction fits the curve: a short step along the angle stays on the furrow.
      const slope = (furrowShift(y + 1, TILE) - furrowShift(y - 1, TILE)) / 2;
      expect(1 / Math.tan(furrowAngle(y, TILE))).toBeCloseTo(slope, 3);
    }
  });

  it("makes a crack with sharp corners that goes about in one direction", () => {
    const points = crack(cosmeticRandom(7), { x: 10, y: 20 }, 0, 120, 6);
    expect(points).toHaveLength(7);
    expect(points[0]).toEqual({ x: 10, y: 20 });
    points.slice(1).forEach((point, index) => {
      const before = points[index]!;
      // Each part has the same length and goes forward.
      expect(Math.hypot(point.x - before.x, point.y - before.y)).toBeCloseTo(20, 6);
      expect(point.x).toBeGreaterThan(before.x);
    });
  });
});

describe("the rows of the field", () => {
  it("puts the plants of a row near its line, with about the same distance", () => {
    const places = rowPlaces(cosmeticRandom(2), 140, 60, 5, TILE);
    expect(places).toHaveLength(5);
    places.forEach((place, index) => {
      expect(Math.abs(place.x - 140)).toBeLessThanOrEqual(60);
      expect(place.y).toBeGreaterThanOrEqual(0);
      expect(place.y).toBeLessThan(TILE);
      const next = places[(index + 1) % 5]!;
      // Also the last plant and the first plant of the next tile are not too near.
      const gap = (next.y - place.y + TILE) % TILE;
      expect(gap).toBeGreaterThan(240);
      expect(gap).toBeLessThan(400);
    });
  });
});

describe("the ants of the sunflower field", () => {
  it("walk only in the open band in the middle, where no leaf passes over them", () => {
    for (const line of FIELD_TRAIL_LINES) {
      for (const point of line) {
        // The two lanes are 3.5 units to each side of the line.
        expect(point.x - 3.5).toBeGreaterThan(OPEN_BAND.left);
        expect(point.x + 3.5).toBeLessThan(OPEN_BAND.right);
      }
    }
  });

  it("walk from one entrance of the nest to the other, in the tile", () => {
    expect(FIELD_NEST_HOLES).toHaveLength(2);
    for (const { center } of FIELD_NEST_HOLES) {
      expect(center.y).toBeGreaterThanOrEqual(0);
      expect(center.y).toBeLessThan(FIELD_TILE);
    }
    const [line] = FIELD_TRAIL_LINES;
    const [start, end] = FIELD_NEST_HOLES;
    expect(Math.hypot(line![0]!.x - start!.center.x, line![0]!.y - start!.center.y)).toBeLessThan(
      1,
    );
    expect(
      Math.hypot(line!.at(-1)!.x - end!.center.x, line!.at(-1)!.y - end!.center.y),
    ).toBeLessThan(1);
    const trails = fieldTrails(cosmeticRandom(3));
    expect(trails[0]!.holes).toHaveLength(2);
    expect(placeWorkers(cosmeticRandom(4), trails).length).toBeGreaterThan(10);
  });
});

describe("the heads of the sunflowers", () => {
  it("has a row of large heads at each side, one old head in each row, and young heads nearer to the middle", () => {
    const heads = sunflowerHeads(cosmeticRandom(5), FIELD_TILE);
    expect(heads).toHaveLength(16);
    const large = heads.filter((head) => head.kind !== "young");
    const young = heads.filter((head) => head.kind === "young");
    expect(large).toHaveLength(10);
    expect(heads.filter((head) => head.kind === "old")).toHaveLength(2);
    for (const head of large) {
      expect(Math.min(head.center.x, 1600 - head.center.x)).toBeLessThanOrEqual(200);
      expect(head.radius).toBeGreaterThanOrEqual(115);
    }
    for (const head of young) {
      expect(Math.abs(Math.min(head.center.x, 1600 - head.center.x) - 420)).toBeLessThanOrEqual(70);
      expect(head.radius).toBeLessThanOrEqual(62);
    }
    // The same seed gives the same heads: the painter and the bumblebees agree.
    expect(sunflowerHeads(cosmeticRandom(5), FIELD_TILE)).toEqual(heads);
  });
});
