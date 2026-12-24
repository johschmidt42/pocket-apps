import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { THE_COUNT } from "../content/count.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { countOf } from "../sim/count-body.ts";
import { createState, type Count } from "../sim/state.ts";
import { createCountMarksView } from "./count-marks-view.ts";

/** A fake 2D canvas that counts the painted shapes: jsdom has none. A gradient takes its stops. */
function fakeContext(painted: () => void): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {
    ...{ fill: painted, fillRect: painted, stroke: painted, drawImage: painted },
  };
  return new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  }) as never;
}

const painted = vi.fn();

beforeEach(() => {
  painted.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext(painted));
});

/** The view of a fight with the Count in this state. */
function show(changes: Partial<Count> = {}) {
  const state = createState(1, BOSS_WAVES.count);
  const boss = countOf(state)!;
  Object.assign(boss, { x: 0, y: 195, up: 1, state: "hovering", stateTicks: 20 }, changes);
  const view = createCountMarksView();
  const update = (seconds = 1 / 60) => {
    view.update(state, 0, seconds);
  };
  update();
  const mesh = (name: string) => view.object.getObjectByName(name) as Mesh<InstancedBufferGeometry>;
  const count = (name: string) => mesh(name).geometry.instanceCount;
  /** A value of the first mark of this group: `place` (x, y, width, height) or `look`. */
  const first = (name: string, attribute: "place" | "look", at: 0 | 1 | 2 | 3) =>
    mesh(name).geometry.getAttribute(attribute).array[at]!;
  return {
    view,
    state,
    boss,
    update,
    count,
    first,
    isVisible: (name: string) => mesh(name).visible,
  };
}

describe("the stage and the marks of the Count", () => {
  it("show only in his fight", () => {
    const other = createCountMarksView();
    other.update(createState(1, FIRST_WAVE), 0, 0.1);
    expect(other.object.visible).toBe(false);
    other.dispose();
    const { view, count, isVisible } = show();
    expect(view.object.visible).toBe(true);
    expect(count("bridge")).toBe(1);
    expect(count("pillars")).toBe(THE_COUNT.pillars.length);
    for (const name of ["signs", "rings", "flock", "way"]) expect(isVisible(name)).toBe(false);
  });

  it("let the bats fly out of him after his blast; the stage stays", () => {
    const { view, state, update, count } = show();
    state.enemies = [];
    update(BOSS_DEATH.blastSeconds - 0.1);
    expect(count("flock")).toBe(0);
    update(0.9);
    expect(count("flock")).toBeGreaterThan(30);
    expect(count("shadows")).toBe(0);
    update(3);
    expect(count("flock")).toBe(0);
    expect(count("pillars")).toBe(4);
    view.reset();
    update();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("crack a pillar, and it shakes at his crash", () => {
    const { first } = show({ state: "stunned", stateTicks: 2, pillars: [1, 0, 0, 0], pillar: 0 });
    expect(first("pillars", "look", 0)).toBe(1);
    expect(first("pillars", "place", 0)).not.toBe(THE_COUNT.pillars[0]!.x);
    const worn = show({ pillars: [9, 0, 0, 0] });
    expect(worn.first("pillars", "look", 0)).toBe(2);
  });

  it("show his shadow, but not while he hangs from the bridge", () => {
    expect(show({ state: "entering" }).count("shadows")).toBe(0);
    for (const state of ["closed", "kneeling", "climbing", "hanging"] as const)
      expect(show({ state }).count("shadows")).toBe(1);
  });

  it("show the shadow of a swoop on its way, and the way behind it", () => {
    const early = show({ state: "shadowing", stateTicks: 5, markX: 0, markY: -200, side: 1 });
    const late = show({ state: "shadowing", stateTicks: 50, markX: 0, markY: -200, side: 1 });
    expect(early.isVisible("way")).toBe(true);
    expect(early.first("shadows", "place", 0)).toBeLessThan(late.first("shadows", "place", 0));
    expect(show({ state: "swooping", stateTicks: 5, side: 1 }).isVisible("way")).toBe(true);
    const aim = { state: "tracking", phase: 2, markX: 200, markY: -200 } as const;
    expect(show({ ...aim, stateTicks: 3 }).isVisible("way")).toBe(true);
    expect(show({ ...aim, stateTicks: 40 }).isVisible("way")).toBe(true);
  });

  it("show a ring with the gaps of the moths, and the place of an echo", () => {
    const ring = { x: 0, y: 80, radius: 200, passed: [], echoed: true };
    const gaps = [
      { angle: -1, half: 0.2 },
      { angle: 1, half: 0.3 },
    ];
    const { count, first } = show({
      ...{
        state: "pointing",
        rings: [
          { ...ring, gaps },
          { ...ring, gaps: [] },
        ],
      },
      ...{ markX: 40, markY: -250 },
    });
    expect(count("rings")).toBe(2);
    expect(first("rings", "look", 1)).toBeCloseTo(0.2);
    expect(first("signs", "place", 0)).toBe(40);
    // The echo of the dust is orange.
    expect(show({ state: "pointing", fooled: true }).first("signs", "look", 2)).toBe(1);
    expect(show({ state: "striking" }).count("signs")).toBe(1);
  });

  it("let his shadow grow on the place of his fall", () => {
    const mark = { phase: 3, markX: 0, markY: -250 } as const;
    const early = show({ ...mark, state: "loosening", stateTicks: 1 });
    const late = show({ ...mark, state: "falling", stateTicks: 1 });
    expect(late.first("shadows", "place", 2)).toBeGreaterThan(early.first("shadows", "place", 2));
    expect(late.count("signs")).toBe(1);
  });

  it("show the lanes of the colony and the dust of the moths", () => {
    const lane = { at: 0, ticks: 20, sent: false } as const;
    const { count } = show({
      lanes: [
        { ...lane, axis: "across", side: 1 },
        { ...lane, axis: "across", side: -1 },
        { ...lane, axis: "down", side: 1 },
      ],
      dust: [{ x: 0, y: 0, ticks: 200 }],
    });
    expect(count("signs")).toBe(4);
  });
});
