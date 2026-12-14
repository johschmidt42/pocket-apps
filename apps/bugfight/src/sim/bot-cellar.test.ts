import { describe, expect, test } from "vitest";
import { CANDLES } from "../content/candles.ts";
import { fightCellar } from "./bot-cellar.ts";
import { addCricket } from "./crickets.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { dropPollen } from "./loot.ts";
import { addPaw } from "./mouse-paw.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { laidTraps } from "./trap-testing.ts";
import { cellPlace } from "./trap-ways.ts";
import { addTrap } from "./traps.ts";

function run(state: GameState, seconds: number): void {
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) step(state, NO_INPUT);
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
  });

  test("flies under the nearest trap and fires at it", () => {
    const state = laidTraps([".. .. .. .. .. .. s8"]);
    Object.assign(state.player, { x: 100, y: -300 });
    const { x } = cellPlace({ column: 6, row: 0 });
    expect(fightCellar(state)).toMatchObject({ x, fire: false });
    state.player.x = x;
    expect(fightCellar(state)).toMatchObject({ x, fire: true });
  });

  test("flies out of the way of a bait, a cricket, a trap that hops, and the paw", () => {
    const state = laidTraps([".."]);
    Object.assign(state.player, { x: 0, y: -200 });
    const stays = () => {
      const plan = fightCellar(state);
      return Math.hypot((plan?.x ?? 0) - 0, (plan?.y ?? 0) + 200) < 40;
    };
    const { cricket: floor } = state.attacks;
    const bait = { x: 0, y: -60, prevX: 0, prevY: -60, speedX: 0, speedY: -470, radius: 15 };
    state.drops = [{ ...bait, look: "cheese", bounces: 1 }];
    expect(stays()).toBe(false);
    state.drops = [];
    addCricket(state, { x: 0, y: -100 }, -Math.PI / 2, 0);
    expect(stays()).toBe(false);
    state.enemies = [];
    const trap = addTrap(state, { kind: "single", toward: 2, awake: true }, { x: 0, y: -90 }, null);
    Object.assign(trap, { phase: "hopping", toY: -200 });
    expect(stays()).toBe(false);
    floor.traps = [];
    floor.paws = [
      {
        ...{ id: 1, x: 0, y: -200, prevX: 0, prevY: -200, aim: "seven", turn: 0 },
        ...{ follow: 1, lock: 1, phase: "lock", ticks: 0 },
      },
    ];
    expect(stays()).toBe(false);
  });

  test("leads the paw onto the giant trap while its shadow follows", () => {
    const state = laidTraps([".."]);
    addTrap(state, { kind: "giant", toward: 8, awake: false }, { x: 0, y: 130 }, null);
    addPaw(state, { aim: "seven", turn: 0, follow: 1, lock: 1 });
    expect(fightCellar(state)).toMatchObject({ x: 0, y: 50 });
  });

  test("collects the pollen near it, and waits low when the floor is clear", () => {
    const state = laidTraps([".."]);
    Object.assign(state.player, { x: 0, y: -200 });
    expect(fightCellar(state)).toMatchObject({ x: 0, fire: false });
    dropPollen(state, 120, -200, 1);
    expect(fightCellar(state)?.x).toBeCloseTo(120);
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
