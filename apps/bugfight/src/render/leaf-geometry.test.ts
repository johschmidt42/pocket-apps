import { describe, expect, test } from "vitest";
import type { LeafShape } from "../models/model.ts";
import { edgeAt, leafGeometry, lightOf } from "./leaf-geometry.ts";

const LEAF: LeafShape = {
  kind: "leaf",
  length: 300,
  width: 60,
  fold: 0.3,
  curl: 0.5,
  bites: [{ at: 0.5, side: 1, radius: 25, depth: 0.8 }],
};

describe("the shape of a leaf", () => {
  test("is pointed at its base and its tip, and widest a little before its middle", () => {
    expect(edgeAt(0, -1, LEAF)).toBe(0);
    expect(edgeAt(1, -1, LEAF)).toBeLessThan(1);
    const widths = [0.2, 0.4, 0.6, 0.8].map((u) => edgeAt(u, -1, LEAF));
    expect(Math.max(...widths)).toBe(widths[1]);
    expect(widths[1]).toBeCloseTo(LEAF.width, -1);
  });

  test("has a round notch where it was bitten, only on that side", () => {
    expect(edgeAt(0.5, 1, LEAF)).toBeLessThan(edgeAt(0.5, -1, LEAF) - 15);
    expect(edgeAt(0.3, 1, LEAF)).toBeCloseTo(edgeAt(0.3, -1, LEAF));
  });

  test("is painted: light midrib and veins, a darker blade, and yellow at the tip", () => {
    const [midrib] = lightOf(0.5, 0);
    const [blade] = lightOf(0.53, 0.5);
    const [edge] = lightOf(0.53, 0.98);
    expect(midrib).toBe(1);
    expect(blade).toBeLessThan(midrib);
    expect(edge).toBeLessThan(blade);
    const [red, , blue] = lightOf(0.98, 0.3);
    expect(blue).toBeLessThan(red);
  });

  test("is a closed blade with colors on its points, cupped and curled up to the camera", () => {
    const geometry = leafGeometry(LEAF);
    const positions = geometry.getAttribute("position");
    expect(geometry.getAttribute("color").count).toBe(positions.count);
    expect(geometry.getIndex()!.count % 3).toBe(0);
    // The top of the blade rises at its edges and its tip: its points reach higher than its midrib.
    let highest = -Infinity;
    for (let index = 0; index < positions.count; index++) {
      highest = Math.max(highest, positions.getZ(index));
    }
    expect(highest).toBeGreaterThan(10);
    geometry.dispose();
  });
});
