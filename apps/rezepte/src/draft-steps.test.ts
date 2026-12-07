import { describe, expect, it } from "vitest";
import { addStep, emptyStep, removeStep, setStepText } from "./draft-steps.ts";

const steps = [
  { id: "a", text: "Würfeln." },
  { id: "b", text: "Braten." },
  { id: "c", text: "Würzen." },
];

const ids = (list: readonly { id: string }[]) => list.map((step) => step.id);

describe("emptyStep", () => {
  it("has no text and a new ID", () => {
    expect(emptyStep().text).toBe("");
    expect(emptyStep().id).not.toBe(emptyStep().id);
  });
});

describe("addStep", () => {
  it("adds an empty step after a step and focuses it", () => {
    const result = addStep(steps, "a");
    expect(result.steps).toHaveLength(4);
    expect(result.steps[1]).toEqual({ id: result.focusId, text: "" });
    expect(ids(result.steps)).toEqual(["a", result.focusId, "b", "c"]);
  });

  it("adds a step at the end", () => {
    const result = addStep(steps, null);
    expect(ids(result.steps)).toEqual(["a", "b", "c", result.focusId]);
  });
});

describe("setStepText", () => {
  it("changes the text and keeps the focus", () => {
    expect(setStepText(steps, "b", "Kurz braten.")).toEqual({
      steps: [steps[0], { id: "b", text: "Kurz braten." }, steps[2]],
      focusId: "b",
    });
  });

  it("keeps the spaces while the user types", () => {
    expect(setStepText(steps, "b", "Kurz ").steps[1]?.text).toBe("Kurz ");
  });

  it("makes one step per line of a pasted text and focuses the last one", () => {
    const result = setStepText(steps, "b", "Anbraten. \n\n  Ablöschen.\r\nKöcheln.");
    expect(result.steps.map((step) => step.text)).toEqual([
      "Würfeln.",
      "Anbraten.",
      "Ablöschen.",
      "Köcheln.",
      "Würzen.",
    ]);
    expect(result.steps[1]?.id).toBe("b");
    expect(result.focusId).toBe(result.steps[3]?.id);
  });

  it("adds an empty step for a line break at the end (Enter on a phone keyboard)", () => {
    const result = setStepText(steps, "b", "Braten.\n");
    expect(result.steps.map((step) => step.text)).toEqual(["Würfeln.", "Braten.", "", "Würzen."]);
    expect(result.focusId).toBe(result.steps[2]?.id);
  });
});

describe("removeStep", () => {
  it("removes a step and focuses the step before it", () => {
    expect(removeStep(steps, "b")).toEqual({ steps: [steps[0], steps[2]], focusId: "a" });
  });

  it("focuses the next step after the first step goes away", () => {
    expect(removeStep(steps, "a").focusId).toBe("b");
  });

  it("keeps one empty step", () => {
    expect(removeStep([{ id: "a", text: "Würfeln." }], "a")).toEqual({
      steps: [{ id: "a", text: "" }],
      focusId: "a",
    });
  });
});
