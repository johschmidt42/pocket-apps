import { describe, expect, test } from "vitest";
import { ACORN_WEEVIL } from "../content/autumn-fliers.ts";
import {
  acornTargets,
  acornWeevilDamage,
  heightOfWeevil,
  hitAcorn,
  isAcornWeevil,
  isOnAcorn,
  lineOfAcorn,
  pushAcorn,
  snoutIn,
  spinSpeed,
} from "./acornweevils.ts";
import { shortestTurn } from "./curves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { hurt } from "./hits.ts";
import { createState, type AcornWeevil, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const weevilsOf = (state: GameState): AcornWeevil[] => state.enemies.filter(isAcornWeevil);

function game(count = 3, { bores = false, seconds = 3 } = {}): GameState {
  const state = createState(1, { acornweevils: { count } });
  state.player.immortal = true;
  state.player.y = -400;
  if (!bores) state.attacks.acornweevil.ticks = Infinity;
  for (const weevil of weevilsOf(state)) weevil.chargeTicks = Infinity;
  runFor(state, seconds);
  return state;
}
const put = (weevil: AcornWeevil, now: AcornWeevil["state"], x: number, y: number) =>
  Object.assign(weevil, { x, y, prevX: x, prevY: y, toX: x, toY: y, state: now, stateTicks: 0 });
/** The third weevil of a wave rides on an acorn. */
const riderOf = (state: GameState) => weevilsOf(state).find(isOnAcorn)!;

describe("the top", () => {
  test("flies in, lands, bores, spins faster and faster, is stuck, and flies to a new place", () => {
    const state = game(1, { bores: true, seconds: 0 });
    const weevil = weevilsOf(state)[0]!;
    runUntil(state, () => weevil.state === "flying", 2);
    runFor(state, 0.2);
    expect(heightOfWeevil(weevil)).toBeGreaterThan(0);
    const events = runUntil(state, () => weevil.state === "boring", 4);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["weevil-land", "weevil-bore"]),
    );
    expect(heightOfWeevil(weevil)).toBe(0);
    runFor(state, 0.4);
    expect(snoutIn(weevil)).toBeGreaterThan(0.3);
    runUntil(state, () => weevil.state === "spinning", 1);
    const slow = spinSpeed(weevil);
    state.drops = [];
    runFor(state, 1);
    expect(spinSpeed(weevil)).toBeGreaterThan(slow);
    expect(state.drops.length).toBeGreaterThan(8);
    // Its body runs around the tip of its snout.
    expect(Math.hypot(weevil.x - weevil.tipX, weevil.y - weevil.tipY)).toBeCloseTo(
      ACORN_WEEVIL.bore.snout,
    );
    runUntil(state, () => weevil.state === "stuck", 4);
    expect(snoutIn(weevil)).toBe(1);
    state.drops = [];
    runUntil(state, () => weevil.state === "flying", 2);
    expect(state.drops).toHaveLength(ACORN_WEEVIL.plop.shots);
    expect(snoutIn(weevil)).toBe(0);
  });

  test("throws no drop into its gap", () => {
    const state = game(1);
    const weevil = put(weevilsOf(state)[0]!, "boring", 0, 100);
    Object.assign(weevil, { tipX: 0, tipY: 42, angle: Math.PI / 2, stateTicks: 999 });
    runUntil(state, () => weevil.state === "spinning", 1);
    for (let index = 0; index < 60; index++) {
      const before = state.drops.length;
      runFor(state, 1 / 60);
      const drop = state.drops.at(-1);
      if (drop === undefined || state.drops.length <= before) continue;
      const angle = Math.atan2(drop.speedY, drop.speedX);
      expect(Math.abs(shortestTurn(weevil.gap, angle))).toBeGreaterThan(
        ACORN_WEEVIL.spin.gap - 0.1,
      );
    }
  });

  test("no more drops than the field can hold, and no more tops than the player can read", () => {
    const state = game(1);
    const weevil = put(weevilsOf(state)[0]!, "spinning", 0, 100);
    const drop = { x: 0, y: 300, prevX: 0, prevY: 300, speedX: 0, speedY: 0, radius: 8 };
    state.drops = Array.from({ length: ACORN_WEEVIL.spin.most }, () => ({ ...drop }));
    weevil.gap = 99;
    runFor(state, 0.5);
    expect(state.drops).toHaveLength(ACORN_WEEVIL.spin.most);
    const many = game(12);
    const free = weevilsOf(many).filter((one) => !isOnAcorn(one));
    free.forEach((one, index) => {
      put(one, index < ACORN_WEEVIL.sit.most ? "boring" : "sitting", index * 60 - 300, 200);
    });
    many.attacks.acornweevil.ticks = 1;
    runFor(many, 0.03);
    expect(weevilsOf(many).filter(({ state: now }) => now === "boring")).toHaveLength(
      ACORN_WEEVIL.sit.most,
    );
  });
});

describe("the damage", () => {
  test("the fast top takes less, a stuck one and one on its back take more", () => {
    const state = game(1);
    const weevil = weevilsOf(state)[0]!;
    const of = (now: AcornWeevil["state"]) => acornWeevilDamage({ ...weevil, state: now }, 10);
    expect(of("sitting")).toBe(10);
    expect(of("rolling")).toBe(10);
    expect(of("spinning")).toBeLessThan(10);
    expect(of("stuck")).toBeGreaterThan(20);
    expect(of("fallen")).toBeGreaterThan(10);
  });

  test("one on its back gets up again and flies off", () => {
    const state = game(1);
    const weevil = put(weevilsOf(state)[0]!, "fallen", 0, 100);
    runUntil(state, () => weevil.state !== "fallen", 3);
    expect(weevil.state).toBe("flying");
  });
});

