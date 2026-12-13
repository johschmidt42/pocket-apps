import { describe, expect, test } from "vitest";
import { beetleCount, pinCount, ROLLERS, type RollerGroup } from "../content/rollers.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { isBallComing, placeBehind, pushBall, rollPart } from "./rollers.ts";
import { createState, type GameState, type RollBall, type Roller } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A game with these balls. Seven waits at the bottom, at the left. */
function rollGame(group: Partial<RollerGroup>): GameState {
  const state = createState(1, { rollers: { balls: [], pins: null, ...group } });
  state.round.budget = 70;
  state.player.x = -700;
  state.player.y = -380;
  return state;
}

const ballsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is RollBall => enemy.kind === "rollball");
const beetlesOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Roller => enemy.kind === "roller");
const run = (state: GameState, seconds: number) => {
  const end = state.tick + seconds * TICKS_PER_SECOND;
  return runUntil(state, () => state.tick >= end, seconds + 1);
};
/** The first ball of the game. */
function firstBall(state: GameState): RollBall {
  const [ball] = ballsOf(state);
  if (ball === undefined) throw new Error("No ball.");
  return ball;
}
/** A stone hits the ball at its lower edge, `right` units right of its middle. */
function shootBall(state: GameState, ball: RollBall, right = 0) {
  const x = ball.x + right;
  const y = ball.y - ROLLERS.sizes[ball.size].radius;
  state.seeds.push({
    ...{ x, y, prevX: x, prevY: y - 5, speedX: 0, speedY: 1700 },
    ...{ radius: 7, damage: 12, kind: "piercer", pierce: 1, hit: [], finale: false },
  });
}

