import { expect, it } from "vitest";
import { WORKBENCH_PLACES, type WorkbenchPlace } from "../render/workbench-view.ts";
import { FIELD } from "../sim/field.ts";
import { OFFER_PLACES } from "./offer-places.ts";

it("puts the button of each place of the workbench on its thing in the picture", () => {
  for (const [item, stand] of Object.entries(WORKBENCH_PLACES)) {
    const { place, size } = OFFER_PLACES[item as WorkbenchPlace];
    const [, left = "", top = ""] = /left-\[([\d.]+)%\] top-\[([\d.]+)%\]/.exec(place) ?? [];
    expect(Number(left)).toBeCloseTo(50 + (stand.x / FIELD.width) * 100, 1);
    expect(Number(top)).toBeCloseTo(50 - (stand.y / FIELD.height) * 100, 1);
    const [, width = ""] = /size-\[([\d.]+)cqw\]/.exec(size) ?? [];
    expect(Number(width)).toBeCloseTo((stand.fill / FIELD.width) * 100 * 1.3, 1);
  }
});
