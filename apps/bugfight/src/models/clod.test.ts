import { describe, expect, test } from "vitest";
import { clod, CLOD_PICTURES, fallTurn, RICH_PICTURE } from "./clod.ts";

describe("the turn of a fall", () => {
  test("each fall has its own start; about a third tumbles, each in its own direction and speed, the others rock", () => {
    const looks = Array.from({ length: 200 }, (_, index) => (index + 0.5) / 200);
    const turned = (look: number) => fallTurn(look, 2) - fallTurn(look, 0);
    const tumbling = looks.filter((look) => Math.abs(turned(look)) > 0.5);
    expect(tumbling.length / looks.length).toBeGreaterThan(0.25);
    expect(tumbling.length / looks.length).toBeLessThan(0.45);
    expect(tumbling.some((look) => turned(look) < 0)).toBe(true);
    expect(tumbling.some((look) => turned(look) > 0)).toBe(true);
    for (const look of tumbling) {
      expect(Math.abs(turned(look)) / 2).toBeGreaterThanOrEqual(0.6);
      expect(Math.abs(turned(look)) / 2).toBeLessThanOrEqual(3);
    }
    // The calm ones rock a little around their start.
    for (const look of looks.filter((one) => !tumbling.includes(one))) {
      for (const seconds of [0.3, 1, 1.7]) {
        expect(Math.abs(fallTurn(look, seconds) - look * Math.PI * 2)).toBeLessThanOrEqual(0.12);
      }
    }
    expect(fallTurn(0.2, 0)).not.toBe(fallTurn(0.7, 0));
  });
});

describe("the big clod", () => {
  test("shows only the picture of its earth", () => {
    const input = {
      time: 0,
      motion: "fall",
      motionTime: 0,
      lean: [0, 0] as [number, number],
      look: [0, 0] as [number, number],
      spots: 0,
    };
    for (const motion of ["fall", "hit", "death"]) {
      const { parts } = clod.pose({ ...input, motion, earth: RICH_PICTURE });
      CLOD_PICTURES.forEach((picture, index) => {
        const grow = parts[picture]?.grow;
        const size = Array.isArray(grow) ? grow[0] : grow;
        expect(size).toBe(index === RICH_PICTURE ? 1 : 0);
      });
    }
    expect(clod.pose(input).parts["earth-clod"]?.grow).toBe(1);
  });
});
