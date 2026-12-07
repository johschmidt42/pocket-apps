import { describe, expect, it } from "vitest";
import { aiAnswerSchema, buildInstructions, draftFromAnswer, type AiRecipe } from "./recipe-ai.ts";

const RECIPE: AiRecipe = {
  title: "  Rote   Linsensuppe ",
  servings: 4,
  minutes: 35,
  labels: ["Vegan", "suppe", "vegan"],
  ingredients: [
    { amount: 200, unit: "g", name: "rote Linsen" },
    { amount: 2, unit: "Prise", name: "Salz" },
    { amount: null, unit: null, name: "Pfeffer nach Geschmack" },
    { amount: 0, unit: "g", name: "Butter" },
    { amount: null, unit: "EL", name: "Öl" },
    { amount: null, unit: "Prise", name: "Zucker" },
    { amount: 1, unit: null, name: "   " },
  ],
  steps: ["Zwiebel würfeln.", "  ", " Linsen   kochen. "],
  notes: " Mit Zitrone servieren. ",
};

describe("draftFromAnswer", () => {
  it("makes the form of a new recipe and takes the spelling of known labels", () => {
    const draft = draftFromAnswer(RECIPE, ["vegan", "Suppe"]);

    expect(draft).toMatchObject({
      title: "Rote Linsensuppe",
      servings: "4",
      minutes: "35",
      labels: ["vegan", "Suppe"],
      ingredients:
        "200 g rote Linsen\n2 Prisen Salz\nPfeffer nach Geschmack\nButter\nÖl\nPrise Zucker",
      notes: "Mit Zitrone servieren.",
    });
    expect(draft.steps.map((step) => step.text)).toEqual(["Zwiebel würfeln.", "Linsen kochen."]);
    expect(new Set(draft.steps.map((step) => step.id)).size).toBe(2);
  });

  it("drops numbers that make no sense, and keeps one empty step without steps", () => {
    const draft = draftFromAnswer(
      { ...RECIPE, servings: 0, minutes: -5, steps: [], notes: null, labels: [] },
      [],
    );

    expect(draft).toMatchObject({ servings: "", minutes: "", notes: "", labels: [] });
    expect(draft.steps).toHaveLength(1);
    expect(draft.steps[0]?.text).toBe("");
  });

  it("keeps at most 3 labels", () => {
    const labels = ["vegan", "schnell", "Suppe", "scharf", "Winter"];
    expect(draftFromAnswer({ ...RECIPE, labels }, []).labels).toEqual([
      "vegan",
      "schnell",
      "Suppe",
    ]);
  });

  it("keeps a null number as not known", () => {
    expect(draftFromAnswer({ ...RECIPE, servings: null, minutes: null }, [])).toMatchObject({
      servings: "",
      minutes: "",
    });
  });
});

describe("buildInstructions", () => {
  it("names the German units and the labels of the user", () => {
    const text = buildInstructions(["vegan", "schnell"]);

    expect(text).toContain("g, kg, ml, l, EL, TL, Prise, Stück, Bund, Packung, Dose");
    expect(text).toContain("Prefer these labels of the user when they fit: vegan, schnell.");
    expect(text).toContain("2 Knoblauchzehen");
  });

  it("says when the user has no labels", () => {
    expect(buildInstructions([])).toContain("The user has no labels yet.");
  });
});

describe("aiAnswerSchema", () => {
  it("accepts a recipe and rejects a unit that is not German", () => {
    const answer = { status: "recipe", message: null, recipe: RECIPE };
    expect(aiAnswerSchema.safeParse(answer).success).toBe(true);

    const cup = { ...RECIPE, ingredients: [{ amount: 1, unit: "cup", name: "Mehl" }] };
    expect(aiAnswerSchema.safeParse({ ...answer, recipe: cup }).success).toBe(false);
  });
});
