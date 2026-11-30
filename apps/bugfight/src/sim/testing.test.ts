import { expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState } from "./state.ts";
import { runUntil } from "./testing.ts";

test("runUntil runs the sim until the end is reached, and fails after the time", () => {
  const state = createState(1, WAVES.ants);
  runUntil(state, () => state.tick >= 10);
  expect(state.tick).toBe(10);
  expect(() => runUntil(state, () => false, 0.5)).toThrow("Not done after 0.5 seconds.");
});
