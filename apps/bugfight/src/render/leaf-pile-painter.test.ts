import { describe, expect, test } from "vitest";
import { withLight } from "./leaf-pile-painter.ts";

describe("the light on a cut leaf", () => {
  test("makes a color darker or lighter, at most white", () => {
    expect(withLight("#6aa83d", 1)).toBe("rgb(106, 168, 61)");
    expect(withLight("#804020", 0.5)).toBe("rgb(64, 32, 16)");
    expect(withLight("#f08040", 1.5)).toBe("rgb(255, 192, 96)");
  });
});
