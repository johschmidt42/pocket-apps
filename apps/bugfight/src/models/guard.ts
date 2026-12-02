import { GUARD } from "../content/enemies.ts";
import { ant } from "./ant.ts";
import { ARMORED_ANT, STEEL, STEEL_DARK } from "./bearer.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, wave, type Pose } from "./pose.ts";

// The guard ant ("Wächterameise"): the carrier of the queen of the ants as a kind of enemy of its own, the flying ant
// in pale sand with armor of steel. Its attack is the armored ball: it curls up into a ball of steel plates, glints,
// and rolls. The ball is a figure part of its own: while the ant curls up, the ant shrinks and the ball grows, as a
// quick change in the picture.

/** The guard is this much bigger than a flying ant of the waves, as a carrier. */
const SIZE = 1.1;

/** The ball: about as big as the body of the ant, in the units of the figure. */
const BALL = 22;

/** The pale sand of its body: it shows between the plates of the ball, so that the ball stands out on gray stones. */
const BODY = "#c99a62";

/** A seam of the ball: a band of its body between two plates, at this height. Its width follows the round ball. */
function ballBand(index: number, y: number): Part {
  const round = Math.sqrt(Math.max(1 - (y / BALL) ** 2, 0));
  return {
    name: `ball-band-${String(index + 1)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [BALL * round + 0.6, 2.6, BALL * round + 0.6] },
    color: BODY,
  };
}

/** The armored ball: plates of steel with seams of its pale body between them, and a dark cap at each pole. */
const ball: Part = {
  name: "ball",
  parts: [
    {
      name: "ball-shell",
      shape: { kind: "sphere", size: [BALL, BALL, BALL] },
      color: STEEL,
      parts: [
        ballBand(0, 13),
        ballBand(1, 5),
        ballBand(2, -3),
        ballBand(3, -11),
        {
          name: "ball-pole",
          at: [0, BALL - 1, 0],
          shape: { kind: "sphere", size: [6, 2.5, 6] },
          color: STEEL_DARK,
        },
      ],
    },
  ],
};

const root: Part = { name: "figure", parts: [{ name: "ant", parts: [ARMORED_ANT] }, ball] };

/** It glints in its warning: short white flashes, faster and faster. */
function glint(input: FigureInput): number {
  const part = Math.min(input.motionTime / GUARD.curlSeconds, 1);
  return wave(input.time, 3 + 6 * part) > 0.7 ? 0.8 * part : 0;
}

/** The pose of the ant and of the ball: how far it is curled up (0: an ant, 1: a ball), and the turn of the ball. */
function curl(amount: number, spin: number): Pose {
  return { ant: { grow: 1 - amount }, ball: { grow: amount, turn: [0, 0, spin] } };
}

/** The motions of the flying ant, and its ball: "curl" (it curls up and glints), "roll", "dazed" (it wobbles). */
function pose(input: FigureInput): FigurePose {
  const base = ant.pose(
    ["curl", "roll", "dazed"].includes(input.motion) ? { ...input, motion: "hover" } : input,
  );
  let parts: Pose;
  let flash = base.flash;
  switch (input.motion) {
    case "curl": {
      const amount = ease(Math.min(input.motionTime / (GUARD.curlSeconds * 0.5), 1));
      parts = curl(amount, 0);
      flash = Math.max(flash, glint(input));
      break;
    }
    case "roll":
      // The ball spins fast as it rolls.
      parts = curl(1, -input.time * 9);
      break;
    case "dazed":
      // It uncurls and wobbles, limp.
      parts = addPoses(curl(0, 0), {
        body: {
          turn: [0, 0, 0.35 * wave(input.time, 1.4)],
          move: [0, -2 * Math.abs(wave(input.time, 1.4)), 0],
        },
      });
      break;
    default:
      parts = curl(0, 0);
  }
  return { flash, parts: addPoses(base.parts, parts, { figure: { grow: SIZE } }) };
}

export const guard: Figure = {
  name: "guard",
  label: "Wächterameise",
  spec: { root },
  motions: [
    ...ant.motions,
    { name: "curl", label: "Einrollen", seconds: GUARD.curlSeconds },
    { name: "roll", label: "Rollen", seconds: null },
    { name: "dazed", label: "Benommen", seconds: null },
  ],
  pose,
};
