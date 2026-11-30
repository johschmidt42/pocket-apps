import { HORNET, WASP } from "../content/enemies.ts";
import { recolorParts, type Figure, type FigureInput, type FigurePose } from "./model.ts";
import { addPoses } from "./pose.ts";
import { BLACK, LEG, wasp, WING, YELLOW } from "./wasp.ts";

// The hornet ("Hornisse"), a variant of the wasp: the same parts and motions, in the colors of the European hornet
// and a third larger. The black of the wasp is a dark chestnut brown, the yellow is a deeper gold, and the legs and
// the wings are brown. The player sees it from above, as the wasp.

/** The colors of the wasp, and the color of the hornet for each of them. */
const COLORS: Record<string, string> = {
  [YELLOW]: "#f2ac16",
  [BLACK]: "#6a2817",
  [LEG]: "#b8642a",
  [WING]: "#a8652e",
};

/** The hornet is larger than the wasp by the same factor as its radius in the sim. */
const SIZE = HORNET.radius / WASP.radius;

function pose(input: FigureInput): FigurePose {
  // A hornet has no nest, so it is never angry as a wasp whose nest broke. Its size goes on the torso: the view
  // turns the top part "body" to the direction of the flight.
  const base = wasp.pose({ ...input, angry: false });
  return { parts: addPoses(base.parts, { torso: { grow: SIZE } }), flash: base.flash };
}

export const hornet: Figure = {
  name: "hornet",
  label: "Hornisse",
  spec: { root: recolorParts(wasp.spec.root, COLORS) },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "buzz", label: "Summen", seconds: null },
    { name: "hunt", label: "Jagen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
