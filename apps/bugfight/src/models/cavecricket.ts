import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The cave cricket ("Höhlenschrecke", Rhaphidophoridae) from above: +y is its head. Its marks: a pale body without wings, a
// high hump with brown bands, a small head bent down in front of it, very long, thin legs, and thighs as thick clubs whose
// knees stand far off its sides. Its eyes are nearly gone. The roots of its feelers are parts of the figure; the long rest
// of them is in `render/cave-jumpers-view.ts`.

export const CAVE_CRICKET_COLORS = {
  body: "#dcb995",
  hump: "#e6c8a4",
  band: "#8f5a3c",
  belly: "#c39a7c",
  head: "#d1a581",
  face: "#a8714f",
  eye: "#3a1716",
  brow: "#6b3d2a",
  thigh: "#d3a57c",
  stripe: "#97613f",
  shin: "#b98258",
  feeler: "#c08e68",
  spine: "#7a4a32",
};
const C = CAVE_CRICKET_COLORS;

/** A thin front or middle leg with a bent knee. */
function thinLeg(name: string, at: Vec3, upper: number, lower: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.7, length: long },
    shapeAt: [0, long / 2, 0],
    color: C.shin,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, long + 1, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.2, length: long * 0.95 },
        shapeAt: [0, long * 0.48, 0],
        color: C.shin,
      },
    ],
  };
}

