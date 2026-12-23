import { describe, expect, it } from "vitest";
import { FOREST_FORMS, SUNFLOWER_FORMS } from "./scenes.ts";
import { NO_SEEDHEADS, SEEDHEAD, seedheadsOf, withSeedheads } from "./seedheads.ts";
import { WAVES } from "./waves.ts";
import { PINWHEEL, PINWHEEL_KINDS, PINWHEEL_POLLEN } from "./pinwheel.ts";
import { ENEMY_KINDS, type EnemyKindName } from "./enemies.ts";
import { GROUP_OF } from "./waves.ts";

describe("the ripe heads of the sunflower field", () => {
  it("has heads in each form with plain waves, and none in the gale and in the arena of the boss", () => {
    const without = SUNFLOWER_FORMS.filter((form) => seedheadsOf("sunflowers", form) === undefined);
    expect([...without].sort()).toEqual(["gale", "sunset"]);
    const firsts = SUNFLOWER_FORMS.flatMap((form) => seedheadsOf("sunflowers", form)?.first ?? []);
    expect(firsts).toHaveLength(SUNFLOWER_FORMS.length - 2);
    for (const first of firsts) expect(SEEDHEAD.lanes[first]).toBeDefined();
    expect(seedheadsOf("sunflowers", null)).toBeUndefined();
    expect(seedheadsOf("greenhouse", "tomatoes")).toBeUndefined();
  });

  it("has half as many heads at two places of the forest, and they are the clocks of dandelions", () => {
    const plans = FOREST_FORMS.flatMap((form) => seedheadsOf("forest", form) ?? []);
    expect(plans).toHaveLength(2);
    for (const plan of plans) {
      expect(plan).toMatchObject({ look: "dandelion", gap: SEEDHEAD.gap * 2 });
    }
    // The sunflower field has a form with the same name: there, the heads stay sunflowers.
    expect(seedheadsOf("sunflowers", "edge")?.look).toBeUndefined();
    expect(seedheadsOf("picnic", "lawn")).toBeUndefined();
  });

  it("gives the heads to a plain wave only, and a wave can bring its own plan", () => {
    const wave = WAVES.ants;
    expect(withSeedheads(wave, "sunflowers", "edge", true)).toEqual({
      ...wave,
      seedheads: { first: 0 },
    });
    expect(withSeedheads(wave, "sunflowers", "edge", false)).toBe(wave);
    expect(withSeedheads(wave, "sunflowers", undefined, true)).toBe(wave);
    const without = { ...wave, seedheads: NO_SEEDHEADS };
    expect(withSeedheads(without, "sunflowers", "edge", true)).toBe(without);
  });
});

describe("the crowds of the pinwheel", () => {
  it("come in the order of their times, and all their kinds are in the list", () => {
    const times = PINWHEEL.crowds.map(({ at }) => at);
    expect(times).toEqual(times.toSorted((one, other) => one - other));
    const groups = new Set(PINWHEEL.crowds.flatMap(({ wave }) => Object.keys(wave)));
    const kinds: readonly EnemyKindName[] = PINWHEEL_KINDS;
    expect([...groups].sort()).toEqual(kinds.map((kind) => GROUP_OF[kind]).sort());
    expect(ENEMY_KINDS).toEqual(expect.arrayContaining([...kinds]));
  });

  it("gives about 100 grains", () => {
    expect(PINWHEEL_POLLEN).toBeGreaterThanOrEqual(95);
    expect(PINWHEEL_POLLEN).toBeLessThanOrEqual(120);
  });
});
