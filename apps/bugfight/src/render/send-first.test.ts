import { BufferAttribute } from "three";
import { describe, expect, it } from "vitest";
import { sendFirst } from "./send-first.ts";

describe("sending the first items", () => {
  it("sends only these items, and only the ones of the last call", () => {
    const places = new BufferAttribute(new Float32Array(30), 3);
    sendFirst(places, 7);
    sendFirst(places, 4);
    expect(places.version).toBe(2);
    expect(places.updateRanges).toEqual([{ start: 0, count: 12 }]);
    sendFirst(places, 99);
    expect(places.updateRanges).toEqual([{ start: 0, count: 30 }]);
  });

  it("sends nothing without an item", () => {
    const places = new BufferAttribute(new Float32Array(30), 3);
    sendFirst(places, 0);
    expect(places.version).toBe(0);
    expect(places.updateRanges).toEqual([]);
  });
});
