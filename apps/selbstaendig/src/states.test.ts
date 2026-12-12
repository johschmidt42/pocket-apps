import { describe, expect, it } from "vitest";
import { schema, type Business, type Fact } from "./schema.ts";
import {
  addEarlierState,
  changeStateDay,
  newestStateDay,
  removeEarlierState,
  startNewState,
  stateDayLimits,
} from "./states.ts";

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const OLD_OFFICE = {
  id: "s1",
  validFrom: "2023-12-05",
  facts: [fact("old-name", "Name", "Finanzamt Altstadt")],
};

const DATA: Business = {
  groups: [
    {
      id: "office",
      title: "Finanzamt",
      validFrom: "2026-10-27",
      facts: [
        fact("name", "Name", "Finanzamt Musterstadt", {
          note: "Zuständig seit dem Umzug",
          documents: [
            {
              id: "d1",
              title: "Schreiben",
              link: "https://www.finanzamt.bayern.de/",
              note: "",
              cloudFile: null,
            },
          ],
        }),
        fact("iban", "IBAN", "DE02120300000000202051"),
      ],
      earlier: [OLD_OFFICE],
    },
    { id: "bank", title: "Geschäftskonto", validFrom: null, facts: [], earlier: [] },
  ],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [fact("city", "Ort", "Köln")],
      earlier: [],
      contacts: [],
      documents: [],
    },
  ],
  platforms: [],
  projects: [],
  applications: [],
};

/** Gives "n1", "n2" and so on. */
function counter(): () => string {
  let count = 0;
  return () => {
    count += 1;
    return `n${String(count)}`;
  };
}

describe("states", () => {
  it("starts a new state: the facts of today become the newest earlier state", () => {
    const next = startNewState(DATA, "office", "s2", "2027-03-01", counter());
    const office = next.groups[0];

    expect(office?.validFrom).toBe("2027-03-01");
    expect(office?.facts).toEqual([fact("n1", "Name", ""), fact("n2", "IBAN", "")]);
    expect(office?.earlier).toEqual([
      { id: "s2", validFrom: "2026-10-27", facts: DATA.groups[0]?.facts },
      OLD_OFFICE,
    ]);
    expect(next.groups[1]).toEqual(DATA.groups[1]);
    expect(next.clients).toEqual(DATA.clients);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("starts a new state without a first day", () => {
    const next = startNewState(DATA, "bank", "s2", null, counter());

    expect(next.groups[1]).toMatchObject({
      validFrom: null,
      facts: [],
      earlier: [{ id: "s2", validFrom: null, facts: [] }],
    });
  });

  it("adds an empty earlier state as the oldest, with the labels of today", () => {
    const next = addEarlierState(DATA, "office", "s0", counter());

    expect(next.groups[0]?.earlier).toEqual([
      OLD_OFFICE,
      { id: "s0", validFrom: null, facts: [fact("n1", "Name", ""), fact("n2", "IBAN", "")] },
    ]);
    expect(next.groups[0]?.facts).toEqual(DATA.groups[0]?.facts);
    expect(next.groups[1]).toEqual(DATA.groups[1]);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("sets the first day of the state of today and of an earlier state", () => {
    expect(changeStateDay(DATA, "office", null).groups[0]).toMatchObject({
      validFrom: null,
      earlier: [{ validFrom: "2023-12-05" }],
    });
    expect(changeStateDay(DATA, "s1", "2024-01-01").groups[0]).toMatchObject({
      validFrom: "2026-10-27",
      earlier: [{ id: "s1", validFrom: "2024-01-01" }],
    });
    expect(changeStateDay(DATA, "nothing", "2024-01-01")).toEqual(DATA);
  });

  it("removes an earlier state", () => {
    const next = removeEarlierState(DATA, "s1");

    expect(next.groups[0]?.earlier).toEqual([]);
    expect(next.groups[0]?.facts).toEqual(DATA.groups[0]?.facts);
  });

  it("gives the days between which the first day of a state must lie", () => {
    const office = startNewState(DATA, "office", "s2", "2027-03-01", counter()).groups[0]!;

    // The states, the newest first: 2027-03-01 (today), 2026-10-27 (s2), 2023-12-05 (s1).
    expect(stateDayLimits(office, "office")).toEqual({ min: "2026-10-27", max: null });
    expect(stateDayLimits(office, "s2")).toEqual({ min: "2023-12-05", max: "2027-03-01" });
    expect(stateDayLimits(office, "s1")).toEqual({ min: null, max: "2026-10-27" });
  });

  it("skips a state without a day when it looks for a limit", () => {
    const office = {
      ...DATA.groups[0]!,
      validFrom: null,
      earlier: [
        { id: "a", validFrom: null, facts: [] },
        { id: "b", validFrom: "2024-01-01", facts: [] },
        { id: "c", validFrom: null, facts: [] },
        { id: "d", validFrom: "2020-01-01", facts: [] },
      ],
    };

    expect(stateDayLimits(office, "office")).toEqual({ min: "2024-01-01", max: null });
    expect(stateDayLimits(office, "c")).toEqual({ min: "2020-01-01", max: "2024-01-01" });
    expect(stateDayLimits(office, "a")).toEqual({ min: "2024-01-01", max: null });
    expect(newestStateDay(office)).toBe("2024-01-01");
    expect(newestStateDay(DATA.groups[0]!)).toBe("2026-10-27");
    expect(newestStateDay(DATA.groups[1]!)).toBeNull();
  });
});
