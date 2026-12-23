import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { PINWHEEL } from "../content/pinwheel.ts";
import { pinwheelDrive, underSails } from "./bot-pinwheel.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hazardOf } from "./hazards.ts";
import { NO_INPUT } from "./input.ts";
import {
  gustRadius,
  isPinwheelOn,
  movePinwheel,
  pinwheelClock,
  pinwheelForce,
  pinwheelHint,
  pinwheelHits,
  pinwheelHurts,
  pinwheelPart,
  sailAngle,
  sailAt,
  sailHalf,
} from "./pinwheel.ts";
import { createState, type Enemy, type GameState, type Pinwheel } from "./state.ts";
import { step } from "./step.ts";

const { hub } = PINWHEEL;

function level(): { state: GameState; wheel: Pinwheel } {
  const state = createState(1, waveOfHazard("pinwheel"), { budget: 112 });
  movePinwheel(state, []);
  return { state, wheel: state.pinwheel! };
}

/** The place in the middle of a sail, at this distance from the hub. */
function onSail(wheel: Pinwheel, sail: number, radius: number) {
  const angle = sailAngle(wheel.turn, sail, radius);
  return { x: hub.x + Math.cos(angle) * radius, y: hub.y + Math.sin(angle) * radius };
}

function stoneAt(state: GameState, at: { x: number; y: number }): void {
  const stone = { ...at, prevX: at.x, prevY: at.y - 10, speedX: 0, speedY: 1700, radius: 8 };
  state.seeds.push({ ...stone, damage: 30, pierce: 0, hit: [] } as never);
}

/** Lets the wheel run alone for this time of its clock, and keeps the enemies away from Seven. */
function run(state: GameState, seconds: number): SimEvent[] {
  const all: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    const events: SimEvent[] = [];
    pinwheelHits(state, events);
    movePinwheel(state, events);
    state.tick += 1;
    all.push(...events);
  }
  return all;
}

const has = (events: SimEvent[], type: SimEvent["type"]) =>
  events.some((event) => event.type === type);

/** A guest of the first crowd at this place. */
function guestAt(state: GameState, at: { x: number; y: number }): Enemy {
  run(state, PINWHEEL.crowds[0]!.at + 0.1);
  const [guest, ...others] = state.enemies;
  for (const other of others) Object.assign(other, { state: "hovering", x: 0, y: 5000 });
  Object.assign(guest!, { state: "hovering", ...at });
  return guest!;
}

describe("the shape of the wheel", () => {
  it("has four sails with wide gaps between them", () => {
    expect(sailHalf(PINWHEEL.reach * PINWHEEL.half.wideAt)).toBeCloseTo(PINWHEEL.half.wide, 5);
    expect(sailHalf(PINWHEEL.reach)).toBeCloseTo(PINWHEEL.half.tip, 5);
    const { wheel } = level();
    for (let sail = 0; sail < PINWHEEL.sails; sail++)
      expect(sailAt(wheel.turn, onSail(wheel, sail, 200), 0)).toBe(sail);
    // Outside of its reach, on the hub, and in the middle of a gap: no sail. In a gap, Seven has much more room than he needs.
    expect(sailAt(wheel.turn, { x: 600, y: 0 }, 20)).toBeNull();
    expect(sailAt(wheel.turn, hub, 20)).toBeNull();
    const gap = sailAngle(wheel.turn, 0, 260) + Math.PI / 4;
    const free = { x: hub.x + Math.cos(gap) * 260, y: hub.y + Math.sin(gap) * 260 };
    expect(sailAt(wheel.turn, free, 60)).toBeNull();
  });

  it("is only there in its level", () => {
    const state = createState(1);
    movePinwheel(state, []);
    pinwheelHits(state, []);
    expect(state.pinwheel).toBeNull();
    expect(pinwheelHint(state)).toBeNull();
    expect(pinwheelPart(state)).toBe(0);
    expect(isPinwheelOn(state)).toBe(false);
    expect(pinwheelHurts(state)).toBe(false);
    expect(pinwheelClock(state)).toBe(0);
    expect(pinwheelHint(createState(1, waveOfHazard("pinwheel")))).toBe("pinwheel");
  });
});

