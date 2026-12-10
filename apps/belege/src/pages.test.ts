import { describe, expect, it } from "vitest";
import { editPage, GROUPS_PAGE, NEW_PAGE, pageOf } from "./pages.ts";

describe("pages", () => {
  it("reads each kind of page from the hash", () => {
    expect(pageOf(null)).toEqual({ kind: "main" });
    expect(pageOf(NEW_PAGE)).toEqual({ kind: "new" });
    expect(pageOf(GROUPS_PAGE)).toEqual({ kind: "groups" });
    expect(pageOf(editPage("r1"))).toEqual({ kind: "edit", receiptId: "r1" });
    expect(pageOf("r1")).toEqual({ kind: "receipt", receiptId: "r1" });
  });
});
