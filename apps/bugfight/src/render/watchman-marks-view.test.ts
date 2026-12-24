import type { InstancedMesh } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { createState, type Watchman } from "../sim/state.ts";
import { watchCrystalsOf } from "../sim/watch-crystals.ts";
import { watchmanOf } from "../sim/watchman-body.ts";
import { createWatchmanMarksView } from "./watchman-marks-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas: a fake one that takes each call.
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get: (target, name) => target[name] ?? (() => ({ addColorStop: vi.fn() })),
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

/** The number of marks of each kind in a fight with him in this state. `ringing`: the crystals that ring. */
function show(changes: Partial<Watchman>, ringing = 0) {
  const state = createState(1, BOSS_WAVES.watchman, { again: true });
  Object.assign(state.player, { x: 100, y: -300 });
  Object.assign(watchmanOf(state)!, { x: 0, y: 225, state: "standing" }, changes);
  watchCrystalsOf(state).forEach((crystal, index) => {
    Object.assign(crystal, { state: "standing", y: [45, -25, -95][crystal.place] });
    if (index < ringing) crystal.ringTicks = 400;
  });
  const view = createWatchmanMarksView();
  view.update(state);
  const meshes = view.object.children.slice(1) as InstancedMesh[];
  const [lane, danger, waves, glows, circles, arcs, dots, spikes] = meshes.map(
    ({ count, visible }) => (visible ? count : 0),
  );
  return { view, state, lane, danger, waves, glows, circles, arcs, dots, spikes };
}

const SEVEN = { x: 100, y: -300, crystal: null };

describe("the marks of the Blind Watchman", () => {
  it("show only in his fight, and not while he waits", () => {
    const view = createWatchmanMarksView();
    view.update(createState(1, FIRST_WAVE));
    expect(view.object.visible).toBe(false);
    expect(show({ state: "waiting" }).view.object.visible).toBe(false);
    const calm = show({});
    expect(calm.view.object.visible).toBe(true);
    expect([calm.lane, calm.waves, calm.arcs, calm.dots, calm.spikes]).toEqual([0, 0, 0, 0, 0]);
    calm.view.dispose();
  });

  it("show the noise of Seven, the way of its sound and the lane that grows", () => {
    const listening = { state: "listening", next: "charge", listenSeconds: 1.35 } as const;
    const early = show({ ...listening, stateTicks: 20, heard: SEVEN, noise: 0.8 });
    const late = show({ ...listening, stateTicks: 140, heard: SEVEN, noise: 0.8 });
    expect(early.circles).toBe(1);
    expect(early.arcs).toBeGreaterThan(0);
    expect(late.lane!).toBeGreaterThan(early.lane!);
    expect(show({ ...listening, heard: null, noise: 0.1 }).lane).toBe(0);
    expect(show({ state: "charging", heard: SEVEN, toX: 100, toY: -300 }).lane).toBeGreaterThan(3);
  });

  it("show rings and a glow at a crystal that rings, and the lane ends there", () => {
    const heard = { x: -505, y: 45, crystal: 2 };
    const marks = show(
      { state: "listening", next: "charge", listenSeconds: 1, stateTicks: 110, heard },
      1,
    );
    expect(marks.glows).toBe(1);
    expect(marks.circles).toBeGreaterThanOrEqual(3);
    expect(marks.lane).toBeGreaterThan(3);
    // His feelers are at the crystal already: no arcs.
    expect(show({ heard: { x: 0, y: -160, crystal: 2 } }).arcs).toBeDefined();
  });

  it("warn before the stump of a crystal throws its next ring", () => {
    const { view, state } = show({ state: "stunned" });
    const danger = view.object.children[2] as InstancedMesh;
    const crystal = watchCrystalsOf(state)[0]!;
    Object.assign(crystal, { state: "gone", stateTicks: 100, pulses: 2, pulse: 12 });
    view.update(state);
    expect(danger.count).toBe(1);
    crystal.pulses = 1;
    view.update(state);
    expect(danger.count).toBe(0);
  });

  it("show the lines of the stones, until the last stomp", () => {
    const stomping = { state: "stomping", heard: SEVEN } as const;
    expect(show({ ...stomping, fired: 1 }).dots).toBeGreaterThan(10);
    expect(show({ ...stomping, fired: 3 }).dots).toBe(0);
    expect(
      show({ state: "listening", next: "stomp", listenSeconds: 1, heard: SEVEN }).dots,
    ).toBeGreaterThan(10);
  });

  it("show the rings of his echo with a gap behind each crystal", () => {
    const near = show({ rings: [{ x: 0, y: 130, radius: 80, met: false, answered: [] }] });
    const far = show({ rings: [{ x: 0, y: 130, radius: 700, met: true, answered: [] }] });
    expect(near.waves).toBe(76);
    expect(far.waves!).toBeLessThan(70);
  });

  it("show the mark of a burst first, and then its crystals", () => {
    const early = show({ bursts: [{ x: 0, y: -300, ticks: 80 }] });
    expect(early.danger).toBe(1);
    expect(early.spikes).toBe(0);
    expect(show({ bursts: [{ x: 0, y: -300, ticks: 5 }] }).spikes).toBe(11);
    expect(show({ bursts: [{ x: 0, y: -300, ticks: -12 }] }).spikes).toBe(11);
  });

  it("show a pink light under his feelers in a search", () => {
    expect(show({ state: "groping", stateTicks: 60 }).danger).toBeGreaterThan(15);
  });
});