describe("the stones on the sails", () => {
  it("push the wheel to the left at its right side, and to the right at its left side", () => {
    for (const side of [1, -1] as const) {
      const { state, wheel } = level();
      wheel.speed = 0;
      const sail = [0, 1, 2, 3].find((one) => onSail(wheel, one, 300).x * side > 100)!;
      stoneAt(state, onSail(wheel, sail, 300));
      const events: SimEvent[] = [];
      pinwheelHits(state, events);
      expect(Math.sign(wheel.speed)).toBe(side);
      expect(events[0]).toMatchObject({ type: "pinwheel-push", side });
      expect(wheel.bent?.sail).toBe(sail);
      expect(state.seeds).toHaveLength(0);
      run(state, 0.5);
      expect(wheel.bent).toBeNull();
    }
  });

  it("have a longer lever at the tip, and they fly through a gap", () => {
    const speedAt = (radius: number) => {
      const { state, wheel } = level();
      wheel.speed = 0;
      stoneAt(state, onSail(wheel, 0, radius));
      pinwheelHits(state, []);
      return Math.abs(wheel.speed);
    };
    expect(speedAt(330)).toBeGreaterThan(speedAt(120) * 1.5);
    const { state } = level();
    stoneAt(state, { x: 700, y: 0 });
    state.fluffs.push({ x: 700, y: 0, damage: 5 } as never);
    pinwheelHits(state, []);
    expect(state.seeds).toHaveLength(1);
    expect(state.fluffs).toHaveLength(1);
  });

  it("lose their push slowly: the wheel gets slower, and its peg clacks", () => {
    const { state, wheel } = level();
    wheel.speed = 3;
    const events = run(state, 2);
    expect(wheel.speed).toBeLessThan(2.4);
    expect(wheel.speed).toBeGreaterThan(1);
    expect(has(events, "pinwheel-clack")).toBe(true);
  });
});

describe("the sails", () => {
  it("mow the guests, which then pay two times their pollen", () => {
    const { state, wheel } = level();
    wheel.speed = PINWHEEL.most;
    const guest = guestAt(state, { x: 0, y: 5000 });
    Object.assign(guest, onSail(wheel, 1, 250));
    const events = run(state, 0.05);
    expect(events.find(({ type }) => type === "pinwheel-mow")).toMatchObject({ killed: true });
    expect(state.enemies).not.toContain(guest);
    expect(wheel.mown).toBe(1);
  });

  it("hurt a tough enemy one time only as a sail goes over it", () => {
    const { state, wheel } = level();
    state.round.toughness = 40;
    const guest = guestAt(state, { x: 0, y: 5000 });
    wheel.speed = 2;
    Object.assign(guest, onSail(wheel, 1, 250));
    const first = run(state, 0.1).filter(({ type }) => type === "pinwheel-mow");
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ killed: false });
    // The next sail hits it again.
    expect(has(run(state, 1), "pinwheel-mow")).toBe(true);
    expect(wheel.mown).toBe(0);
  });

  it("hit Seven when they are fast, and do nothing when they are slow", () => {
    const { state, wheel } = level();
    Object.assign(state.player, onSail(wheel, 2, 200));
    pinwheelHits(state, []);
    expect(pinwheelForce(wheel)).toBe(0);
    expect(pinwheelHurts(state)).toBe(false);
    wheel.speed = 2;
    pinwheelHits(state, []);
    expect(pinwheelHurts(state)).toBe(true);
    const spots = state.player.spots;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - 1);
  });

  it("throw rings of air when they are very fast: the shots of the enemies are gone", () => {
    const { state, wheel } = level();
    wheel.speed = PINWHEEL.most;
    state.drops.push({ x: 300, y: 0, speedX: 0, speedY: 0 } as never);
    expect(has(run(state, 0.1), "pinwheel-gust")).toBe(true);
    run(state, PINWHEEL.gust.seconds);
    expect(state.drops).toHaveLength(0);
    expect(wheel.gusts).toHaveLength(0);
    expect(gustRadius(0)).toBe(0);
    expect(gustRadius(10_000)).toBe(PINWHEEL.gust.reach);
  });
});

