import { ANT, CARPENTER } from "../content/enemies.ts";
import { ant, antHover, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  paintParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
} from "./model.ts";
import { addPoses, bothSides, keys, wave } from "./pose.ts";

// The carpenter ant ("Rossameise"), a variant of the flying ant: the same parts and motions, in other colors and a
// quarter larger. As the real carpenter ant, it has a black head and a black back part, and a dark red middle part.
// Its own motions are the rage (the jaws open wide) and the dive at Seven.

/** The colors of the flying ant, and the color of the carpenter ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#2d2b33",
  [DARK_RUST]: "#1f1e25",
  [LEG]: "#141318",
};

/** The parts in their own colors: the middle part (thorax) is dark red, as on the real carpenter ant, and the jaws are
 * brown, so that the player sees them open on the black head. */
const PAINT: Record<string, string> = {
  thorax: "#6e2a20",
  "mandible-right": "#8a5a3a",
  "mandible-left": "#8a5a3a",
};

/** The carpenter ant is larger than the flying ant by the same factor as its radius in the sim. */
const SIZE = CARPENTER.radius / ANT.radius;

const spec = { root: paintParts(recolorParts(ant.spec.root, COLORS), PAINT) };

/** The jaws wide open: the mandibles turn out and get long and thin. */
const OPEN_JAWS = bothSides("mandible-right", { turn: [0, 0, 0.85], grow: [0.9, 1.6, 0.9] });

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const larger = { body: { grow: SIZE } };
  switch (input.motion) {
    case "rage": {
      // It shakes, pulls its head back and opens its jaws wide: the warning before the dive.
      const open = keys(
        [
          [0, 0],
          [0.15, 1],
        ],
        t,
      );
      return {
        parts: addPoses(
          antHover(input, 20),
          larger,
          {
            body: { move: [wave(t, 22) * 1.6, 0, 0] },
            head: { turn: [-0.35 * open, 0, 0] },
          },
          bothSides("mandible-right", {
            turn: [0, 0, 0.85 * open],
            grow: [1 - 0.15 * open, 1 + 0.8 * open, 1 - 0.15 * open],
          }),
          bothSides("brow-right", { turn: [0, 0, 0.3 * open] }),
        ),
        flash: 0,
      };
    }
    case "plunge":
      // It dives head first with open jaws: it leans far forward and pulls its legs back.
      return {
        parts: addPoses(
          antHover(input, 22),
          larger,
          { body: { turn: [0.7, 0, 0] }, head: { turn: [-0.45, 0, 0] } },
          OPEN_JAWS,
          bothSides("shin-mid-right", { turn: [0, 0, 0.6] }),
          bothSides("shin-rear-right", { turn: [0, 0, 0.5] }),
        ),
        flash: 0,
      };
    default: {
      // The other motions are the ones of the flying ant.
      const base = ant.pose(input);
      return { parts: addPoses(base.parts, larger), flash: base.flash };
    }
  }
}

export const carpenter: Figure = {
  name: "carpenter",
  label: "Rossameise",
  spec,
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "enter", label: "Einfliegen", seconds: null },
    { name: "rage", label: "Wut", seconds: CARPENTER.rageSeconds },
    { name: "plunge", label: "Sturzflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
