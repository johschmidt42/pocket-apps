import { Matrix4, type Mesh, type MeshBasicMaterial, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TALISMANS, type Talisman } from "../content/talismans.ts";
import { createState } from "../sim/state.ts";
import { isPendant } from "./pendant-painter.ts";
import { createPendantsView, type PendantsInput } from "./pendants-view.ts";
import { createPlayerView } from "./player-view.ts";

/** A fake 2D canvas: jsdom has none. A gradient takes its stops. */
function fakeContext(): CanvasRenderingContext2D {
  return new Proxy<Record<string | symbol, unknown>>(
    {},
    { get: (target, name) => target[name] ?? (() => ({ addColorStop: vi.fn() })) },
  ) as never;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext());
});

const STILL: PendantsInput = {
  talismans: ["cherries", "clover", "amber"],
  belly: new Matrix4().makeTranslation(10, 20, 300),
  side: 0,
  forward: 0,
  visible: true,
  worked: [],
};

describe("the pendants on Seven", () => {
  it("shows each worn talisman, but not the acorn cap and the maple seed", () => {
    const view = createPendantsView();
    for (const talisman of TALISMANS) {
      view.update({ ...STILL, talismans: [talisman] }, 0.1);
      const shows = talisman !== "acorn" && talisman !== "maple";
      expect(isPendant(talisman)).toBe(shows);
      expect(view.object.children).toHaveLength(shows ? 1 : 0);
    }
    view.dispose();
  });

  it("hangs at the belly, swings against the flight and settles", () => {
    const view = createPendantsView();
    const [threads, charms] = [0, 1].map(
      (part) => () => view.object.children.map(({ children }) => children[part]!),
    ) as [() => Object3D[], () => Object3D[]];
    const places = () => charms().map(({ position }) => position.x);
    view.update(STILL, 0.1);
    const rest = places();
    expect(rest[1]).toBeCloseTo(10);
    for (const { position } of charms()) expect(position.y).toBeLessThan(0);
    const length = threads()[1]!.scale.y;
    // He flies to the right: the pendants stay behind at the left, and the curled threads get longer.
    for (let picture = 0; picture < 10; picture++) view.update({ ...STILL, side: 1 }, 0.05);
    places().forEach((x, index) => {
      expect(x).toBeLessThan(rest[index]!);
    });
    expect(threads()[1]!.scale.y).toBeGreaterThan(length);
    // A very long picture does not throw them away.
    for (let picture = 0; picture < 40; picture++) view.update(STILL, 1);
    places().forEach((x, index) => {
      expect(x).toBeCloseTo(rest[index]!, 1);
    });
    view.dispose();
  });

  it("stays behind a turn, then hangs at the new end of the belly", () => {
    const view = createPendantsView();
    const charm = () => view.object.getObjectByName("pendant-clover")!.children[1]!;
    const turned = (turn: Matrix4) => ({ ...STILL, belly: turn.setPosition(0, 0, 300) });
    view.update(turned(new Matrix4()), 0.1);
    // A quarter turn against the clock: the end of his belly points to the right.
    view.update(turned(new Matrix4().makeRotationZ(Math.PI / 2)), 0.01);
    expect(charm().position.x).toBeGreaterThan(0);
    expect(charm().position.y).toBeLessThan(-1);
    for (let picture = 0; picture < 60; picture++)
      view.update(turned(new Matrix4().makeRotationZ(Math.PI / 2)), 0.1);
    expect(charm().position.x).toBeGreaterThan(20);
    expect(charm().position.y).toBeCloseTo(0, 0);
    view.dispose();
  });

  it("flies over Seven in a somersault", () => {
    const view = createPendantsView();
    const charm = () => view.object.getObjectByName("pendant-clover")!.children[1]!;
    const somersault = (turn: number) => {
      const belly = new Matrix4().makeRotationX(-turn).setPosition(0, 0, 300);
      view.update({ ...STILL, belly }, 0.1);
    };
    somersault(0);
    expect(charm().position.y).toBeLessThan(-20);
    // The end of his belly points to the camera: the pendants are in front of him.
    for (let picture = 0; picture < 60; picture++) somersault(Math.PI / 2);
    expect(charm().position.z).toBeGreaterThan(310);
    // He is upside down: they hang at the other side.
    for (let picture = 0; picture < 60; picture++) somersault(Math.PI);
    expect(charm().position.y).toBeGreaterThan(20);
    view.dispose();
  });

  it("hops and shines when its talisman works, and hangs still in a new game", () => {
    const view = createPendantsView();
    const charm = () => view.object.getObjectByName("pendant-clover")!.children[1] as Mesh;
    const light = () => (charm().material as MeshBasicMaterial).color.r;
    view.update(STILL, 0.1);
    const size = charm().scale.x;
    expect(light()).toBeCloseTo(1);
    view.update({ ...STILL, worked: ["clover"] }, 0.2);
    expect(charm().scale.x).toBeGreaterThan(size);
    expect(light()).toBeGreaterThan(1);
    view.reset();
    view.update(STILL, 0);
    expect(charm().scale.x).toBeCloseTo(size);
    expect(charm().rotation.z).toBeCloseTo(0);
    view.dispose();
  });

  it("ends a hop before the next one when its talisman works all the time", () => {
    const view = createPendantsView();
    const size = () => view.object.getObjectByName("pendant-clover")!.children[1]!.scale.x;
    const sizes = Array.from({ length: 12 }, () => {
      view.update({ ...STILL, worked: ["clover"] }, 0.05);
      return size();
    });
    // The first hop goes up and comes down again.
    const top = sizes.indexOf(Math.max(...sizes));
    expect(top).toBeGreaterThan(3);
    expect(sizes[10]!).toBeLessThan(sizes[top]! * 0.8);
    view.dispose();
  });

  it("swings on when another pendant comes or goes", () => {
    const view = createPendantsView();
    const amber = () => view.object.getObjectByName("pendant-amber")!;
    view.update({ ...STILL, talismans: ["amber"], worked: ["amber"] }, 0.2);
    const [before, size] = [amber(), amber().children[1]!.scale.x];
    view.update({ ...STILL, talismans: ["clover", "amber"] }, 0.01);
    expect(amber()).toBe(before);
    expect(amber().children[1]!.scale.x).toBeCloseTo(size, 0);
    view.update({ ...STILL, talismans: ["amber"] }, 0.01);
    expect(view.object.children).toEqual([before]);
    view.dispose();
  });

  it("hides with Seven, and without a belly", () => {
    const view = createPendantsView();
    view.update({ ...STILL, visible: false }, 0.1);
    expect(view.object.visible).toBe(false);
    view.update(STILL, 0.1);
    expect(view.object.visible).toBe(true);
    view.update({ ...STILL, belly: null }, 0.1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("follows Seven in both looks, and hops when a talisman starts to work", () => {
    const view = createPlayerView();
    const { player } = createState();
    player.talismans = ["horn"];
    const pendants = view.object.getObjectByName("pendants")!;
    const charm = () => pendants.getObjectByName("pendant-horn")!.children[1]!;
    for (const look of ["new", "classic"] as const) {
      view.setLook(look);
      player.x += 200;
      view.update(player, 0.05, []);
      // At once, not one picture late.
      expect(Math.abs(charm().position.x - player.x)).toBeLessThan(25);
      expect(charm().position.y).toBeLessThan(player.y);
    }
    const size = charm().scale.x;
    const isOn = (talisman: Talisman) => talisman === "horn";
    view.update(player, 0.2, [], 0, isOn);
    expect(charm().scale.x).toBeGreaterThan(size);
    // It works on: no second hop.
    view.update(player, 1, [], 0, isOn);
    view.update(player, 0.2, [], 0, isOn);
    expect(charm().scale.x).toBeCloseTo(size);
    view.dispose();
  });
});
