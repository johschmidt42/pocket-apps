import { describe, expect, test } from "vitest";
import { PUFFBALL_POLLEN, PUFFBALLS, type PuffballGroup } from "../content/puffballs.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { arePuffballsComing, puffLength, windNow } from "./puffballs.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState, type Puffball } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A game with these puffballs and gusts. Seven waits at the bottom, at the left. */
function puffGame(group: Partial<PuffballGroup>): GameState {
  const state = createState(1, { puffballs: { balls: [], gusts: [], ...group } });
  state.player.x = -600;
  state.player.y = -350;
  return state;
}

const ballsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Puffball => enemy.kind === "puffball");

/** Runs the game until this time. */
const until = (state: GameState, seconds: number) =>
  runUntil(state, () => state.tick >= seconds * TICKS_PER_SECOND, 100);

/** A stone hits this puffball and kills it. */
function shoot(state: GameState, ball: Puffball) {
  ball.hitPoints = 1;
  state.seeds.push({
    x: ball.x,
    y: ball.y - 10,
    prevX: ball.x,
    prevY: ball.y - 10,
    speedX: 0,
    speedY: 100,
    radius: 7,
    damage: 8,
    kind: "stone",
    pierce: 0,
    hit: [],
    finale: false,
  });
}

describe("the puffballs", () => {
  test("come in the order of their times, for about a minute", () => {
    for (const list of [PUFFBALLS.balls, PUFFBALLS.gusts]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
    expect(puffLength(PUFFBALLS)).toBeGreaterThan(45);
    expect(puffLength(PUFFBALLS)).toBeLessThan(70);
  });

  test("a big one bursts into two middle ones, and these into two small ones with pollen", () => {
    const state = puffGame({ balls: [{ at: 0, x: 200, speedX: 0 }] });
    expect(lessonHint(state)).toBe("puffballs");
    until(state, 2);
    const [big] = ballsOf(state);
    shoot(state, big!);
    const events = [...step(state, NO_INPUT), ...step(state, NO_INPUT)];
    expect(events).toContainEqual(expect.objectContaining({ type: "puff-burst", size: "big" }));
    const middle = ballsOf(state);
    expect(middle.map(({ size }) => size)).toEqual(["middle", "middle"]);
    // They fly apart, to both sides of the line from Seven.
    expect(Math.sign(middle[0]!.speedX)).not.toBe(Math.sign(middle[1]!.speedX));
    until(state, 2.6);
    for (const ball of ballsOf(state)) shoot(state, ball);
    until(state, 2.8);
    expect(ballsOf(state).map(({ size }) => size)).toEqual(["small", "small", "small", "small"]);
    expect(state.loot).toEqual([]);
    until(state, 3.2);
    for (const ball of ballsOf(state)) shoot(state, ball);
    runUntil(state, () => state.over !== null, 1);
    expect(state.over).toBe("won");
    const grains = state.loot.filter((piece) => piece.kind === "pollen");
    expect(grains).toHaveLength(PUFFBALL_POLLEN);
  });

  test("a gust warns first, then it blows them to the side, the small ones more", () => {
    const state = puffGame({
      balls: [{ at: 0, x: 0, speedX: 0 }],
      gusts: [{ at: 2, side: 1 }],
    });
    const { warnSeconds, blowSeconds } = PUFFBALLS.gust;
    until(state, 2 - warnSeconds - 0.1);
    expect(windNow(state)).toBeNull();
    const events = until(state, 1.9);
    expect(events).toContainEqual({ type: "gust", side: 1 });
    expect(windNow(state)).toMatchObject({ side: 1, force: 0 });
    expect(ballsOf(state)[0]!.x).toBeCloseTo(0);
    until(state, 2 + blowSeconds / 2);
    expect(windNow(state)).toMatchObject({ warning: 1, force: 1 });
    until(state, 2 + blowSeconds + 0.1);
    expect(windNow(state)).toBeNull();
    expect(ballsOf(state)[0]!.x).toBeGreaterThan(60);
    expect(PUFFBALLS.gust.push.small).toBeGreaterThan(PUFFBALLS.gust.push.big);
  });

  test("bounce off the sides of the field, and leave it under the bottom edge with no pollen", () => {
    const state = puffGame({ balls: [{ at: 0, x: 700, speedX: 300 }] });
    until(state, 1);
    const [ball] = ballsOf(state);
    expect(ball!.speedX).toBeLessThan(0);
    expect(ball!.x).toBeLessThanOrEqual(FIELD.width / 2 - PUFFBALLS.sizes.big.radius);
    expect(arePuffballsComing(state)).toBe(false);
    runUntil(state, () => state.over !== null, 20);
    expect(state.over).toBe("won");
    expect(state.loot).toEqual([]);
  });

  test("one with an aim comes over Seven and costs him a spot", () => {
    const state = puffGame({ balls: [{ at: 0.5, aim: true }] });
    const { spots } = state.player;
    until(state, 0.6);
    expect(ballsOf(state)[0]!.x).toBe(-600);
    until(state, 5);
    expect(roundProgress(state)).toBeGreaterThan(0.4);
    runUntil(state, () => state.over !== null, 20);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("a small one touches only with its own small body", () => {
    const state = puffGame({ balls: [{ at: 0, x: 0, speedX: 0 }] });
    until(state, 1);
    const [ball] = ballsOf(state);
    Object.assign(ball!, { size: "small", speedX: 0, speedY: 0 });
    Object.assign(state.player, { x: ball!.x + 50, y: ball!.y });
    expect(step(state, NO_INPUT)).not.toContainEqual({ type: "player-hit" });
    state.player.x = ball!.x + 20;
    expect(step(state, NO_INPUT)).toContainEqual({ type: "player-hit" });
  });
});
