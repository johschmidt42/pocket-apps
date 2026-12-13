import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The golden ground beetle ("Goldlaufkäfer") that steals the eggs of the ladybugs: a long flat runner with shiny green
// wing covers with a copper rim and three ribs each, a copper neck shield, long red brown legs, long feelers and big curved jaws.
// It has no wings to fly with: it runs over the ground. The player sees it from above: +z is up to the camera, the head
// is at +y, and the view turns the figure in the direction of its run. No pose moves the top part "body".

const COVER = "#2f9a52";
const COVER_EDGE = "#c4622d";
const RIB = "#a8e05a";
const COPPER = "#b5622a";
const HEAD = "#2a7a46";
const LEG = "#8a3f1c";
const JAW = "#2a1810";
const FEELER = "#4a2412";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** A long leg of two parts. The angles are for the right side: more than 0 turns it back. */
function leg(name: string, at: Vec3, upper: number, lower: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, -upper],
    shape: { kind: "capsule", radius: 1.5, length: long },
    shapeAt: [0, long / 2, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long + 1, 0],
        turn: [0, 0, -lower],
        shape: { kind: "capsule", radius: 1.1, length: long * 1.15 },
        shapeAt: [0, long * 0.58, 0],
        color: LEG,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [8, 15, -2], 0.85, -0.5, 12)),
        ...pair(leg("mid", [10, 5, -2], 1.65, 0.45, 13)),
        ...pair(leg("rear", [9, -3, -2], 2.25, 0.5, 16)),
        {
          name: "belly",
          at: [0, -10, 0],
          shape: { kind: "sphere", size: [15.5, 23, 7] },
          color: COVER_EDGE,
          shine: 0.7,
        },
        ...pair({
          name: "cover-right",
          at: [6.4, -9, 2.5],
          turn: [0, 0, 0.03],
          shape: { kind: "sphere", size: [7.6, 21.5, 7] },
          color: COVER,
          shine: 1,
          parts: [-3.2, 0.6, 4].map((x, index) => ({
            name: `rib-${String(index + 1)}-right`,
            at: [x, -0.5, 6.6 - Math.abs(x - 0.6) * 0.5],
            shape: { kind: "capsule", radius: 0.6, length: index === 1 ? 31 : 24 },
            color: RIB,
            surface: "flat",
            outline: false,
          })),
        }),
        {
          name: "neck-shield",
          at: [0, 17, 2],
          shape: { kind: "sphere", size: [11, 8, 6] },
          color: COPPER,
          shine: 0.9,
        },
        {
          name: "head",
          at: [0, 26, 1.5],
          shape: { kind: "sphere", size: [8, 7.4, 5.5] },
          color: HEAD,
          shine: 0.9,
          parts: [
            ...pair({
              name: "jaw-right",
              at: [3.6, 5, 0.5],
              turn: [0, 0, -0.35],
              shape: { kind: "capsule", radius: 1.4, length: 7 },
              shapeAt: [0, 4, 0],
              color: JAW,
              parts: [
                {
                  name: "jaw-tip-right",
                  at: [0, 8, 0],
                  turn: [0, 0, 1.15],
                  shape: { kind: "capsule", radius: 1, length: 4.5 },
                  shapeAt: [0, 2.6, 0],
                  color: JAW,
                },
              ],
            }),
            ...pair({
              name: "eye-right",
              at: [5.2, 2.2, 3.2],
              shape: { kind: "sphere", size: [3.4, 3.8, 2.6] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 1.2, 1.9],
                  shape: { kind: "sphere", size: [1.6, 1.8, 0.9] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // A mean brow: low at the middle, high at the side.
              name: "brow-right",
              at: [4.6, 5.6, 5],
              turn: [0, 0, -1.2],
              shape: { kind: "capsule", radius: 1, length: 5 },
              color: PUPIL,
              outline: false,
            }),
            ...pair({
              name: "feeler-right",
              at: [5.5, 4, 0],
              turn: [0, 0, -0.75],
              shape: { kind: "capsule", radius: 0.75, length: 17 },
              shapeAt: [0, 9, 0],
              color: FEELER,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The beetle is this much bigger than its parts. */
const SIZE = 1.28;

/**
 * The legs run in two groups of three, as real beetles do: the front and the rear leg of one side with the middle leg of
 * the other side. `steps` is the number of steps in a second.
 */
function run(time: number, steps: number): Pose {
  const step = (phase: number, size: number) => ({
    turn: [0, 0, wave(time, steps, phase) * size] satisfies Vec3,
  });
  return addPoses(
    { torso: { grow: SIZE, turn: [0, 0, wave(time, steps) * 0.045] } },
    bothSides("leg-front-right", step(0, 0.42), step(0.5, -0.42)),
    bothSides("leg-mid-right", step(0.5, 0.36), step(0, -0.36)),
    bothSides("leg-rear-right", step(0, 0.36), step(0.5, -0.36)),
    bothSides("feeler-right", step(0.2, 0.12), step(0.6, 0.12)),
  );
}

/** The jaws open (1) or shut (0). */
function jaws(open: number): Pose {
  return bothSides("jaw-right", { turn: [0, 0, -0.5 * open] });
}

function pose(input: FigureInput): FigurePose {
  const { time } = input;
  const t = input.motionTime;
  const ripe = input.ripe ?? 0;
  // Before it squirts, it trembles, its jaws open wide, and it flashes.
  const squirting = addPoses(jaws(0.25 + ripe), {
    torso: { move: [wave(time, 17) * 1.2 * ripe, 0, 0], grow: 1 + 0.07 * ripe },
  });
  const flash = Math.max(ripe * (0.2 + 0.2 * wave(time, 8)), 0);
  switch (input.motion) {
    case "grab": {
      // It stands still, feels the egg, opens its jaws wide and shuts them around it.
      const open = keys(
        [
          [0, 0.3],
          [0.4, 1.2],
          [0.62, 0.35],
        ],
        t,
      );
      return { parts: addPoses(run(time, 1.2), jaws(open)), flash: 0 };
    }
    case "carry":
      return { parts: addPoses(run(time, 2.6), jaws(0.55)), flash: 0 };
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(run(time, 3.6), jaws(0.4), {
          torso: { grow: [1 + 0.16 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It turns over, pulls in its legs and is gone.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.25],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(run(0, 1), jaws(1), { torso: { turn: [0, t * 9, t * 7], grow: size } }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: addPoses(run(time, 3.6), squirting), flash };
  }
}

export const thief: Figure = {
  name: "thief",
  label: "Goldlaufkäfer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "run", label: "Laufen", seconds: null },
    { name: "grab", label: "Zugreifen", seconds: null },
    { name: "carry", label: "Wegtragen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
