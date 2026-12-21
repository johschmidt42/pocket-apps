import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  bananaLeaf,
  palmFrond,
  pitcherMouth,
  ribAngles,
  ribbedOutline,
  ringPlaces,
  rosetteLeaves,
  strapLeaf,
} from "./greenhouse-form-shapes.ts";
import { FULL, type Point } from "./paint-shapes.ts";

const ORIGIN: Point = { x: 0, y: 0 };
const distance = (one: Point, other: Point = ORIGIN) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the shapes of the forms of the greenhouse", () => {
  it("gives a cactus round ribs with grooves between them", () => {
    const outline = ribbedOutline(100, 8, 0.2, 0.3, 6);
    expect(outline).toHaveLength(48);
    // The first point is the top of the first rib, in the direction of the turn.
    expect(distance(outline[0] ?? ORIGIN)).toBeCloseTo(100, 6);
    expect(Math.atan2(outline[0]?.y ?? 0, outline[0]?.x ?? 0)).toBeCloseTo(0.3, 6);
    // In the middle between two tops is the groove.
    expect(distance(outline[3] ?? ORIGIN)).toBeCloseTo(80, 6);
    for (const point of outline) {
      expect(distance(point)).toBeGreaterThanOrEqual(80 - 1e-6);
      expect(distance(point)).toBeLessThanOrEqual(100 + 1e-6);
    }
    const angles = ribAngles(8, 0.3);
    expect(angles).toHaveLength(8);
    expect(angles[0]).toBeCloseTo(0.3, 6);
    expect((angles[1] ?? 0) - (angles[0] ?? 0)).toBeCloseTo(FULL / 8, 6);
  });

  it("puts the leaves of a rosette in rings: the inner leaves shorter and on top", () => {
    const leaves = rosetteLeaves(cosmeticRandom(4), 9, 3, 200, 60);
    expect(leaves).toHaveLength(27);
    const ring = (index: number) => leaves.slice(index * 9, index * 9 + 9);
    const longest = (list: typeof leaves) => Math.max(...list.map(({ length }) => length));
    const shortest = (list: typeof leaves) => Math.min(...list.map(({ length }) => length));
    expect(longest(ring(0))).toBeLessThanOrEqual(200 * 1.06);
    expect(shortest(ring(0))).toBeGreaterThanOrEqual(200 * 0.88);
    expect(longest(ring(2))).toBeLessThan(shortest(ring(0)));
    for (const { width } of ring(2)) expect(width).toBeLessThan(60);
  });

  it("makes a long pointed leaf: widest at its part `widest`, pointed at its tip", () => {
    const leaf = strapLeaf({ x: 10, y: 0 }, 0, 100, 20, 0.5, 8);
    expect(leaf).toHaveLength(17);
    // The tip is in the middle of the outline.
    expect(leaf[8]).toEqual({ x: 110, y: 0 });
    const widths = leaf.slice(0, 8).map(({ y }) => Math.abs(y));
    expect(Math.max(...widths)).toBeCloseTo(10, 6);
    expect(widths[4]).toBeCloseTo(10, 6);
    // Narrower at the base than in the middle, and narrow before the tip.
    expect(widths[0]).toBeLessThan(10);
    expect(widths[7]).toBeLessThan(5);
    // The two sides are mirror pictures.
    leaf.slice(0, 8).forEach((point, index) => {
      expect(leaf[16 - index]?.y).toBeCloseTo(-point.y, 6);
    });
  });

  it("tears a banana leaf from its edge in to its rib", () => {
    const leaf = bananaLeaf(cosmeticRandom(9), ORIGIN, 0, 600, 200, 5);
    expect(leaf.rib).toHaveLength(9);
    expect(distance(leaf.rib[8] ?? ORIGIN)).toBeGreaterThan(590);
    expect(leaf.tears).toHaveLength(5);
    for (const [inner = ORIGIN, outer = ORIGIN] of leaf.tears) {
      // A tear starts near the rib and goes past the edge.
      expect(Math.abs(inner.y)).toBeLessThan(Math.abs(outer.y));
      expect(Math.abs(outer.y)).toBeLessThan(120);
    }
    // The tip is round: the tip and the points next to it come in a little.
    const tip = leaf.outline[(leaf.outline.length - 1) / 2] ?? ORIGIN;
    expect(tip.x).toBeCloseTo(600 * 0.97, 6);
    expect(leaf.outline[(leaf.outline.length - 1) / 2 - 1]?.x).toBeLessThan(tip.x);
  });

  it("gives a palm frond pairs of leaflets, longest in its middle", () => {
    const frond = palmFrond(cosmeticRandom(2), ORIGIN, 0, 500, 12, 0);
    expect(frond.stalk).toHaveLength(9);
    expect(frond.stalk[8]?.x).toBeCloseTo(500, 6);
    expect(frond.leaflets).toHaveLength(24);
    const length = ({ base, tip }: { base: Point; tip: Point }) => distance(tip, base);
    const first = frond.leaflets[0];
    const middle = frond.leaflets[12];
    expect(first && middle && length(first) < length(middle)).toBe(true);
    // The two leaflets of a pair go to the two sides.
    expect(Math.sign(frond.leaflets[0]?.tip.y ?? 0)).toBe(
      -Math.sign(frond.leaflets[1]?.tip.y ?? 0),
    );
    // With a bend, the frond curves to one side.
    const bent = palmFrond(cosmeticRandom(2), ORIGIN, 0, 500, 12, 60);
    expect(bent.stalk[8]?.y).toBeCloseTo(60, 6);
  });

  it("opens the mouth of a pitcher to its side, with the hood over its back", () => {
    const { rim, hood } = pitcherMouth(40, 0);
    expect(rim).toHaveLength(24);
    expect(hood).toHaveLength(16);
    // The front of the rim (to the angle) is wider out than its back.
    expect(rim[0]?.x).toBeCloseTo(40, 6);
    expect(rim[12]?.x).toBeCloseTo(-40 * 0.86, 6);
    // The hood stands at the back.
    const back = hood.reduce((sum, { x }) => sum + x, 0) / hood.length;
    expect(back).toBeLessThan(-20);
  });

  it("puts things in a ring around the middle", () => {
    const places = ringPlaces(cosmeticRandom(5), 6, 30, 0, 0);
    expect(places).toHaveLength(6);
    for (const place of places) expect(distance(place)).toBeCloseTo(30, 6);
    expect(places[0]?.x).toBeCloseTo(30, 6);
    expect(Math.atan2(places[1]?.y ?? 0, places[1]?.x ?? 0)).toBeCloseTo(FULL / 6, 6);
  });
});
