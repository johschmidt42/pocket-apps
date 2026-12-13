import { PROCESSIONARY } from "../content/enemies.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";

// The oak processionary caterpillar ("Eichenprozessionsspinner"), seen from above, as the beetle: +y is forward (its
// head), +z is up to the camera. The view turns the whole figure. Thus no pose moves the top part "body".
// The real caterpillar is grey, with a dark velvet band on its back, two rows of orange-brown warts and long white
// hair. Here: four round segments, each with a dark band, two warts and two white tufts of hair at its sides. The
// tufts are balls, not hairs: the game has no hair (see the art direction). Only the head of a chain has a face, with
// angry eyes: the player sees at once which caterpillar leads. The figure without input is the head; a caterpillar
// behind it has the input `follower`.

const GREY = "#8f9096";
const BAND = "#4a3d38";
const WART = "#c4622c";
const HAIR = "#f4f1e8";
const HEAD = "#3a2a22";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The segments of the body, from the front to the back: their place and their half width. */
const SEGMENTS = [
  { y: 8.5, width: 5.6 },
  { y: 2.8, width: 6 },
  { y: -2.9, width: 5.8 },
  { y: -8.4, width: 5 },
];

/** One segment of the body, with its band, its warts and its tufts of hair. */
function segment(number: number, y: number, width: number): Part {
  const name = String(number);
  return {
    name: `segment-${name}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [width, 3.9, 4.2] },
    color: GREY,
    parts: [
      {
        name: `band-${name}`,
        at: [0, 0, 3.6],
        shape: { kind: "sphere", size: [width * 0.32, 3.4, 1] },
        color: BAND,
        outline: false,
      },
      ...pair({
        name: `wart-${name}-right`,
        at: [width * 0.36, 0.4, 3.75],
        shape: { kind: "sphere", size: [0.95, 0.95, 0.7] },
        color: WART,
        surface: "flat",
        outline: false,
      }),
      ...pair({
        name: `tuft-${name}-right`,
        at: [width * 1.02, -0.3, 1.4],
        shape: { kind: "sphere", size: [1.9, 1.6, 1.3] },
        color: HAIR,
        outline: false,
      }),
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...SEGMENTS.map(({ y, width }, index) => segment(index + 1, y, width)),
        {
          name: "head",
          at: [0, 13.6, 0.4],
          shape: { kind: "sphere", size: [4.4, 3.9, 3.6] },
          color: HEAD,
          parts: [
            // The face of the head of the chain. The other caterpillars have no face: its parts have no size.
            ...pair({
              name: "eye-right",
              at: [2, 1.6, 2.4],
              shape: { kind: "sphere", size: [1.9, 2.1, 1.4] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.2, 0.7, 1],
                  shape: { kind: "sphere", size: [1, 1.1, 0.5] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [2.1, 3.6, 2.8],
              turn: [0, 0, -1.25],
              shape: { kind: "capsule", radius: 0.6, length: 2.6 },
              color: PUPIL,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The caterpillars of the chain move their segments in a wave, from the head to the back. */
function crawl(time: number): Pose {
  const pose: Pose = {};
  SEGMENTS.forEach((_, index) => {
    const name = String(index + 1);
    const phase = -index * 0.22;
    pose[`segment-${name}`] = {
      move: [wave(time, 1.8, phase) * 1.1, 0, 0],
      grow: [1, 1 + 0.07 * wave(time, 1.8, phase + 0.25), 1],
    };
    const sway = (side: number): PartPose => ({
      move: [0, wave(time, 1.8, phase + 0.1) * 0.6 * side, 0],
    });
    Object.assign(pose, bothSides(`tuft-${name}-right`, sway(1), sway(-1)));
  });
  pose.head = { turn: [0, 0, wave(time, 1.8, 0.2) * 0.12] };
  return pose;
}

/** The figure has the size of the caterpillar in the sim: its parts are for a radius of 15. */
const SIZE = PROCESSIONARY.radius / 15;

/** The face only on the head of the chain. The head looks a little larger. */
function face(follower: boolean): Pose {
  if (!follower) return { torso: { grow: SIZE * 1.12 } };
  return addPoses(
    { torso: { grow: SIZE } },
    bothSides("eye-right", { grow: 0 }),
    bothSides("brow-right", { grow: 0 }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const follower = input.follower === true;
  const base = addPoses(crawl(input.time), face(follower));
  switch (input.motion) {
    case "bristle": {
      // It rears its tufts of hair, arches, and blinks: then it shoots its stinging hairs.
      const { bristleSeconds } = PROCESSIONARY.hairs;
      const rise = ease(t / (bristleSeconds * 0.6));
      const tufts = SEGMENTS.map((_, index) =>
        bothSides(`tuft-${String(index + 1)}-right`, {
          grow: 1 + 1.1 * rise,
          move: [1.6 * rise, 0, 0],
        }),
      );
      return {
        parts: addPoses(base, { torso: { grow: [1 + 0.16 * rise, 1 - 0.1 * rise, 1] } }, ...tufts),
        flash: 0.45 * rise * (0.5 + 0.5 * Math.sin(2 * Math.PI * 7 * t)),
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, { torso: { grow: [1 + 0.15 * squash, 1 - 0.12 * squash, 1] } }),
        flash: squash,
      };
    }
    case "death": {
      // It curls, gets big for a moment and is gone.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.3],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base, { torso: { turn: [0, 0, t * 10], grow: size } }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const processionary: Figure = {
  name: "processionary",
  label: "Eichenprozessionsspinner",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "crawl", label: "Kriechen", seconds: null },
    { name: "bristle", label: "Haare aufstellen", seconds: PROCESSIONARY.hairs.bristleSeconds },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
