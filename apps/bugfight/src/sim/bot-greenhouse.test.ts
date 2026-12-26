import { describe, expect, test } from "vitest";
import { HEAT } from "../content/heat.ts";
import { POISON } from "../content/poison.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { fightGreenhouse } from "./bot-greenhouse.ts";
import type { RoofDrop } from "./greenhouse-hazards-state.ts";
import { createState, type GameState } from "./state.ts";

const SPEED = 600;

function game(wave: GameState["wave"]): GameState {
  const state = createState(1, wave);
  state.player.x = 0;
  state.player.y = -270;
  return state;
}
const poisonGame = () =>
  game({
    poison: { guests: POISON.guests, cans: [] },
    ants: { ...FIRST_ANTS, columns: 2, rows: 1 },
  });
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
  test("flies under the nearest pest that is not sick, and sprays it from there", () => {
    const state = poisonGame();
    const [near, far] = state.enemies;
    Object.assign(near!, { x: 300, y: 150, state: "formation" });
    Object.assign(far!, { x: -500, y: 150, state: "formation" });
    state.enemies = [near!, far!];
    const wish = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(wish?.x).toBeGreaterThan(20);
    expect(wish?.fire).toBe(false);
    Object.assign(state.player, { x: 300, y: -60 });
    expect(fightGreenhouse(state, { x: 0, y: -270 }, SPEED)?.fire).toBe(true);
    // The near one is sick: it goes to the far one, and does not waste its gas.
    state.attacks.sprayer.sick.push({ id: near!.id, ticks: 0, burstTicks: 50 });
    const next = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(next?.x).toBeLessThan(290);
    expect(next?.fire).toBe(false);
  });

  test("dodges a shot in the pest control", () => {
    const state = poisonGame();
    state.enemies = [];
    state.drops = [{ x: 0, y: -170, prevX: 0, prevY: -170, speedX: 0, speedY: -260, radius: 8 }];
    const wish = fightGreenhouse(state, { x: 0, y: -270 }, SPEED);
    expect(Math.hypot(wish?.x ?? 0, (wish?.y ?? 0) + 270)).toBeGreaterThan(15);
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
