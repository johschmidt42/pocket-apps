import { describe, expect, it } from "vitest";
import {
  checkDraft,
  checkedSum,
  draftOfReceipt,
  draftSchema,
  emptyDraft,
  moveDraft,
  sameField,
  type Draft,
} from "./draft.ts";
import { BOOK, CAR, MONITOR, WORK } from "./test-data.ts";

const GROUPS = [WORK, CAR];

function line(changes: Partial<Draft["lines"][number]> = {}) {
  return { id: "l1", checked: true, text: "Buch", amount: "12,50", categoryId: "c2", ...changes };
}

function draft(changes: Partial<Draft> = {}): Draft {
  return {
    ...emptyDraft(WORK, "2026-12-10"),
    title: "Buch",
    lines: [line()],
    ...changes,
  };
}

describe("draft", () => {
  it("starts empty, in a group, on a day", () => {
    const empty = emptyDraft(WORK, "2026-12-10");
    expect(empty).toMatchObject({ groupId: "g1", date: "2026-12-10", lines: [], fileName: null });
    expect(draftSchema.safeParse(empty).success).toBe(true);
  });

  it("makes the form of a saved receipt, with the skipped lines unchecked", () => {
    expect(draftOfReceipt(BOOK, GROUPS)).toEqual({
      groupId: "g1",
      date: "2026-03-15",
      vendor: "Thalia",
      title: "Fachbuch TypeScript",
      total: "52,98",
      note: "",
      lines: [
        { id: "i1", checked: true, text: "Fachbuch TypeScript", amount: "49,99", categoryId: "c2" },
        { id: "s1", checked: false, text: "Zahnbürste", amount: "2,99", categoryId: "c3" },
      ],
      fileName: "Rechnung.pdf",
    });
    expect(draftOfReceipt(MONITOR, GROUPS)).toMatchObject({ total: "", fileName: null });
    const noAmount = {
      ...BOOK,
      skipped: [{ id: "s1", text: "", amountCents: null, categoryId: "", photo: null }],
    };
    // A category that the group no longer has: the first category of the group.
    expect(draftOfReceipt(noAmount, GROUPS).lines[1]).toMatchObject({
      checked: false,
      amount: "",
      categoryId: "c1",
    });
    // Without its group, the form keeps the categories.
    expect(draftOfReceipt(noAmount, []).lines[1]?.categoryId).toBe("");
  });

  it("keeps the categories that the new group has, else takes its first one", () => {
    const moved = moveDraft(draft({ lines: [line(), line({ id: "l2", categoryId: "a1" })] }), CAR);
    expect(moved.groupId).toBe("g2");
    expect(moved.lines.map((item) => item.categoryId)).toEqual(["a1", "a1"]);
    expect(moveDraft(draft(), { ...CAR, categories: [] }).lines[0]?.categoryId).toBe("");
  });

  it("sums the checked lines, a wrong amount as 0", () => {
    const lines = [line(), line({ id: "l2", amount: "x" }), line({ id: "l3", checked: false })];
    expect(checkedSum(draft({ lines }))).toBe(1250);
  });

  it("gives the fields of a good form", () => {
    const check = checkDraft(
      draft({
        vendor: " Thalia ",
        title: " Buch ",
        total: "20",
        note: " für die Arbeit ",
        lines: [
          line({ text: " Buch " }),
          line({ id: "l2", checked: false, text: "" }),
          line({ id: "l3", checked: false, text: " Zahnbürste ", amount: "viel" }),
          line({ id: "l4", checked: false, text: " ", amount: " " }),
        ],
      }),
      GROUPS,
    );
    expect(check).toEqual({
      kind: "ok",
      fields: {
        groupId: "g1",
        date: "2026-12-10",
        vendor: "Thalia",
        title: "Buch",
        invoiceTotalCents: 2000,
        items: [{ id: "l1", text: "Buch", amountCents: 1250, categoryId: "c2", photo: null }],
        // The unchecked lines stay, without a check of their amount. An empty line goes.
        skipped: [
          { id: "l2", text: "", amountCents: 1250, categoryId: "c2", photo: null },
          { id: "l3", text: "Zahnbürste", amountCents: null, categoryId: "c2", photo: null },
        ],
        note: "für die Arbeit",
      },
    });
    // The photos come from the saved receipt, by the ID of the line.
    const photos = new Map([
      ["l1", "foto-1.jpg"],
      ["l3", "foto-3.jpg"],
    ]);
    const lines = [line(), line({ id: "l3", checked: false })];
    expect(checkDraft(draft({ lines }), GROUPS, (id) => photos.get(id) ?? null)).toMatchObject({
      fields: { items: [{ photo: "foto-1.jpg" }], skipped: [{ photo: "foto-3.jpg" }] },
    });
    expect(checkDraft(draft({ total: " " }), GROUPS)).toMatchObject({
      fields: { invoiceTotalCents: null },
    });
  });

  it("names the first problem of a form", () => {
    const message = (changes: Partial<Draft>) => {
      const check = checkDraft(draft(changes), GROUPS);
      return check.kind === "error" ? check.message : null;
    };
    expect(message({ groupId: "nope" })).toBe("Wähle eine Gruppe.");
    expect(message({ date: "" })).toBe("Gib das Datum der Zahlung ein.");
    expect(message({ title: " " })).toBe("Gib dem Beleg einen Titel.");
    expect(message({ total: "viel" })).toBe("Die Gesamtsumme ist kein Betrag.");
    expect(message({ lines: [line({ checked: false })] })).toBe(
      "Hake mindestens eine Position an.",
    );
    expect(message({ lines: [line({ text: " " })] })).toBe("Position 1 hat keinen Text.");
    expect(message({ lines: [line({ amount: "" })] })).toBe("„Buch“ hat keinen gültigen Betrag.");
    expect(message({ lines: [line({ categoryId: "a1" })] })).toBe(
      "Wähle eine Kategorie für „Buch“.",
    );
  });

  it("names the field of the first problem", () => {
    const field = (changes: Partial<Draft>) => {
      const check = checkDraft(draft(changes), GROUPS);
      return check.kind === "error" ? check.field : null;
    };
    expect(field({ groupId: "nope" })).toEqual({ kind: "group" });
    expect(field({ date: "" })).toEqual({ kind: "date" });
    expect(field({ title: " " })).toEqual({ kind: "title" });
    expect(field({ total: "viel" })).toEqual({ kind: "total" });
    expect(field({ lines: [] })).toEqual({ kind: "lines" });
    expect(field({ lines: [line({ text: "" })] })).toEqual({ kind: "text", lineId: "l1" });
    expect(field({ lines: [line({ amount: "x" })] })).toEqual({ kind: "amount", lineId: "l1" });
    expect(field({ lines: [line({ categoryId: "a1" })] })).toEqual({
      kind: "category",
      lineId: "l1",
    });
  });

  it("knows the same field", () => {
    expect(sameField({ kind: "title" }, { kind: "title" })).toBe(true);
    expect(sameField({ kind: "title" }, { kind: "date" })).toBe(false);
    expect(sameField({ kind: "text", lineId: "l1" }, { kind: "text", lineId: "l1" })).toBe(true);
    expect(sameField({ kind: "text", lineId: "l1" }, { kind: "text", lineId: "l2" })).toBe(false);
    expect(sameField({ kind: "text", lineId: "l1" }, { kind: "amount", lineId: "l1" })).toBe(false);
  });
});
