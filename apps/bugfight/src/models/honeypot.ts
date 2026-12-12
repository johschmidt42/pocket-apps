import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, wave } from "./pose.ts";

// A honeypot ant of the honey chamber: the shape and the motions of the flying ant, in a sandy brown, but its back body
// (the gaster) is a big ball of honey. As on the real honeypot ant (Myrmecocystus), the skin between its dark plates
// stretched so far that the plates are only small islands on a clear, golden ball. The view draws it much larger than
// a flying ant (`size` in `render/enemy-looks.ts`).

/** The colors of the flying ant, and the color of the honeypot ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#a8743e",
  [DARK_RUST]: "#6e4522",
  [LEG]: "#3b2412",
  "#eaf6ff": "#f3ead6",
};

/** The golden honey, the dark plates on it, and the shine of the light on the ball. */
const HONEY_COLOR = "#f4b947";
const PLATE = "#6b3e1a";
const SHINE = "#fff3cc";

/** The middle of the ball of honey from the waist (`at` of the gaster), and its radii. */
const MIDDLE: [number, number, number] = [0, -22, 4];
const RADII: [number, number, number] = [21, 23, 19];

/**
 * A small dark plate on the top of the ball, at the way `along` from its middle to its front (+) or back (-), and `side`
 * from the line in the middle. The plates are small islands, not bands across the ball: bands made it look like a bee.
 */
function plate(name: string, along: number, side: number): Part {
  const [width, length, height] = RADII;
  const over = 1 - (along / length) ** 2 - (side / width) ** 2;
  return {
    name: `plate-${name}`,
    at: [side, MIDDLE[1] + along, MIDDLE[2] + height * Math.sqrt(over) - 0.5],
    face: [side / width, along / length, Math.sqrt(over)],
    shape: { kind: "sphere", size: [2.6, 1.8, 0.8] },
    color: PLATE,
    outline: false,
  };
}

/** The back body of the honeypot ant: the ball of honey with its plates and its shine. */
const HONEY_BALL: Part = {
  name: "gaster",
  at: [0, -9.5, 0],
  shape: { kind: "sphere", size: RADII },
  shapeAt: MIDDLE,
  color: HONEY_COLOR,
  // Honey shines as a lacquered shell.
  shine: 1,
  parts: [
    ...[15, 4, -7, -16].flatMap((along, row) => [
      plate(`${String(row)}-right`, along, 5),
      plate(`${String(row)}-left`, along, -5),
    ]),
    {
      name: "honey-shine",
      at: [-8, MIDDLE[1] + 7, MIDDLE[2] + 15],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [3.5, 7, 1] },
      color: SHINE,
      surface: "flat",
      outline: false,
    },
    {
      // The drop that grows under the ball before the ant lays honey. At rest, it is hidden in the ball.
      name: "honey-drop",
      at: [0, MIDDLE[1] - 19, MIDDLE[2] + 4],
      shape: { kind: "sphere", size: [6.5, 8, 6.5] },
      color: HONEY_COLOR,
      shine: 1,
    },
  ],
};

/**
 * The motions of the flying ant, and on top of them the warning before the drops of honey (`ripe`): the ball swells,
 * trembles and blinks faster and faster, and a drop comes out of its end.
 */
function pose(input: FigureInput): FigurePose {
  const base = ant.pose(input);
  const ripe = input.ripe ?? 0;
  if (ripe === 0) return { ...base, parts: addPoses(base.parts, { "honey-drop": { grow: 0.01 } }) };
  const tremble = ripe * wave(input.time, 11) * 0.05;
  return {
    parts: addPoses(base.parts, {
      gaster: {
        grow: [1 + 0.3 * ripe + tremble, 1 + 0.22 * ripe - tremble, 1 + 0.2 * ripe],
        turn: [0, 0, ripe * wave(input.time, 9) * 0.07],
      },
      "honey-drop": { move: [0, -9 * ripe, 0], grow: 0.3 + 0.7 * ripe },
    }),
    flash: Math.max(base.flash, ripe * (0.22 + 0.22 * wave(input.time, 5))),
  };
}

/** The parts of the flying ant, with the ball of honey in the place of its back body. */
function withHoneyBall(part: Part): Part {
  if (part.name === "gaster") return HONEY_BALL;
  return part.parts === undefined ? part : { ...part, parts: part.parts.map(withHoneyBall) };
}

export const honeypot: Figure = {
  ...ant,
  name: "honeypot",
  label: "Honigtopfameise",
  spec: { root: withHoneyBall(recolorParts(ant.spec.root, COLORS)) },
  pose,
};
