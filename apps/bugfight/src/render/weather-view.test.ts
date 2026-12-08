import type { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { describe, expect, it } from "vitest";
import { createWeatherView } from "./weather-view.ts";

/** The shade and the flash of the view, as their materials. */
function planes(view: ReturnType<typeof createWeatherView>): MeshBasicMaterial[] {
  return ["shade", "flash"].map(
    (name) => (view.object.getObjectByName(name) as Mesh).material as MeshBasicMaterial,
  );
}

/** The group of the streaks of the drizzle. */
function drizzleOf(view: ReturnType<typeof createWeatherView>): Group {
  return view.object.getObjectByName("drizzle") as Group;
}

/** A weather with these clouds and this drizzle. */
const sky = (clouds: number, drizzle = 0, alarm = 0) => ({
  clouds,
  rain: drizzle,
  patter: 0,
  drizzle,
  alarm,
});

/** Gives the view this weather for a long time: the clouds are there. */
function settle(view: ReturnType<typeof createWeatherView>, clouds: number, drizzle = 0): void {
  view.update(sky(clouds, drizzle), [], 5, 1);
}

describe("the weather of a shower of rain", () => {
  it("shows nothing in the sun", () => {
    const view = createWeatherView();
    view.update(sky(0), [], 0.016, 1);
    expect(view.object.children.every((child) => !child.visible)).toBe(true);
    expect(view.figureLight()).toBe(1);
  });

  it("darkens the garden under the clouds, and the figures a little", () => {
    const view = createWeatherView();
    settle(view, 1);
    const [shade, flash] = planes(view);
    expect(shade?.opacity).toBeGreaterThan(0.4);
    expect(flash?.opacity).toBe(0);
    expect(view.figureLight()).toBeLessThan(1);
    expect(view.figureLight()).toBeGreaterThan(0.5);
    expect(drizzleOf(view).visible).toBe(false);
  });

  it("lets the sun come out softly, not in one moment", () => {
    const view = createWeatherView();
    settle(view, 1);
    view.update(sky(0), [], 0.5, 1);
    const [shade] = planes(view);
    expect(shade?.opacity).toBeGreaterThan(0.2);
    settle(view, 0);
    expect(shade?.opacity).toBe(0);
  });

  it("lights up the whole picture in a lightning, flashes twice, and fades", () => {
    const view = createWeatherView();
    settle(view, 1);
    view.update(sky(1), [{ type: "lightning" }], 0.016, 1);
    view.update(sky(1), [], 0.02, 1);
    const [shade, flash] = planes(view);
    const first = flash?.opacity ?? 0;
    expect(first).toBeGreaterThan(0.2);
    // The light lifts the shade of the clouds.
    expect(shade?.opacity).toBeLessThan(0.2);
    expect(view.figureLight()).toBeGreaterThan(1);
    view.update(sky(1), [], 0.05, 1);
    const dark = flash?.opacity ?? 0;
    view.update(sky(1), [], 0.04, 1);
    expect(dark).toBeLessThan(first);
    expect(flash?.opacity ?? 0).toBeGreaterThan(dark);
    view.update(sky(1), [], 1, 1);
    expect(flash?.opacity).toBe(0);
    view.reset();
    expect(view.object.children.every((child) => !child.visible)).toBe(true);
    view.dispose();
  });
});

describe("the storm of a boss", () => {
  it("is darker than the shower of rain, but the figures keep their light", () => {
    const rain = createWeatherView();
    settle(rain, 1);
    const storm = createWeatherView();
    settle(storm, 1.4, 1);
    expect(planes(storm)[0]?.opacity).toBeGreaterThan(planes(rain)[0]?.opacity ?? 1);
    expect(planes(storm)[0]?.opacity).toBeLessThan(1);
    expect(storm.figureLight()).toBe(rain.figureLight());
  });

  it("lets a fine drizzle fall in the background, and hides it again", () => {
    const view = createWeatherView();
    settle(view, 1.2, 1);
    const drizzle = drizzleOf(view);
    expect(drizzle.visible).toBe(true);
    // The highest streak: it does not reach the bottom edge in the next moment.
    const streak = drizzle.children.reduce((high, child) =>
      child.position.y > high.position.y ? child : high,
    ) as Mesh;
    expect((streak.material as MeshBasicMaterial).opacity).toBeGreaterThan(0);
    const before = streak.position.y;
    view.update(sky(1.2, 1), [], 0.01, 1);
    expect(streak.position.y).toBeLessThan(before);
    // A streak under the field comes back at the top.
    for (let frame = 0; frame < 200; frame++) view.update(sky(1.2, 1), [], 0.02, 1);
    expect(drizzle.children.every((child) => Math.abs(child.position.y) < 700)).toBe(true);
    settle(view, 0, 0);
    expect(drizzle.visible).toBe(false);
    settle(view, 1, 1);
    view.reset();
    expect(drizzle.visible).toBe(false);
    view.dispose();
  });

  it("lets less light of a lightning reach the whole picture under a tree", () => {
    const open = createWeatherView();
    const tree = createWeatherView();
    for (const [view, sky] of [
      [open, 1],
      [tree, 0.3],
    ] as const) {
      view.update({ clouds: 1.3, rain: 1, patter: 0, drizzle: 1, alarm: 0 }, [], 5, sky);
      view.update(
        { clouds: 1.3, rain: 1, patter: 0, drizzle: 1, alarm: 0 },
        [{ type: "lightning" }],
        0.016,
        sky,
      );
      view.update({ clouds: 1.3, rain: 1, patter: 0, drizzle: 1, alarm: 0 }, [], 0.01, sky);
    }
    expect(planes(tree)[1]?.opacity).toBeLessThan(planes(open)[1]?.opacity ?? 0);
    expect(planes(tree)[0]?.opacity).toBeGreaterThan(planes(open)[0]?.opacity ?? 1);
    expect(tree.flash()).toBe(open.flash());
  });
});

describe("the alarm of the nest of the queen", () => {
  it("lights up the edges in red as strong as the alarm, at once, and goes out", () => {
    const view = createWeatherView();
    const alarm = view.object.getObjectByName("alarm") as Mesh<PlaneGeometry, MeshBasicMaterial>;
    view.update(sky(0.5, 0, 0), [], 0.016, 1);
    expect(alarm.visible).toBe(false);
    view.update(sky(0.5, 0, 1), [], 0.016, 1);
    expect(alarm.visible).toBe(true);
    const strong = alarm.material.opacity;
    view.update(sky(0.5, 0, 0.5), [], 0.016, 1);
    expect(alarm.material.opacity).toBeCloseTo(strong / 2, 5);
    view.reset();
    expect(alarm.visible).toBe(false);
    view.dispose();
  });
});
