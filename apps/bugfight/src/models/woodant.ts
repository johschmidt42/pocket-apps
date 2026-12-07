import { ANT, WOODANT } from "../content/enemies.ts";
import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, ease, wave } from "./pose.ts";

// The wood ant ("Rote Waldameise"), a variant of the flying ant: the same parts and motions, bigger, as the real wood
// ant: deep red, with a black back part and a pale yellow tip of acid at its end. (A first black head made it a dark
// ant on the dark floor of the nest: its red middle hides behind its head.) When it aims (motion "aim"), it rears up and bends its back part forward under its body, as the real wood ant
// does before it sprays, and the tip glows faster and faster: the warning. Then it sprays (motion "spray").

/** The colors of the flying ant, and the color of the wood ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#a8301c",
  [DARK_RUST]: "#17100d",
  [LEG]: "#5a160c",
};

/** The acid at the end of the back part: a pale yellow. */
const ACID = "#e8e27a";

/** The wood ant is bigger than the flying ant by the same factor as its radius in the sim. */
const SIZE = WOODANT.radius / ANT.radius;

/** The tip of acid at the end of the back part. */
const TIP: Part = {
  name: "acid-tip",
  at: [0, -21.5, 2.5],
  shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
  color: ACID,
  surface: "flat",
  outline: false,
};

const spec = {
  root: addParts(recolorParts(ant.spec.root, COLORS), "gaster", [TIP]),
};

/** Its look in all motions: bigger. */
const LOOK = { body: { grow: SIZE } };

/**
 * It rears up and bends its back part forward under its body. `amount` goes from 0 (as it floats) to 1 (ready). The
 * tip of acid grows and glows faster and faster.
 */
function rearUp(amount: number, time: number): FigurePose {
  const glow = 0.5 + 0.5 * wave(time, 2 + 8 * amount);
  return {
    parts: {
      body: { move: [0, 3 * amount, 0], turn: [-0.35 * amount, 0, 0] },
      gaster: { turn: [-1.2 * amount, 0, 0] },
      head: { turn: [0.2 * amount, 0, 0] },
      "acid-tip": { grow: 1 + amount * (0.8 + 0.6 * glow) },
    },
    flash: 0.25 * amount * glow,
  };
}

function pose(input: FigureInput): FigurePose {
  const motion = input.motion === "aim" || input.motion === "spray" ? "hover" : input.motion;
  const base = ant.pose({ ...input, motion });
  const parts = addPoses(base.parts, LOOK);
  if (input.motion === "aim") {
    const reared = rearUp(ease(Math.min(input.motionTime / WOODANT.aimSeconds, 1)), input.time);
    return { parts: addPoses(parts, reared.parts), flash: Math.max(base.flash, reared.flash) };
  }
  if (input.motion === "spray") {
    // It stays reared up, and its back part jerks forward with the spray.
    const jerk = Math.sin(Math.min(input.motionTime / WOODANT.spraySeconds, 1) * Math.PI);
    const reared = rearUp(1 - 0.3 * jerk, input.time);
    return {
      parts: addPoses(parts, reared.parts, { gaster: { turn: [-0.4 * jerk, 0, 0] } }),
      flash: base.flash,
    };
  }
  return { parts, flash: base.flash };
}

export const woodant: Figure = {
  name: "woodant",
  label: "Rote Waldameise",
  spec,
  motions: [
    ...ant.motions,
    { name: "aim", label: "Zielen", seconds: WOODANT.aimSeconds },
    { name: "spray", label: "Sprühen", seconds: WOODANT.spraySeconds },
  ],
  pose,
};
