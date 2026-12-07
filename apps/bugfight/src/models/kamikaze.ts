import { ANT, KAMIKAZE } from "../content/enemies.ts";
import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  addParts,
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, ease, wave, type Pose } from "./pose.ts";

// The kamikaze ant ("Kamikaze-Ameise"), a variant of the flying ant: the same parts and motions, in a dull ochre, with a
// big back part full of poison: two bright yellow bands on it. When it swells (motion "swell"), its back part grows and
// blinks faster and faster: the warning. In its dive (motion "dive"), it leans forward and its back part stays big.

/** The colors of the flying ant, and the color of the kamikaze ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#b8862e",
  [DARK_RUST]: "#7a4a14",
  [LEG]: "#3a240c",
};

/** The poison in the back part: a bright yellow. */
const POISON = "#ffd92a";

/** The kamikaze ant is about as big as the flying ant, by the factor of its radius in the sim. */
const SIZE = KAMIKAZE.radius / ANT.radius;

/** A band of poison around the back part, at the height `y` from its middle. */
function band(number: number, y: number): Part {
  const width = 9 * Math.sqrt(1 - (y / 11.5) ** 2) * 1.04;
  return {
    name: `poison-band-${String(number)}`,
    at: [0, -10.5 + y, 1.5],
    shape: { kind: "sphere", size: [width, 1.6, width] },
    color: POISON,
    surface: "flat",
    outline: false,
  };
}

const spec = {
  root: addParts(recolorParts(ant.spec.root, COLORS), "gaster", [band(1, 3), band(2, -2.5)]),
};

/** Its back part is always a little big. `swell` (0 to 1) makes it bigger, and it blinks. */
function swollen(swell: number, time: number): FigurePose {
  const blink = wave(time, 2 + 10 * swell) > 0.2 ? 1 : 0;
  return {
    parts: { body: { grow: SIZE }, gaster: { grow: 1.15 + 0.45 * swell } },
    flash: 0.5 * swell * blink,
  };
}

function pose(input: FigureInput): FigurePose {
  const motion = input.motion === "swell" || input.motion === "dive" ? "hover" : input.motion;
  const base = ant.pose({ ...input, motion });
  const swell =
    input.motion === "swell"
      ? ease(Math.min(input.motionTime / KAMIKAZE.swellSeconds, 1))
      : input.motion === "dive"
        ? 1
        : 0;
  const look = swollen(swell, input.time);
  const lean: Pose = input.motion === "dive" ? { body: { turn: [0.5, 0, 0] } } : {};
  return { parts: addPoses(base.parts, look.parts, lean), flash: Math.max(base.flash, look.flash) };
}

export const kamikaze: Figure = {
  name: "kamikaze",
  label: "Kamikaze-Ameise",
  spec,
  motions: [
    ...ant.motions,
    { name: "swell", label: "Anschwellen", seconds: KAMIKAZE.swellSeconds },
    { name: "dive", label: "Sturz", seconds: null },
  ],
  pose,
};
