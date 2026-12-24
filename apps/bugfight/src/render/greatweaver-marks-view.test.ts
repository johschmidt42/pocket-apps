import { describe, expect, it } from "vitest";
import type { InstancedBufferGeometry, Mesh } from "three";
import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import { answerLanding, pluckRing } from "../sim/greatweaver-strings.ts";
import { greatWeaverPhase } from "../sim/greatweaver-testing.ts";
import { tearPanel } from "../sim/greatweaver-web.ts";
import { createState, type GreatWeaver } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createGreatWeaverMarksView } from "./greatweaver-marks-view.ts";

/** The view of a fight with her in this state. */
function show(changes: Partial<GreatWeaver> = {}) {
  const { state, boss } = greatWeaverPhase(1);
  const view = createGreatWeaverMarksView();
  const set = (more: Partial<GreatWeaver>) => {
    Object.assign(boss, more);
    boss.prevX = boss.x;
    boss.prevY = boss.y;
    view.update(state, 0.1, 1);
  };
  set(changes);
  const [under, floor, pearls] = view.object.children as Mesh<InstancedBufferGeometry>[];
  const count = (mesh: Mesh<InstancedBufferGeometry> | undefined) => mesh!.geometry.instanceCount;
  return {
    ...{ state, boss, view, set },
    under: () => count(under),
    floor: () => count(floor),
    pearls: () => count(pearls),
  };
}

const PANELS = BOSS.panels.sectors * 2;
/** Her shadow in the depth: her body and her head. */
const SHADOW = 2;

describe("the marks of the Great Weaver", () => {
  it("show only in her fight, and make nothing in other games", () => {
    const view = createGreatWeaverMarksView();
    view.update(createState(1, FIRST_WAVE), 0.1, 1);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("each whole panel has its knot, and each cut one a hole", () => {
    const { boss, set, under, floor } = show();
    expect(floor()).toBe(PANELS);
    expect(under()).toBe(SHADOW);
    tearPanel(boss, 3, []);
    tearPanel(boss, 12, []);
    boss.panels[1]!.shakeTicks = 20;
    set({});
    expect(floor()).toBe(PANELS - 2);
    expect(under()).toBe(SHADOW + 2);
  });

  it("in her entrance her eyes shine in the shaft, and she has no shadow yet", () => {
    const { state, set, under } = show({ up: 0 });
    // The first time, not a new try after a death.
    state.round.again = false;
    set({ state: "entering", stateTicks: 100 });
    expect(under()).toBe(0);
    set({ stateTicks: 2 * 120 });
    expect(under()).toBe(0);
    set({ stateTicks: Math.round(6.4 * 120) });
    // The dark and her six eyes.
    expect(under()).toBe(7);
  });

  it("shows the lane of a rush, in its warning and while she runs", () => {
    const lane = { x: 0, y: 90, aimX: 0, aimY: -1, long: 400 };
    const { set, floor } = show({ state: "bracing", stateTicks: 20, lane });
    expect(floor()).toBe(PANELS + 1);
    set({ stateTicks: 95 });
    expect(floor()).toBe(PANELS + 1);
    set({ state: "rushing", stateTicks: 5 });
    expect(floor()).toBe(PANELS + 1);
    set({ state: "standing", lane: null });
    expect(floor()).toBe(PANELS);
  });

  it("near the camera her shadow lies on the web, with the place of her landing", () => {
    const { set, floor, under } = show({ state: "soaring", air: 1, stateTicks: 120 });
    // Her body, her head and her eight legs, and the place of the landing.
    expect(floor()).toBe(PANELS + SHADOW + 8 + 1);
    expect(under()).toBe(0);
    set({ stateTicks: 260 });
    expect(floor()).toBe(PANELS + SHADOW + 8 + 1);
  });

  it("the knots that answer a landing stay in their places", () => {
    const { boss, set, floor } = show();
    answerLanding(boss);
    for (const answer of boss.answers) answer.ticks = 30;
    set({});
    expect(floor()).toBe(PANELS);
  });

  it("shows the two pulses of a ring and the place where they meet", () => {
    const { state, boss, set, floor } = show();
    pluckRing(state, boss, []);
    set({});
    expect(floor()).toBe(PANELS + 3);
    boss.panels.forEach((_, panel) => {
      tearPanel(boss, panel, []);
    });
    boss.rings[0]!.ticks = 90;
    set({});
    expect(floor()).toBe(0);
  });

  it("draws her pearls, and they stay for their way after her death", () => {
    const { state, boss, view, pearls } = show();
    pluckRing(state, boss, []);
    runUntil(state, () => state.drops.length > 0);
    state.drops.push({ ...state.drops[0]!, look: "sap" });
    view.update(state, 0.1, 1);
    expect(pearls()).toBe(state.drops.length - 1);
    state.enemies = [];
    view.update(state, 0.1, 1);
    expect(view.object.visible).toBe(true);
    state.drops = [];
    view.update(state, 0.1, 1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});
