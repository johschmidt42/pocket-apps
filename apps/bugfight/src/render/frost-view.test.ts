import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { FROST } from "../content/frost.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { frostPlay } from "../sim/frost.ts";
import { createState, type WarmThing } from "../sim/state.ts";
import { frostEffects, isFrostEvent } from "./frost-effects.ts";
import { createFrostView, sunLight } from "./frost-view.ts";
import { countOf, fakeCanvas } from "./view-testing-autumn.ts";

function level() {
  const state = createState(1, waveOfHazard("frost"));
  frostPlay(state, []);
  const view = createFrostView();
  const show = (events: SimEvent[] = []) => {
    view.update(state, 0.5, 1 / 30, events);
  };
  return { state, frost: state.frost!, view, show };
}

const WARM: WarmThing = {
  ...{ id: 3, kind: "lantern", x: 0, y: 0, prevX: 0, prevY: 2, homeX: 0, age: 90 },
  ...{ hitPoints: 9, hitTicks: 2 },
};

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the frost", () => {
  it("paints nothing in other levels", () => {
    const view = createFrostView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.children).toHaveLength(0);
    view.dispose();
  });

  it("lets pieces fly where a plate breaks, and more plates give fewer pieces each at the sun", () => {
    const { frost, view, show } = level();
    for (const plate of frost.plates) plate.growth = 1;
    show();
    expect(countOf(view.over, "frostAir")).toBeLessThanOrEqual(1);
    frost.plates[40]!.growth = 0;
    show();
    expect(countOf(view.over, "frostAir")).toBe(5);
    for (let frame = 0; frame < 40; frame++) show();
    expect(countOf(view.over, "frostAir")).toBeLessThanOrEqual(1);
    frost.broken = true;
    for (const plate of frost.plates) plate.growth = 0;
    show();
    expect(countOf(view.over, "frostAir")).toBeGreaterThan(200);
    view.dispose();
  });

  it("puts ice around the cold and the frozen pests, and shows the shards and the number of a chain", () => {
    const { state, frost, view, show } = level();
    const [ant] = createState(1).enemies;
    state.enemies = [1, 2, 3].map((id) => ({ ...ant!, id }));
    frost.pests = [
      { id: 1, ticks: 40, frozen: null, warmTicks: 0 },
      { id: 2, ticks: 90, frozen: FROST.freeze.frozen * TICKS_PER_SECOND - 20, warmTicks: 0 },
      { id: 3, ticks: 0, frozen: null, warmTicks: 0 },
      { id: 99, ticks: 0, frozen: 3, warmTicks: 0 },
    ];
    frost.shards = [{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 9, speedY: 0, ticks: 3 }];
    show([
      { type: "frost-shatter", x: 0, y: 0, count: 1, key: 1 },
      { type: "frost-shatter", x: 0, y: 0, count: 2, key: 1 },
    ]);
    expect(countOf(view.over, "frostAir")).toBe(3);
    view.dispose();
  });

  it("shows the warm things with their light, and the needles around a cold Seven", () => {
    const { frost, view, show } = level();
    frost.warm = [{ ...WARM }, { ...WARM, id: 4, kind: "ember" }];
    frost.chill = 0.9;
    show();
    expect(countOf(view.over, "frostAir")).toBe(3);
    expect(countOf(view.floor, "frostLight")).toBe(4);
    view.dispose();
  });

  it.each(["left", "right", "top"] as const)("warns of a breath from the %s, and blows", (side) => {
    const { frost, view, show } = level();
    frost.breath = { side, at: 0, ticks: -100 };
    for (let frame = 0; frame < 20; frame++) show();
    const few = countOf(view.over, "frostAir");
    expect(few).toBeGreaterThan(5);
    frost.breath.ticks = 20;
    for (let frame = 0; frame < 20; frame++) show();
    expect(countOf(view.over, "frostAir")).toBeGreaterThan(few * 2);
    view.reset();
    view.dispose();
  });

  it("shows the light of the sun, and is gone after the level", () => {
    const { state, frost, view, show } = level();
    frost.sunTicks = 200;
    show();
    expect(countOf(view.floor, "frostLight")).toBe(7);
    expect(sunLight(null)).toBe(0);
    const brightest = sunLight(FROST.sun.rises * TICKS_PER_SECOND);
    expect(brightest).toBeCloseTo(1);
    expect(sunLight(1200)).toBeLessThan(brightest);
    state.frost = null;
    show();
    expect(view.floor.visible).toBe(false);
    view.dispose();
  });
});

describe("the effects of the frost", () => {
  const AT = { x: 12, y: 34 };
  it("knows its events", () => {
    expect(isFrostEvent({ type: "frost-crack", ...AT })).toBe(true);
    expect(isFrostEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "frost-crack" }, bursts: 1, shakes: false },
    { event: { type: "frost-break", count: 3 }, bursts: 2, shakes: true },
    { event: { type: "frost-shatter", count: 1, key: 1 }, bursts: 1, shakes: true },
    { event: { type: "frost-freeze" }, bursts: 1, shakes: false },
    { event: { type: "frost-free" }, bursts: 1, shakes: true },
    { event: { type: "frost-warm-hit" }, bursts: 1, shakes: false },
    { event: { type: "frost-warm-bursts" }, bursts: 2, shakes: true },
    { event: { type: "frost-bite" }, bursts: 1, shakes: false },
    { event: { type: "frost-breath", side: "left" }, bursts: 1, shakes: true },
    { event: { type: "frost-thaw" }, bursts: 1, shakes: true },
    { event: { type: "frost-warn", side: "top" }, bursts: 0, shakes: false },
  ] as const)("shows $event.type", ({ event, bursts, shakes }) => {
    const burst = vi.fn();
    const shake = frostEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledTimes(bursts);
    expect(shake > 0).toBe(shakes);
  });
});
