import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The ivy bee ("Efeubiene", Colletes hederae) from above: +y is its head. Its marks: a thick fur of rust brown on its chest,
// a dark tail with dull ochre bands of fur, a dark head with large eyes, short feelers, and smoky wings. Up to 50 of them are
// in the field, and many hang on one ball: thus it has few parts. No gold: that is the color of the pollen.

export const IVY_BEE_COLORS = {
  fur: "#8d5f38",
  tuft: "#b98a58",
  tail: "#33251f",
  band: "#c2a068",
  head: "#3c2b25",
  face: "#a88560",
  eye: "#160f10",
  iris: "#ff5a3c",
  brow: "#1d1312",
  leg: "#2c201c",
  wing: "#b3aa98",
};
const C = IVY_BEE_COLORS;

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...[
          { name: "front", y: 8, turn: -0.85 },
          { name: "mid", y: 3, turn: -1.6 },
          { name: "rear", y: -2, turn: -2.3 },
        ].flatMap(({ name, y, turn }) =>
          pair({
            name: `leg-${name}-right`,
            at: [7, y, -3],
            turn: [0, 0, turn],
            shape: { kind: "capsule", radius: 1.8, length: 9 },
            shapeAt: [0, 5.5, 0],
            color: C.leg,
            outline: false,
          }),
        ),
        {
          name: "tail",
          at: [0, -4, 0],
          parts: [
            {
              name: "tail-shape",
              at: [0, -10, 0],
              shape: { kind: "sphere", size: [10, 14.5, 9] },
              color: C.tail,
              shine: 0.3,
              parts: [
                ...[5.6, 0.2, -5.2, -10].map((y, index): Part => ({
                  // The bands of fur, each one a little arch.
                  name: `band-${String(index)}`,
                  at: [0, y, [6.5, 7.3, 6.6, 4.4][index] ?? 6],
                  turn: [y * -0.05, 0, 0],
                  shape: {
                    kind: "sphere",
                    size: [[8.6, 9.2, 8.2, 5.6][index] ?? 8, 1.75, 2.6],
                  },
                  color: C.band,
                  outline: false,
                  shine: 0,
                })),
              ],
            },
          ],
        },
        ...pair({
          // Not a "wing-…": a hit tears no wing off the bees of a ball (`render/remains.ts`).
          name: "sail-right",
          at: [5.5, 5, 7],
          turn: [0, 0.12, -2.25],
          parts: [
            {
              name: "sail-shape-right",
              at: [0, 13, 0],
              shape: { kind: "sphere", size: [5.8, 14, 0.7] },
              color: C.wing,
              surface: "wing",
            },
          ],
        }),
        {
          name: "chest",
          at: [0, 4.5, 2],
          shape: { kind: "sphere", size: [10.6, 9.8, 9.4] },
          color: C.fur,
          shine: 0,
          parts: [
            // Tufts of lighter fur: the light lies on it.
            {
              name: "tuft-middle",
              at: [-1.6, 1.6, 6.4],
              shape: { kind: "sphere", size: [6.8, 6, 3.6] },
              color: C.tuft,
              outline: false,
              shine: 0,
            },
            ...pair({
              name: "tuft-right",
              at: [8, -2.4, 3],
              shape: { kind: "sphere", size: [3.6, 5, 4] },
              color: C.tuft,
              outline: false,
              shine: 0,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 16, 1],
          shape: { kind: "sphere", size: [8.6, 6.2, 6.8] },
          color: C.head,
          parts: [
            {
              name: "face",
              at: [0, 2.6, 3],
              shape: { kind: "sphere", size: [4.2, 3.6, 3.6] },
              color: C.face,
              outline: false,
              shine: 0,
            },
            ...pair({
              name: "eye-right",
              at: [6, 0.8, 2.8],
              turn: [0, 0, 0.25],
              shape: { kind: "sphere", size: [2.8, 4.3, 3.4] },
              color: C.eye,
              shine: 1,
              shines: true,
              outline: false,
              parts: [
                {
                  name: "iris-right",
                  at: [-0.5, 1, 2.7],
                  shape: { kind: "sphere", size: [1.4, 1.9, 0.9] },
                  color: C.iris,
                  surface: "flat",
                  shines: true,
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "brow-right",
              at: [4.8, 1.4, 6],
              turn: [0, 0, 0.75],
              shape: { kind: "sphere", size: [3.8, 1.2, 1] },
              color: C.brow,
              outline: false,
            }),
            ...pair({
              name: "feeler-right",
              at: [2.4, 5, 2],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.95, length: 8 },
              shapeAt: [0, 4.4, 0],
              color: C.leg,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The wings: closed over the tail (0) or open and beating (1). */
function wings(time: number, open: number): Pose {
  const beat = wave(time, 13) * 0.34;
  return bothSides("sail-right", {
    turn: [0, 0.35 * open * beat, (0.95 + beat) * open],
    grow: [1 + 0.15 * open, 1, 1],
  });
}

/** It holds on to the ball: the legs grip, the tail pumps, it shivers. */
function clinging(time: number): Pose {
  return addPoses(
    wings(time, 0.12 + 0.12 * Math.max(wave(time, 0.7), 0)),
    {
      torso: { move: [wave(time, 17) * 0.4, 0, 0] },
      tail: { grow: [1, 1 + wave(time, 2.1) * 0.05, 1], turn: [0, 0, wave(time, 1.3) * 0.08] },
    },
    bothSides("feeler-right", { turn: [0, 0, wave(time, 2.7) * 0.25] }),
  );
}

function flying(time: number): Pose {
  return addPoses(
    wings(time, 1),
    {
      torso: { move: [0, wave(time, 2.3) * 1.2, 0] },
      tail: { turn: [0, 0, wave(time, 1.7) * 0.12] },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.35] }),
  );
}

/** The warning of its shot: it rears back, its eyes grow, its brows go down. `deep` from 0 to 1. */
function aiming(time: number, deep: number): Pose {
  return addPoses(
    flying(time),
    {
      torso: { move: [wave(time, 21) * 0.9 * deep, -2.5 * deep, 0], grow: 1 + 0.12 * deep },
      head: { grow: 1 + 0.12 * deep },
    },
    bothSides("iris-right", { grow: 1 + 0.6 * deep }),
    bothSides("brow-right", { turn: [0, 0, 0.18 * deep], move: [-0.8 * deep, 0, 0] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "cling":
      return { parts: clinging(time), flash: 0 };
    case "thrown":
      // It turns over and over.
      return {
        parts: addPoses(flying(time), { torso: { turn: [0, 0, (1 - ease(t / 0.5)) * 9] } }),
        flash: 0,
      };
    case "aim":
      return {
        parts: aiming(time, ease(t / 0.3)),
        flash: 0.22 * Math.max(wave(t, 5), 0),
      };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(clinging(time), {
          torso: { grow: [1 + 0.15 * dent, 1 - 0.15 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      const size = keys(
        [
          [0, 1],
          [0.08, 1.35],
          [0.24, 1.05],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(flying(time), {
          torso: { grow: Math.max(size, 0.001), turn: [0, 0, t * 9] },
        }),
        flash: 1 - ease(t / 0.14),
      };
    }
    default:
      return { parts: flying(time), flash: 0 };
  }
}

export const ivybee: Figure = {
  name: "ivybee",
  label: "Efeubiene",
  spec: { root, shine: 0.2 },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "cling", label: "In der Kugel", seconds: null },
    { name: "thrown", label: "Fliegt heraus", seconds: 0.55 },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
