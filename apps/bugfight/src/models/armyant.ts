import { ANT, ARMYANT } from "../content/enemies.ts";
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
import { addPoses, bothSides, wave } from "./pose.ts";

// The army ant ("Wanderameise"), a variant of the flying ant: the same parts and motions, smaller, amber brown, with
// the long sickle jaws of the soldiers of the real army ants. In its column, it clacks its jaws all the time.

/** The colors of the flying ant, and the color of the army ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#a8642a",
  [DARK_RUST]: "#5a3012",
  [LEG]: "#2e1608",
};

/** The sickle jaws: dark and glossy, with a pale shine at the tip. */
const JAW = "#24120a";

/** The army ant is smaller than the flying ant by the same factor as its radius in the sim. */
const SIZE = ARMYANT.radius / ANT.radius;

/**
 * A sickle jaw: a long, thin bar down from the mouth, and a hook at its end that bends to the middle. `pair` makes the
 * left one.
 */
const SICKLE: Part = {
  name: "sickle-right",
  at: [3.6, 1.4, 11.8],
  turn: [0, 0, Math.PI - 0.3],
  shape: { kind: "capsule", radius: 1.15, length: 7.5 },
  shapeAt: [0, 3.8, 0],
  color: JAW,
  outline: false,
  parts: [
    {
      name: "sickle-tip-right",
      at: [0, 7.6, 0],
      turn: [0, 0, 1.05],
      shape: { kind: "cone", radius: 1.15, length: 5.5 },
      shapeAt: [0, 2.75, 0],
      color: JAW,
      outline: false,
    },
  ],
};

const spec = { root: addParts(recolorParts(ant.spec.root, COLORS), "head", pair(SICKLE)) };

function pose(input: FigureInput): FigurePose {
  const motion = input.motion === "march" ? "enter" : input.motion;
  const base = ant.pose({ ...input, motion });
  // The jaws clack: they open and close fast.
  const clack = Math.max(wave(input.time, 3.2), 0) * 0.35;
  return {
    parts: addPoses(
      base.parts,
      { body: { grow: SIZE } },
      bothSides("sickle-right", { turn: [0, 0, clack] }, { turn: [0, 0, -clack] }),
    ),
    flash: base.flash,
  };
}

export const armyant: Figure = {
  name: "armyant",
  label: "Wanderameise",
  spec,
  motions: [...ant.motions, { name: "march", label: "Marschieren", seconds: null }],
  pose,
};
