import { describe, expect, it } from "vitest";
import { digitsOnly, emptyDraft, fromDraft, isEmptyDraft, toDraft } from "./recipe-draft.ts";

const EMPTY_DRAFT = { ...emptyDraft(), steps: [] };
import type { Recipe } from "./schema.ts";

describe("isEmptyDraft", () => {
  it("is true only without any text and label", () => {
    expect(isEmptyDraft(emptyDraft())).toBe(true);
    expect(isEmptyDraft({ ...emptyDraft(), title: "  " })).toBe(true);
    expect(isEmptyDraft({ ...emptyDraft(), notes: "Mit Zitrone." })).toBe(false);
    expect(isEmptyDraft({ ...emptyDraft(), labels: ["vegan"] })).toBe(false);
    expect(isEmptyDraft({ ...emptyDraft(), steps: [{ id: "s1", text: "Kochen." }] })).toBe(false);
  });
});

describe("fromDraft", () => {
  it("reads all fields of the form", () => {
    const recipe = fromDraft(
      {
        title: "  Linsen   suppe ",
        servings: "4",
        minutes: "045",
        labels: ["vegan"],
        ingredients: "200 g rote Linsen\n\n  1 Zwiebel \n",
        steps: [
          { id: "s1", text: "Zwiebel würfeln." },
          { id: "s2", text: "   " },
          { id: "s3", text: "  Linsen kochen. " },
        ],
        notes: "  Mit Zitrone. ",
      },
      "r1",
      null,
    );

    expect(recipe).toMatchObject({
      id: "r1",
      title: "Linsen suppe",
      servings: 4,
      minutes: 45,
      labels: ["vegan"],
      ingredients: [
        { amount: 200, unit: "g", name: "rote Linsen" },
        { amount: 1, unit: null, name: "Zwiebel" },
      ],
      steps: [
        { id: "s1", text: "Zwiebel würfeln." },
        { id: "s3", text: "Linsen kochen." },
      ],
      notes: "Mit Zitrone.",
    });
    const ids = [...(recipe?.ingredients ?? []), ...(recipe?.steps ?? [])].map((item) => item.id);
    expect(new Set(ids).size).toBe(4);
  });

  it("keeps empty and zero numbers as not known", () => {
    const recipe = fromDraft(
      { ...EMPTY_DRAFT, title: "Tee", servings: "0", minutes: "" },
      "r1",
      null,
    );
    expect(recipe).toMatchObject({ servings: null, minutes: null, ingredients: [], steps: [] });
  });

  it("gives null without a title", () => {
    expect(fromDraft({ ...EMPTY_DRAFT, title: "   ", servings: "2" }, "r1", null)).toBeNull();
  });
});

describe("fromDraft with the recipe before the change", () => {
  it("keeps the IDs of unchanged lines, also of equal lines, and gives new lines new IDs", () => {
    const earlier = fromDraft(
      {
        ...EMPTY_DRAFT,
        title: "Tee",
        ingredients: "1 l Wasser\n2 TL Tee\n2 TL Tee",
        steps: [{ id: "s1", text: "Kochen." }],
      },
      "r1",
      null,
    );
    if (!earlier) throw new Error("No recipe");

    const changed = fromDraft(
      { ...toDraft(earlier), ingredients: "2 TL Tee\n1 Liter Wasser\n2 TL Tee\n1 Zitrone" },
      "r1",
      earlier,
    );

    const [water, tea, tea2] = earlier.ingredients;
    const ids = changed?.ingredients.map((item) => item.id) ?? [];
    // "1 Liter Wasser" reads as "1 l Wasser": the same line.
    expect(ids.slice(0, 3)).toEqual([tea?.id, water?.id, tea2?.id]);
    expect(new Set(ids).size).toBe(4);
    expect(changed?.steps[0]?.id).toBe(earlier.steps[0]?.id);
  });
});

describe("toDraft", () => {
  it("gives the form texts that fromDraft reads back", () => {
    const recipe: Recipe = {
      id: "r1",
      title: "Pfannkuchen",
      servings: 2,
      minutes: 20,
      labels: ["süß"],
      ingredients: [
        { id: "i1", amount: 250, unit: "ml", name: "Milch" },
        { id: "i2", amount: null, unit: null, name: "Salz" },
      ],
      steps: [{ id: "s1", text: "Alles verrühren." }],
      notes: "Dünn ausbacken.",
    };

    const draft = toDraft(recipe);

    expect(draft).toEqual({
      title: "Pfannkuchen",
      servings: "2",
      minutes: "20",
      labels: ["süß"],
      ingredients: "250 ml Milch\nSalz",
      steps: [{ id: "s1", text: "Alles verrühren." }],
      notes: "Dünn ausbacken.",
    });
    expect(fromDraft(draft, "r1", null)).toMatchObject({
      ...recipe,
      ingredients: recipe.ingredients.map(({ amount, unit, name }) => ({ amount, unit, name })),
    });
  });

  it("gives empty texts for unknown numbers, and one empty step", () => {
    const draft = toDraft({ ...fromDraft({ ...EMPTY_DRAFT, title: "Tee" }, "r1", null)! });
    expect({ ...draft, steps: [] }).toEqual({ ...EMPTY_DRAFT, title: "Tee" });
    expect(draft.steps).toEqual([{ id: draft.steps[0]?.id, text: "" }]);
  });
});

describe("emptyDraft", () => {
  it("has one empty step with a new ID each time", () => {
    const [first] = emptyDraft().steps;
    const [second] = emptyDraft().steps;
    expect(first?.text).toBe("");
    expect(first?.id).not.toBe(second?.id);
  });
});

describe("digitsOnly", () => {
  it("removes all characters that are not digits", () => {
    expect(digitsOnly("1a2,5 ")).toBe("125");
  });
});
