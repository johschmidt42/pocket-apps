import { describe, expect, it } from "vitest";
import {
  ADD_LINE_ID,
  checkDraft,
  DATE_ID,
  draftOfPurchase,
  draftSum,
  emptyDraft,
  emptyLine,
  STORE_ID,
  TOTAL_ID,
  type Draft,
} from "./draft.ts";
import { EDEKA, EDEKA_OCTOBER } from "./test-data.ts";

const noPhoto = () => null;

describe("the form of a purchase", () => {
  it("gives a saved purchase back without a change", () => {
    for (const purchase of [EDEKA, EDEKA_OCTOBER]) {
      const { id, file, ...fields } = purchase;
      expect(id).not.toBe("");
      const draft = draftOfPurchase(purchase);
      expect(draft.fileName).toBe(file?.originalName ?? null);
      expect(checkDraft(draft, noPhoto)).toEqual({
        kind: "ok",
        fields: { ...fields, store: fields.store.trim() },
      });
    }
  });

  it("adds up the lines, a wrong amount counts as 0", () => {
    const draft = draftOfPurchase(EDEKA);
    expect(draftSum(draft)).toBe(567);
    expect(draftSum({ ...draft, lines: [...draft.lines, emptyLine()] })).toBe(567);
  });

  it("names the first problem and its input", () => {
    const good = draftOfPurchase(EDEKA);
    const problem = (change: Partial<Draft>) => checkDraft({ ...good, ...change }, noPhoto);
    const line = { ...emptyLine(), id: "x", name: "Brot", amount: "2" };
    expect(checkDraft(emptyDraft("2026-12-22"), noPhoto)).toMatchObject({ fieldId: STORE_ID });
    expect(problem({ date: "" })).toMatchObject({ fieldId: DATE_ID });
    expect(problem({ total: "viel" })).toMatchObject({ fieldId: TOTAL_ID });
    expect(problem({ lines: [] })).toMatchObject({ fieldId: ADD_LINE_ID });
    expect(problem({ lines: [{ ...line, name: " " }] })).toMatchObject({
      message: "Position 1 hat keinen Namen.",
      fieldId: "line-x-name",
    });
    for (const quantity of ["", "0", "-1"]) {
      expect(problem({ lines: [{ ...line, quantity }] })).toMatchObject({
        message: "„Brot“ hat keine gültige Menge.",
        fieldId: "line-x-quantity",
      });
    }
    expect(problem({ lines: [{ ...line, amount: "" }] })).toMatchObject({
      message: "„Brot“ hat keinen gültigen Betrag.",
      fieldId: "line-x-amount",
    });
  });
});
