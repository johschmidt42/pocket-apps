import { CHASER } from "../content/bottles.ts";
import { WASP } from "../content/enemies.ts";
import {
  addParts,
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, wave } from "./pose.ts";
import { BLACK, wasp } from "./wasp.ts";

// The wasp of the bottle run: a common wasp that loves sweet drinks, with the gear of a racer. It wears flying goggles with
// big lenses, and a scarf that flutters behind it: thus the player knows it from each other wasp.

const SCARF = "#2fa8a0";
const SCARF_DARK = "#1f7f7c";
const LENS = "#bfeaff";
const FRAME = "#8a5a33";

/** The goggles: on the brow of the wasp, over its eyes. */
const goggles: Part[] = [
  {
    name: "strap",
    at: [0, -0.4, 4.4],
    shape: { kind: "sphere", size: [7.4, 1.1, 1.6] },
    color: BLACK,
    outline: false,
  },
  ...pair({
    name: "goggle-right",
    at: [3.1, 1.6, 4.6],
    shape: { kind: "sphere", size: [3.2, 3.3, 1.5] },
    color: FRAME,
    parts: [
      {
        name: "lens-right",
        at: [0, 0.1, 1],
        shape: { kind: "sphere", size: [2.3, 2.4, 1] },
        color: LENS,
        surface: "flat",
        outline: false,
      },
    ],
  }),
];

/** The scarf: a knot at the neck, and two ends that fly behind it, over the waist. */
const scarf: Part[] = [
  {
    name: "knot",
    at: [0, 8, 4.6],
    shape: { kind: "sphere", size: [6.6, 1.9, 3] },
    color: SCARF,
  },
  {
    name: "end-1",
    at: [1.4, 6.5, 6.6],
    turn: [0, 0, 0.25],
    shape: { kind: "sphere", size: [1.9, 6.5, 0.7] },
    shapeAt: [0, -6, 0],
    color: SCARF,
    parts: [
      {
        name: "end-2",
        at: [0, -11, 0],
        shape: { kind: "sphere", size: [2.3, 6, 0.7] },
        shapeAt: [0, -5, 0],
        color: SCARF_DARK,
      },
    ],
  },
];

const root = addParts(addParts(wasp.spec.root, "head", goggles), "torso", scarf);

/** It is larger than the wasp of the nest, by the same factor as its radius in the sim. */
const SIZE = CHASER.radius / WASP.radius;

function pose(input: FigureInput): FigurePose {
  const base = wasp.pose({ ...input, angry: false });
  const flutter = wave(input.time, 3.4);
  return {
    parts: addPoses(
      base.parts,
      {
        torso: { grow: SIZE },
        "end-1": { turn: [0, 0, flutter * 0.22] },
        "end-2": { turn: [0, 0, wave(input.time, 3.4, 0.3) * 0.45] },
      },
      bothSides("wing-right", { turn: [0, 0, 0.12] }),
    ),
    flash: base.flash,
  };
}

export const chaser: Figure = {
  name: "chaser",
  label: "Rennwespe",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "buzz", label: "Summen", seconds: null },
    { name: "hunt", label: "Jagen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
