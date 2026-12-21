import { describe, expect, it } from "vitest";
import { emptyDraft } from "./draft.ts";
import {
  buildInstructions,
  buildTitleInstructions,
  canSuggestTitle,
  draftFromAnswer,
  titleRequest,
  type AiAnswer,
} from "./receipt-ai.ts";
import { CAR, WORK } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "receipt",
  message: null,
  vendor: " Thalia ",
  date: "2026-03-15",
  total: 52.98,
  title: " Fachbuch ",
  items: [
    { text: " Fachbuch ", amount: 49.99, category: "fachliteratur", fits: true },
    { text: "Zahnbürste", amount: 2.99, category: "Hygiene", fits: false },
    { text: "Rabatt", amount: -5, category: null, fits: true },
  ],
};

describe("receipt AI", () => {
  it("names the group and its categories in the instructions", () => {
    const instructions = buildInstructions(WORK);
    expect(instructions).toContain('costs of the group "Werbungskosten"');
    expect(instructions).toContain("- Arbeitsmittel\n- Fachliteratur\n- Sonstiges");
  });

  it("fills the form with the answer, with Sonstiges for an unknown category", () => {
    const draft = { ...emptyDraft(WORK, "2026-12-10"), note: "Notiz" };
    const filled = draftFromAnswer(draft, ANSWER, WORK);
    expect(filled).toMatchObject({
      groupId: "g1",
      vendor: "Thalia",
      date: "2026-03-15",
      title: "Fachbuch",
      total: "52,98",
      note: "Notiz",
    });
    expect(
      filled.lines.map(({ checked, text, amount, categoryId }) => [
        checked,
        text,
        amount,
        categoryId,
      ]),
    ).toEqual([
      [true, "Fachbuch", "49,99", "c2"],
      [false, "Zahnbürste", "2,99", "c3"],
      [true, "Rabatt", "-5", "c3"],
    ]);
  });

  it("keeps the IDs of old lines with the same text, so that their photos stay", () => {
    const old = (id: string, text: string) => ({
      id,
      checked: true,
      text,
      amount: "1",
      categoryId: "c1",
    });
    const draft = {
      ...emptyDraft(WORK, "2026-12-10"),
      lines: [old("o1", "fachbuch"), old("o2", "Kabel"), old("o3", "Fachbuch")],
    };
    const answer = { ...ANSWER, items: [...ANSWER.items, ANSWER.items[0]!, ANSWER.items[0]!] };
    const ids = draftFromAnswer(draft, answer, WORK).lines.map((line) => line.id);
    expect(ids.slice(0, 1)).toEqual(["o1"]);
    expect(ids[3]).toBe("o3");
    // A third "Fachbuch" and the other lines get new IDs.
    expect(ids[4]).toMatch(/^[0-9a-f]{16}$/);
    expect(ids).not.toContain("o2");
  });

  it("keeps the fields that the AI left empty, and takes the last category without Sonstiges", () => {
    const draft = {
      ...emptyDraft(CAR, "2026-12-10"),
      vendor: "Aral",
      title: "Tanken",
      total: "70",
    };
    const empty: AiAnswer = {
      ...ANSWER,
      vendor: " ",
      date: "15.03.2026",
      total: null,
      title: null,
      items: [{ text: "Super", amount: 70, category: null, fits: true }],
    };
    expect(draftFromAnswer(draft, empty, CAR)).toMatchObject({
      vendor: "Aral",
      date: "2026-12-10",
      title: "Tanken",
      total: "70",
      lines: [{ categoryId: "a1" }],
    });
    expect(
      draftFromAnswer(draft, { ...empty, date: null }, { ...CAR, categories: [] }).lines[0]
        ?.categoryId,
    ).toBe("");
  });

  it("asks for a title in one format, with only the checked lines with a text", () => {
    expect(buildTitleInstructions(WORK)).toContain("It has no vendor, no date and no amount.");
    expect(buildInstructions(WORK)).toContain("It has no vendor, no date and no amount.");
    const lines = [
      { id: "a", checked: true, text: " Kabel ", amount: "5", categoryId: "c1" },
      { id: "b", checked: false, text: "Kaffee", amount: "3", categoryId: "c3" },
      { id: "c", checked: true, text: " ", amount: "1", categoryId: "c1" },
    ];
    const draft = { ...emptyDraft(WORK, "2026-12-10"), lines };
    expect(titleRequest(draft)).toBe("Positionen:\n- Kabel");
    expect(titleRequest({ ...draft, vendor: " Saturn " })).toBe(
      "Händler: Saturn\nPositionen:\n- Kabel",
    );
    expect(canSuggestTitle(draft)).toBe(true);
    expect(canSuggestTitle({ ...draft, lines: [lines[1]!, lines[2]!] })).toBe(false);
  });
});
