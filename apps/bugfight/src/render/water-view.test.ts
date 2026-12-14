import { expect, it } from "vitest";
import { createWaterView, waterRing } from "./water-view.ts";

it("draws wobbly rings that grow and go away where something breaks the surface", () => {
  const water = createWaterView();
  const shown = () => water.object.children.filter(({ visible }) => visible);
  water.update(0.1, [{ type: "water-ring", x: 50, y: -20, size: 1 }]);
  expect(shown()).toHaveLength(1);
  const [ring] = shown();
  expect(ring?.position.x).toBe(50);
  const small = ring?.scale.x ?? 0;
  water.update(0.3, []);
  expect(ring?.scale.x).toBeGreaterThan(small);
  water.update(1, []);
  expect(shown()).toHaveLength(0);
  // A splash makes three rings, one after the other.
  water.update(0.05, [{ type: "water-splash", x: 0, y: 0, size: 2 }]);
  expect(shown()).toHaveLength(1);
  water.update(0.3, []);
  expect(shown()).toHaveLength(3);
  water.reset();
  expect(shown()).toHaveLength(0);
  water.dispose();
});

it("has no perfect circle: its line wobbles, and it has gaps", () => {
  const points = waterRing(1);
  const radii = Array.from({ length: points.length / 3 }, (_, index) =>
    Math.hypot(points[index * 3] ?? 0, points[index * 3 + 1] ?? 0),
  );
  expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.1);
});