/** The hind leg: a thick thigh out and to the back, its knee far off the body, and a long shin with spines. */
const hindLeg: Part = {
  name: "thigh-right",
  at: [9, -2, 1],
  turn: [0, 0, -1.02],
  shape: { kind: "sphere", size: [5.2, 17, 5] },
  shapeAt: [0, 13, 0],
  color: C.thigh,
  parts: [
    ...[8, 14, 20].map((y, index): Part => ({
      // Three brown bars across the thigh.
      name: `bar-${String(index)}-right`,
      at: [0, y, 4.2 - Math.abs(index - 0.7) * 0.5],
      turn: [0, 0, 0.35],
      shape: { kind: "sphere", size: [3.4 - index * 0.4, 1.2, 1] },
      color: C.stripe,
      outline: false,
    })),
    {
      name: "shin-right",
      at: [0, 28, 0],
      turn: [0, 0, -2.42],
      shape: { kind: "capsule", radius: 1.8, length: 34 },
      shapeAt: [0, 18, 0],
      color: C.shin,
      parts: [13, 21, 29].map((y, index): Part => ({
        name: `spine-${String(index)}-right`,
        at: [1.6, y, 0],
        turn: [0, 0, -0.9],
        shape: { kind: "cone", radius: 1.1, length: 6 },
        shapeAt: [0, 2.6, 0],
        color: C.spine,
        outline: false,
      })),
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(thinLeg("front", [8, 13, -2], -0.75, -0.65, 17)),
        ...pair(thinLeg("mid", [10, 6, -2], -1.5, -0.6, 17)),
        {
          name: "belly",
          at: [0, -14, 0],
          shape: { kind: "sphere", size: [10.4, 19, 9] },
          color: C.belly,
          parts: [
            // The rings of the end of its body.
            ...[-2, -8, -13].map((y, index): Part => ({
              name: `ring-${String(index)}`,
              at: [0, y, 8.4 - index * 1.6],
              shape: { kind: "sphere", size: [7.6 - index * 1.4, 1.2, 1.2] },
              color: C.band,
              outline: false,
            })),
            ...pair({
              // Two short tails.
              name: "tail-right",
              at: [3.4, -17, 1],
              turn: [0, 0, -2.75],
              shape: { kind: "cone", radius: 1.4, length: 11 },
              shapeAt: [0, 4.6, 0],
              color: C.shin,
              outline: false,
            }),
          ],
        },
        ...pair(hindLeg),
        {
          name: "hump",
          at: [0, 2, 5],
          shape: { kind: "sphere", size: [14, 16.5, 12] },
          color: C.hump,
          shine: 0.5,
          parts: [
            // Two brown saddles over the hump, and a pale line along it.
            ...[5.6, -3.4].map((y, index): Part => ({
              name: `saddle-${String(index)}`,
              at: [0, y, 10.7 - index * 0.2],
              turn: [y * -0.045, 0, 0],
              shape: { kind: "sphere", size: [9.8, 2.2, 1.6] },
              color: C.band,
              outline: false,
            })),
            ...pair({
              name: "side-right",
              at: [9.4, 1.4, 7],
              turn: [0, 0.8, 0.1],
              shape: { kind: "sphere", size: [2, 7.4, 1.2] },
              color: C.band,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 20, 0],
          shape: { kind: "sphere", size: [8.6, 8, 7.4] },
          color: C.head,
          parts: [
            {
              name: "face",
              at: [0, 4.6, 3],
              shape: { kind: "sphere", size: [5.4, 3.8, 4] },
              color: C.face,
              outline: false,
            },
            ...pair({
              name: "eye-right",
              at: [5.4, 2.4, 5],
              shape: { kind: "sphere", size: [2, 2, 1.7] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              outline: false,
            }),
            ...pair({
              name: "brow-right",
              at: [4.8, 0.2, 6.8],
              turn: [0, 0, -0.5],
              shape: { kind: "sphere", size: [3.8, 1.3, 1] },
              color: C.brow,
              outline: false,
            }),
            ...pair({
              name: "feeler-right",
              at: [3, 6, 3],
              turn: [0, 0, -0.16],
              shape: { kind: "capsule", radius: 1.7, length: 15 },
              shapeAt: [0, 8, 0],
              color: C.feeler,
            }),
            ...pair({
              name: "palp-right",
              at: [2.4, 7, 0],
              turn: [0, 0, 0.1],
              shape: { kind: "capsule", radius: 1.1, length: 5 },
              shapeAt: [0, 3, 0],
              color: C.face,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** It sits and feels: the head turns with the feelers, the body breathes. */
function feeling(time: number): Pose {
  return addPoses(
    {
      hump: { grow: 1 + wave(time, 0.7) * 0.025 },
      head: { turn: [0, 0, wave(time, 0.55) * 0.16] },
    },
    bothSides("palp-right", { turn: [0, 0, wave(time, 3.4) * 0.3] }),
    bothSides(
      "leg-front-right",
      { turn: [0, 0, wave(time, 0.5) * 0.09] },
      { turn: [0, 0, wave(time, 0.42, 0.5) * 0.09] },
    ),
  );
}

/** It crawls with thin, slow legs. */
function crawling(time: number): Pose {
  const step = wave(time, 3.4);
  return addPoses(
    feeling(time),
    bothSides("leg-front-right", { turn: [0, 0, step * 0.35] }, { turn: [0, 0, -step * 0.35] }),
    bothSides("leg-mid-right", { turn: [0, 0, -step * 0.35] }, { turn: [0, 0, step * 0.35] }),
    bothSides("thigh-right", { turn: [0, 0, step * 0.1] }, { turn: [0, 0, -step * 0.1] }),
  );
}

/** Before a leap: the body sinks back, the knees come up to the front, all of it trembles. `deep` from 0 to 1. */
function crouching(time: number, deep: number): Pose {
  const shake = wave(time, 19) * deep;
  return addPoses(
    {
      torso: { move: [shake * 0.9, -9 * deep, 0], grow: [1 + 0.1 * deep, 1 - 0.1 * deep, 1] },
      hump: { grow: [1 + 0.06 * deep, 1, 1 + 0.15 * deep] },
    },
    bothSides("thigh-right", { turn: [0, 0, 0.42 * deep] }),
    bothSides("shin-right", { turn: [0, 0, -0.38 * deep] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.35 * deep] }),
    bothSides("brow-right", { turn: [0, 0, -0.2 * deep], grow: 1 + 0.3 * deep }),
    bothSides("eye-right", { grow: 1 + 0.5 * deep }),
  );
}

/** In its leap: long and straight, the hind legs stretched far behind it. */
function leaping(time: number): Pose {
  return addPoses(
    { torso: { grow: [0.92, 1.12, 1] } },
    bothSides("thigh-right", { turn: [0, 0, -1.68] }),
    bothSides("shin-right", { turn: [0, 0, 2.2 + wave(time, 8) * 0.06] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.45] }),
    bothSides("foot-front-right", { turn: [0, 0, 0.6] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.9] }),
    bothSides("feeler-right", { turn: [0, 0, -2.3] }),
  );
}

/** It hit the wall: it hangs there, dizzy, and its legs search for a hold. */
function clinging(time: number, t: number): Pose {
  const crash = 1 - ease(t / 0.22);
  return addPoses(
    {
      torso: {
        move: [0, -7 * crash, 0],
        grow: [1 + 0.2 * crash, 1 - 0.2 * crash, 1],
        turn: [0, 0, wave(time, 1.6) * 0.16],
      },
      head: { turn: [0, 0, wave(time, 2.1) * 0.35] },
    },
    bothSides(
      "leg-front-right",
      { turn: [0, 0, wave(time, 3.7) * 0.35] },
      { turn: [0, 0, wave(time, 3.1, 0.4) * 0.35] },
    ),
    bothSides(
      "leg-mid-right",
      { turn: [0, 0, wave(time, 3.3, 0.6) * 0.35] },
      { turn: [0, 0, wave(time, 3.9, 0.1) * 0.35] },
    ),
    bothSides(
      "thigh-right",
      { turn: [0, 0, wave(time, 2.3) * 0.12] },
      { turn: [0, 0, wave(time, 2.6, 0.5) * 0.12] },
    ),
    bothSides("feeler-right", { turn: [0, 0, -0.8 + wave(time, 2.4) * 0.3] }),
    bothSides("brow-right", { turn: [0, 0, 0.9] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "walk":
      return { parts: crawling(time), flash: 0 };
    case "crouch":
      return {
        parts: addPoses(feeling(time), crouching(time, ease(t / 0.3))),
        flash: 0.2 * Math.max(wave(t, 5), 0),
      };
    case "leap":
      return { parts: leaping(time), flash: 0 };
    case "cling":
      return { parts: clinging(time, t), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(feeling(time), {
          torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1], turn: [0, 0, 0.12 * dent] },
        }),
        flash: dent * 0.75,
      };
    }
    case "death": {
      // It lets go, turns on its back, its long legs fold in, and it shrinks.
      const fold = ease(t / 0.35);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.16],
          [0.5, 0.95],
          [0.8, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          { torso: { turn: [0, Math.PI * fold, t * 1.8], grow: Math.max(small, 0.001) } },
          bothSides("thigh-right", { turn: [0, 0, 0.6 * fold] }),
          bothSides("shin-right", { turn: [0, 0, -0.4 * fold] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.7 * fold] }),
          bothSides("leg-mid-right", { turn: [0, 0, 0.7 * fold] }),
        ),
        flash: 1 - ease(t / 0.13),
      };
    }
    default:
      return { parts: feeling(time), flash: 0 };
  }
}

export const cavecricket: Figure = {
  name: "cavecricket",
  label: "Höhlenschrecke",
  spec: { root, shine: 0.35 },
  motions: [
    { name: "feel", label: "Tasten", seconds: null },
    { name: "walk", label: "Krabbeln", seconds: null },
    { name: "crouch", label: "Ducken", seconds: null },
    { name: "leap", label: "Springen", seconds: null },
    { name: "cling", label: "Festklammern", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.8 },
  ],
  pose,
};
