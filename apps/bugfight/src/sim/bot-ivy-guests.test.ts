import { describe, expect, test } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { fightIvyGuests, huskToShoot } from "./bot-ivy-guests.ts";
import { moveHusks } from "./husks.ts";
import { createState, type GameState } from "./state.ts";

const WANT = { x: 0, y: -140 };
function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.y = -140;
  return state;
}
const place = (state: GameState) => fightIvyGuests(state, WANT, 700)!;
const away = ({ x, y }: { x: number; y: number }) => Math.hypot(x - WANT.x, y - WANT.y);

describe("the bot with the ivy bees and the crane flies", () => {
  test("has nothing to do without them", () => {
    expect(fightIvyGuests(game(WAVES.ants), WANT, 700)).toBeUndefined();
  });

  test("goes where it wants while nothing comes near", () => {
    expect(place(game(WAVES.ivybees))).toEqual({ ...WANT, fire: true });
  });

  test("gets away from a ball, a bee, a drop, and another enemy", () => {
    const state = game({ ...WAVES.ivybees, ants: WAVES.ants.ants! });
    const core = state.enemies.find((enemy) => enemy.kind === "ivybee" && enemy.core)!;
    const bee = state.enemies.find((enemy) => enemy.kind === "ivybee" && !enemy.core)!;
    const ant = state.enemies.find((enemy) => enemy.kind === "ant")!;
    const near = { x: 0, y: -110, prevX: 0, prevY: -108 };
    for (const [enemy, now] of [
      [core, "rolling"],
      [bee, "thrown"],
      [ant, "formation"],
    ] as const) {
      const before = { ...enemy };
      Object.assign(enemy, near, { state: now });
      expect(away(place(state))).toBeGreaterThan(20);
      Object.assign(enemy, before);
    }
    state.drops.push({ ...near, y: -60, prevY: -60, speedX: 0, speedY: -340, radius: 8 });
    expect(away(place(state))).toBeGreaterThan(20);
  });

  test("gets away from a crane fly and from a leg on the floor", () => {
    const state = game(WAVES.craneflies);
    const fly = state.enemies[0]!;
    const before = { ...fly };
    Object.assign(fly, { state: "dancing", x: 0, y: -120, prevX: 0, prevY: -120 });
    expect(away(place(state))).toBeGreaterThan(20);
    Object.assign(fly, before);
    state.shedLegs.push({
      ...{ id: 1, x: 0, y: -100, prevX: 0, prevY: -100, angle: 0, prevAngle: 0 },
      ...{ spin: 0, speedX: 0, bend: 1, ticks: 200 },
    });
    expect(away(place(state))).toBeGreaterThan(20);
  });
});

describe("the bot and the chestnut husks", () => {
  test("shoots the nearest closed husk when a crowd is there", () => {
    const state = game({ ...WAVES.ants, husks: { first: 0 } });
    expect(huskToShoot(state)).toBeNull();
    moveHusks(state, []);
    const [one, other] = state.husks;
    Object.assign(state.player, { x: 500, y: -300 });
    Object.assign(one!, { x: 695, y: 0 });
    Object.assign(other!, { x: 400, y: 100 });
    // No enemy is in the field yet.
    expect(huskToShoot(state)).toBeNull();
    for (const enemy of state.enemies) Object.assign(enemy, { state: "formation", y: 200 });
    expect(huskToShoot(state)).toEqual({ x: 400, y: 100 });
    other!.phase = "open";
    expect(huskToShoot(state)).toEqual({ x: 695, y: 0 });
    state.player.x = -700;
    expect(huskToShoot(state)?.x ?? 0).toBeLessThanOrEqual(0);
  });
});
