import { describe, expect, it } from "vitest";
import { arenaLamps, CELLAR_LAMPS, LAMPS, SWITCHED } from "../content/lamps.ts";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { ROACH_LIGHT } from "../content/roachking.ts";
import type { SimEvent } from "./events.ts";
import { CELLAR_FORMS } from "../content/scenes.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import {
  firstLamps,
  flare,
  lampHits,
  lightAt,
  lightRadius,
  moveLamps,
  nearestLamp,
  switchOff,
} from "./lamps.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

const flight = () => createState(1, { lamps: CELLAR_LAMPS.wine });
const arena = (again = false) =>
  createState(1, { lamps: arenaLamps(CELLAR_LAMPS.wine) }, { again });

/** Lets the time of the lamps run alone. */
function run(state: GameState, seconds: number) {
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) {
    moveLamps(state);
    state.tick += 1;
  }
}

describe("the lamps of the cellar", () => {
  it("has no lamps and full light in all other places", () => {
    const state = createState(1, {});
    run(state, 1);
    expect(state.lamps).toEqual([]);
    expect(lightAt(state, 0, 0)).toBe(1);
  });

  it("hangs the lamps of each place of the flight at other places", () => {
    const flights = CELLAR_FORMS.filter((form) => CELLAR_LAMPS[form].places === null);
    const rows = flights.map((form) => firstLamps(CELLAR_LAMPS[form]).map(({ x }) => x));
    expect(new Set(rows.map((row) => row.join())).size).toBe(flights.length);
  });

  it("hangs them farther apart on the floor of the mousetraps, so that they do not look like traps", () => {
    const { lamps: plan } = MOUSETRAPS;
    const [first, second] = firstLamps(plan);
    expect((second?.y ?? 0) - (first?.y ?? 0)).toBe(plan.gap);
    expect(plan.gap).toBeGreaterThan(LAMPS.gap);
  });

  it("always has some lamps over the floor in a flight, at most 8, and they come down with the ground", () => {
    const state = flight();
    moveLamps(state);
    for (let second = 0; second < 60; second++) {
      const lamp = state.lamps.at(-1)!;
      const { y } = lamp;
      run(state, 1);
      expect(y - lamp.y).toBeCloseTo(LAMPS.groundSpeed, 5);
      const seen = state.lamps.filter((one) => Math.abs(one.y) < FIELD.height / 2);
      expect(seen.length).toBeGreaterThanOrEqual(3);
      expect(state.lamps.length).toBeLessThanOrEqual(8);
    }
  });

  it("stands in the arena of a boss after the arrival, and at once in a new try", () => {
    const state = arena();
    moveLamps(state);
    expect(state.lamps[0]!.y).toBeGreaterThan(FIELD.height / 2);
    run(state, 6);
    expect(state.lamps.map(({ x, y }) => ({ x, y }))).toEqual(arenaLamps(CELLAR_LAMPS.wine).places);
    const again = arena(true);
    moveLamps(again);
    expect(again.lamps[0]!.y).toBe(again.lamps[0]!.homeY);
  });

  it("flares up after a stone, rests, and shines again", () => {
    const state = arena(true);
    moveLamps(state);
    const lamp = state.lamps[0]!;
    const far = { x: lamp.x + 300, y: lamp.y };
    expect(lightAt(state, lamp.x, lamp.y)).toBe(1);
    expect(lightAt(state, far.x, far.y)).toBe(0);
    const events: Parameters<typeof flare>[1] = [];
    flare(lamp, events);
    flare(lamp, events);
    expect(events).toEqual([{ type: "lamp-flare", x: lamp.x, y: lamp.y }]);
    run(state, 1);
    expect(lightRadius(lamp)).toBe(LAMPS.flareRadius);
    expect(lightAt(state, far.x, far.y)).toBeGreaterThan(0.3);
    expect(nearestLamp(state, { x: 0, y: 0 }, true)).toBe(lamp);
    run(state, LAMPS.flareSeconds - 1);
    expect(lightRadius(lamp)).toBeCloseTo(LAMPS.restRadius, 0);
    // It rests: no second flare now.
    flare(lamp, events);
    expect(events).toHaveLength(1);
    expect(nearestLamp(state, { x: 0, y: 0 }, true)).toBeNull();
    run(state, LAMPS.restSeconds);
    expect(lightRadius(lamp)).toBe(LAMPS.radius);
    flare(lamp, events);
    expect(events).toHaveLength(2);
  });

  it("gives the nearest lamp in the field", () => {
    const state = arena(true);
    moveLamps(state);
    expect(nearestLamp(state, { x: 400, y: 0 })?.x).toBe(470);
    expect(nearestLamp(createState(1, {}), { x: 0, y: 0 })).toBeNull();
  });

  it("reacts to the stones of Seven, and a stone flies on", () => {
    const state = arena(true);
    state.tick = 1;
    moveLamps(state);
    state.player.x = -470;
    state.player.y = -200;
    let flares = 0;
    let highest = -Infinity;
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) {
      const events = step(state, { ...NO_INPUT, fire: true });
      flares += events.filter((event) => event.type === "lamp-flare").length;
      highest = Math.max(highest, ...state.seeds.map((seed) => seed.y));
    }
    expect(flares).toBe(1);
    expect(highest).toBeGreaterThan(200);
  });

  it("reacts to the burst of a special weapon near it", () => {
    const state = arena(true);
    moveLamps(state);
    const { x, y } = state.lamps[1]!;
    state.specialBursts.push({ kind: "rocket", x: x - 100, y, size: 1, power: 1 });
    const events: Parameters<typeof flare>[1] = [];
    lampHits(state, events);
    expect(events).toHaveLength(1);
  });

  it("has a plan for each form of the cellar", () => {
    for (const form of CELLAR_FORMS) {
      const lamps = firstLamps(CELLAR_LAMPS[form]);
      expect(lamps.length).toBeGreaterThan(2);
      expect(CELLAR_LAMPS[form].dark).toBeLessThan(0.7);
    }
  });
});

