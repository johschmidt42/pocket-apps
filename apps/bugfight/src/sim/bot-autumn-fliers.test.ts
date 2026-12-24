import { describe, expect, test } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { fightAutumnFliers } from "./bot-autumn-fliers.ts";
import { createState, type GameState } from "./state.ts";

const WANT = { x: 0, y: -140 };
function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  state.player.y = -140;
  return state;
}
const place = (state: GameState, want = WANT) => fightAutumnFliers(state, want, 700)!;
const away = ({ x, y }: { x: number; y: number }) => Math.hypot(x - WANT.x, y - WANT.y);
const put = (state: GameState, index: number, parts: object) =>
  Object.assign(state.enemies[index]!, { stateTicks: 0, ...parts });

describe("the bot with the red admirals, the acorn weevils and the winter moths", () => {
  test("has nothing to do without them, and goes where it wants while none is there", () => {
    expect(fightAutumnFliers(game(WAVES.ants), WANT, 700)).toBeUndefined();
    expect(place(game(WAVES.admirals), { x: 90, y: -140 })).toMatchObject({ x: 90, fire: true });
  });

  test("gets away from a drop and from each kind that comes at it", () => {
    const state = game(WAVES.admirals);
    state.drops.push({
      ...{ x: 0, y: -40, prevX: 0, prevY: -40, speedX: 0, speedY: -340, radius: 8 },
    });
    expect(away(place(state))).toBeGreaterThan(20);
    state.drops = [];
    put(state, 0, { state: "whizzing", x: 0, y: 0, speedX: 0, speedY: -500 });
    expect(away(place(state))).toBeGreaterThan(20);
    put(state, 0, { state: "reeling", x: 0, y: -120, prevX: 0, prevY: -120 });
    expect(away(place(state))).toBeGreaterThan(20);
    const moths = game(WAVES.wintermoths);
    put(moths, 0, { state: "fluttering", x: 0, y: -120, prevX: 0, prevY: -118 });
    expect(away(place(moths))).toBeGreaterThan(20);
  });

  test("leaves the line of an acorn, the way of one that rolls, and the circle of a top", () => {
    const state = game(WAVES.acornweevils);
    const rider = { acorn: 100, x: 0, y: 60, aimX: 0, aimY: -1, speedX: 0, speedY: -600 };
    put(state, 0, { ...rider, state: "aiming", stateTicks: 30 });
    expect(away(place(state))).toBeGreaterThan(20);
    put(state, 0, { ...rider, state: "rolling" });
    expect(away(place(state))).toBeGreaterThan(20);
    put(state, 0, { acorn: 0, state: "spinning", tipX: 0, tipY: -90, angle: -1.5, x: 0, y: -148 });
    expect(away(place(state))).toBeGreaterThan(20);
    // One on its back hurts nobody, and it is a good target.
    put(state, 0, { acorn: 0, state: "fallen", x: 0, y: -120 });
    expect(away(place(state))).toBeLessThan(1);
  });

  test("flies under a weak enemy, a stuck snout, and a pair", () => {
    const state = game(WAVES.acornweevils);
    put(state, 0, { state: "stuck", acorn: 0, x: 200, y: 200 });
    put(state, 1, { state: "spinning", acorn: 0, x: -60, y: 200, tipX: -60, tipY: 240, angle: 0 });
    expect(place(state).x).toBeGreaterThan(100);
    put(state, 0, { state: "riding", acorn: 100, x: 200, y: 100 });
    put(state, 2, { state: "sitting", acorn: 0, x: 210, y: 300 });
    expect(place(state).x).toBeGreaterThan(100);
    const moths = game(WAVES.wintermoths);
    put(moths, 0, { state: "pairing", x: 200, y: 200 });
    put(moths, 1, { state: "fluttering", x: -80, y: 200 });
    put(moths, moths.enemies.length - 1, { state: "walking", x: -90, y: 200 });
    expect(place(moths).x).toBeGreaterThan(100);
  });

  test("breaks a star that is nearly full, and keeps away from one that glows", () => {
    const state = game(WAVES.wintermoths);
    const star = { id: 1, turn: 0, big: false, fuse: null };
    state.attacks.wintermoth.stars = [
      { ...star, x: 200, y: 100, prevX: 200, prevY: 100, age: 160 },
    ];
    expect(place(state).x).toBeGreaterThan(100);
    state.attacks.wintermoth.stars = [{ ...star, x: 0, y: -130, prevX: 0, prevY: -130, age: 235 }];
    expect(away(place(state))).toBeGreaterThan(20);
  });
});
