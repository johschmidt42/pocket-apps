import { describe, expect, it } from "vitest";
import { IRON_PLATES, IRON_WOODLOUSE as BOSS, ironPlatePlaces } from "./ironwoodlouse.ts";

const FLAT = { curl: 0, bend: 0, spread: 0 };

describe("the numbers of the Iron Woodlouse", () => {
  it("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const { attacks } of Object.values(BOSS.phases)) {
      const order: readonly string[] = attacks;
      order.forEach((attack, index) => {
        expect(attack).not.toBe(order[(index + 1) % order.length]);
      });
    }
  });

  it("each phase has its own idea", () => {
    const has = (attack: string) =>
      Object.values(BOSS.phases).map(({ attacks }) =>
        (attacks as readonly string[]).includes(attack),
      );
    expect(has("discs")).toEqual([false, true, true, false, true]);
    expect(has("call")).toEqual([false, false, false, true, false]);
    expect(has("wheel")).toEqual([false, false, false, false, true]);
  });
});

describe("the places of its plates", () => {
  it("lie in a row from the head to the tail, and the middle one is at its middle", () => {
    const places = ironPlatePlaces(FLAT);
    expect(places).toHaveLength(IRON_PLATES);
    expect(places.map(({ x }) => Math.round(x))).toEqual([123, 82, 41, 0, -41, -82, -123]);
    expect(places.every(({ y, angle }) => Math.abs(y) < 1e-9 && Math.abs(angle) < 1e-9)).toBe(true);
  });

  it("lie on a bow when it bends: its two ends go to the same side", () => {
    const places = ironPlatePlaces({ ...FLAT, bend: 1 });
    expect(places[0]!.y).toBeGreaterThan(25);
    expect(places[6]!.y).toBeCloseTo(places[0]!.y);
    expect(places[0]!.angle).toBeCloseTo(-places[6]!.angle);
  });

  it("are all at its middle in the ball, and far from each other in the wall", () => {
    for (const { x, radius } of ironPlatePlaces({ ...FLAT, curl: 1 })) {
      expect(x).toBeCloseTo(0);
      expect(radius).toBe(BOSS.radius);
    }
    const wall = ironPlatePlaces({ ...FLAT, spread: 1 });
    expect(wall[0]!.x - wall[1]!.x).toBeCloseTo(BOSS.wall.gap);
    expect(wall[3]!.radius).toBe(BOSS.wall.radius);
  });
});
