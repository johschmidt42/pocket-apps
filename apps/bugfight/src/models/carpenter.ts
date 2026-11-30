import { ANT, CARPENTER } from "../content/enemies.ts";
import { ant, antHover, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  paintParts,
  recolorParts,
  type Part,
  type Figure,
  type FigureInput,
  type FigurePose,
} from "./model.ts";
import { addPoses, bothSides, keys, wave } from "./pose.ts";

// The carpenter ant ("Rossameise"), a variant of the flying ant: the same parts and motions, in other colors and a
// quarter larger. As the real carpenter ant, it has a black head and a black back part, and a dark red middle part.
// The user wanted one more sign than the color: as a big worker of the real carpenter ant, it has a larger head with
// big jaws, and rings of fine golden hair on its back part. Its own motions are the rage (the jaws open wide) and the
// dive at Seven. It spits as the flying ant, with its motion "spit".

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

/** The golden hair of the real carpenter ant. */
const HAIR = "#c9a35e";

/**
 * A ring of golden hair around the back part (gaster). `y` is its height from the middle of the back part. The ring
 * follows the round side of the back part, a little out of it.
 */
function hairRing(number: number, y: number): Part {
  const width = 9 * Math.sqrt(1 - (y / 11.5) ** 2) * 1.04;
  return {
    name: `hair-ring-${String(number)}`,
    at: [0, -10.5 + y, 1.5],
    shape: { kind: "sphere", size: [width, 1.05, width] },
    color: HAIR,
    outline: false,
  };
}

const spec = {
  root: addParts(paintParts(recolorParts(ant.spec.root, COLORS), PAINT), "gaster", [
    hairRing(1, 3.5),
    hairRing(2, -1),
    hairRing(3, -5.5),
  ]),
};

/**
 * Its look in all motions: a quarter larger, the head larger, and the jaws long and thin as pincers, as the jaws of a big worker
 * of the real carpenter ant.
 */
const LOOK = addPoses(
  { body: { grow: SIZE }, head: { grow: 1.12 } },
  bothSides("mandible-right", { grow: [0.75, 1.55, 0.75] }),
);

/** The jaws wide open: the mandibles turn out and get longer and thinner. */
const OPEN_JAWS = bothSides("mandible-right", { turn: [0, 0, 0.85], grow: [0.9, 1.4, 0.9] });

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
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
          LOOK,
          {
            body: { move: [wave(t, 22) * 1.6, 0, 0] },
            head: { turn: [-0.35 * open, 0, 0] },
          },
          bothSides("mandible-right", {
            turn: [0, 0, 0.85 * open],
            grow: [1 - 0.1 * open, 1 + 0.4 * open, 1 - 0.1 * open],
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
          LOOK,
          { body: { turn: [0.7, 0, 0] }, head: { turn: [-0.45, 0, 0] } },
          OPEN_JAWS,
          bothSides("shin-mid-right", { turn: [0, 0, 0.6] }),
          bothSides("shin-rear-right", { turn: [0, 0, 0.5] }),
        ),
        flash: 0,
      };
    default: {
      // The other motions are the ones of the flying ant, also the spit.
      const base = ant.pose(input);
      return { parts: addPoses(base.parts, LOOK), flash: base.flash };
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
    { name: "spit", label: "Spucken", seconds: ANT.spit.seconds },
    { name: "rage", label: "Wut", seconds: CARPENTER.rageSeconds },
    { name: "plunge", label: "Sturzflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