describe("the ball rollers", () => {
  test("come in the order of their times, in a level of about a minute", () => {
    const times = ROLLERS.balls.map(({ at }) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(ROLLERS.pins.at).toBeGreaterThan(times.at(-1) ?? 0);
    expect(ROLLERS.pins.at).toBeLessThan(60);
    expect(pinCount(ROLLERS.pins)).toBe(10);
    expect(beetleCount(ROLLERS)).toBe(35);
  });

  test("roll their ball down: a beetle walks behind it, with its head away from it, and the ball turns", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 100, to: 100 }] });
    expect(lessonHint(state)).toBe("rollers");
    run(state, 2);
    const ball = firstBall(state);
    const [beetle] = beetlesOf(state);
    const turn = ball.turn;
    expect(ball.y).toBeLessThan(FIELD.height / 2 - 100);
    expect(beetle).toMatchObject({ state: "pushing", ball: ball.id });
    const place = placeBehind(ball, 0);
    expect(Math.hypot((beetle?.x ?? 0) - place.x, (beetle?.y ?? 0) - place.y)).toBeLessThan(8);
    expect(beetle?.y).toBeGreaterThan(ball.y);
    expect(beetle?.aimY).toBeGreaterThan(0.9);
    run(state, 0.5);
    expect(ball.turn).not.toEqual(turn);
    expect(isBallComing(ball)).toBe(true);
    expect(rollPart(state)).toBeGreaterThan(0);
    run(state, 6);
    expect(state.over).toBe("won");
    expect(ballsOf(state)).toHaveLength(0);
  });

  test("a stone pushes a ball back up and away from its place, and never breaks it", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 100, to: 100 }] });
    run(state, 2);
    const ball = firstBall(state);
    const before = ball.speedY;
    shootBall(state, ball, -25);
    const events = step(state, NO_INPUT);
    expect(events.map(({ type }) => type)).toContain("ball-push");
    expect(ball.speedY).toBeGreaterThan(before);
    // The hit left of the middle pushes it to the right.
    expect(ball.speedX).toBeGreaterThan(10);
    expect(ball.hitPoints).toBe(1);
    // The stone does not fly on through it.
    expect(state.seeds).toHaveLength(0);
  });

  test("in its run from the top edge, a ball is hard to push. The pins wait for their last row", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 100, to: 100 }] });
    run(state, 0.1);
    const ball = firstBall(state);
    expect(ball.rushTo).toBe(ROLLERS.rush.line);
    const gain = () => {
      const before = ball.speedY;
      pushBall(ball, { x: ball.x, y: ball.y - 10 }, 10, []);
      return ball.speedY - before;
    };
    const rushed = gain();
    runUntil(state, () => ball.y < ROLLERS.rush.line, 5);
    step(state, NO_INPUT);
    expect(ball.rushTo).toBeNull();
    expect(rushed).toBeCloseTo(gain() * ROLLERS.rush.share, 5);
    const pins = rollGame({ pins: { at: 0, size: "small", rows: 4 } });
    runUntil(pins, () => ballsOf(pins).some((pin) => pin.rushTo === null), 10);
    const last = Math.max(...ballsOf(pins).map((pin) => pin.y));
    expect(last).toBeLessThan(FIELD.height / 2);
  });

  test("a heavy ball takes more stones, and a hit right in the middle pushes it up", () => {
    const state = rollGame({
      balls: [
        { at: 0, size: "small", x: -300, to: -300 },
        { at: 0, size: "big", x: 300, to: 300 },
      ],
    });
    run(state, 1.5);
    const [small, big] = ballsOf(state);
    if (small === undefined || big === undefined) throw new Error("No balls.");
    const before = [small.speedY, big.speedY];
    for (const ball of [small, big]) pushBall(ball, ball, 12, []);
    expect(small.speedY - (before[0] ?? 0)).toBeGreaterThan(3 * (big.speedY - (before[1] ?? 0)));
    expect(beetlesOf(state).filter((beetle) => beetle.ball === big.id)).toHaveLength(2);
  });

  test("a ball that rolls back runs over its beetle: it is out, and a chain gives more pollen", () => {
    const state = rollGame({
      balls: [0, 1].map((index) => ({ at: 0, size: "middle", x: 100, to: 100, lift: index * 190 })),
    });
    run(state, 2.4);
    const ball = firstBall(state);
    ball.speedY = 700;
    ball.struck = true;
    const events = run(state, 1.2);
    const bowled = events.filter((event) => event.type === "bowled");
    expect(bowled.map(({ chain }) => chain)).toEqual([1, 2]);
    expect(events.some(({ type }) => type === "ball-knock")).toBe(true);
    expect(state.dropped).toBe(5);
    const deaths = events.filter((event) => event.type === "enemy-died");
    expect(deaths[0]?.push?.y).toBeGreaterThan(300);
  });

  test("the pins of the finale come right over Seven, and a hard push on the first one makes a strike", () => {
    const state = rollGame({ pins: { ...ROLLERS.pins, at: 0 } });
    state.player.x = 60;
    run(state, 1.2);
    expect(ballsOf(state)).toHaveLength(10);
    const tip = ballsOf(state).toSorted((one, other) => one.y - other.y)[0];
    expect(tip?.x).toBeCloseTo(60);
    if (tip !== undefined) Object.assign(tip, { speedY: 900, struck: true });
    const events = run(state, 1);
    expect(events.some(({ type }) => type === "strike")).toBe(true);
    expect(lessonHint(state)).toBe("strike");
  });

  test("a beetle that lost its ball is startled, runs at Seven, and one shot gives one grain", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 100, to: 100 }] });
    run(state, 1.5);
    const ball = firstBall(state);
    Object.assign(ball, { x: 700, prevX: 700, speedX: 500, struck: true, y: -300, prevY: -300 });
    run(state, 0.1);
    const [beetle] = beetlesOf(state);
    expect(beetle).toMatchObject({ state: "startled", ball: null });
    run(state, 0.8);
    expect(beetle?.state).toBe("running");
    if (beetle === undefined) return;
    beetle.hitPoints = 1;
    state.seeds.push({
      ...{ x: beetle.x, y: beetle.y - 10, prevX: beetle.x, prevY: beetle.y - 10 },
      ...{ speedX: 0, speedY: 100, radius: 7, damage: 8, kind: "stone", pierce: 0, hit: [] },
      finale: false,
    });
    const events = step(state, NO_INPUT);
    expect(events.some((event) => event.type === "enemy-died" && event.kind === "roller")).toBe(
      true,
    );
    expect(state.dropped).toBe(1);
  });

  test("a beetle without its ball fetches a free one near to it, one time", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 100, to: 100 }] });
    run(state, 1.2);
    const ball = firstBall(state);
    Object.assign(ball, { x: 320, prevX: 320, struck: true });
    run(state, 0.1);
    const [beetle] = beetlesOf(state);
    expect(beetle?.state).toBe("startled");
    run(state, 0.5);
    expect(beetle).toMatchObject({ state: "pushing", ball: ball.id, fetched: true });
    expect(ball.to).toBeNull();
  });

  test("balls come out of the sides in a curve to Seven, and cost him one spot: then they roll off", () => {
    const state = rollGame({
      balls: [{ at: 0, size: "small", side: -1, y: -200, to: "seven" }],
    });
    state.player.x = 0;
    state.player.y = -300;
    const events = run(state, 4);
    expect(events.filter(({ type }) => type === "player-hit")).toHaveLength(1);
  });

  test("a ball bounces off the side of the field, and it is gone under the bottom edge", () => {
    const state = rollGame({ balls: [{ at: 0, size: "middle", x: 600, to: 600 }] });
    run(state, 1.5);
    const ball = firstBall(state);
    ball.speedX = 600;
    run(state, 0.4);
    expect(ball.speedX).toBeLessThan(0);
    Object.assign(ball, { y: -FIELD.height / 2 - 100, prevY: -FIELD.height / 2 - 100 });
    step(state, NO_INPUT);
    expect(ballsOf(state)).toHaveLength(0);
  });
});
