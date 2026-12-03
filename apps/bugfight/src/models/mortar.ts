import { bombardier } from "./bombardier.ts";
import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, ease } from "./pose.ts";

// The mortar beetle ("Mörserkäfer"), a variant of the bombardier beetle: the same figure, seen from above, and the same
// motions. Its wing covers are olive with rust ribs, its head is dark red, and at the tip of its back part it has a
// wide iron barrel, as a small mortar. The barrel jumps back at the bang.

/** The colors of the bombardier, and the colors of the mortar beetle in their place. */
const COLORS = {
  "#e0621c": "#9a3418",
  "#1b2446": "#33401f",
  "#4a6aa8": "#8a5a2a",
  "#d9702a": "#a8502a",
};

const IRON = "#3b3530";
const RIM = "#6e655c";

/** The barrel around the nozzle: a short wide tube that points back, with a rim at its mouth. */
const BARREL: Part = {
  name: "barrel",
  at: [0, 1, 0.5],
  shape: { kind: "cylinder", radius: 5, length: 9 },
  shapeAt: [0, 3.5, 0],
  color: IRON,
  parts: [
    {
      name: "barrel-rim",
      at: [0, 8, 0],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "torus", radius: 5, tube: 1.1 },
      color: RIM,
    },
  ],
};

const root: Part = addParts(recolorParts(bombardier.spec.root, COLORS), "nozzle", [BARREL]);

function pose(input: FigureInput): FigurePose {
  const base = bombardier.pose(input);
  // At the bang, the barrel jumps back into the body and comes out again.
  const back = input.motion === "recoil" ? 1 - ease(Math.min(input.motionTime / 0.4, 1)) : 0;
  return { ...base, parts: addPoses(base.parts, { barrel: { move: [0, -3 * back, 0] } }) };
}

export const mortar: Figure = {
  name: "mortar",
  label: "Mörserkäfer",
  spec: { root, shine: 0.6 },
  motions: bombardier.motions,
  pose,
  // As the bombardier, it turns its back to its target: its head is at -y.
  headTurn: Math.PI,
};
