import {
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides } from "./pose.ts";
import { weaver } from "./weaver.ts";

// A spiderling out of the egg sac: a small young spider. It uses the figure of the orb weaver, seen from above, small
// and in other colors: bright yellow with a dark patch on its back body, as young garden spiders have, and pale legs.
// Its legs move fast: it crawls.

/** The colors of the orb weaver, and the colors of the spiderling in their place. */
const COLORS = {
  "#8a4b26": "#f0c93a",
  "#a8622f": "#f0c93a",
  "#4e2814": "#2a221c",
  "#4a2a1b": "#e8b62e",
  "#6e3f22": "#d9c27a",
  "#b98250": "#efe0a8",
};

/** The spiderling is this size of the orb weaver. */
const SIZE = 0.42;

const root: Part = recolorParts(weaver.spec.root, COLORS);

/** The marks of the orb weaver that a spiderling does not have yet. */
const HIDDEN = addPoses(
  { cross: { grow: 0 } },
  bothSides("cross-arm-right", { grow: 0 }),
  bothSides("hump-right", { grow: 0 }),
  bothSides("dot-1-right", { grow: 0 }),
  bothSides("dot-2-right", { grow: 0 }),
  bothSides("dot-3-right", { grow: 0 }),
);

function pose(input: FigureInput): FigurePose {
  // It crawls with the fast legs of the orb weaver that runs on its web.
  const base = weaver.pose({ ...input, motion: input.motion === "crawl" ? "spin" : input.motion });
  return {
    ...base,
    parts: addPoses(base.parts, HIDDEN, {
      torso: { grow: SIZE },
      // The dark patch: the narrow leaf band of the orb weaver.
      folium: { grow: [0.7, 0.7, 1] },
    }),
  };
}

export const spiderling: Figure = {
  name: "spiderling",
  label: "Jungspinne",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "crawl", label: "Krabbeln", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