describe("a lamp with a switch", () => {
  const hall = () => {
    const state = createState(1, { lamps: ROACH_LIGHT }, { again: true });
    moveLamps(state);
    return { state, lamp: state.lamps[0]! };
  };
  const burstAt = (state: GameState, x: number, y: number) => {
    const burst = { kind: "rocket", x, y, size: 1 };
    state.specialBursts = [burst as never];
  };

  it("is dark until something hits the ball at its cord. The lamp itself does nothing", () => {
    const { state, lamp } = hall();
    expect(lightRadius(lamp)).toBe(0);
    burstAt(state, lamp.x, lamp.y);
    lampHits(state, []);
    expect(lamp.flareTicks).toBe(0);
    const events: SimEvent[] = [];
    burstAt(state, ROACH_LIGHT.ball.x, ROACH_LIGHT.ball.y);
    lampHits(state, events);
    expect(events).toEqual([{ type: "lamp-switch", ...ROACH_LIGHT.ball, on: true }]);
    expect(lamp.swingTicks).toBeGreaterThan(0);
    run(state, 1);
    expect(lightAt(state, 700, -400)).toBeGreaterThan(0.9);
  });

  it("goes off by itself or by a hand, and then the switch rests", () => {
    const { state, lamp } = hall();
    burstAt(state, ROACH_LIGHT.ball.x, ROACH_LIGHT.ball.y);
    lampHits(state, []);
    state.specialBursts = [];
    run(state, SWITCHED.seconds + 0.5);
    expect(lamp.restTicks).toBeGreaterThan(0);
    expect(lightRadius(lamp)).toBe(0);
    burstAt(state, ROACH_LIGHT.ball.x, ROACH_LIGHT.ball.y);
    const events: SimEvent[] = [];
    lampHits(state, events);
    switchOff(lamp, events);
    expect(events).toEqual([]);
    run(state, SWITCHED.restSeconds);
    lampHits(state, events);
    switchOff(lamp, events);
    expect(events.map((event) => event.type)).toEqual(["lamp-switch", "lamp-switch"]);
    expect(lamp.flareTicks).toBe(0);
  });
});
