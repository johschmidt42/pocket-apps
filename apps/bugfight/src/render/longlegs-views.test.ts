import type { Group, InstancedMesh, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { MILLIPEDE } from "../content/longlegs.ts";
import { WAVES } from "../content/waves.ts";
import { SEGMENT_BEAD } from "../models/millipede.ts";
import type { SimEvent } from "../sim/events.ts";
import { hurt } from "../sim/hits.ts";
import { segmentsOf } from "../sim/millipedes.ts";
import { createState, type CellarSpider, type GameState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createCellarSpidersView } from "./cellarspiders-view.ts";
import { createMillipedesView } from "./millipedes-view.ts";
import { createPartBatch } from "./part-batch.ts";

const FRAME = 1 / 60;

function game(choice: "cellarspiders" | "millipedes"): GameState {
  const state = createState(1, WAVES[choice]);
  state.player.immortal = true;
  return state;
}

/** The number of the copies in a batch. */
function copies(group: Group, name: string): number {
  const batch = group.getObjectByName(name);
  return (batch?.children[0] as InstancedMesh).count;
}
/** The number of the points that the lines draw. */
const pointsOf = (group: Group, name: string) =>
  (group.getObjectByName(name) as Mesh).geometry.drawRange.count;

describe("a batch of copies of one part", () => {
  test("draws one copy of size 0 when it is empty, and never more than it has room for", () => {
    const batch = createPartBatch({ name: "test", part: SEGMENT_BEAD, most: 2 });
    const [body, outline] = batch.object.children as InstancedMesh[];
    expect(body?.count).toBe(1);
    batch.begin();
    for (let x = 0; x < 4; x++) batch.add({ x, y: 0, z: 0, turn: 0, over: x === 1 });
    batch.end();
    expect(body?.count).toBe(2);
    expect(outline?.count).toBe(2);
    batch.dispose();
  });

  test("a copy in the dark is darker, and a flash makes it brighter", () => {
    const batch = createPartBatch({ name: "test", part: SEGMENT_BEAD, most: 3, flat: true });
    batch.begin();
    const at = { x: 0, y: 0, z: 0, turn: 0 };
    batch.add(at);
    batch.add({ ...at, dark: 1 });
    batch.add({ ...at, flash: 1 });
    batch.end();
    // Without an outline.
    expect(batch.object.children).toHaveLength(1);
    const colors = (batch.object.children[0] as InstancedMesh).instanceColor!;
    expect(colors.getX(0)).toBe(1);
    expect(colors.getX(1)).toBeLessThan(0.5);
    expect(colors.getX(2)).toBeGreaterThan(1);
    batch.dispose();
  });
});

describe("the picture of the millipedes", () => {
  const spraying = () => {
    const state = game("millipedes");
    state.enemies = segmentsOf(state, 0);
    runUntil(state, () => (state.attacks.millipede.bodies[0]?.modeTicks ?? 0) > 200, 20);
    expect(state.attacks.millipede.bodies[0]?.mode).toBe("spraying");
    return state;
  };

  test("shows the beads that are in the field, with four legs each", () => {
    const view = createMillipedesView();
    const state = game("millipedes");
    view.update(state, 0, FRAME, []);
    expect(copies(view.object, "millipede-legs")).toBe(1);
    runUntil(state, () => state.enemies.every(({ state: now }) => now === "crawling"), 12);
    view.update(state, 0.5, FRAME, []);
    const beads = copies(view.object, "millipede-beads");
    expect(beads).toBe(state.enemies.length - state.attacks.millipede.bodies.length);
    expect(copies(view.object, "millipede-legs")).toBe(beads * 4);
    expect(pointsOf(view.object, "millipede-marks")).toBe(0);
    view.dispose();
  });

  test("in the spiral, only the legs at the outer side show, the pores glow, and a ring marks the middle", () => {
    const view = createMillipedesView();
    const state = spraying();
    view.update(state, 0.5, FRAME, []);
    expect(copies(view.object, "millipede-legs")).toBeLessThanOrEqual(
      copies(view.object, "millipede-beads") * 2,
    );
    expect(copies(view.object, "millipede-pores")).toBeGreaterThan(5);
    expect(pointsOf(view.object, "millipede-marks")).toBeGreaterThan(0);
    view.reset();
    view.dispose();
  });

  test("in the dark cellar, it draws the beads and the heads in the shade", () => {
    const view = createMillipedesView();
    const state = spraying();
    state.wave = { ...state.wave, lamps: { dark: 0.8 } as never };
    expect(() => {
      view.update(state, 0.5, FRAME, []);
    }).not.toThrow();
    view.dispose();
  });

  test("a hit flashes, a broken bead rolls away, and a dead head falls and goes", () => {
    const view = createMillipedesView();
    const state = game("millipedes");
    runUntil(state, () => state.enemies.every(({ state: now }) => now === "crawling"), 12);
    const groups = () => view.object.children.length;
    view.update(state, 0.5, FRAME, []);
    const before = groups();
    const beads = copies(view.object, "millipede-beads");
    const [head, second, third] = segmentsOf(state, 0);
    const events: SimEvent[] = [];
    for (const segment of [head!, third!]) hurt(state, segment, 5, events);
    view.update(state, 0.5, FRAME, events);
    view.update(state, 0.5, 0.2, []);
    view.update(state, 0.5, FRAME, []);
    const deaths: SimEvent[] = [];
    for (const segment of [head!, second!])
      hurt(state, segment, MILLIPEDE.headHitPoints * 2, deaths);
    state.enemies = state.enemies.filter((enemy) => enemy !== head && enemy !== second);
    view.update(state, 0.5, FRAME, deaths);
    // One bead less in the string, and one that rolls.
    expect(copies(view.object, "millipede-beads")).toBe(beads);
    expect(groups()).toBe(before);
    for (let picture = 0; picture < 3; picture++) view.update(state, 0.5, 0.4, []);
    expect(copies(view.object, "millipede-beads")).toBe(beads - 1);
    expect(groups()).toBe(before - 1);
    view.reset();
    view.dispose();
  });
});

describe("the picture of the silk", () => {
  const points = (view: ReturnType<typeof createCellarSpidersView>) => ({
    webs: pointsOf(view.floor, "cellarspider-webs"),
    threads: pointsOf(view.object, "cellarspider-threads"),
  });
  const hung = () => {
    const state = game("cellarspiders");
    runUntil(
      state,
      () =>
        (state.enemies as CellarSpider[]).every(
          ({ state: now }) => now !== "waiting" && now !== "lowering",
        ),
      6,
    );
    const { cellarspider } = state.attacks;
    Object.assign(cellarspider, { ticks: Infinity, ropeTicks: Infinity, loops: [], rope: null });
    return state;
  };

  test("a thread holds the spider that comes down, and each one spins a web that fades later", () => {
    const view = createCellarSpidersView();
    const state = game("cellarspiders");
    view.update(state, 0, FRAME);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "lowering"), 3);
    runUntil(state, () => state.enemies.some((enemy) => enemy.stateTicks === 40), 3);
    view.update(state, 0.5, FRAME);
    expect(points(view).threads).toBeGreaterThan(0);
    const later = hung();
    for (let picture = 0; picture < 60; picture++) view.update(later, 0.5, FRAME);
    const full = points(view).webs;
    expect(full).toBeGreaterThan(500);
    later.enemies = [];
    for (let picture = 0; picture < 120; picture++) view.update(later, 0.5, FRAME);
    expect(points(view).webs).toBeLessThan(full / 4);
    view.reset();
    view.dispose();
  });

  test("shows the loop over the head, on its way, open, closing, slack, and on its way back", () => {
    const view = createCellarSpidersView();
    const state = hung();
    const silk = state.attacks.cellarspider;
    const [spider] = state.enemies as CellarSpider[];
    const draw = () => {
      view.update(state, 0.5, FRAME);
      return points(view).threads;
    };
    const none = draw();
    Object.assign(spider!, { state: "winding", stateTicks: 50 });
    expect(draw()).toBeGreaterThan(none);
    const loop = { owner: spider!.id, fromX: 0, fromY: 300, x: 50, y: -200, bend: 100 };
    const seen = [20, 100, 140, 180].map((ticks) => {
      silk.loops = [{ ...loop, ticks, slackTicks: null }];
      return draw();
    });
    for (const count of seen) expect(count).toBeGreaterThan(none);
    silk.loops = [{ ...loop, ticks: 100, slackTicks: 10 }];
    expect(draw()).toBeGreaterThan(none);
    view.dispose();
  });

  test("shows the rope while it hangs between the two, while it swings, and while it falls", () => {
    const view = createCellarSpidersView();
    const state = hung();
    const silk = state.attacks.cellarspider;
    view.update(state, 0.5, FRAME);
    const none = points(view).threads;
    silk.ropeTicks = 1;
    for (const phase of ["swinging", "falling"] as const) {
      runUntil(state, () => silk.rope?.phase === phase, 15);
      view.update(state, 0.5, FRAME);
      expect(points(view).threads).toBeGreaterThan(none);
    }
    view.dispose();
  });

  test("the threads still shimmer in the dark", () => {
    const view = createCellarSpidersView();
    const state = hung();
    state.wave = { ...state.wave, lamps: { dark: 0.8 } as never };
    for (let picture = 0; picture < 30; picture++) view.update(state, 0.5, FRAME);
    expect(points(view).webs).toBeGreaterThan(0);
    view.dispose();
  });
});
