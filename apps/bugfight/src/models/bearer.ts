import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses } from "./pose.ts";

// A carrier of the queen of the ants: the flying ant of the waves in pale sand, as a young worker, a little bigger. Four
// of them carry her leaf. Their color is not the dark red of her soldiers: the player sees that they belong to her
// leaf. A weapon kills them as any flying ant.

/** The colors of the flying ant, and the color of the carrier for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#c99a62",
  [DARK_RUST]: "#a0703f",
  [LEG]: "#5a3a20",
};

/** A carrier is this much bigger than a flying ant of the waves. */
const SIZE = 1.1;

/** When the queen aims and rams, the wings beat this much faster. */
const RUSH = 1.8;

const root: Part = { name: "figure", parts: [recolorParts(ant.spec.root, COLORS)] };

/** The motions of the flying ant, a little bigger. "rush" is its hover with faster wings. */
function pose(input: FigureInput): FigurePose {
  const rush = input.motion === "rush";
  const base = ant.pose(rush ? { ...input, motion: "hover", time: input.time * RUSH } : input);
  return { ...base, parts: addPoses(base.parts, { figure: { grow: SIZE } }) };
}

export const bearer: Figure = {
  name: "bearer",
  label: "Trägerameise",
  spec: { root },
  motions: [...ant.motions, { name: "rush", label: "Eilen", seconds: null }],
  pose,
};
