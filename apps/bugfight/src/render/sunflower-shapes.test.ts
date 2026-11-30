import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  crack,
  furrowAngle,
  furrowShift,
  GOLDEN_ANGLE,
  heartLeaf,
  leafVeins,
  rowPlaces,
  seedSpiral,
} from "./sunflower-shapes.ts";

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

describe("the leaves of a sunflower", () => {
  // A leaf that grows to the right from (100, 200), with no wave at its edge and no curve.
  const base = { x: 100, y: 200 };
  const straight = () => heartLeaf(() => 0.5, base, 0, 100, 80, 0, 40);

  it("makes a leaf that starts at its stalk and has its tip in the middle of the outline", () => {
    const outline = straight();
    expect(outline).toHaveLength(40);
    expect(outline[0]!.x).toBeCloseTo(100, 6);
    expect(outline[0]!.y).toBeCloseTo(200, 6);
    expect(outline[20]!.x).toBeCloseTo(200, 6);
    expect(outline[20]!.y).toBeCloseTo(200, 6);
    // No other point is as far to the right as the tip.
    for (const point of outline) expect(point.x).toBeLessThanOrEqual(200 + 1e-9);
  });

  it("gives the leaf the shape of a heart: two round parts go back behind the stalk", () => {
    const outline = straight();
    const back = Math.min(...outline.map((point) => point.x));
    expect(back).toBeLessThan(92);
    // The two halves are the same, one above and one below the middle.
    for (let index = 1; index < 20; index++) {
      expect(outline[40 - index]!.x).toBeCloseTo(outline[index]!.x, 6);
      expect(outline[40 - index]!.y - 200).toBeCloseTo(200 - outline[index]!.y, 6);
    }
    // The leaf is about as wide as asked.
    const ys = outline.map((point) => point.y);
    const width = Math.max(...ys) - Math.min(...ys);
    expect(width).toBeGreaterThan(76);
    expect(width).toBeLessThan(90);
  });

  it("makes the edge wave a little, but not at the stalk and not at the tip", () => {
    const smooth = straight();
    const waved = heartLeaf(cosmeticRandom(5), base, 0, 100, 80, 0, 40, 0.1);
    expect(waved[0]!.x).toBeCloseTo(smooth[0]!.x, 6);
    expect(waved[20]!.x).toBeCloseTo(smooth[20]!.x, 6);
    const moves = waved.map((point, index) =>
      Math.hypot(point.x - smooth[index]!.x, point.y - smooth[index]!.y),
    );
    expect(Math.max(...moves)).toBeGreaterThan(0.5);
    expect(Math.max(...moves)).toBeLessThan(6);
  });

  it("curves the leaf: the tip moves to the side, the stalk stays", () => {
    const bent = heartLeaf(() => 0.5, base, 0, 100, 80, 30, 40);
    expect(bent[0]!.y).toBeCloseTo(200, 6);
    expect(bent[20]!.x).toBeCloseTo(200, 6);
    expect(bent[20]!.y).toBeCloseTo(230, 6);
  });

  it("turns the leaf in the direction of its angle", () => {
    const down = heartLeaf(() => 0.5, base, Math.PI / 2, 100, 80, 0, 40);
    expect(down[20]!.x).toBeCloseTo(100, 6);
    expect(down[20]!.y).toBeCloseTo(300, 6);
  });

  it("draws the veins in the leaf: one in the middle, and pairs to the two sides", () => {
    const veins = leafVeins(base, 0, 100, 80, 0, 5);
    expect(veins.middle[0]).toEqual(base);
    expect(veins.middle.at(-1)!.x).toBeCloseTo(195, 6);
    for (const point of veins.middle) expect(point.y).toBeCloseTo(200, 6);
    expect(veins.sides).toHaveLength(10);
    veins.sides.forEach((vein, index) => {
      expect(vein).toHaveLength(3);
      const [start, middle, end] = vein;
      // A vein starts on the middle vein and goes to one side: first up, then down, pair by pair.
      expect(start!.y).toBeCloseTo(200, 6);
      const side = index % 2 === 0 ? -1 : 1;
      expect((end!.y - 200) * side).toBeGreaterThan(10);
      expect(Math.abs(end!.y - 200)).toBeLessThan(40);
      expect(Math.abs(middle!.y - 200)).toBeLessThan(Math.abs(end!.y - 200));
    });
    // The first pair goes back into the round parts. The last pair points to the tip.
    expect(veins.sides[0]![2]!.x).toBeLessThan(140);
    expect(veins.sides[9]![2]!.x).toBeGreaterThan(veins.sides[9]![0]!.x);
    expect(veins.sides[9]![0]!.x).toBeCloseTo(160, 6);
  });

  it("keeps the veins in a leaf that curves", () => {
    const veins = leafVeins(base, 0, 100, 80, 30, 2);
    // The middle vein follows the curve to the tip.
    expect(veins.middle.at(-1)!.y).toBeCloseTo(200 + 30 * 0.95 * 0.95, 6);
    expect(veins.sides).toHaveLength(4);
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
