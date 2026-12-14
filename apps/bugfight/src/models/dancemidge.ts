import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The dancing midge of the pond in the evening: a male of the non-biting midges (Chironomidae). The player sees it from
// above: +y is its head, +z is up to the camera. The marks of the real one: feelers as thick as two feather dusters (with
// them it hears the females), a humped green back, a long thin belly with pale rings, two narrow wings that are shorter
// than the belly, and six thin legs. It holds the first pair up in front of it, as the real one does.

const BACK = "#4f9a62";
const BACK_LINE = "#24503c";
const BELLY = "#3c7a64";
const RING = "#b9ecc0";
const LEG = "#1d3434";
const EYE = "#f6fff2";
const PUPIL = "#14231f";
const FEATHER = "#e9f3d8";
const FEATHER_DARK = "#93b79a";
const WING = "#d8f2f4";

/** A thin leg with a knee. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, turn: number, length: number, knee: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.95, length },
    shapeAt: [0, length / 2, 0],
    color: LEG,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, length, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 0.75, length: length * 1.1 },
        shapeAt: [0, length * 0.55, 0],
        color: LEG,
      },
    ],
  };
}

/** The hairs of a feeler: short pale strokes to both sides, longer in the middle. */
const hairs: Part[] = [0, 1, 2, 3, 4].map((index) => ({
  name: `hair-${String(index + 1)}-right`,
  at: [0, 3 + index * 2.9, 0.4],
  shape: { kind: "sphere", size: [[3.4, 5, 5.4, 4.4, 2.4][index] ?? 3, 1.5, 1.2] },
  color: index % 2 === 0 ? FEATHER : FEATHER_DARK,
  outline: false,
}));

const rings: Part[] = [0, 1, 2, 3].map((index) => ({
  name: `ring-${String(index + 1)}`,
  at: [0, -5.5 - index * 5, 1],
  shape: { kind: "sphere", size: [3.8 - index * 0.35, 1.1, 3.6 - index * 0.3] },
  color: RING,
  outline: false,
}));

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [3.5, 7, -2], -0.42, 10, 0.5)),
        ...pair(leg("mid", [5, 3, -2], -1.35, 10, -0.75)),
        ...pair(leg("rear", [4, -1, -2], -2.15, 11, -0.65)),
        {
          name: "belly",
          at: [0, -3, 0],
          shape: { kind: "capsule", radius: 3.5, length: 21 },
          shapeAt: [0, -12, 0],
          color: BELLY,
          shine: 0.4,
          parts: [
            ...rings,
            {
              name: "tail",
              at: [0, -25, 0],
              shape: { kind: "sphere", size: [3, 2.4, 2.4] },
              color: BACK_LINE,
            },
          ],
        },
        {
          name: "thorax",
          at: [0, 4, 2],
          shape: { kind: "sphere", size: [7.4, 8, 7.4] },
          color: BACK,
          shine: 0.7,
          parts: [
            {
              name: "line-middle",
              at: [0, 1, 6.6],
              shape: { kind: "capsule", radius: 0.9, length: 7 },
              color: BACK_LINE,
              outline: false,
            },
            ...pair({
              name: "line-right",
              at: [3.4, -0.5, 5.6],
              shape: { kind: "capsule", radius: 0.9, length: 5 },
              color: BACK_LINE,
              outline: false,
            }),
          ],
        },
        ...pair({
          // The only pair of wings: narrow, and shorter than the belly.
          name: "wing-right",
          at: [4, 5, 6],
          turn: [0, 0, -1.7],
          shape: { kind: "sphere", size: [4.4, 11.5, 0.5] },
          shapeAt: [0, 11, 0],
          color: WING,
          surface: "wing",
        }),
        {
          name: "head",
          at: [0, 12.5, 1],
          shape: { kind: "sphere", size: [5.6, 4.4, 4.6] },
          color: BACK_LINE,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.6, 1.6, 2.6],
              shape: { kind: "sphere", size: [3.1, 3.3, 2.6] },
              color: EYE,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.5, 0.9, 2],
                  shape: { kind: "sphere", size: [1.4, 1.5, 0.9] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [2.2, 3.4, 0],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.8, length: 15 },
              shapeAt: [0, 7.5, 0],
              color: LEG,
              parts: hairs,
            }),
          ],
        },
      ],
    },
  ],
};

/** The midge is this much bigger than its parts. */
const SIZE = 1.12;

/** It flies: its wings beat so fast that they flicker, and its feelers swing with the dance. `wild` 1: it sinks down. */
function flying({ time }: FigureInput, wild: number): Pose {
  const beat = wave(time, 38);
  return addPoses(
    {
      torso: { grow: SIZE, turn: [0, 0, wave(time, 1.1) * 0.12] },
      belly: { turn: [0, 0, wave(time, 1.4 + wild) * 0.16] },
    },
    bothSides("wing-right", { turn: [0, beat * 0.7, beat * 0.28] }),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 2.2 + 2 * wild) * 0.12 - 0.15 * wild] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * wild + wave(time, 1.8) * 0.08] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.2 + wave(time, 1.5) * 0.08] }),
    bothSides("pupil-right", { grow: 1 + 0.2 * wild }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "sink":
      return { parts: flying(input, 1), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.18);
      return {
        parts: addPoses(flying(input, 1), {
          body: { grow: [1 + 0.16 * dent, 1 - 0.14 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It spins away like the seed of a maple, and its feelers fold back.
      const fold = ease(t / 0.2);
      const small = keys(
        [
          [0, 1],
          [0.07, 1.25],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          flying(input, 1),
          { body: { turn: [0, 0, t * 22], grow: small } },
          bothSides("feeler-right", { turn: [0, 0, -1.4 * fold] }),
          bothSides("leg-mid-right", { turn: [0, 0, 0.7 * fold] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: flying(input, 0), flash: 0 };
  }
}

export const danceMidge: Figure = {
  name: "dancemidge",
  label: "Tanzende Zuckmücke",
  spec: { root },
  motions: [
    { name: "dance", label: "Tanzen", seconds: null },
    { name: "sink", label: "Herabsinken", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
