import { CircleGeometry, Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BARREL_FORK, NO_FORKS, STONE_FORK } from "../content/forks.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";
import { SEVEN_FIGURES } from "../models/seven.ts";
import { createWorkbenchView, placeOnBench, type Workbench } from "./workbench-view.ts";

const WORKBENCH: Workbench = {
  items: ["strength", "magazine", "split", "spot"],
  fork: null,
  forks: { ...NO_FORKS, core: "pierce" },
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
    // At a fork, the two ways lie at the places of the upgrades.
    view.update(
      { ...WORKBENCH, items: ["pierce", "split", "spot"], fork: STONE_FORK, hover: "pierce" },
      0.1,
    );
    expect(glowOf(view.object)?.position.x).toBe(-560);
    view.update(null, 0.1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("puts the ways of a fork at the left, and a swap at the place of its part", () => {
    expect(placeOnBench("long", BARREL_FORK)).toBe("bottom");
    expect(placeOnBench("double", BARREL_FORK)).toBe("top");
    expect(placeOnBench("split", BARREL_FORK)).toBe("swap");
    expect(placeOnBench("pierce", null)).toBe("swap");
    expect(placeOnBench("long", null)).toBe("barrelSwap");
    const view = createWorkbenchView();
    const bench: Workbench = {
      ...WORKBENCH,
      items: ["double", "long", "split"],
      fork: BARREL_FORK,
    };
    view.update(bench, 0.1);
    // A taken barrel flies to the weapon.
    view.update({ ...bench, forks: { ...bench.forks, barrel: "long" } }, 0.1);
    expect(view.object.visible).toBe(true);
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
    // A swap of a way flies to the weapon too.
    view.update({ ...WORKBENCH, forks: { ...NO_FORKS, core: "split" } }, 0.1);
    for (let frame = 0; frame < 20; frame++) {
      view.update({ ...WORKBENCH, forks: { ...NO_FORKS, core: "split" } }, 0.05);
    }
    // A workshop with fewer offers shows fewer things.
    view.update({ ...WORKBENCH, items: ["spot"] }, 0.1);
    expect(view.object.visible).toBe(true);
    view.dispose();
  });
});
