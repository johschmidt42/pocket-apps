import { describe, expect, it } from "vitest";
import { between } from "./between.ts";

describe("between", () => {
  const thing = { prevX: 10, prevY: -20, x: 30, y: 20 };

  it("gives the place one tick before at 0 and the place now at 1", () => {
    expect(between(thing, 0)).toEqual({ x: 10, y: -20 });
    expect(between(thing, 1)).toEqual({ x: 30, y: 20 });
  });

  it("gives a place on the way between them", () => {
    expect(between(thing, 0.25)).toEqual({ x: 15, y: -10 });
  });
});
