import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { NEW_PROGRESS } from "../content/campaign.ts";
import { FORKS } from "../content/forks.ts";
import { BENCH_PLACES, MAT_SEAM, matsOf, placed } from "../render/bench-places.ts";

import { FIELD } from "../sim/field.ts";
import { WayTrays } from "./way-pairs.tsx";

/** The number in a class, for example 14.25 in "h-[14.25cqw]". */
function numberIn(classes: string, name: string): number {
  const part = classes.split(" ").find((one) => one.startsWith(`${name}-[`)) ?? "";
  return Number.parseFloat(part.slice(name.length + 2));
}

it.each(["shop", "spitter", "gear"] as const)(
  "fits the tray of each pair into the seam of its mat, with each way in the middle of its half (%s)",
  (layout) => {
    const unit = FIELD.width / 100;
    for (const fork of FORKS) {
      const [mat] = matsOf(fork.ways, layout);
      const things = placed(fork.ways, layout);
      if (mat === undefined || things.length === 0) continue;
      const { container, unmount } = render(
        <WayTrays items={fork.ways} layout={layout} progress={NEW_PROGRESS} />,
      );
      const classes = container.firstElementChild?.className ?? "";
      const width = numberIn(classes, "w") * unit;
      const height = numberIn(classes, "h") * unit;
      const x = numberIn(classes, "left") * unit - FIELD.width / 2;
      const top =
        FIELD.height / 2 -
        (numberIn(classes, "top") * FIELD.height) / 100 +
        numberIn(classes, "-translate-y") * unit;
      expect(Math.abs(x - mat.x)).toBeLessThan(1);
      expect(Math.abs(width - (mat.width - 2 * MAT_SEAM))).toBeLessThan(1);
      expect(Math.abs(height - (mat.height - 2 * MAT_SEAM))).toBeLessThan(1);
      expect(Math.abs(top - (mat.y + mat.height / 2 - MAT_SEAM))).toBeLessThan(1);
      const padding = numberIn(classes, "p") * unit;
      const half = (width - 2 * padding - numberIn(classes, "gap") * unit) / 2;
      const middle = width / 2 - padding - half / 2;
      const [left, right] = things.map(({ place }) => BENCH_PLACES[place].x);
      expect(Math.abs(left! - (mat.x - middle))).toBeLessThan(1);
      expect(Math.abs(right! - (mat.x + middle))).toBeLessThan(1);
      unmount();
    }
  },
);
