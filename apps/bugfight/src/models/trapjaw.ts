import { ANT, TRAPJAW } from "../content/enemies.ts";
import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  pair,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// The trap-jaw ant ("Schnappkieferameise"), a variant of the flying ant: the same parts and motions, dark chestnut, with
// two long, straight jaws that it holds open to the sides, as a trap. Its motions: "cock" (it opens its jaws even
// wider and crouches: the warning), "jump" (it stretches), "brace" (it trembles: the second warning) and "snap" (its
// jaws slam shut, down to the middle).

/** The colors of the flying ant, and the color of the trap-jaw ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#6a3218",
  [DARK_RUST]: "#3a1a0c",
  [LEG]: "#24100a",
};

/**
 * The jaws: a light reddish brown, as the real ones, with pale teeth at their tips. (Nearly black and thin, they did not
 * show on the dark floor of the nest.)
 */
const JAW = "#c4844a";
const TOOTH = "#e8dcc0";

/** The trap-jaw ant is a little bigger than the flying ant, by the factor of its radius in the sim. */
const SIZE = TRAPJAW.radius / ANT.radius;

/**
 * A long, straight jaw from the mouth to the side, with a tooth at its tip. `pair` makes the left one. Its turn of
 * -π/2 points it to the side; a turn of a further -(π/2 + 0.3) points it down to the middle: shut.
 */
const JAW_PART: Part = {
  name: "trap-jaw-right",
  at: [2.6, 1.4, 12],
  turn: [0, 0, -Math.PI / 2],
  shape: { kind: "capsule", radius: 1.5, length: 15 },
  shapeAt: [0, 7.5, 0],
  color: JAW,
  parts: [
    {
      name: "trap-tooth-right",
      at: [0, 15, 0],
      turn: [0, 0, 1.3],
      shape: { kind: "cone", radius: 1.3, length: 4 },
      shapeAt: [0, 2, 0],
      color: TOOTH,
      outline: false,
    },
  ],
};

const spec = { root: addParts(recolorParts(ant.spec.root, COLORS), "head", pair(JAW_PART)) };

/** The jaws: 0 is open to the sides, 1 is shut; less than 0 is wider open than to the sides. */
function jaws(shut: number): Pose {
  const turn = -(Math.PI / 2 + 0.3) * shut;
  return bothSides("trap-jaw-right", { turn: [0, 0, turn] }, { turn: [0, 0, -turn] });
}

function pose(input: FigureInput): FigurePose {
  const own = ["cock", "jump", "brace", "snap"];
  const base = ant.pose({ ...input, motion: own.includes(input.motion) ? "hover" : input.motion });
  const parts = addPoses(base.parts, { body: { grow: SIZE } });
  const time = input.motionTime;
  switch (input.motion) {
    case "cock": {
      const open = ease(Math.min(time / TRAPJAW.cockSeconds, 1));
      return {
        parts: addPoses(parts, jaws(-0.25 * open), { body: { move: [0, -2 * open, 0] } }),
        flash: Math.max(base.flash, 0.3 * open * (wave(input.time, 6) > 0 ? 1 : 0)),
      };
    }
    case "jump":
      return {
        parts: addPoses(parts, jaws(-0.25), { body: { grow: [0.9, 1.18, 0.9] } }),
        flash: base.flash,
      };
    case "brace":
      return {
        parts: addPoses(parts, jaws(-0.3), { body: { move: [wave(input.time, 24) * 1.4, 0, 0] } }),
        flash: Math.max(base.flash, 0.4 * (wave(input.time, 9) > 0 ? 1 : 0)),
      };
    case "snap":
      return { parts: addPoses(parts, jaws(Math.min(time / 0.06, 1))), flash: base.flash };
    default:
      // Its jaws open a little and close again as it floats.
      return {
        parts: addPoses(parts, jaws(0.1 + 0.08 * wave(input.time, 0.9))),
        flash: base.flash,
      };
  }
}

export const trapjaw: Figure = {
  name: "trapjaw",
  label: "Schnappkieferameise",
  spec,
  motions: [
    ...ant.motions,
    { name: "cock", label: "Spannen", seconds: TRAPJAW.cockSeconds },
    { name: "jump", label: "Sprung", seconds: TRAPJAW.jumpSeconds },
    { name: "brace", label: "Zittern", seconds: TRAPJAW.braceSeconds },
    { name: "snap", label: "Schnappen", seconds: TRAPJAW.shockSeconds },
  ],
  pose,
};
