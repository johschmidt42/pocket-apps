import { describe, expect, test } from "vitest";
import { isOneOf } from "@pocket-apps/core/one-of";
import { createEnemies } from "../sim/enemies.ts";
import { FIELD } from "../sim/field.ts";
import { poisonLength } from "../sim/poison.ts";
import { mostGuestGrains } from "./guests.ts";
import { POISON, POISON_PESTS, POISON_POLLEN } from "./poison.ts";

const { puffs, guests } = POISON;

describe("the level of the pest control", () => {
  test("is 60 to 85 seconds long, with its sprays and its guests in the order of their times", () => {
    expect(poisonLength(POISON)).toBeGreaterThan(60);
    expect(poisonLength(POISON)).toBeLessThan(85);
    for (const list of [
      puffs.filter(({ hand }) => hand === 0),
      puffs.filter(({ hand }) => hand === 1),
      guests,
    ]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual(times.toSorted((one, other) => one - other));
    }
  });

  // A spray waits until its nozzle is there. After a sweep, the nozzle needs a moment more to change its rail: such a spray
  // comes at most 0.6 seconds late.
  test("gives each nozzle about the time to warn, to spray and to slide on before its next spray", () => {
    const { warn, sweep, burstGap, rail } = POISON;
    const sprayOf = (pattern: string) =>
      pattern === "sweep" ? sweep.seconds : pattern === "burst" ? burstGap * 2 : 0;
    for (const hand of [0, 1]) {
      const own = puffs.filter((puff) => puff.hand === hand);
      own.slice(1).forEach((puff, index) => {
        const before = own[index];
        if (before === undefined) throw new Error("No spray before.");
        const from = before.to ?? before.place;
        const slide =
          before.rail === puff.rail
            ? Math.abs(puff.place - from) / rail.speed
            : rail.outSeconds * 2;
        expect(puff.at - before.at).toBeGreaterThanOrEqual(
          warn + sprayOf(before.pattern) + slide - 0.6,
        );
      });
    }
  });

  test("sprays only from places on the rails in the field", () => {
    for (const { rail, place, pattern, to } of puffs) {
      const half = rail === "top" ? FIELD.width / 2 : FIELD.height / 2;
      for (const at of [place, to ?? place]) expect(Math.abs(at)).toBeLessThan(half);
      expect(to !== undefined).toBe(pattern === "sweep");
    }
  });

  test("the second sprayer comes only in the finale", () => {
    const second = puffs.filter(({ hand }) => hand === 1);
    expect(second.length).toBeGreaterThan(3);
    expect(Math.min(...second.map(({ at }) => at))).toBeGreaterThan(poisonLength(POISON) * 0.7);
  });

  test("brings only the pests that the poison kills, and gives about 100 grains of pollen", () => {
    for (const { wave } of guests)
      for (const enemy of createEnemies(wave, 1))
        expect(isOneOf(POISON_PESTS, enemy.kind)).toBe(true);
    expect(POISON_POLLEN).toBe(mostGuestGrains(guests) + POISON.pollen.end);
    expect(POISON_POLLEN).toBeGreaterThanOrEqual(90);
    expect(POISON_POLLEN).toBeLessThanOrEqual(110);
  });
});
