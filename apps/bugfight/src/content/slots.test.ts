import { expect, it } from "vitest";
import { gain, slotsSchema, wear, withPlace, type Slots } from "./slots.ts";
import { z } from "zod";

const EMPTY: Slots<string> = { owned: [], worn: [], places: 1 };

it("carries a new thing at once: with one place, it replaces the thing that he carried", () => {
  const one = gain(EMPTY, "a");
  expect(one).toEqual({ owned: ["a"], worn: ["a"], places: 1 });
  const two = gain(one, "b");
  expect(two).toEqual({ owned: ["a", "b"], worn: ["b"], places: 1 });
  expect(wear(two, "a")).toEqual({ ...two, worn: ["a"] });
  // A thing that he owns: he only carries it again.
  expect(gain(two, "a")).toEqual({ ...two, worn: ["a"] });
});

it("changes nothing for a thing that he does not own, or that he carries already", () => {
  const one = gain(EMPTY, "a");
  expect(wear(one, "b")).toBe(one);
  expect(wear(one, "a")).toBe(one);
});

it("carries one more thing with one more place, and the thing with the longest time goes first", () => {
  const two = withPlace(gain(gain(EMPTY, "a"), "b"));
  expect(two).toEqual({ owned: ["a", "b"], worn: ["b", "a"], places: 2 });
  expect(gain(two, "c").worn).toEqual(["a", "c"]);
  // With nothing more to carry, the place stays empty.
  expect(withPlace(EMPTY)).toEqual({ ...EMPTY, places: 2 });
});

it("checks the things in the data file", () => {
  const schema = slotsSchema(z.enum(["a", "b"]));
  expect(schema.safeParse({ owned: ["a"], worn: [], places: 1 }).success).toBe(true);
  expect(schema.safeParse({ owned: ["c"], worn: [], places: 1 }).success).toBe(false);
  expect(schema.safeParse({ owned: [], worn: [], places: 0 }).success).toBe(false);
});
