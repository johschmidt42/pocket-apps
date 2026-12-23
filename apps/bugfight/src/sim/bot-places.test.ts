import { describe, expect, it } from "vitest";
import { cheapest, placesAround } from "./bot-places.ts";

describe("the places of the bot", () => {
  it("are around a point, in each direction at each distance", () => {
    const places = placesAround({ x: 10, y: 20 }, 4, [5, 50]);
    expect(places).toHaveLength(8);
    expect(places[0]).toEqual({ x: 15, y: 20 });
    expect(places[1]).toEqual({ x: 60, y: 20 });
    expect(places[3]?.x).toBeCloseTo(10);
    expect(places[3]?.y).toBeCloseTo(70);
  });

  it("takes the place with the least cost, and the first one of two equal places", () => {
    const first = { x: 3, y: 0 };
    const costOf = ({ x }: { x: number }) => Math.abs(x);
    expect(cheapest(first, [{ x: -3, y: 9 }], costOf)).toBe(first);
    expect(
      cheapest(
        first,
        [
          { x: 5, y: 0 },
          { x: 1, y: 0 },
        ],
        costOf,
      ),
    ).toEqual({ x: 1, y: 0 });
  });
});
