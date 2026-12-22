import { Mesh, Vector3 } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MUZZLE_Y } from "../content/tuning.ts";
import { VORTEX_TICKS } from "../sim/air-vortex.ts";
import { FOAM_TICKS } from "../sim/cork-foam.ts";
import { createState } from "../sim/state.ts";
import { createCorkFoamView } from "./cork-foam-view.ts";
import { createEndBlastsView } from "./end-blasts-view.ts";
import { createSilkLinksView, webOf } from "./silk-links-view.ts";
import { createSpecialBurstsView } from "./special-bursts-view.ts";
import { createVortexView } from "./vortex-view.ts";

beforeEach(() => {
  const paint = new Proxy({}, { get: () => () => ({ addColorStop: vi.fn() }), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(paint as never);
});

describe("the threads between the linked cocoons", () => {
  it("make the shortest web: each cocoon hangs on its nearest neighbor", () => {
    const at = (x: number) => ({ x, y: 0 });
    expect(webOf([at(0), at(300), at(100), at(200)])).toEqual([
      [0, 2],
      [2, 3],
      [3, 1],
    ]);
    expect(webOf([at(0)])).toEqual([]);
    expect(webOf([])).toEqual([]);
    // A full swarm: each fly hangs on the web.
    expect(webOf(Array.from({ length: 60 }, (_, index) => at(index * 7)))).toHaveLength(59);
  });

  it("show for a net, get wider with a hit, and go away with the net", () => {
    const view = createSilkLinksView();
    const [mesh] = view.object.children as Mesh[];
    const state = createState();
    const [one, two] = state.enemies;
    Object.assign(one!, { x: 0, y: 0, prevX: 0, prevY: 0 });
    Object.assign(two!, { x: 100, y: 0, prevX: 100, prevY: 0 });
    state.cocoons = [one!, two!].map(({ id }) => ({ id, wrapTicks: 90, settleTicks: 9, net: 4 }));
    const highest = () => {
      const { array } = mesh!.geometry.getAttribute("position");
      return Math.max(...Array.from(array).filter((_, index) => index % 3 === 1));
    };
    view.update(state, [], 1, 0.01);
    expect(mesh!.geometry.drawRange.count).toBeGreaterThan(0);
    const calm = highest();
    view.update(state, [{ type: "silk-shared", net: 4 }], 1, 0.01);
    expect(highest()).toBeGreaterThan(calm);
    view.update(state, [], 1, 0.1);
    view.update(state, [], 1, 1);
    view.reset();
    state.cocoons = [];
    view.update(state, [], 1, 0.01);
    expect(mesh!.geometry.drawRange.count).toBe(0);
    view.dispose();
  });
});

it("the foam of the cork swells, stays, and fades at its end", () => {
  const view = createCorkFoamView();
  const state = createState();
  state.corkFoams = [{ x: 40, y: 50, size: 1, power: 1, age: 0 }];
  view.update(state, 0);
  const [cloud] = view.object.children;
  const small = cloud!.scale.x;
  state.corkFoams[0]!.age = 60;
  view.update(state, 0);
  expect(cloud!.scale.x).toBeGreaterThan(small);
  const large = cloud!.scale.x;
  state.corkFoams[0]!.age = FOAM_TICKS - 1;
  view.update(state, 0);
  expect(cloud!.scale.x).toBeLessThan(large);
  state.corkFoams = [];
  view.update(state, 0);
  expect(cloud!.visible).toBe(false);
  view.dispose();
});

describe("the vortex with its last step", () => {
  it("shrinks into its eye", () => {
    const view = createVortexView();
    const state = createState();
    state.player.powers = { vortex: 3 };
    state.vortices = [{ x: 0, y: 0, age: 120, size: 1, power: 1 }];
    view.update(state, 0);
    const [holder] = view.object.children;
    const full = holder!.scale.x;
    state.vortices[0]!.age = VORTEX_TICKS - 1;
    view.update(state, 0);
    expect(holder!.scale.x).toBeLessThan(full / 2);
    view.dispose();
  });
});

describe("the blasts at the end of the doll and of the vortex", () => {
  it.each(["doll-broken", "vortex-imploded"] as const)("%s: grows, fades and goes away", (type) => {
    const view = createEndBlastsView();
    const burst = { type, x: 40, y: 60, size: 1 };
    view.update([burst], 0.02);
    const [group] = view.object.children;
    expect(group!.position.x).toBe(40);
    const shown = group!.children.filter(({ visible }) => visible) as Mesh[];
    expect(shown.length).toBeGreaterThan(2);
    // A late layer waits.
    expect(shown.length).toBeLessThan(group!.children.length);
    const wave = shown.at(-3)!;
    const small = wave.scale.x;
    view.update([], 0.1);
    expect(wave.scale.x).toBeGreaterThan(small);
    view.update([], 2);
    expect(view.object.children).toHaveLength(0);
    view.update([burst], 0);
    view.reset();
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });
});

describe("the wave of air of the whirl spring", () => {
  it("goes out from the middle of Seven, also when the weapon is larger", () => {
    const view = createSpecialBurstsView();
    view.update([{ type: "spring-burst", x: 100, y: -250 + MUZZLE_Y, size: 1.4 }], 0.1);
    const place = new Vector3();
    view.object.updateMatrixWorld(true);
    let rings = 0;
    view.object.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      part.getWorldPosition(place);
      expect(place.x).toBeCloseTo(100);
      expect(place.y).toBeCloseTo(-250);
      rings += 1;
    });
    expect(rings).toBe(2);
    view.dispose();
  });
});
