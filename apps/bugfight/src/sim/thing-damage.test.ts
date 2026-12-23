import { expect, test } from "vitest";
import { createState } from "./state.ts";
import { onThing } from "./thing-damage.ts";

test("a hit on a thing does more damage in a round with weaker enemies", () => {
  expect(onThing(createState(1), 10)).toBe(10);
  expect(onThing(createState(1, {}, { toughness: 0.5 }), 10)).toBe(20);
});