describe("the wind and the end of the level", () => {
  it("warns first, and then it turns the wheel its way", () => {
    const { state, wheel } = level();
    const wind = PINWHEEL.winds[0]!;
    wheel.clock = wind.at * TICKS_PER_SECOND;
    const warned = run(state, 0.1);
    expect(has(warned, "pinwheel-wind-warn")).toBe(true);
    expect(has(warned, "pinwheel-wind")).toBe(false);
    // It never brakes a wheel that already turns its way, and faster.
    const blown = run(state, PINWHEEL.wind.warn + PINWHEEL.wind.seconds);
    expect(has(blown, "pinwheel-wind")).toBe(true);
    expect(Math.sign(wheel.speed)).toBe(wind.side);
    expect(Math.abs(wheel.speed)).toBeGreaterThan(1.5);
    expect(wheel.gale).toBeNull();
  });

  it("ends with a storm that takes the wheel on in its own direction", () => {
    for (const speed of [-1, 1]) {
      const { state, wheel } = level();
      Object.assign(wheel, {
        ...{ speed, nextWind: PINWHEEL.winds.length },
        clock: PINWHEEL.storm.at * TICKS_PER_SECOND,
      });
      run(state, PINWHEEL.storm.warn + 1);
      expect(pinwheelHint(state)).toBe("pinwheelStorm");
      run(state, 1);
      expect(wheel.speed * speed).toBeGreaterThan(3.5);
      expect(pinwheelHint(state)).toBeNull();
      // No wind comes after the storm.
      wheel.gale = null;
      run(state, 1);
      expect(wheel.gale).toBeNull();
    }
  });

  it("gives pollen at the goal, and at the end the wheel flies away", () => {
    const { state, wheel } = level();
    wheel.clock = 10 * TICKS_PER_SECOND;
    wheel.mown = PINWHEEL.goal;
    expect(has(run(state, 0.02), "pinwheel-goal")).toBe(true);
    expect(pinwheelHint(state)).toBe("pinwheelGoal");
    expect(state.dropped).toBe(PINWHEEL.pollen.goal);
    expect(pinwheelPart(state)).toBeLessThan(0.5);
    wheel.book.next = PINWHEEL.crowds.length;
    state.enemies = [];
    expect(has(run(state, 0.02), "pinwheel-lifts")).toBe(true);
    expect(pinwheelHint(state)).toBe("pinwheelLifts");
    expect(pinwheelPart(state)).toBe(1);
    expect(isPinwheelOn(state)).toBe(true);
    Object.assign(state.player, onSail(wheel, 0, 200));
    run(state, PINWHEEL.endSeconds + 0.1);
    // A wheel in the air hurts nobody.
    expect(pinwheelHurts(state)).toBe(false);
    state.loot = [];
    expect(isPinwheelOn(state)).toBe(false);
    expect(hazardOf(state)?.running(state)).toBe(false);
  });
});

describe("the bot and the pinwheel", () => {
  it("drives the wheel its way from under the sails, and hunts what the sails do not reach", () => {
    const { state, wheel } = level();
    expect(pinwheelDrive(state)!.x).toBeGreaterThan(0);
    wheel.speed = -1;
    expect(pinwheelDrive(state)!.x).toBeLessThan(0);
    wheel.gale = { side: 1, storm: false, ticks: -10 };
    expect(pinwheelDrive(state)!.x).toBeGreaterThan(0);
    wheel.speed = PINWHEEL.most;
    expect(pinwheelDrive(state)).toBeNull();
    wheel.speed = 1;
    const guest = guestAt(state, { x: 750, y: 300 });
    state.enemies = [guest];
    expect(pinwheelDrive(state)).toBeNull();
    expect(underSails(state, { x: 10, y: 200 }).y).toBeLessThan(hub.y - PINWHEEL.reach);
    wheel.endTicks = 0;
    expect(pinwheelDrive(state)).toBeNull();
    expect(underSails(state, { x: 10, y: 200 })).toEqual({ x: 10, y: 200 });
  });
});
