import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  pair,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, wave } from "./pose.ts";

// The leafcutter ant ("Blattschneiderameise"), a variant of the flying ant: the same parts and motions, rust brown and
// a little darker, with short spines on its middle part. In its jaws, it carries a piece of a green leaf that hangs in
// front of its body: its shield. The leaf gets smaller as it takes hits (input `leaf`), and it is gone when it tears.

/** The colors of the flying ant, and the color of the leafcutter ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#b5651d",
  [DARK_RUST]: "#7a3a12",
  [LEG]: "#4a240c",
};

const LEAF = "#5f9e3a";
const VEIN = "#9fd46a";

/** A short spine on the middle part. It points up and out. */
const SPINE: Part = {
  name: "spine-right",
  at: [4.2, 4.5, 3],
  turn: [0, 0, -0.5],
  shape: { kind: "cone", radius: 1.2, length: 4.5 },
  shapeAt: [0, 2.2, 0],
  color: DARK_RUST,
};

/**
 * The piece of a leaf in its jaws: it hangs from the jaws down in front of the body, a little turned. A middle vein and
 * two side veins show that it is a leaf.
 */
const LEAF_PIECE: Part = {
  name: "leaf",
  // In front of the back part of the ant: the back part reaches about 11 units toward the camera.
  at: [0, -3, 14],
  turn: [0.1, 0, 0.12],
  shape: { kind: "sphere", size: [13, 18, 1.2] },
  shapeAt: [0, -15, 0],
  color: LEAF,
  parts: [
    {
      name: "leaf-vein",
      at: [0, -15, 1],
      shape: { kind: "capsule", radius: 0.55, length: 30 },
      color: VEIN,
      outline: false,
    },
    ...pair({
      name: "leaf-vein-right",
      at: [3.5, -15, 1],
      turn: [0, 0, -0.9],
      shape: { kind: "capsule", radius: 0.4, length: 7 },
      color: VEIN,
      outline: false,
    }),
  ],
};

const spec = {
  root: addParts(
    addParts(recolorParts(ant.spec.root, COLORS), "thorax", [
      SPINE,
      { ...SPINE, name: "spine-left", at: [-4.2, 4.5, 3], turn: [0, 0, 0.5] },
    ]),
    "head",
    [LEAF_PIECE],
  ),
};

/** The leaf: smaller as it takes hits, gone when it is torn. It sways a little in the wind of the wings. */
function leafPose(input: FigureInput): FigurePose["parts"] {
  const share = input.leaf ?? 1;
  const size = share > 0 ? 0.6 + 0.4 * share : 0;
  return { leaf: { grow: [size, size, 1], turn: [0, 0, wave(input.time, 0.9) * 0.06] } };
}

function pose(input: FigureInput): FigurePose {
  // The motions of the flying ant, also the spit.
  const base = ant.pose(input);
  return { parts: addPoses(base.parts, leafPose(input)), flash: base.flash };
}

export const leafcutter: Figure = {
  name: "leafcutter",
  label: "Blattschneiderameise",
  spec,
  motions: ant.motions,
  pose,
};
