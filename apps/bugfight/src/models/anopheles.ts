import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { mosquito } from "./mosquito.ts";
import { addPoses, ease, wave } from "./pose.ts";

// The malaria mosquito, a variant of the mosquito: the same figure seen from above, but brown, with dark spots on the
// front edge of its wings and two long feelers (palps) beside its sting, as long as the sting. From above, it looks
// as if it had three stings. Its back part is short in the picture: the real one holds it up at a slant. The names of
// the parts stay the same: it uses the motions of the mosquito.

/** The colors of the mosquito, and the colors of the malaria mosquito in their place. */
const COLORS = {
  "#2a3142": "#5b4636",
  "#eef0e6": "#77604c",
  "#e6f2ff": "#f1e9da",
  "#d4dae4": "#e8d9c4",
};

const SPOT = "#3a2a20";
const PALP = "#4a382b";

/** The dark spots on the front edge of a wing. `side` is 1 for the right wing, -1 for the left one. */
function wingSpots(side: number): Part[] {
  const name = side > 0 ? "right" : "left";
  return [7, 15, 23].map((y, index) => ({
    name: `wing-spot-${String(index + 1)}-${name}`,
    at: [-2.4 * side, y, 0.4],
    shape: { kind: "sphere", size: [1.6, 2.4, 0.5] },
    color: SPOT,
    outline: false,
  }));
}

/** A palp: a thin feeler beside the sting, as long as the sting. */
function palp(side: number): Part {
  return {
    name: `palp-${side > 0 ? "right" : "left"}`,
    at: [1.5 * side, 7, 0.8],
    turn: [0, 0, -0.07 * side],
    shape: { kind: "capsule", radius: 0.8, length: 22 },
    shapeAt: [0, 12, 0],
    color: PALP,
  };
}

const root: Part = [
  (part: Part) => addParts(part, "wing-right", wingSpots(1)),
  (part: Part) => addParts(part, "wing-left", wingSpots(-1)),
  (part: Part) => addParts(part, "head", [palp(1), palp(-1)]),
].reduce((part, add) => add(part), recolorParts(mosquito.spec.root, COLORS));

function pose(input: FigureInput): FigurePose {
  const base = mosquito.pose(input);
  // The palps spread a little in the blink at the kink and close for the dive.
  const spread =
    input.motion === "warn" ? 0.08 * ease(input.motionTime / 0.2) : 0.02 * wave(input.time, 0.7);
  return {
    ...base,
    parts: addPoses(base.parts, {
      abdomen: { grow: [1, 0.78, 1] },
      "palp-right": { turn: [0, 0, -spread] },
      "palp-left": { turn: [0, 0, spread] },
    }),
  };
}

export const anopheles: Figure = {
  name: "anopheles",
  label: "Malariamücke",
  spec: { root },
  motions: mosquito.motions,
  pose,
};
