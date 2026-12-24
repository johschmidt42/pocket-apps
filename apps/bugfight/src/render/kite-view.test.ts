import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { KITE } from "../content/kite.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { kitePlay } from "../sim/kite.ts";
import { createState } from "../sim/state.ts";
import { isKiteEvent, kiteEffects } from "./kite-effects.ts";
import { createKiteView, kiteFlight } from "./kite-view.ts";
import { countOf, fakeCanvas } from "./view-testing-autumn.ts";

const { bows, perBow, tip } = KITE.tail;
/** The pieces of a whole tail, and its bows. */
const WHOLE = bows * perBow + tip + bows;

function level() {
  const state = createState(1, waveOfHazard("kite"));
  kitePlay(state, []);
  const view = createKiteView();
  const show = (events: SimEvent[] = []) => {
    view.update(state, 0.5, 1 / 30, events);
  };
  return { state, kite: state.kite!, view, show };
}

const MOTH = {
  ...{ id: 3, x: 0, y: 0, prevX: -2, prevY: 0, bow: 7, sits: false, ticks: 0, age: 60 },
  ...{ hitPoints: 9, hitTicks: 2 },
};

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the kite", () => {
  it("paints nothing in other levels", () => {
    const view = createKiteView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.children).toHaveLength(0);
    view.dispose();
  });

  it("shows the shade, the paper and the face, the string and a whole tail", () => {
    const { view, show } = level();
    show();
    expect(countOf(view.over, "kitePaper")).toBe(3);
    expect(countOf(view.over, "kiteTail")).toBe(WHOLE);
    expect(countOf(view.floor, "kiteShades")).toBeGreaterThan(10);
    view.dispose();
  });

  it("gives a warm rim to the fast pieces", () => {
    const { kite, view, show } = level();
    for (const knot of kite.tail) knot.prevX = knot.x - 12;
    show();
    expect(countOf(view.over, "kiteTail")).toBe(WHOLE + bows * perBow + tip);
    view.dispose();
  });

  it("shows the moths in the air and at their food, and a lost bow that falls", () => {
    const { kite, view, show } = level();
    kite.moths = [
      { ...MOTH },
      { ...MOTH, id: 4, age: 64, bow: 6 },
      { ...MOTH, id: 5, age: 70, sits: true, ticks: 300, bow: 5 },
      { ...MOTH, id: 6, sits: true, ticks: 3, bow: 4 },
    ];
    show();
    expect(countOf(view.over, "kiteTail")).toBe(WHOLE + 4);
    kite.moths = [];
    kite.bows = bows - 1;
    show();
    // The bow and the pieces beside it fall. The tail has three pieces less.
    expect(countOf(view.over, "kiteTail")).toBe(WHOLE - 1 - perBow + 3);
    for (let frame = 0; frame < 45; frame++) show();
    expect(countOf(view.over, "kiteTail")).toBe(WHOLE - 1 - perBow);
    view.dispose();
  });

  it("shows arrows before a gust and streaks in it", () => {
    const { kite, view, show } = level();
    for (const side of [-1, 1] as const) {
      kite.gust = { side, ticks: -60 };
      show();
      expect(countOf(view.over, "kiteTail")).toBeGreaterThanOrEqual(WHOLE + 3);
      kite.gust.ticks = 20;
      for (let frame = 0; frame < 20; frame++) show();
      expect(countOf(view.over, "kiteTail")).toBeGreaterThan(WHOLE + 10);
      view.reset();
    }
    view.dispose();
  });

  it("looks dizzy in a looping, winks at the end and flies away", () => {
    const { state, kite, view, show } = level();
    kite.loop = { ticks: 5, side: 1, x: 0, y: 0 };
    show([{ type: "kite-hit", x: 0, y: 0, killed: true, count: 4, key: 1 }]);
    kite.loop = null;
    kite.hitTicks = 3;
    show();
    kite.endTicks = 5;
    show();
    expect(kiteFlight(5)).toEqual({ size: 1, x: 0, y: 0, turn: 0, alpha: 1 });
    kite.endTicks = KITE.endSeconds * TICKS_PER_SECOND;
    show();
    expect(kiteFlight(kite.endTicks)).toMatchObject({ alpha: 0 });
    expect(kiteFlight(kite.endTicks).size).toBeGreaterThan(2);
    // The string is gone: one shade less than before.
    state.kite = null;
    show();
    expect(countOf(view.over, "kitePaper")).toBeLessThanOrEqual(1);
    view.dispose();
  });
});

describe("the effects of the kite", () => {
  const AT = { x: 12, y: 34 };
  it("knows its events", () => {
    expect(isKiteEvent({ type: "kite-breaks", ...AT })).toBe(true);
    expect(isKiteEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "kite-push", side: 1 }, bursts: 1, shakes: false },
    { event: { type: "kite-hit", killed: true, count: 1, key: 1 }, bursts: 1, shakes: true },
    { event: { type: "kite-hit", killed: false, count: 1, key: 1 }, bursts: 1, shakes: true },
    { event: { type: "kite-crack" }, bursts: 1, shakes: true },
    { event: { type: "kite-loop", side: 1 }, bursts: 1, shakes: true },
    { event: { type: "kite-moth-hit" }, bursts: 1, shakes: false },
    { event: { type: "kite-moth-dies" }, bursts: 2, shakes: true },
    { event: { type: "kite-bow-eaten" }, bursts: 1, shakes: true },
    { event: { type: "kite-bow-pays" }, bursts: 1, shakes: false },
    { event: { type: "kite-breaks" }, bursts: 1, shakes: true },
    { event: { type: "kite-gust", side: 1 }, bursts: 0, shakes: false },
  ] as const)("shows $event.type", ({ event, bursts, shakes }) => {
    const burst = vi.fn();
    const shake = kiteEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledTimes(bursts);
    expect(shake > 0).toBe(shakes);
  });
});
