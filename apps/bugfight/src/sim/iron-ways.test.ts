import { describe, expect, it } from "vitest";
import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import {
  bankTo,
  brakesAt,
  directionTo,
  homeWay,
  rollOn,
  wheelPlace,
  wheelStart,
  wheelStep,
} from "./iron-ways.ts";

describe("the ways of the iron ball", () => {
  it("bounces off a wall as a ball of billiards", () => {
    const ball = { x: 690, y: 0, speedX: 700, speedY: -300 };
    expect(rollOn(ball, 0.1)).toBe(true);
    expect(ball).toMatchObject({ x: 700, speedX: -700, speedY: -300 });
    expect(rollOn(ball, 0.1)).toBe(false);
    ball.y = -345;
    expect(rollOn(ball, 0.1)).toBe(true);
    expect(ball).toMatchObject({ y: -350, speedY: 300 });
  });

  it("aims straight at a point, also when it is on it", () => {
    expect(directionTo({ x: 0, y: 0 }, { x: 0, y: -50 })).toEqual({ x: 0, y: -1 });
    expect(directionTo({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({ x: 0, y: -1 });
  });

  it.each([
    [100, 300],
    [-100, -250],
  ])("hits a point after one bounce: from %i to %i", (from, to) => {
    const way = bankTo({ x: from, y: 185 }, { x: to, y: -300 });
    const ball = { x: from, y: 185, speedX: way.x * 700, speedY: way.y * 700 };
    let least = Infinity;
    let bounces = 0;
    for (let tick = 0; tick < 300 && bounces < 2; tick++) {
      if (rollOn(ball, 1 / 120)) bounces += 1;
      if (bounces === 1) least = Math.min(least, Math.hypot(ball.x - to, ball.y + 300));
    }
    expect(least).toBeLessThan(20);
  });

  it("comes home in a curve: it starts with its speed and ends on its line", () => {
    const from = { x: 300, y: -350, speedX: 500, speedY: 500 };
    expect(homeWay(from, { x: 0, y: 185 }, 0)).toEqual({ x: 300, y: -350 });
    expect(homeWay(from, { x: 0, y: 185 }, 0.15).x).toBeGreaterThan(300);
    expect(homeWay(from, { x: 0, y: 185 }, 2)).toEqual({ x: 0, y: 185 });
  });
});

describe("the way of the wheel", () => {
  it("runs around the middle and spirals in and out again", () => {
    expect(wheelPlace(0, 0, 1).x).toBeCloseTo(BOSS.wheel.wide);
    const middle = wheelPlace(Math.PI / 2, BOSS.wheel.laps / 2, 1);
    expect(Math.hypot(middle.x, middle.y)).toBeGreaterThan(BOSS.wheel.high * BOSS.wheel.inner - 1);
    expect(Math.hypot(middle.x, middle.y)).toBeLessThan(BOSS.wheel.wide * 0.8);
  });

  it("brakes at its two ends", () => {
    expect(brakesAt(0, 0, 1)).toBe(true);
    expect(brakesAt(Math.PI / 2, 0, 1)).toBe(false);
    const speedAt = (start: number) => {
      const lap = wheelStep(start, 0, 1);
      const [from, to] = [wheelPlace(start, 0, 1), wheelPlace(start, lap, 1)];
      return Math.hypot(to.x - from.x, to.y - from.y) * 120;
    };
    expect(speedAt(Math.PI / 2)).toBeCloseTo(BOSS.wheel.speed, -1.5);
    expect(speedAt(0)).toBeLessThan(BOSS.wheel.speed * 0.5);
  });

  it("starts over the place where the ball lies", () => {
    expect(wheelPlace(wheelStart(200), 0, 1).x).toBeCloseTo(200);
    expect(wheelStart(5000)).toBeCloseTo(Math.acos(0.8));
  });
});
