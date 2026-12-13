import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  along,
  BITTEN_STEPS,
  bittenLeaf,
  branch,
  crack,
  cutPiece,
  fairyRing,
  lumpLight,
  placesApart,
  sapEdge,
  thornsOf,
  toothedLeaf,
  trunkEdge,
  waveAt,
  winding,
  yearRing,
} from "./forest-form-shapes.ts";
import { FULL, tileDistance, type Point } from "./paint-shapes.ts";

const TILE = 3200;
const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);
const HERE: Point = { x: 0, y: 0 };

describe("the curves and the places of the forms of the forest", () => {
  it("makes curves that fit at the seam of the tile", () => {
    const waves = [
      { turns: 1, reach: 190, phase: 0.6 },
      { turns: 5, reach: 22, phase: 2 },
    ];
    expect(waveAt(0, TILE, waves)).toBeCloseTo(waveAt(TILE, TILE, waves), 6);
    expect(waveAt(700, TILE, waves)).not.toBeCloseTo(waveAt(1900, TILE, waves), 0);
    expect(Math.abs(waveAt(700, TILE, waves))).toBeLessThanOrEqual(212);
  });

  it("puts the things apart from each other, also over the seam, and only on free places", () => {
    const places = placesApart(cosmeticRandom(3), TILE, {
      count: 60,
      apart: 150,
      where: (random) => ({ x: random() * 1600, y: random() * TILE }),
      free: (place) => place.x > 400,
    });
    expect(places.length).toBeGreaterThan(40);
    places.forEach((place, index) => {
      expect(place.x).toBeGreaterThan(400);
      for (const other of places.slice(index + 1)) {
        expect(tileDistance(place, other, TILE)).toBeGreaterThanOrEqual(150);
      }
    });
  });

  it("gives up when there is no more room", () => {
    const places = placesApart(cosmeticRandom(3), TILE, {
      count: 10,
      apart: 50,
      where: () => ({ x: 10, y: 10 }),
    });
    expect(places).toHaveLength(1);
  });

  it("lights the side of a lump to the top left, also over the seam; between the lumps it is dark", () => {
    const lumps = [
      { center: { x: 500, y: 10 }, radius: 100 },
      { center: { x: 520, y: 20 }, radius: 40 },
    ];
    const lit = lumpLight({ x: 460, y: TILE - 30 }, lumps, TILE);
    const shaded = lumpLight({ x: 560, y: 70 }, lumps, TILE);
    expect(lit).toBeGreaterThan(shaded + 0.3);
    expect(lumpLight({ x: 900, y: 10 }, lumps, TILE)).toBeLessThan(0.2);
  });
});

describe("the wood of the forest", () => {
  const line = winding(cosmeticRandom(4), HERE, 0, 600, 5, 0.4);

  it("winds a way in its direction", () => {
    expect(line).toHaveLength(6);
    expect(line.at(-1)?.x).toBeGreaterThan(450);
  });

  it("makes a branch that gets thinner to its end, and lines that stay on it", () => {
    const one = branch(cosmeticRandom(5), line, 100, 10, 0.2);
    expect(one.widths).toHaveLength(one.points.length);
    expect(one.widths[0]).toBeGreaterThan(80);
    expect(one.widths.at(-1)).toBeLessThan(15);
    along(one, 0.8, cosmeticRandom(6), 0.1).forEach((point, index) => {
      expect(far(point, one.points[index] ?? HERE)).toBeLessThanOrEqual(
        (one.widths[index] ?? 0) / 2,
      );
    });
  });

  it("puts thorns at both sides of a stem; each one leans back to the start of the stem", () => {
    const straight = {
      points: Array.from({ length: 20 }, (_, index) => ({ x: index * 20, y: 0 })),
      widths: Array.from({ length: 20 }, () => 16),
    };
    const thorns = thornsOf(cosmeticRandom(7), straight, 3, 20);
    expect(thorns.length).toBeGreaterThan(4);
    expect(thorns.some(({ tip }) => tip.y > 8)).toBe(true);
    expect(thorns.some(({ tip }) => tip.y < -8)).toBe(true);
    for (const { foot, tip } of thorns) expect(tip.x).toBeLessThan(foot.x);
  });
});

