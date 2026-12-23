import { describe, expect, test } from "vitest";
import { BLACK_BIKER as BOSS } from "../content/blackbiker.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { bikerPostOf } from "./blackbiker-body.ts";
import { roundRoad } from "./blackbiker-roads.ts";
import { behindPost, fightBlackBiker } from "./bot-blackbiker.ts";
import { createState, type BikerBee, type BlackBiker } from "./state.ts";

const USUAL = { x: 0, y: -300 };

function fight(changes: Partial<BlackBiker>) {
  const state = createState(1, BOSS_WAVES.blackbiker);
  const boss = state.enemies.find((enemy): enemy is BlackBiker => enemy.kind === "blackbiker")!;
  Object.assign(boss, { x: 0, y: 205, aimX: 0, aimY: -1, state: "idling" }, changes);
  const post = bikerPostOf(state)!;
  Object.assign(post, { state: "lying", y: 45 });
  Object.assign(state.player, USUAL);
  return { state, boss, post };
}

/** A road straight down through Seven, and up again far at the right. */
const road = roundRoad(
  { x: 0, y: 205 },
  [
    { x: 0, y: -380, radius: 120 },
    { x: 650, y: -380, radius: 120 },
  ],
  { x: 650, y: 200 },
);

describe("the bot against the Black Biker", () => {
  test("it flies as usual without the boss and without a danger", () => {
    expect(fightBlackBiker(createState(1, FIRST_WAVE), USUAL)).toBeUndefined();
    expect(fightBlackBiker(fight({}).state, USUAL)).toBeUndefined();
  });

  test("it reads the dust only after a moment, then it leaves the road", () => {
    expect(fightBlackBiker(fight({ state: "revving", road }).state, USUAL)).toBeUndefined();
    const late = fightBlackBiker(fight({ state: "revving", stateTicks: 100, road }).state, USUAL);
    expect(Math.abs(late!.x)).toBeGreaterThan(60);
    const next = fight({ state: "racing", along: 0, road: road.slice(0, 5), nextRoad: road });
    expect(fightBlackBiker(next.state, USUAL)).toBeDefined();
  });

  test("while the ram aims, it goes behind the post; when the line is fixed without a post, it leaves the line", () => {
    const { state, boss, post } = fight({
      state: "aiming",
      x: -345,
      y: 300,
      markX: 0,
      markY: -300,
    });
    const cover = behindPost(state, boss);
    expect(cover!.y).toBeLessThan(post.y);
    expect(fightBlackBiker(state, USUAL)).toEqual(cover);
    state.enemies = [boss];
    expect(behindPost(state, boss)).toBeNull();
    Object.assign(boss, { x: 0, stateTicks: 125 });
    expect(Math.abs(fightBlackBiker(state, USUAL)!.x)).toBeGreaterThan(60);
    Object.assign(boss, { state: "ramming", toX: 0, toY: -350 });
    expect(Math.abs(fightBlackBiker(state, USUAL)!.x)).toBeGreaterThan(60);
  });

  test("it keeps off the sparks, off the gang, out of the splinters and in the field", () => {
    const { state } = fight({ state: "burning", embers: [{ x: 0, y: -300, ticks: 60 }] });
    const place = fightBlackBiker(state, USUAL)!;
    expect(Math.hypot(place.x, place.y + 300)).toBeGreaterThan(50);

    const gang = fight({});
    const bee = {
      ...{ kind: "bikerbee", id: 9, x: 0, y: 0, prevX: 0, prevY: 0, hitPoints: 100 },
      ...{ state: "aiming", stateTicks: 40, delayTicks: 0, gasTicks: 0, aimX: 0, aimY: -1 },
    } as BikerBee;
    gang.state.enemies.push(bee);
    expect(Math.abs(fightBlackBiker(gang.state, USUAL)!.x)).toBeGreaterThan(50);
    bee.state = "wheeling";
    expect(fightBlackBiker(gang.state, USUAL)).toBeUndefined();

    const rain = fight({});
    for (const x of [-20, 0, 20])
      rain.state.drops.push({
        ...{ id: 1, x, y: -265, prevX: x, prevY: -265, speedX: 0, speedY: -300 },
        ...{ radius: BOSS.race.sprayRadius },
      });
    expect(fightBlackBiker(rain.state, USUAL)).toBeDefined();
  });
});
