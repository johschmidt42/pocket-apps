import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema } from "./schema.ts";

const recipe = {
  id: "a",
  title: "Linsensuppe",
  servings: 4,
  minutes: 30,
  labels: ["vegan"],
  ingredients: [{ id: "i1", amount: 200, unit: "g", name: "rote Linsen" }],
  steps: [{ id: "s1", text: "Kochen." }],
  notes: "",
};

describe("rezepte schema", () => {
  it("has the app ID of the data file", () => {
    expect(schema.app).toBe("rezepte");
  });

  it("is at version 1", () => {
    // When you add a migration, update this test and add a test for the migration.
    expect(currentVersion(schema)).toBe(1);
  });

  it("starts with an empty list that is valid", () => {
    expect(schema.validate.parse(schema.initial())).toEqual({ recipes: [] });
  });

  it("accepts a full recipe and a recipe without numbers", () => {
    const empty = { ...recipe, servings: null, minutes: null, ingredients: [], steps: [] };
    expect(schema.validate.safeParse({ recipes: [recipe, empty] }).success).toBe(true);
  });

  it("rejects a recipe without a title", () => {
    expect(schema.validate.safeParse({ recipes: [{ ...recipe, title: "" }] }).success).toBe(false);
  });

  it("rejects a unit that is not German", () => {
    const cup = { ...recipe, ingredients: [{ id: "i1", amount: 1, unit: "cup", name: "Mehl" }] };
    expect(schema.validate.safeParse({ recipes: [cup] }).success).toBe(false);
  });
});
