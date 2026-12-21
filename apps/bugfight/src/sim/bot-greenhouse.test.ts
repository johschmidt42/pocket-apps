import { describe, expect, test } from "vitest";
import { HEAT } from "../content/heat.ts";
import { POISON } from "../content/poison.ts";
import { fightGreenhouse } from "./bot-greenhouse.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { RoofDrop } from "./greenhouse-hazards-state.ts";
import { createState, type GameState } from "./state.ts";

const SPEED = 600;

function game(wave: GameState["wave"]): GameState {
  const state = createState(1, wave);
  state.player.x = 0;
  state.player.y = -270;
  return state;
}
const poisonGame = () => game({ poison: { puffs: POISON.puffs, guests: [] } });
const heatGame = () => game({ heat: { drops: HEAT.drops, guests: [], noon: HEAT.noon } });
const dropAt = (x: number, y: number, heat: RoofDrop["heat"]): RoofDrop => ({
  ...{
    id: 7,
    x,
    y,
    prevX: x,
    prevY: y,
    ticks: 0,
    hitPoints: HEAT.drop.hitPoints,
    stillTicks: 100,
    runTicks: 0,
  },
  ...{ fromX: x, fromY: y, toX: x, toY: y, heat, heatTicks: 0 },
});

describe("the bot in the greenhouse", () => {
  test("gets out of a cloud of poison", () => {
    const state = poisonGame();
    state.attacks.sprayer.clouds.push({
      ...{ id: 9, x: 10, y: -270, prevX: 10, prevY: -270, speedX: 0, speedY: 0 },
      ...{ ticks: 2 * TICKS_PER_SECOND, phase: 0 },
    });
    const wish = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(Math.hypot((wish?.x ?? 0) - 10, (wish?.y ?? 0) + 270)).toBeGreaterThan(40);
    expect(wish?.fire).toBeUndefined();
  });

  test("gets out of the way of a spray that a nozzle warns about", () => {
    const state = poisonGame();
    const [nozzle] = state.attacks.sprayer.nozzles;
    if (nozzle === undefined) throw new Error("No nozzle.");
    // The first spray of the level: a puff from the top rail at x -320, straight down.
    Object.assign(nozzle, { phase: "warning", ticks: POISON.warn * TICKS_PER_SECOND - 10, out: 1 });
    state.player.x = -320;
    state.player.y = 250;
    const wish = fightGreenhouse(state, { x: -320, y: 250 }, SPEED);
    expect(Math.abs((wish?.x ?? 0) + 320)).toBeGreaterThan(20);
  });

  test("stands under a drop whose spot comes down to it, and fires at it", () => {
    const state = heatGame();
    state.attacks.sun.drops.push(dropAt(300, 250, 2));
    const wish = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(wish?.x).toBeGreaterThan(20);
    expect(wish?.fire).toBeUndefined();
    state.player.x = 300;
    expect(fightGreenhouse(state, { x: 300, y: -270 }, SPEED)?.fire).toBe(true);
  });

  test("keeps out of a burning spot", () => {
    const state = heatGame();
    state.attacks.sun.drops.push(dropAt(0, -270 + HEAT.lift, 3));
    const wish = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(Math.hypot(wish?.x ?? 0, (wish?.y ?? 0) + 270)).toBeGreaterThan(40);
  });

  test("does nothing in another level", () => {
    expect(fightGreenhouse(createState(1, {}), { x: 0, y: 0 }, SPEED)).toBeUndefined();
  });
});
