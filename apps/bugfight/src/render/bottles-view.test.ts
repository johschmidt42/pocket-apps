import { Color, type InstancedMesh } from "three";
import { describe, expect, it, test, vi } from "vitest";
import { BOTTLES, type BottleThing } from "../content/bottles.ts";
import { createBot } from "../sim/bot.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState, type Bottle, type Chaser } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { streakOf } from "./background.ts";
import { turnedGeometry } from "./bottle-geometry.ts";
import { BOTTLE_SHAPES, FLIGHT, scaleAt, seenAt, TABLE } from "./bottle-shapes.ts";
import { createBottlesView, fallAfter, labelTurn, swingAfter } from "./bottles-view.ts";

/** jsdom has no canvas: a fake one. */
const fakeCanvas = () => {
  const nothing = () => undefined;
  const gradient = () => ({ addColorStop: nothing });
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_, name) => (String(name).endsWith("Gradient") ? gradient : nothing),
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
};

describe("the camera over the table", () => {
  it("sees the things at the height of Seven at their place in the sim, and the table smaller", () => {
    expect(seenAt(400, 200, FLIGHT)).toMatchObject({ x: 400, y: 200, scale: 1 });
    expect(TABLE).toBeCloseTo(0.9);
    expect(scaleAt(375)).toBeGreaterThan(1.15);
  });

  it("puts what is higher than Seven in front of him, and all else behind the figures", () => {
    expect(seenAt(0, 0, 0).z).toBeGreaterThan(-200);
    expect(seenAt(0, 0, FLIGHT).z).toBeLessThan(0);
    expect(seenAt(0, 0, 300).z).toBeGreaterThan(360);
    expect(seenAt(0, 0, 400).z).toBeLessThan(445);
  });

  it.each<BottleThing>(["wine", "jar", "light", "glass", "sparkling"])(
    "shows the solid circle of a thing at the height of Seven (%s)",
    (thing) => {
      const { solid, clear } = BOTTLE_SHAPES[thing];
      const near = [...solid, ...clear]
        .flatMap(({ points }) => points)
        .filter(([, height]) => Math.abs(height - FLIGHT) <= 18)
        .map(([radius]) => radius);
      const widest = Math.max(...near);
      expect(widest / BOTTLES.radius[thing]).toBeGreaterThan(0.95);
      expect(widest / BOTTLES.radius[thing]).toBeLessThan(1.16);
    },
  );
});

describe("the motions of a thing", () => {
  it("swings after a stone and stops", () => {
    expect(swingAfter(0)).toBe(0);
    expect(Math.abs(swingAfter(0.09))).toBeGreaterThan(0.06);
    expect(Math.abs(swingAfter(1.2))).toBeLessThan(0.002);
  });

  it("falls to its side and lies", () => {
    expect(fallAfter(0)).toBe(0);
    expect(fallAfter(0.2)).toBeLessThan(0.8);
    expect(fallAfter(2)).toBeCloseTo(Math.PI / 2, 3);
  });

  it("turns its label to the middle of the picture", () => {
    expect(Math.cos(labelTurn(700, 0))).toBeLessThan(0);
    expect(Math.cos(labelTurn(-700, 0))).toBeGreaterThan(0);
  });
});

test("a turned shape has the colors and the stuff of its parts", () => {
  const points: [number, number][] = [
    [10, 0],
    [10, 5],
    [4, 9],
  ];
  const soft = turnedGeometry([{ points, color: "#ff0000", stuff: "glass" }]);
  const hard = turnedGeometry([{ points, color: "#ff0000", stuff: "cloth", flat: true }]);
  expect(hard.getAttribute("position").count).toBeGreaterThan(soft.getAttribute("position").count);
  expect(soft.getAttribute("stuff").getX(0)).toBe(1);
  expect(hard.getAttribute("stuff").getX(0)).toBe(3);
  const wide = (frill: boolean) => {
    const at = turnedGeometry([{ points, color: "#ffffff", stuff: "cloth", frill }]).getAttribute(
      "position",
    );
    return Math.max(...Array.from({ length: 37 }, (_, index) => at.getX(index)));
  };
  expect(wide(true)).toBeGreaterThan(wide(false));
});

test("in a rush, the dust is a streak at the sides, and nothing in the middle", () => {
  expect(streakOf(0, 10, 0)).toEqual({ wide: 10, high: 10 });
  expect(streakOf(0, 10, 1).high).toBe(0);
  expect(streakOf(760, 10, 1).high).toBeGreaterThan(50);
});

test("the view shows the things of a run, their light, their falls and the marks of the wasps", () => {
  fakeCanvas();
  const view = createBottlesView();
  const haze = new Color();
  const frame = { alpha: 0.5, seconds: 1 / 30, events: [] };
  view.update(createState(1), frame, haze);
  expect(view.object.visible).toBe(false);

  const state = createState(3, { bottles: { sections: BOTTLES.sections } });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 3, immortal: true });
  const bot = createBot();
  const shown = () =>
    view.object.children.reduce(
      (sum, child) => sum + ("count" in child ? (child as InstancedMesh).count : 0),
      0,
    );
  for (let picture = 0; picture < 60; picture++) {
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 8; tick++) events.push(...step(state, bot(state)));
    view.update(state, { ...frame, events }, haze);
  }
  expect(view.object.visible).toBe(true);
  const before = shown();
  expect(before).toBeGreaterThan(20);

  // One thing in each state, and a wasp in each state that has a mark.
  const thing = state.enemies.find((enemy): enemy is Bottle => enemy.kind === "bottle");
  if (thing === undefined) throw new Error("No bottle.");
  const sparkling: Bottle = { ...thing, thing: "sparkling", party: false, stateTicks: 20 };
  const wasp = { ...thing, kind: "chaser", aimX: 0, aimY: 1, seat: 0 } as unknown as Chaser;
  state.enemies.push(
    { ...sparkling, id: 801, state: "flying", popped: true, aimX: 0, aimY: -1 },
    { ...sparkling, id: 802, state: "standing", popped: true },
    { ...sparkling, id: 803, state: "standing", fizz: BOTTLES.fizz * 0.7 },
    { ...thing, id: 804, state: "knocked", aimX: 1, aimY: 0, stateTicks: 20 },
    { ...thing, id: 805, thing: "rolling", state: "rolling", aimX: 0, aimY: 1 },
    { ...wasp, id: 806, state: "coming" },
    { ...wasp, id: 807, state: "buzzing", stateTicks: 20 },
  );
  const clink: SimEvent = { type: "bottle-clink", id: 803, x: thing.x, y: 0, foam: true };
  const gone: SimEvent = { type: "bottle-clink", id: 999, x: 0, y: 0, foam: false };
  view.update(state, { ...frame, events: [clink, gone] }, haze);
  view.update(state, { ...frame, events: [clink] }, haze);
  expect(shown()).toBeGreaterThan(before + 8);

  state.over = "lost";
  view.update(state, { ...frame, seconds: 1.5 }, haze);
  view.reset();
  view.update(createState(1), frame, haze);
  expect(view.object.visible).toBe(false);
  view.dispose();
});
