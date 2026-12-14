import { beforeEach, describe, expect, it, vi } from "vitest";
import { Matrix4, Vector3, type InstancedMesh, type Mesh, type MeshBasicMaterial } from "three";
import { DIVING_BEETLE, DRIFT_LEAF, WATER_SCORPION } from "../content/ambush.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { createState, type DriftLeaf, type GameState } from "../sim/state.ts";
import { createAmbushView, edgeShape, fanShape, sickleShape } from "./ambush-view.ts";
import { createDriftLeavesView, leafPlace } from "./drift-leaves-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. */
function fakeContext(): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  return context as never;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext());
});

const GROUP = { count: 1, flow: 85, leafEvery: 1 };

/** A game with one enemy of the kind in this state. */
function game(kind: "divingbeetles" | "waterscorpions", changes: object): GameState {
  const wave =
    kind === "divingbeetles" ? { divingbeetles: { count: 1 } } : { waterscorpions: GROUP };
  const state = createState(1, wave);
  Object.assign(state.enemies[0]!, { x: 50, y: 40, prevX: 50, prevY: 40, stateTicks: 0 }, changes);
  return state;
}

/** The marks that show now, without the bubbles and the wakes. */
function marks(state: GameState, seconds = 0.1) {
  const view = createAmbushView();
  // The first picture has one mark of each kind that nobody sees: it makes the shaders.
  view.update(state, 1, 0);
  const first = view.object.children.slice(2).filter(({ visible }) => visible);
  expect(first.filter(({ scale }) => scale.x === 0).length).toBeGreaterThan(5);
  view.update(state, 1, seconds);
  const [bubbles, wakes, ...rest] = view.object.children;
  return {
    view,
    bubbles: bubbles as InstancedMesh,
    wakes: () => wakes!.children.filter(({ visible }) => visible),
    shown: () => rest.concat(view.object.children.slice(2)).filter(({ visible }) => visible),
  };
}

const colorOf = (mesh: unknown) =>
  `#${((mesh as Mesh).material as MeshBasicMaterial).color.getHexString()}`;

describe("the marks of the hunters from under the water", () => {
  it("show nothing while the enemies wait", () => {
    const { shown, bubbles, view } = marks(game("divingbeetles", { state: "waiting" }));
    expect(shown()).toHaveLength(0);
    expect(bubbles.count).toBe(0);
    view.dispose();
  });

  it("show pink rings and bubbles where a beetle comes up, then its shadow, then a light blue ring", () => {
    const state = game("divingbeetles", { state: "bubbling", stateTicks: 60 });
    const { view, shown, bubbles } = marks(state);
    expect(bubbles.count).toBeGreaterThan(5);
    const rings = new Set(shown());
    expect([...rings].map(colorOf)).toEqual(["#ff2e88", "#ff2e88"]);
    Object.assign(state.enemies[0]!, { state: "leaping", stateTicks: 40 });
    view.update(state, 1, 0.1);
    expect([...new Set(shown())].map(colorOf)).toEqual(["#04161a"]);
    Object.assign(state.enemies[0]!, { state: "breathing", stateTicks: 40 });
    view.update(state, 1, 0.1);
    expect([...new Set(shown())].map(colorOf)).toEqual(["#8fe6ff"]);
    view.reset();
    expect(shown()).toHaveLength(0);
    view.dispose();
  });

  it("show a small ring at each stroke of a shade", () => {
    const state = game("divingbeetles", { state: "hunting", depth: 1 });
    const { view, wakes } = marks(state, DIVING_BEETLE.strokeSeconds);
    view.update(state, 1, 0.05);
    expect(wakes()).toHaveLength(1);
    view.dispose();
  });

  it("show the cone of a raised water scorpion in its direction, then two sickles", () => {
    const state = game("waterscorpions", { state: "raising", stateTicks: 30, aimX: 0, aimY: -1 });
    const { view, shown } = marks(state);
    const cone = [...new Set(shown())];
    expect(cone).toHaveLength(2);
    for (const mesh of cone) expect(mesh.rotation.z).toBeCloseTo(-Math.PI / 2);
    Object.assign(state.enemies[0]!, { state: "striking", stateTicks: 3 });
    view.update(state, 1, 0.1);
    expect([...new Set(shown())].map(colorOf)).toEqual(["#fff4e6", "#fff4e6"]);
    Object.assign(state.enemies[0]!, { state: "drifting" });
    view.update(state, 1, 0.1);
    expect(shown()).toHaveLength(0);
    view.dispose();
  });

  it("have soft shapes that stay in the cone", () => {
    const { halfAngle } = WATER_SCORPION;
    for (const shape of [fanShape(halfAngle), edgeShape(halfAngle), sickleShape(halfAngle, -1)]) {
      expect(shape.corners).toHaveLength(shape.clear.length * 3);
      expect(Math.min(...shape.clear)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...shape.clear)).toBeLessThanOrEqual(1);
      expect(Math.max(...shape.corners)).toBeLessThan(1.1);
    }
    expect(
      Math.max(...sickleShape(halfAngle, -1).corners.filter((_, at) => at % 3 === 1)),
    ).toBeCloseTo(0);
  });
});

describe("the dead leaves", () => {
  const LEAF: DriftLeaf = {
    id: 1,
    x: 10,
    y: 20,
    prevX: 10,
    prevY: 20,
    look: 2,
    lane: 10,
    phase: 0.3,
    turn: 1,
    spin: -0.2,
    pace: 1,
    sunkTicks: null,
    loaded: false,
  };

  it("are copies of five pictures", () => {
    const view = createDriftLeavesView();
    const counts = () => view.object.children.map((mesh) => (mesh as InstancedMesh).count);
    view.update([LEAF, { ...LEAF, id: 2 }, { ...LEAF, id: 3, look: 4 }], 1);
    // A picture with no leaf has one copy with no size.
    expect(counts()).toEqual([1, 1, 2, 1, 1]);
    const size = (look: number) => {
      const matrix = new Matrix4();
      (view.object.children[look] as InstancedMesh).getMatrixAt(0, matrix);
      return new Vector3().setFromMatrixScale(matrix).y;
    };
    expect(size(0)).toBeCloseTo(0);
    expect(size(2)).toBeCloseTo(1);
    view.update([], 1);
    expect(counts()).toEqual([1, 1, 1, 1, 1]);
    expect(size(2)).toBeCloseTo(0);
    view.dispose();
  });

  it("turn and get smaller while they go down, each to its own side", () => {
    const on = leafPlace(LEAF, 0);
    expect(on).toMatchObject({ turn: 1, high: 1, deep: 0 });
    const ticks = ticksOf(DRIFT_LEAF.sinkSeconds);
    const left = leafPlace({ ...LEAF, sunkTicks: ticks }, 0);
    const right = leafPlace({ ...LEAF, spin: 0.2, sunkTicks: ticks }, 0);
    expect(left.deep).toBe(1);
    expect(left.high).toBeLessThan(0.4);
    expect(left.turn).toBeLessThan(1);
    expect(right.turn).toBeGreaterThan(1);
  });
});
