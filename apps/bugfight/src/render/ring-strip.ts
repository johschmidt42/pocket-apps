import { BufferGeometry, Float32BufferAttribute } from "three";

/**
 * A strip for a ring with `steps` parts: x is the part of the way round (0 to 1), y is -1 at the inner edge and 1 at the outer
 * one. The shader bends it into a ring.
 */
export function ringStrip(steps: number): BufferGeometry {
  const geometry = new BufferGeometry();
  const points: number[] = [];
  const index: number[] = [];
  for (let step = 0; step <= steps; step++) {
    points.push(step / steps, -1, 0, step / steps, 1, 0);
    if (step === steps) continue;
    const at = step * 2;
    index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
  }
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}
