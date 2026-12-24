import { describe, expect, it } from "vitest";
import { AUTUMN_HUSKS, HUSK, husksOf, NO_HUSKS, withHusks } from "./husks.ts";
import { AUTUMN_FORMS } from "./scenes.ts";

describe("the plans of the chestnut husks", () => {
  it("are only in the forms of the autumn garden with waves", () => {
    const forms = AUTUMN_FORMS.filter((form) => husksOf("autumn", form) !== undefined);
    expect(forms.toSorted()).toEqual(Object.keys(AUTUMN_HUSKS).toSorted());
    expect(husksOf("autumn", "chestnuts")).toBeUndefined();
    expect(husksOf("autumn", undefined)).toBeUndefined();
    expect(husksOf("sunflowers", "edge")).toBeUndefined();
    expect(husksOf("autumn", "edge")).toBeUndefined();
  });

  it("start each form with another lane", () => {
    const firsts = Object.values(AUTUMN_HUSKS).map(({ first }) => first);
    expect(new Set(firsts).size).toBe(firsts.length);
    expect(Math.max(...firsts.map((first) => first ?? 0))).toBeLessThan(HUSK.lanes.length);
  });

  it("go to each wave that has no plan of its own, but not to a boss or a hazard", () => {
    const wave: { husks?: typeof NO_HUSKS } = {};
    expect(withHusks(wave, "autumn", "oak", true)).toEqual({ husks: AUTUMN_HUSKS.oak });
    expect(withHusks(wave, "autumn", "oak", false)).toBe(wave);
    expect(withHusks(wave, "autumn", null, true)).toBe(wave);
    const without = { husks: NO_HUSKS };
    expect(withHusks(without, "autumn", "oak", true)).toBe(without);
  });
});
