import { CircleGeometry, InstancedMesh, Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BENCH_PLACES, type BenchPlace } from "./bench-places.ts";
import { createWorkbenchView, type Workbench } from "./workbench-view.ts";

const WORKBENCH: Workbench = {
  layout: "shop",
  items: ["strength", "magazine", "split", "silk", "pouch", "spot"],
  taken: null,
  spots: 4,
  hover: null,
  friend: null,
  helper: "antspider",
  companion: null,
  seven: "black-yellow",
  look: "new",
  cap: false,
  talismans: [],
  weapon: { barrel: "single", top: "none", level: 1 },
};

/** The glow under the thing under the pointer: the mesh of a circle in the workbench. */
const glowOf = (object: Object3D) =>
  object.children.find(
    (child): child is Mesh => child instanceof Mesh && child.geometry instanceof CircleGeometry,
  );

/** True if a thing lies at rest at this place of the bench. */
function restsAt(object: Object3D, place: BenchPlace): boolean {
  const { x, y } = BENCH_PLACES[place];
  let found = false;
  object.traverse((child) => {
    if (!(child instanceof Mesh) && child.position.x === x && child.position.y === y) found = true;
  });
  return found;
}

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

  it("shows the bench, the helper, Seven and the things; the thing under the pointer glows", () => {
    const view = createWorkbenchView();
    expect(view.object.visible).toBe(false);
    view.update(WORKBENCH, 0.1);
    expect(view.object.visible).toBe(true);
    expect(glowOf(view.object)?.visible).toBe(false);
    view.update({ ...WORKBENCH, hover: "magazine" }, 0.1);
    expect(glowOf(view.object)?.visible).toBe(true);
    expect(glowOf(view.object)?.position.x).toBe(BENCH_PLACES.m2.x);
    view.update(null, 0.1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("lets a thing that the player got fly to Seven, and back to its place", () => {
    const view = createWorkbenchView();
    view.update(WORKBENCH, 0.1);
    for (const [number, item, place] of [
      [1, "strength", "m1"],
      [2, "pouch", "d1"],
      [3, "spot", "spot"],
    ] as const) {
      expect(restsAt(view.object, place)).toBe(true);
      const bench: Workbench = { ...WORKBENCH, taken: { item, number } };
      view.update(bench, 0.2);
      expect(restsAt(view.object, place)).toBe(false);
      for (let frame = 0; frame < 20; frame++) view.update(bench, 0.05);
      expect(restsAt(view.object, place)).toBe(true);
    }
    // A workshop with fewer offers shows fewer things.
    view.update({ ...WORKBENCH, items: ["spot"] }, 0.1);
    expect(view.object.visible).toBe(true);
    view.dispose();
  });

  it.each(["new", "classic"] as const)(
    "shows the parts of his Kernspucker on Seven in the look %s, and no gas tank",
    (look) => {
      const view = createWorkbenchView();
      const shows = (name: string) => {
        const part = view.object.getObjectByName(name);
        return part !== undefined && part.visible && part.scale.x > 0.01;
      };
      view.update({ ...WORKBENCH, look }, 0.1);
      expect(shows("tank")).toBe(false);
      expect(shows("drum")).toBe(true);
      expect(shows("barrel-2")).toBe(false);
      view.update({ ...WORKBENCH, look, weapon: { barrel: "double", top: "fan", level: 3 } }, 0.1);
      expect(shows("barrel-2")).toBe(true);
      view.dispose();
    },
  );

  it("hangs the talismans on Seven: a new one when it reaches him", () => {
    const view = createWorkbenchView();
    const pendant = (name: string) => view.object.getObjectByName(`pendant-${name}`);
    view.update({ ...WORKBENCH, talismans: ["amber"] }, 0.1);
    expect(pendant("amber")).toBeDefined();
    const bought: Workbench = {
      ...WORKBENCH,
      talismans: ["amber", "pouch"],
      taken: { item: "pouch", number: 1 },
    };
    view.update(bought, 0.1);
    expect(pendant("pouch")).toBeUndefined();
    for (let frame = 0; frame < 10; frame++) view.update(bought, 0.05);
    expect(pendant("pouch")).toBeDefined();
    view.dispose();
  });

  it("paints the bench again when the mats have more rows, and keeps each painted bench", () => {
    const view = createWorkbenchView();
    const painted = vi.spyOn(HTMLCanvasElement.prototype, "getContext");
    const items = ["pierce", "split", "chili", "resin", "silk", "rocket", "spot"] as const;
    const early: Workbench = { ...WORKBENCH, layout: "specials", items };
    // The same zones, but the touch-me-not gives the mat of the special weapons one more row.
    const late: Workbench = { ...early, items: [...items, "berries", "balsam"] };
    view.update(early, 0.1);
    const first = painted.mock.calls.length;
    view.update(late, 0.1);
    const second = painted.mock.calls.length;
    expect(second).toBeGreaterThan(first);
    view.update(early, 0.1);
    expect(painted.mock.calls.length).toBe(second);
    view.dispose();
  });

  it("shows the two ways of a fork alone, and after the choice the way flies from its place in the workshop", () => {
    const view = createWorkbenchView();
    view.update({ ...WORKBENCH, layout: "choice", items: ["pierce", "split"] }, 0.1);
    expect(restsAt(view.object, "left")).toBe(true);
    expect(restsAt(view.object, "right")).toBe(true);
    const shop: Workbench = { ...WORKBENCH, taken: { item: "split", number: 1 } };
    view.update(shop, 0.2);
    expect(restsAt(view.object, "right")).toBe(false);
    expect(restsAt(view.object, "a2")).toBe(false);
    for (let frame = 0; frame < 20; frame++) view.update(shop, 0.05);
    expect(restsAt(view.object, "a2")).toBe(true);
    view.dispose();
  });

  it("shows a gift alone with the old scarab, and after it the mechanic comes and the firefly hovers beside Seven", () => {
    const view = createWorkbenchView();
    const gift: Workbench = { ...WORKBENCH, layout: "gift", items: ["firefly"], helper: "scarab" };
    view.update(gift, 0.1);
    expect(restsAt(view.object, "gift")).toBe(true);
    // The gold crown of the scarab.
    const crowns = () => view.object.getObjectsByProperty("name", "crown").length;
    expect(crowns()).toBe(1);
    const lanterns = () => view.object.getObjectsByProperty("name", "lantern").length;
    expect(lanterns()).toBe(1);
    view.update({ ...WORKBENCH, companion: "firefly", taken: { item: "firefly", number: 1 } }, 0.1);
    expect(crowns()).toBe(0);
    expect(restsAt(view.object, "gift")).toBe(false);
    expect(lanterns()).toBe(1);
    view.update({ ...WORKBENCH, companion: "butterfly" }, 0.1);
    expect(lanterns()).toBe(0);
    expect(view.object.getObjectByName("antenna-roll-right")).toBeDefined();
    view.update(WORKBENCH, 0.1);
    expect(view.object.getObjectByName("antenna-roll-right")).toBeUndefined();
    view.dispose();
  });

  it("lets the two companions hover in their own ways, and the picked one jumps and flies to Seven with hearts", () => {
    const view = createWorkbenchView();
    const { left, right } = BENCH_PLACES;
    const choice: Workbench = {
      ...WORKBENCH,
      layout: "choice",
      items: ["firefly", "butterfly"],
      helper: "scarab",
    };
    const hearts = () =>
      view.object.getObjectByName("hearts")!.children.filter(({ visible }) => visible).length;
    /** The holder of a figure: the parent of the group with the figure. */
    const holderOf = (part: string) => {
      let object = view.object.getObjectByName(part)!;
      while (object.parent!.position.z !== 300) object = object.parent!;
      return object;
    };
    const play = (workbench: Workbench, frames: number) => {
      for (let frame = 0; frame < frames; frame++) view.update(workbench, 0.05);
    };
    let apart = 0;
    for (let frame = 0; frame < 60; frame++) {
      view.update(choice, 0.05);
      const turns = ["lantern", "antenna-roll-right"].map((part) => holderOf(part).rotation.y);
      apart = Math.max(apart, Math.abs(turns[0]! - turns[1]!));
    }
    expect(apart).toBeGreaterThan(0.15);
    expect(hearts()).toBe(0);
    const picked: Workbench = { ...choice, friend: { kind: "butterfly", stage: "picked" } };
    play(picked, 5);
    expect(hearts()).toBeGreaterThan(5);
    expect(holderOf("antenna-roll-right").position.y).toBeGreaterThan(right.y + 5);
    // It jumps again, and the other one stays on its mat.
    play(picked, 40);
    expect(holderOf("lantern").position.y).toBeLessThan(left.y);
    const follows: Workbench = { ...choice, friend: { kind: "butterfly", stage: "follows" } };
    play(follows, 40);
    // It is beside Seven, at the right of the bench.
    expect(holderOf("antenna-roll-right").position.x).toBeGreaterThan(700);
    expect(hearts()).toBeGreaterThan(10);
    view.update({ ...WORKBENCH, companion: "butterfly" }, 0.05);
    play({ ...WORKBENCH, companion: "butterfly" }, 40);
    expect(hearts()).toBe(0);
    view.dispose();
  });

  it("shows only the things of the open page, and the pot of paint on each one", () => {
    const view = createWorkbenchView();
    const items = ["pierce", "chili", "silk", "amber", "spot"] as const;
    const pages: [Workbench["layout"], BenchPlace][] = [
      ["spitter", "p1"],
      ["specials", "k1"],
      ["talismans", "l1"],
    ];
    for (const [layout, place] of pages) {
      view.update({ ...WORKBENCH, layout, items }, 0.1);
      for (const [, other] of pages) {
        expect(restsAt(view.object, other)).toBe(other === place);
      }
      expect(restsAt(view.object, "pot")).toBe(true);
    }
    view.dispose();
  });

  it("puts the pot of paint back when the page changes during its flight", () => {
    const view = createWorkbenchView();
    const items = ["pierce", "chili", "silk", "spot"] as const;
    const page: Workbench = { ...WORKBENCH, layout: "spitter", items };
    view.update(page, 0.1);
    const taken = { item: "spot", number: 1 } as const;
    view.update({ ...page, taken }, 0.2);
    expect(restsAt(view.object, "pot")).toBe(false);
    view.update({ ...page, taken, layout: "specials" }, 0.05);
    expect(restsAt(view.object, "pot")).toBe(true);
    view.dispose();
  });

  it("ends a flight when the bench changes between the gear and the workshop", () => {
    const view = createWorkbenchView();
    const gear: Workbench = { ...WORKBENCH, layout: "gear", items: ["rocket", "silk"] };
    view.update(gear, 0.1);
    const worn: Workbench = { ...gear, taken: { item: "silk", number: 1 } };
    view.update(worn, 0.2);
    expect(restsAt(view.object, "s2")).toBe(false);
    // In the workshop, the things lie at other places: none of them flies.
    view.update({ ...worn, layout: "shop", items: ["rocket", "berries"] }, 0.1);
    expect(restsAt(view.object, "c2")).toBe(true);
    view.dispose();
  });

  it("splashes paint on Seven when the mechanic gives him another color", () => {
    const view = createWorkbenchView();
    view.update(WORKBENCH, 0.1);
    const drawn = () => {
      let count = 0;
      view.object.traverse((child) => {
        if (child instanceof InstancedMesh) count += child.count;
      });
      return count;
    };
    const before = drawn();
    view.update({ ...WORKBENCH, seven: "yellow" }, 0.05);
    expect(drawn()).toBeGreaterThan(before);
    view.dispose();
  });

  it("shows the gear of Seven: no helper, and no flight of a thing that he took before the bench opened", () => {
    const view = createWorkbenchView();
    const gear: Workbench = {
      ...WORKBENCH,
      layout: "gear",
      items: ["pierce", "split", "rocket", "silk", "amber"],
      helper: null,
      taken: { item: "split", number: 4 },
    };
    view.update(gear, 0.2);
    expect(restsAt(view.object, "g2")).toBe(true);
    view.update({ ...gear, taken: { item: "split", number: 5 } }, 0.2);
    expect(restsAt(view.object, "g2")).toBe(false);
    view.dispose();
  });
});
