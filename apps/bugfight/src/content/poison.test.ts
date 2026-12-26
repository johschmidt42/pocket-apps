import { describe, expect, test } from "vitest";
import { isOneOf } from "@pocket-apps/core/one-of";
import { createEnemies } from "../sim/enemies.ts";
import { FIELD } from "../sim/field.ts";
import { poisonLength } from "../sim/poison.ts";
import { mostGuestGrains } from "./guests.ts";
import { POISON, POISON_PESTS, POISON_POLLEN } from "./poison.ts";

const { guests, cans } = POISON;

describe("the level of the pest control", () => {
  test("is 60 to 85 seconds long, with its crowds and its cans in the order of their times", () => {
    expect(poisonLength(POISON)).toBeGreaterThan(60);
    expect(poisonLength(POISON)).toBeLessThan(85);
    for (const list of [guests, cans]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual(times.toSorted((one, other) => one - other));
    }
  });

  test("the cans come down in the field, with room for their swing", () => {
    for (const { x } of cans)
      expect(Math.abs(x) + POISON.can.sway + POISON.can.radius).toBeLessThan(FIELD.width / 2);
  });

  test("brings crowds of pests that get sick, more than 400 in all, and gives about 100 grains", () => {
    const pests = guests.flatMap(({ wave }) => createEnemies(wave, 1));
    for (const { kind } of pests) expect(isOneOf(POISON_PESTS, kind)).toBe(true);
    expect(pests.length).toBeGreaterThan(400);
    expect(POISON_POLLEN).toBe(mostGuestGrains(guests) + POISON.pollen.end);
    expect(POISON_POLLEN).toBeGreaterThanOrEqual(90);
    expect(POISON_POLLEN).toBeLessThanOrEqual(110);
  });
});
