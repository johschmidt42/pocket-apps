import { expect, it } from "vitest";
import { BENCH_PLACES, type BenchPlace } from "../render/bench-places.ts";
import { FIELD } from "../sim/field.ts";
import { OFFER_PLACES } from "./offer-places.ts";

it("puts the button of each place of the workbench on its thing in the picture", () => {
  for (const [item, stand] of Object.entries(BENCH_PLACES)) {
    const { place, size } = OFFER_PLACES[item as BenchPlace];
    const [, left = "", top = ""] = /left-\[([\d.]+)%\] top-\[([\d.]+)%\]/.exec(place) ?? [];
    expect(Number(left)).toBeCloseTo(50 + (stand.x / FIELD.width) * 100, 1);
    expect(Number(top)).toBeCloseTo(50 - (stand.y / FIELD.height) * 100, 1);
    const [, width = ""] = /size-\[([\d.]+)cqw\]/.exec(size) ?? [];
    expect(Number(width)).toBeCloseTo((stand.fill / FIELD.width) * 100 * 1.2, 1);
  }
});
