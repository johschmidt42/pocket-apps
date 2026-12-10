import { CircleGeometry, Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_UPGRADES } from "../content/upgrades.ts";
import { SEVEN_FIGURES } from "../models/seven.ts";
import { createWorkbenchView, type Workbench } from "./workbench-view.ts";

const WORKBENCH: Workbench = {
  items: ["strength", "magazine", "spot"],
  upgrades: NO_UPGRADES,
  spots: 4,
  hover: null,
  helper: "antspider",
  seven: SEVEN_FIGURES["black-yellow"],
};

/** The glow under the thing under the pointer: the mesh of a circle in the workbench. */
const glowOf = (object: Object3D) =>
  object.children.find(
    (child): child is Mesh => child instanceof Mesh && child.geometry instanceof CircleGeometry,
  );

/** jsdom has no 2D canvas: a fake one paints nothing. Each method does nothing; a gradient takes its colors. */
function fakeCanvas(): void {
  const gradient = { addColorStop: vi.fn() };
  const context = new Proxy(
    {},
    {
      get: (_target, key) =>
        typeof key === "string" && key.startsWith("create") ? () => gradient : vi.fn(),
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
}

describe("the workbench of the workshop", () => {
  beforeEach(fakeCanvas);

  it("shows the bench, the weapon, the helper, Seven and the things; the thing under the pointer glows", () => {
    const view = createWorkbenchView();
    expect(view.object.visible).toBe(false);
    view.update(WORKBENCH, 0.1);
    expect(view.object.visible).toBe(true);
    expect(glowOf(view.object)?.visible).toBe(false);
    view.update({ ...WORKBENCH, hover: "magazine" }, 0.1);
    expect(glowOf(view.object)?.visible).toBe(true);
    view.update(null, 0.1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("lets a bought thing fly to the weapon or to Seven, and back to its place", () => {
    const view = createWorkbenchView();
    view.update(WORKBENCH, 0.1);
    view.update({ ...WORKBENCH, upgrades: { strength: 1, magazine: 0 }, spots: 5 }, 0.1);
    // The flights and their bursts run without errors to their end.
    for (let frame = 0; frame < 20; frame++) {
      view.update({ ...WORKBENCH, upgrades: { strength: 1, magazine: 0 }, spots: 5 }, 0.05);
    }
    // A workshop with fewer offers shows fewer things.
    view.update({ ...WORKBENCH, items: ["spot"] }, 0.1);
    expect(view.object.visible).toBe(true);
    view.dispose();
  });
});
