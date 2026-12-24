import { describe, expect, it } from "vitest";
import type { Mesh } from "three";
import { FIRST_WAVE } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { pluckRing, pluckStrings } from "../sim/greatweaver-strings.ts";
import { greatWeaverFight, greatWeaverPhase } from "../sim/greatweaver-testing.ts";
import { tearPanel } from "../sim/greatweaver-web.ts";
import { createState } from "../sim/state.ts";
import { createGreatWeaverWebView } from "./greatweaver-web-view.ts";

/** The view of her web in a fight. */
function show(fight = greatWeaverPhase(1)) {
  const view = createGreatWeaverWebView();
  const mesh = view.object as Mesh;
  const draw = (seconds = 0.02, events: SimEvent[] = []) => {
    view.update(fight.state, events, seconds);
  };
  /** One field of the corners: 0 is how clear a thread is, 1 is its pink light. */
  const values = (field: number) => {
    const { array } = mesh.geometry.getAttribute("look");
    return Array.from(array).filter((_, number) => number % 3 === field);
  };
  const places = () => Array.from(mesh.geometry.getAttribute("position").array);
  draw();
  return { ...fight, view, mesh, draw, values, places };
}

const most = (values: number[]) => values.reduce((best, value) => Math.max(best, value), 0);
const sum = (values: number[]) => values.reduce((all, value) => all + value, 0);

/** The largest move of a corner between two pictures. */
const moved = (before: number[], after: number[]) =>
  most(after.map((value, number) => Math.abs(value - (before[number] ?? 0))));

describe("the web of the Great Weaver", () => {
  it("shows only in her fight, from its first moment", () => {
    const view = createGreatWeaverWebView();
    view.update(createState(1, FIRST_WAVE), [], 0.1);
    expect(view.object.visible).toBe(false);
    view.dispose();
    // Behind the menus the fight waits, and no web is there.
    const fight = show(greatWeaverFight());
    expect(fight.view.object.visible).toBe(false);
    fight.boss.state = "entering";
    fight.draw();
    expect(fight.view.object.visible).toBe(true);
  });

  it("is one mesh: one draw call", () => {
    const { mesh } = show();
    expect(mesh.children).toHaveLength(0);
    expect(mesh.geometry.getIndex()?.count).toBeGreaterThan(5000);
  });

  it("trembles in her entrance and in her cries", () => {
    const { boss, draw, places } = show();
    let before = places();
    draw(0.05);
    const still = moved(before, places());
    Object.assign(boss, { state: "roaring", stateTicks: 60 });
    draw(0.05);
    before = places();
    draw(0.05);
    expect(moved(before, places())).toBeGreaterThan(still * 3);
  });

  it("a landing sends a ripple through it", () => {
    const { draw, places } = show();
    const before = places();
    draw(0, [{ type: "greatweaver-land", x: 200, y: 100 }]);
    draw(0.1);
    expect(moved(before, places())).toBeGreaterThan(8);
    // After a while it is still again.
    draw(2);
    const calm = places();
    draw(0.01);
    expect(moved(calm, places())).toBeLessThan(1);
    // Many ripples at a time: the oldest ones go.
    draw(
      0,
      Array.from({ length: 30 }, () => ({ type: "greatweaver-star", x: 0, y: 0 }) as const),
    );
    expect(places().every((value) => Number.isFinite(value))).toBe(true);
  });

  it("a plucked thread gets pink, from the hub to the edge, and it is hottest when it strikes", () => {
    const { state, boss, draw, values } = show();
    expect(most(values(1))).toBe(0);
    pluckStrings(state, boss, [0], []);
    const [string] = boss.strings;
    string!.ticks = 10;
    draw();
    const early = sum(values(1));
    string!.ticks = string!.waveTicks - 5;
    draw();
    const late = sum(values(1));
    expect(late).toBeGreaterThan(early);
    string!.ticks = string!.waveTicks + 2;
    draw();
    expect(sum(values(1))).toBeGreaterThan(late);
  });

  it("the pulses of a ring run on a thread of the web", () => {
    const { state, boss, draw, values } = show();
    pluckRing(state, boss, []);
    boss.rings[0]!.ticks = 60;
    draw();
    expect(most(values(1))).toBeGreaterThan(0.6);
  });

  it("a cut panel hangs in rags, and she mends it slowly", () => {
    const { boss, draw, values } = show();
    const whole = sum(values(0));
    tearPanel(boss, 4, []);
    draw(0.3);
    const torn = sum(values(0));
    expect(torn).toBeLessThan(whole);
    boss.panels[4]!.state = "whole";
    draw(0.1);
    expect(sum(values(0))).toBeLessThanOrEqual(whole);
    draw(1);
    expect(sum(values(0))).toBeCloseTo(whole, 0);
  });

  it("each foot that comes down makes the web move", () => {
    const { boss, draw, places } = show();
    boss.feet[0]!.lift = 0.8;
    draw(0);
    boss.feet[0]!.lift = 0;
    draw(0);
    const before = places();
    draw(0.08);
    expect(moved(before, places())).toBeGreaterThan(1);
  });

  it("after her death it tears spoke by spoke, and then it is gone", () => {
    const { state, view, draw, values } = show();
    const whole = sum(values(0));
    state.enemies = [];
    draw(0.02);
    expect(view.object.visible).toBe(true);
    for (let step = 0; step < 10; step++) draw(0.1);
    const torn = sum(values(0));
    expect(torn).toBeLessThan(whole * 0.8);
    expect(torn).toBeGreaterThan(0);
    for (let step = 0; step < 16; step++) draw(0.1);
    expect(view.object.visible).toBe(false);
    draw(0.1);
    expect(view.object.visible).toBe(false);
  });

  it("a new game takes it away", () => {
    const { state, view, draw } = show();
    view.reset();
    expect(view.object.visible).toBe(false);
    state.enemies = [];
    draw();
    expect(view.object.visible).toBe(false);
  });
});
