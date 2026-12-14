import { expect, test } from "vitest";
import { HAZARDS, waveOfHazard } from "../content/campaign.ts";
import { WAVES } from "../content/waves.ts";
import { HAZARD_GROUPS, hazardOf } from "./hazards.ts";
import { createState } from "./state.ts";

test.each(HAZARDS.filter((hazard) => hazard !== "rain"))(
  "the hazard %s runs at its start, at the beginning of its way",
  (name) => {
    const state = createState(1, waveOfHazard(name));
    const hazard = hazardOf(state);
    expect(hazard?.running(state)).toBe(true);
    expect(hazard?.part(state)).toBeLessThan(0.05);
  },
);

test("each hazard has its own group, and a wave of enemies is no hazard", () => {
  expect(HAZARD_GROUPS).toHaveLength(HAZARDS.length);
  expect(hazardOf(createState(1, WAVES.ants))).toBeNull();
});
