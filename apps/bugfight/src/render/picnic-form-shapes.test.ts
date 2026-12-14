import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  combCells,
  creamRing,
  grateBars,
  hexagon,
  lobedRing,
  mownAt,
  paperBands,
  planksIn,
  ringPiece,
} from "./picnic-form-shapes.ts";

const far = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y);

describe("the shapes of the forms of the picnic", () => {
  it("mows a lawn in even stripes that have no seam at the edge of the tile", () => {
    const places = Array.from({ length: 320 }, (_, step) => ({ x: 400, y: step * 10 }));
    const lights = places.map((place) => mownAt(place, 3200, 10, 0.2));
    expect(Math.min(...lights)).toBe(-1);
    expect(Math.max(...lights)).toBe(1);
    // Half of the lawn looks light and half of it looks dark.
    expect(lights.filter((light) => light > 0).length / lights.length).toBeCloseTo(0.5, 1);
    for (const { x, y } of places) {
      expect(mownAt({ x, y: y + 3200 }, 3200, 10, 0.2)).toBeCloseTo(
        mownAt({ x, y }, 3200, 10, 0.2),
      );
    }
  });

  it("cuts the edge of a lace paper into round lobes", () => {
    const reach = lobedRing(100, 12, 0.2, 240).map(far);
    expect(reach).toHaveLength(240);
    expect(Math.max(...reach)).toBeCloseTo(100, 0);
    expect(Math.min(...reach)).toBeCloseTo(80, 0);
    const tops = reach.filter(
      (one, index) => one > (reach.at(index - 1) ?? 0) && one >= (reach[(index + 1) % 240] ?? 0),
    );
    expect(tops).toHaveLength(12);
  });

  it("gives a rosette of cream its ridges, and each one is steep at one side", () => {
    const reach = creamRing(50, 9, 0.3, 0.4).map(far);
    expect(reach).toHaveLength(72);
    expect(Math.max(...reach)).toBeLessThanOrEqual(50.001);
    expect(Math.min(...reach)).toBeCloseTo(35);
    // On its way around, the edge goes out fast and comes back slowly.
    const rises = reach.filter((one, index) => one > (reach.at(index - 1) ?? 0)).length;
    expect(rises).toBeLessThan(reach.length / 2);
  });

  it("cuts a piece out of a ring, and a wedge with its tip in the middle", () => {
    const rind = ringPiece(80, 100, 0, 1, 6);
    expect(rind).toHaveLength(14);
    for (const point of rind) expect([80, 100]).toContain(Math.round(far(point)));
    const wedge = ringPiece(0, 100, 0, 1, 6);
    expect(wedge).toHaveLength(8);
    expect(wedge[0]).toEqual({ x: 0, y: 0 });
  });

  it("fills a table with boards that are not all the same, with no gap", () => {
    const planks = planksIn(cosmeticRandom(3), 1600, 8);
    expect(planks).toHaveLength(8);
    expect(planks[0]?.from).toBe(0);
    expect(planks.at(-1)?.to).toBe(1600);
    planks.slice(1).forEach((plank, index) => {
      expect(plank.from).toBe(planks[index]?.to);
    });
    const wide = planks.map(({ from, to }) => to - from);
    expect(Math.min(...wide)).toBeGreaterThan(120);
    expect(new Set(wide).size).toBeGreaterThan(4);
  });

  it("cuts the bars of a grate at its ring", () => {
    const bars = grateBars(400, 20);
    expect(bars).toHaveLength(20);
    for (const { at, half } of bars) expect(Math.hypot(at, half)).toBeCloseTo(400);
    expect(bars[1]!.at - bars[0]!.at).toBeCloseTo(40);
  });

  it("sets the cells of a comb side by side in a circle", () => {
    const cells = combCells(200, 50);
    expect(cells.length).toBeGreaterThan(40);
    for (const cell of cells) {
      expect(far(cell)).toBeLessThanOrEqual(200);
      const next = cells
        .filter((other) => other !== cell)
        .map((other) => Math.hypot(other.x - cell.x, other.y - cell.y));
      expect(Math.min(...next)).toBeCloseTo(50);
    }
    const corners = hexagon({ x: 10, y: 20 }, 50);
    expect(corners).toHaveLength(6);
    // From side to side it is as wide as the distance of two cells.
    expect(
      Math.max(...corners.map(({ x }) => x)) - Math.min(...corners.map(({ x }) => x)),
    ).toBeCloseTo(50);
  });

  it("gives a shell of the nest of paper bands from its edge to its middle, each in another color than the last one", () => {
    for (let seed = 1; seed < 20; seed++) {
      const bands = paperBands(cosmeticRandom(seed), 6, 0.05, 0.12);
      expect(bands[0]?.from).toBe(1);
      expect(bands.length).toBeGreaterThan(7);
      bands.slice(1).forEach((band, index) => {
        expect(band.tone).not.toBe(bands[index]?.tone);
        expect(band.from).toBeLessThan(bands[index]!.from);
      });
      expect(bands.every(({ tone }) => tone >= 0 && tone < 6)).toBe(true);
    }
  });
});
