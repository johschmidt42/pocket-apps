import { ANT, FIREANT } from "../content/enemies.ts";
import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, wave } from "./pose.ts";

// The fire ant ("Feuerameise"), a variant of the flying ant: the same parts and motions, smaller, in a bright fire red
// with a nearly black back part, two rings on it in the color of embers, and a stinger at its end. When it is angry (input `angry`), it trembles,
// lifts its brows, pushes its stinger out and blinks: the player sees which fire ants spit fast now.

/** The colors of the flying ant, and the color of the fire ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#ff4d1a",
  [DARK_RUST]: "#1f0c08",
  [LEG]: "#5c1a0c",
};

/** The glowing rings on the dark back part: the color of embers. */
const EMBER = "#ff9a3c";

/**
 * A ring of the color of embers around the back part (gaster). `y` is its height from the middle of the back part. It
 * follows the round side of the back part, a little out of it, as the hair rings of the carpenter ant.
 */
function emberRing(number: number, y: number): Part {
  const width = 9 * Math.sqrt(1 - (y / 11.5) ** 2) * 1.04;
  return {
    name: `ember-ring-${String(number)}`,
    at: [0, -10.5 + y, 1.5],
    shape: { kind: "sphere", size: [width, 1.3, width] },
    color: EMBER,
    surface: "flat",
    outline: false,
  };
}

/** The fire ant is smaller than the flying ant by the same factor as its radius in the sim. */
const SIZE = FIREANT.radius / ANT.radius;

/** The stinger at the end of the back part. It points down and back. */
const STINGER: Part = {
  name: "stinger",
  at: [0, -22.5, 1.5],
  turn: [Math.PI, 0, 0],
  shape: { kind: "cone", radius: 1.6, length: 5 },
  shapeAt: [0, 2.5, 0],
  color: "#1c0d0a",
  outline: false,
};

const spec = {
  root: addParts(recolorParts(ant.spec.root, COLORS), "gaster", [
    emberRing(1, 2.5),
    emberRing(2, -3),
    STINGER,
  ]),
};

/** Its look in all motions: smaller, with the stinger half out. */
const LOOK = { body: { grow: SIZE }, stinger: { grow: 0.7 } };

/** The anger: it trembles, its brows go down, its stinger comes out, and it blinks. `time` is the time of the figure. */
function anger(time: number): FigurePose {
  const on = wave(time, 5) > 0.3 ? 1 : 0;
  return {
    parts: addPoses(
      { body: { move: [wave(time, 21) * 1.2, 0, 0] }, stinger: { grow: [1.2, 1.8, 1.2] } },
      bothSides("brow-right", { turn: [0, 0, 0.35] }),
    ),
    flash: 0.45 * on,
  };
}

function pose(input: FigureInput): FigurePose {
  // The motions of the flying ant, also the spit.
  const base = ant.pose(input);
  const parts = addPoses(base.parts, LOOK);
  if (input.angry !== true || input.motion === "death") return { parts, flash: base.flash };
  const angry = anger(input.time);
  return {
    parts: addPoses(parts, angry.parts),
    flash: Math.max(base.flash, angry.flash),
  };
}

export const fireant: Figure = {
  name: "fireant",
  label: "Feuerameise",
  spec,
  motions: [...ant.motions, { name: "rage", label: "Wut", seconds: null }],
  pose: (input) =>
    pose(input.motion === "rage" ? { ...input, motion: "hover", angry: true } : input),
};
