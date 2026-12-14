import { describe, expect, it } from "vitest";
import type { BufferGeometry } from "three";
import { brickShape, lumpShape } from "./coal-geometry.ts";

const numbersOf = (shape: BufferGeometry, name: string) => [...shape.getAttribute(name).array];

describe("the shapes of the lumps", () => {
  it("have flat faces, with a normal that points out and a line only on real edges", () => {
    const shape = lumpShape(0, 15, 0.9);
    const places = numbersOf(shape, "position");
    const normals = numbersOf(shape, "normal");
    for (let point = 0; point < places.length; point += 3) {
      const out = [0, 1, 2].reduce(
        (sum, axis) => sum + (places[point + axis] ?? 0) * (normals[point + axis] ?? 0),
        0,
      );
      expect(out).toBeGreaterThan(0);
    }
    const edges = numbersOf(shape, "edge");
    // Each corner of a face lies on two of its edges: their distance is 0, or they have no line.
    expect(edges.filter((edge) => edge === 0).length).toBeGreaterThan(edges.length / 4);
    expect(Math.min(...edges)).toBe(0);
    expect(Math.max(...numbersOf(shape, "face"))).toBeLessThan(1);
  });

  it("are as large as the lump that Seven hits, each form another one", () => {
    const sizes = [0, 1, 2, 3, 4].map((form) => {
      const shape = lumpShape(form, 15 + form, 0.9);
      const places = numbersOf(shape, "position");
      let sum = 0;
      for (let point = 0; point < places.length; point += 3)
        sum += Math.hypot(...places.slice(point, point + 3));
      return sum / (places.length / 3);
    });
    for (const size of sizes) {
      expect(size).toBeGreaterThan(0.95);
      expect(size).toBeLessThan(1.15);
    }
    expect(new Set(sizes).size).toBe(5);
  });

  it("the briquette is a flat brick", () => {
    const shape = brickShape();
    shape.computeBoundingBox();
    const { max } = shape.boundingBox ?? { max: { x: 0, y: 0, z: 0 } };
    expect(max.x).toBeGreaterThan(max.y);
    expect(max.y).toBeGreaterThan(max.z);
  });
});
