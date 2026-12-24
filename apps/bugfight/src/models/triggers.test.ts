import { expect, it } from "vitest";
import { TRIGGER_PART_NAMES, triggerPose } from "./triggers.ts";

it("shows no trigger with the plain one, and only the own part with each way", () => {
  const hidden = { grow: 0 };
  expect(triggerPose({})).toEqual({
    [TRIGGER_PART_NAMES.rapid]: hidden,
    [TRIGGER_PART_NAMES.drawn]: hidden,
  });
  expect(triggerPose({ trigger: "rapid" })).toMatchObject({ [TRIGGER_PART_NAMES.drawn]: hidden });
  expect(triggerPose({ trigger: "rapid" })).not.toHaveProperty(TRIGGER_PART_NAMES.rapid);
  expect(triggerPose({ trigger: "drawn" })).toMatchObject({ [TRIGGER_PART_NAMES.rapid]: hidden });
});

it("turns the wheel of the rapid fire, and its core gets hot", () => {
  const pose = triggerPose({ trigger: "rapid", triggerPull: 1, triggerTurn: 2 });
  expect(pose["trigger-wheel"]).toEqual({ turn: [0, 0, -2] });
  expect(pose["trigger-heat"]).toEqual({ grow: 1 });
  expect(pose["trigger-hottest"]).toEqual({ grow: 1 });
  expect(triggerPose({ trigger: "rapid" })["trigger-heat"]).toEqual({ grow: 0 });
});

it("draws the hammer back, and its pearl shines only when it is ready", () => {
  const at = (triggerPull: number) => triggerPose({ trigger: "drawn", triggerPull });
  const backOf = (pull: number) => at(pull)["trigger-hammer"]?.move?.[1] ?? 0;
  expect(backOf(1)).toBeLessThan(backOf(0.5));
  expect(backOf(0.5)).toBeLessThan(backOf(0));
  expect(at(0.9)["trigger-ready"]).toEqual({ grow: 0 });
  expect(at(1)["trigger-ready"]).toEqual({ grow: 1 });
});
