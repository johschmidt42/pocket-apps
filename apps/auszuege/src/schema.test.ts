import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema } from "./schema.ts";
import { JANUARY, SAVINGS, testData } from "./test-data.ts";

describe("schema", () => {
  it("is version 2 and starts empty", () => {
    expect(currentVersion(schema)).toBe(2);
    expect(schema.validate.parse(schema.initial())).toEqual({ accounts: [], statements: [] });
  });

  it("takes valid accounts and statements", () => {
    expect(schema.validate.safeParse(testData()).success).toBe(true);
  });

  it.each([{ to: "31.01.2024" }, { closingCents: 1.5 }, { bookings: [{}] }])(
    "refuses a statement with %o",
    (change) => {
      const data = { accounts: [SAVINGS], statements: [{ ...JANUARY, ...change }] };
      expect(schema.validate.safeParse(data).success).toBe(false);
    },
  );

  it.each([{ number: "DE02 1203" }, { kind: "bank" }, { bank: " " }])(
    "refuses an account with %o",
    (change) => {
      const data = { accounts: [{ ...SAVINGS, ...change }], statements: [] };
      expect(schema.validate.safeParse(data).success).toBe(false);
    },
  );
});