describe("the acorn", () => {
  test("walks to its place, trembles, and rolls at Seven", () => {
    const state = game(3, { seconds: 5 });
    const rider = riderOf(state);
    expect(rider.state).toBe("riding");
    expect(lineOfAcorn(rider)).toBeNull();
    expect(acornTargets(rider)).toHaveLength(1);
    put(rider, "riding", 0, 100);
    rider.chargeTicks = 1;
    const events = runFor(state, 0.05);
    expect(events.map(({ type }) => type)).toContain("weevilacorn-aim");
    expect(lineOfAcorn(rider)).toBe(rider);
    runUntil(state, () => rider.state === "rolling", 1);
    expect(rider.speedY).toBeLessThan(-300);
    const { rolled } = rider;
    runFor(state, 0.2);
    expect(rider.rolled).toBeGreaterThan(rolled + 50);
  });

  test("bounces off the edges, gets slower, and stands again", () => {
    const state = game(3);
    const rider = put(riderOf(state), "rolling", FIELD.width / 2 - 20, 100);
    Object.assign(rider, { speedX: 300, speedY: 0 });
    expect(runFor(state, 0.03).map(({ type }) => type)).toContain("weevilacorn-bounce");
    expect(rider.speedX).toBeLessThan(0);
    put(rider, "rolling", 0, -FIELD.height / 2 + 10);
    Object.assign(rider, { speedX: 0, speedY: -300 });
    runFor(state, 0.03);
    expect(rider.speedY).toBeGreaterThan(0);
    runUntil(state, () => rider.state === "riding", 8);
    // It walks back to its place.
    rider.toY = rider.y + 40;
    const { y } = rider;
    runFor(state, 0.2);
    expect(rider.y).toBeGreaterThan(y);
  });

  test("a stone pushes it away from the stone, never faster than its limit", () => {
    const state = game(3);
    const rider = put(riderOf(state), "riding", 0, 100);
    const events: SimEvent[] = [];
    pushAcorn(rider, { x: 0, y: 60 }, 1, events);
    expect(rider.state).toBe("riding");
    pushAcorn(rider, { x: -10, y: 60 }, 60, events);
    expect(rider.state).toBe("rolling");
    expect(rider.speedY).toBeGreaterThan(0);
    pushAcorn(rider, { x: -10, y: 60 }, 900, events);
    expect(Math.hypot(rider.speedX, rider.speedY)).toBeCloseTo(ACORN_WEEVIL.acorn.fastest);
    expect(events.map(({ type }) => type)).toEqual(["weevilacorn-roll"]);
    const other = weevilsOf(state).find((weevil) => !isOnAcorn(weevil))!;
    const { speedY } = other;
    pushAcorn(other, { x: 0, y: 60 }, 60, events);
    expect(other.speedY).toBe(speedY);
    expect(hitAcorn(other, 10, events)).toBe(false);
  });

  test("it takes the hits. When it breaks, the weevil falls on its back", () => {
    const state = game(3);
    const rider = put(riderOf(state), "riding", 0, 100);
    const life = rider.hitPoints;
    const events: SimEvent[] = [];
    hurt(state, rider, 50, events);
    expect(rider.hitPoints).toBe(life);
    expect(rider.acorn).toBeLessThan(ACORN_WEEVIL.acorn.hitPoints);
    hitAcorn(rider, 9999, events);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["weevilacorn-hit", "weevilacorn-break"]),
    );
    expect(rider.state).toBe("fallen");
    expect(acornTargets(rider)).toEqual([]);
  });

  test("it bowls over a weevil, and only one time", () => {
    const state = game(3);
    const rider = put(riderOf(state), "rolling", 0, 100);
    const pin = put(weevilsOf(state)[0]!, "sitting", 30, 130);
    put(weevilsOf(state)[1]!, "sitting", -500, 300);
    Object.assign(rider, { speedX: 200, speedY: 200, bowled: null });
    const life = pin.hitPoints;
    const events = runFor(state, 0.05);
    expect(events.filter(({ type }) => type === "weevilacorn-bowl")).toHaveLength(1);
    expect(pin.state).toBe("fallen");
    expect(pin.hitPoints).toBeLessThan(life);
  });

  test("two acorns are billiard balls, and a slow one bowls over nobody", () => {
    const state = game(6);
    const [one, other] = weevilsOf(state).filter(isOnAcorn);
    for (const weevil of weevilsOf(state)) put(weevil, "sitting", -560, 320);
    put(one!, "rolling", 0, 100);
    put(other!, "riding", 40, 100);
    Object.assign(one!, { speedX: 120, speedY: 0, bowled: null });
    runFor(state, 0.02);
    expect(other!.state).toBe("riding");
    Object.assign(one!, { x: 0, speedX: 400, state: "rolling" });
    runFor(state, 0.02);
    expect(other!.state).toBe("rolling");
    expect(other!.speedX).toBeGreaterThan(200);
    expect(one!.speedX).toBeLessThan(0);
  });
});
