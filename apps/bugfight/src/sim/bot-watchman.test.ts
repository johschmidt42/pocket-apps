import { describe, expect, test } from "vitest";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightWatchman } from "./bot-watchman.ts";
import { distanceToLine } from "./geometry.ts";
import { createState, type GameState, type Watchman } from "./state.ts";
import { watchCrystalsOf } from "./watch-crystals.ts";
import { chargeEnd } from "./watchman-attacks.ts";
import { watchmanOf } from "./watchman-body.ts";

const USUAL = { x: 0, y: -300 };

/** The fight with the Watchman on his post, and Seven at a place. */
function fight(changes: Partial<Watchman>, seven = { x: 0, y: -300 }) {
  const state: GameState = createState(1, BOSS_WAVES.watchman, { again: true });
  const boss = watchmanOf(state)!;
  Object.assign(boss, { state: "standing", x: 0, y: 225 }, changes);
  Object.assign(state.player, seven);
  for (const crystal of watchCrystalsOf(state))
    Object.assign(crystal, { state: "standing", y: [45, -25, -95][crystal.place] });
  return { state, boss, crystals: watchCrystalsOf(state) };
}

describe("the bot against the Blind Watchman", () => {
  test("has no plan without him, and while he waits", () => {
    expect(fightWatchman(createState(1, FIRST_WAVE), USUAL)).toBeUndefined();
    expect(fightWatchman(fight({ state: "waiting" }).state, USUAL)).toBeUndefined();
  });

  test("goes under him and fires", () => {
    expect(fightWatchman(fight({}).state, USUAL)).toMatchObject({ x: 0, y: -300, fire: true });
  });

  test("goes to the side of a crystal that is in the way of its stones", () => {
    for (const [x, side] of [
      [-150, 1],
      [-170, -1],
    ] as const) {
      const plan = fightWatchman(fight({ x }, { x, y: -300 }).state, { x, y: -300 })!;
      expect((plan.x + 150) * side).toBeGreaterThan(54);
    }
  });

  test("makes the nearest crystal ring while he listens, but not a second one", () => {
    const { state, crystals } = fight(
      { state: "listening", next: "charge", listenSeconds: 2 },
      { x: -150, y: -300 },
    );
    expect(fightWatchman(state, USUAL)).toMatchObject({ x: -150, fire: true });
    crystals[1]!.ringTicks = 100;
    expect(fightWatchman(state, USUAL)!.x).not.toBe(-150);
  });

  test("leaves the lane of his charge, and keeps away from the crystal that will break", () => {
    const heard = { x: 0, y: -300, crystal: null };
    const { state, boss, crystals } = fight({
      ...{ state: "listening", next: "charge", listenSeconds: 1, stateTicks: 110, heard },
    });
    const plan = fightWatchman(state, USUAL)!;
    expect(distanceToLine({ from: boss, to: chargeEnd(boss) }, plan)).toBeGreaterThan(80);
    crystals[2]!.ringTicks = 100;
    Object.assign(boss, { state: "charging", toX: -150, toY: -95 });
    const far = fightWatchman(state, USUAL)!;
    expect(Math.hypot(far.x + 150, far.y + 95)).toBeGreaterThan(180);
  });

  test("keeps off his feelers, off the marks of his echo, and out of the way of the drops", () => {
    const groping = fight({ state: "groping", stateTicks: 160 }, { x: 0, y: -150 });
    for (const crystal of groping.crystals) crystal.state = "gone";
    const away = fightWatchman(groping.state, { x: 0, y: -150 })!;
    expect(Math.hypot(away.x, away.y + 150)).toBeGreaterThan(40);
    const echo = fight({ bursts: [{ x: 0, y: -300, ticks: 40 }] });
    const plan = fightWatchman(echo.state, USUAL)!;
    expect(Math.hypot(plan.x, plan.y + 300)).toBeGreaterThan(80);
  });

  test("comes near while he lies on his back", () => {
    const { state } = fight({ state: "stunned", x: 200, y: 200 }, { x: 200, y: -60 });
    expect(fightWatchman(state, USUAL)!.y).toBeGreaterThan(-150);
  });
});
