import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A house cricket ("Heimchen", Acheta domesticus) from above: +y is its head. The marks of the real insect: the color of
// straw, dark bands over its round head and its neck shield, feelers longer than its body, thick hind legs for its jumps,
// and two long bristles at its tail. It lives in warm cellars and bakeries and eats crumbs; the male sings with his wings.

export const CRICKET_COLORS = {
  straw: "#d9a45c",
  light: "#f3cf8d",
  shade: "#a8713a",
  band: "#5b2f20",
  leg: "#c78b48",
  dark: "#3c2018",
  crumb: "#ffd65c",
};
const C = CRICKET_COLORS;

/** A thin leg of two parts. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number, long: number): Part {
  return {
    name: `${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.7, length: long },
    shapeAt: [0, long / 2, 0],
    color: C.leg,
    parts: [
      {
        name: `${name}-shin-right`,
        at: [0, long, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.2, length: long },
        shapeAt: [0, long / 2, 0],
        color: C.shade,
      },
    ],
  };
}

/** The hind leg: a thick thigh with dark stripes, and a long shin with spines. */
const hindLeg: Part = {
  name: "hind-right",
  at: [7, -5, 1],
  turn: [0, 0, -0.72],
  shape: { kind: "sphere", size: [4.6, 12.5, 4.4] },
  shapeAt: [0, 10, 0],
  color: C.straw,
  parts: [
    ...[6, 11, 15.5].map((y, index): Part => ({
      name: `hind-stripe-${String(index)}-right`,
      at: [0.6, y, 3.4],
      turn: [0, 0, 1.1],
      shape: { kind: "capsule", radius: 0.8, length: 5.4 - index },
      color: C.band,
      outline: false,
    })),
    {
      name: "hind-shin-right",
      at: [0, 21, 0],
      turn: [0, 0, -2.45],
      shape: { kind: "capsule", radius: 1.5, length: 21 },
      shapeAt: [0, 10.5, 0],
      color: C.leg,
      parts: [12, 17].map((y, index): Part => ({
        name: `hind-spine-${String(index)}-right`,
        at: [0.8, y, 0],
        turn: [0, 0, -1.1],
        shape: { kind: "capsule", radius: 0.6, length: 4 },
        shapeAt: [0, 2, 0],
        color: C.dark,
        outline: false,
      })),
    },
  ],
};

const feeler: Part = {
  name: "feeler-right",
  at: [3.4, 6, 3],
  turn: [0, 0, -0.5],
  shape: { kind: "capsule", radius: 0.9, length: 17 },
  shapeAt: [0, 8.5, 0],
  color: C.light,
  outline: false,
  parts: [
    {
      name: "feeler-tip-right",
      at: [0, 17, 0],
      turn: [0, 0, -0.55],
      shape: { kind: "capsule", radius: 0.65, length: 17 },
      shapeAt: [0, 8.5, 0],
      color: C.light,
      outline: false,
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [6, 9, -2], -0.75, 0.75, 8)),
        ...pair(leg("mid", [7, 3, -2], -1.55, -0.55, 9)),
        ...pair(hindLeg),
        ...pair({
          name: "bristle-right",
          at: [3, -24, 0],
          turn: [0, 0, -2.7],
          shape: { kind: "capsule", radius: 0.9, length: 13 },
          shapeAt: [0, 6.5, 0],
          color: C.shade,
          outline: false,
        }),
        {
          name: "belly",
          at: [0, -8, 0],
          shape: { kind: "sphere", size: [9, 17, 7.5] },
          shapeAt: [0, -2, 0],
          color: C.straw,
          parts: [-9, -13.5].map((y, index): Part => ({
            name: `ring-${String(index)}`,
            at: [0, y, 2.4],
            shape: { kind: "sphere", size: [6.6 - index * 1.4, 1.1, 5] },
            color: C.shade,
            outline: false,
          })),
        },
        ...pair({
          name: "wing-right",
          at: [2.2, 3, 5.4],
          turn: [0, 0, -2.98],
          shape: { kind: "sphere", size: [6, 13, 1.8] },
          shapeAt: [0.4, 11, 0],
          color: C.shade,
          parts: [6, 11, 16].map((y, index): Part => ({
            name: `vein-${String(index)}-right`,
            at: [0.6, y, 1.5],
            turn: [0, 0, 1.2],
            shape: { kind: "capsule", radius: 0.6, length: 6 - index },
            color: C.light,
            outline: false,
          })),
        }),
        {
          name: "shield",
          at: [0, 8, 2],
          shape: { kind: "sphere", size: [10.4, 6.6, 7.4] },
          color: C.straw,
          parts: [
            {
              name: "shield-band",
              at: [0, -1.5, 6],
              shape: { kind: "sphere", size: [7.6, 1.5, 1.6] },
              color: C.band,
              outline: false,
            },
            ...pair({
              name: "shield-spot-right",
              at: [4.6, 1.8, 5.6],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [2, 1.5, 1.2] },
              color: C.band,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 16, 2],
          shape: { kind: "sphere", size: [8.6, 7, 7] },
          color: C.light,
          parts: [
            ...[-2.6, 0.8].map((y, index): Part => ({
              name: `head-band-${String(index)}`,
              at: [0, y, 6.2 - index * 0.5],
              shape: { kind: "sphere", size: [5.6 - index, 1.1, 1.2] },
              color: C.band,
              outline: false,
            })),
            ...pair({
              name: "eye-right",
              at: [6.6, 2.2, 2.2],
              shape: { kind: "sphere", size: [3.2, 3.8, 3.6] },
              color: C.dark,
              shine: 0.9,
              parts: [
                {
                  name: "glint-right",
                  at: [0.6, 1.2, 3],
                  shape: { kind: "sphere", size: [1, 1.1, 0.6] },
                  color: "#fff6e0",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "jaw-right",
              at: [1.8, 6.2, 0],
              turn: [0, 0, 0.35],
              shape: { kind: "sphere", size: [1.6, 2.6, 1.8] },
              color: C.band,
              outline: false,
            }),
            ...pair(feeler),
            {
              // The crumb that it stole. It holds it only while it nibbles.
              name: "crumb",
              at: [0, 9.5, 1.5],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [3.6, 2.8, 2.6] },
              color: C.crumb,
            },
          ],
        },
      ],
    },
  ],
};