describe("the leaves of the forest", () => {
  it("cuts round bites out of a gnawed leaf: it has less width there, but it never falls apart", () => {
    const whole = bittenLeaf(cosmeticRandom(8), HERE, 0, 120, 60, 0);
    const gnawed = bittenLeaf(cosmeticRandom(8), HERE, 0, 120, 60, 3);
    expect(gnawed).toHaveLength(whole.length);
    expect(gnawed[BITTEN_STEPS]?.x).toBeCloseTo(120, 6);
    const smaller = gnawed.filter(
      (point, index) => Math.abs(point.y) < Math.abs(whole[index]?.y ?? 0) - 4,
    );
    expect(smaller.length).toBeGreaterThan(6);
    gnawed.slice(2, BITTEN_STEPS - 2).forEach((point) => {
      expect(point.y).toBeGreaterThan(0);
    });
  });

  it("makes a cut piece with one round edge and one nearly straight edge", () => {
    const piece = cutPiece(cosmeticRandom(9), 20);
    expect(Math.min(...piece.map(({ y }) => y))).toBeLessThan(-8);
    expect(Math.max(...piece.map(({ y }) => y))).toBeLessThan(10);
  });

  it("gives the leaf of a bramble teeth at both sides", () => {
    const outline = toothedLeaf(HERE, 0, 80, 50, 6);
    expect(outline).toHaveLength(2 + 2 * 12);
    expect(Math.max(...outline.map(({ x }) => x))).toBeCloseTo(80, 6);
    const upper = outline.slice(1, 13).map(({ y }) => y);
    const turns = upper.filter(
      (y, index) =>
        index > 0 && index < 11 && y > (upper[index - 1] ?? 0) && y > (upper[index + 1] ?? 0),
    );
    expect(turns.length).toBeGreaterThanOrEqual(4);
  });
});

describe("the fairy ring and the cut trunk", () => {
  it("puts the mushrooms on a ring with a gap", () => {
    const caps = fairyRing(cosmeticRandom(10), { x: 500, y: 500 }, 200, 20);
    expect(caps.length).toBeGreaterThanOrEqual(20);
    for (const { center, size } of caps) {
      expect(Math.abs(far(center, { x: 500, y: 500 }) - 200)).toBeLessThan(80);
      expect(size).toBeLessThanOrEqual(1);
    }
    const turns = caps
      .map(({ center }) => Math.atan2(center.y - 500, center.x - 500))
      .sort((one, two) => one - two);
    const gaps = turns.map((turn, index) => (turns[index + 1] ?? (turns[0] ?? 0) + FULL) - turn);
    expect(Math.max(...gaps)).toBeGreaterThan(0.6);
  });

  it("makes year rings that never cross: round in the middle, as uneven as the trunk at the edge", () => {
    const heart = { x: 60, y: 80 };
    const rings = [100, 300, 500, 700].map((radius) => yearRing(radius, 700, heart, 90));
    for (let index = 0; index < 90; index++) {
      const out = rings.map((ring) => far(ring[index] ?? HERE, heart));
      expect(out).toEqual([...out].sort((one, two) => one - two));
      const angle = (FULL * index) / 90;
      expect(far(rings[3]?.[index] ?? HERE, HERE)).toBeCloseTo(700 * trunkEdge(angle), 6);
    }
  });

  it("opens a crack to the edge of the trunk", () => {
    const outline = crack(cosmeticRandom(11), HERE, 0, 400, 30);
    const last = outline.length / 2 - 1;
    const wide = (index: number) =>
      far(outline[index] ?? HERE, outline[outline.length - 1 - index] ?? HERE);
    expect(wide(0)).toBeCloseTo(0, 6);
    expect(wide(last)).toBeGreaterThan(15);
    expect(outline[last]?.x).toBeGreaterThan(300);
  });

  it("lets the sap run down in tongues", () => {
    const edge = sapEdge(-200, 200, 0, [
      { x: -80, half: 50, down: 100 },
      { x: 70, half: 60, down: 220 },
    ]);
    const at = (x: number) =>
      edge.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best));
    expect(at(-200).y).toBeCloseTo(0, 6);
    expect(at(70).y).toBeGreaterThan(230);
    expect(at(-80).y).toBeGreaterThan(at(-10).y + 60);
  });
});
