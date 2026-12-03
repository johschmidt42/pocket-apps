import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides } from "./pose.ts";
import { weaver } from "./weaver.ts";

// The wasp spider, a variant of the orb weaver: the same figure seen from above, but its back body is longer and
// yellow, with black bands across it and a white band at the front, as the stripes of a wasp. Its front body is
// silver, and its legs have black and pale bands. It has no cross and no humps. The names of the parts stay the same:
// it uses the motions of the orb weaver.

/** The colors of the orb weaver, and the colors of the wasp spider in their place. */
const COLORS = {
  // The back body and its leaf band: yellow. The humps are gone (see the pose).
  "#8a4b26": "#f2c623",
  "#4e2814": "#f2c623",
  "#a8622f": "#f2c623",
  // The front body: silver hairs.
  "#4a2a1b": "#cfcdc4",
  // The legs: black with pale bands.
  "#6e3f22": "#2a2420",
  "#b98250": "#e8dc9c",
};

const BLACK = "#1c1714";
const WHITE = "#f7f4ea";

/** The size of the back body of the orb weaver: the bands follow its curve. */
const ABDOMEN = { x: 12, y: 13.5, z: 8.5 };

/**
 * A band across the back body at `y`: a thin slice of the shape of the back body there. It is a little larger than the
 * back body, so it shows on its surface.
 */
function band(name: string, y: number, width: number, color: string): Part {
  const part = Math.sqrt(1 - (y / ABDOMEN.y) ** 2);
  return {
    name,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [ABDOMEN.x * part + 0.15, width, ABDOMEN.z * part + 0.15] },
    color,
    outline: false,
  };
}

const BANDS: Part[] = [
  band("band-white", 9.5, 1.2, WHITE),
  band("band-1", 6, 0.9, BLACK),
  band("band-2", 2.5, 0.9, BLACK),
  band("band-3", -1, 0.9, BLACK),
  band("band-4", -4.5, 0.9, BLACK),
  band("band-5", -8, 0.8, BLACK),
];

const root: Part = addParts(recolorParts(weaver.spec.root, COLORS), "abdomen", BANDS);

/** The marks of the orb weaver that the wasp spider does not have. */
const HIDDEN = addPoses(
  { cross: { grow: 0 } },
  bothSides("cross-arm-right", { grow: 0 }),
  bothSides("hump-right", { grow: 0 }),
  bothSides("dot-1-right", { grow: 0 }),
  bothSides("dot-2-right", { grow: 0 }),
  bothSides("dot-3-right", { grow: 0 }),
);

function pose(input: FigureInput): FigurePose {
  const base = weaver.pose(input);
  // Its back body is longer and narrower than the round back body of the orb weaver.
  return { ...base, parts: addPoses(base.parts, HIDDEN, { abdomen: { grow: [0.85, 1.22, 1] } }) };
}

export const argiope: Figure = {
  name: "argiope",
  label: "Wespenspinne",
  spec: { root, shine: 0.12 },
  motions: weaver.motions,
  pose,
};
