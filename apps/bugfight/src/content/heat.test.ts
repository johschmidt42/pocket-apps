import { describe, expect, test } from "vitest";
import { isOneOf } from "@pocket-apps/core/one-of";
import { createEnemies } from "../sim/enemies.ts";
import { FIELD } from "../sim/field.ts";
import { heatLength } from "../sim/heat.ts";
import { mostGuestGrains } from "./guests.ts";
import { HEAT, HEAT_GUESTS, HEAT_POLLEN } from "./heat.ts";

const { drops, guests, noon } = HEAT;

describe("the level of the midday heat", () => {
  test("is 60 to 85 seconds long, with its drops and its guests in the order of their times", () => {
    expect(heatLength(HEAT)).toBeGreaterThan(60);
    expect(heatLength(HEAT)).toBeLessThan(85);
    for (const list of [drops, guests]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual(times.toSorted((one, other) => one - other));
    }
  });

  test("the drops form on the glass in the field, and their spots are in the field too", () => {
    for (const { x, y = HEAT.drop.y } of drops) {
      expect(Math.abs(x)).toBeLessThan(FIELD.width / 2 - HEAT.drop.side);
      expect(y).toBeLessThan(FIELD.height / 2);
      expect(y - HEAT.lift).toBeGreaterThan(0);
    }
  });

  test("the noon comes in the last part, and more drops form after it", () => {
    expect(noon).toBeGreaterThan(heatLength(HEAT) * 0.5);
    const before = drops.filter(({ at }) => at < noon).length;
    const after = drops.filter(({ at }) => at >= noon).length;
    expect(after / (heatLength(HEAT) - noon)).toBeGreaterThan(before / noon);
  });

  test("a spot gets smaller as it gets hotter, and a burning spot is larger than Seven", () => {
    const { warm, hot, burning } = HEAT.spot;
    expect(warm).toBeGreaterThan(hot);
    expect(hot).toBeGreaterThan(burning);
    expect(burning * HEAT.scorchPart).toBeGreaterThan(40);
  });

  test("brings only the enemies of the cactus house, and gives about 100 grains of pollen", () => {
    for (const { wave } of guests)
      for (const enemy of createEnemies(wave, 1))
        expect(isOneOf(HEAT_GUESTS, enemy.kind)).toBe(true);
    expect(HEAT_POLLEN).toBe(
      drops.length * HEAT.pollen.drop + mostGuestGrains(guests) + HEAT.pollen.end,
    );
    expect(HEAT_POLLEN).toBeGreaterThanOrEqual(90);
    expect(HEAT_POLLEN).toBeLessThanOrEqual(110);
  });
});
