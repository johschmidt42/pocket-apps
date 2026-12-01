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

// The leafcutter ant ("Blattschneiderameise"), a variant of the flying ant: the same parts and motions, but it must look
// different at first sight (the user's wish). As a real leafcutter ant, it holds a piece of a green leaf high over its
// head, as a sail. Its head is wide, with two lobes and short spines, and its body is golden brown, not rust red as
// the flying ant. The leaves that it cuts and lets fall are their own picture (`render/leaves-view.ts`).

const BODY = "#c47a2c";
const DARK = "#6b3410";

/** The colors of the flying ant, and the color of the leafcutter ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: BODY,
  [DARK_RUST]: DARK,
  [LEG]: "#3e200c",
};

const LEAF = "#5f9e3a";
const LEAF_RIM = "#2c4a1c";
const VEIN = "#a6d870";

/** A short spine. It points up and out. */
function spine(name: string, at: [number, number, number], turn: number): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "cone", radius: 1.3, length: 5 },
    shapeAt: [0, 2.4, 0],
    color: DARK,
  };
}

/**
 * The piece of a leaf, high over the head, held by its stem in the jaws. It is behind the head and the feelers: from
 * the front, it rises over the head as a sail.
 */
const SAIL: Part = {
  name: "sail",
  at: [0, 17, -3],
  turn: [0, 0, -0.2],
  parts: [
    {
      name: "sail-rim",
      shape: { kind: "sphere", size: [12, 15, 1] },
      shapeAt: [0, 14, 0],
      color: LEAF_RIM,
      outline: false,
      parts: [
        {
          name: "sail-leaf",
          at: [0, 14, 0.5],
          shape: { kind: "sphere", size: [10.6, 13.6, 1] },
          color: LEAF,
          outline: false,
        },
        {
          name: "sail-vein",
          at: [0, 14, 1.3],
          shape: { kind: "capsule", radius: 0.55, length: 24 },
          color: VEIN,
          outline: false,
        },
        ...pair({
          name: "sail-side-vein-right",
          at: [3.2, 16, 1.3],
          turn: [0, 0, -0.9],
          shape: { kind: "capsule", radius: 0.4, length: 6 },
          color: VEIN,
          outline: false,
        }),
      ],
    },
  ],
};

/** The two lobes at the top corners of the wide head, each with a short spine. */
const LOBES: Part[] = pair({
  name: "head-lobe-right",
  at: [6.5, 16, 2],
  shape: { kind: "sphere", size: [5.5, 5, 6] },
  color: BODY,
  parts: [spine("head-spine-right", [2.5, 3.5, 0], -0.6)],
});

const spec = {
  root: addParts(
    addParts(recolorParts(ant.spec.root, COLORS), "thorax", [
      spine("spine-right", [4.2, 4.5, 3], -0.5),
      spine("spine-left", [-4.2, 4.5, 3], 0.5),
    ]),
    "head",
    [...LOBES, SAIL],
  ),
};

function pose(input: FigureInput): FigurePose {
  // The motions of the flying ant, also the spit. The head is wider, and the sail sways a little.
  const base = ant.pose(input);
  return {
    parts: addPoses(base.parts, {
      head: { grow: [1.12, 1, 1] },
      sail: { turn: [0, 0, wave(input.time, 0.8) * 0.12] },
    }),
    flash: base.flash,
  };
}

export const leafcutter: Figure = {
  name: "leafcutter",
  label: "Blattschneiderameise",
  spec,
  motions: ant.motions,
  pose,
};
