import { describe, expect, it } from "vitest";
import {
  biteOutline,
  fallenLeaf,
  heapAt,
  pearOutline,
  pumpkinRibs,
  shadedHalf,
  simpleLeaf,
  turned,
  type FallenKind,
} from "./autumn-form-shapes.ts";
import { puddleOutline } from "./autumn-puddle.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point } from "./paint-shapes.ts";

const ORIGIN: Point = { x: 0, y: 0 };
const KINDS: FallenKind[] = ["maple", "oak", "long", "heart", "hand", "ivy"];
const distance = ({ x, y }: Point, other: Point = ORIGIN) => Math.hypot(x - other.x, y - other.y);

describe("the shapes of the forms of the autumn garden", () => {
  it.each(KINDS)(
    "draws a leaf of the kind %s around its middle, about as large as asked",
    (kind) => {
      const blades = fallenLeaf(cosmeticRandom(5), kind, 0.7, 50);
      const reach = Math.max(
        ...blades.flatMap(({ outline }) => outline.map((point) => distance(point))),
      );
      expect(reach).toBeGreaterThan(38);
      expect(reach).toBeLessThan(66);
      for (const { outline, veins, shaded } of blades) {
        expect(outline.length).toBeGreaterThan(8);
        expect(veins.length).toBeGreaterThan(2);
        expect(shaded).toHaveLength(outline.length);
      }
    },
  );

  it("gives the leaf of a horse chestnut several fingers, and all other leaves one blade", () => {
    const count = (kind: FallenKind) => fallenLeaf(cosmeticRandom(5), kind, 0, 50).length;
    expect(count("hand")).toBeGreaterThan(4);
    const others = KINDS.filter((kind) => kind !== "hand");
    expect(others.map(count)).toEqual(others.map(() => 1));
  });

  it("puts the shade on the half of a leaf that looks away from the light at the top left", () => {
    const leaf = simpleLeaf(cosmeticRandom(2), { x: -50, y: 0 }, 0, 100, 50, 0.45);
    // The leaf points to the right: its lower half is in the shade.
    for (const { y } of shadedHalf(leaf, ORIGIN, 0)) expect(y).toBeGreaterThan(-1e-9);
    // It points down: its right half is in the shade.
    const down = simpleLeaf(cosmeticRandom(2), { x: 0, y: -50 }, Math.PI / 2, 100, 50, 0.45);
    for (const { x } of shadedHalf(down, ORIGIN, Math.PI / 2)) expect(x).toBeGreaterThan(-1e-9);
  });

  it("turns a point around the middle", () => {
    const { x, y } = turned({ x: 10, y: 0 }, Math.PI / 2);
    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(10, 9);
  });

  it("puts the ribs of a pumpkin all around, the ribs in the light on top", () => {
    const ribs = pumpkinRibs(cosmeticRandom(4), 100, 11);
    expect(ribs).toHaveLength(11);
    for (const { outline, reach } of ribs) {
      expect(outline[0]).toEqual(ORIGIN);
      expect(reach).toBeGreaterThan(90);
      expect(reach).toBeLessThan(105);
    }
    const lit = ribs.map(({ angle }) => -Math.cos(angle) * 0.6 - Math.sin(angle) * 0.8);
    expect(lit).toEqual(lit.toSorted((one, other) => one - other));
  });

  it("makes a pear with a round end and a narrow neck", () => {
    const pear = pearOutline(40);
    const wide = (from: number, to: number) =>
      Math.max(...pear.filter(({ x }) => x > from && x < to).map(({ y }) => Math.abs(y)));
    expect(wide(-40, 0)).toBeGreaterThan(wide(30, 60) * 1.4);
  });

  it("bites into the edge of a fruit, not into its middle", () => {
    const bite = biteOutline(cosmeticRandom(6), 40, 0, 16);
    for (const point of bite) expect(distance(point, { x: 40.8, y: 0 })).toBeLessThan(17);
    expect(Math.min(...bite.map(({ x }) => x))).toBeGreaterThan(20);
  });

  it("lights the slope of the heap at the top left, darkens the other one, and keeps the top even", () => {
    const middle = { x: 800, y: 1600 };
    expect(heapAt(middle, middle, 700)).toEqual({ part: 0, light: 0.5 });
    const lit = heapAt({ x: 800 - 360, y: 1600 - 480 }, middle, 700);
    const dark = heapAt({ x: 800 + 360, y: 1600 + 480 }, middle, 700);
    expect(lit.part).toBeCloseTo(600 / 700, 9);
    expect(lit.light).toBeGreaterThan(0.9);
    expect(dark.light).toBeLessThan(0.1);
    expect(Math.abs(heapAt({ x: 790, y: 1590 }, middle, 700).light - 0.5)).toBeLessThan(0.02);
  });

  it("closes the outline of a puddle in soft bays, with no jump", () => {
    const outline = puddleOutline(cosmeticRandom(8), 100);
    outline.forEach((point, index) => {
      expect(distance(point)).toBeGreaterThan(50);
      expect(distance(point)).toBeLessThan(112);
      expect(distance(point, outline[(index + 1) % outline.length])).toBeLessThan(14);
    });
  });
});
