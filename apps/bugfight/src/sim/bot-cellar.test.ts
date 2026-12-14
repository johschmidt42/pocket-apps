import { describe, expect, test } from "vitest";
import { CANDLES } from "../content/candles.ts";
import { floorOf } from "../content/mousetraps.ts";
import { bestStart, fightCellar } from "./bot-cellar.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Drop, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { cellPlace } from "./trap-chains.ts";

function run(state: GameState, seconds: number): void {
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) step(state, NO_INPUT);
}
function trapGame(...rows: string[]): GameState {
  const picture = { ...floorOf(...rows), hold: 30, during: [], after: [], rest: 1 };
  const state = createState(1, { mousetraps: { pictures: [picture, picture] } });
  run(state, 3.2);
  return state;
}
function candleGame(): GameState {
  const group = { moths: [], drafts: [], drops: [], chimes: [], gust: 90 };
  const state = createState(1, { candles: group, lamps: CANDLES.lamps });
  run(state, 3);
  return state;
}

describe("the bot at the mousetraps", () => {
  test("has no plan for other levels", () => {
    expect(fightCellar(createState(1))).toBeUndefined();
    expect(bestStart(createState(1))).toBeNull();
  });

  test("finds the trap with the longest chain, flies under it and fires there", () => {
    const state = trapGame(".. s6 .. s6 .. s6 .. s8");
    expect(bestStart(state)).toMatchObject({ count: 4, trap: cellPlace({ column: 1, row: 0 }) });
    const { x } = cellPlace({ column: 1, row: 0 });
    expect(fightCellar(state)).toMatchObject({ x, fire: false });
    state.player.x = x;
    expect(fightCellar(state)).toMatchObject({ fire: true });
  });

  test("waits for a lid that shows the wrong way", () => {
    const state = trapGame("s8 .. l2 .. s8");
    state.player.x = cellPlace({ column: 2, row: 0 }).x;
    expect(fightCellar(state)?.fire).toBe(false);
  });

  test("flies out of the way of a bait, and looks on while a chain runs", () => {
    const state = trapGame(".. .. .. .. s2");
    const bait: Drop = {
      ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: -760, radius: 15 },
      ...{ look: "cheese", thrown: { id: 1, length: 1, picture: 0, traps: 1, shot: true } },
    };
    state.drops = [bait];
    expect(Math.abs(fightCellar(state)?.x ?? 0)).toBeGreaterThan(40);
    state.drops = [{ ...bait, x: 600, prevX: 600 }];
    expect(fightCellar(state)).toMatchObject({ x: state.player.x, fire: false });
  });

  test("collects the pollen when the floor is clear", () => {
    const state = trapGame("s6");
    state.attacks.cricket.traps = [];
    state.loot = [];
    expect(fightCellar(state)).toMatchObject({ x: state.player.x, fire: false });
  });
});

describe("the bot at the candles", () => {
  test("follows a flame that comes by under a dead wick, and fires through it", () => {
    const state = candleGame();
    const { candles } = state.attacks.hawkmoth;
    const low = candles.toSorted((one, other) => one.y - other.y)[0];
    const above = candles.filter((one) => one !== low);
    for (const candle of above) candle.flame = 0;
    const high = above.toSorted(
      (one, other) => Math.abs(one.x - (low?.x ?? 0)) - Math.abs(other.x - (low?.x ?? 0)),
    )[0];
    if (high !== undefined) high.x = low?.x ?? 0;
    state.player.x = low?.x ?? 0;
    expect(fightCellar(state)).toMatchObject({ x: low?.x, fire: true });
  });

  test("stands in front of the crack of a draft", () => {
    const state = candleGame();
    state.attacks.hawkmoth.drafts = [{ id: 1, side: 1, y: 95, ticks: 0 }];
    expect(fightCellar(state)).toMatchObject({ x: 670, y: 95 });
  });

  test("goes to a drop, but not under one that falls on it", () => {
    const state = candleGame();
    const drop = { id: 1, x: 300, y: 100, ticks: 0, hitPoints: 70 };
    state.attacks.hawkmoth.drops = [drop];
    expect(fightCellar(state)).toMatchObject({ x: 300 });
    const { x, y } = state.player;
    state.attacks.hawkmoth.drops = [{ ...drop, x, y, ticks: 200 }];
    const plan = fightCellar(state);
    expect(Math.hypot((plan?.x ?? 0) - x, (plan?.y ?? 0) - y)).toBeGreaterThan(40);
  });
});
