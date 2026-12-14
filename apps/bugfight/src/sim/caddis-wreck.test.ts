import { describe, expect, test } from "vitest";
import { CADDIS as BOSS } from "../content/caddis.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { caddisOf } from "./caddis-house.ts";
import { heaveLead, leadOf } from "./caddis-things.ts";
import { handOf } from "./caddis-ways.ts";
import { flingEnd, isFlungOut, leadPlace, onThread, swingThrough } from "./caddis-wreck.ts";
import { createState } from "./state.ts";
import { runUntil } from "./testing.ts";

const hand = { x: 100, y: 200 };

describe("the wrecking ball of the Master Builder", () => {
  test("an arc goes through the place of Seven and past it, and is never short", () => {
    const seven = { x: 250, y: -150 };
    const swing = swingThrough(hand, seven, 1, { long: 200, from: -BOSS.wreck.widest });
    const angle = Math.atan2(150, 350);
    expect(swing.goal).toBeCloseTo(Math.hypot(150, 350));
    expect(onThread(hand, angle, swing.goal).x).toBeCloseTo(seven.x);
    expect(onThread(hand, angle, swing.goal).y).toBeCloseTo(seven.y);
    expect(swing.to).toBeCloseTo(angle + BOSS.wreck.beyond);
    // Seven is already behind the lead: the arc still goes on.
    const behind = swingThrough(hand, { x: -200, y: 0 }, 1, { long: 200, from: 0.2 });
    expect(behind.to - 0.2).toBeCloseTo(BOSS.wreck.least);
    // Far away and near to the hand, the thread has its limits.
    const length = (place: { x: number; y: number }) =>
      swingThrough(hand, place, -1, { long: 200, from: 1 }).goal;
    expect(length({ x: -700, y: -400 })).toBe(BOSS.wreck.longest);
    expect(length({ x: 100, y: 150 })).toBe(BOSS.wreck.shortest);
  });

  test("the bot knows the place of the lead ahead of time", () => {
    const state = createState(1, BOSS_WAVES.caddis, { again: true });
    state.player.immortal = true;
    const boss = caddisOf(state)!;
    Object.assign(boss, { state: "wrecking", out: 1, phase: 2, attack: "wreck" });
    heaveLead(state, boss);
    const lead = leadOf(state)!;
    // The arc is fixed in the last part of the hang.
    runUntil(state, () => lead.stateTicks > 60);
    const ahead = leadPlace(lead, lead.swing!, handOf(boss), 45);
    let ticks = 0;
    runUntil(state, () => ticks++ === 45);
    expect(lead.state).toBe("sweeping");
    expect(Math.hypot(lead.x - ahead.x, lead.y - ahead.y)).toBeLessThan(12);
  });

  test("on a long thread, its flight can start outside of the field: it still comes in", () => {
    const thing = { x: 950, y: 100 };
    const flung = (place: { x: number; y: number }) =>
      isFlungOut({ ...place, path: [flingEnd(thing, { x: 0, y: -100 })] } as never);
    expect(flung(thing)).toBe(false);
    expect(flung({ x: 0, y: -100 })).toBe(false);
    expect(flung({ x: -900, y: -290 })).toBe(true);
    expect(isFlungOut({ x: 0, y: 0, path: [] } as never)).toBe(false);
  });
});
