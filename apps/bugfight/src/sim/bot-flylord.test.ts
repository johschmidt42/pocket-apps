import { describe, expect, test } from "vitest";
import { CREAM_GLOB, FLYLORD } from "../content/flylord.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightFlylord } from "./bot-flylord.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { flylordOf } from "./flylord.ts";
import { createState, type Flylord } from "./state.ts";

const HOME = { x: 0, y: -200 };

/** A fight with Seven at his usual place, and the boss in this state. */
function fight(changes: Partial<Flylord>) {
  const state = createState(1, BOSS_WAVES.flylord);
  const boss = flylordOf(state)!;
  Object.assign(boss, { x: 0, y: 205, state: "hovering" }, changes);
  Object.assign(state.player, HOME);
  return { state, boss };
}

describe("the bot against the Lord of the Flies", () => {
  test("without him, and while no attack comes, the bot goes on as it wants", () => {
    expect(fightFlylord(createState(1, FIRST_WAVE), HOME)).toBeUndefined();
    expect(fightFlylord(fight({}).state, HOME)).toBeUndefined();
    // The mark of the belly flop still follows Seven.
    expect(
      fightFlylord(fight({ state: "squatting", markX: 0, markY: -200 }).state, HOME),
    ).toBeUndefined();
  });

  test("it leaves the mark of the belly flop; far from it, it goes on", () => {
    const { state } = fight({ state: "leaping", stateTicks: 90, markX: 0, markY: -200 });
    const place = fightFlylord(state, HOME)!;
    expect(Math.hypot(place.x, place.y + 200)).toBeGreaterThan(FLYLORD.flop.reach);
    state.player.x = 600;
    expect(fightFlylord(state, { x: 600, y: -200 })).toBeUndefined();
  });

  test.each(["tucking", "twitching"] as const)("it gets off his way (%s)", (now) => {
    const { state } = fight({ state: now, path: [{ x: 0, y: -330 }], fat: 0 });
    expect(Math.abs(fightFlylord(state, HOME)!.x)).toBeGreaterThan(FLYLORD.radius);
  });

  test("it leaves the place of a blob when the blob is on its way, and dodges the drops", () => {
    const { state, boss } = fight({});
    const glob = { fromX: 0, fromY: 150, toX: 0, toY: -200, ticks: 2 };
    boss.globs = [glob];
    expect(fightFlylord(state, HOME)).toBeUndefined();
    glob.ticks = ticksOf(CREAM_GLOB.flightSeconds * 0.5);
    const calm = fightFlylord(state, HOME)!;
    expect(Math.hypot(calm.x, calm.y + 200)).toBeGreaterThan(CREAM_GLOB.reach);
    const drop = { x: calm.x, y: calm.y, speedX: 0, speedY: 0, radius: 12 };
    state.drops.push({ ...drop, prevX: drop.x, prevY: drop.y });
    const other = fightFlylord(state, HOME)!;
    expect(Math.hypot(other.x - calm.x, other.y - calm.y)).toBeGreaterThan(40);
  });
});
