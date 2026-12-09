import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import { recolorParts, type Figure } from "./model.ts";

// A young queen of the nuptial flight: the shape and the motions of the flying ant, in warm gold, with wings that
// shine a little golden. The view draws her larger than a male (`size` in `render/enemy-looks.ts`).

/** The colors of the flying ant, and the color of the young queen for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#d4912e",
  [DARK_RUST]: "#9a5a1c",
  [LEG]: "#4a2a12",
  "#eaf6ff": "#fff1c9",
};

export const princess: Figure = {
  ...ant,
  name: "princess",
  label: "Jungkönigin",
  spec: { root: recolorParts(ant.spec.root, COLORS) },
};
