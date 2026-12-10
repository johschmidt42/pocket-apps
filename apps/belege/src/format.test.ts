import { describe, expect, it } from "vitest";
import { formatDay } from "./format.ts";

describe("formatDay", () => {
  it("writes a day the German way", () => {
    expect(formatDay("2026-03-05")).toBe("05.03.2026");
  });
});
