import { describe, expect, it } from "vitest";
import { editPage, NEW_PAGE, pageOf } from "./pages.ts";

describe("pages", () => {
  it("reads the page from the hash", () => {
    expect(pageOf(null)).toEqual({ kind: "main" });
    expect(pageOf(NEW_PAGE)).toEqual({ kind: "new" });
    expect(pageOf(editPage("p1"))).toEqual({ kind: "edit", purchaseId: "p1" });
    expect(pageOf("p1")).toEqual({ kind: "purchase", purchaseId: "p1" });
  });
});