const NO_CRUMB: Pose = { crumb: { grow: 0 } };

/** It sits: the feelers feel around, and the wings rub: it sings. */
function sitting({ time }: FigureInput): Pose {
  const song = Math.max(wave(time, 1.1), 0);
  return addPoses(
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 2.3) * 0.22] },
      { turn: [0, 0, wave(time, 1.9, 0.3) * 0.22] },
    ),
    bothSides("wing-right", {
      turn: [0, 0, 0.12 * song + wave(time, 21) * 0.07 * song],
      move: [0, 0, 1.5 * song],
    }),
    bothSides("bristle-right", { turn: [0, 0, wave(time, 1.4) * 0.1] }),
  );
}

/** In the air: the hind legs are straight behind it, and the front legs reach out. */
function hopping(input: FigureInput): Pose {
  return addPoses(
    bothSides("hind-right", { turn: [0, 0, -1.75] }),
    bothSides("hind-shin-right", { turn: [0, 0, 2.2] }),
    bothSides("front-right", { turn: [0, 0, 0.3] }),
    bothSides("mid-right", { turn: [0, 0, -0.5] }),
    bothSides("feeler-right", { turn: [0, 0, -0.75 + wave(input.time, 5) * 0.08] }),
    bothSides("wing-right", { turn: [0, 0, 0.28] }),
  );
}

function nibbling({ time }: FigureInput): Pose {
  return addPoses(
    { head: { move: [0, wave(time, 5) * 0.9, 0], turn: [0, 0, wave(time, 2.5) * 0.12] } },
    { crumb: { turn: [0, 0, wave(time, 5) * 0.3] } },
    bothSides("jaw-right", { turn: [0, 0, wave(time, 10) * 0.3] }),
    bothSides("front-right", { turn: [0, 0, 0.35], move: [0, 2, 0] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hop":
      return { parts: addPoses(hopping(input), NO_CRUMB), flash: 0 };
    case "nibble":
      return { parts: addPoses(sitting(input), nibbling(input)), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(sitting(input), NO_CRUMB, {
          torso: { grow: [1 + 0.18 * dent, 1 - 0.14 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It flips on its back, kicks with its long legs, and is gone.
      const flip = ease(t / 0.22);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.25],
          [0.5, 1],
          [0.8, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          NO_CRUMB,
          { torso: { turn: [0, Math.PI * flip, 0.6 * flip], grow: small } },
          bothSides("hind-right", { turn: [0, 0, wave(t, 7) * 0.5] }),
          bothSides("front-right", { turn: [0, 0, 0.7 * flip] }),
          bothSides("feeler-right", { turn: [0, 0, -0.9 * flip] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: addPoses(sitting(input), NO_CRUMB), flash: 0 };
  }
}

export const cricket: Figure = {
  name: "cricket",
  label: "Heimchen",
  spec: { root },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "hop", label: "Springen", seconds: 0.27 },
    { name: "nibble", label: "Knabbern", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.8 },
  ],
  pose,
};
