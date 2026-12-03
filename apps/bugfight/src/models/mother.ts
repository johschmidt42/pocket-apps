import {
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides } from "./pose.ts";
import { weaver } from "./weaver.ts";

// The spider mother: a nursery web spider. She uses the figure of the orb weaver, seen from above, with other colors:
// grey-brown, with a pale stripe along her back body (the leaf band of the orb weaver, narrow), a pale stripe on her
// front body, and long grey legs. She has no cross and no humps, and her back body is long and slim. She carries her
// egg sac under her: the egg sac is a figure of its own (`eggsac.ts`).

/** The colors of the orb weaver, and the colors of the mother in their place. */
const COLORS = {
  "#8a4b26": "#7a6a5a",
  "#a8622f": "#7a6a5a",
  "#4e2814": "#d9ccb4",
  "#4a2a1b": "#6a5a4c",
  "#24140d": "#2a221c",
  "#6e3f22": "#6b5d50",
  "#b98250": "#a89884",
};

const root: Part = recolorParts(weaver.spec.root, COLORS);

/** The marks of the orb weaver that the mother does not have. */
const HIDDEN = addPoses(
  { cross: { grow: 0 } },
  bothSides("cross-arm-right", { grow: 0 }),
  bothSides("hump-right", { grow: 0 }),
);

function pose(input: FigureInput): FigurePose {
  const base = weaver.pose(input);
  return {
    ...base,
    parts: addPoses(base.parts, HIDDEN, {
      // A long, slim back body, and a narrow pale stripe on it.
      abdomen: { grow: [0.78, 1.25, 1] },
      folium: { grow: [0.45, 1, 1] },
    }),
  };
}

export const mother: Figure = {
  name: "mother",
  label: "Spinnenmutter",
  spec: { root, shine: 0.12 },
  motions: weaver.motions,
  pose,
};
