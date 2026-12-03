import type { Mesh, MeshBasicMaterial } from "three";
import { describe, expect, it } from "vitest";
import { createWeatherView } from "./weather-view.ts";

/** The shade and the flash of the view, as their materials. */
function planes(view: ReturnType<typeof createWeatherView>): MeshBasicMaterial[] {
  return (view.object.children as Mesh[]).map((plane) => plane.material as MeshBasicMaterial);
}

describe("the weather of a shower of rain", () => {
  it("shows nothing in the sun", () => {
    const view = createWeatherView();
    view.update(0, [], 0.016);
    expect(view.object.children.every((plane) => !plane.visible)).toBe(true);
    expect(view.figureLight()).toBe(1);
  });

  it("darkens the garden under the clouds, and the figures a little", () => {
    const view = createWeatherView();
    view.update(1, [], 0.016);
    const [shade, flash] = planes(view);
    expect(shade?.opacity).toBeGreaterThan(0.4);
    expect(flash?.opacity).toBe(0);
    expect(view.figureLight()).toBeLessThan(1);
    expect(view.figureLight()).toBeGreaterThan(0.5);
  });

  it("lights up the whole picture in a lightning, flashes twice, and fades", () => {
    const view = createWeatherView();
    view.update(1, [{ type: "lightning" }], 0.016);
    view.update(1, [], 0.02);
    const [shade, flash] = planes(view);
    const first = flash?.opacity ?? 0;
    expect(first).toBeGreaterThan(0.2);
    // The light lifts the shade of the clouds.
    expect(shade?.opacity).toBeLessThan(0.2);
    expect(view.figureLight()).toBeGreaterThan(1);
    view.update(1, [], 0.05);
    const dark = flash?.opacity ?? 0;
    view.update(1, [], 0.04);
    expect(dark).toBeLessThan(first);
    expect(flash?.opacity ?? 0).toBeGreaterThan(dark);
    view.update(1, [], 1);
    expect(flash?.opacity).toBe(0);
    view.reset();
    expect(view.object.children.every((plane) => !plane.visible)).toBe(true);
    view.dispose();
  });
});
