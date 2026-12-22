import { describe, expect, it } from "vitest";
import { todayIso } from "./today.ts";

describe("todayIso", () => {
  it("gives the day in the time zone of the device", () => {
    expect(todayIso(new Date(2026, 2, 5, 23, 59))).toBe("2026-03-05");
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
