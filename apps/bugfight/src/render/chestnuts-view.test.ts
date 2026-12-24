import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { CHESTNUTS, type NutKind } from "../content/chestnuts.ts";
import { addBall } from "../sim/chestnut-balls.ts";
import { startFeast } from "../sim/chestnut-feasts.ts";
import { addNut, throwSpines } from "../sim/chestnut-nuts.ts";
import { chestnutsPlay } from "../sim/chestnuts.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState } from "../sim/state.ts";
import { chestnutEffects, isChestnutEvent } from "./chestnut-effects.ts";
import { createChestnutsView } from "./chestnuts-view.ts";
import { countOf, fakeCanvas } from "./view-testing-autumn.ts";

function level() {
  const state = createState(1, waveOfHazard("chestnuts"));
  chestnutsPlay(state, []);
  const view = createChestnutsView();
  const show = (events: SimEvent[] = []) => {
    view.update(state, 0.5, 1 / 30, events);
  };
  return { state, rain: state.chestnuts!, view, show };
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the chestnut rain", () => {
  it("paints nothing in other levels", () => {
    const view = createChestnutsView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.children).toHaveLength(0);
    view.dispose();
  });

  it("shows each thing in the air with its shade and its ring", () => {
    const { state, rain, view, show } = level();
    for (const kind of ["husk", "chestnut", "acorn", "twig"] satisfies NutKind[])
      addNut(state, rain, kind, { x: 0, y: 0 }, { height: 0.4, prevHeight: 0.4, age: 60 });
    show();
    expect(countOf(view.floor, "chestnutsLow")).toBe(4 + 2);
    expect(countOf(view.over, "chestnutsAir")).toBe(3);
    expect(countOf(view.over, "chestnutsLarge")).toBe(1);
    view.dispose();
  });

  it("shows the food, the chestnuts on the ground, the empty husks and the spines", () => {
    const { state, rain, view, show } = level();
    startFeast(state, rain, { at: 0, kind: "ant", count: 4, x: 0, y: 200, grains: 2 });
    addBall(state, rain, { x: 0, y: 100 }, { x: 0, y: -400 });
    addBall(state, rain, { x: 200, y: 0 }, { x: 0, y: 0 });
    rain.shells.push({ x: 0, y: 0, turn: 1, ticks: 20 });
    throwSpines(rain, { x: 0, y: 0 }, 5, 0);
    show();
    // The food, a shell with its shade, two shades of chestnuts, and the ring of the fast one.
    expect(countOf(view.floor, "chestnutsLow")).toBe(1 + 2 + 2 + 1);
    expect(countOf(view.floor, "chestnutsBalls")).toBe(2);
    expect(countOf(view.over, "chestnutsAir")).toBe(5);
    view.dispose();
  });

  it("shows the giant husk in the air, on the ground, with its seams and open", () => {
    const { rain, view, show } = level();
    const giant = {
      ...{ height: 0.5, prevHeight: 0.5, hitPoints: CHESTNUTS.giant.hitPoints, ticks: null },
      ...{ hitTicks: 1000, smelled: false, cracked: false },
    };
    rain.giant = giant;
    const large = () => {
      show();
      return countOf(view.over, "chestnutsLarge");
    };
    expect(large()).toBe(1);
    Object.assign(giant, { height: 0, prevHeight: 0, ticks: 300 });
    giant.hitPoints *= 0.4;
    expect(large()).toBe(3);
    giant.hitPoints *= 0.1;
    expect(large()).toBe(2);
    giant.cracked = true;
    expect(large()).toBe(1);
    view.dispose();
  });

  it("blows leaves in a gust, counts on its sign, and shows the numbers of a chain", () => {
    const { state, rain, view, show } = level();
    rain.gust = { side: 1, force: 3, ticks: 10 };
    for (let frame = 0; frame < 30; frame++) show();
    expect(countOf(view.over, "chestnutsAir")).toBeGreaterThan(8);
    rain.gust = null;
    for (let frame = 0; frame < 120; frame++) show();
    // An empty batch keeps one picture that does not show.
    expect(countOf(view.over, "chestnutsAir")).toBeLessThanOrEqual(1);
    rain.struck = 9;
    show([{ type: "chestnuts-struck", x: 0, y: 0, count: 3, key: 7 }]);
    const sign = view.over.getObjectByName("chestnutsSign");
    expect(sign?.scale.x).toBeGreaterThan(1);
    rain.struck = CHESTNUTS.goal;
    show();
    expect(view.over.getObjectByName("chestnutsSign")).toBe(sign);
    state.chestnuts = null;
    show();
    expect(view.over.getObjectByName("chestnutsSign")).toBeUndefined();
    view.reset();
    view.dispose();
  });
});

describe("the effects of the chestnut rain", () => {
  const AT = { x: 12, y: 34 };
  it("knows its events", () => {
    expect(isChestnutEvent({ type: "chestnuts-goal", ...AT })).toBe(true);
    expect(isChestnutEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "chestnuts-hit", nut: "husk" }, bursts: 1, shakes: false },
    { event: { type: "chestnuts-hit", nut: "acorn" }, bursts: 1, shakes: false },
    { event: { type: "chestnuts-push" }, bursts: 1, shakes: false },
    { event: { type: "chestnuts-burst", nut: "husk" }, bursts: 1, shakes: true },
    { event: { type: "chestnuts-land", nut: "twig" }, bursts: 2, shakes: true },
    { event: { type: "chestnuts-struck", count: 2, key: 1 }, bursts: 1, shakes: true },
    { event: { type: "chestnuts-knock" }, bursts: 1, shakes: true },
    { event: { type: "chestnuts-giant-lands" }, bursts: 2, shakes: true },
    { event: { type: "chestnuts-giant-hit" }, bursts: 1, shakes: false },
    { event: { type: "chestnuts-giant-cracks" }, bursts: 3, shakes: true },
    { event: { type: "chestnuts-gust", force: 1 }, bursts: 0, shakes: false },
  ] as const)("shows $event.type", ({ event, bursts, shakes }) => {
    const burst = vi.fn();
    const shake = chestnutEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledTimes(bursts);
    expect(shake > 0).toBe(shakes);
  });
});
