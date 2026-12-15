import { describe, expect, it } from "vitest";
import { Box3, Vector3 } from "three";
import { ant } from "../models/ant.ts";
import type { Figure } from "../models/model.ts";
import { createFigureView } from "./figure-view.ts";

describe("the size of a figure", () => {
  it("measures the body and the wings of a figure, not its thin legs, and not a part that it lost", () => {
    const view = createFigureView(ant);
    const size = view.bodySize();
    view.object.updateMatrixWorld(true);
    const all = new Box3().setFromObject(view.object).getSize(new Vector3());
    expect(size).toBeGreaterThan(30);
    expect(size).toBeLessThan((all.x + all.y) / 2);
    view.lose("wing-right");
    view.lose("wing-small-right");
    expect(view.bodySize()).toBeLessThan(size);
    view.dispose();
  });

  it("is 0 for a figure with nothing to see", () => {
    const empty: Figure = {
      ...ant,
      name: "empty",
      spec: { ...ant.spec, root: { name: "root" } },
    };
    const view = createFigureView(empty);
    expect(view.bodySize()).toBe(0);
    view.dispose();
  });
});
