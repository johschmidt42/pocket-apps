import { describe, expect, it } from "vitest";
import { checkDraft, draftOfPurchase, emptyDraft } from "./draft.ts";
import { draftFromAnswer, type AiAnswer } from "./purchase-ai.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import { CATEGORIES } from "./schema.ts";
import { EDEKA } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "receipt",
  message: null,
  store: " Edeka ",
  branch: "Musterstr. 3, Würzburg",
  date: "2022-10-21",
  time: "18:09",
  total: 2.37,
  items: [
    {
      text: "G&G MOZZARELLA",
      name: "Mozzarella",
      quantity: 1,
      unit: "piece",
      amount: 0.89,
      category: "dairy",
      note: " Büffel oder Kuh? ",
    },
    {
      text: null,
      name: "Rabatt auf Mozzarella",
      quantity: 0,
      unit: "piece",
      amount: -0.1,
      category: "dairy",
      note: null,
    },
  ],
};

describe("the answer of the AI", () => {
  it("fills the form", () => {
    const check = checkDraft(draftFromAnswer(emptyDraft("2026-12-22"), ANSWER), () => null);
    expect(check).toMatchObject({
      kind: "ok",
      fields: {
        store: "Edeka",
        branch: "Musterstr. 3, Würzburg",
        date: "2022-10-21",
        time: "18:09",
        totalCents: 237,
        items: [
          { text: "G&G MOZZARELLA", name: "Mozzarella", amountCents: 89, note: "Büffel oder Kuh?" },
          { text: "", quantity: 1, amountCents: -10, note: "" },
        ],
      },
    });
  });

  it("keeps the fields that the AI left empty, but not the day", () => {
    const draft = draftOfPurchase(EDEKA);
    const empty = { ...ANSWER, store: null, branch: " ", date: "gestern", time: null, total: null };
    expect(draftFromAnswer(draft, empty)).toMatchObject({
      store: "Edeka",
      branch: EDEKA.branch,
      date: "",
      time: "19:26",
      total: "5,67",
    });
  });

  it("keeps the IDs of the lines with the same text, so that their photos stay", () => {
    const first = draftFromAnswer(emptyDraft("2026-12-22"), ANSWER);
    const again = draftFromAnswer(first, ANSWER);
    expect(again.lines.map((line) => line.id)).toEqual(first.lines.map((line) => line.id));
  });

  it("explains each category to the AI", () => {
    for (const category of CATEGORIES) expect(READ_INSTRUCTIONS).toContain(`- ${category}: `);
  });
});
