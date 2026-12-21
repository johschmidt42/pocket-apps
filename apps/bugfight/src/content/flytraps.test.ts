import { expect, test } from "vitest";
import { FEEDING } from "./feeding.ts";
import { FLYTRAP, flytrapsOf, GREENHOUSE_FLYTRAPS, withFlytraps } from "./flytraps.ts";
import { GREENHOUSE_FORMS } from "./scenes.ts";

test("each form of the greenhouse with waves has its flytraps, and the glass dome and other places have none", () => {
  const withTraps = GREENHOUSE_FORMS.filter((form) => form !== "dome");
  expect(withTraps.map((form) => flytrapsOf(form))).toEqual(
    withTraps.map((form) => GREENHOUSE_FLYTRAPS[form]),
  );
  expect(flytrapsOf("dome")).toBeUndefined();
  expect(flytrapsOf("wine")).toBeUndefined();
  expect(flytrapsOf(null)).toBeUndefined();
  expect(flytrapsOf(undefined)).toBeUndefined();
});

test("a wave gets the traps of its form, but not in a boss fight, and it keeps its own ones", () => {
  expect(withFlytraps({}, "potting", false)).toEqual({ flytraps: GREENHOUSE_FLYTRAPS.potting });
  expect(withFlytraps({}, "potting", true)).toEqual({});
  expect(withFlytraps({}, "dome", false)).toEqual({});
  const own = { flytraps: FEEDING.traps };
  expect(withFlytraps(own, "potting", false)).toBe(own);
});

test("each form starts at its own lane, and a big trap is larger than a plain one", () => {
  const firsts = Object.values(GREENHOUSE_FLYTRAPS).map(({ first = 0 }) => first);
  expect(new Set(firsts).size).toBe(firsts.length);
  expect(FLYTRAP.sizes.big.jawRadius).toBeGreaterThan(FLYTRAP.sizes.plain.jawRadius);
  expect(FEEDING.traps.places).toHaveLength(6);
});
