import { describe, expect, test } from "vitest";
import { STAG_BEETLE } from "../content/stagbeetle.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightStag } from "./bot-stag.ts";
import { createState, type StagBeetle } from "./state.ts";
import { newRing, ringTouches } from "./year-rings.ts";

const WANT = { x: 10, y: -140 };

/** A fight with Seven at a place; the boss walks at his line. */
function fight(x: number, y: number) {
  const state = createState(1, BOSS_WAVES.stagbeetle);
  const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
  Object.assign(boss, { x: 0, y: 210, state: "walking" });
  Object.assign(state.player, { x, y });
  return { state, boss };
}

describe("the bot against the stag beetle", () => {
  test("without him, and while he only walks, the bot goes on as it wants", () => {
    expect(fightStag(createState(1, FIRST_WAVE), WANT)).toBeUndefined();
    expect(fightStag(fight(0, -140).state, WANT)).toBeUndefined();
  });

  test("it leaves the reach of the antlers when the mark is fixed, not before", () => {
    const { state, boss } = fight(0, -140);
    Object.assign(boss, { state: "opening", stateTicks: 0, markX: 0, markY: -140 });
    expect(fightStag(state, WANT)).toBeUndefined();
    boss.stateTicks = 1000;
    expect(Math.abs(fightStag(state, WANT)!.x)).toBeGreaterThan(STAG_BEETLE.snap.reach);
    // To the side on which it is already.
    state.player.x = 40;
    expect(fightStag(state, WANT)!.x).toBeGreaterThan(STAG_BEETLE.snap.reach);
    boss.state = "biting";
    expect(fightStag(state, WANT)!.x).toBeGreaterThan(STAG_BEETLE.snap.reach);
    state.player.x = 500;
    expect(fightStag(state, WANT)).toBeUndefined();
  });

  test("at the edge of the field, it goes to the side of the middle", () => {
    const { state, boss } = fight(745, -140);
    Object.assign(boss, { state: "lunging", markX: 700, markY: -140 });
    expect(fightStag(state, WANT)!.x).toBeLessThan(700 - STAG_BEETLE.snap.reach);
  });

  test("it goes to the nearest gap of the next wave", () => {
    const { state, boss } = fight(0, -140);
    const near = { ...newRing({ x: 0, y: 210 }, -Math.PI / 2 + 0.4), radius: 250 };
    const passed = { ...near, radius: 420 };
    const later = { ...near, gap: -Math.PI / 2 - 0.3, radius: 100 };
    boss.rings = [passed, later, near];
    const place = fightStag(state, WANT)!;
    expect(place.x).toBeGreaterThan(50);
    expect(ringTouches({ ...near, radius: 350 }, place, 14)).toBe(false);
    // A wave that is still far away does not count.
    Object.assign(state.player, { x: 700, y: -400 });
    boss.rings = [{ ...near, radius: 90 }];
    expect(fightStag(state, WANT)).toBeUndefined();
  });

  test("it flies low under him while his antlers stick", () => {
    const { state, boss } = fight(0, -140);
    Object.assign(boss, { state: "stuck", y: 10, markX: 300, markY: -140 });
    expect(fightStag(state, WANT)!.y).toBeLessThan(WANT.y);
  });
});
