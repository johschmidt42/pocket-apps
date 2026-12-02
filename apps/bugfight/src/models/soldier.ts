import { carpenter } from "./carpenter.ts";
import { recolorParts, type Figure } from "./model.ts";

// A soldier of the queen of the ants: the shape and the motions of the carpenter ant (a big worker with a big head and
// big jaws, and its dive at Seven), in the colors of the queen: the same dark red as her armor, so the player sees at
// once that the soldiers are hers.

/** The colors of the carpenter ant, and the color of the soldier for each of them. */
const COLORS: Record<string, string> = {
  "#2d2b33": "#8a2c1c",
  "#1f1e25": "#5e1c12",
  "#141318": "#3a1a12",
  "#6e2a20": "#a83a24",
};

export const soldier: Figure = {
  ...carpenter,
  name: "soldier",
  label: "Soldatin",
  spec: { root: recolorParts(carpenter.spec.root, COLORS) },
};
