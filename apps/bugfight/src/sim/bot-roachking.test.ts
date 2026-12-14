import { describe, expect, test } from "vitest";
import { ROACH_LIGHT } from "../content/roachking.ts";
import { fightRoachKing } from "./bot-roachking.ts";
import { bonePlace, openValve, throwBone, throwPotato } from "./roachking-things.ts";
import { atAttack, roachFight, strutting } from "./roachking-testing.ts";
import { createState } from "./state.ts";
import { runUntil } from "./testing.ts";

describe("the bot against the Cockroach King", () => {
  test("it does nothing without him, and holds its fire while nothing hurts him", () => {
    expect(fightRoachKing(createState(1, {}))).toBeUndefined();
    const { state, boss } = roachFight(true);
    expect(fightRoachKing(state)).toBeUndefined();
    runUntil(state, () => boss.state === "roaring", 5);
    expect(fightRoachKing(state)!.fire).toBe(false);
  });

  test("it goes under the ball when the switch is ready, else under him or under his head", () => {
    const { state, boss, head } = strutting(2);
    expect(fightRoachKing(state)!.x).toBe(ROACH_LIGHT.ball.x);
    state.lamps[0]!.restTicks = 500;
    expect(fightRoachKing(state)!.x).toBeCloseTo(head.x);
    boss.wary = true;
    expect(fightRoachKing(state)!.x).toBeCloseTo(boss.x);
  });

  test("it leaves the half of the field that he will whip", () => {
    const { state, boss } = atAttack(1, "whip");
    state.lamps[0]!.restTicks = 500;
    boss.side = 1;
    Object.assign(state.player, { x: 60, y: -260 });
    expect(fightRoachKing(state)!.x).toBeLessThan(-40);
  });

  test("it leaves the way of his bones, his potatoes and his steam", () => {
    for (const danger of ["bone", "potato", "steam"] as const) {
      const { state, boss } = strutting(1);
      state.lamps[0]!.restTicks = 500;
      const { player } = state;
      Object.assign(player, { x: 0, y: -270 });
      if (danger === "bone") {
        throwBone(boss, { x: 0, y: 0 }, player, 1);
        boss.bones[0]!.ticks = 100;
        Object.assign(player, bonePlace(boss.bones[0]!, 1));
      } else if (danger === "potato") throwPotato(boss, { x: 0, y: -100 }, player);
      else {
        openValve(boss, 2, []);
        boss.jets[0]!.ticks = 100;
      }
      const want = fightRoachKing(state)!;
      expect(Math.hypot(want.x - player.x, want.y - player.y)).toBeGreaterThan(30);
    }
  });
});
