import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import { recolorParts, type Figure } from "./model.ts";

// A winged male of the nuptial flight: the shape and the motions of the flying ant, but almost black, with smoky
// wings. The males of many ants are dark and small. The young queens are golden (`princess.ts`): the player sees the
// difference at once.

/** The colors of the flying ant, and the color of the male for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#3b2a26",
  [DARK_RUST]: "#24191a",
  [LEG]: "#160f10",
  "#eaf6ff": "#d9dde6",
};

export const drone: Figure = {
  ...ant,
  name: "drone",
  label: "Männchen",
  spec: { root: recolorParts(ant.spec.root, COLORS) },
};
